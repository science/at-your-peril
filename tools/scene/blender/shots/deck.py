"""
The quarterdeck and waist of the Pelican, from the game's own shape of her (../../shipshape.ts writes it; the drawing of the page): her planks, paint, iron and canvas are made here, for a
photograph. X runs forward, Y to larboard, Z up, metres, from her own middle at the water; her deck is at 1.0. She lies in Gorey roads with the castle over the rail.
States: `night` (a horn lantern on the planks and the town's few lights), `morning` (grey and bright), `sunup` (the sun low and warm over her starboard side, SUN), `dusk` (the last yellow in the west), `dawn` (a pale line in the east, and she `sailing`); `lantern:x:y[:power[:z[:turn]]]`, the lantern on the planks there, or on a keg, so that its flame is z high; `castle:x:y`, the
castle there, as she has swung to her anchor; `casks`, `binnacle`; `bag:roll|sack|chest:x:y:turn`, a passenger's things on the planks; `arms:x:y:long`, a chest of arms against her side, to sit on; `biscuit:x:y:z:turn:lean`, half of one; `nospar`, without the spare spar on the booms; `open:x`, her larboard side taken away there; `offing`, nothing over the rail but the sea; and the men on her (../seated.py), whose feet are on her deck.
"""
import bmesh
import os

import numpy as np

import props as P
import room
import seated
from kit import *  # noqa: F403

GROUPS = ["sky", "sun", "lantern", "town"]
SUN = (0.35, 0.86, -0.36)                      # which way its light goes at `sunup`; ../../unreal/sitting.py has the same for the men
SHAPE = os.path.expanduser("~/dev/at-your-peril/tools/scene/raw/jersey/ship/pelican.obj")
DECK = 1.0
VIEWS = {
    "above": {"at": (-6.0, -9.0, 11.0), "look": (0.5, 0.6, 1.0), "lens": 24, "size": (2560, 1440)},
    "waist": {"at": (-1.5, -1.6, 2.60), "look": (1.6, 3.6, 1.75), "lens": 24, "size": (3840, 2160)},
    "castle": {"at": (-8.2, 2.9, 2.75), "look": (-60.0, 640.0, 30.0), "lens": 70, "size": (2560, 1440)},
    "plan": {"at": (-5.0, 0.0, 21.0), "look": (-5.0, 0.01, 1.0), "lens": 44, "size": (2560, 1440)},
    "gangway": {"at": (-3.3, -3.0, 2.55), "look": (-2.7, 4.0, 1.85), "lens": 26, "size": (3840, 2160)},
    "aft": {"at": (-11.0, 1.2, 2.60), "look": (3.0, 0.2, 1.6), "lens": 24, "size": (3840, 2160)},
}
VIEWS.update(still_views("deck"))


def stuff(name):
    """What each colour of the page's drawing is made of here."""
    wood = lambda d, l, a="X": timber(d, l, a, 40.0, 0.62, wear=0.6, dirt=0.7, grey=0.25)
    hemp = cloth((0.17, 0.125, 0.070), 260.0, 0.95, 0.25, 0.5)
    return {"1b1a18": lambda: oldpaint((0.020, 0.019, 0.018), (0.09, 0.06, 0.035), "X", 0.42, 0.45, 0.5), "3b2a1b": lambda: wood((0.030, 0.019, 0.011), (0.110, 0.072, 0.042)),
            "cfc5ad": lambda: cloth((0.46, 0.415, 0.325), 240.0, 0.95, 0.2, 0.7), "37373b": lambda: iron(0.10), "6e5c40": lambda: hemp, "75644a": lambda: hemp,
            "8c3b26": lambda: oldpaint((0.155, 0.036, 0.024), (0.13, 0.08, 0.045), "X", 0.55, 0.75, 0.9), "c39a45": lambda: oldpaint((0.47, 0.30, 0.085), (0.13, 0.08, 0.045), "X", 0.5, 0.4, 0.6),
            "7d5c38": lambda: wood((0.060, 0.034, 0.017), (0.230, 0.140, 0.075)), "86653f": lambda: wood((0.075, 0.042, 0.020), (0.270, 0.165, 0.085), "Z"), "a88d66": lambda: wood((0.11, 0.075, 0.042), (0.33, 0.24, 0.145)),
            "b8913f": lambda: oldbrass(0.6), "e3ddcf": lambda: oldpaint((0.50, 0.475, 0.40), (0.13, 0.08, 0.045), "X", 0.5, 0.5, 0.7), "2e2419": lambda: wood((0.018, 0.013, 0.009), (0.060, 0.043, 0.028), "Y"),
            "e2dac6": lambda: cloth((0.50, 0.46, 0.37), 200.0, 0.95, 0.2, 0.6), "1a140f": lambda: cloth((0.016, 0.013, 0.010), 260.0, 0.9, 0.1, 0.4),
            "ffffff-map": side}.get(name, lambda: plain((0.5, 0.45, 0.35), 0.6))()


@once
def side():
    """Her side without: copper to the water, black above, and the broad band along her ports a dull yellow."""
    n = N("side"); c = n.coords(); _, _, z = n.sep(c); m = n.noise(c, 6.0, 5, 0.6)
    band = n.math("MULTIPLY", n.rng(z, 1.02, 1.05), n.rng(z, 1.80, 1.77)); copper = n.rng(z, 0.16, 0.12)
    col = n.mix(band, (0.018, 0.017, 0.016), (0.42, 0.26, 0.075)); col = n.mix(copper, col, n.mix(m, (0.10, 0.055, 0.035), (0.10, 0.13, 0.10)))
    inside = n.node("ShaderNodeNewGeometry").outputs["Backfacing"]; col = n.mix(inside, n.mix(m, (0.165, 0.038, 0.025), (0.095, 0.026, 0.019)), col)
    return n.done(n.bsdf(col, 0.5, normal=n.bump(m, 0.2, 0.004)))


def ship(aloft, planks=True, open_at=None):
    """Her parts, one object to a material; the deck laid afresh in planks. `open_at`: her larboard bulwark is taken away for a man's height each way of there, for a camera that looks in along a gun."""
    v, faces, lines, now, was = [], {}, {}, None, None
    for l in open(SHAPE):
        k = l[0]
        if k == "v": v.append(tuple(map(float, l.split()[1:])))
        elif k == "u":
            now = l.split()[1]
            if now == "8c3b26" and was == "ffffff-map": now = "twice"      # the page draws her side twice, once for each face of it
            was = now
        elif k == "f": faces.setdefault(now, []).append(tuple(int(i) - 1 for i in l.split()[1:]))
        elif k == "l": lines.setdefault(now, []).append(tuple(int(i) - 1 for i in l.split()[1:]))
    v = np.array(v, np.float32)
    faces.pop("twice", None); faces.pop("ffffff", None)              # and her people, who are not wanted
    for name, f in faces.items():
        f = np.array(f); deck = name == "sail-ffffff-map" and np.ptp(v[np.unique(f)][:, 2]) < 0.5
        if name.startswith("sail-"):
            zz = v[f].mean(1)[:, 2]; flat = zz < 1.2
            if flat.any(): deck_edge(v[np.unique(f[flat])])
            f = f[~flat]
            if not aloft or not len(f): continue
            mat = canvas()
        else: mat = stuff(name)
        q, at = np.unique(np.round(v[f.reshape(-1)], 4), axis=0, return_inverse=True); at = at.reshape(-1, 3)
        at = at[(at[:, 0] != at[:, 1]) & (at[:, 1] != at[:, 2]) & (at[:, 0] != at[:, 2])]
        if open_at is not None: c = q[at].mean(1); at = at[~((abs(c[:, 0] - open_at) < 1.7) & (c[:, 1] > 3.98) & (c[:, 2] > 1.08) & ~((c[:, 2] < 1.88) & (abs(c[:, 0] - open_at) < 0.36) & (name in ("37373b", "3b2a1b"))))]
        if name == "6e5c40": at = without_hoops(q, at)
        if not len(at): continue
        o = mesh("ship " + name, [tuple(map(float, p)) for p in q], [tuple(map(int, t)) for t in at], mat, True); bpy.context.view_layer.objects.active = o
        o.data.set_sharp_from_angle(angle=0.6)
    for name, ls in lines.items():
        r, m = (0.011 if "1a14" in name else 0.009), stuff(name[5:])
        c = bpy.data.curves.new(name, "CURVE"); c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", r, 2
        for a, b in ls:
            if np.linalg.norm(v[a] - v[b]) < 0.02: continue
            s = c.splines.new("POLY"); s.points.add(1); s.points[0].co, s.points[1].co = (*map(float, v[a]), 1), (*map(float, v[b]), 1)
        c.materials.append(m); link(bpy.data.objects.new(name, c))


def without_hoops(q, at):
    """The drawing's gun tackles stand up beside each gun like a hoop, as no rope does (the user, 2026-12-30): every piece of rope inboard that is over 40 cm high is left out."""
    to = list(range(len(q)))
    def root(i):
        while to[i] != i: to[i] = to[to[i]]; i = to[i]
        return i
    for a, b, c in at.tolist(): to[root(a)] = root(b); to[root(b)] = root(c)
    r = np.array([root(i) for i in range(len(q))]); low, high, wide = np.full(len(q), 99.0), np.full(len(q), -99.0), np.zeros(len(q))
    np.minimum.at(low, r, q[:, 2]); np.maximum.at(high, r, q[:, 2]); np.maximum.at(wide, r, abs(q[:, 1])); hoop = (high - low > 0.4) & (low < 1.6) & (high < 2.3) & (wide < 4.4)
    return at[~hoop[r[at[:, 0]]]]


@once
def canvas(color=(0.52, 0.475, 0.375)):
    n = N("canvas"); c = n.coords(); m, w = n.noise(c, 2.2, 5, 0.6), n.noise(c, 60.0, 3, 0.6)
    return n.done(n.bsdf(n.mix(m, color, tuple(q * 0.74 for q in color)), 0.9, normal=n.bump(w, 0.2, 0.004)))


@once
def planking():
    return timber((0.150, 0.110, 0.070), (0.42, 0.335, 0.230), "X", 34.0, 0.72, spec=0.18, wear=0.9, var=0.30, dirt=0.75, stains=0.55, grey=0.45, pore=0.8, knots=0.4)


def deck_edge(p):
    """Her deck: planks a hand wide run fore and aft and butted by turns, the pitch black between them, cut to her shape."""
    e = p[p[:, 1] > 0.05]; e = e[np.argsort(e[:, 0])]; xs = np.linspace(p[:, 0].min(), p[:, 0].max(), 120); near = np.round(e[:, 0], 1); at = np.unique(near)
    half = np.interp(xs, at, [e[near == q][:, 1].max() for q in at])
    w, out, k = 0.165, [], 0
    for y in np.arange(-4.6, 4.6, w):
        inside = half > min(abs(y), abs(y + w)); k += 1
        if not inside.any(): continue
        x0, x1 = xs[inside][0], xs[inside][-1]; x = x0 - (k * 2.3) % 6.0
        while x < x1:
            a, b = max(x, x0), min(x + 6.0, x1); x += 6.0
            if b - a > 0.1: out.append(box("plank", (b - a - 0.004, w - 0.007, 0.05), ((a + b) / 2, y + w / 2, DECK - 0.025 + jit(0.0009)), mat=planking(), bev=0.0022, seg=1))
    join(out, "deck"); box("pitch", (27.0, 8.4, 0.02), (0, 0, DECK - 0.012 - 0.01), mat=plain((0.012, 0.011, 0.010), 0.45), bev=0)


def sea(rough=0.05, high=0.10):
    """The water of the roads, in small waves near and rough beyond."""
    n = N("water"); c = n.coords(); a, b, d = n.noise(n.map(c, (0.35, 0.6, 1)), 1.0, 5, 0.6), n.noise(n.map(c, (2.2, 3.4, 1)), 1.0, 4, 0.6), n.noise(c, 0.02, 3, 0.5)
    h = n.math("ADD", n.math("MULTIPLY", a, high * 10), n.math("MULTIPLY", b, high * 1.6))
    p = n.bsdf((0.012, 0.026, 0.028), n.rng(d, 0.3, 0.7, rough, rough * 2.5), normal=n.bump(h, 0.9, 0.55), IOR=1.33)
    s = 9000.0; mesh("sea", [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)], n.done(p))


def world(kind):
    """The sky, all of it one light."""
    w = bpy.data.worlds.new("sky"); bpy.context.scene.world = w; w.use_nodes = True; w.lightgroup = "sky"; t = w.node_tree
    bg = t.nodes["Background"]; g = t.nodes.new("ShaderNodeTexCoord"); s = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Generated"], s.inputs[0]); r = t.nodes.new("ShaderNodeValToRGB"); t.links.new(s.outputs[2], r.inputs[0])
    cloud = t.nodes.new("ShaderNodeTexNoise"); m = t.nodes.new("ShaderNodeMapping"); m.inputs["Scale"].default_value = (1.6, 1.6, 6.0); t.links.new(g.outputs["Generated"], m.inputs[0]); t.links.new(m.outputs[0], cloud.inputs[0])
    cloud.inputs["Detail"].default_value, cloud.inputs["Scale"].default_value = 7, 1.4
    stops = {"sunup": [(0.0, (0.88, 0.70, 0.52)), (0.10, (0.78, 0.70, 0.60)), (0.45, (0.42, 0.50, 0.60)), (1, (0.34, 0.41, 0.50))],
             "morning": [(0.0, (0.62, 0.66, 0.70)), (0.10, (0.74, 0.77, 0.80)), (0.45, (0.52, 0.57, 0.63)), (1, (0.40, 0.46, 0.54))],
             "dawn": [(0.0, (0.34, 0.36, 0.39)), (0.05, (0.27, 0.31, 0.37)), (0.3, (0.17, 0.21, 0.27)), (1, (0.10, 0.13, 0.19))],
             "dusk": [(0.0, (0.30, 0.25, 0.20)), (0.06, (0.20, 0.20, 0.21)), (0.3, (0.075, 0.095, 0.135)), (1, (0.030, 0.042, 0.075))],
             "night": [(0.0, (0.0030, 0.0036, 0.0050)), (0.3, (0.0016, 0.0021, 0.0034)), (1, (0.0010, 0.0014, 0.0025))]}[kind]
    e = r.color_ramp.elements; e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1); e[1].position, e[1].color = stops[-1][0], (*stops[-1][1], 1)
    for q, c in stops[1:-1]: x = e.new(q); x.color = (*c, 1)
    mul = t.nodes.new("ShaderNodeMixRGB"); mul.blend_type, mul.inputs[0].default_value = "MULTIPLY", 0.55 if kind != "night" else 0.3
    k = t.nodes.new("ShaderNodeValToRGB"); k.color_ramp.elements[0].position, k.color_ramp.elements[1].position = 0.32, 0.66; k.color_ramp.elements[0].color, k.color_ramp.elements[1].color = (0.55, 0.57, 0.60, 1), (1.25, 1.22, 1.18, 1)
    t.links.new(cloud.outputs[0], k.inputs[0]); t.links.new(r.outputs[0], mul.inputs[1]); t.links.new(k.outputs[0], mul.inputs[2]); last = mul.outputs[0]
    if kind in ("dusk", "dawn"):                                              # the last yellow, low in the west, which is over her larboard side as she lies
        d = t.nodes.new("ShaderNodeVectorMath"); d.operation = "DOT_PRODUCT"; t.links.new(g.outputs["Generated"], d.inputs[0]); d.inputs[1].default_value = WEST
        a = t.nodes.new("ShaderNodeMapRange"); a.inputs[1].default_value, a.inputs[2].default_value = 0.2, 1.0; t.links.new(d.outputs["Value"], a.inputs[0])
        low = t.nodes.new("ShaderNodeMapRange"); low.inputs[1].default_value, low.inputs[2].default_value = 0.30, 0.0; t.links.new(s.outputs[2], low.inputs[0])
        both = t.nodes.new("ShaderNodeMath"); both.operation = "MULTIPLY"; t.links.new(a.outputs[0], both.inputs[0]); t.links.new(low.outputs[0], both.inputs[1])
        add = t.nodes.new("ShaderNodeMixRGB"); add.blend_type = "ADD"; t.links.new(both.outputs[0], add.inputs[0]); t.links.new(last, add.inputs[1]); add.inputs[2].default_value = (0.95, 0.56, 0.20, 1) if kind == "dusk" else (0.62, 0.55, 0.42, 1); last = add.outputs[0]
    t.links.new(last, bg.inputs[0]); bg.inputs[1].default_value = 1.0
    bpy.context.scene.render.film_transparent = False


WEST = (0.10, 0.99, 0.0)
CASTLE = [-60.0, 640.0]                         # over the larboard rail, a little abaft the beam


def shore(night, dusk):
    """Mont Orgueil on its rock over the harbour, a grey keep in rising wards, the quay and houses at its foot, and the land running away on both sides."""
    dim = 0.5 if dusk else 1.0
    wall = granite_far((0.21, 0.185, 0.15)); house = plain((0.30, 0.285, 0.25), 0.9); slate = plain((0.075, 0.08, 0.085), 0.8)
    cx, cy = CASTLE; nx, ny, v, f = 900, 90, [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = cx + (i / nx - 0.5) * 3600; y = cy - 60 + 900 * (j / ny) ** 1.6; d = j / ny
            hill = 34 * (1 - math.exp(-3.0 * d)) * (0.75 + 0.5 * mnoise.noise((x * 0.0022, 2.0, d))) * min(1, 0.35 + abs(x - cx) / 420)
            nz = mnoise.noise((x * 0.016, y * 0.016, 7.0)); crag = 34 * math.exp(-((abs(x - cx - 8 + 26 * nz) / 118) ** 6)) * math.exp(-((abs(y - cy - 44 + 20 * nz) / 78) ** 6))
            z = -3 + min(1, d * 14) * (hill + crag) + (5.0 * nz + 4.5 * abs(mnoise.noise((x * 0.05, y * 0.05, 4.0))) + 2.2 * mnoise.noise((x * 0.13, y * 0.13, 9.0))) * min(1, d * 8)
            v.append((x, y, z))
    for j in range(ny):
        for i in range(nx): q = j * (nx + 1) + i; f.append((q, q + 1, q + nx + 2, q + nx + 1))
    mesh("land", v, f, cliff(), True)
    def block(x, w, dep, z0, z1, y=0.0, teeth=True, roof=False):
        rough_box((w, dep, z1 - z0), (cx + x, cy + 14 + y, (z0 + z1) / 2), wall)
        if teeth:
            for k in range(int(w / 4.2)): rough_box((2.4, 1.2, 1.9), (cx + x - w / 2 + 2.1 + 4.2 * k, cy + 14 + y - dep / 2 + 0.6, z1 + 0.8), wall)
        for k in range(int(w / 11)): rough_box((0.9, 0.3, 2.0), (cx + x - w / 2 + 6 + 11 * k + jit(2.5), cy + 14 + y - dep / 2 - 0.1, z0 + (z1 - z0) * R.uniform(0.45, 0.8)), dark)
    def tower(x, r, z0, z1, y=0.0): lathe("tower", [(r * 1.12, z0), (r * 1.02, z0 + (z1 - z0) * 0.3), (r * 0.98, z1), (r * 1.06, z1 + 0.3), (r * 1.06, z1 + 2.2), (r * 0.8, z1 + 2.2), (0, z1 + 0.6)], at=(cx + x, cy + 14 + y, 0), mat=wall, seg=28)
    dark = plain((0.012, 0.011, 0.010), 0.9)
    # The outer ward along the edge of the rock; the middle ward and its towers over it; the keep, tall and square, with the Elizabethan mount rounding out its northern side.
    block(6, 214, 14, 14, 36, -30); tower(-104, 10, 6, 45, -28); tower(-58, 8.5, 12, 43, -32); tower(-12, 8.5, 14, 44, -32); tower(112, 10.5, 6, 42, -26)
    block(-46, 92, 18, 30, 52, -4); tower(-92, 9, 24, 56, -2); block(74, 60, 20, 28, 47, -6, True); block(8, 74, 30, 40, 72, 14); tower(46, 14, 30, 74, 8); block(20, 40, 24, 66, 84, 20); tower(-30, 9, 40, 78, 10); block(-6, 16, 14, 70, 90, 18)
    for k in range(26):                                             # the houses along the quay, to the left of the castle's foot
        x, w, h = cx - 140 - 9.5 * k + jit(2), R.uniform(6, 10), R.uniform(4.5, 7.5)
        rough_box((w, 7, h), (x, cy - 38 + jit(5), 2 + h / 2), house); mesh("roof", [(x - w / 2, cy - 42, 2 + h), (x + w / 2, cy - 42, 2 + h), (x + w / 2, cy - 38, 4.6 + h), (x - w / 2, cy - 38, 4.6 + h)], [(0, 1, 2, 3)], slate)
        if (night or dusk) and k % 2 == 0 and k < 24:
            lit = lathe("window", [(0.42, 0), (0.42, 0.9), (0, 0.9), ], at=(x + jit(2), cy - 44, 3.2 + R.random() * 2.2), mat=emit((1.0, 0.56, 0.20), R.uniform(7, 24)), seg=10); lit.lightgroup = "town"
    rough_box((290, 6, 5), (cx - 210, cy - 52, 0.8), wall)


def cliff():
    """Granite where it is steep, with thin winter grass wherever a sheep could stand."""
    n = N("cliff"); c = n.coords(); up = n.sep(n.node("ShaderNodeNewGeometry").outputs["Normal"])[2]; a, b = n.noise(c, 0.045, 7, 0.68), n.noise(c, 0.35, 6, 0.7)
    grass = n.rng(n.math("ADD", up, n.math("MULTIPLY", n.math("SUBTRACT", a, 0.5), 0.9)), 0.78, 0.93); stone = n.mix(b, (0.050, 0.045, 0.038), (0.165, 0.148, 0.120))
    return n.done(n.bsdf(n.mix(grass, stone, n.mix(b, (0.050, 0.055, 0.026), (0.105, 0.100, 0.055))), 0.95, normal=n.bump(b, 0.9, 1.6), Specular_IOR_Level=0.1))


def rough_box(size, at, mat): return box("block", size, at, mat=mat, bev=0)


_emit = {}


def emit(c, k):
    m = bpy.data.materials.new("lit"); m.use_nodes = True; t = m.node_tree; e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value, e.inputs[1].default_value = (*c, 1), k
    t.links.new(e.outputs[0], next(x for x in t.nodes if x.type == "OUTPUT_MATERIAL").inputs[0]); return m


def granite_far(color):
    n = N("far%.3f" % color[0]); c = n.coords(); a, b = n.noise(c, 0.05, 6, 0.65), n.noise(c, 0.6, 5, 0.7)
    return n.done(n.bsdf(n.mix(a, tuple(q * 0.6 for q in color), tuple(q * 1.35 for q in color)), 0.95, normal=n.bump(b, 0.6, 0.5), Specular_IOR_Level=0.1))


def keg(at, h):
    """A small keg on its end, so high, to stand something on."""
    wood = timber((0.10, 0.062, 0.032), (0.27, 0.175, 0.095), "Z", 40.0, 0.7, wear=0.7, dirt=0.7); r = 0.15
    lathe("keg", [(0, h - 0.018), (r * 0.90, h - 0.018), (r * 0.91, h), (r * 0.98, h), (r * 1.06, h * 0.75), (r * 1.10, h * 0.5), (r * 1.06, h * 0.25), (r * 0.98, 0), (0, 0)], at=(*at, DECK), mat=wood, seg=48)
    for z, k in ((0.90, 1.015), (0.76, 1.07), (0.24, 1.07), (0.10, 1.015)): lathe("hoop", [(r * k, h * z - 0.012), (r * k + 0.004, h * z), (r * k, h * z + 0.012)], at=(*at, DECK), mat=iron(0.6), seg=48)


def lantern(at, turn=0.5, power=1.0, flame=1.128):
    """The horn lantern, standing on the planks, or on a keg if its flame is higher than that: its flame is the night's one light."""
    if flame > 1.14: keg(at, flame - 1.128)
    at = (*at, flame - 1.128)
    parts, panes, fl = room.lantern("horn")
    low = 0.115 + 0.165 + 0.015
    group(parts + panes, (*at[:2], DECK + at[2] + low), (0, 0, turn), "hornlantern")
    P.flame_light((*at[:2], DECK + at[2] + low + fl), power, "lantern")


def slate(x, y, z, turn, lean):
    """A school slate in a deal frame, seven strokes on it in a row and smaller ones about them, some of them rubbed out and put in again, an arrow under it all; the twine it hangs by goes up from its two corners. `x`, `y`, `z`: its middle, above the planks."""
    w, h = 0.23, 0.17; n = N("slate"); u, v, _ = n.sep(n.coords("UV")); rub = n.noise(n.coords("UV"), 3.2, 5, 0.6); col = n.mix(n.rng(rub, 0.48, 0.66), (0.030, 0.033, 0.038), (0.085, 0.088, 0.092)); deal = timber((0.16, 0.105, 0.055), (0.40, 0.28, 0.16), "X", 60.0, 0.7, wear=0.8, dirt=0.7); chalk = plain((0.62, 0.62, 0.58), 0.95)
    g = [box("slate", (w, h, 0.005), (0, 0, 0), mat=n.done(n.bsdf(col, 0.75)), bev=0)]
    g += [box("frame", (w + 0.04, 0.022, 0.012), (0, s * (h / 2 + 0.006), 0.001), mat=deal, bev=0.003) for s in (-1, 1)] + [box("frame", (0.022, h + 0.03, 0.0118), (s * (w / 2 + 0.006), 0, 0.001), mat=deal, bev=0.003) for s in (-1, 1)]
    g += [box("stroke", (0.0032, 0.040 + jit(0.005), 0.0006), (-0.078 + 0.024 * k, 0.030 + jit(0.003), 0.0030), rot=(0, 0, jit(0.10)), mat=chalk, bev=0) for k in range(7)]
    g += [box("small", (0.0026, 0.016, 0.0006), (a, b, 0.0030), rot=(0, 0, jit(0.3)), mat=chalk, bev=0) for a, b in ((-0.092, -0.012), (-0.055, 0.066), (-0.01, -0.016), (0.035, 0.064), (0.060, -0.010), (0.098, 0.030), (0.088, 0.055))]
    g += [box("arrow", (0.110, 0.0032, 0.0006), (0.0, -0.048, 0.0030), mat=chalk, bev=0)] + [box("head", (0.022, 0.003, 0.0006), (-0.048, -0.048 + s * 0.006, 0.0030), rot=(0, 0, -s * 0.6), mat=chalk, bev=0) for s in (-1, 1)]
    o = group(g, (x, y, DECK + z), (lean, 0, turn), "slate"); return o


def casks(at):
    """Water casks new come aboard, on their bilges."""
    oak, hoop = timber((0.060, 0.040, 0.022), (0.22, 0.155, 0.090), "X", 40.0, 0.7, wear=0.6, dirt=0.8), iron(0.5)
    for k, (x, y, z) in enumerate(((0, 0, 0), (0.0, 0.80, 0), (0.02, 0.40, 0.66), (1.12, 0.05, 0), (1.10, 0.86, 0))):
        g = [lathe("cask", [(0.0, -0.46), (0.275, -0.46), (0.285, -0.49), (0.335, -0.25), (0.355, 0.0), (0.335, 0.25), (0.285, 0.49), (0.275, 0.46), (0, 0.46)], mat=oak, seg=40)]
        g += [lathe("hoop", [(r + 0.004, h - 0.022), (r + 0.007, h), (r + 0.004, h + 0.022)], mat=hoop, seg=40) for h, r in ((-0.42, 0.302), (-0.28, 0.332), (-0.13, 0.350), (0.13, 0.350), (0.28, 0.332), (0.42, 0.302))]
        group(g, (at[0] + x, at[1] + y, DECK + 0.36 + z), (R.random() * 6, math.pi / 2, 0), "cask")


def bag(kind, x, y, turn):
    """What a passenger comes aboard with: a leather roll with its straps, a sack tied at the neck, or a small deal chest."""
    if kind == "roll":
        hide, strap = leather((0.085, 0.040, 0.018), 0.5, 0.6), leather((0.03, 0.016, 0.009), 0.45, 0.4)
        g = [lathe("roll", [(0.0, -0.31), (0.135, -0.31), (0.152, -0.295), (0.158, -0.15), (0.160, 0.0), (0.158, 0.15), (0.152, 0.295), (0.135, 0.31), (0, 0.31)], mat=hide, seg=64, wobble=0.006)]
        g += [lathe("strap", [(0.158, h - 0.017), (0.165, h - 0.015), (0.165, h + 0.015), (0.158, h + 0.017)], mat=strap, seg=64) for h in (-0.17, 0.17)]
        group(g, (x, y, DECK + 0.158), (0, math.pi / 2, turn), "bag")
    elif kind == "sack":
        g = [lathe("sack", [(0, 0), (0.15, 0.005), (0.20, 0.05), (0.21, 0.13), (0.185, 0.24), (0.12, 0.335), (0.052, 0.385), (0.045, 0.40), (0.075, 0.44), (0.095, 0.48), (0.06, 0.47), (0, 0.42)], mat=canvas((0.12, 0.095, 0.06)), seg=48, wobble=0.02),
             lathe("cord", [(0.046, 0.384), (0.056, 0.392), (0.046, 0.400)], mat=leather((0.05, 0.03, 0.02), 0.8, 0.2), seg=32)]
        group(g, (x, y, DECK), (0.05, -0.06, turn), "bag")
    else:
        deal, bound = timber((0.10, 0.062, 0.030), (0.26, 0.17, 0.095), "X", 40.0, 0.7, wear=0.6, dirt=0.6), iron(0.5)
        g = [box("chest", (0.62, 0.33, 0.27), (0, 0, 0.135), mat=deal, bev=0.006), box("lid", (0.64, 0.35, 0.045), (0, 0, 0.294), mat=deal, bev=0.008)]
        g += [box("band", (0.032, 0.356, 0.322), (h, 0, 0.158), mat=bound, bev=0.002) for h in (-0.2, 0.2)]
        group(g, (x, y, DECK), (0, 0, turn), "bag")


def armschest(x, y, long):
    """The long chest that her muskets and cutlasses are kept in, against the bulwark: painted deal, a tarred canvas nailed over the lid, rope beckets at its ends. `x`, `y`: its middle."""
    red, tar, hemp = oldpaint((0.120, 0.034, 0.022), (0.13, 0.08, 0.045), "X", 0.6, 0.8, 0.95), canvas((0.050, 0.043, 0.034)), cloth((0.17, 0.125, 0.070), 260.0, 0.95, 0.25, 0.5); h, d = 0.44, 0.50
    g = [box("chest", (long, d, h - 0.05), (0, 0, (h - 0.05) / 2 + 0.03), mat=red, bev=0.008), box("lid", (long + 0.04, d + 0.04, 0.045), (0, 0, h - 0.012), mat=tar, bev=0.014)]
    g += [box("foot", (0.09, d, 0.05), (s * (long / 2 - 0.25), 0, 0.015), mat=red, bev=0.004) for s in (-1, 1)] + [box("hasp", (0.05, 0.012, 0.13), (s * long * 0.27, -d / 2 - 0.012, h - 0.10), mat=iron(0.5), bev=0.003) for s in (-1, 1)]
    g += [curve("becket", [(s * long / 2, -0.09, 0.28), (s * (long / 2 + 0.035), -0.06, 0.20), (s * (long / 2 + 0.045), 0, 0.17), (s * (long / 2 + 0.035), 0.06, 0.20), (s * long / 2, 0.09, 0.28)], 0.013, hemp, res=6) for s in (-1, 1)]
    group(g, (x, y, DECK), (0, 0, 0), "armschest")


def half_biscuit(at, turn, lean):
    """Half of a ship's biscuit, broken across, in somebody's fingers: its round edge up, and pricked with holes."""
    n = N("bread"); c = n.coords(); k = n.noise(c, 90.0, 4, 0.6); m = n.done(n.bsdf(n.mix(k, (0.24, 0.145, 0.060), (0.42, 0.28, 0.135)), 0.95, normal=n.bump(k, 0.6, 0.003))); r, t, q = 0.052, 0.0065, 24
    rim = [(r * math.cos(math.pi * i / q) * (1 + 0.02 * math.sin(i * 2.3)), r * math.sin(math.pi * i / q)) for i in range(q + 1)] + [(-r + 2 * r * i / 10, 0.005 * math.sin(i * 2.7)) for i in range(1, 10)]; w = len(rim)
    o = mesh("biscuit", [(x, -t, z) for x, z in rim] + [(x, t, z) for x, z in rim], [tuple(range(w)), tuple(reversed(range(w, 2 * w)))] + [(i, i + w, (i + 1) % w + w, (i + 1) % w) for i in range(w)], m); o.location, o.rotation_euler = at, (lean, 0, turn)


def build(state, view):
    s = set(state); night, dusk = "night" in s, "dusk" in s
    ship("sailing" in s, open_at=next((float(q[5:]) for q in state if q.startswith("open:")), None)); sea(); [CASTLE.__setitem__(slice(None), map(float, q.split(":")[1:])) for q in state if q.startswith("castle:")]; world("dawn" if "dawn" in s else "night" if night else "dusk" if dusk else "sunup" if "sunup" in s else "morning")
    if "offing" not in s: shore(night, dusk)
    lamps = [tuple(map(float, q.split(":")[1:])) for q in state if q.startswith("lantern:")]
    for q in lamps: lantern(q[:2], q[4] if len(q) > 4 else 0.5, *q[2:4])
    for q in state:
        if q.startswith("bag:"): k, *at = q.split(":")[1:]; bag(k, *map(float, at))
    for q in (x.split(":") for x in state if x.startswith("biscuit:")): v = list(map(float, q[1:6])); half_biscuit(tuple(v[:3]), v[3], v[4])
    if "nospar" in s:                                               # without the spare spar on the booms, which is before the lens
        for o in (o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("ship ")):
            b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if all(0.7 < v.co.y < 1.1 and 1.4 < v.co.z < 1.7 for v in f.verts)], context="FACES"); b.to_mesh(o.data); b.free()
    for q in (x.split(":") for x in state if x.startswith("arms:")): armschest(*map(float, q[1:4]))
    if s & {"lift", "tended"}:              # men who are only shapes, about those who are photographed: the night the hurt were brought off (hurt.py)
        import gun, hurt
        gun.rearm((3, 4) if "lift" in s else (2, 3)); hurt.lifting() if "lift" in s else hurt.tended()
    if "asleep" in s:
        import gun, hurt
        gun.rearm((2, 3, 4)); hurt.morning_watch()
    if "slate" in s: import hurt; hurt.after_the_fight()
    for q in (x.split(":") for x in state if x.startswith("slate:")): slate(*map(float, q[1:6]))
    for q in (x.split(":") for x in state if x.startswith("trumpet:")): group([lathe("trumpet", [(0.016, 0.16), (0.021, 0.155), (0.014, 0.13), (0.016, 0.0), (0.022, -0.12), (0.040, -0.24), (0.075, -0.33), (0.088, -0.35), (0.084, -0.348), (0.036, -0.235), (0.018, -0.12), (0.012, 0.0), (0.011, 0.15)], mat=oldbrass(0.75), seg=72), curve("grip", [(0.018, 0, 0.05), (0.048, 0, 0.035), (0.048, 0, -0.05), (0.020, 0, -0.065)], 0.005, oldbrass(0.7))], (float(q[1]), float(q[2]), DECK + float(q[3])), (0.22, 0.10, 0.5), "trumpet")
    if "casks" in s: casks((2.2, -2.9))
    if "binnacle" in s: point("binnacle", (-8.45, 0.0, 1.78), 4.0, 0.03, "lantern")
    if s & {"morning"}:
        d = bpy.data.lights.new("sun", "SUN"); d.energy, d.angle = 1.2, 0.35; o = link(bpy.data.objects.new("sun", d)); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0.5, 0.7, -0.45)).to_track_quat("-Z", "Y"); o.lightgroup, o.visible_camera = "sun", False
    if "sunup" in s:
        d = bpy.data.lights.new("sun", "SUN"); d.energy, d.angle = 4.0, 0.02; o = link(bpy.data.objects.new("sun", d)); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(SUN).to_track_quat("-Z", "Y"); o.lightgroup, o.visible_camera = "sun", False
    seated.seat(state, DECK)
    return {}
