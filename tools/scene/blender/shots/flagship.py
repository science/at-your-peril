"""
The admiral's great cabin (docs/design/the-admirals-cabin.md, T213): the captain's own eyes in the chair he has been told to take. The admiral is not in
it: `mask` is for him, everything that stands between the captain's eye and him in white, so that he can be laid in behind it. The states: `orders`, the
packet lies before the captain; `wine`, a glass has been given him.
"""
import json
import os

import greatroom as g
import props as P
from greatroom import DESK as T
from inn import letter
from kit import *  # noqa: F403

EYE = (0.0, 0.0, 1.20)
GROUPS = ["sky", "sun", "water", "lamp"]
LAMP = (-0.60, 1.74)
NEARER = -0.22
SUN = (-31.0, 13.0)       # low in the west and to the captain's left as he looks aft (degrees)
SHOW = (math.radians(1.5), math.radians(-5.5))
LENS = 36 / (2 * math.tan(math.radians(22)) * 16 / 9)

VIEWS = {
    "wide": {"pano": (-62, 62, -46, 36), "size": (4600, 3042), "at": EYE},
    "mix": {"at": EYE, "look": (math.sin(SHOW[0]) * math.cos(SHOW[1]), math.cos(SHOW[0]) * math.cos(SHOW[1]), 1.20 + math.sin(SHOW[1])), "lens": LENS, "size": (2560, 1440)},
    # Him alone: the very picture ../unreal/sitting.py makes of him, for what stands before him (../unreal/lay.py).
    "him": {"at": EYE, "look": (g.HIM[0], g.HIM[1], 1.03), "lens": 36 / (2 * math.tan(math.radians(18.5))), "size": (1368, 1440)},
    "desk": {"at": (0.0, 0.42, 1.42), "look": (0.0, 1.34, T), "lens": 30, "size": (2560, 1440)},
    "left": {"at": EYE, "look": (-1.7, 2.4, 1.10), "lens": 22, "size": (2560, 1440)},
    "right": {"at": EYE, "look": (1.9, 2.2, 1.05), "lens": 22, "size": (2560, 1440)},
}


def build(state, view):
    s = set(state)
    g.stern(); g.locker(); g.sides(); g.deck(); g.overhead(); g.desk(); g.hisseat(); g.sideboard()
    before = set(bpy.data.objects)
    flame = on_table(s)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:      # it was laid out on a table that stood further off
        if not o.parent: o.location.y += NEARER
    lights()
    if "man" in s:
        him("writing" if "writing" in s else "listening", "only" in s)
    if "only" in s:
        for o in bpy.data.objects:
            if o.type in ("MESH", "CURVE") and not o.name.startswith("him "):
                o.visible_camera = False
    if "grey" in s:
        bpy.context.view_layer.material_override = plain((0.42, 0.42, 0.42), 0.75)
    return {"flame": (flame[0], flame[1] + NEARER, flame[2]), "window": (0, g.STERN, 1.3), "him": (*g.HIM, 1.20)}


def lights():
    # A grey afternoon: the sky over the bay, and under it the water, which throws a moving light up on the beams.
    area("sky", (0.0, 13.0, 6.6), (0, 5.2, 1.35), (21.0, 9.5), 2300.0, "sky")
    area("bay", (0.0, 12.0, -3.2), (0, 5.2, 1.35), (20.0, 5.4), 210.0, "sky")
    area("glitter", (-1.6, 9.4, -2.7), (0, 3.6, 2.3), (7.0, 2.4), 210.0, "water")
    d = bpy.data.lights.new("sun", "SUN")
    d.energy, d.angle = 5.0, 0.0065
    o = link(bpy.data.objects.new("sun", d))
    a, h = math.radians(SUN[0]), math.radians(SUN[1])
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((-math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), -math.sin(h))).to_track_quat("-Z", "Y")
    o.lightgroup = "sun"
    o.visible_camera = False


def him(pose, seen):
    """His own shape in his coat (kept outside the repository), so that he shades the table and is seen in its polish; the camera itself does not see him."""
    f = os.path.expanduser(f"~/.local/opt/unreal/work/Carrow-{pose}.npz")
    if not os.path.exists(f):
        print("RENDERED without him: no", f); return
    import numpy as np
    d = np.load(f)
    blue, white, skin = plain((0.012, 0.018, 0.045), 0.9), plain((0.62, 0.59, 0.51), 0.9), plain((0.42, 0.25, 0.18), 0.6)
    for part, mat in (("dark", blue), ("light", white), ("skin", skin)):
        if part + "_v" not in d: continue
        v = d[part + "_v"] * 0.01 * [1, 1, 1] + [g.HIM[0], g.HIM[1], float(d["lift"]) * 0.01]
        o = mesh("him " + part, [tuple(p) for p in v], [tuple(int(i) for i in q) for q in d[part + "_f"]], mat, True)
        o.visible_camera = seen


# ---------------------------------------------------------------- on his table


def on_table(s):
    things, top = g.lamp()
    group(things, (*LAMP, T), (0, 0, 0.5), "lamp")["id"] = "lamp"
    flame = (LAMP[0], LAMP[1], T + top + 0.012)
    P.flame_light(flame, 1.0, "lamp")
    chart()["id"] = "chart"
    pile()["id"] = "letters"
    # What he is writing, square to himself; the pen is in his hand, and another lies ready.
    group([P.sheet("page", 0.200, 0.320, 40, 64, 0.004, mat=paper((0.80, 0.750, 0.62), 0.25), seed=4.0)], (0.145, 1.780, T), (0, 0, math.pi + 0.16), "page")["id"] = "page"
    group([P.sheet("under", 0.200, 0.320, 40, 64, 0.007, mat=paper((0.80, 0.750, 0.62), 0.25), seed=8.0)], (0.395, 1.800, T), (0, 0, math.pi - 0.10), "page")
    q = P.inkstand()
    group(q if isinstance(q, list) else [q], (-0.145, 1.640, T), (0, 0, math.pi + 0.1), "inkstand")["id"] = "ink"
    q = P.quill()
    group(q if isinstance(q, list) else [q], (-0.147, 1.642, T + 0.016), (0.30, 0.16, 0.6), "quill")
    q = P.waxstick()
    group(q if isinstance(q, list) else [q], (-0.33, 1.60, T + 0.002), (0, 0, 0.5), "wax")
    q = P.handseal()
    group(q if isinstance(q, list) else [q], (-0.40, 1.685, T), (0, 0, 0.0), "seal")
    q = P.pounce()
    group(q if isinstance(q, list) else [q], (-0.265, 1.745, T), (0, 0, 0.0), "pounce")
    if "wine" in s:
        group(P.wineglass("mine", 0.62), (0.235, 1.170, T), (0, 0, 1.9), "wine")["id"] = "wine"
    if "orders" in s:
        o = group(P.packet(0.215, 0.118, "orders"), (-0.075, 1.185, T), (0, 0, 0.06), "orders")
        w = group(P.sealwax("orders-seal", 0.0145), (-0.078, 1.172, T + 0.0046), (0, 0, 0.2), "orders seal")
        o["id"] = w["id"] = "orders"
    return flame


def chart():
    """The chart of the coast from the Start to Ushant, spread on the captain's right hand, one end still rolled; a round shot and a rule hold it."""
    import numpy as np
    W, D = 0.66, 0.56
    nx, ny = 110, 70
    v, uv, f = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            a, b = i / nx, j / ny
            # The outer end goes up into its roll.
            L = a * W
            flat = W * 0.86
            if L < flat:
                x, z = L, 0.0012 + 0.0022 * (0.5 + mnoise.noise((L * 7, b * 4, 1.0))) + 0.010 * max(0, 1 - a / 0.06) ** 2 * abs(2 * b - 1) ** 3
            else:
                t = (L - flat) / 0.024
                x, z = flat + 0.024 * math.sin(t), 0.0022 + 0.024 * (1 - math.cos(t))
            v.append((x - W / 2, (b - 0.5) * D, z))
            uv.append((a, b))
    for j in range(ny):
        for i in range(nx):
            q = j * (nx + 1) + i
            f.append((q, q + 1, q + nx + 2, q + nx + 1))
    sheet_ = mesh("chart", v, f, paper((0.66, 0.585, 0.43), 0.75, False), True, uv)
    out = [sheet_]
    # The coast, soundings and rhumbs, in a curve's thin ink just off the paper.
    ink = plain((0.055, 0.040, 0.026), 0.8)
    cu = bpy.data.curves.new("engraving", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 0.00035, 0
    cu.materials.append(ink)
    rr = random.Random(1796)

    def line(pts, r=1.0):
        pts = [p for p in pts if -W / 2 + 0.02 < p[0] < W * 0.34 and abs(p[1]) < D / 2 - 0.02]
        if len(pts) < 2:
            return
        sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
        for q, (x, y) in enumerate(pts):
            a = (x + W / 2) / W
            sp.points[q].co = (x, y, 0.0017 + 0.0022 * (0.5 + mnoise.noise((a * W * 7, (y / D + 0.5) * 4, 1.0))), 1)
            sp.points[q].radius = r

    def shore(y0, amp, seed, way):
        pts, x = [], -W / 2
        while x < W / 2:
            y = y0 + way * (x * 0.18) + amp * (mnoise.noise((x * 7, seed, 0)) + 0.45 * mnoise.noise((x * 24, seed, 2)) + 0.22 * mnoise.noise((x * 80, seed, 5)))
            pts.append((x, y)); x += 0.0016
        return pts
    for y0, amp, seed, way, land in ((0.165, 0.055, 3.0, -0.5, 1), (-0.155, 0.060, 9.0, 0.6, -1)):
        co = shore(y0, amp, seed, way)
        line(co, 1.7)
        for k in range(0, len(co), 3):      # the land's edge hatched, as an engraver shaded it
            line([co[k], (co[k][0], co[k][1] + land * (0.005 + 0.004 * rr.random()))], 0.55)
    for cx, cy in ((-0.10, 0.01), (0.12, -0.03)):
        for k in range(16):
            a = k * math.pi / 8
            line([(cx + math.cos(a) * t * 0.5, cy + math.sin(a) * t * 0.5) for t in np.linspace(0.02, 1, 40)], 0.40)
        line([(cx + 0.02 * math.cos(t), cy + 0.02 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 40)], 0.9)
    for q in (0, 0.006):
        for a, b in (((-1, -1), (1, -1)), ((-1, 1), (1, 1)), ((-1, -1), (-1, 1))):
            line([((-W / 2 + 0.025 + q) if (a[0] < 0 and t == 0) or (a[0] < 0 and b[0] < 0) else (-W / 2 + 0.025 + q + t * (W * 0.80)), ((D / 2 - 0.026 - q) * (a[1] + (b[1] - a[1]) * t))) for t in np.linspace(0, 1, 60)], 0.9)
    for _ in range(170):      # soundings
        x, y = rr.uniform(-0.29, 0.22), rr.uniform(-0.11, 0.11)
        w = rr.uniform(0.0015, 0.0028)
        line([(x, y), (x + w, y + 0.003), (x + w * 0.4, y + 0.0045), (x + w, y + 0.001)], 0.5)
    out.append(link(bpy.data.objects.new("engraving", cu)))
    ch = group(out, (0.560, 1.330, T), (0, 0, 0.10), "chart")
    group(P.ball(0.0645, "shot"), (0.330, 1.545, T + 0.0355), (0, 0, 0), "shot")
    box("rule", (0.40, 0.032, 0.006), (0.50, 1.185, T + 0.008), rot=(0, 0, 0.22), mat=timber((0.020, 0.012, 0.008), (0.060, 0.036, 0.022), "X", 30.0, 0.62), bev=0.0015)
    br = oldbrass(0.8)
    for q in (-1, 1):       # dividers, a little open
        curve("divider", [(0.62 + 0.004 * q, 1.395, T + 0.012), (0.62 + 0.020 * q + 0.03, 1.30, T + 0.007)], 0.0026, br, radii=[1.3, 0.35], res=4)
    lathe("joint", [(0, 0), (0.0068, 0), (0.0068, 0.008), (0, 0.009)], at=(0.62, 1.396, T + 0.008), mat=br, seg=24)
    return ch


def pile():
    """The day's letters, opened and docketed, tied down by nothing; and the captain's own on the top, still in its folds, its seal broken."""
    rr = random.Random(11)
    out, z = [], 0.0
    for k in range(13):
        w, h = rr.uniform(0.105, 0.125), rr.uniform(0.215, 0.245)
        t = rr.uniform(0.0016, 0.0046)
        q = group([P.sheet(f"docket{k}a", w, h, 14, 24, 0.004, mat=paper((0.78 - 0.05 * rr.random(), 0.72 - 0.05 * rr.random(), 0.585), 0.35), seed=20.0 + k), P.sheet(f"docket{k}b", w - 0.002, h - 0.003, 14, 24, 0.003, mat=paper((0.76, 0.70, 0.56), 0.35), seed=50.0 + k)],
                  (rr.uniform(-0.008, 0.008), rr.uniform(-0.010, 0.010), z), (0, 0, rr.uniform(-0.10, 0.10)), "docket")
        q.children[1].location.z = t
        out.append(q)
        z += t + 0.0012
    mine = group(letter(), (0.006, 0.010, z - 0.007), (0, 0, 0.30), "mine")
    out.append(mine)
    return group(out, (-0.420, 1.310, T), (0, 0, 0.22), "letters")
