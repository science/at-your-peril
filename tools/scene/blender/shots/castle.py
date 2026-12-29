"""
A room high in Mont Orgueil castle, Jersey, noon in late November 1796 (docs/design/the-jersey-scenes.md; its description is `places.castle` in ../../cards.json): Captain
d'Auvergne's. X is to the visitor's right, Y away from him to the wall with the window, Z up; metres. He comes in by the door at the near end. Outside the window nothing is
drawn: the Gorey roads are laid in there. The hearth is in the right-hand wall, nearer than the pictures of the room show, so that there is its light and no fire to look at.
States: `risen`, his chair pushed back; and the men in it (../seated.py).
"""
import os

import innroom as inn
import props as P
import seated
from innroom import rough
from inn import letter
from kit import *  # noqa: F403
from kit import _grime

GROUPS = ["sky", "sun", "fire"]
LEFT, RIGHT, BACK, NEAR, CEIL = -3.0, 3.0, 3.6, -2.7, 2.95
WALL = 1.50                                     # five feet of rubble
IN0, IN1, OUT0, OUT1 = -2.05, -0.05, -1.62, -0.62      # the window: its opening on the room's face, and at the glass
SILL, HEAD = 0.62, 2.36
T = 0.775                                       # the table's top
TX0, TX1, TY0, TY1 = -1.25, 1.45, 0.72, 1.74
HIM = (0.10, 2.16)                              # where he sits, on the far side of it
CHART = os.path.expanduser("~/dev/at-your-peril/tools/scene/raw/jersey/chart/bay-2.png")
SUN = (-20.0, 17.0)                             # from the left of straight out, and as high as it stands in late November

VIEWS = {
    "room": {"at": (0.62, -2.30, 1.58), "look": (-0.12, 2.2, 1.20), "lens": 23, "size": (3840, 2160)},
    "window": {"at": (-0.92, 3.05, 1.52), "look": (-1.12, 5.2, 1.05), "lens": 24, "size": (3840, 2160)},
    "table": {"at": (0.1, 0.1, 1.75), "look": (0.05, 1.45, T), "lens": 28, "size": (2560, 1440)},
    "left": {"at": (0.8, 0.0, 1.5), "look": (-3.0, 2.2, 1.1), "lens": 22, "size": (2560, 1440)},
    "right": {"at": (-1.2, 0.2, 1.5), "look": (3.0, 1.8, 1.1), "lens": 22, "size": (2560, 1440)},
}
VIEWS["probe-try"] = {"at": (HIM[0], HIM[1] - 0.05, 1.25), "pano": (-180, 180, -90, 90), "size": (512, 256), "probe": True}
VIEWS.update(still_views("castle"))


# ---------------------------------------------------------------- what it is made of


@once
def limewash(color=(0.70, 0.685, 0.63)):
    """Many coats of limewash over rubble: thick in the joints, thin and yellow on the stones' faces, flaked to the granite here and there, green with damp low down and sooty high up."""
    n = N("limewash")
    c = n.coords()
    _, _, z = n.sep(c)
    broad, mott, fine = n.noise(c, 0.9, 5, 0.6), n.noise(c, 5.0, 7, 0.68), n.noise(c, 70.0, 5, 0.7)
    k = n.math("MULTIPLY", n.rng(broad, 0.3, 0.72, 1.06, 0.80), n.rng(mott, 0.3, 0.72, 1.05, 0.84))
    col = n.mix(1.0, color, n.comb(k, n.math("MULTIPLY", k, 0.99), n.math("MULTIPLY", k, n.rng(mott, 0.3, 0.7, 1.0, 0.92))), "MULTIPLY")
    damp = n.math("MULTIPLY", n.rng(n.math("ADD", z, n.math("MULTIPLY", n.math("SUBTRACT", broad, 0.5), 1.6)), 0.10, 0.95, 1.0, 0.0, True), n.rng(mott, 0.35, 0.65, 0.3, 1.0))
    col = n.mix(n.math("MULTIPLY", damp, 0.60), col, (0.30, 0.285, 0.21))
    smoke = n.rng(n.math("ADD", z, n.math("MULTIPLY", n.math("SUBTRACT", broad, 0.5), 1.2)), 2.0, 3.1, 0.0, 1.0, True)
    col = n.mix(n.math("MULTIPLY", smoke, 0.45), col, (0.20, 0.165, 0.12))
    run = n.noise(n.map(c, (6.0, 6.0, 0.5)), 1.0, 5, 0.62)
    col = n.mix(n.math("MULTIPLY", n.rng(run, 0.56, 0.72), 0.35), col, (0.34, 0.27, 0.16))
    lost = n.math("MULTIPLY", n.rng(n.noise(c, 6.5, 8, 0.68), 0.635, 0.648), n.rng(broad, 0.45, 0.55))
    col = n.mix(lost, col, n.mix(fine, (0.13, 0.115, 0.10), (0.27, 0.235, 0.20)))
    col = n.mix(n.math("MULTIPLY", _grime(n, 0.10), 0.35), col, (0.15, 0.125, 0.09))
    h = n.math("SUBTRACT", n.math("ADD", n.math("MULTIPLY", mott, 0.5), n.math("MULTIPLY", fine, 0.10)), n.math("MULTIPLY", lost, 0.5))
    return n.done(n.bsdf(col, 0.93, normal=n.bump(h, 0.8, 0.010), Specular_IOR_Level=0.12))


@once
def granite(color=(0.23, 0.20, 0.175), wear=0.5):
    n = N("granite")
    c = n.coords()
    r = n.island()
    broad, mott, grain = n.noise(c, 3.0, 5, 0.6), n.noise(c, 24.0, 6, 0.7), n.noise(c, 230.0, 3, 0.7)
    col = n.mix(n.rng(grain, 0.35, 0.65), tuple(q * 0.62 for q in color), tuple(q * 1.45 for q in color))
    col = n.mix(n.math("MULTIPLY", r, 0.45), col, tuple(q * w for q, w in zip(color, (1.35, 1.1, 0.9))))
    col = n.mix(n.math("MULTIPLY", _grime(n, 0.07), 0.8), col, (0.035, 0.030, 0.024))
    return n.done(n.bsdf(col, n.rng(mott, 0.3, 0.7, 0.55 + 0.2 * (1 - wear), 0.92), normal=n.bump(n.math("ADD", mott, n.math("MULTIPLY", grain, 0.25)), 0.5, 0.006), Specular_IOR_Level=0.25))


def rubble(name, corners, nu, nv, deep=0.030, seed=0.0, mat=None):
    """A piece of rubble wall under its limewash, between four corners (from the bottom left round by the bottom right): stones a hand to two hands wide standing out of their joints."""
    a, b, c, d = (Vector(p) for p in corners)
    out = (b - a).cross(d - a).normalized()
    v, f = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            s, t = i / nu, j / nv
            p = a * (1 - s) * (1 - t) + b * s * (1 - t) + c * s * t + d * (1 - s) * t
            q = Vector((p.x * 3.1 + seed, p.y * 3.1, p.z * 4.6)) + 0.35 * Vector((mnoise.noise(p * 3), mnoise.noise(p * 3 + Vector((5, 5, 5))), mnoise.noise(p * 3 + Vector((9, 1, 4)))))
            far, _ = mnoise.voronoi(q)
            e = min(1.0, max(0.0, (far[1] - far[0]) / 0.42)); e = e * e * (3 - 2 * e)
            h = deep * (0.75 * e + 0.5 * mnoise.noise(p * 1.3 + Vector((seed, 0, 0))) + 0.22 * mnoise.noise(p * 9)) * min(1.0, max(0.0, (BACK + WALL - 0.10 - p.y) / 0.12))      # plastered smooth up to the window's frame
            v.append(p + out * h)
    for j in range(nv):
        for i in range(nu):
            q = j * (nu + 1) + i
            f.append((q, q + 1, q + nu + 2, q + nu + 1))
    return mesh(name, v, f, mat or limewash(), True)


def walls():
    B, W = BACK, BACK + WALL
    # The wall with the window: beside it, over it, under it; and the embrasure through its thickness, splayed.
    rubble("wall", ((LEFT, B, 0), (IN0, B, 0), (IN0, B, CEIL), (LEFT, B, CEIL)), 74, 200, seed=1)
    rubble("wall", ((IN1, B, 0), (RIGHT, B, 0), (RIGHT, B, CEIL), (IN1, B, CEIL)), 210, 200, seed=1)
    rubble("wall", ((IN0, B, 0), (IN1, B, 0), (IN1, B, SILL), (IN0, B, SILL)), 130, 46, seed=1)
    rubble("wall", ((IN0, B, HEAD), (IN1, B, HEAD), (IN1, B, CEIL), (IN0, B, CEIL)), 130, 40, seed=1)
    rubble("jamb", ((IN0, B, SILL), (OUT0, W, SILL + 0.22), (OUT0, W, HEAD - 0.16), (IN0, B, HEAD)), 100, 120, 0.010, 7)
    rubble("jamb", ((OUT1, W, SILL + 0.22), (IN1, B, SILL), (IN1, B, HEAD), (OUT1, W, HEAD - 0.16)), 100, 120, 0.010, 9)
    rubble("soffit", ((IN0, B, HEAD), (OUT0, W, HEAD - 0.16), (OUT1, W, HEAD - 0.16), (IN1, B, HEAD)), 100, 120, 0.010, 3)
    rubble("slope", ((IN0, B, SILL), (IN1, B, SILL), (OUT1, W, SILL + 0.22), (OUT0, W, SILL + 0.22)), 130, 100, 0.006, 5, granite((0.30, 0.27, 0.235)))
    rubble("side", ((LEFT, NEAR, 0), (LEFT, B, 0), (LEFT, B, CEIL), (LEFT, NEAR, CEIL)), 330, 180, seed=2)
    rubble("side", ((RIGHT, B, 0), (RIGHT, NEAR, 0), (RIGHT, NEAR, CEIL), (RIGHT, B, CEIL)), 330, 180, seed=3)
    rubble("near", ((RIGHT, NEAR, 0), (LEFT, NEAR, 0), (LEFT, NEAR, CEIL), (RIGHT, NEAR, CEIL)), 90, 60, seed=4)
    # The opening's corners are dressed stones, long and short by turns, limewashed with the rest and rubbed bare at the arris.
    q = limewash((0.58, 0.555, 0.49))
    for x, s in ((IN0, -1), (IN1, 1)):
        z = SILL - 0.02
        for k in range(8):
            h = (HEAD - SILL + 0.04) / 8; w = (0.29 if k % 2 else 0.19) + jit(0.035)
            rough(box("quoin", (w, 0.20, h - 0.008), (x + s * (w / 2 - 0.028) + jit(0.006), B + 0.062 + jit(0.006), z + h / 2), mat=q, bev=0.016, seg=3), 8, 0.007); z += h
    rough(box("head", (IN1 - IN0 + 0.46, 0.20, 0.25), ((IN0 + IN1) / 2, B + 0.060, HEAD + 0.10), mat=q, bev=0.018, seg=3), 26, 0.008)
    rough(box("ledge", (IN1 - IN0 + 0.30, 0.24, 0.12), ((IN0 + IN1) / 2, B + 0.055, SILL - 0.055), mat=q, bev=0.016, seg=3), 26, 0.007)
    dark = plain((0.02, 0.02, 0.02), 0.9)      # outside, that nothing lets in light but the window
    for size, at in (((0.3, 9, 4), (LEFT - 0.22, 0.5, 1.4)), ((0.3, 9, 4), (RIGHT + 0.22, 0.5, 1.4)), ((9, 9, 0.2), (0, 0.5, CEIL + 0.42)), ((9, 0.2, 4), (0, NEAR - 0.2, 1.4)),
                     ((2.2, 0.4, 4), (OUT0 - 1.12, W + 0.1, 1.4)), ((5.0, 0.4, 4), (OUT1 + 2.52, W + 0.1, 1.4)), ((1.2, 0.4, 1.2), ((OUT0 + OUT1) / 2, W + 0.1, SILL + 0.18 - 0.6)), ((1.2, 0.4, 1.4), ((OUT0 + OUT1) / 2, W + 0.1, HEAD - 0.14 + 0.7))):
        box("shell", size, at, mat=dark, bev=0)


def window():
    """Two casements of small panes in an oak frame at the outer face, one of them open an inch: the glass old and none too clean."""
    oak = timber((0.050, 0.036, 0.024), (0.17, 0.130, 0.090), "Z", 40.0, 0.75, wear=0.5, dirt=0.8, grey=0.6)
    W, z0, z1 = BACK + WALL - 0.05, SILL + 0.24, HEAD - 0.17
    out = [box("frame", (0.07, 0.09, z1 - z0), (x, W, (z0 + z1) / 2), mat=oak, bev=0.005) for x in (OUT0 + 0.025, (OUT0 + OUT1) / 2, OUT1 - 0.025)]
    out += [box("frame", (OUT1 - OUT0 + 0.04, 0.082, 0.07), ((OUT0 + OUT1) / 2, W, z), mat=oak, bev=0.005) for z in (z0 + 0.02, z1 - 0.02)]
    mid = (OUT0 + OUT1) / 2
    for x0, x1 in ((OUT0 + 0.065, mid - 0.035), (mid + 0.035, OUT1 - 0.065)):
        for k in range(1, 2): out.append(box("bar", (0.016, 0.022, z1 - z0 - 0.1), (x0 + (x1 - x0) * k / 2, W, (z0 + z1) / 2), mat=oak, bev=0.003))
        for k in range(1, 5): out.append(box("bar", (x1 - x0, 0.018, 0.016), ((x0 + x1) / 2, W, z0 + 0.05 + (z1 - z0 - 0.10) * k / 5), mat=oak, bev=0.003))
        o = mesh("glass", [(x0, W, z0), (x1, W, z0), (x1, W, z1), (x0, W, z1)], [(0, 1, 2, 3)], pane(dirt=0.18)); o.visible_shadow = False
    ir = iron(0.4)
    out.append(box("stay", (0.022, 0.012, 0.10), (mid, W - 0.055, 1.42), mat=ir, bev=0.003))
    join(out, "casements")


def floor():
    """Granite flags, worn hollow between the door and the table, dark in the joints."""
    m = granite((0.20, 0.175, 0.15), 0.9)
    y, out = NEAR - 0.1, []
    while y < BACK:
        d, x = R.uniform(0.44, 0.66), LEFT - R.uniform(0, 0.5)
        while x < RIGHT:
            w = R.uniform(0.45, 0.95)
            b = box("flag", (w - 0.010, d - 0.010, 0.08), (x + w / 2, y + d / 2, -0.04 + jit(0.0035)), mat=m, bev=0.010, turn=0.004, seg=3)
            out.append(rough(b, 6, 0.004)); x += w
        y += d
    join(out, "floor")
    box("under", (8, 9, 0.05), (0, 0.5, -0.075), mat=plain((0.03, 0.026, 0.02), 0.95), bev=0)


def ceiling():
    bm = timber((0.022, 0.014, 0.009), (0.085, 0.055, 0.034), "Y", 46.0, 0.75, wear=0.3, dirt=0.8, knots=0.6)
    bd = timber((0.026, 0.017, 0.011), (0.095, 0.062, 0.040), "X", 44.0, 0.80, wear=0.2, dirt=0.9)
    for x in (-2.55, -1.55, -0.52, 0.50, 1.52, 2.55): rough(box("beam", (0.21, BACK - NEAR + 0.2, 0.25), (x + jit(0.03), (BACK + NEAR) / 2, CEIL + 0.02), mat=bm, bev=0.018, seg=3), 40, 0.009)
    y, out = NEAR, []
    while y < BACK:
        w = R.uniform(0.18, 0.30); out.append(box("board", (RIGHT - LEFT + 0.1, w - 0.004, 0.03), (0, y + w / 2, CEIL + 0.16 + jit(0.002)), mat=bd, bev=0.003, turn=0.002)); y += w
    join(out, "boards")


def hearth():
    """A big stone hearth in the right-hand wall: granite jambs and a lintel, a plastered hood, driftwood burning on the flags."""
    g, y0, y1 = granite(), -0.95, 0.85
    out = []
    for y in (y0, y1):
        z = 0.0
        for h in (0.36, 0.40, 0.42): out.append(rough(box("jamb", (0.46, 0.27, h - 0.006), (RIGHT - 0.21 + jit(0.01), y + jit(0.008), z + h / 2), mat=g, bev=0.018, seg=3), 8, 0.008)); z += h
    out.append(rough(box("lintel", (0.52, y1 - y0 + 0.42, 0.30), (RIGHT - 0.24, (y0 + y1) / 2, 1.33), mat=g, bev=0.022, seg=3), 24, 0.010))
    join(out, "hearth")
    a, b = y0 - 0.17, y1 + 0.17
    rubble("hood", ((RIGHT - 0.44, b, 1.48), (RIGHT - 0.44, a, 1.48), (RIGHT - 0.10, a + 0.25, CEIL), (RIGHT - 0.10, b - 0.25, CEIL)), 120, 96, 0.018, 11)
    rubble("hood", ((RIGHT, b, 1.48), (RIGHT - 0.44, b, 1.48), (RIGHT - 0.10, b - 0.25, CEIL), (RIGHT, b - 0.25, CEIL)), 30, 96, 0.012, 12)
    box("soot", (0.05, y1 - y0, 1.2), (RIGHT - 0.03, (y0 + y1) / 2, 0.6), mat=plain((0.012, 0.010, 0.009), 0.95), bev=0)
    drift = timber((0.10, 0.085, 0.07), (0.30, 0.27, 0.225), "X", 60.0, 0.9, wear=0.4, dirt=0.7, grey=0.8)
    for k in range(6): box("drift", (0.55 + 0.1 * jit(1), 0.055, 0.05), (RIGHT - 0.26, -0.05 + jit(0.25), 0.07 + 0.04 * k), rot=(jit(0.3), jit(0.25), math.pi / 2 + jit(0.7)), mat=drift, bev=0.018, seg=3)
    area("fire", (RIGHT - 0.30, -0.05, 0.42), (0.4, 1.3, 0.95), (0.62, 0.50), 60.0, "fire")
    point("embers", (RIGHT - 0.42, -0.02, 0.55), 26.0, 0.12, "fire")


@once
def charted(file):
    """The chart's own picture on worn paper."""
    n = N("charted")
    uv = n.coords("UV")
    t = n.node("ShaderNodeTexImage"); t.image = bpy.data.images.load(file); n.put(t.inputs[0], uv)
    c = n.coords()
    a, b = n.noise(c, 9.0, 6, 0.66), n.noise(c, 420.0, 3, 0.6)
    col = n.mix(1.0, t.outputs[0], n.mix(a, (0.92, 0.89, 0.80), (0.72, 0.66, 0.54)), "MULTIPLY")
    col = n.mix(n.math("MULTIPLY", n.rng(n.noise(c, 23.0, 6, 0.7), 0.58, 0.70), 0.35), col, (0.36, 0.26, 0.14))
    return n.done(n.bsdf(col, 0.85, normal=n.bump(n.math("ADD", b, n.math("MULTIPLY", a, 2.0)), 0.25, 0.0012), Specular_IOR_Level=0.15))


def chart_sheet(name, W, D, at, turn, file=CHART, curl=0.05, folds=(0.333, 0.667), seed=0.0):
    """The bay on its paper: creased where it was folded, its corners wanting to roll. North is away from whoever stands on its near side when `turn` is nought."""
    nx, ny, v, uv, f = 150, 120, [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            a, b = i / nx, j / ny
            z = 0.0014 + 0.0022 * (0.5 + mnoise.noise((a * W * 6 + seed, b * D * 5, 1.0)))
            for q in folds: z += 0.0042 * math.exp(-abs(a - q) * W / 0.018)
            z += 0.0036 * math.exp(-abs(b - 0.5) * D / 0.018)
            r = min(math.hypot((a - x) * W, (b - y) * D) for x in (0, 1) for y in (0, 1))
            z += curl * max(0, 1 - r / 0.11) ** 2.2
            v.append(((a - 0.5) * W, (b - 0.5) * D, z)); uv.append((a, b))
    for j in range(ny):
        for i in range(nx):
            q = j * (nx + 1) + i; f.append((q, q + 1, q + nx + 2, q + nx + 1))
    o = mesh(name, v, f, charted(file), True, uv); m = o.modifiers.new("thick", "SOLIDIFY"); m.thickness = 0.0005
    o.location, o.rotation_euler.z = at, turn
    return o


def table():
    """A long oak table on trestles, older than the war; on it the chart, pinned flat, and what he works with."""
    top, leg = timber((0.060, 0.030, 0.014), (0.26, 0.145, 0.070), "X", 40.0, 0.55, spec=0.16, use=1.0, wear=0.95, var=0.25, dirt=0.85, stains=0.7, pore=0.9, knots=0.5), timber((0.034, 0.018, 0.009), (0.15, 0.085, 0.043), "Z", 46.0, 0.55, wear=0.8, dirt=0.8)
    out, y = [], TY0
    for d in (0.26, 0.24, 0.27, TY1 - TY0 - 0.77): out.append(rough(box("plank", (TX1 - TX0, d - 0.0018, 0.048), ((TX0 + TX1) / 2, y + d / 2, T - 0.024 + jit(0.0006)), mat=top, bev=0.006, turn=0.0010, seg=3), 26, 0.0014)); y += d
    join(out, "tabletop"); u = []
    for x in (TX0 + 0.40, TX1 - 0.40):
        for s in (-1, 1): u.append(box("leg", (0.09, 0.08, T - 0.05), (x, (TY0 + TY1) / 2 + s * 0.31, (T - 0.05) / 2), rot=(s * 0.13, 0, 0), mat=leg, bev=0.008))
        u.append(box("bearer", (0.10, TY1 - TY0 - 0.12, 0.08), (x, (TY0 + TY1) / 2, T - 0.088), mat=leg, bev=0.008))
    u.append(box("stretcher", (TX1 - TX0 - 0.7, 0.05, 0.11), ((TX0 + TX1) / 2, (TY0 + TY1) / 2, 0.26), mat=leg, bev=0.006)); join(u, "trestles")
    # The bay of Saint-Brieuc nearest the visitor, for whom it has been turned: north is away from him.
    chart_sheet("chart", 1.02, 0.865, (-0.02, 1.205, T), 0.03)
    br = oldbrass(0.7)
    for x, y in ((-0.50, 0.80), (0.47, 0.83), (-0.52, 1.61), (0.45, 1.64)): lathe("pin", [(0.0, 0.0085), (0.006, 0.0078), (0.0072, 0.0050), (0.004, 0.0035), (0.0, 0.0030)], at=(x, y, T + 0.004), mat=br, seg=20)
    q = P.inkstand(); group(q if isinstance(q, list) else [q], (0.72, 1.52, T), (0, 0, math.pi + 0.2), "ink")
    q = P.quill(); group(q if isinstance(q, list) else [q], (0.735, 1.53, T + 0.016), (0.30, 0.16, 0.8), "quill")
    for k, (x, y, a) in enumerate(((0.98, 1.12, 0.3), (1.02, 1.16, 0.12), (1.00, 1.45, -0.2))): group([P.sheet(f"paper{k}", 0.20, 0.32, 30, 44, 0.006, mat=paper((0.80, 0.745, 0.61), 0.35), seed=30.0 + k)], (x, y, T + 0.0025 * k), (0, 0, a), "paper")
    group(letter(), (0.72, 1.10, T), (0, 0, 0.35), "letter")
    group(P.book(0.17, 0.24, 0.045, (0.10, 0.045, 0.020)), (-0.86, 1.46, T), (0, 0, 0.25), "book"); group(P.book(0.14, 0.21, 0.035, (0.05, 0.030, 0.020)), (-0.85, 1.45, T + 0.046), (0, 0, -0.1), "book")
    group(P.spyglass(), (-0.90, 1.02, T + 0.0295), (0, math.pi / 2, 0.5), "glass")
    for q in (-1, 1): curve("divider", [(0.20 + 0.004 * q, 1.36, T + 0.016), (0.20 + 0.026 * q - 0.05, 1.22, T + 0.008)], 0.0030, br, radii=[1.3, 0.35], res=4)
    lathe("joint", [(0, 0), (0.0075, 0), (0.0075, 0.009), (0, 0.010)], at=(0.20, 1.362, T + 0.011), mat=br, seg=24)


def about(state):
    """His camp desk with its letters under the left-hand wall; a cot behind a screen in the far right-hand corner."""
    mah = timber((0.050, 0.018, 0.008), (0.17, 0.070, 0.030), "Y", 50.0, 0.35, wax=0.4, wear=0.6)
    x, y = LEFT + 0.42, 1.55
    parts = [box("desk", (0.52, 0.86, 0.16), (x, y, 0.80), mat=mah, bev=0.004), rough(box("slope", (0.44, 0.80, 0.022), (x + 0.02, y, 0.905), rot=(0, 0.16, 0), mat=mah, bev=0.004), 4, 0.0005)]
    for s in (-1, 1):
        for r in (-1, 1): parts.append(box("leg", (0.035, 0.035, 0.98), (x, y + s * 0.36, 0.40), rot=(0, r * 0.52, 0), mat=mah, bev=0.004))
    join(parts, "campdesk")
    for k in range(9): group([P.sheet(f"let{k}", 0.115, 0.205, 16, 26, 0.006, mat=paper((0.79 - 0.06 * R.random(), 0.72, 0.58), 0.4), seed=70.0 + k)], (x + 0.02 + jit(0.09), y + jit(0.28), 0.935 + 0.003 * k), (0, 0.16, jit(1.2)), "let")
    inn.chair((x + 0.62, y + 0.05), -math.pi / 2 + 0.25)
    if "risen" in state: inn.chair((HIM[0] + 0.55, HIM[1] + 0.42), 0.55)
    else: inn.chair((HIM[0] + 0.02, HIM[1] + 0.05), 0.0)
    # The screen: three leaves of stretched canvas, painted a brown green, on oak.
    oak, stuff = timber((0.030, 0.018, 0.010), (0.12, 0.074, 0.042), "Z", 46.0, 0.6), cloth((0.060, 0.066, 0.045), 500.0, 0.9, 0.2, 0.6)
    p = Vector((1.35, 3.22, 0))
    for a in (-0.55, 0.42, -0.50):
        d = Vector((math.cos(a), math.sin(a), 0)) * 0.56; m = p + d / 2
        for q in (p + d * 0.03, p + d * 0.97): box("post", (0.032, 0.026, 1.72), (q.x, q.y, 0.88), rot=(0, 0, a), mat=oak, bev=0.004)
        for z in (0.10, 1.70): box("rail", (0.54, 0.024, 0.045), (m.x, m.y, z), rot=(0, 0, a), mat=oak, bev=0.004)
        sag = mesh("leaf", [(m + d * (i / 14 - 0.5) + Vector((0, 0.004 * math.sin(i) * math.sin(j * 0.9), 0.12 + 1.56 * j / 20))) for j in range(21) for i in range(15)], [(j * 15 + i, j * 15 + i + 1, j * 15 + i + 16, j * 15 + i + 15) for j in range(20) for i in range(14)], stuff, True); sag.data.update()
        p = p + d
    blanket = cloth((0.24, 0.215, 0.17), 420.0, 0.95, 0.4, 0.4)
    box("cot", (0.75, 1.5, 0.12), (2.62, 2.75, 0.48), mat=blanket, bev=0.05, seg=5)
    box("cotframe", (0.80, 1.6, 0.06), (2.62, 2.75, 0.39), mat=oak, bev=0.006)
    # His cloak and hat on pegs by the window.
    import cabin
    wool = cloth((0.018, 0.024, 0.050), 700.0, 0.95, 0.30, 0.5)
    for n, (long, wide, neck, folds, seed, lift) in {"cloak": (1.20, 0.25, 0.03, 5.5, 5.1, 0.0), "cape": (0.40, 0.23, 0.034, 4.5, 2.7, 0.02)}.items():
        o = cabin.hung(n, long, wide, neck, folds, seed, wool, lift)
        for q in o.data.vertices:                                   # its hem drawn up where a fold stands out, or from above it is cut like a battlement
            t = -q.co.z / long; q.co.z += t * t * (0.62 * (-q.co.y - 0.05 - lift) + 0.018 * mnoise.noise((q.co.x * 9, seed, 1.0)))
        o.location = (0.62, BACK - 0.035, 1.86)
    lathe("peg", [(0.007, 0.0), (0.0065, 0.06), (0.012, 0.075), (0.010, 0.085), (0.0, 0.088)], at=(0.62, BACK - 0.02, 1.865), rot=(math.pi / 2 - 0.2, 0, 0), mat=oak, seg=24)


def lights():
    W = BACK + WALL
    area("sky", (-1.2, W + 7.0, 6.0), (-1.1, W, 1.5), (16.0, 9.0), 2600.0, "sky")
    area("sea", (-1.1, W + 7.0, -4.0), (-1.1, W, 1.4), (15.0, 6.0), 420.0, "sky")
    d = bpy.data.lights.new("sun", "SUN"); d.energy, d.angle = 5.0, 0.0075
    o = link(bpy.data.objects.new("sun", d)); a, h = math.radians(SUN[0]), math.radians(SUN[1])
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((-math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), -math.sin(h))).to_track_quat("-Z", "Y")
    o.lightgroup, o.visible_camera = "sun", False


def build(state, view):
    s = set(state)
    walls(); window(); floor(); ceiling(); hearth(); table(); about(s); lights()
    seated.seat(state)
    return {"window": ((OUT0 + OUT1) / 2, BACK + WALL, 1.5), "fire": (RIGHT - 0.3, 0, 0.4)}

