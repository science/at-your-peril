"""Dresses the men on deck (docs/design/the-naval-view.md, "The people"). Every garment is cut from the body's own outline, let out where it
is worn loose, and hung on him by Blender's cloth simulation, so that its folds are a real cloth's. Then hats, hair, neckcloths and buttons.

    blender -b --factory-startup -P tools/deck/fine/people/tailor.py -- <out folder> [--look picture.png]
"""
import os
import sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import BONES, NAMES, PARENT, Body  # noqa: E402

# What a thing is made of: the page colours it by this (fine/folk.ts).
SKIN, HAIR, TOP, LEGS, HAT, SHOE, NECK, VEST, BRASS, HOSE, EYE, BELT, WOOD, STEEL, SHIRT, RIBBON = range(16)
rng = np.random.default_rng(1796)
J = NAMES.index


def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def between(a, b):
    a, b = norm(np.array(a, float)), norm(np.array(b, float)); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def ease(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# --- The way he stands before he is dressed: arms and legs hanging, not spread ------------------------------------------------------------
def hang(b, P):
    j = b.joints; R = [None] * len(NAMES); T = [None] * len(NAMES); q = j.copy()
    want = {}
    for s, e in (("L", 1), ("R", -1)):
        want["uarm" + s] = ("farm" + s, (0.02, 0.22 * e, -0.97)); want["farm" + s] = ("hand" + s, (0.20, 0.06 * e, -0.97))
        want["thig" + s] = ("shin" + s, (0.03, 0.035 * e, -1)); want["shin" + s] = ("foot" + s, (-0.05, 0.03 * e, -1))
    for i, n in enumerate(NAMES):
        p = PARENT[i]
        if p < 0: R[i] = np.eye(3); q[i] = j[i]; continue
        q[i] = q[p] + R[p] @ (j[i] - j[p])
        if n in want: R[i] = between(j[J(want[n][0])] - j[i], want[n][1])
        elif n.startswith("foot"): R[i] = np.eye(3)
        else: R[i] = R[p]
    out = np.zeros_like(P)
    for i in range(len(NAMES)): out += b.W[:, i:i + 1] * ((P - j[i]) @ R[i].T + q[i])
    return out, q


# --- Meshes ------------------------------------------------------------------------------------------------------------------------------
class Piece:
    """Points, faces, what each face is made of, and each point's hold on the bones."""
    def __init__(self, V, F, mat, W=None):
        self.V, self.F = np.asarray(V, float), [list(map(int, f)) for f in F]
        self.mat = np.full(len(self.F), mat) if np.isscalar(mat) else np.asarray(mat); self.W = W

    def __add__(self, o):
        n = len(self.V); W = None if self.W is None or o.W is None else np.concatenate([self.W, o.W])
        return Piece(np.concatenate([self.V, o.V]), self.F + [[i + n for i in f] for f in o.F], np.concatenate([self.mat, o.mat]), W)

    def held(self, *bones):
        w = np.zeros((len(self.V), len(NAMES)))
        for n, k in bones: w[:, J(n)] = k
        self.W = w; return self


def cut(V, F, keep):
    """The faces all of whose points are kept, and those points' old numbers."""
    F = [f for f in F if all(keep[i] for i in f)]
    u = np.unique(np.concatenate([np.array(f) for f in F])); m = {v: i for i, v in enumerate(u)}
    return V[u], [[m[i] for i in f] for f in F], u


def normals(V, F):
    n = np.zeros_like(V)
    for f in F:
        a = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]) if len(f) == 3 else np.cross(V[f[2]] - V[f[0]], V[f[3]] - V[f[1]])
        n[f] += a
    return norm(n)


def rings(V, F):
    """The open edges, as loops of points in order."""
    c = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): c[(a, b)] = c.get((a, b), 0) + 1
    nx = {b: a for (a, b) in c if (b, a) not in c}; out = []
    while nx:
        a, _ = next(iter(nx.items())); loop = []
        while a in nx: loop.append(a); a = nx.pop(a)
        out.append(loop)
    return out


def to_blender(name, V, F):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in V], [], F); me.update(); me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def from_blender(o):
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh()
    V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", V); F = [list(p.vertices) for p in me.polygons]; e.to_mesh_clear()
    return V.reshape(-1, 3), F


def finer(V, F, levels=1):
    o = to_blender("fine", V, F); m = o.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = levels; m.boundary_smooth = "PRESERVE_CORNERS"
    r = from_blender(o); bpy.data.objects.remove(o); return r


def fewer(V, F, faces):
    if len(F) * 2 <= faces: return V, F
    o = to_blender("less", V, F); m = o.modifiers.new("d", "DECIMATE"); m.ratio = faces / sum(len(f) - 2 for f in F); m.use_collapse_triangulate = True
    r = from_blender(o); bpy.data.objects.remove(o); return r


def drape(name, V, F, wall, pin, grow=0.0, frames=45, bend=0.5, mass=0.3, stiff=15, self_=False):
    """Hung on him by the cloth simulation: `pin` holds each point (0 free, 1 fast); `grow` cuts it larger than it lies."""
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, frames + 1; sc.frame_set(1)
    o = to_blender(name, V, F); g = o.vertex_groups.new(name="pin")
    for i, w in enumerate(pin):
        if w > 0: g.add([i], float(w), "REPLACE")
    c = o.modifiers.new("cloth", "CLOTH"); s = c.settings; s.quality = 8; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff / 3; s.bending_stiffness = bend
    s.tension_damping = s.compression_damping = 8; s.air_damping = 2; s.vertex_group_mass = "pin"; s.pin_stiffness = 1; s.shrink_min = -grow
    k = c.collision_settings; k.collision_quality = 4; k.distance_min = 0.004; k.use_self_collision = self_; k.self_distance_min = 0.004; c.point_cache.frame_start, c.point_cache.frame_end = 1, frames + 1
    for w in wall:
        if "hit" not in w.modifiers: w.modifiers.new("hit", "COLLISION"); w.collision.thickness_outer = 0.004; w.collision.cloth_friction = 12
    for f in range(1, frames + 2): sc.frame_set(f)
    r = from_blender(o); bpy.data.objects.remove(o); sc.frame_set(1)
    move = np.linalg.norm(r[0] - V, axis=1); print("draped", name, len(V), "points; moved", round(float(move.mean()), 4), "most", round(float(move.max()), 3)); return r


def holds(V, src, W, k=6):
    """Each point's hold on the bones, from the nearest points of what it lies on."""
    t = KDTree(len(src)); [t.insert(Vector(p), i) for i, p in enumerate(src)]; t.balance(); out = np.zeros((len(V), W.shape[1]))
    for i, p in enumerate(V):
        for _, q, d in t.find_n(Vector(p), k): out[i] += W[q] / (d * d + 1e-5)
    return out / out.sum(1, keepdims=True)


def ball(c, r, n=6, m=8, squash=(1, 1, 1)):
    V, F = [], []
    for i in range(n + 1):
        for j in range(m): a, b = np.pi * i / n, 2 * np.pi * j / m; V.append([np.sin(a) * np.cos(b) * squash[0], np.sin(a) * np.sin(b) * squash[1], np.cos(a) * squash[2]])
    for i in range(n):
        for j in range(m): F.append([i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m])
    return np.array(V) * r + np.array(c), F


def tube(P, r, n=8, cap=True):
    """A tube along a line of points, `r` thick at each."""
    P = np.array(P, float); r = np.broadcast_to(r, len(P)); V, F = [], []; d = norm(np.gradient(P, axis=0)); up = np.array([0.3, 0.9, 0.31])
    for p, t, q in zip(P, d, r):
        u = norm(np.cross(t, up)); w = np.cross(t, u)
        V += [p + q * (np.cos(a) * u + np.sin(a) * w) for a in 2 * np.pi * np.arange(n) / n]
    for i in range(len(P) - 1):
        for j in range(n): F.append([i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j])
    if cap: F += [list(range(n))[::-1], list(range((len(P) - 1) * n, len(P) * n))]
    return np.array(V), F


def turned(profile, c, m=24, warp=None):
    """Turned on a lathe about z: (radius, height) from the outside in."""
    V, F = [], []
    for r, z in profile:
        for j in range(m):
            a = 2 * np.pi * j / m; p = np.array([r * np.cos(a), r * np.sin(a), z]); V.append(warp(p, a) if warp else p)
    for i in range(len(profile) - 1):
        for j in range(m): F.append([i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j])
    return np.array(V) + np.array(c), F
