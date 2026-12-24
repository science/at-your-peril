"""Cuts an officer's coat, waistcoat and neckcloth to a figure's own shape, for the portrait studio (../studio.py).
  WORK  the folder outside the repository that holds <name>-Body.obj, -Face.obj and -joints.json (../shape.py)
  blender -b --factory-startup -P coat.py -- <name> <lieutenant|admiral> [look.png]
Centimetres. Unreal's y is turned over on the way in, so that here he faces -y with his left hand at +x. Nothing of Epic's is in what comes out:
the body is only the tailor's dummy."""
import json, math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

name, rank = sys.argv[sys.argv.index("--") + 1:][:2]
look = (sys.argv[sys.argv.index("--") + 3:] or [None])[0]
WORK = os.environ["WORK"]
J = {k: Vector((v[0], -v[1], v[2])) for k, v in json.load(open(f"{WORK}/{name}-joints.json")).items()}
for o in list(bpy.data.objects): bpy.data.objects.remove(o)


def ease(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def read(part):
    vs, fs = [], []
    for l in open(f"{WORK}/{name}-{part}.obj"):
        a = l.split()
        if a[0] == "v": vs.append((float(a[1]), -float(a[2]), float(a[3])))
        elif a[0] == "f": fs.append([int(i) - 1 for i in a[1:]])
    return vs, fs


def mesh(n, vs, fs, mat=None, smooth=True):
    m = bpy.data.meshes.new(n)
    m.from_pydata([tuple(v) for v in vs], [], fs)
    m.validate(); m.update()
    o = bpy.data.objects.new(n, m)
    bpy.context.scene.collection.objects.link(o)
    if mat: m.materials.append(mat)
    if smooth: m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    return o


def cloth(n, rgb, rough=0.85):
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value, b.inputs["Roughness"].default_value = (*rgb, 1), rough
    if n == "gilt": b.inputs["Metallic"].default_value = 1.0
    return m


BLUE, WHITE, LINEN, GILT = cloth("blue", (0.012, 0.018, 0.045)), cloth("white", (0.62, 0.59, 0.51)), cloth("linen", (0.78, 0.76, 0.71)), cloth("gilt", (0.83, 0.58, 0.22), 0.32)


def apply(o, kind, **kw):
    m = o.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)


# --- the dummy: his body with the arms let down from the way Unreal stands him, and what is under the coat only
vs, fs = read("Body")
DOWN = math.radians(24)
low = []
for v in vs:
    v = Vector(v)
    s = 1 if v.x > 0 else -1
    a, b = J["upperarm_" + ("l" if s > 0 else "r")], J["lowerarm_" + ("l" if s > 0 else "r")]
    along = (v - a).dot((b - a).normalized())
    w = ease(-5.5, 6.5, along) if abs(v.x) > 11 else 0
    if w:
        core = a + (b - a).normalized() * along                     # the coats of the time sat close on the arm: his is drawn in towards its bone
        v = core + (v - core) * (1 - 0.20 * w)
        v = a + Matrix.Rotation(s * DOWN * w, 3, "Y") @ (v - a)
    v.z -= 1.5 * ease(9, 19, abs(v.x)) * ease(138, 150, v.z)          # and sloped from the neck
    low.append(v)
fv, ff = read("Face")
# The body ends in a ragged edge on the breast, where the head's own model takes over: the two are sewn, cut off under the jaw, and stopped.
body = mesh("body", low + [Vector(v) for v in fv], fs + [[i + len(low) for i in f] for f in ff])
b = bmesh.new(); b.from_mesh(body.data)
bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > 163], context="VERTS")
bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.12)
bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=0)
b.to_mesh(body.data); print("AYP dummy", len(b.verts), "points,", sum(e.is_boundary for e in b.edges), "open edges"); b.free()
face = mesh("face", fv, ff, cloth("skin", (0.5, 0.3, 0.22), 0.5))
skin = BVHTree.FromPolygons([Vector(v) for v in fv] + low, ff + [[i + len(fv) for i in f] for f in fs])
hand = {s: (J["lowerarm_l" if s > 0 else "lowerarm_r"]) for s in (1, -1)}


def shell(n, out, mat, keep, voxel=0.9, rounds=14, loose=1.0):
    """The dummy's skin smoothed into a garment's, standing `out` off it; keep(v) says which of it is cloth."""
    o = mesh(n, [v.co for v in body.data.vertices], [list(p.vertices) for p in body.data.polygons], mat)
    apply(o, "REMESH", mode="VOXEL", voxel_size=voxel, use_smooth_shade=True)
    apply(o, "SMOOTH", factor=0.5, iterations=rounds)
    o.data.update()
    off = [v.co + v.normal * (out(v.co) if callable(out) else out) for v in o.data.vertices]
    for v, p in zip(o.data.vertices, off): v.co = p
    apply(o, "SMOOTH", factor=0.5, iterations=6)
    folds = []
    for v in o.data.vertices:                                       # slow folds where cloth is dragged: the arm's hollow, the elbow, a little across the breast
        p = v.co
        arm = ease(15.5, 20, abs(p.x))
        near = (Vector((abs(p.x), p.y, p.z)) - (J["upperarm_l"] + Vector((-2.5, -3, -10)))).length
        drag = ease(15, 3, near)
        q = Vector((abs(p.x) * 0.16 + p.z * 0.10, p.y * 0.12, p.z * 0.16 - abs(p.x) * 0.14 + (3 if p.x > 0 else 0)))
        folds.append(p + v.normal * loose * ((0.16 + 0.34 * arm + 0.9 * drag) * noise.noise(q * 1.9) + 0.30 * arm * noise.noise(Vector((p.x * 0.12, p.y * 0.12, p.z * 0.42)))))
    for v, p in zip(o.data.vertices, folds): v.co = p
    o.data.update()
    whole = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    b = bmesh.new(); b.from_mesh(o.data)
    bmesh.ops.delete(b, geom=[f for f in b.faces if not keep(f.calc_center_median())], context="FACES")
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context="VERTS")
    rim = [v for v in b.verts if v.is_boundary]
    for _ in range(25):                                             # the cut edge drawn fair, as shears would leave it
        to = {v: sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary), Vector()) / max(1, sum(e.is_boundary for e in v.link_edges)) for v in rim}
        for v in rim: v.co = v.co.lerp(to[v], 0.5)
    b.to_mesh(o.data); b.free()
    return o, whole


NECK = J["neck_01"].copy()
MID = 158.0                                                        # the pit of the neck, near enough


def opening(z):                                                    # half the width of the coat's opening at each height
    return 3.4 + 2.2 * ease(142, 156, z) + 5.5 * ease(122, 96, z)


def ring(p):                                                       # how far from the neck's own line
    return math.hypot(p.x, (p.y - (NECK.y + 0.6)) * 0.92)


def coat_is(p):
    if p.z < 90 or (p.y < J["spine_05"].y and abs(p.x) < opening(p.z)): return False
    return not (ring(p) < 9.4 and p.z > 148) and p.z < 168


def vest_is(p):
    return 92 < p.z < 156 and abs(p.x) < 15 and p.y < J["spine_05"].y + 2 and not (abs(p.x) < 5.2 * ease(143, 153, p.z) + 0.1 and p.z > 143)


def out(p):                                                        # a coat stands off more at the breast and the arm's hollow than on the shoulder
    return 1.7 + 0.9 * ease(142, 128, p.z) * ease(19, 15, abs(p.x)) - 0.5 * ease(16, 21, abs(p.x))


coat, coat_all = shell("coat", out, BLUE, coat_is)
vest, vest_all = shell("vest", 0.95, WHITE, vest_is, rounds=20, loose=0.25)
shirt, shirt_all = shell("shirt", 0.45, LINEN, lambda p: 138 < p.z < 161 and abs(p.x) < 12 and p.y < NECK.y + 3, loose=0.6)


def front(tree, x, z, off, start=-60):
    """The point of a garment met from before him, and `off` out from it."""
    p, n, _, _ = tree.ray_cast(Vector((x, start, z)), Vector((0, 1, 0)))
    if p is None: return None
    if n.y > 0: n = -n
    return p + n * off


def strip(n, rows, mat, thick=0.32, closed=False, level=1):
    """A piece of cloth from a grid of points (rows of equal length), with a thickness and a rounded edge."""
    w = len(rows[0])
    vs = [p for r in rows for p in r]
    fs = [[i * w + j, i * w + (j + 1) % w, (i + 1) * w + (j + 1) % w, (i + 1) * w + j] for i in range(len(rows) - 1) for j in range(w if closed else w - 1)]
    o = mesh(n, vs, fs, mat)
    apply(o, "SOLIDIFY", thickness=thick, offset=0)
    apply(o, "SUBSURF", levels=level, render_levels=level)
    return o


def soft(rows, times=2):
    """The rows evened, so that a strip laid on a rough shell lies like cloth."""
    for _ in range(times):
        rows = [[(rows[i][j] * 2 + rows[max(0, i - 1)][j] + rows[min(len(rows) - 1, i + 1)][j]) / 4 for j in range(len(rows[0]))] for i in range(len(rows))]
        rows = [[(r[j] * 2 + r[max(0, j - 1)] + r[min(len(r) - 1, j + 1)]) / 4 for j in range(len(r))] for r in rows]
    return rows


def button(n, at, way, r=1.05):
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=20, v_segments=10, radius=1)
    for v in b.verts:
        v.co.z = max(-0.1, v.co.z) * 0.34
        d = math.hypot(v.co.x, v.co.y)
        if 0.78 < d < 0.93: v.co.z += 0.05                          # the raised rim
    m = bpy.data.meshes.new(n); b.to_mesh(m); b.free()
    o = bpy.data.objects.new(n, m); bpy.context.scene.collection.objects.link(o)
    o.matrix_world = Matrix.Translation(at) @ way.to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Scale(r, 4)
    m.materials.append(GILT); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    return o


FACING = WHITE if rank == "lieutenant" else BLUE
TOP, FOOT = 155.6, 112.0
for s in (1, -1):
    rows, ups = [], 34
    for i in range(ups):
        z = TOP + (FOOT - TOP) * i / (ups - 1)
        wide = 9.4 - 3.0 * ease(150, 118, z) - 4.4 * ease(150.5, 157, z)
        row = []
        for j in range(12):
            u = j / 11
            x = opening(z) - 0.5 + wide * u
            lift = 0.66 + 0.55 * math.sin(math.pi * u) * (0.6 + 0.4 * math.sin(z * 0.33 + s)) + 0.9 * (1 - u) ** 6      # rolled where it is turned back
            p = front(coat_all, s * x, z + 1.6 * u * ease(146, 154, z), lift)
            row.append(p if p is not None else row[-1].copy())
        rows.append(row)
    rows = soft(rows)
    strip(f"lapel{s}", rows, FACING, 0.34)
    for k in range(9):                                              # nine a side, on the lapel's outer edge
        i = 1 + (ups - 4) * k / 8
        r = rows[int(i)]
        n = (r[9] - r[11]).cross(rows[int(i) + 1][10] - r[10]).normalized()
        if n.y > 0: n = -n
        button(f"button{s}{k}", r[10] + n * 0.24, n, 1.0)
        if rank == "admiral":                                       # gold lace to each buttonhole
            half = [[r[c].lerp(rows[int(i) + 1][c], t) + n * 0.24 for t in (-0.35, 0, 0.35)] for c in range(1, 10)]
            strip(f"hole{s}{k}", half, GILT, 0.12)

# --- the standing collar, open in front, a little away from the neck, its top edge rolling out
rows = []
for i in range(9):
    h = i / 8
    row = []
    for j in range(49):
        t = math.radians(-146 + 292 * j / 48)                      # from his right front round the back to his left
        d = Vector((math.sin(t), math.cos(t) * 1.05, 0))
        r = 9.7 - 1.0 * math.sin(math.pi * h * 0.55) + 0.9 * h ** 3
        fore = ease(0.2, 1.0, -math.cos(t))
        hit = coat_all.ray_cast(Vector((NECK.x, NECK.y + 0.6, 190)) + d * 10.2, Vector((0, 0, -1)))[0]
        base = (min(hit.z, 159.5) if hit is not None else 154) - 0.5
        row.append(Vector((NECK.x, NECK.y + 0.6, 0)) + d * r + Vector((0, -0.6 * h * (1 - fore), base + (6.6 - 0.8 * fore) * h)))
    rows.append(row)
rows = [r for r in rows]
for _ in range(8): rows = [[(r[j] * 2 + r[max(0, j - 1)] + r[min(48, j + 1)]) / 4 for j in range(49)] for r in rows]
strip("collar", rows, BLUE, 0.55)
edge = WHITE if rank == "lieutenant" else GILT
rows = [[p + (p - Vector((NECK.x, NECK.y + 0.6, p.z))).normalized() * 0.12 for p in r] for r in rows]
strip("collar-edge", [[p + Vector((0, 0, 0.16)) for p in rows[-1]], [p.lerp(q, 0.35) + (p - Vector((NECK.x, NECK.y, p.z))).normalized() * 0.32 for p, q in zip(rows[-1], rows[-2])]], edge, 0.22)

# --- the neckcloth: wound twice, its folds running round and sinking to the front; then the knot, and its ends over the shirt's frill
rows = []
for i in range(40):
    h = i / 39
    row = []
    for j in range(96):
        t = 2 * math.pi * j / 96
        d = Vector((math.sin(t), math.cos(t), 0))
        fore = ease(0.0, 1.0, -math.cos(t))
        z = 156.2 + 9.6 * h - 2.0 * fore * (1 - 0.35 * h)
        c = Vector((0, NECK.y + 0.4 + (z - 160) * -0.13, z))
        hit = skin.ray_cast(c, d, 14)
        r = (hit[3] if hit[0] is not None and hit[3] < 9.5 else 7.0)
        row.append(c + d * (min(r, 7.9) + 0.75 + 0.75 * math.sin(math.pi * min(1, h * 1.12))))
    rows.append(row)
for _ in range(4): rows = [[(r[j] * 2 + r[j - 1] + r[(j + 1) % 96]) / 4 for j in range(96)] for r in rows]      # the throat's own shape gone
for i in range(40):
    h = i / 39
    for j in range(96):
        t = 2 * math.pi * j / 96
        d = Vector((math.sin(t), math.cos(t), 0))
        slant = 4.6 * h + 0.42 * math.sin(t + 0.7) + 0.20 * math.sin(2 * t) + 0.55 * noise.noise(Vector((d.x * 1.6, d.y * 1.6, h * 2.2)))
        f = slant % 1.0                                             # each turn of it laps over the one below: a slow swell and a quick fall
        fold = 0.62 * (f ** 0.8 if f < 0.86 else (1 - f) / 0.14 * 0.886) - 0.3
        fold += 0.20 * noise.noise(Vector((d.x * 4 + 9, d.y * 4, h * 11)))
        rows[i][j] += d * fold * (0.35 + 0.65 * math.sin(math.pi * min(1, 0.08 + h)))
strip("neckcloth", rows, LINEN, 0.3, closed=True)


def tail(n, a, b, wide, seed, lift, mat=LINEN, pleats=3.0, cup=0.5):
    """A hanging end of linen from a to b, gathered at the top."""
    rows = []
    for i in range(22):
        h = i / 21
        w = wide * (0.34 + 0.66 * ease(0, 0.55, h))
        row = []
        for j in range(25):
            u = j / 24 * 2 - 1
            p = a.lerp(b, h) + Vector((u * w, 0, -0.5 * abs(u) * h))
            y = front(vest_all, p.x, min(p.z, 153), 0)
            deep = (y.y if y is not None else p.y) - lift
            depth = 0.42 * math.sin(u * math.pi * pleats + seed + 1.4 * h) * (1.15 - 0.45 * h) + 0.5 * noise.noise(Vector((u * 2 + seed, h * 3, seed)))
            row.append(Vector((p.x, min(p.y, deep) + depth - cup * (1 - u * u), p.z)))
        rows.append(row)
    return strip(n, soft(rows, 1), mat, 0.16)


low_front = rows[13][48] + Vector((0, -0.9, 0))
breast = min(p.y for p in rows[2]) - 0.8
tail("frill-l", Vector((1.0, breast + 0.6, 153.5)), Vector((2.0, low_front.y, 137.5)), 3.4, 0.3, 0.7, pleats=4.5)
tail("frill-r", Vector((-1.0, breast + 0.6, 153.5)), Vector((-1.7, low_front.y, 137.5)), 3.4, 2.1, 0.7, pleats=4.5)
tail("end-l", low_front + Vector((0.5, -0.4, 0.2)), Vector((2.7, breast - 1.0, 146.5)), 2.5, 1.1, 2.0, pleats=1.6)
tail("end-r", low_front + Vector((-0.5, -0.5, 0.2)), Vector((-1.8, breast - 1.0, 145.0)), 2.6, 4.0, 2.3, pleats=1.6)
rows = []
for i in range(14):                                                 # the knot
    a = math.pi * i / 13
    row = []
    for j in range(24):
        t = 2 * math.pi * j / 24
        r = max(0.02, math.sin(a)) ** 0.7 * (1 + 0.13 * math.sin(4.5 * a * 2 + 0.9 * math.sin(t)) + 0.16 * noise.noise(Vector((math.cos(t) * 2, math.sin(t) * 2, a * 2))))
        row.append(low_front + Vector((1.55 * math.cos(a), -0.5 + 1.0 * r * math.cos(t), 0.2 + (1.35 + 0.35 * abs(math.cos(a))) * r * math.sin(t))))
    rows.append(row)
strip("knot", rows, LINEN, 0.1, closed=True)

for k in range(6):                                                  # the waistcoat's own buttons
    z = 140 - 5.6 * k
    p = front(vest_all, 0.5, z, 0.1)
    button(f"vest{k}", p, Vector((0, -1, 0.05)), 0.72)

if rank == "admiral":                                               # two epaulettes: strap, crescent, bullion
    for s in (1, -1):
        a = J["upperarm_l" if s > 0 else "upperarm_r"]
        def on(x, y, off=0.3):
            p, n, _, _ = coat_all.ray_cast(Vector((s * x, y, 190)), Vector((0, 0, -1)))
            return p + (n if n.z > 0 else -n) * off if p is not None else Vector((s * x, y, a.z))
        strip(f"strap{s}", soft([[on(9.5 + 9.2 * i / 11, a.y + 0.3 + (j / 8 - 0.5) * (5.4 + 1.4 * ease(6, 11, i)), 0.55 + 0.25 * math.sin(math.pi * j / 8)) for j in range(9)] for i in range(12)]), GILT, 0.5)
        c = on(19.6, a.y + 0.3, 0.6)
        for ringn, r in enumerate((4.4, 3.8)):
            strip(f"crescent{s}{ringn}", [[c + Vector((s * (r + 0.55 * math.cos(q)) * math.cos(t) * 0.62, (r + 0.55 * math.cos(q)) * math.sin(t), 0.55 * math.sin(q) - 1.6 * math.cos(t) * 0.62 + 0.2 * ringn)) for q in np.linspace(0, 2 * math.pi, 10, endpoint=False)] for t in np.linspace(-1.75, 1.75, 40)], GILT, 0.05, closed=True)
        for k in range(34):
            t = -1.65 + 3.3 * k / 33
            top = c + Vector((s * 4.5 * math.cos(t) * 0.62, 4.5 * math.sin(t), -1.9 * math.cos(t) * 0.62))
            sway = Vector((s * (0.9 + 0.3 * math.sin(k * 2.3)) * math.cos(t), 0.9 * math.sin(t), -6.6))
            strip(f"bullion{s}{k}", [[top + sway * h + Vector((0.36 * math.cos(q) * (1 + 0.12 * math.sin(h * 60)), 0.36 * math.sin(q) * (1 + 0.12 * math.sin(h * 60)), 0)) for q in np.linspace(0, 2 * math.pi, 8, endpoint=False)] for h in np.linspace(0, 1, 26)], GILT, 0.02, closed=True, level=0)

# --- the garments given a thickness
for o, thick in ((coat, 0.4), (vest, 0.3), (shirt, 0.15)):
    apply(o, "SOLIDIFY", thickness=thick, offset=0)
    apply(o, "SUBSURF", levels=1, render_levels=1)

# --- one object for each cloth, with its pattern laid in centimetres from the side it faces
bpy.data.objects.remove(body)
made = {}
for m in (BLUE, WHITE, LINEN, GILT):
    parts = [o for o in bpy.data.objects if o.type == "MESH" and o is not face and o.data.materials and o.data.materials[0] == m]
    if not parts: continue
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = parts[0]; o.name = o.data.name = f"{name}-{m.name}"
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    uv = b.loops.layers.uv.new("cm") if not b.loops.layers.uv else b.loops.layers.uv[0]
    for f in b.faces:
        n = f.normal; k = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            p = l.vert.co
            l[uv].uv = ((p.y, p.z) if k == 0 else (p.x, p.z) if k == 1 else (p.x, p.y))
    bmesh.ops.triangulate(b, faces=b.faces)
    b.to_mesh(o.data); b.free()
    made[m.name] = o
    print("AYP cloth", o.name, len(o.data.polygons), "faces", flush=True)
bpy.ops.object.select_all(action="DESELECT")
for o in made.values(): o.select_set(True)
bpy.ops.export_scene.fbx(filepath=f"{WORK}/{name}-coat.fbx", use_selection=True, global_scale=0.01, apply_unit_scale=True, axis_forward="-Z", axis_up="Y", mesh_smooth_type="FACE", add_leaf_bones=False, bake_anim=False)

if look:
    sc = bpy.context.scene
    sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = "CYCLES", 40, True
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "OPTIX"; p.get_devices()
    for d in p.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"
    sc.render.resolution_x = sc.render.resolution_y = 900
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.06, 0.08, 1)
    sc.view_settings.view_transform = "AgX"
    for at, e, c in (((90, -120, 210), 260000, (0.75, 0.87, 1)), ((-130, -60, 130), 90000, (1, 0.62, 0.35))):
        l = bpy.data.lights.new("l", "AREA"); l.energy, l.size, l.color = e, 70, c
        lo = bpy.data.objects.new("l", l); sc.collection.objects.link(lo); lo.location = at
        lo.rotation_euler = (Vector((0, 0, 150)) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens, cam.data.clip_end = 70, 5000
    cam.location = (38, -165, 160); cam.rotation_euler = (Vector((0, 0, 152)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = look; bpy.ops.render.render(write_still=True)
print("AYP coat done", flush=True)
