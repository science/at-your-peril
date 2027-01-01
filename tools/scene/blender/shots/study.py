"""
Two rooms with a desk in them, for the end of level 3's road (docs/design/level-3-the-news.md), by candlelight. State `dock`: Sir Edmund Carrow's at Plymouth Dock at half past five on a December
evening, the walls and the window of innroom.py, the very last of the day over the Hamoaze in it: the sun has been down an hour. State `office`: Lord Spencer's at the Admiralty, by night: a wall of old painted panelling, a press of books.
X is to the visitor's right, Y away from him, Z up, in metres. Candles and papers in hand as in castlenight.py (`candle:x:y:power:z`, `sheet:x:y:z:turn:lean`); `bell:x:y:z:lean`: a hand bell, its handle's middle there.
"""
import innroom as inn
import props as P
import seated
from castlenight import held
from kit import *  # noqa: F403
from room import framed

GROUPS = ["candle", "fire", "sky"]
VIEWS = {**still_views("study")}
T = 0.755                                       # the desks' tops


def desk(x0, x1, y0, y1, green=True):
    """A pedestal writing desk of mahogany, its top lined with cloth or leather, brass drop handles on the drawers."""
    mx, mz = timber((0.050, 0.018, 0.008), (0.19, 0.075, 0.032), "X", 44.0, 0.34, wax=0.5, wear=0.7), timber((0.050, 0.018, 0.008), (0.17, 0.068, 0.030), "Z", 44.0, 0.36, wax=0.4, wear=0.6)
    box("desktop", (x1 - x0, y1 - y0, 0.032), ((x0 + x1) / 2, (y0 + y1) / 2, T - 0.016), mat=mx, bev=0.007, seg=4)
    box("lining", (x1 - x0 - 0.13, y1 - y0 - 0.13, 0.002), ((x0 + x1) / 2, (y0 + y1) / 2, T + 0.0006), mat=cloth((0.018, 0.045, 0.024), 420.0, 0.95, 0.4, 0.6) if green else leather((0.045, 0.014, 0.008), 0.5, 0.7), bev=0)
    for s, x in ((-1, x0 + 0.24), (1, x1 - 0.24)):
        box("pedestal", (0.42, y1 - y0 - 0.08, T - 0.05), (x, (y0 + y1) / 2, (T - 0.03) / 2), mat=mz, bev=0.005)
        for k in range(3):
            z = 0.14 + 0.215 * k; box("drawer", (0.36, 0.012, 0.19), (x, y0 + 0.038, z), mat=mx, bev=0.004)
            curve("handle", [(x - 0.04, y0 + 0.028, z + 0.015), (x - 0.036, y0 + 0.014, z - 0.012), (x, y0 + 0.011, z - 0.020), (x + 0.036, y0 + 0.014, z - 0.012), (x + 0.04, y0 + 0.028, z + 0.015)], 0.0035, oldbrass(0.6), res=6)
    box("frieze", (x1 - x0 - 0.5, 0.02, 0.10), ((x0 + x1) / 2, y0 + 0.06, T - 0.085), mat=mx, bev=0.004)


def books(x0, x1, y, z, deep=0.20, seed=1):
    """A shelf full of old calf and vellum, some of them leaning."""
    x = x0; k = seed
    while x < x1 - 0.02:
        w, h = R.uniform(0.018, 0.055), R.uniform(0.19, 0.29); c = ((0.10, 0.045, 0.020), (0.055, 0.026, 0.014), (0.16, 0.10, 0.05), (0.028, 0.020, 0.018), (0.30, 0.25, 0.16), (0.075, 0.018, 0.012))[k * 7 % 6]; lean = 0.10 if k % 11 == 0 else jit(0.008)
        box("spine", (w, deep, h), (x + w / 2, y + jit(0.008), z + h / 2), (0, lean, 0), leather(c, 0.5, 0.7), 0.004, seg=3); x += w + 0.0015 + (0.03 if k % 11 == 0 else 0); k += 1


def press(x0, x1, y, high, rows=6):
    """A tall press of books against the wall whose face is at y."""
    mz = timber((0.040, 0.016, 0.008), (0.15, 0.062, 0.028), "Z", 44.0, 0.4, wax=0.3, wear=0.6); mx = timber((0.040, 0.016, 0.008), (0.15, 0.062, 0.028), "X", 44.0, 0.4, wax=0.3, wear=0.6)
    for x in (x0 + 0.02, x1 - 0.02): box("upright", (0.04, 0.32, high), (x, y - 0.16, high / 2), mat=mz, bev=0.004)
    box("cornice", (x1 - x0 + 0.08, 0.37, 0.09), ((x0 + x1) / 2, y - 0.165, high + 0.02), mat=mx, bev=0.012, seg=4)
    for k in range(rows + 1):
        z = 0.10 + (high - 0.14) * k / rows; box("shelf", (x1 - x0 - 0.06, 0.30, 0.024), ((x0 + x1) / 2, y - 0.155, z), mat=mx, bev=0.003)
        if k < rows: books(x0 + 0.045, x1 - 0.05, y - 0.15, z + 0.012, seed=3 * k + 1)


def papers(at, n=5, spread=0.03, seed=40.0, folded=True):
    for k in range(n): group([P.sheet("paper", 0.20, 0.32, 24, 36, 0.006, (0.5,) if folded else (), paper((0.80 - 0.05 * R.random(), 0.74, 0.60), 0.35), seed + k)], (at[0] + jit(spread), at[1] + jit(spread), T + 0.0025 + 0.0026 * k), (0, 0, jit(0.5)), "papers")


def writing(x, y):
    q = P.inkstand(); group(q, (x, y, T + 0.002), (0, 0, 0.3), "ink"); q = P.quill(); group(q, (x + 0.022, y, T + 0.018), (0.25, 0.20, 0.8), "quill")


def ring(at, lean):
    """A small brass hand bell with a turned handle, held by it."""
    br = oldbrass(0.8); wd = timber((0.03, 0.014, 0.007), (0.12, 0.05, 0.022), "Z", 60.0, 0.35, wax=0.5)
    group([lathe("bell", [(0, -0.060), (0.012, -0.062), (0.020, -0.070), (0.026, -0.090), (0.031, -0.112), (0.042, -0.128), (0.045, -0.131), (0.041, -0.130), (0.028, -0.110), (0.022, -0.088), (0, -0.068)], mat=br, seg=64),
           lathe("handle", [(0, 0.055), (0.009, 0.052), (0.012, 0.040), (0.008, 0.022), (0.010, 0.0), (0.009, -0.03), (0.006, -0.045), (0.011, -0.055), (0, -0.060)], mat=wd, seg=40), lathe("tongue", [(0, -0.145), (0.006, -0.139), (0.003, -0.13), (0.0015, -0.08), (0, -0.07)], mat=iron(0.2), seg=20)], at, (lean, 0.25, 0), "bell")


def harbour():
    """What the last light shows through the glass: a low yellow west, the hills beyond the water, a hulk or two with their lower masts, and the roofs of the Dock."""
    n = N("west"); z = n.sep(n.coords())[2]; c = n.mix(n.rng(z, 0.6, 2.6), (0.80, 0.27, 0.07), (0.20, 0.16, 0.17)); c = n.mix(n.rng(z, 1.8, 7.0), c, (0.026, 0.042, 0.085)); m = n.done(n.shader("ShaderNodeEmission", Color=c, Strength=0.50))
    o = mesh("west", [(-40, 60, -12), (40, 60, -12), (40, 60, 30), (-40, 60, 30)], [(0, 1, 2, 3)], m); o.lightgroup = "sky"
    dark, water = plain((0.010, 0.011, 0.014), 0.9), n
    w = N("hamoaze"); q = w.coords(); mesh("water", [(-50, 14, -6), (50, 14, -6), (50, 59, -6), (-50, 59, -6)], [(0, 1, 2, 3)], w.done(w.bsdf((0.02, 0.025, 0.03), 0.22, normal=w.bump(w.noise(q, 1.4, 4, 0.6), 0.5, 0.2))))
    v, k = [], 80
    for i in range(k + 1): x = -45 + 90 * i / k; h = 1.0 + 1.3 * mnoise.noise((x * 0.07, 2.0, 1.0)) + 0.3 * mnoise.noise((x * 0.5, 7.0, 1.0)); v += [(x, 58, -7), (x, 58, h - 0.4)]
    mesh("mount", v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(k)], dark)
    for x, y, s in ((-9.5, 42, 1.0), (4.5, 48, 1.1), (13, 40, 0.9)):
        box("hulk", (7.0 * s, 1.5, 2.0 * s), (x, y, -5.0), mat=dark, bev=0.2)
        for d, h in ((-2.2, 9.0), (0.2, 10.6), (2.3, 8.0)): box("mast", (0.16, 0.16, h * s), (x + d * s, y, -4.4 + h * s / 2), mat=dark, bev=0); box("yard", (1.9 * s, 0.10, 0.10), (x + d * s, y, -4.4 + h * s * 0.72), mat=dark, bev=0)
    for k, x in enumerate((-7.5, -4.6, -1.6, 1.8, 4.9, 7.8)):
        y, h = 12 + jit(1.5), -1.2 + jit(0.5); box("house", (2.6, 2.4, 5), (x, y, h - 2.5), mat=dark, bev=0); mesh("roof", [(x - 1.35, y - 1.3, h), (x + 1.35, y - 1.3, h), (x + 1.35, y + 1.3, h), (x - 1.35, y + 1.3, h), (x - 1.35, y, h + 1.0), (x + 1.35, y, h + 1.0)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], dark); box("stack", (0.45, 0.4, 1.0), (x + 0.9, y, h + 1.2), mat=dark, bev=0)
        if k % 2: b = box("lit", (0.35, 0.02, 0.45), (x - 0.3, y - 1.22, h - 0.6), mat=_lit(), bev=0); b.lightgroup = "sky"


@once
def _lit():
    n = N("litwindow"); return n.done(n.shader("ShaderNodeEmission", Color=(1.0, 0.55, 0.2, 1), Strength=2.5))


def dock(s):
    inn.walls(); inn.floor(); inn.dado(); inn.window(); harbour(); desk(-0.95, 0.95, 0.42, 1.08); press(1.22, 2.24, 1.97, 2.02, 5)
    inn.chair((0.72, 1.52), 0.75)
    papers((0.55, 0.78), 6); papers((-0.66, 0.80), 3, 0.02, 60.0); writing(0.24, 0.90)
    for k, c in enumerate(((0.10, 0.045, 0.020), (0.05, 0.030, 0.020))): group(P.book(0.19 - 0.02 * k, 0.26, 0.045, c), (-0.72, 0.98, T + 0.002 + 0.046 * k), (0, 0, 0.2 - 0.3 * k), "book")
    area("dusk", (-0.15, 2.55, 1.60), (-0.1, 1.0, 1.2), (2.3, 1.3), 2.2, "sky"); area("fire", (inn.RIGHT - 0.42, -0.35, 0.36), (0.3, 1.2, 0.9), (0.52, 0.30), 12.0, "fire")


def office(s):
    L, Rr, B, C = -2.7, 2.7, 2.75, 3.3; drab, under = (0.190, 0.185, 0.125), (0.09, 0.06, 0.035); pz = oldpaint(drab, under, "Z", 0.45, 0.5, 0.6, smoke=0.3)
    a, b = framed("panelling", L, 1.05, 0.0, C, [L + 1.25, L + 2.5], [0.92], pz, stile=0.13, thick=0.045); join(a + b, "panelling").location.y = B
    for prof, z in (([(0, -0.04), (0.02, -0.04), (0.045, 0.0), (0.045, 0.02), (0, 0.035)], 0.92), ([(0, 0), (0.03, 0), (0.03, 0.16), (0.012, 0.19), (0, 0.19)], 0.0), ([(0, 0), (0.03, 0.0), (0.05, 0.06), (0.11, 0.10), (0.12, 0.15), (0, 0.15)], C - 0.16)): inn.run_of("rail", prof, (L, B - 0.022, z), (1.05, B - 0.022, z), (0, -1, 0), pz)
    press(1.10, 2.62, B, 2.75, 7); dark = plain((0.03, 0.028, 0.022), 0.9)
    for size, at in (((0.1, 6, C), (L - 0.05, 0, C / 2)), ((0.1, 6, C), (Rr + 0.05, 0, C / 2)), ((6, 0.1, C), (0, -2.8, C / 2)), ((6, 0.1, C), (0, B + 0.15, C / 2)), ((6, 6, 0.1), (0, 0, C + 0.05))): box("shell", size, at, mat=dark, bev=0)
    inn.floor()
    # A dark sea piece in a worn gilt frame, to the left behind him.
    gilt = metal((0.62, 0.40, 0.14), 0.42, (0.10, 0.06, 0.03), 0.6); n = N("seapiece"); u, v, _ = n.sep(n.coords("UV")); cl = n.noise(n.coords("UV"), 4.0, 6, 0.6); m = n.done(n.bsdf(n.mix(n.rng(v, 0.30, 0.36), n.mix(cl, (0.010, 0.014, 0.013), (0.035, 0.045, 0.040)), n.mix(n.math("MULTIPLY", cl, n.rng(v, 1.0, 0.3)), (0.05, 0.05, 0.045), (0.40, 0.31, 0.18))), 0.35))
    x, z = -0.98, 1.86; o = mesh("canvas", [(x - 0.50, B - 0.05, z - 0.34), (x + 0.50, B - 0.05, z - 0.34), (x + 0.50, B - 0.05, z + 0.34), (x - 0.50, B - 0.05, z + 0.34)], [(0, 1, 2, 3)], m, False, [(0, 0), (1, 0), (1, 1), (0, 1)])
    for size, at in (((1.14, 0.06, 0.075), (x, B - 0.07, z - 0.37)), ((1.14, 0.06, 0.075), (x, B - 0.07, z + 0.37)), ((0.075, 0.06, 0.74), (x - 0.53, B - 0.07, z)), ((0.075, 0.06, 0.74), (x + 0.53, B - 0.07, z))): box("frame", size, at, mat=gilt, bev=0.02, seg=5)
    desk(-1.05, 1.15, 0.40, 1.22, False); inn.chair((0.0, 1.66), 0.0)
    papers((0.72, 0.86), 9, 0.025, 50.0); papers((-0.74, 0.92), 5, 0.02, 70.0); papers((0.90, 1.05), 4, 0.03, 90.0); writing(-0.34, 0.98)
    group([P.sheet("yours", 0.20, 0.25, 30, 40, 0.014, (0.34, 0.67), paper((0.72, 0.64, 0.48), 0.6, True, True), 5.0, 0.005)], (0.215, 1.045, T + 0.003), (0, 0, math.pi - 0.20), "yours"); group([P.sheet("his", 0.20, 0.32, 24, 36, 0.004, (), paper((0.84, 0.79, 0.66), 0.2), 8.0)], (-0.06, 1.02, T + 0.003), (0, 0, math.pi + 0.12), "his")
    q = P.packet(0.13, 0.085); group(q if isinstance(q, list) else [q], (0.46, 0.72, T + 0.004), (0, 0, 0.5), "packet")
    area("fire", (2.2, 0.0, 0.45), (0.2, 1.6, 1.0), (0.7, 0.5), 16.0, "fire")


def build(state, view):
    s = set(state); dock(s) if "dock" in s else office(s)
    held(state, view); seated.seat(state)
    for q in (x.split(":") for x in state if x.startswith("bell:")): ring(tuple(map(float, q[1:4])), float(q[4]))
    return {}
