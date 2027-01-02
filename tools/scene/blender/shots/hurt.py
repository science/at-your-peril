"""
The night the hurt were brought off, and the morning after at Jersey (docs/design/night-pictures.md, groups G2, G3, G5 and G6): the beach by lantern, her gangway and her deck full of men, and Gorey in the first sun.
Every picture here is of plain figures (../folk.py), small, dark or turned away, over what week.py, deck.py and roads.py make. On the processor alone:
  THREADS=3 SET=hurt ../week.sh wounded-sand <folder> 24 0.25
On the beach the water's edge runs along X at nought, the land lies toward +Y and the sea toward -Y. On her deck X runs forward and Y to larboard, as in deck.py.
Nothing on the beach may show where it is: no white rock, mill, spire or lone tree, and not the shape of the sands (the user).
"""
import json
import os

import numpy as np
from mathutils import Quaternion

import deck
import folk
import gun
import roads
import room
import week
from folk import person
from kit import *  # noqa: F403
from week import DECK, GANG, NAVY, SLOP, WORK, view

GROUPS = [*week.GROUPS, "sun"]
VIEWS = {
    "wounded-gunwale": view((0.30, 5.9, 1.75), (-0.46, 0.9, 0.55), 30),
    "wounded-sand": view((1.5, -9.3, 1.35), (1.8, 6.0, 1.05), 25),
    "wounded-back": view((0.35, -7.2, 1.62), (-0.05, 6.0, 1.05), 26),
    "beach-last": view((0.0, -34.0, 2.45), (1.9, 0.0, 1.95), 29),
    "wounded-wood": view((0.0, -9.5, 1.62), (1.10, 13.0, 0.10), 34),
    "wounded-boat": view((-3.15, 4.95, 4.75), (0.95, 8.45, 0.42), 38),
    "wounded-side": view((-0.95, 1.45, 2.95), (-0.20, 5.0, 1.62), 38),
    "kergoat-down": view((-3.75, 5.05, 3.35), (0.35, 6.25, 0.75), 44),
    "wounded-deck": view((-7.5, 0.98, 3.55), (3.0, 0.42, 1.35), 44),
    "gorey-landing": view((5.5, -14.0, 2.5), (1.0, 60.0, 8.2), 30),
    "gorey-captain": view((-8.55, 30.10, 1.76 + 1.62), (-7.72, 33.6, 1.76 + 1.20), 40),
    "sands-drill": view((-3.38, 1.45, 2.95), (-10.0, 88.0, 5.0), 25),
    "gorey-weighing": view((-3.9, -4.5, 3.75), (-1.75, 2.2, 2.62), 38),
}
BREADTH = [("Armand", 1.0), ("Renouf", 0.98), ("AbbeTwo", 1.03), ("Ashby", 0.94), ("Penhallow", 1.02), ("Lisle", 0.97)]      # six bodies, and none of them the height he was
BROWNS = [(0.080, 0.058, 0.038), (0.058, 0.056, 0.052), (0.050, 0.042, 0.034), (0.095, 0.075, 0.050), (0.038, 0.046, 0.050), (0.070, 0.050, 0.036)]
HATS = ("hat:breton", "hat:breton", "hat:cap", "hat:breton", "hat:cap", None)
JACK = {"coat": NAVY, "breeches": (0.11, 0.105, 0.095), "stockings": (0.12, 0.12, 0.115)}


def build(state, name):
    bpy.context.scene.render.threads = int(os.environ.get("THREADS", 6))
    globals()["_" + name.replace("-", "_")](); return {}


# ---------------------------------------------------------------- people

def face(dx, dy): return math.atan2(dx, -dy)


def breton(k, pose, at, turn, floor=0.0, hat=True, more=(), **kw):
    """One of the men from the wood, the k-th: brown or grey, wide short breeches, a broad hat or a wool cap, here and there a sheepskin or a beard."""
    who, tall = BREADTH[k % 6]; r = random.Random(k * 13 + 5); wear = ["jacket", "breeches", *more]; h = HATS[k % len(HATS)]
    if hat and h: wear.append(h)
    if k % 4 == 0: wear.append("fleece")
    if k % 3 != 1: wear.append("beard")
    if hat and h and k % 5 == 2: wear.append("cockade")
    return person(who, pose, at, turn, floor, wear=tuple(wear), tone={"coat": BROWNS[k % 6], "breeches": BROWNS[(k + 3) % 6], "hair": [(0.05, 0.03, 0.018), (0.02, 0.016, 0.014), (0.16, 0.12, 0.09)][k % 3], "stockings": r.choice([(0.15, 0.13, 0.10), (0.10, 0.10, 0.095)])}, seed=k % 6, tall=tall, **kw)


def seaman(k, pose, at, turn, floor=0.0, hat=None, more=(), **kw):
    who, tall = BREADTH[(k * 2 + 1) % 6]; hat = hat or ("hat:round", "hat:cap")[k % 2]; return person(who, pose, at, turn, floor, wear=("jacket", hat, *more), tone=JACK, seed=k % 4, tall=tall, **kw)


def gait(k, **more):
    """A step of his own: no two of them put a foot down at the same moment or carry their heads alike, and here and there one limps upon a stick's length of leg."""
    r = random.Random(k * 31 + 7); q = r.choice((0.0, 0.10, 0.24, 0.76, 0.90, 1.0)); a, b = 0.42 - 0.62 * q, -0.20 + 0.62 * q; swing = r.uniform(-0.12, 0.30)
    return {"leg_l": ((0.04, a, -0.92), (0.02, a - 0.40 if a < 0.2 else 0.02, -0.92)), "leg_r": ((0.04, b, -0.92), (0.02, b - 0.40 if b < 0.2 else 0.02, -0.92)), "arm_l": ((0.20, -swing, -0.97), (0.06, 0.22 - swing, -0.96)), "arm_r": ((0.20, swing, -0.97), (0.06, 0.25 + swing, -0.95)), "bend": r.uniform(4, 20), "nod": r.uniform(-8, 20), "turn": r.uniform(-38, 38), "lean": r.uniform(-6, 6), **more}


def step(k): return {**folk.POSES["carries-end"], **{a: v for a, v in gait(k).items() if a in ("leg_l", "leg_r", "nod")}}      # with the end of a hurdle in his hands, and his own foot forward


# What a man does who sits or stands about with a hurt of his own: nobody only sits there. Laid over `sits-ground` or `stands`.
SITS = folk.POSES["sits-ground"]
DOES = {
    "drinks": {**SITS, "arm_r": ((0.25, 0.55, -0.75), (-0.28, 0.35, 0.90)), "nod": -12, "bend": 6},
    "ties": {**SITS, "arm_l": ((0.12, 0.80, -0.55), (-0.18, 0.92, -0.25)), "arm_r": ((0.12, 0.80, -0.55), (-0.18, 0.92, -0.25)), "bend": 38, "nod": 26},
    "tells": {**SITS, "turn": 42, "nod": 2, "arm_l": ((0.40, 0.35, -0.80), (0.20, 0.80, 0.45)), "bend": 10},
    "hears": {**SITS, "turn": -40, "nod": 8, "leg_l": ((0.30, 0.95, 0.05), (0.02, 0.98, -0.12)), "bend": 18},
    "sleeps": {**SITS, "bend": 26, "nod": 40, "lean": 14, "turn": 16, "leg_r": ((0.22, 0.98, 0.02), (0.02, 0.98, -0.10))},
    "nurses": {**SITS, "arm_l": ((0.10, 0.45, -0.85), (-0.80, 0.45, 0.25)), "arm_r": ((0.10, 0.30, -0.90), (-0.72, 0.62, 0.10)), "nod": 24, "lean": -8, "bend": 20},
    "looks": {**SITS, "arm_l": ((0.35, -0.45, -0.85), (0.10, -0.15, -0.98)), "bend": -8, "nod": -10, "turn": -26, "leg_l": ((0.16, 0.98, 0.05), (0.02, 0.98, -0.12))},
}


def middle(*p): return sum((Vector(q) for q in p), Vector()) / len(p)


# ---------------------------------------------------------------- what they carry and what lights them

def light(at, k=1.0, hang=False, turn=0.4):
    """A ship's lantern standing at a place, or hanging from it by its ring. Its flame is to be seen here, for these pictures are not moved by the page."""
    parts, panes, fl = room.lantern("hanging" if hang else "horn"); up = 0.0 if hang else 0.295; group(parts + panes, (at[0], at[1], at[2] + up), (0, 0, turn), "lantern"); z = at[2] + up + fl
    o = lathe("flame", [(0, -0.008), (0.0055, 0.0), (0.0045, 0.010), (0, 0.026)], at=(at[0], at[1], z), mat=deck.emit((1.0, 0.52, 0.17), 160 * k), seg=12); o.lightgroup, o.visible_shadow = "lantern", False; point("flamelight", (at[0], at[1], z + 0.004), 9.0 * k, 0.012, "lantern")
    if hang: point("spill", (at[0], at[1] - 0.05, at[2] - 0.34), 3.0 * k, 0.05, "lantern")       # what comes out below the foot of it as it swings
    return z


def hurdle(a, b, wide=0.68):
    """A hurdle pulled out of a hedge: rods woven about stakes, from one place to another."""
    a, b = Vector(a), Vector(b); d = b - a; l = d.length; stake, rod = timber((0.050, 0.034, 0.022), (0.18, 0.125, 0.078), "X", 60.0, 0.85, wear=0.6, dirt=0.9), timber((0.060, 0.045, 0.030), (0.24, 0.18, 0.12), "X", 90.0, 0.85, wear=0.5, dirt=0.9); n = 7; r = random.Random(4); g = []
    for k in range(n): x = l * (k + 0.5) / n; g.append(curve("stake", [(x, -wide / 2 - r.uniform(0.02, 0.07), 0), (x + r.uniform(-.02, .02), wide / 2 + r.uniform(0.02, 0.07), 0)], 0.016, stake, res=3))
    for k in range(15):
        y = -wide / 2 + wide * (k + 0.5) / 15; s = 1 if k % 2 else -1; g.append(curve("rod", [(-0.06 - r.uniform(0, .08) + (l + 0.15) * i / 28, y + r.uniform(-.004, .004), s * 0.017 * math.cos(math.pi * (n * i / 28 - 0.5) * 1.0)) for i in range(29)], 0.0095, rod, res=2))
    for y in (-wide / 2, wide / 2): g.append(curve("pole", [(-0.42, y, -0.02), (l / 2, y, -0.035), (l + 0.42, y, -0.02)], 0.021, stake, res=4))
    e = group(g, a, (0, 0, 0), "hurdle"); e.rotation_mode = "QUATERNION"; e.rotation_quaternion = d.to_track_quat("X", "Z"); return e


def blanket(who, wide=0.95, foot=1.0, head=-0.22, floor=0.0, color=(0.13, 0.115, 0.095), seed=0, gather=0.0):
    """A blanket or a piece of sail laid over somebody: it falls from the top of him to the ground on both sides. `head` and `foot` are how far it goes each way from his hips, toward his head and his feet."""
    bpy.context.view_layer.update(); pts = []
    for o in who.children:
        if o.type == "MESH": v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get("co", v); m = np.array(o.matrix_world); pts.append(v.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3])
    p = np.concatenate(pts); m = who.matrix_world; o = np.array(m.translation); ux, uy = np.array(m.to_3x3())[:, 0], np.array(m.to_3x3())[:, 1]; a, b, z = (p - o) @ ux, (p - o) @ uy, p[:, 2]; nx, ny = 46, 62; x, y = np.linspace(-wide / 2, wide / 2, nx), np.linspace(-foot, -head, ny); top = np.full((ny, nx), floor)
    i, j = np.round((a - x[0]) / (x[1] - x[0])).astype(int), np.round((b - y[0]) / (y[1] - y[0])).astype(int); ok = (i >= 0) & (i < nx) & (j >= 0) & (j < ny); np.maximum.at(top, (j[ok], i[ok]), z[ok])
    for _ in range(3): q = np.pad(top, 1, mode="edge"); top = np.maximum(top, np.maximum.reduce([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]]) - 0.028)      # it spans from high to high, and falls away steeply
    for _ in range(4): q = np.pad(top, 1, mode="edge"); top = (4 * top + q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 8
    v = []
    for jj in range(ny):
        for ii in range(nx): f = mnoise.noise((x[ii] * 5.0 + seed, y[jj] * 2.2, seed * 3.1)) + 0.5 * mnoise.noise((x[ii] * 11, y[jj] * 5, seed + 7.0)); q = o + ux * (x[ii] + 0.03 * mnoise.noise((y[jj] * 3, seed, 1.0))) + uy * (y[jj] + 0.03 * mnoise.noise((x[ii] * 4, seed, 5.0))); v.append((q[0], q[1], max(floor + 0.006, top[jj, ii] + 0.016 + 0.022 * f)))
    s = mesh("blanket", v, [(k * nx + i, k * nx + i + 1, (k + 1) * nx + i + 1, (k + 1) * nx + i) for k in range(ny - 1) for i in range(nx - 1)], cloth(color, 300.0, 0.95, 0.25, 0.7), True); t = s.modifiers.new("t", "SOLIDIFY"); t.thickness = 0.006; return s


# ---------------------------------------------------------------- the beach

def slope(y): return 0.052 * y + 0.0009 * max(0, y) ** 2 if y > 0 else max(0.17 * y, -1.05 + 0.02 * y)


def starlit():
    """The starlight is a sun to Blender, and would lie on the water as one."""
    bpy.data.objects["starlight"].visible_glossy = False


def beach(trees=24.0, wood_up=9.0):
    """A strip of wet sand between the water and a black wood, on a night without a moon."""
    week.night((0.020, 0.023, 0.029), (0.0060, 0.0085, 0.015), 0.95); starlit(); week.sea(0.06, 0.028)
    n = N("wetsand"); c = n.coords(); _, y, _ = n.sep(c); a, b = n.noise(n.map(c, (0.35, 1.1, 1)), 1.4, 6, 0.62), n.noise(c, 38.0, 4, 0.7); dry = n.rng(n.math("ADD", y, n.math("MULTIPLY", n.math("SUBTRACT", a, 0.5), 7.0)), 2.0, 13.0)
    rip = n.noise(n.map(c, (0.5, 3.2, 1)), 2.2, 4, 0.55); m = n.done(n.bsdf(n.mix(dry, (0.070, 0.056, 0.039), n.mix(n.rng(n.math("ADD", y, n.math("MULTIPLY", a, 3.0)), trees - 3.2, trees - 0.6), n.mix(a, (0.185, 0.150, 0.105), (0.255, 0.210, 0.150)), (0.012, 0.012, 0.008))), n.mix(dry, (0.16,) * 3, (0.92,) * 3), normal=n.bump(n.math("ADD", n.math("MULTIPLY", rip, 0.8), n.math("MULTIPLY", b, 0.10)), 0.55, 0.05)))
    X = np.concatenate([np.linspace(-60, -12, 40), np.linspace(-11.7, 11.7, 150), np.linspace(12, 60, 40)]); Y = np.concatenate([np.linspace(-14, -0.4, 40), np.linspace(-0.3, 16, 150), np.linspace(16.4, 60, 50)]); v = [(x, y, slope(y) + 0.045 * mnoise.noise((x * 0.35, y * 0.6, 2)) * min(1, abs(y) * 0.4 + 0.1) + 0.018 * mnoise.noise((x * 1.7, y * 2.3, 5)) + (0.35 * mnoise.noise((x * 0.12, y * 0.2, 8)) + 0.7 if y > 17 else 0) * min(1, max(0, y - 17) / 3)) for y in Y for x in X]; w = len(X)
    mesh("sand", v, [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(Y) - 1) for i in range(w - 1)], m, True); wood(trees, wood_up)


def wood(at=24.0, up=9.0, seed=3):
    """The edge of a wood: stems, low bushes, and crowns that close into one black mass. No tree stands by itself or above the others."""
    r = random.Random(seed); bark, leaf = plain((0.020, 0.017, 0.014), 0.95), N("leaf"); c = leaf.coords(); h = leaf.noise(c, 3.0, 5, 0.7); leaf = leaf.done(leaf.bsdf(leaf.mix(h, (0.006, 0.007, 0.005), (0.020, 0.021, 0.014)), 0.95, normal=leaf.bump(h, 1.0, 0.4), Specular_IOR_Level=0.1)); blobs = []
    for k in range(5):                                                      # five clumps of leaves, used over and over
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1.0); o = bpy.context.object; me = o.data
        for q in me.vertices: d = q.co.normalized(); q.co = d * (0.78 + 0.34 * mnoise.noise(d * 1.7 + Vector((k * 5, 0, 0))) + 0.22 * mnoise.noise(d * 4.5 + Vector((0, k * 5, 0))) + 0.17 * mnoise.noise(d * 11 + Vector((0, 0, k * 5))) + 0.10 * mnoise.noise(d * 24.0))
        me.materials.clear(); me.materials.append(leaf); blobs.append(me); bpy.data.objects.remove(o)
    def clump(p, s): o = link(bpy.data.objects.new("leaves", r.choice(blobs))); o.location = p; o.scale = (s[0], s[1], s[2]); o.rotation_euler = (r.random() * 0.6, r.random() * 0.6, r.random() * 6.3)
    for k in range(120):
        x = -52 + 104 * k / 119 + r.uniform(-0.7, 0.7); y = at + abs(r.gauss(0, 3.4)) + 1.2 * math.sin(x * 0.21); z = slope(min(y, 60)) + 0.2; h = up * r.uniform(0.62, 0.86); lean = r.uniform(-0.7, 0.7)
        curve("stem", [(x, y, z - 0.6), (x + lean * 0.3, y, z + h * 0.45), (x + lean, y + r.uniform(-0.4, 0.4), z + h)], r.uniform(0.09, 0.19), bark, radii=[1.25, 0.95, 0.6], res=3)
        for q in range(2): a = r.uniform(-1, 1); curve("bough", [(x + lean * 0.4, y, z + h * r.uniform(0.40, 0.6)), (x + lean + a * 1.4, y - r.uniform(0, 1.2), z + h * 0.86)], 0.05, bark, radii=[1.2, 0.5], res=2)
        clump((x + lean, y + r.uniform(-0.6, 0.8), z + h + r.uniform(-0.3, 0.6)), (r.uniform(1.7, 2.8), r.uniform(1.5, 2.3), r.uniform(1.3, 2.1)))
        if k % 2: clump((x + r.uniform(-1, 1), y - r.uniform(0.3, 1.8), z + 0.35), (r.uniform(0.8, 1.6), r.uniform(0.6, 1.1), r.uniform(0.5, 1.0)))
    for x in range(-60, 61, 5): clump((x, at + 9 + r.uniform(-1, 1), slope(at + 9) + up * 0.50), (5.2, 3.2, up * 0.50))      # and dark all behind the stems


def ground(y): return slope(y)


def pair_with_hurdle(x, y, dx, dy, ks, laid=0, long=1.9, cover=True):
    """Two men with a hurdle between them and one of the hurt upon it, going one way."""
    d = Vector((dx, dy, 0)).normalized(); t = face(d.x, d.y); ends = []
    for s, k in ((1, ks[0]), (-1, ks[1])): p = Vector((x, y, 0)) + d * s * (long / 2 + 0.24); _, q = breton(k, step(k + 2 if s > 0 else k), (p.x, p.y), t, ground(p.y)); ends.append(middle(q("middle_01_l"), q("middle_01_r")))
    a, b = ends[1] + d * 0.24, ends[0] - d * 0.24; hurdle(a, b); m = (a + b) / 2; e, _ = breton(laid, "lies", (m.x, m.y), t + math.pi, m.z + 0.02, hat=False, laid="back", more=("bound:leg_l:0.6",)); blankets = blanket(e, 0.62, 0.75, -0.20, m.z + 0.02, seed=laid) if cover else None; return a, b


def pick_a_back(x, y, dx, dy, k, boy):
    d = Vector((dx, dy, 0)).normalized(); t = face(d.x, d.y); z = ground(y); breton(k, "bears", (x, y), t, z); p = Vector((x, y, 0)) - d * 0.20; person("Lisle", "on-back", (p.x, p.y), t, z + 1.02, wear=("jacket", "breeches", "barefoot", "bound:leg_r:0.8"), tone={"coat": BROWNS[boy % 6], "hair": (0.10, 0.07, 0.045)}, seed=2, tall=0.88, ground=False)


def hand_chair(x, y, dx, dy, ks, sat):
    """Two of them with their hands locked under a third, his arms about their necks."""
    d = Vector((dx, dy, 0)).normalized(); t = face(d.x, d.y); side = Vector((-d.y, d.x, 0)); z = ground(y)
    for s, k, pose in ((1, ks[0], {"arm_r": ((0.02, 0.35, -0.94), (0.72, 0.50, -0.30)), "arm_l": ((0.10, 0.45, -0.88), (-0.60, 0.60, -0.10))}), (-1, ks[1], {"arm_l": ((0.02, 0.35, -0.94), (0.72, 0.50, -0.30)), "arm_r": ((0.10, 0.45, -0.88), (-0.60, 0.60, -0.10))})):
        p = Vector((x, y, 0)) + side * s * 0.50; breton(k, {**folk.POSES["shoulders"], **pose, "turn": -14 * s, "bend": 12, "lean": 5 * s}, (p.x, p.y), t, z)
    p = Vector((x, y, 0)) + d * 0.10; breton(sat, "carried", (p.x, p.y), t, z + 0.93, hat=False, more=("bound:leg_l:0.7",), ground=False)


def bottom(e, long):
    """The boards in the bottom of a boat, or the sea would be seen inside her."""
    o = mesh("bottom", [(t * long / 2, s * long * 0.115 * max(0.02, (1 - max(0, t) ** 2.7)) * (1 - 0.32 * max(0, -t) ** 2.4), 0.02) for s, ts in ((-1, np.linspace(-0.96, 0.9, 24)), (1, np.linspace(0.9, -0.96, 24))) for t in ts], [tuple(range(48))], timber((0.050, 0.034, 0.022), (0.20, 0.135, 0.085), "X", 40.0, 0.5, wear=0.7, dirt=0.9)); o.parent = e


def aboard(x, y=-4.25, turn=math.pi / 2, long=6.6):
    """Our own boat about the camera, her bow on the sand before us, two oars laid in along her."""
    bottom(week.boat((x, y, 0.10), turn, long, 0), long); wood_ = deck.stuff("7d5c38")
    for s in (-1, 1): curve("oar", [(x + s * 0.50, y - 2.6, 0.47), (x + s * 0.34, y + 1.9, 0.58)], 0.024, wood_, res=4)


def _wounded_sand():
    """From the side: they come down over the wet sand, and everybody who can walk is carrying somebody."""
    beach(21.0, 8.5); y = 5.2
    pair_with_hurdle(1.9, y, -1, -0.10, (0, 5), laid=1); e, q = breton(3, {**folk.POSES["holds-lantern"], "leg_l": ((0.05, -0.30, -0.96), (0.02, -0.45, -0.90)), "leg_r": ((0.05, 0.14, -1.0), (0.02, -0.05, -1.0))}, (-0.55, y - 0.35), face(1, 0.12), ground(y)); h = q("middle_01_r"); light((h.x + 0.02, h.y - 0.03, h.z - 0.02), 3.2, True)
    hand_chair(-2.75, y + 0.9, -1, -0.25, (1, 2), 4); pick_a_back(4.7, y + 0.5, -1, -0.15, 4, 3); r = random.Random(8)
    for k, (x, dy, dx, dy_) in enumerate(((3.4, 6.6, 0.4, 1), (-1.6, 7.9, 1, 0.8), (6.4, 9.4, -0.5, -1))): breton(k + 6, gait(k + 6), (x, y + dy), face(dx, dy_), ground(y + dy))      # some come down, and some go up again for others
    e, _ = breton(9, SITS, (-3.9, y + 3.6), face(-0.2, -1), ground(y + 3.6), hat=False, more=("bound:leg_l:0.6",)); breton(2, {**folk.POSES["stoops"], "nod": 24}, (-3.2, y + 3.9), face(-1, -0.5), ground(y + 3.9))      # one has set his man down to get his breath
    breton(5, {**gait(3), "arm_l": ((0.60, 0.45, 0.30), (0.10, 0.35, 0.93)), "turn": 40}, (0.2, y + 7.0), face(0.9, 0.5), ground(y + 7.0))      # and one waves the next on
    pick_a_back(2.2, y + 6.6, -1, -0.7, 8, 1)


def _wounded_back():
    """Their backs, and the boat's own stern in the corner: they go up again to the black edge of the wood for the next."""
    beach(25.0, 8.5)
    d = Vector((0.80, 0.60, 0)); m = Vector((-1.45, 5.0, 0)); hands = []
    for i, k in ((-1, 0), (1, 5)): p = m + d * i * 0.80; _, q = breton(k, "shoulders", (p.x, p.y), face(d.x, d.y), ground(p.y)); hands.append(q("middle_01_l"))
    z = Vector((0, 0, -0.42)); h = hurdle(hands[0] + z - d * 0.35, hands[1] + z + d * 0.35, 0.62); h.rotation_quaternion = h.rotation_quaternion @ Quaternion((1, 0, 0), 1.20)
    breton(3, {**folk.POSES["half-turned"], "arm_l": folk.HANG}, (1.35, 3.6), face(-0.2, 1), ground(3.6)); breton(4, {**gait(2), "turn": 0, "arm_l": ((0.12, 0.45, -0.88), (-0.45, 0.80, 0.10)), "arm_r": ((0.12, 0.45, -0.88), (-0.55, 0.75, 0.05)), "nod": 14}, (-3.6, 6.4), face(0.35, 1), ground(6.4))
    e, k = breton(1, {**folk.POSES["walks"], "arm_r": ((0.22, 0.10, -0.97), (0.10, 0.22, -0.97))}, (0.75, 9.6), face(-0.05, 1), ground(9.6)); h = k("middle_01_r"); light((h.x, h.y, h.z), 9.0, True)
    for i, (x, y) in enumerate(((2.6, 9.8), (-1.5, 11.6), (2.0, 13.4), (-3.9, 9.4), (3.5, 7.6), (-0.3, 15.2))): breton(i + 6, {**(g := gait(i + 6)), "turn": g["turn"] * 0.4, "bend": 10 + 0.7 * g["bend"], "nod": 6 + 0.5 * g["nod"]} if i != 1 else {**folk.POSES["half-turned"], "arm_l": folk.HANG}, (x, y), face(random.Random(i).uniform(-0.45, 0.45), 1), ground(y))
    aboard(0.15)


def _beach_last():
    """From the last boat: small figures at the water's edge, one lantern set down before them, and its line on the water."""
    beach(17.0, 9.5); light((0.4, 1.0, ground(1.0) + 0.02), 14.0); r = random.Random(5)
    # In knots, near and far, as they stood when the boat went, each at what he was at. The lantern reaches the nearest only.
    def one(k, pose, x, y, dx, dy, **kw): return breton(k, pose, (x, y), face(dx, dy), ground(y), **kw)
    one(6, {"arm_r": ((0.20, 0.35, -0.92), (-0.55, 0.70, 0.15)), "nod": 12}, 0.95, 1.9, -0.1, -1, hat=False)                             # he has his hat off
    e, _ = one(1, "lies", -2.0, 3.4, 0.5, -1, hat=False, laid="back", more=("bound:head:0",)); blanket(e, 0.7, 0.8, -0.2, ground(3.4), seed=2); one(2, "kneels", -2.7, 3.2, 1, 0.1); one(4, "stoops", -1.4, 4.3, -0.5, -1); one(9, DOES["nurses"], -3.7, 2.0, 0.9, -1)
    one(0, gait(1, bend=20, nod=22), -0.10, 6.4, 0.25, 1, more=("bound:leg_l:0.6",)); one(3, gait(4, arm_r=((0.92, 0.10, 0.12), (0.90, 0.12, -0.25)), turn=-20), -0.62, 6.3, 0.25, 1)       # one helps another up the sand again
    one(8, "wades", -0.75, -2.7, 0.10, -1); one(5, gait(5), 2.9, 9.0, 0.3, 1); one(10, gait(9, turn=48), 3.8, 8.2, 0.7, 0.8)                         # one has gone in to his knees; two have turned away already
    one(7, DOES["ties"], 3.0, 2.2, -0.6, -1); one(11, {**folk.POSES["stoops"], "bend": 22}, 3.75, 2.7, -1, -0.3); one(12, {"arm_l": ((0.30, 0.20, -0.93), (-0.70, 0.60, 0.10)), "arm_r": ((0.30, 0.20, -0.93), (-0.70, 0.60, 0.05)), "nod": 6}, 5.4, 5.4, -0.8, -1)
    pick_a_back(-5.6, 7.6, -0.3, 1, 4, 3); one(13, DOES["looks"], -5.6, 3.6, 0.6, -1); one(14, "looks-back", 1.5, 6.2, 0.2, 1); one(16, DOES["sleeps"], -4.8, 5.4, 0.2, -1)
    wood_ = deck.stuff("7d5c38")
    for s, x in ((-1, -3.9), (1, 4.3)):                                     # the blades of two oars, one at each side of the picture
        for k in range(2): d = Vector((s * (0.50 + 0.16 * k), 0.86, -0.10)).normalized(); a = Vector((s * 1.0, -34.4 - 0.6 * k, 0.66)); q = a + d * (5.0 - 0.3 * k); curve("oar", [tuple(a), tuple(q)], 0.026, wood_, res=3); b = box("blade", (0.14, 0.95, 0.02), tuple(q), mat=wood_, bev=0.004); b.rotation_mode = "QUATERNION"; b.rotation_quaternion = d.to_track_quat("Y", "X")


def _wounded_wood():
    """What Mr Lisle saw from the cutter's bow when he had landed the four: one man has come down into the water to hold her, and far up the sand the rest stand back on both sides of a lantern to let the four go through into the wood."""
    beach(19.0, 8.5); bpy.data.objects["starlight"].data.energy *= 0.45
    def one(k, pose, x, y, dx, dy, **kw): return breton(k, pose, (x, y), face(dx, dy), ground(y), **kw)
    # The four, from behind, going up between them: the count with his stick, his nephew with the box on his shoulder, the small priest with his bag, and she last, who has turned her head.
    e, q = person("Armand", {**gait(2), "arm_r": ((0.25, 0.45, -0.86), (0.05, 0.55, -0.80)), "bend": 16, "nod": 10, "turn": 0}, (1.15, 13.1), face(0.05, 1), ground(13.1), wear=("coat", "hat:round"), tone={"coat": (0.060, 0.036, 0.020), "hair": (0.5, 0.48, 0.44)}, seed=1, tall=1.0); h = q("middle_01_r"); curve("stick", [tuple(h), (h.x + 0.06, h.y + 0.10, ground(13.3))], 0.014, deck.stuff("2e2419"), res=3)
    person("Ashby", {**folk.POSES["shoulders"], "turn": -8}, (0.45, 11.9), face(0.12, 1), ground(11.9), wear=("coat", "hat:round"), tone={"coat": (0.016, 0.026, 0.018)}, seed=2, tall=1.0); box("chest", (0.52, 0.30, 0.26), (0.62, 11.9, ground(11.9) + 1.72), (0, 0, 0.3), mat=deck.stuff("7d5c38"), bev=0.01)
    _, q = person("AbbeTwo", {**gait(5), "bend": 12, "turn": 10}, (2.15, 11.8), face(-0.10, 1), ground(11.5), wear=("coat", "hat:round"), tone={"coat": (0.020, 0.018, 0.016)}, seed=3, tall=0.95); h = q("middle_01_l"); box("bag", (0.16, 0.36, 0.26), (h.x, h.y, h.z - 0.16), mat=deck.stuff("2e2419"), bev=0.05)
    person("Corlay", {**folk.POSES["walks"], "turn": 46, "arm_r": ((0.20, 0.35, -0.92), (-0.40, 0.55, -0.60))}, (1.85, 9.9), face(-0.05, 1), ground(9.9), wear=("gown", "hat:coif"), tone={"gown": (0.035, 0.024, 0.016)}, seed=1, tall=1.0)
    # He who has the lantern stands aside at the right of the way and holds it low, for their feet.
    _, q = one(3, {**folk.POSES["holds-lantern"], "turn": 22}, 2.75, 12.9, -1, -0.25); h = q("middle_01_r"); light((h.x, h.y, h.z), 24.0, True)
    # Those who stand back, no two alike: at the left one has his hat off, one holds up another with an arm about him, one sits with his leg out, one draws a boy back by the sleeve; at the right a man leans on a cut branch, two share a blanket, one kneels by him who lies.
    one(6, {"arm_r": ((0.20, 0.35, -0.92), (-0.55, 0.70, 0.15)), "nod": 12}, -0.62, 13.2, 1, -0.35, hat=False)
    one(0, {**gait(1), "bend": 24, "nod": 26, "lean": -8, "turn": 0}, -1.72, 12.2, 0.8, -1, more=("bound:leg_l:0.6",)); one(4, {"arm_l": ((0.92, 0.10, 0.12), (0.90, 0.12, -0.25)), "turn": -16, "nod": 4, "lean": 5}, -2.26, 12.4, 0.8, -1)
    one(1, {**DOES["nurses"]}, -3.35, 11.1, 0.7, -1, hat=False); one(7, {**folk.POSES["half-turned"], "arm_l": folk.HANG, "arm_r": ((0.60, 0.45, -0.60), (0.30, 0.80, -0.20))}, -3.85, 13.6, 1, -0.2); person("Lisle", {"turn": 20, "nod": -6, "lean": 4}, (-3.18, 13.9), face(0.9, -0.6), ground(13.9), wear=("jacket", "breeches", "hat:cap"), tone={"coat": BROWNS[2]}, seed=3, tall=0.84)
    _, q = one(5, {"arm_r": ((0.35, 0.50, -0.50), (-0.05, 0.70, 0.40)), "leg_r": ((0.06, 0.25, -0.95), (0.02, -0.45, -0.90)), "lean": -7, "bend": 10}, 4.05, 12.2, -0.8, -1, hat=False, more=("bound:leg_r:0.7",)); h = q("middle_01_r"); curve("branch", [(h.x, h.y, h.z + 0.25), (h.x + 0.05, h.y - 0.05, ground(12.2))], 0.020, deck.stuff("2e2419"), res=4)
    e, _ = one(8, {"arm_l": ((0.20, 0.45, -0.85), (-0.60, 0.60, 0.25)), "nod": 16}, 4.75, 14.0, -0.6, -1); one(9, {"arm_r": ((0.20, 0.45, -0.85), (-0.60, 0.60, 0.25)), "nod": -4, "turn": 24}, 5.26, 13.9, -0.6, -1)
    e, _ = one(2, "lies", 6.0, 11.2, 0.4, -1, hat=False, laid="back", more=("bound:head:0",)); blanket(e, 0.7, 0.8, -0.2, ground(11.2), seed=2); one(10, {**folk.POSES["kneels"], "nod": 30}, 6.66, 11.5, -1, 0.1)
    one(11, DOES["ties"], -5.1, 11.9, 0.5, -1); one(12, {"arm_l": ((0.30, 0.20, -0.93), (-0.70, 0.60, 0.10)), "arm_r": ((0.30, 0.20, -0.93), (-0.70, 0.60, 0.05)), "nod": 6}, -4.75, 14.7, 0.8, -1); pick_a_back(8.0, 13.9, -0.7, -1, 4, 3)
    # Behind these the light gives out, and there are others between the stems, of whom one sees the legs.
    for k, (x, y, w) in enumerate(((-9.9, 16.4, gait(3)), (-9.3, 16.9, {"bend": 14}), (-8.8, 16.5, "looks-back"), (-8.1, 17.6, {"turn": 22}), (-6.9, 16.3, "stands"), (-6.35, 16.5, {"lean": 9, "nod": 20, "arm_r": ((0.92, 0.10, 0.12), (0.90, 0.12, -0.25))}), (-5.6, 17.2, {"bend": 10, "turn": -20}), (-3.6, 16.2, {"turn": -30}), (-2.6, 15.3, {"arm_l": ((0.92, 0.10, 0.12), (0.90, 0.12, -0.25))}), (-2.05, 15.4, {"bend": 20, "nod": 22}), (-1.5, 16.6, gait(11)), (-0.2, 15.9, {"arm_l": ((0.30, 0.20, -0.93), (-0.55, 0.45, 0.60)), "nod": 10}), (0.35, 16.6, {"turn": 26}), (1.0, 17.5, {"lean": 5}), (2.9, 16.4, {"bend": 8, "lean": -6}), (3.35, 15.2, "half-turned"), (4.1, 16.8, {"nod": 18}), (5.9, 15.9, {"arm_r": ((0.35, 0.50, -0.50), (-0.30, 0.50, 0.70)), "nod": 16}), (6.4, 16.7, gait(8)), (7.1, 16.3, {"turn": 40, "bend": 6}), (8.9, 16.6, {"lean": 8, "bend": 12}), (9.4, 16.2, {"nod": -6, "turn": 14}), (10.3, 17.4, "looks-back"), (11.6, 16.8, {"nod": 14}))): one(k + 20, w, x, y, random.Random(k * 7).uniform(-0.7, 0.7), -1)
    # He who holds her: in the water to his ribs beside her stem, both hands on her gunwale, and his face turned back to the wood.
    aboard(0.50, -8.9); box("stem", (0.10, 0.16, 1.10), (0.50, -5.62, 0.36), mat=deck.stuff("7d5c38"), bev=0.01); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith("oar")]
    breton(13, {"arm_l": ((0.30, 0.80, -0.20), (-0.10, 0.95, -0.05)), "arm_r": ((0.15, 0.85, -0.30), (-0.25, 0.92, -0.05)), "bend": 16, "turn": 62, "nod": -4, "lean": 4}, (-0.20, -4.72), face(0.75, -1), -0.80, hat=True)


def _wounded_gunwale():
    """They get one in over the boat's side backwards (the user, 2026-12-31): his face to us, his shoulders over the gunwale already and his arms flung wide along it, his legs in the sea; two in the water have him by the hip and the armpit, and two in the boat by the arms."""
    beach(26.0, 8.0); bottom(week.boat((0.0, 0.0, 0.10), 0.0, 6.6, 0), 6.6); e = -0.80      # her bow to the left of us; the sea bed is let down here, for they stand in it
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith("sand")]
    him, _ = breton(1, {"arm_l": ((0.95, 0.02, 0.42), (0.92, 0.05, 0.40)), "arm_r": ((0.97, 0.0, 0.30), (0.95, 0.05, 0.16)), "leg_l": ((0.12, 0.22, -0.97), (0.05, -0.20, -0.98)), "leg_r": ((0.16, 0.50, -0.85), (0.02, -0.10, -1.0)), "bend": -10, "nod": 20, "turn": 12}, (0.0, 1.62), math.pi, -0.30, hat=False, more=("bound:head:0", "bound:leg_r:0.40")); him.rotation_euler.x = math.radians(-32)
    # Each of the four who lift has his own way of doing it (T286: no two in one posture). One has gone down to the neck of it and has his shoulder and both arms under the thigh; the other stands up straight, leans back and has him under the arm, and looks at his face.
    breton(0, {"arm_l": ((0.16, 0.90, -0.30), (-0.30, 0.90, 0.25)), "arm_r": ((0.10, 0.86, -0.46), (-0.10, 0.92, 0.30)), "leg_l": ((0.12, 0.80, -0.58), (0.02, -0.40, -0.90)), "leg_r": ((0.10, 0.20, -0.95), (0.02, -0.50, -0.86)), "bend": 44, "nod": -16, "turn": -10}, (0.70, 1.74), face(-1, -0.30), e - 0.30, hat=False)
    breton(3, {"arm_l": ((0.10, 0.86, -0.16), (-0.08, 0.90, 0.30)), "arm_r": ((0.22, 0.70, -0.62), (-0.10, 0.96, -0.12)), "leg_l": ((0.10, 0.36, -0.92), (0.02, 0.05, -1.0)), "leg_r": ((0.10, -0.26, -0.95), (0.02, -0.30, -0.95)), "bend": -7, "nod": -8, "turn": 14}, (-0.70, 1.44), face(1, -0.42), e, hat=False)
    # In the boat one hangs right over the side to get hold of him; the other sits back with a foot against her side and hauls upon his arm.
    seaman(0, {**folk.POSES["reaches-down"], "bend": 62, "arm_l": ((0.10, 0.70, -0.70), (-0.05, 0.60, -0.75)), "arm_r": ((0.10, 0.70, -0.70), (-0.05, 0.60, -0.75)), "turn": -16}, (0.62, 0.0), face(-0.18, 1), -0.12)
    seaman(1, {**folk.POSES["pulls"], "arm_l": ((0.06, 0.86, -0.40), (-0.06, 0.96, -0.22)), "arm_r": ((0.08, 0.90, -0.34), (-0.10, 0.98, -0.12)), "bend": -14, "nod": 10, "turn": -20, "lean": 8}, (-0.94, -0.16), face(0.42, 1), 0.02)
    seaman(3, {**folk.POSES["looks-back"], "arm_r": ((0.30, 0.30, -0.90), (0.10, 0.90, -0.10))}, (1.62, -0.10), face(0.9, 0.9), -0.05); light((-1.05, 0.30, 0.13), 3.0); light((1.05, 0.35, 0.13), 3.0); point("near", (0.55, 2.9, 1.25), 1.6, 0.05, "lantern")      # and a little of the lantern's light on his face
    # one with the other lantern on the side that is not the words'
    _, q = breton(4, {**folk.POSES["holds-high"], "nod": 6, "turn": 10}, (1.44, 2.05), face(-1, -0.35), e); light(q("middle_01_r"), 1.7, True)


# ---------------------------------------------------------------- her side and her deck

def _wounded_side():
    """One comes up her side in a chair on a tackle, clear of the deck. The man at the left takes the weight of it, his knees bent and both hands under the seat; the one at the right can do nothing for him, and holds out a hand; the third is on his knee and has his ankle. Composed anew (T298): the chair had three legs, and he at the left pushed."""
    week.ship(True); gun.rearm(); week.night(); starlit(); week.sea(0.12, 0.05); week.wet(); light((GANG - 0.66, 3.42, DECK), 3.2); week.low_coast(900, 22); x, y, z, t = GANG + 0.05, 4.62, DECK + 0.80, 0.08; c, s = math.cos(t), math.sin(t)
    wood_, hemp = timber((0.10, 0.060, 0.030), (0.30, 0.19, 0.10), "Z", 50.0, 0.6, wear=0.8, dirt=0.6), cloth((0.24, 0.18, 0.10), 260.0, 0.95, 0.25, 0.5); g = [box("seat", (0.44, 0.42, 0.030), (0, 0, 0), mat=wood_, bev=0.006)]
    g += [box("leg", (0.038, 0.038, 0.46), (sx * 0.19, -0.18, -0.23), mat=wood_, bev=0.004) for sx in (-1, 1)] + [box("post", (0.038, 0.038, 0.98), (sx * 0.19, 0.19, 0.04), mat=wood_, bev=0.004) for sx in (-1, 1)] + [box("rail", (0.36, 0.022, 0.075), (0, 0.19, h), mat=wood_, bev=0.004) for h in (0.26, 0.46)]
    top = (0.0, 0.02, 1.62); g += [curve("sling", [(sx * 0.225, sy * 0.21, -0.03), (sx * 0.21, sy * 0.17, 0.45), top], 0.013, hemp, res=4) for sx in (-1, 1) for sy in (-1, 1)] + [lathe("block", [(0, -0.10), (0.05, -0.07), (0.062, 0), (0.05, 0.07), (0, 0.10)], at=(0, 0.02, 1.76), mat=wood_, seg=24)] + [curve("fall", [(dx, 0.02, 1.84), (dx * 2.2, 0.02, 7.5)], 0.013, hemp, res=3) for dx in (-0.025, 0.0, 0.025)]
    group(g, (x, y, z), (0.05, 0, t), "chair")      # turned so that each of its four legs is seen by itself, and none behind his
    def at(a, b, h=0.0): return (x + a * c - b * s, y + a * s + b * c, z + h)
    e, _ = person("Lisle", {**folk.POSES["slung"], "arm_l": ((0.30, 0.55, -0.35), (-0.35, 0.10, 0.92)), "arm_r": ((0.16, 0.25, -0.95), (-0.20, 0.80, -0.20)), "bend": 4, "nod": 16}, (x, y + 0.02), t, z + 0.10, wear=("jacket", "breeches", "barefoot", "bound:leg_l:0.55", "bound:leg_l:0.82", "beard"), tone={"coat": BROWNS[0]}, seed=1, ground=False)
    lath = box("lath", (0.038, 0.50, 0.008), at(0.045, -0.53, 0.025), mat=timber((0.05, 0.035, 0.02), (0.2, 0.14, 0.09), "Y", 60.0, 0.8), bev=0.002); lath.rotation_euler = (0.17, 0.0, t)      # along the inner side of his leg, and no longer than to above the ankle
    low = {"leg_l": ((0.34, 0.80, -0.50), (0.02, -0.30, -0.95)), "leg_r": ((0.42, 0.52, -0.74), (0.06, -0.66, -0.75))}      # he sinks between his knees to get under it
    seaman(1, {**low, "arm_l": ((0.10, 0.66, -0.74), (-0.08, 0.95, -0.02)), "arm_r": ((0.14, 0.58, -0.80), (-0.06, 0.97, 0.10)), "bend": 40, "nod": -24, "grip": 50}, (x - 0.77, y - 0.50), face(1, 0.58), DECK, "hat:round")
    seaman(0, {"arm_l": ((0.16, 0.40, -0.88), (-0.05, 0.96, 0.10)), "arm_r": ((0.10, -0.05, -1.0), (0.05, 0.20, -0.97)), "leg_l": ((0.04, 0.10, -1.0), (0.02, -0.10, -1.0)), "nod": -10, "turn": 8, "bend": 4, "grip": 5}, (x + 0.80, y - 0.48), face(-1, 0.30), DECK, "hat:cap")
    seaman(3, {**folk.POSES["kneels"], "arm_l": ((0.12, 0.72, -0.60), (-0.20, 0.95, 0.02)), "arm_r": ((0.06, 0.74, -0.66), (-0.60, 0.80, -0.06)), "bend": 18, "nod": 14}, (x + 0.64, y - 1.26), face(-0.85, 1), DECK, "hat:cap")
    week.boat((GANG + 0.6, 6.5), 0.04, 7.2, 0, False, up=0.42, seed=9); point("below", (GANG - 0.6, 5.7, 1.35), 2.0, 0.06, "lantern")


def _kergoat_down():
    """He goes back down the side; the empty boat waits for him with six men and a lantern in her stern."""
    week.ship(True); gun.rearm(); week.night(); starlit(); week.sea(0.12, 0.05); climb = {"arm_l": ((0.30, 0.55, 0.10), (-0.10, 0.45, 0.88)), "arm_r": ((0.30, 0.55, -0.15), (-0.10, 0.50, 0.85)), "leg_l": ((0.08, 0.62, -0.78), (0.02, -0.12, -1.0)), "leg_r": ((0.06, 0.12, -1.0), (0.02, -0.25, -0.97)), "bend": 20, "nod": 38, "turn": 24}
    person("Armand", climb, (GANG, 5.42), 0.0, DECK - 1.62, wear=("coat", "hat:round", "cockade", "beard"), tone={"coat": (0.105, 0.062, 0.034), "breeches": (0.20, 0.17, 0.12), "hair": (0.15, 0.13, 0.11), "stockings": (0.02, 0.016, 0.013)}, seed=1, tall=1.0)
    b = week.boat((GANG + 0.95, 6.75, 0.10), 0.06, 7.0, 0, False); r = random.Random(3)
    for k, (x, y) in enumerate(((2.1, 0.42), (2.1, -0.42), (0.75, 0.48), (0.75, -0.46), (-0.75, 0.46), (-0.75, -0.46))): seaman(k, {**folk.POSES["sits"], "turn": r.uniform(-20, 20), "nod": r.uniform(-24, 4), **({"arm_l": ((0.45, 0.60, 0.45), (0.05, 0.25, 0.95)), "nod": -14, "turn": 48} if k == 5 else {"nod": -10, "turn": 52} if k == 3 else {"nod": -6, "turn": 34} if k == 4 else {})}, (GANG + 0.95 + x, 6.75 + y), face(-1, -0.1), 0.02 + 0.32, ground=False)
    light((GANG + 0.95 - 2.35, 6.62, 0.40), 2.4); point("onhim", (GANG - 0.95, 6.15, 1.05), 17.0, 0.08, "lantern"); bottom(b, 7.0); wood_ = deck.stuff("7d5c38"); [curve("oar", [(GANG + 0.95 - 1.9, 6.75 + s * (0.55 + 0.07 * k), 0.40 + 0.02 * k), (GANG + 0.95 + 2.6, 6.75 + s * (0.42 + 0.05 * k), 0.50 + 0.02 * k)], 0.024, wood_, res=3) for s in (-1, 1) for k in range(2)]


def lying(k, at, turn, floor=DECK, cover=True, pose=None):
    r = random.Random(k * 7 + 1); pose = pose or r.choice(("lies", {**folk.POSES["lies"], "turn": -22, "arm_r": ((0.25, 0.25, -0.95), (-0.55, 0.50, -0.30))}, {**folk.POSES["lies"], "leg_l": ((0.16, 0.62, -0.75), (0.04, -0.45, -0.85)), "turn": 30})); e, _ = breton(k, pose, at, turn, floor, hat=False, laid="back", more=(("bound:head:0",) if k % 4 == 1 else ("bound:arm_l:0.5",) if k % 4 == 3 else ())) if k % 3 or not cover else breton(k, {**folk.POSES["lies"], "leg_l": ((0.10, 0.62, -0.78), (0.03, -0.35, -0.92)), "leg_r": ((0.10, 0.40, -0.90), (0.03, -0.50, -0.85)), "nod": 22, "bend": 12}, at, turn, floor, hat=False, laid=("left", "right")[k % 2])      # every third on his side with his knees drawn up
    if cover: blanket(e, r.uniform(0.80, 1.05), r.uniform(0.80, 1.0), r.uniform(-0.42, -0.12), floor, r.choice([(0.13, 0.115, 0.095), (0.24, 0.215, 0.165), (0.085, 0.080, 0.080), (0.16, 0.12, 0.085)]), k)
    return e


def lifting():
    """Behind M. de Kergoat as he speaks (`kergoat-news`, a film picture in deck.py): two seamen hand another of them in at the gangway."""
    seaman(1, {**folk.POSES["shoulders"], "arm_l": ((0.12, 0.70, -0.60), (-0.35, 0.90, 0.10)), "arm_r": ((0.12, 0.70, -0.60), (-0.35, 0.90, 0.10)), "bend": 18, "nod": 6, "turn": 30}, (-0.02, 3.62), face(0.42, 1), DECK, "hat:cap")      # his back to us: he has him round the body
    seaman(0, {**folk.POSES["stoops"], "bend": 34, "nod": 20}, (0.86, 4.0), face(-1, 0.05), DECK, "hat:round")      # and he takes the legs
    breton(4, {**folk.POSES["carried"], "arm_l": ((0.45, 0.70, 0.05), (-0.30, 0.90, -0.25)), "arm_r": ((0.45, 0.70, 0.05), (-0.30, 0.90, -0.25)), "bend": 20, "nod": 34, "turn": 26}, (0.24, 4.06), face(-0.42, -1), DECK + 0.86, hat=False, more=("bound:leg_l:0.7", "bound:head:0"), ground=False)


def tended():
    """What the doctor and the eldest sister have about them (`doctor-sisters`, a film picture in deck.py): the man they have begun on, another who waits, the second sister with a bucket, and the youngest, who looks for a dry plank."""
    breton(2, {**SITS, "arm_r": ((0.42, 0.55, -0.70), (0.25, 0.90, 0.05)), "leg_l": ((0.16, 0.99, 0.04), (0.02, 1.0, -0.04)), "bend": -8, "nod": 8, "turn": 14}, (-2.48, 3.24), face(-0.45, -1), DECK, hat=False, more=("bound:leg_l:0.5",)); breton(5, DOES["looks"], (-1.15, 3.95), face(-0.5, -1), DECK, hat=False, more=("bound:arm_l:0.5",))
    person("Corlay", {**folk.POSES["walks"], "arm_r": ((0.16, 0.05, -0.99), (0.04, 0.12, -0.99)), "bend": 8, "nod": 12}, (-4.35, 3.75), face(0.9, 0.2), DECK, wear=("gown", "hat:coif"), tone={"gown": (0.050, 0.050, 0.060)}, seed=1, tall=1.07)
    wood_ = timber((0.10, 0.060, 0.030), (0.30, 0.19, 0.10), "Z", 50.0, 0.6, wear=0.8, dirt=0.6); group([lathe("bucket", [(0, 0), (0.105, 0), (0.135, 0.26), (0.125, 0.26), (0.10, 0.02), (0, 0.02)], mat=wood_, seg=40), curve("bail", [(-0.13, 0, 0.25), (0, 0, 0.42), (0.13, 0, 0.25)], 0.007, iron(0.2), res=4)], (-4.16, 3.60, DECK + 0.30), (0, 0, 0.6), "bucket")
    person("Corlay", {**folk.POSES["stands"], "arm_l": ((0.20, 0.40, -0.88), (-0.60, 0.60, 0.20)), "nod": 24, "turn": -26}, (-3.42, 4.05), face(-0.3, -1), DECK, wear=("gown", "hat:coif"), tone={"gown": (0.085, 0.060, 0.045)}, seed=2, tall=1.0)


def _wounded_boat():
    """From her rail, looking down: the cutter comes alongside with the first of them, her people at the last of their work with the oars and the hurt between their knees. Each of the seamen is at another thing, as they are when a boat comes in and the order is given to lay in the oars."""
    week.ship(False); gun.rearm(); week.night(); starlit(); week.sea(0.10, 0.05); boat = week.boat((0.55, 8.55, 0.0), -0.16, 6.9, 0); bottom(boat, 6.9); was = set(bpy.data.objects); wood_ = deck.stuff("7d5c38"); aft = face(-1, 0)
    for x in (1.80, 0.90, -0.90, -1.75): box("thwart", (0.20, 1.64 - 0.10 * abs(x), 0.035), (x, 0, 0.30), mat=wood_, bev=0.004)
    def oar(a, b): a, b = Vector(a), Vector(b); d = (b - a).normalized(); curve("oar", [tuple(a), tuple(b)], 0.024, wood_, radii=[0.9, 1.0], res=3); q = box("blade", (0.13, 0.85, 0.018), tuple(b), mat=wood_, bev=0.004); q.rotation_mode = "QUATERNION"; q.rotation_quaternion = d.to_track_quat("Y", "Z")
    # The bowman is on his feet and reaches for the ship with the boat-hook.
    seaman(0, {"arm_l": ((0.20, 0.85, -0.10), (-0.10, 0.95, 0.20)), "arm_r": ((0.20, 0.30, -0.80), (-0.10, 0.90, 0.10)), "leg_l": ((0.10, 0.45, -0.88), (0.02, -0.10, -1.0)), "bend": 16, "turn": -14}, (2.72, 0.0), face(1, -0.9), 0.05, "hat:round"); curve("hook", [(2.45, -0.02, 1.02), (4.15, -1.65, 1.72)], 0.019, wood_, res=3)
    # He behind him has stopped rowing: he holds his oar level and clear of the water, and looks up at the ship for the word (swung in over their heads it lay across two men's faces); the next, in his shirt, lies back at the end of his stroke and looks down at the man who has his jacket; the third holds water with his arms straight and watches his blade; the fourth has let his oar trail, and has both hands under the arms of one who was slipping.
    seaman(1, {**folk.POSES["sits"], "arm_l": ((0.25, 0.70, 0.20), (-0.10, 0.70, 0.55)), "arm_r": ((0.20, 0.70, -0.35), (-0.20, 0.85, 0.30)), "nod": -20, "turn": 24, "bend": 2}, (1.80, -0.34), aft, 0.42, "hat:cap", ground=False); oar((1.10, -0.05, 0.99), (1.50, -3.15, 0.45))
    person("Renouf", {**folk.POSES["sits"], "arm_l": ((0.38, -0.25, -0.88), (-0.15, 0.97, 0.10)), "arm_r": ((0.38, -0.25, -0.88), (-0.15, 0.97, 0.10)), "bend": -18, "nod": 34, "leg_l": ((0.12, 1.0, 0.0), (0.02, 0.70, -0.72))}, (0.90, 0.34), aft, 0.42, wear=("shirt", "hat:cap"), tone={**JACK, "shirt": (0.42, 0.39, 0.32), "coat": (0.42, 0.39, 0.32)}, seed=2, ground=False); oar((0.50, 0.02, 0.76), (0.05, 3.15, 0.06))
    seaman(2, {**folk.POSES["pulls"], "turn": 40, "nod": 8, "bend": 18}, (0.0, -0.36), aft, 0.42, "hat:round", ground=False); oar((-0.60, 0.05, 0.82), (-0.85, -3.05, -0.06))
    seaman(3, {**folk.POSES["reaches-down"], "leg_l": ((0.20, 1.0, 0.02), (0.02, 0.05, -1.0)), "leg_r": ((0.20, 1.0, 0.02), (0.02, 0.30, -0.95)), "bend": 46, "nod": 4, "turn": -18}, (-0.72, 0.36), aft, 0.42, "hat:cap", ground=False); oar((-0.70, 0.86, 0.66), (-3.7, 1.75, 0.02))
    # The coxswain leans out to see past them all, his hand on the tiller.
    seaman(5, {**folk.POSES["sits"], "arm_l": ((0.50, -0.45, -0.70), (0.20, -0.60, -0.50)), "arm_r": ((0.30, 0.40, -0.80), (0.10, 0.80, 0.05)), "lean": 15, "turn": -16, "nod": -4}, (-2.72, 0.20), face(1, 0), 0.43, "hat:round", ground=False); curve("tiller", [(-3.35, 0.0, 0.74), (-2.75, 0.34, 0.72)], 0.018, wood_, res=3)
    # Those between their knees. Two lie, the head of the one on the thighs of the other; one is being held up; two sit back to back on a thwart in one blanket each; one sits in the bows with his arm in his lap and looks up at the ship.
    breton(0, {**folk.POSES["lies"], "bend": 14, "nod": 20, "turn": -20}, (1.15, -0.12), math.pi / 2, 0.06, hat=False, laid="back", more=("bound:leg_l:0.6",))
    e, _ = breton(4, {**folk.POSES["lies"], "turn": 24, "nod": 14, "arm_r": ((0.25, 0.25, -0.95), (-0.55, 0.50, -0.30))}, (-0.22, 0.16), math.pi / 2, 0.06, hat=False, laid="back", more=("bound:head:0",)); blanket(e, 0.60, 0.05, -0.60, 0.06, (0.016, 0.022, 0.042), 3)      # the jacket of him who rows in his shirt
    breton(5, {**DOES["sleeps"], "bend": -12, "lean": -12, "nod": 30}, (-1.16, 0.26), face(-1, 0.10), 0.06, hat=False, more=("bound:arm_r:0.5",))
    e, _ = breton(2, {**folk.POSES["sits"], "nod": 34, "bend": 14, "arm_l": ((0.10, 0.30, -0.93), (-0.70, 0.60, 0.20)), "arm_r": ((0.10, 0.30, -0.93), (-0.70, 0.60, 0.05))}, (-1.88, -0.30), face(-1, 0), 0.42, hat=False, ground=False); blanket(e, 0.46, 0.50, 0.08, 0.30, (0.20, 0.175, 0.130), 5); e, _ = breton(7, {**folk.POSES["sits"], "nod": -14, "bend": -6, "turn": -24}, (-1.58, -0.30), face(1, 0), 0.42, ground=False); blanket(e, 0.46, 0.46, 0.10, 0.30, (0.085, 0.080, 0.080), 8)
    breton(1, {**DOES["nurses"], "nod": -20, "turn": 26, "lean": 0}, (2.20, 0.30), face(-1, -0.5), 0.06, hat=False)
    light((-0.72, -0.62, 0.06), 6.0); point("low", (0.45, -0.05, 1.00), 9.0, 0.10, "lantern"); point("fore", (1.95, 0.0, 1.10), 4.0, 0.10, "lantern")      # what of it is thrown back from their faces and the wet boards
    for o in set(bpy.data.objects) - was:
        if o.parent is None: o.parent = boat


def after_the_fight():
    """Behind the boy with the slate (`m3-hext-slate`, a film picture in deck.py): one man on his knees by a larboard gun that has just been fired, who coils its tackle down."""
    seaman(4, {**folk.POSES["kneels"], "turn": -30, "nod": 20}, (-1.30, 3.05), face(0.9, 0.5), DECK, hat="hat:round"); hemp = plain((0.24, 0.175, 0.10), 0.9)
    for k in range(4): curve("coil", [(-0.86 + (0.20 - 0.01 * k) * math.cos(t / 30 * 6.283), 3.28 + (0.17 - 0.01 * k) * math.sin(t / 30 * 6.283), DECK + 0.014 + 0.024 * k) for t in range(30)], 0.012, hemp, cyclic=True)


def morning_watch():
    """What is about the youngest sister as she sleeps against the slide of a gun (`sister-asleep`, a film picture in deck.py; she is photographed sitting, and is let down till she sits on the planks): her skirt over her knees with her wooden shoes at the end of it, the roll of bandage in her lap, and beyond her, between the guns, those who sleep under a sail."""
    x, y, t = -2.34, 2.96, -1.32; f, left = Vector((math.sin(t), -math.cos(t), 0)), Vector((math.cos(t), math.sin(t), 0)); at = Vector((x, y, DECK)); nu, nv, v = 60, 70, []
    def high(s): return float(np.interp(s, (0, 0.28, 0.42, 0.54, 0.70, 0.88, 1.02), (0.196, 0.200, 0.262, 0.290, 0.225, 0.140, 0.095)))      # one sees where her knees are
    for j in range(nv + 1):
        s = 0.02 + 1.00 * j / nv; top, wide = high(s), float(np.interp(s, (0, 0.4, 0.8, 1.02), (0.25, 0.30, 0.34, 0.37)))
        for i in range(nu + 1):
            u = i / nu * 2 - 1; over = abs(u) ** 3.2; fold = 0.012 * math.sin(u * 15 + 3.0 * mnoise.noise((s * 2.5, u, 2.0))) * (0.3 + s) + 0.014 * mnoise.noise((u * 3, s * 6, 7.0)); gap = -0.030 * math.exp(-(u / 0.16) ** 2) * (1 if s < 0.8 else 0.5); v.append(tuple(at + f * (s + 0.03 * mnoise.noise((u * 4, s, 1.0))) + left * wide * u + Vector((0, 0, max(0.004, (top + gap) * (1 - over) + fold * (1 - over))))))
    o = mesh("her skirt", v, [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)], cloth((0.070, 0.046, 0.030), 300.0, 0.95, 0.25, 0.7), True); q = o.modifiers.new("t", "SOLIDIFY"); q.thickness = 0.004
    for s in (-1, 1): p = at + f * (1.06 + 0.03 * s) + left * 0.10 * s; lathe("wooden shoe", [(0, 0), (0.026, 0.004), (0.038, 0.03), (0.042, 0.08), (0.041, 0.13), (0.034, 0.18), (0.020, 0.215), (0, 0.226)], at=tuple(p + Vector((0, 0, 0.045))), rot=(-0.30, 0.42 * s, t), mat=timber((0.16, 0.105, 0.060), (0.40, 0.29, 0.18), "Z", 50.0, 0.7, wear=0.7, dirt=0.7), seg=36)
    linen = cloth((0.58, 0.55, 0.47), 700.0, 0.95, 0.2, 0.4); p = at + f * 0.235 - left * 0.045 + Vector((0, 0, 0.232)); roll = lathe("roll", [(0, -0.055), (0.030, -0.055), (0.033, -0.050), (0.033, 0.050), (0.030, 0.055), (0, 0.055)], at=tuple(p), rot=(0, math.pi / 2, t + 0.25), mat=linen, seg=48, wobble=0.02)
    tail = []      # the half that is not rolled up yet, down over her knee
    for k in range(30): s = k / 29; c = p + f * (0.03 + 0.34 * s) - left * (0.10 * s + 0.02 * math.sin(s * 9)); z = high(0.24 + 0.34 * s) + 0.014 + 0.006 * math.sin(s * 17); tail += [(c.x + left.x * w, c.y + left.y * w, DECK + z) for w in (-0.045, 0.045)]
    mesh("tail", tail, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(29)], linen, True)
    # The sleepers: four under a piece of the old main topsail, each as he fell asleep, and one who sits up against the next gun with his head on his knees.
    for k, (px, py, a, pose, laid) in enumerate(((-0.72, 2.55, 1.45, "lies", "back"), (-0.05, 3.05, 1.75, {**folk.POSES["lies"], "leg_l": ((0.10, 0.62, -0.78), (0.03, -0.35, -0.92)), "leg_r": ((0.10, 0.40, -0.90), (0.03, -0.50, -0.85)), "nod": 22, "bend": 12}, "left"), (0.10, 1.75, 1.30, {**folk.POSES["lies"], "arm_r": ((0.55, 0.30, 0.55), (-0.60, 0.10, 0.50)), "turn": -24}, "back"))):
        e, _ = breton(k + 1, pose, (px, py), a, DECK, hat=False, laid=laid, more=("bound:head:0",) if k == 2 else ()); blanket(e, 0.95 + 0.1 * k, 0.95, (-0.22, -0.34, -0.10)[k], DECK, (0.33, 0.30, 0.23) if k != 1 else (0.24, 0.215, 0.165), k + 2)
    breton(4, {**SITS, "bend": 44, "nod": 30, "turn": 12, "arm_l": ((0.10, 0.85, -0.35), (-0.75, 0.50, 0.10)), "arm_r": ((0.10, 0.85, -0.45), (-0.70, 0.55, 0.0))}, (0.72, 2.75), face(-1, -0.35), DECK)


def _wounded_deck():
    """Her deck from abaft: there is nowhere to put a foot down for men, under coats and blankets and a piece of a sail, and one lantern that is carried."""
    week.ship(False); gun.rearm((2, 3, 4, 5)); gun.rearm((2, 3, 4, 5), -1); week.night((0.026, 0.030, 0.037), (0.008, 0.011, 0.019), 0.26); starlit(); week.sea(0.12, 0.05); r = random.Random(2); k = 0
    for row, (y0, way) in enumerate(((-2.35, 1), (-0.95, -1), (0.75, 1), (2.25, -1))):
        for i in range(13):
            x = -5.2 + i * 0.86 + r.uniform(-0.12, 0.12); k += 1
            if abs(x - 1.0) < 0.75 and abs(y0) < 1.3 or abs(x + 3.0) < 0.5 and row == 1: continue
            if r.random() < 0.24: breton(k, list(DOES.values())[k % 7], (x, y0 + r.uniform(-0.2, 0.2)), r.uniform(-2.6, 2.6), DECK, hat=r.random() < 0.5, more=("bound:arm_l:0.5",) if k % 2 else ()); continue
            lying(k, (x, y0 + r.uniform(-0.15, 0.15)), (0 if way > 0 else math.pi) + r.uniform(-0.22, 0.22))
    for x, y, t in ((-3.85, 3.55, 0.2), (-3.05, 3.6, -0.3), (-0.75, 3.55, 0.3), (0.05, 3.6, 0.0), (2.7, 3.6, -0.2), (-3.8, -3.55, 2.9), (-3.0, -3.6, 3.3), (-0.3, -3.6, 3.0), (2.6, -3.55, 3.2)): k += 1; breton(k, list(DOES.values())[(k * 3) % 7], (x, y), t + 0.5 * math.sin(k * 2.1), DECK)
    breton(3, {**folk.POSES["kneels"], "arm_r": ((0.14, 0.70, -0.65), (-0.15, 0.95, 0.15))}, (-2.55, -0.05), face(0.3, 1), DECK, hat=False); seaman(5, {**folk.POSES["stoops"], "bend": 50}, (2.0, -1.65), face(-0.2, 1), DECK, "hat:cap")      # one gives another to drink; a seaman lays a piece of sail over somebody
    e, q = person("Corlay", {**folk.POSES["holds-lantern"], "bend": 26, "nod": 14, "arm_l": ((0.12, 0.50, -0.86), (-0.10, 0.60, -0.75))}, (-1.55, 0.05), face(-0.5, -1), DECK, wear=("gown", "hat:coif"), tone={"gown": (0.055, 0.056, 0.064)}, tall=1.07); h = q("middle_01_r"); light(h, 1.7, True)
    seaman(1, {**folk.POSES["walks"], "arm_r": ((0.20, 0.10, -0.98), (0.10, 0.25, -0.96)), "leg_l": ((0.05, 0.75, -0.66), (0.02, -0.10, -1.0))}, (0.8, 1.55), face(-1, -0.2), DECK, "hat:round"); iron_ = iron(0.2); group([lathe("kettle", [(0, 0), (0.12, 0), (0.135, 0.06), (0.12, 0.17), (0.07, 0.20), (0, 0.21)], mat=iron_, seg=32), curve("bail", [(-0.11, 0, 0.17), (0, 0, 0.32), (0.11, 0, 0.17)], 0.007, iron_, res=3)], (0.72, 1.86, DECK + 0.42), (0, 0, 0), "kettle")


# ---------------------------------------------------------------- Gorey, the morning after, and her deck before light

RED, WHITE = (0.30, 0.030, 0.022), (0.46, 0.44, 0.38)


def soldier(k, pose, at, turn, floor=0.0, **kw):
    """One of the garrison: a red coat, white breeches, black gaiters and a round hat."""
    who, tall = BREADTH[(k + 3) % 6]; return person(who, pose, at, turn, floor, wear=("jacket", "hat:round"), tone={"coat": RED, "breeches": WHITE, "stockings": (0.03, 0.028, 0.026)}, seed=k % 3, tall=tall, **kw)


def woman(k, pose, at, turn, floor=0.0, **kw): return person(("Corlay", "AbbeTwo")[k % 2], pose, at, turn, floor, wear=("gown", "hat:coif"), tone={"gown": [(0.10, 0.045, 0.036), (0.055, 0.065, 0.085), (0.12, 0.095, 0.060), (0.050, 0.048, 0.046)][k % 4]}, seed=k % 3, tall=0.98, **kw)


def edge(y): return 8.5 + 0.075 * (y - 20) + 2.4 * math.sin(y * 0.055)                 # where the water stops, at each distance from us


def shore_at(x, y): d = edge(y) - x; return 0.055 * d + 0.0005 * max(0, d) ** 2 if d > 0 else 0.14 * d


def moor(name, at, turn): roads.moored(name, at, turn); next(o for o in bpy.data.objects if o.type == "EMPTY" and o.name.startswith(name) and o.location.x == at[0]).location.z = 0.0      # roads.py's water lies far below its castle's window


JETTY = 1.76                                    # how high one stands on it


def gorey():
    """The beach at Gorey with the sun just up behind us: the castle all gold over it, the broken jetty, the houses and the vessels in the road. Gives back the dice, for whoever is on it."""
    week.ship(False); moor("pelican", (46.0, 205.0), 2.55); paint = lambda c: plain(c, 0.55)
    roads.small(16, paint((0.030, 0.027, 0.022)), [(0.10, 17)]); moor("hoy", (24.0, 240.0), 2.9); roads.small(7, paint((0.055, 0.075, 0.085)), [(0.22, 6), (-0.2, 5)], False); moor("boat", (33.0, 118.0), 2.3)
    deck.CASTLE[:] = [-62.0, 390.0]; deck.shore(False, False); deck.world("sunup"); deck.sea(0.05, 0.05)
    for n in bpy.context.scene.world.node_tree.nodes:
        if n.type == "BACKGROUND": n.inputs[1].default_value *= 0.55                      # so that the sun is what one sees by
    n = N("shingle"); c = n.coords(); a, b, d = n.noise(c, 0.35, 5, 0.6), n.noise(c, 7.0, 4, 0.7), n.noise(c, 24.0, 3, 0.6); _, _, z = n.sep(c); wet = n.rng(z, 0.10, 0.62); col = n.mix(b, n.mix(a, (0.115, 0.095, 0.070), (0.175, 0.150, 0.115)), n.mix(a, (0.300, 0.260, 0.200), (0.235, 0.215, 0.180)))
    m = n.done(n.bsdf(n.mix(wet, (0.050, 0.041, 0.031), col), n.mix(wet, (0.22,) * 3, (0.95,) * 3), normal=n.bump(n.math("ADD", b, n.math("MULTIPLY", d, 0.4)), 0.8, 0.09))); X, Y = np.concatenate([np.linspace(-150, -40, 40), np.linspace(-39, 26, 170)]), np.concatenate([np.linspace(-6, 75, 180), np.linspace(77, 340, 60)]); w = len(X)
    mesh("shingle", [(x, y, min(shore_at(x, y), 6.5) + 0.10 * mnoise.noise((x * 0.35, y * 0.35, 1)) + 0.035 * mnoise.noise((x * 1.9, y * 1.9, 4))) for y in Y for x in X], [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(Y) - 1) for i in range(w - 1)], m, True); r = random.Random(4)
    # The jetty: great rough stones without mortar, its outer end fallen into the water, weed upon the lower courses.
    stone, weed = castle_stone(), plain((0.030, 0.034, 0.016), 0.6); x = -17.0
    while x < 12.5:
        l = r.uniform(0.9, 1.7); top = 1.75 - (0.0 if x < 6.5 else (x - 6.5) * 0.30) + r.uniform(-0.10, 0.08); y0 = 33.0 + 0.10 * x
        for q in range(4): h = 0.62; zz = top - h * (q + 0.5); rock((x + l / 2 + r.uniform(-.1, .1), y0 - 1.55 - 0.10 * q + r.uniform(-.06, .06), zz), (l * 0.99, 1.1, h * 1.02), weed if zz < 0.35 else stone, r)
        rock((x + l / 2, y0 + 0.5, top - 0.5), (l * 0.98, 3.2, 1.0), stone, r); x += l
    for k in range(26): x = 9.0 + abs(r.gauss(0, 3.4)); rock((x, 34.0 + r.gauss(0, 1.7), r.uniform(-0.35, 0.65) - 0.07 * (x - 9)), (r.uniform(0.6, 1.5), r.uniform(0.6, 1.3), r.uniform(0.4, 0.9)), weed if r.random() < 0.6 else stone, r, 0.5)
    for x in (-3.0, 5.2): curve("post", [(x, 31.6, -0.5), (x + 0.03, 31.6, 2.75)], 0.12, plain((0.075, 0.058, 0.040), 0.9), radii=[1.1, 0.9], res=4)
    # The foot of a wall behind the beach with a slip through it, and some low houses.
    for k in range(52):
        x = -118 + 2.3 * k
        if -56 < x < -49: continue
        for q in range(4): rock((x + (0.9 if q % 2 else 0), 92.0 + 0.10 * x + r.uniform(-.08, .08), shore_at(x, 92) * 0.55 + 0.4 + 1.05 * q), (2.28, 1.4, 1.04), stone, r)
    for x, y, w_, d_, h_, t_ in ((-104, 116, 11, 6, 3.4, 0.08), (-90, 113, 8, 6, 4.8, -0.05), (-79, 118, 10, 6, 3.2, 0.12), (-66, 114, 9, 6, 3.3, -0.10), (-44, 120, 10, 6, 5.0, 0.06), (-33, 116, 7, 6, 3.1, 0.2)): week.house(x, y, 4.6, w_, d_, h_, None, t_)
    fx, fy, fz = -34.0, 392.0, 92.0; curve("staff", [(fx, fy, 60), (fx, fy, fz + 9)], 0.22, plain((0.30, 0.27, 0.2), 0.8), res=2); union(fx, fy, fz + 3.6, 8.6, 5.0)
    d = bpy.data.lights.new("sun", "SUN"); d.energy, d.angle, d.color = 5.2, 0.012, (1.0, 0.74, 0.46); o = link(bpy.data.objects.new("sun", d)); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((-0.34, 0.90, -0.21)).to_track_quat("-Z", "Y"); o.lightgroup, o.visible_camera = "sun", False
    return r


def _gorey_landing():
    """From a boat off the broken jetty: the boats at the stones and on the shingle, and the people who come down with hurdles."""
    r = gorey(); top = JETTY; week.boat((6.2, 28.6, 0.0), 0.10, 6.6, 6, False, seed=21); week.boat((13.6, 25.0, 0.0), -0.35, 6.6, 6, True, seed=22); week.boat((3.4, 20.5, 0.12), 2.75, 5.8, 0, False)
    def carried(x, y, dx, dy, ks, z=None, red=False):
        d = Vector((dx, dy, 0)).normalized(); t = face(d.x, d.y); e = []; f = (lambda p: z) if z is not None else (lambda p: shore_at(p.x, p.y))
        for s, k in ((1, ks[0]), (-1, ks[1])): p = Vector((x, y, 0)) + d * s * 1.18; _, q = (soldier if red else breton)(k, step(k + 2 if s > 0 else k), (p.x, p.y), t, f(p)); e.append(middle(q("middle_01_l"), q("middle_01_r")))
        hurdle(e[1] + d * 0.24, e[0] - d * 0.24); m = middle(*e); q, _ = breton(ks[0] + 2, "lies", (m.x, m.y), t + math.pi, m.z + 0.02, hat=False, laid="back"); blanket(q, 0.66, 0.80, -0.15, m.z + 0.02, (0.33, 0.30, 0.24) if ks[0] % 2 else (0.13, 0.10, 0.075), ks[0])
    carried(-4.2, 33.2, -1, -0.06, (0, 1), top, True); carried(-11.5, 32.2, -1, -0.10, (2, 5), top, True); carried(-9.5, 22.0, -1, 0.25, (4, 3)); carried(-23.0, 40.0, -1, 0.7, (1, 2), None, True)
    for k, (x, y, pose, t) in enumerate(((3.0, 33.0, "reaches-down", face(0.3, -1)), (4.6, 33.2, "stoops", face(0.2, -1)), (1.2, 32.6, "stands", face(1, -0.4)))): soldier(k + 5, pose, (x, y), t, top)
    woman(0, {**folk.POSES["stoops"], "bend": 30}, (-5.0, 21.4), face(-0.9, 0.2), shore_at(-5.0, 21.4)); breton(7, DOES["nurses"], (-5.9, 21.6), face(0.4, -1), shore_at(-5.9, 21.6)); woman(1, "lifts", (-13.4, 25.5), face(1, -0.6), shore_at(-13.4, 25.5)); woman(2, "walks", (-17.5, 27.5), face(1, -0.5), shore_at(-17.5, 27.5)); woman(3, "stands", (-15.2, 30.6), face(0.8, -1), shore_at(-15.2, 30.6))
    for k, (x, y) in enumerate(((-7.4, 25.2), (-8.6, 26.0), (-10.0, 26.6), (-12.0, 29.4), (-20.5, 33.0))): e, _ = breton(k + 8, [DOES[w] for w in ("ties", "tells", "hears", "sleeps", "drinks")][k], (x, y), face(r.uniform(-0.8, 0.8), -1), shore_at(x, y)); 
    for k, (x, y, dx) in enumerate(((-2.6, 24.0, -1), (-19.0, 24.6, 1), (-27.0, 46.0, -1), (-30.0, 52.0, 1), (-14.6, 36.4, -1))): breton(k + 14, gait(k + 14), (x, y), face(dx, 0.3), shore_at(x, y) if y < 32 or x < -17 else top)
    person("Penhallow", {**folk.POSES["lifts"], "bend": 24}, (0.4, 20.0), face(1, 0.2), shore_at(0.4, 20.0) - 0.12, wear=("jacket", "breeches", "hat:cap", "beard"), tone={"coat": (0.05, 0.065, 0.085), "hair": (0.35, 0.33, 0.30)}, seed=3)      # a fisherman holds a boat in



SAND = 62.0                                     # where the water stops, off the rail


def sand_at(y): return max(-0.6, 0.016 * (y - SAND))


def _sands_drill():
    """From her rail as she goes by, the sun just up behind us: the wide sands under the castle, and on them those who came off the beach, who were being taught to march in step. The nearer line has broken to wave its hats; the further stands yet."""
    week.ship(False); deck.CASTLE[:] = [-40.0, 500.0]; deck.shore(False, False); deck.world("sunup"); deck.sea(0.06, 0.05); r = random.Random(11)
    for n in bpy.context.scene.world.node_tree.nodes:
        if n.type == "BACKGROUND": n.inputs[1].default_value *= 0.55
    n = N("sands"); c = n.coords(); a, b = n.noise(n.map(c, (0.03, 0.12, 1)), 1.0, 5, 0.6), n.noise(n.map(c, (0.5, 2.2, 1)), 1.0, 4, 0.7); _, _, z = n.sep(c); wet = n.rng(z, 0.05, 0.50); dry = n.mix(a, (0.30, 0.245, 0.165), (0.42, 0.35, 0.245))
    m = n.done(n.bsdf(n.mix(wet, (0.085, 0.068, 0.046), dry), n.mix(wet, (0.13,) * 3, (0.95,) * 3), normal=n.bump(b, 0.5, 0.05))); X, Y = np.linspace(-320, 300, 180), np.concatenate([np.linspace(SAND - 30, SAND + 70, 120), np.linspace(SAND + 74, 440, 60)]); w = len(X)
    mesh("sands", [(x, y, sand_at(y + 5 * math.sin(x * 0.021)) + 0.10 * mnoise.noise((x * 0.05, y * 0.11, 1)) * min(1, max(0, (y - SAND) / 10))) for y in Y for x in X], [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(Y) - 1) for i in range(w - 1)], m, True)
    at = lambda x, y: sand_at(y + 5 * math.sin(x * 0.021)); hat = plain((0.014, 0.012, 0.011), 0.9)
    def waved(q, k):
        h = q("middle_01_r"); lathe("waved", [(0, 0.115), (0.066, 0.112), (0.088, 0.085), (0.098, 0.03), (0.175, 0.02), (0.216, 0.032), (0.212, 0.022), (0.10, 0.0)], at=tuple(h), mat=hat, seg=20, rot=(r.uniform(-0.9, 0.5), r.uniform(-0.8, 0.8), 0))
    up = lambda k: {"arm_r": ((0.30 + 0.25 * math.sin(k * 2.3), 0.20 * math.cos(k * 1.7), 0.90), (0.35 * math.sin(k * 3.1), 0.15, 0.95)), "arm_l": ((0.25, 0.05 + 0.2 * (k % 3), -0.95), (0.10, 0.2 + 0.25 * (k % 2), -0.9)), "nod": -8 + 3 * (k % 4), "bend": 2 * (k % 4), "lean": 4 * math.sin(k * 1.9)}
    x = -31.0
    for k in range(20):                                             # the nearer line, and no two of them alike: most wave their hats, some both arms, some have come a few steps down the sand, one goes on marching
        px, py = x + r.uniform(-0.35, 0.35), 88.0 + r.uniform(-0.5, 0.6) - (r.uniform(1.0, 4.5) if k % 3 == 0 else 0); x += r.uniform(1.0, 1.9); t = r.uniform(-0.5, 0.5); f_ = at(px, py)
        if k == 6: breton(k, gait(k), (px, py), face(1, -0.1), f_)
        elif k % 7 == 3: breton(k, {**gait(k), "arm_l": up(k)["arm_r"], "arm_r": up(k + 5)["arm_r"]}, (px, py), t, f_)
        elif k % 5 == 4: breton(k, {"turn": 30, "arm_l": ((0.5, 0.5, -0.6), (-0.2, 0.9, 0.2))}, (px, py), t - 0.4, f_)
        else: _, q = breton(k, {**gait(k), **up(k)}, (px, py), t, f_, hat=False); waved(q, k)
    for k in range(19): px, py = -29.5 + 1.25 * k + r.uniform(-0.12, 0.12), 96.5 + r.uniform(-0.2, 0.2); breton(k + 31, {"turn": r.choice((0, 0, -25, 30, 12)), "nod": r.uniform(-6, 8), "lean": r.uniform(-4, 4)}, (px, py), r.uniform(-0.12, 0.12) + math.pi / 2 * (k % 9 == 4), at(px, py))
    soldier(3, {**gait(5), "arm_l": ((0.75, 0.10, 0.62), (0.25, 0.10, 0.95)), "arm_r": ((0.70, 0.20, 0.66), (0.45, 0.10, 0.90)), "nod": -10}, (-14.5, 82.6), face(-1, 0.9), at(-14.5, 82.6)); soldier(6, {"arm_l": ((0.3, -0.3, -0.9), (-0.6, -0.1, 0.5)), "turn": -20}, (-3.0, 92.0), face(-1, -0.2), at(-3.0, 92.0)); soldier(1, "walks", (-34.5, 94.0), face(1, 0.1), at(-34.5, 94.0))
    for k, (px, py) in enumerate(((-46, 118), (-44.5, 118.6), (18, 132), (-52, 140), (-16, 160))): (woman if k % 2 else breton)(k + 3, "stands" if k != 2 else "walks", (px, py), r.uniform(-0.6, 0.6), at(px, py))      # some who have come down from the houses to see
    week.boat((-38, 69.0, 0.12), 2.6, 5.8, 0, False, seed=9); fx, fy, fz = -12.0, 514.0, 92.0; curve("staff", [(fx, fy, 60), (fx, fy, fz + 9)], 0.22, plain((0.30, 0.27, 0.2), 0.8), res=2); union(fx, fy, fz + 3.6, 8.6, 5.0)
    d = bpy.data.lights.new("sun", "SUN"); d.energy, d.angle, d.color = 5.2, 0.012, (1.0, 0.72, 0.43); o = link(bpy.data.objects.new("sun", d)); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((-0.46, 0.86, -0.17)).to_track_quat("-Z", "Y"); o.lightgroup, o.visible_camera = "sun", False


def castle_stone(): return deck.granite_far((0.215, 0.185, 0.150))


def rock(at, size, mat, r, tumbled=0.05):
    o = box("stone", size, at, mat=mat, bev=min(size) * 0.13, seg=2); o.rotation_euler = tuple(r.uniform(-tumbled, tumbled) for _ in range(3)); return o


def union(x, y, z, w, h):
    """The union flag as it was before 1801: Saint George's cross upon Saint Andrew's, and nothing of Saint Patrick's."""
    n = N("union"); u, v, _ = n.sep(n.coords("UV")); f = lambda op, *q: n.math(op, *q); a, b = f("ABSOLUTE", f("SUBTRACT", u, 0.5)), f("ABSOLUTE", f("SUBTRACT", v, 0.5)); g = lambda q, t: f("LESS_THAN", q, t); salt = f("MINIMUM", f("ABSOLUTE", f("SUBTRACT", u, v)), f("ABSOLUTE", f("SUBTRACT", f("ADD", u, v), 1.0)))
    white = f("MAXIMUM", g(salt, 0.10), f("MAXIMUM", g(a, 0.10), g(b, 0.17))); red = f("MAXIMUM", g(a, 0.06), g(b, 0.10)); m = n.done(n.bsdf(n.mix(red, n.mix(white, (0.014, 0.022, 0.10), (0.62, 0.59, 0.52)), (0.36, 0.022, 0.022)), 0.9)); nx, ny = 24, 10; vs = [(x + w * i / nx, y + 0.55 * math.sin(i * 0.55 + 0.25 * j) * i / nx, z + h * j / ny - 0.9 * (i / nx) ** 2) for j in range(ny + 1) for i in range(nx + 1)]
    mesh("union", vs, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], m, True, uvs=[(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)])


def powdered(at, turn, tip=0.0):
    """His own hair from behind, powdered: brushed back close to the head, rolled over the ears, and tied in the nape with a black ribbon. `at`: the middle of his skull."""
    n = N("powder"); c = n.coords(); k = n.noise(n.map(c, (60, 60, 9)), 1.0, 4, 0.6); m = n.done(n.bsdf(n.mix(k, (0.30, 0.285, 0.26), (0.52, 0.50, 0.46)), 0.9, normal=n.bump(k, 0.6, 0.004))); g = []
    for c_, r_ in (((0, 0.012, 0.022), (0.082, 0.102, 0.100)), ((0, 0.055, -0.035), (0.070, 0.062, 0.070)), ((0.074, 0.000, -0.028), (0.020, 0.040, 0.024)), ((-0.074, 0.000, -0.028), (0.020, 0.040, 0.024))):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=c_); o = bpy.context.object; o.scale = r_; o.data.materials.append(m); bpy.ops.object.shade_smooth(); g.append(o)
    g += [curve("queue", [(0, 0.098, -0.065), (0, 0.122, -0.11), (0.004, 0.126, -0.18), (0.002, 0.118, -0.25)], 0.017, m, radii=[1.1, 1.0, 0.8, 0.35], res=8), curve("ribbon", [(-0.045, 0.118, -0.082), (-0.018, 0.128, -0.094), (0, 0.126, -0.092), (0.018, 0.128, -0.094), (0.045, 0.116, -0.080)], 0.012, plain((0.008, 0.008, 0.010), 0.6), radii=[1.5, 0.8, 1.3, 0.8, 1.5], res=6)]
    group(g, at, (tip, 0, turn), "hair")


def _gorey_captain():
    """On the jetty, from behind Captain d'Auvergne: he has stopped a hurdle as it went by, and has bent to hear what the man on it is saying, with a hand on its edge so that the bearers wait."""
    import seated
    r = gorey(); x, y, z = -7.80, 32.34, JETTY; seated.sit("PrinceThree", "standing-edge", (x, y), math.pi + 0.52, True, -z, math.radians(17))
    import numpy as np
    j = json.load(open(WORK + "PrinceThree-joints.json"))["head"]; L = np.load(WORK + "PrinceThree-standing-edge.npz")["lift"]; b, t = math.radians(17), math.pi + 0.52; v = Vector((0, j[1] * 0.01, j[2] * 0.01 + 0.075 + float(L) * 0.01 - seated.HIP)); v = Vector((0, v.y * math.cos(b) - v.z * math.sin(b), v.y * math.sin(b) + v.z * math.cos(b) + seated.HIP)); powdered((x - math.sin(t) * v.y, y + math.cos(t) * v.y, z + v.z), t, b + 0.22)
    m = Vector((x - 0.20, y + 0.78, z)); d = Vector((-1, 0.04, 0)).normalized(); e = []
    for s_, k in ((1, 0), (-1, 4)): p = m + d * s_ * 1.20; _, q = soldier(k, {**step(k), "leg_l": ((0.10, 0.06, -1.0), (0.04, 0.0, -1.0)), "leg_r": ((0.10, -0.04 * s_, -1.0), (0.04, -0.05, -1.0)), "turn": 34 * s_, "nod": 12 if s_ > 0 else -2, "bend": 8 if s_ > 0 else 3}, (p.x, p.y), face(d.x, d.y), z); e.append(middle(q("middle_01_l"), q("middle_01_r")))      # they wait: the one before looks round at the captain, and the other out over the sea
    hurdle(e[1] + d * 0.24, e[0] - d * 0.24); c = middle(*e); q, at = breton(2, {**folk.POSES["lies"], "turn": -52, "nod": 26, "arm_l": ((0.30, 0.55, -0.60), (0.10, 0.62, 0.55))}, (c.x, c.y), face(d.x, d.y) + math.pi, c.z + 0.02, hat=False, laid="back"); blanket(q, 0.66, 0.85, -0.05, c.z + 0.02, (0.24, 0.20, 0.145), 3)
    for k, (px, py, what) in enumerate(((-14.2, 33.6, "walks"), (-17.5, 40.0, "stands"))): woman(k + 1, what, (px, py), face(1 - k, -0.4), max(z, shore_at(px, py)) if px > -17 else shore_at(px, py))
    for k, (px, py, p) in enumerate(((-27.0, 52.0, "stands"), (-30.5, 55.0, "walks"), (-24.0, 60.0, "stoops"))): breton(k + 9, p, (px, py), face(r.uniform(-1, 1), -1), shore_at(px, py))


CAP = (-2.35, 0.0)                              # where her capstan is manned in the picture: the page's stands close abaft her main mast, where no man could walk round it


def _gorey_weighing():
    """Six in the evening at Gorey: seamen and Bretons together at the capstan bars, a boy sitting on the top of it, and the castle beyond with one window lit."""
    week.ship(False); gun.rearm((2, 3)); week.night((0.034, 0.039, 0.048), (0.009, 0.013, 0.022), 0.45); starlit(); week.sea(0.10, 0.04); deck.CASTLE[:] = [150.0, 560.0]; deck.shore(True, False); x, y = CAP; oak, iron_ = deck.stuff("7d5c38"), iron(0.2); bar = timber((0.12, 0.080, 0.045), (0.34, 0.24, 0.14), "X", 60.0, 0.6, wear=0.9, dirt=0.6)
    lathe("barrel", [(0, 0), (0.44, 0), (0.44, 0.08), (0.30, 0.16), (0.26, 0.70), (0.30, 0.86), (0.52, 0.88), (0.54, 0.93), (0.54, 1.10), (0.50, 1.14), (0, 1.14)], at=(x, y, DECK), mat=oak, seg=40); lathe("hoop", [(0.545, 0.90), (0.552, 0.92), (0.545, 0.94)], at=(x, y, DECK), mat=iron_, seg=40); n = 6
    for k in range(6): a = math.pi / 3 * k; box("whelp", (0.10, 0.11, 0.66), (x + 0.32 * math.cos(a), y + 0.32 * math.sin(a), DECK + 0.45), (0, 0, a), mat=oak, bev=0.01)
    for t in range(3): curve("messenger", [(x + 0.37 * math.cos(q), y + 0.37 * math.sin(q), DECK + 0.28 + 0.075 * t + 0.01 * q) for q in np.linspace(0, 6.28, 30)], 0.034, cloth((0.20, 0.15, 0.085), 260.0, 0.95, 0.25, 0.5), res=5)
    k = 0
    for i in range(n):
        a = 2 * math.pi * i / n + 0.30; u, w = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); curve("bar", [tuple(Vector((x, y, DECK + 1.01)) + u * 0.42), tuple(Vector((x, y, DECK + 1.01)) + u * 2.15)], 0.036, bar, radii=[1.15, 0.85], res=6)
        for d in (1.05, 1.72):                                              # they push the bar before them, breast to it
            p = Vector((x, y, 0)) + u * d - w * 0.50; t = face(w.x, w.y); pose = {"arm_l": ((0.16, 0.62, -0.72), (-0.05, 0.98, 0.10)), "arm_r": ((0.16, 0.62, -0.72), (-0.05, 0.98, 0.10)), "leg_l": ((0.05, 0.55 if k % 2 else -0.25, -0.88), (0.02, -0.20 if k % 2 else -0.70, -0.92)), "leg_r": ((0.05, -0.25 if k % 2 else 0.55, -0.88), (0.02, -0.70 if k % 2 else -0.20, -0.92)), "bend": 30, "nod": 6 + 6 * (k % 3)}
            (seaman if k % 3 == 0 else breton)(k, pose, (p.x, p.y), t, DECK); k += 1
    person("Lisle", {**folk.POSES["sits-ground"], "arm_l": ((0.35, 0.10, -0.95), (0.05, -0.05, -1.0)), "arm_r": ((0.35, 0.10, -0.95), (0.05, -0.05, -1.0)), "nod": 0, "turn": 20, "bend": 4}, (x, y), face(-0.4, -1), DECK + 1.14, wear=("jacket", "breeches", "barefoot"), tone={"coat": BROWNS[1], "hair": (0.10, 0.07, 0.045)}, seed=2, tall=0.80)
    light((x + 0.35, y - 2.75, DECK), 7.0)
    for q, (wx, wz) in enumerate(((150 + 20, 78),)): o = lathe("window", [(0.9, 0), (0.9, 1.9), (0, 1.9)], at=(wx, 560 - 1.5 + 14 + 20 - 12.4, wz), mat=deck.emit((1.0, 0.56, 0.20), 60), seg=10); o.lightgroup = "town"
