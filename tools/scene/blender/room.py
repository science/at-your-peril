"""
The Pelican's cabin (docs/design/scenes-in-pictures.md), built to her own plans: the Navy Board's draughts of 1795 for the
Albatross class, which name her (RMG J4530, inboard profile; J4531, decks). X is to the captain's right, Y is aft, Z is up
from the deck, in metres, with the forward bulkhead at Y = 0: he sits at its middle and faces the stern, so her larboard
side is on his right. What stands in the room depends on the day, which `state` names.

From the plans, measured off the scans (about 2 inches either way): the cabin's length and its width at each end; the
recess for the stove; the bedplaces' openings and the cupboards' doors; the beams; the skylight over his table; the height,
6 ft 2 in to the planks and 5 ft 6 in under the beams. Abaft it is the bread room, and then the stern: there is no window.
Not in the plans, and so chosen: the panelling, the lockers, the stove itself, and everything loose.
"""
import math
import os

import bpy
import bmesh
from mathutils import Matrix, Vector, noise as mnoise

from kit import *  # noqa: F403
import props as P

AFT = 2.41                      # the after bulkhead
HALF0, HALF1 = 1.955, 1.65      # half her width between the partitions, forward and aft
NICHE, NICHE_D = 0.335, 0.47    # the stove's recess: half its width, its depth
BEAMS = (0.09, 1.355, 2.285)
BEAM_W, BEAM_H = 0.245, 0.20
PLANKS, HEAD = 1.88, 1.68       # under the planks and under the beams, amidships
CAMBER = 0.18                   # lost at the sides
SKY = (-0.43, 0.43, 0.215, 1.232)
TABLE, TY = 0.72, 0.80          # the table's height, and its near edge

CREAM = (0.56, 0.50, 0.375)
WHITE = (0.62, 0.58, 0.48)
OAK_D, OAK_L = (0.045, 0.026, 0.013), (0.20, 0.125, 0.066)
MAH_D, MAH_L = (0.032, 0.0095, 0.0045), (0.135, 0.046, 0.019)
DEAL_D, DEAL_L = (0.24, 0.125, 0.05), (0.52, 0.34, 0.17)

# Where the ball came through the after bulkhead: raked by the gun-brig from astern, it crossed the plane of the bulkhead
# 0.63 m to starboard (his left) on the day the picture is of. Its height the game does not keep.
HOLE = {"x": -0.655, "z": 1.03, "r": 0.092}


def half(y):
    return HALF0 + (HALF1 - HALF0) * min(1.2, max(0.0, y / AFT))


def drop(x):
    """How much lower the deck above is at x than amidships."""
    return CAMBER * (x / 1.8) ** 2


def turned(o, at, ang):
    """A thing written against the plane Y = 0, facing -Y, hung on another wall."""
    o.rotation_euler = (0, 0, ang)
    o.location = at
    return o


def framed(name, x0, x1, z0, z1, cols, rows, mat, stile=0.085, thick=0.034, y=0.0, skip=()):
    """
    Framed work as a joiner made it: stiles and rails with a small moulding round each opening, and in each a panel of thin
    boards, its middle raised. It stands in the plane Y = y and faces -Y. `cols` and `rows` are where the members' middles go.
    """
    out = []
    xs = [x0 + stile / 2, *cols, x1 - stile / 2]
    zs = [z0 + stile / 2, *rows, z1 - stile / 2]
    for x in xs:
        out.append(box(name + "-stile", (stile, thick, z1 - z0), (x, y, (z0 + z1) / 2), mat=mat, bev=0.003, turn=0.0008))
    for z in zs:
        for a, b in zip(xs, xs[1:]):
            out.append(box(name + "-rail", (b - a - stile + 0.0008, thick - 0.0008, stile), ((a + b) / 2, y + 0.0004, z), mat=mat, bev=0.003, turn=0.0008))
    panels = []
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        for j, (c, d) in enumerate(zip(zs, zs[1:])):
            if (i, j) in skip:
                continue
            w, h = b - a - stile, d - c - stile
            cx, cz = (a + b) / 2, (c + d) / 2
            # Moulding: a quarter-round slip on each side of the opening.
            for s in (-1, 1):
                out.append(box(name + "-slip", (0.014, 0.018, h), (cx + s * (w / 2 - 0.006), y - 0.004, cz), mat=mat, bev=0.006, seg=4))
                out.append(box(name + "-slip", (w - 0.004, 0.0175, 0.014), (cx, y - 0.0042, cz + s * (h / 2 - 0.006)), mat=mat, bev=0.006, seg=4))
            nb = max(1, round(w / 0.17))
            for k in range(nb):
                bw = w / nb
                o = box(name + "-panel", (bw - 0.0006, 0.011, h + 0.01), (cx - w / 2 + bw * (k + 0.5), y + 0.009 + jit(0.0008), cz), mat=mat, bev=0.0012, turn=0.0012)
                panels.append(o)
    return out, panels


def splinter(l, w, mat, seed):
    """A long shard of oak torn along the grain: thick at the root, feathered to nothing, never straight."""
    rr = random.Random(seed)
    v, f = [], []
    n, m = 9, 5
    bx, by = rr.uniform(-0.25, 0.25), rr.uniform(-0.2, 0.2)
    for i in range(n + 1):
        t = i / n
        k = (1 - t) ** 0.7 * (1 + 0.35 * mnoise.noise((t * 5 + seed, 1.0, seed * 0.37)))
        for j in range(m):
            a = 2 * math.pi * j / m + 0.5
            jx = 0.25 * mnoise.noise((j * 3.1, t * 6, seed * 1.3))
            v.append((l * t, w * k * (math.cos(a) + jx) + bx * l * t * t, w * 0.38 * k * (math.sin(a) + jx) + by * l * t * t))
    for i in range(n):
        for j in range(m):
            a = i * m + j
            b = i * m + (j + 1) % m
            f.append((a, b, b + m, a + m))
    f.append(tuple(reversed(range(m))))
    f.append(tuple(n * m + j for j in range(m)))
    return mesh("splinter", v, f, mat)


def raw_oak():
    return timber((0.17, 0.085, 0.035), (0.50, 0.32, 0.165), "X", 80.0, 0.8, wear=0.0, dirt=0.15, pore=0.5, var=0.3)


def raw_deal():
    return timber((0.30, 0.165, 0.070), (0.62, 0.43, 0.23), "X", 70.0, 0.8, wear=0.0, dirt=0.1, pore=0.2, var=0.25)


def aim(o, d, up="Z"):
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector(d).to_track_quat("X", up)
    return o


def torn(seed, radius, extra, step=(0.005, 0.014)):
    """
    The outline of a hole through planking, as wood breaks: in strips along the grain, each going its own way beyond the
    round the ball made. In the plane's own terms: `a` across the grain, `b` along it. `extra(a, side)` is how far the
    boards are gone beyond the round, there. Gives the outline, and each strip as (a, width, end, side).
    """
    rr = random.Random(seed)
    ed = [-radius]
    while ed[-1] < radius - step[0]:
        ed.append(min(radius, ed[-1] + rr.uniform(*step)))
    runs = {}
    for side in (1, -1):
        row = []
        for p, q in zip(ed, ed[1:]):
            m = (p + q) / 2
            row.append((p, q, side * (math.sqrt(max(0.0, radius ** 2 - m * m)) * rr.uniform(0.88, 1.06) + extra(m, side) * rr.uniform(0.75, 1.15) + 0.004)))
        runs[side] = row
    pts = []
    for side, row in ((1, runs[1]), (-1, list(reversed(runs[-1])))):
        for p, q, e in row:
            if side < 0:
                p, q = q, p
            far = abs(e)
            slope = rr.uniform(-1, 1) * min(0.012, 0.25 * far)
            peak = rr.uniform(0.25, 0.75)
            pts += [(p + (q - p) * 0.04, e - side * abs(slope) * (slope > 0)), (p + (q - p) * peak, e + side * rr.uniform(0.001, 0.007)), (p + (q - p) * 0.96, e - side * abs(slope) * (slope < 0))]
    return pts, [((p + q) / 2, q - p, e, s) for s in (1, -1) for p, q, e in runs[s]]


def plug(ring, y, deep):
    """The outline as a solid to cut with, standing fore and aft."""
    n = len(ring)
    v = [(p, y + e, q) for e in (-deep, deep) for p, q in ring]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    cut = mesh("cutter", v, f)
    bm = bmesh.new()
    bm.from_mesh(cut.data)
    bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 4])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(cut.data)
    bm.free()
    return cut


def cut_with(cut, things):
    for o in things:
        m = o.modifiers.new("hole", "BOOLEAN")
        m.object, m.operation, m.solver = cut, "DIFFERENCE", "EXACT"
    bpy.context.view_layer.update()


def rooted(o, at, along, out, yaw=0.0):
    """Stands a sliver at its root: running `along`, its painted face looking `out`."""
    d = Vector(along).normalized()
    z = Vector(out)
    z = (z - d * z.dot(d)).normalized()
    o.matrix_world = Matrix.Translation(at) @ Matrix((d, z.cross(d), z)).transposed().to_4x4() @ Matrix.Rotation(yaw, 4, "X")
    return o


def strand(s0, l, w, th, y0, z0, bow, seed, raw, face=None, bare=(0, 0), nx=14):
    """
    One splinter of deal, torn along its grain: X runs along it from `s0` for `l`, Z is the way the painted face looks. It
    keeps most of its width until it runs out, and never lies quite true with its neighbour. `bow(s)` is how far out a whole
    bundle of them has been pushed by there; the painted face is left on it from `bare[0]` to `bare[1]`, metres.
    """
    rr = random.Random(seed)
    tip, bias, twist, stray = rr.uniform(0.35, 0.8), rr.uniform(-0.4, 0.4), rr.uniform(-0.3, 0.3), rr.uniform(-0.035, 0.035)
    v, f, mi = [], [], []
    for i in range(nx + 1):
        t = i / nx
        s = s0 + l * t
        k = 1.0 if t < tip else max(0.02, 1 - ((t - tip) / (1 - tip)) ** 1.4)
        ww = w * k * (1 + 0.22 * mnoise.noise((s * 130, seed * 0.77, 1.0)))
        tt = th * (0.25 + 0.75 * k) * (1 + 0.25 * mnoise.noise((s * 90, seed * 0.31, 7.0)))
        cy = y0 + bias * w * (1 - k) + stray * l * t * t + 0.10 * w * mnoise.noise((s * 60, seed * 0.13, 3.0))
        cz = z0 + bow(s) + 0.10 * th * mnoise.noise((s * 70, seed * 0.19, 5.0))
        a = twist * t
        for p, q in ((-0.5, 0.42), (0.0, 0.50), (0.5, 0.40), (0.46, -0.45), (0.0, -0.5), (-0.46, -0.42)):
            v.append((s, cy + ww * p * math.cos(a) - tt * q * math.sin(a), cz + tt * q * math.cos(a) + ww * p * math.sin(a)))
    for i in range(nx):
        s = s0 + l * (i + 0.5) / nx
        for j in range(6):
            a, b = i * 6 + j, i * 6 + (j + 1) % 6
            f.append((a, a + 6, b + 6, b))
            mi.append(1 if face and j < 2 and bare[0] < s < bare[1] else 0)
    f += [tuple(range(6)), tuple(reversed(range(nx * 6, nx * 6 + 6)))]
    mi += [0, 0]
    o = mesh("strand", v, f, raw)
    if face:
        o.data.materials.append(face)
        o.data.polygons.foreach_set("material_index", mi)
    return o


def bundle(l, w, th, seed, raw, face, lean, frame, deep=0.03):
    """A sliver: a dozen splinters that held together, each running out in its own place, rooted well inside the board it came from."""
    rr = random.Random(seed)
    bow = lambda s: lean * max(0.0, s) ** 1.6 / l ** 0.6
    out, y, k, peak = [], -w / 2, 0, rr.uniform(-0.25, 0.25) * w
    while y < w / 2 - 1e-6:
        q = min(w / 2 - y, rr.uniform(0.0011, 0.0034))
        m = y + q / 2
        # The longest near the middle, but not in order.
        reach = l * max(0.16, (1 - (abs(m - peak) / (0.72 * w)) ** 1.1) * rr.uniform(0.62, 1.0))
        a = rr.uniform(0.02, 0.06) * l + 0.004
        z = rr.uniform(-0.0004, 0.0004)
        painted = (a, a + reach * rr.uniform(0.12, 0.50)) if rr.random() < 0.62 else (0, 0)
        out.append(frame(strand(-deep, reach + deep, q * 1.06, th * rr.uniform(0.75, 1.05), m, z, bow, seed * 100 + k, raw, face, painted, 46)))
        # And under it, pale fibre that let go sooner.
        if rr.random() < 0.7:
            out.append(frame(strand(-deep, reach * rr.uniform(0.35, 0.9) + deep, q, th * 0.6, m + rr.uniform(-0.5, 0.5) * q, -th * 0.75, bow, seed * 100 + 50 + k, raw, nx=30)))
        y += q
        k += 1
    return out


def broken_panel(panels, pt):
    """
    Where the ball came out into the cabin. The boards are gone in a round and split up and down from it. The paint has come
    away further than the wood, so that there is a ragged margin of raw deal; the wood ends in splinters all through its
    thickness; and a few long slivers, pushed out before the ball, still hang by their roots.
    """
    x, z, y = HOLE["x"], HOLE["z"], AFT + 0.026
    R = 0.066
    raw = timber((0.33, 0.185, 0.080), (0.66, 0.47, 0.265), "Z", 80.0, 0.82, wear=0.0, dirt=0.05, pore=0.15, var=0.16)
    rr = random.Random(12)
    # Where the boards split and ran: (from, to, where in it the point is, 0 to 2, how far beyond the round), above and below.
    runs = {1: ((-0.047, -0.0375, 1.6, 0.30), (-0.024, -0.018, 0.7, 0.10), (-0.006, 0.013, 1.2, 0.060), (0.029, 0.0362, 1.5, 0.21), (0.047, 0.0515, 1.0, 0.07)),
            -1: ((-0.0450, -0.0375, 1.3, 0.34), (-0.014, 0.004, 0.8, 0.045), (0.0205, 0.0265, 1.1, 0.15), (0.043, 0.0475, 1.0, 0.09))}
    cut_, bare_, strands = {}, {}, []
    for side in (1, -1):
        cut, bare, a = [], [], -R
        while a < R - 1e-6:
            w = min(R - a, rr.uniform(0.0008, 0.0030))
            m = a + w / 2
            # A split comes to a point.
            gone = next((g * max(0.05, 1 - abs(2 * (m - p) / (q - p) - c)) ** 0.7 * rr.uniform(0.85, 1.0) for p, q, c, g in runs[side] if p <= m <= q), 0.0)
            e = math.sqrt(max(0.0, R * R - m * m)) * (1 + 0.10 * mnoise.noise((m * 45, side * 4.0, 2.0))) + 0.012 * max(0.0, mnoise.noise((m * 130, side * 9.0, 5.0))) + 0.004 * rr.random() + gone
            cut += [(a, side * e), (a + w * 0.98, side * (e + rr.uniform(-0.0012, 0.0012)))]
            # The paint goes back in flakes a good deal wider than a splinter.
            back = 0.0012 + 0.016 * max(0.0, mnoise.noise((m * 95, side * 2.0, 8.0)) + 0.22) + 0.0022 * rr.random()
            slope = rr.uniform(-0.0030, 0.0030)
            bare += [(a, side * (e + max(0.0008, back - slope))), (a + w * rr.uniform(0.3, 0.7), side * (e + back + rr.uniform(0, 0.0016))), (a + w * 0.96, side * (e + max(0.0008, back + slope)))]
            for layer in range(3):
                if gone and layer:
                    continue
                strands.append((m + rr.uniform(-0.3, 0.3) * w, w, e, side, layer))
            a += w
        cut_[side], bare_[side] = cut, bare
    near = [o for o in panels if abs(o.location.x - x) < 0.32 and abs(o.location.z - z) < 0.8]
    # The wood itself, a hair behind its paint.
    boards = []
    for o in near:
        c = [v.co for v in o.data.vertices]
        w, h = 2 * max(q.x for q in c), 2 * max(q.z for q in c)
        b = box("board", (w - 0.003, 0.0106, h), o.location + Vector((0, 0.0004, 0)), mat=raw, bev=0)
        b.rotation_euler = o.rotation_euler
        boards.append(b)
    bpy.context.view_layer.update()
    plugs = [plug([(x + p, z + q) for p, q in s[1] + s[-1][::-1]], y, 0.2) for s in (bare_, cut_)]
    cut_with(plugs[0], near)
    cut_with(plugs[1], boards)
    front = min(o.location.y for o in boards) - 0.0053
    out = []
    for i, (a, w, e, side, layer) in enumerate(strands):
        l = 0.0025 + 0.030 * rr.random() ** 3.2 + (0.004 if layer == 1 else 0.0)
        lean = rr.uniform(-0.02, 0.10) if layer else rr.uniform(0.0, 0.30)
        o = strand(-0.006, l + 0.006, w * rr.uniform(0.7, 1.15), rr.uniform(0.0022, 0.0034), 0, 0, lambda s, k=lean, l=l: k * max(0.0, s) ** 2 / l, 3000 + i, raw, nx=9)
        out.append(rooted(o, (x + a, front + 0.0021 + 0.0032 * layer, z + side * e), (rr.uniform(-0.03, 0.03), 0, -side), (0, -1, 0)))
    # (across, side, length, width, thickness, how far pushed out)
    for i, (a, side, l, w, th, lean) in enumerate(((-0.0325, 1, 0.104, 0.017, 0.0036, 0.42), (0.0225, 1, 0.046, 0.013, 0.0034, 0.70), (0.0415, 1, 0.092, 0.012, 0.0032, 0.50), (0.013, -1, 0.074, 0.013, 0.0034, 0.40), (-0.0290, -1, 0.055, 0.014, 0.0036, 0.75), (0.0340, -1, 0.040, 0.009, 0.0030, 0.55))):
        e = min(q[1] * side for q in cut_[side] if abs(q[0] - a) < w * 0.45)
        turn = rr.uniform(-0.05, 0.05)
        out += bundle(l, w, th, 70 + i, raw, pt, lean, lambda o: rooted(o, (x + a, front + 0.0030, z + side * e), (turn, 0, -side), (0, -1, 0)))
    join(out, "wound")
    join(boards, "rawboards")
    bpy.data.objects.remove(plugs[1])
    return plugs[0]


def chips(n=210):
    """Splinters thrown forward over the lockers, the deck and his table."""
    rr = random.Random(77)
    deal, oak = raw_deal(), raw_oak()
    out = []
    for i in range(n):
        t = rr.random() ** 1.3
        y = AFT - 0.05 - t * 2.1 + rr.gauss(0, 0.10)
        x = HOLE["x"] + rr.gauss(0.05, 0.20 + 0.42 * t)
        l = rr.uniform(0.012, 0.125) * (1.15 - 0.55 * t)
        z = 0.004
        if abs(x) < 0.58 and TY + 0.02 < y < TY + 0.60:
            if rr.random() < 0.45 or (abs(x) < 0.15 and y < TY + 0.45):
                continue
            z, l = TABLE + 0.002, l * 0.5
        elif y > AFT - 0.44 and abs(x) > NICHE + 0.05:
            z = 0.452
        if abs(x) > half(y) - 0.05 or y < 0.1 or y > AFT - 0.03:
            continue
        s = splinter(l, l * rr.uniform(0.04, 0.12), deal if rr.random() < 0.6 else oak, 500 + i)
        s.location = (x, y, z + l * 0.025)
        s.rotation_euler = (rr.uniform(0, 6), rr.uniform(-0.04, 0.10), rr.uniform(0, 6.3))
        out.append(s)
    return join(out, "chips")


def after_bulkhead(state):
    pt = oldpaint(CREAM, axis="Z", dirt=0.62, wear=0.5)
    out, panels = [], []
    top = PLANKS + 0.02
    for s in (-1, 1):
        a, b = sorted((s * (NICHE + 0.02), s * (HALF1 + 0.02)))
        mid = (a + b) / 2
        fr, pn = framed(f"after{s}", a, b, 0.0, top, [mid], [0.50], pt, y=AFT + 0.017)
        out += fr
        panels += pn
    # The recess, lined with tin plate over boards, blackened, as the stove needed.
    tn = tin(0.5, 0.20)
    d = NICHE_D
    for s in (-1, 1):
        out.append(box("cheek", (0.022, d, top), (s * (NICHE + 0.011), AFT + d / 2 + 0.012, top / 2), mat=tn, bev=0.002))
        out.append(box("architrave", (0.062, 0.030, HEAD - 0.215), (s * (NICHE + 0.022), AFT - 0.012, (HEAD - 0.215) / 2), mat=pt, bev=0.010, seg=4))
    out.append(box("nicheback", (2 * NICHE + 0.05, 0.02, top), (0, AFT + d + 0.012, top / 2), mat=tn, bev=0.002))
    out.append(box("hearth", (2 * NICHE, d, 0.03), (0, AFT + d / 2, 0.016), mat=tn, bev=0.004))
    out.append(box("lintel", (2 * NICHE + 0.11, 0.032, 0.105), (0, AFT - 0.013, HEAD - 0.16), mat=pt, bev=0.010, seg=4))
    out.append(box("overlintel", (2 * NICHE + 0.06, 0.020, 0.30), (0, AFT + 0.004, HEAD + 0.02), mat=pt, bev=0.002))
    if "hole" in state:
        cut = broken_panel(panels, pt)
        out.append(join(panels, "panels"))
        bpy.data.objects.remove(cut)
        breadroom()
    else:
        out += panels
        if "patched" in state:
            patch()
    return join(out, "after")


def patch():
    """What the carpenter did: a square of new deal nailed over it, not yet painted."""
    dl = timber(DEAL_D, DEAL_L, "X", 46.0, 0.6, wear=0.1, dirt=0.35, pore=0.15, knots=0.9)
    out = []
    for k in range(3):
        z = HOLE["z"] - 0.16 + k * 0.16
        out.append(box("newdeal", (0.47, 0.018, 0.156), (HOLE["x"], AFT - 0.012, z), mat=dl, bev=0.002, turn=0.004))
        for s in (-1, 1):
            for q in (-0.045, 0.045):
                out.append(lathe("nail", [(0.0045, 0.0), (0.0040, 0.0012), (0.0, 0.0018)], at=(HOLE["x"] + s * 0.215 + jit(0.004), AFT - 0.021, z + q + jit(0.004)), rot=(math.pi / 2, 0, 0), mat=iron(0.4), seg=12))
    return join(out, "patch")


def breadroom():
    """Behind the bulkhead, seen only through the hole: her quarter drawing in, bags of biscuit, and the ball's way in from the sea."""
    dk = timber((0.05, 0.028, 0.014), (0.17, 0.10, 0.052), "X", 60.0, 0.75, wear=0.2, dirt=0.6)
    out = []
    back = AFT + 2.25
    for k in range(11):
        z = 0.0 + k * 0.19
        # The stern timbers, planked across.
        out.append(box("counter", (3.6, 0.05, 0.1925), (0, back + 0.05 * k * 0.35, z), mat=dk, bev=0.003, turn=0.002))
    for s in (-1, 1):
        for k in range(10):
            out.append(box("quarter", (0.05, 2.7, 0.1925), (s * 1.42, AFT + 1.2, k * 0.19 + 0.09), rot=(0, s * 0.12, s * 0.34), mat=dk, bev=0.003, turn=0.002))
    out.append(box("broof", (3.8, 2.6, 0.05), (0, AFT + 1.3, PLANKS - 0.05), mat=dk, bev=0))
    out.append(box("bfloor", (3.8, 2.6, 0.05), (0, AFT + 1.3, 0.10), mat=dk, bev=0))
    cx, cz = HOLE["x"] + 0.02, HOLE["z"] + 0.05
    bpy.context.view_layer.update()
    ring, strips = torn(23, 0.118, lambda a, side: (0.030 + 0.060 * max(0.0, mnoise.noise((a * 30, side * 3.0, 0.5)))) * max(0.0, 1 - (a / 0.118) ** 2) ** 0.7, (0.003, 0.011))
    cut = plug([(cx + q, cz + p) for p, q in ring], back + 0.1, 0.5)
    cut_with(cut, [o for o in out if o.name.startswith("counter")])
    join(out, "breadroom")
    bpy.data.objects.remove(cut)
    rr, raw, sp = random.Random(12), raw_oak(), []
    # Struck from outside: torn inward all round, short and broad.
    for i, (a, w, e, side) in enumerate(strips * 3):
        lean, l = rr.uniform(0.1, 0.9), 0.008 + 0.075 * rr.random() ** 2.6
        o = strand(-0.02, l + 0.02, w * rr.uniform(0.5, 1.4), rr.uniform(0.003, 0.008), 0, 0, lambda s, k=lean, l=l: k * max(0.0, s) ** 1.5 / l ** 0.5, 6000 + i, raw, nx=10)
        sp.append(rooted(o, (cx + e, back - rr.uniform(-0.03, 0.022), cz + a + rr.uniform(-0.5, 0.5) * w), (-side, 0, rr.uniform(-0.05, 0.05)), (0, -1, 0)))
    join(sp, "outerwound")
    canvas = cloth((0.30, 0.255, 0.175), 500.0, 0.95, 0.2, 0.3)
    for i, (x, y, z, r) in enumerate(((-0.95, 0.55, 0.33, 0.25), (-0.38, 0.72, 0.31, 0.24), (-1.02, 1.15, 0.33, 0.25), (-0.45, 1.30, 0.34, 0.25), (-0.72, 0.85, 0.66, 0.23), (0.25, 0.6, 0.33, 0.25), (0.30, 1.2, 0.34, 0.26), (0.0, 0.9, 0.66, 0.23))):
        sack((x, AFT + y, z), r, i, canvas)


def sack(at, r, seed, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1)
    o = bpy.context.object
    o.name = "sack"
    for v in o.data.vertices:
        p = v.co.copy()
        q = Vector((math.copysign(abs(p.x) ** 0.7, p.x), math.copysign(abs(p.y) ** 0.75, p.y), math.copysign(abs(p.z) ** 0.8, p.z) * 0.78))
        q += Vector((mnoise.noise(p * 2 + Vector((seed, 0, 0))), mnoise.noise(p * 2 + Vector((0, seed, 5))), 0.7 * mnoise.noise(p * 2.4 + Vector((3, 0, seed))))) * 0.13
        q += p * 0.035 * mnoise.noise(p * 7 + Vector((seed, seed, 0)))
        v.co = q * r
    o.data.materials.append(mat)
    shade(o)
    o.location = at
    o.rotation_euler = (0, 0, seed * 1.3)
    return o


def lockers():
    """A low locker each side of the recess, to sit on or put things on."""
    lk = oldpaint(CREAM, axis="X", dirt=0.62, wear=0.65)
    top = timber(OAK_D, OAK_L, "X", 60.0, 0.50, wear=0.8, dirt=0.7)
    d = 0.42
    y1 = AFT - d
    out = []
    for s in (-1, 1):
        a, b = sorted((s * (NICHE + 0.07), s * (half(y1) + 0.01)))
        fr, pn = framed(f"locker{s}", a, b, 0.0, 0.425, [(a + b) / 2], [], lk, 0.07, 0.024, y=y1 + 0.012)
        out += fr + pn
        L, cx = b - a, (a + b) / 2
        out.append(box("end", (0.022, d, 0.425), (s * (NICHE + 0.081), AFT - d / 2 + 0.01, 0.2125), mat=lk, bev=0.003))
        out.append(box("lid", (L + 0.016, d + 0.035, 0.026), (cx, AFT - d / 2 - 0.012, 0.438), mat=top, bev=0.010, seg=4, turn=0.001))
        for q in (-0.25, 0.25):
            out.append(curve("pull", [(cx + q + 0.017 * math.cos(t), y1 - 0.006, 0.36 + 0.017 * math.sin(t)) for t in [2 * math.pi * i / 24 for i in range(24)]], 0.0024, oldbrass(0.6), cyclic=True))
    return join(out, "lockers")


def partitions():
    """The panelled sides: the cupboard's door aft, then a blank, then the bedplace's opening with its curtain, as the plan has them."""
    pt = oldpaint(CREAM, axis="Z", dirt=0.62, wear=0.5)
    L = math.hypot(AFT, HALF0 - HALF1)
    ang = math.atan2(HALF0 - HALF1, AFT)
    for s in (-1, 1):
        out = []
        # Written along X from the after end (0) forward (L), facing -Y; then turned to stand on her side.
        for a, b, cols, rows in ((0.0, 0.06, [], []), (0.52, 1.19, [], [0.62]), (1.87, L, [], [0.62])):
            if b - a < 0.1:
                out.append(box("post", (b - a, 0.045, PLANKS), ((a + b) / 2, 0.005, PLANKS / 2), mat=pt, bev=0.004))
                continue
            fr, pn = framed(f"side{s}", a, b, 0.0, PLANKS, cols, rows, pt, 0.08)
            out += fr + pn
        fr, pn = framed(f"door{s}", 0.075, 0.505, 0.05, 1.42, [], [0.70], pt, 0.075, 0.026, y=0.004)
        out += fr + pn
        out.append(box("over", (0.46, 0.034, PLANKS - 1.43), (0.29, 0.0, (PLANKS + 1.43) / 2), mat=pt, bev=0.004))
        out.append(box("head", (0.69, 0.040, PLANKS - 1.45), (1.53, 0.0, (PLANKS + 1.45) / 2), mat=pt, bev=0.004))
        kx = 0.455
        out.append(lathe("knob", [(0.012, 0.0), (0.011, 0.004), (0.006, 0.010), (0.007, 0.016), (0.0135, 0.022), (0.0125, 0.031), (0.0, 0.034)], at=(kx, -0.010, 0.78), rot=(math.pi / 2, 0, 0), mat=oldbrass(0.7), seg=40))
        w = join(out, f"side{s}")
        # Larboard is on his right: the wall faces -X there.
        if s > 0:
            w.matrix_world = Matrix.Translation((HALF1, AFT, 0)) @ Matrix.Rotation(-math.pi / 2 + ang, 4, "Z")
        else:
            w.matrix_world = Matrix.Translation((-HALF1, AFT, 0)) @ Matrix.Rotation(-math.pi / 2 - ang, 4, "Z") @ Matrix.Scale(-1, 4, (0, 1, 0))
            w.data.flip_normals()
        curtain(s, ang)
        bk = box("bedback", (0.03, 1.9, 2.0), (s * 2.75, 0.9, 0.95), mat=plain((0.05, 0.04, 0.03), 0.9), bev=0)
        del bk


def curtain(s, ang):
    """A stuff curtain on a rod across the bedplace, drawn most of the way."""
    n, m = 220, 40
    v, uv, f = [], [], []
    for j in range(m + 1):
        t = j / m
        for i in range(n + 1):
            u = i / n
            a = 1.20 + 0.60 * u
            deep = 0.024 * (0.55 + 0.45 * t)
            # Gathered on its rings above, falling into fewer and broader folds that wander, and breaking at the hem.
            w = u + 0.055 * mnoise.noise((u * 4.0, s * 2.0, 0.5)) + 0.020 * t * mnoise.noise((u * 6.0, t * 1.6, s * 5.0))
            ph = w * (6.3 + 1.2 * mnoise.noise((u * 1.5, s * 7.0, 3.0)))
            c = math.cos(2 * math.pi * ph)
            some = 0.45 + 0.95 * abs(mnoise.noise((math.floor(ph + 0.5) * 1.9, s * 3.0, 2.0))) + 0.25
            fine = math.cos(2 * math.pi * w * 17) * math.exp(-t * 9) * 0.6
            fold = math.copysign(abs(c) ** 0.75, c) * some * (1 - 0.35 * math.exp(-t * 6)) + fine + 0.25 * mnoise.noise((u * 11, t * 3.0, s * 3.0))
            off = 0.045 + deep * fold + 0.020 * max(0.0, (t - 0.93) / 0.07) ** 2 * mnoise.noise((u * 9, 3.0, s))
            z = 1.43 - 1.372 * t + 0.004 * math.sin(u * 40) - 0.010 * t * c
            y = AFT - a
            x = s * (half(y) + off)
            v.append((x, y, z))
            uv.append((u, t))
    for j in range(m):
        for i in range(n):
            a = j * (n + 1) + i
            f.append((a, a + 1, a + n + 2, a + n + 1))
    mesh("curtain", v, f, cloth((0.115, 0.155, 0.105), 700.0, 0.92, 0.35, 0.5), True, uv)
    return curve("rod", [(s * (half(AFT - a) + 0.045), AFT - a, 1.437) for a in (1.18, 1.88)], 0.006, iron(0.2))


def overhead(state):
    out = []
    wp = oldpaint(WHITE, axis="X", smoke=0.5, dirt=0.55, wear=0.5)
    dk = oldpaint((0.58, 0.54, 0.44), axis="Y", smoke=0.62, dirt=0.7, wear=0.3)
    for y in BEAMS:
        n, w, h = 36, BEAM_W, BEAM_H + 0.02
        hw = half(y) + 0.10
        prof = [(-w / 2, h), (-w / 2, 0.026), (-w / 2 + 0.007, 0.019), (-w / 2 + 0.012, 0.019), (-w / 2 + 0.024, 0.0), (w / 2 - 0.024, 0.0), (w / 2 - 0.012, 0.019), (w / 2 - 0.007, 0.019), (w / 2, 0.026), (w / 2, h)]
        m = len(prof)
        v, f = [], []
        for i in range(n + 1):
            x = -hw + 2 * hw * i / n
            for a, b in prof:
                v.append((x, y + a + 0.0015 * mnoise.noise((x * 3, b * 9, y)), HEAD + b - drop(x) + 0.002 * mnoise.noise((x * 4, a * 9, y))))
        for i in range(n):
            for k in range(m - 1):
                a = i * m + k
                f.append((a, a + 1, a + m + 1, a + m))
        out.append(bevel(mesh("beam", v, f, wp), 0.004, 2, 0.4))
    x = -2.2
    sx0, sx1, sy0, sy1 = SKY
    while x < 2.2:
        w = R.uniform(0.145, 0.170)
        cx = x + w / 2
        # Beside the skylight the planks stop inside its coaming, never at its face, or the two would show through each other.
        lap = 0.025
        pieces = [(x, x + w, -0.2, 3.2)]
        if x + w > sx0 - lap and x < sx1 + lap:
            pieces = [(x, x + w, -0.2, sy0 - lap), (x, x + w, sy1 + lap, 3.2)]
            if x < sx0 - lap:
                pieces.append((x, sx0 - lap, sy0 - lap, sy1 + lap))
            if x + w > sx1 + lap:
                pieces.append((sx1 + lap, x + w, sy0 - lap, sy1 + lap))
        for p, q, a, b in pieces:
            c = (p + q) / 2
            out.append(box("plank", (q - p - 0.002, b - a, 0.06), (c, (a + b) / 2, PLANKS + 0.03 - drop(c)), rot=(0, 2 * CAMBER * c / 3.24, 0), mat=dk, bev=0.003, turn=0.001 if len(pieces) == 1 else 0.0))
        x += w
    # Ledges from beam to beam, where the planks would spring.
    for a, b in zip(BEAMS, BEAMS[1:]):
        for xx in (-1.40, -0.75, 0.75, 1.40):
            out.append(box("carling", (0.105, b - a - BEAM_W, 0.10), (xx + jit(0.02), (a + b) / 2, PLANKS - drop(xx) - 0.045), mat=wp, bev=0.005, turn=0.004))
    j = join(out, "overhead")
    skylight(state)
    return j


def skylight(state):
    """The companion over his table: a coaming, and a low box of small panes that ships and unships (Smyth; the Diligence's profile draws four panes to a side)."""
    x0, x1, y0, y1 = SKY
    pt = oldpaint(WHITE, axis="X", smoke=0.25, dirt=0.6, wear=0.55)
    out = []
    z0, z1, z2 = PLANKS - 0.02, PLANKS + 0.24, PLANKS + 0.46
    t = 0.05
    for s, x in ((-1, x0), (1, x1)):
        out.append(box("coam", (t, y1 - y0 + 2 * t, z1 - z0), (x + s * t / 2, (y0 + y1) / 2, (z0 + z1) / 2), mat=pt, bev=0.006))
        out.append(box("sill", (0.04, y1 - y0 + 0.08, 0.035), (x + s * 0.02, (y0 + y1) / 2, z2), mat=pt, bev=0.005))
    for s, y in ((-1, y0), (1, y1)):
        out.append(box("coam", (x1 - x0, t, z1 - z0), ((x0 + x1) / 2, y + s * t / 2, (z0 + z1) / 2), mat=pt, bev=0.006))
        out.append(box("sill", (x1 - x0 + 0.08, 0.04, 0.035), ((x0 + x1) / 2, y + s * 0.02, z2), mat=pt, bev=0.005))
    gl = pane((0.80, 0.86, 0.82), 0.45)
    panes = []
    for s, x in ((-1, x0), (1, x1)):
        for k in range(5):
            y = y0 + (y1 - y0) * k / 4
            out.append(box("bar", (0.032, 0.026, z2 - z1), (x + s * 0.02, y, (z1 + z2) / 2), mat=pt, bev=0.004))
        panes.append(box("pane", (0.003, y1 - y0, z2 - z1), (x + s * 0.02, (y0 + y1) / 2, (z1 + z2) / 2), mat=gl, bev=0))
    for s, y in ((-1, y0), (1, y1)):
        for k in range(4):
            x = x0 + (x1 - x0) * k / 3
            out.append(box("bar", (0.026, 0.032, z2 - z1), (x, y + s * 0.02, (z1 + z2) / 2), mat=pt, bev=0.004))
        panes.append(box("pane", (x1 - x0, 0.003, z2 - z1), ((x0 + x1) / 2, y + s * 0.02, (z1 + z2) / 2), mat=gl, bev=0))
    # Its top is glazed too, in bars running fore and aft.
    for k in range(5):
        x = x0 + (x1 - x0) * k / 4
        out.append(box("roofbar", (0.026, y1 - y0 + 0.06, 0.03), (x, (y0 + y1) / 2, z2 + 0.02), mat=pt, bev=0.004))
    panes.append(box("roofpane", (x1 - x0, y1 - y0, 0.003), ((x0 + x1) / 2, (y0 + y1) / 2, z2 + 0.022), mat=gl, bev=0))
    join(out, "skylight")
    # The sky itself, for the eye and for bright things to throw back; the light that comes from it is a lamp's (shots/cabin.py).
    n = N("overcast")
    m = n.done(n.shader("ShaderNodeEmission", Color=(1, 1, 1), Strength=2.2))
    o = box("overcast", (7, 7, 0.02), ((x0 + x1) / 2, (y0 + y1) / 2, z2 + 1.6), mat=m, bev=0)
    o.visible_diffuse = o.visible_shadow = False
    o.lightgroup = "sky"
    return join(panes, "panes")


def shell():
    """The dark outside the planking: decks, sides and cabins beyond that nothing here models, so that light comes in only where there is a way for it."""
    m = plain((0.006, 0.005, 0.004), 1.0)
    x0, x1, y0, y1 = SKY[0] - 0.05, SKY[1] + 0.05, SKY[2] - 0.05, SKY[3] + 0.05
    z, far = PLANKS + 0.075, 3.4
    for a, b, c, d in ((-far, x0, -1.6, AFT + 2.2), (x1, far, -1.6, AFT + 2.2), (x0, x1, -1.6, y0), (x0, x1, y1, AFT + 2.2)):
        box("shell", (b - a, d - c, 0.03), ((a + b) / 2, (c + d) / 2, z), mat=m, bev=0)
    for s in (-1, 1):
        box("shell", (0.03, AFT + 3.8, 2.4), (s * far, (AFT + 0.6) / 2, 0.75), mat=m, bev=0)
    box("shell", (2 * far, 0.03, 2.4), (0, -1.6, 0.75), mat=m, bev=0)


def fore_bulkhead():
    out = []
    pt = oldpaint(CREAM, axis="Z", dirt=0.6, wear=0.5)
    x = -2.1
    while x < 2.1:
        w = R.uniform(0.17, 0.2)
        out.append(box("board", (w - 0.0015, 0.03, PLANKS + 0.05), (x + w / 2, -0.015, PLANKS / 2), mat=pt, bev=0.004, turn=0.001))
        x += w
    return join(out, "fore")


def deck():
    box("floor", (4.6, 3.4, 0.05), (0, 1.4, -0.0255), mat=timber(OAK_D, OAK_L, "Y", 50.0, 0.6), bev=0)
    n, m = 70, 60
    v, f = [], []
    for j in range(m + 1):
        for i in range(n + 1):
            y = 0.02 + (AFT - 0.40) * j / m
            hw = half(y) - 0.02
            x = -hw + 2 * hw * i / n
            v.append((x, y, 0.0015 + 0.0060 * max(0, mnoise.noise((x * 2.3, y * 2.3, 0.3))) + 0.0034 * max(0, mnoise.noise((x * 7, y * 1.1, 5.3))) + 0.0012 * math.exp(-((x - 0.46) / 0.007) ** 2)))
    for j in range(m):
        for i in range(n):
            a = j * (n + 1) + i
            f.append((a, a + 1, a + n + 2, a + n + 1))
    tack = iron(0.5)
    tacks = []
    for s in (-1, 1):
        for k in range(17):
            y = 0.08 + 0.118 * k
            tacks.append(lathe("tack", [(0.0055, 0.0), (0.0045, 0.0013), (0.0, 0.0021)], at=(s * (half(y) - 0.034), y + jit(0.012), 0.0035), mat=tack, seg=12))
    for k in range(26):
        x = -1.6 + 0.128 * k
        tacks.append(lathe("tack", [(0.0055, 0.0), (0.0045, 0.0013), (0.0, 0.0021)], at=(x + jit(0.012), AFT - 0.396, 0.0035), mat=tack, seg=12))
    join(tacks, "tacks")
    return mesh("floorcloth", v, f, floorcloth(), True)


def table():
    """A small mahogany table, its edges rubbed pale."""
    mah = timber(MAH_D, MAH_L, "X", 34.0, 0.44, wax=0.15, wear=0.75, var=0.22, dirt=0.75, stains=0.8, pore=0.8)
    out = []
    y = TY
    for d in (0.215, 0.198, 0.207):
        out.append(box("leaf", (1.16, d - 0.0008, 0.021), (jit(0.0008), y + d / 2, TABLE - 0.0105 + jit(0.0003)), mat=mah, bev=0.0022, turn=0.0008, seg=3))
        y += d
    top = join(out, "table")
    under = []
    for xx in (-0.52, 0.52):
        under.append(box("rail", (0.022, 0.50, 0.085), (xx, TY + 0.31, TABLE - 0.066), mat=mah, bev=0.003))
        for yy in (0.06, 0.56):
            under.append(box("leg", (0.045, 0.045, TABLE - 0.022), (xx, TY + yy, (TABLE - 0.022) / 2), mat=mah, bev=0.004))
    for yy in (0.06, 0.56):
        under.append(box("rail", (1.02, 0.022, 0.085), (0, TY + yy, TABLE - 0.066), mat=mah, bev=0.003))
    return [top, join(under, "under")]


def stove(state):
    """A small cast-iron stove standing in the recess, brass-railed, its bars showing the coals; let out when she cleared for action."""
    ir, br = iron(0.25), oldbrass(0.55)
    y, w, d = AFT + 0.24, 0.30, 0.24
    out = []
    z0, z1 = 0.24, 0.70
    out.append(box("body-l", (0.016, d, z1 - z0), (-w / 2, y, (z0 + z1) / 2), mat=ir, bev=0.004))
    out.append(box("body-r", (0.016, d, z1 - z0), (w / 2, y, (z0 + z1) / 2), mat=ir, bev=0.004))
    out.append(box("body-b", (w, 0.016, z1 - z0), (0, y + d / 2, (z0 + z1) / 2), mat=ir, bev=0.004))
    out.append(box("body-t", (w + 0.03, d + 0.03, 0.020), (0, y, z1 + 0.008), mat=ir, bev=0.006, seg=3))
    out.append(box("body-f", (w + 0.02, d + 0.02, 0.018), (0, y, z0), mat=ir, bev=0.005))
    out.append(box("front-u", (w, 0.014, 0.17), (0, y - d / 2, z1 - 0.085), mat=ir, bev=0.004))
    out.append(box("front-l", (w, 0.014, 0.07), (0, y - d / 2, z0 + 0.035), mat=ir, bev=0.004))
    for k in range(6):
        out.append(box("grate", (0.007, 0.010, 0.24), (-0.110 + 0.044 * k, y - d / 2 - 0.002, 0.42), mat=ir, bev=0.002))
    for z in (0.325, 0.515):
        out.append(box("gratebar", (w - 0.02, 0.012, 0.011), (0, y - d / 2 - 0.003, z), mat=ir, bev=0.002))
    for sx in (-1, 1):
        for sy in (-1, 1):
            out.append(lathe("foot", [(0.012, 0.03), (0.016, 0.05), (0.010, 0.08), (0.011, 0.16), (0.017, 0.21), (0.012, 0.235)], at=(sx * (w / 2 - 0.03), y + sy * (d / 2 - 0.03), 0), mat=ir, seg=24))
        out.append(lathe("finial", [(0.007, 0.0), (0.006, 0.012), (0.011, 0.022), (0.009, 0.034), (0.0, 0.040)], at=(sx * (w / 2 + 0.0), y - d / 2 - 0.004, z1 + 0.016), mat=br, seg=32))
    out.append(curve("brassrail", [(-w / 2, y - d / 2 - 0.004, z1 + 0.036), (w / 2, y - d / 2 - 0.004, z1 + 0.036)], 0.0035, br))
    out.append(lathe("flue", [(0.052, z1), (0.052, z1 + 0.02), (0.044, z1 + 0.03), (0.044, 2.0)], at=(0, y + 0.03, 0), mat=ir, seg=48))
    out.append(lathe("flue-band", [(0.0445, 0), (0.048, 0.003), (0.048, 0.022), (0.0445, 0.025)], at=(0, y + 0.03, 1.10), mat=ir, seg=48))
    join(out, "stove")
    rr = random.Random(3)
    n = N("coal")
    c = n.coords()
    a = n.noise(c, 26, 5, 0.65)
    burning = "stove" in state
    # Ash grey on top of what is burning, black where it has not caught.
    ash = n.rng(n.noise(c, 40, 5, 0.7), 0.50, 0.66)
    col = n.mix(ash, n.mix(n.rng(a, 0.4, 0.7), (0.010, 0.009, 0.009), (0.05, 0.045, 0.04)), (0.22, 0.20, 0.185))
    pos = n.sep(n.node("ShaderNodeNewGeometry").outputs["Position"])
    low = n.rng(pos[2], 0.30, 0.50, 1.0, 0.16)
    heat = n.math("MULTIPLY", n.math("MULTIPLY", n.rng(n.math("ADD", n.noise(c, 17, 6, 0.70), n.math("MULTIPLY", n.objrand(), 0.22)), 0.50, 0.86), low), n.math("SUBTRACT", 1.0, n.math("MULTIPLY", ash, 0.75)))
    # The colour comes from the heat: dull red to orange. The page's tint for this light is only the last of it.
    glow = n.mix(n.rng(heat, 0.05, 0.65), (1.0, 0.36, 0.22), (1.0, 1.0, 1.0))
    m = n.done(n.bsdf(col, 0.9, normal=n.bump(a, 0.6, 0.003), Emission_Color=glow, Emission_Strength=n.math("MULTIPLY", n.math("POWER", heat, 1.6), 5.0) if burning else 0.0))
    for i in range(46):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=rr.uniform(0.020, 0.036))
        o = bpy.context.object
        o.name = "coal"
        q = rr.uniform(0, 50)
        for v in o.data.vertices:
            v.co *= 1 + 0.45 * mnoise.noise(v.co * 40 + Vector((q, 0, 0)))
        o.data.materials.append(m)
        o.location = (rr.uniform(-0.115, 0.115), y + rr.uniform(-0.09, 0.08), 0.29 + rr.random() ** 1.4 * 0.17)
        if "stove" in state:
            o.lightgroup = "stove"


def lantern(name="lantern"):
    """A ship's lantern in tinned iron: four panes in a frame, a pierced cone over, a ring to hang it by. The origin is the ring."""
    t = tin(0.45, 0.42)
    gl = glass((0.86, 0.90, 0.80), 0.03, 0.35)
    out, w, h, z1 = [], 0.056, 0.165, -0.115
    z0 = z1 - h
    for sx in (-1, 1):
        for sy in (-1, 1):
            out.append(box(name + "-post", (0.0075, 0.0075, h), (sx * w, sy * w, (z0 + z1) / 2), mat=t, bev=0.0012))
    for z in (z0, z1):
        for a in (0, 1):
            for s in (-1, 1):
                p = (0, s * w, z) if a == 0 else (s * w, 0, z)
                out.append(box(name + "-bar", ((2 * w + 0.008, 0.009, 0.010) if a == 0 else (0.009, 2 * w + 0.008, 0.010)), p, mat=t, bev=0.0012))
    out.append(box(name + "-foot", (2 * w + 0.022, 2 * w + 0.022, 0.012), (0, 0, z0 - 0.009), mat=t, bev=0.003))
    out.append(lathe(name + "-cone", [(w * 1.42, z1 + 0.004), (w * 1.36, z1 + 0.012), (0.030, z1 + 0.066), (0.027, z1 + 0.070), (0.027, z1 + 0.086), (0.034, z1 + 0.088), (0.013, z1 + 0.104), (0.0, z1 + 0.106)], mat=t, seg=48))
    for k in range(12):
        a = 2 * math.pi * k / 12
        out.append(lathe(name + "-vent", [(0.0036, 0), (0, 0.0002)], at=(0.045 * math.cos(a), 0.045 * math.sin(a), z1 + 0.0465), rot=(0, 0.72, a), mat=plain((0.004, 0.004, 0.003), 0.9), seg=12))
    out.append(curve(name + "-ring", [(0.0155 * math.cos(a), 0, -0.004 + 0.0155 * math.sin(a)) for a in [2 * math.pi * i / 32 for i in range(32)]], 0.0021, t, cyclic=True))
    stub = lathe(name + "-stub", [(0.012, z0), (0.012, z0 + 0.085), (0.0095, z0 + 0.0895), (0.0, z0 + 0.088)], mat=tallow(), seg=40, wobble=0.02)
    out.append(stub)
    out.append(lathe(name + "-cup", [(0.022, z0 - 0.002), (0.023, z0 + 0.010), (0.021, z0 + 0.0105), (0.019, z0 + 0.002)], mat=t, seg=40))
    panes = []
    for a in (0, 1):
        for s in (-1, 1):
            p = (0, s * w, (z0 + z1) / 2) if a == 0 else (s * w, 0, (z0 + z1) / 2)
            panes.append(box(name + "-pane", ((2 * w - 0.008, 0.0016, h - 0.01) if a == 0 else (0.0016, 2 * w - 0.008, h - 0.01)), p, mat=gl, bev=0))
    return out, panes, z0 + 0.113
