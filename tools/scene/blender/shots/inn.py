"""
The inn over the harbour: Mr Ashby's talk (docs/design/in-your-own-words.md, T208). `wide` is the captain's own eyes in his
chair, a wide band of a sphere for the page to turn his head in; `window` is from his feet, close to the glass. Mr Ashby is
never seen: his chair stands at the right-hand end of the table, turned to the captain's, and his hat, his gloves and his glass are before
it. The window is left open for the page to fill. The states are the ways the talk can end, and `first`, before he has shown his letter.
"""
import os

import cabin
import innroom as inn
import props as P
import seated
from innroom import GLASS, LEFT, RIGHT, TABLE, WALL, X0, X1
from kit import *  # noqa: F403
from kit import _grime

T = TABLE
EYE = (0.0, 0.0, 1.20)
GROUPS = ["sky", "sun", "candle", "fire"]
CANDLE = (-0.500, 1.095)
SUN = (24.0, 11.0)      # how far to the left of straight out, and how high (degrees)

MIX = (math.radians(6), math.radians(-4))

# How the talk can end (src/exercise/talk-words.ts), and how he left his chair: he stops where he is, waiting for a ship; he stays,
# and has got up to look out; he goes to the flagship; he has been hurt. With none of these he is only out of sight.
CHAIR = {"step": ((0.42, 1.54), -0.80), "stay": ((0.42, 1.54), -0.80), "flag": ((0.02, 1.555), 0.0), "hurt": ((0.42, 1.47), 0.55), "": ((0.30, 1.50), -0.45)}

HE = ((0.33, 1.50), -0.45)          # where he sits, and how far he is turned: as his chair is
CLOSE = ((0.06, 1.58), -0.25)       # and for the still of his hands alone (state `gloves`), square behind the table, that both may lie on it: no more of the room is seen

VIEWS = {
    "wide": {"pano": (-62, 62, -46, 36), "size": (4600, 3042), "at": EYE},
    "window": {"at": (-0.10, 1.05, 1.55), "look": (-0.10, 2.05, 1.55 - math.tan(math.radians(13))), "lens": 22, "size": (3000, 1800)},
    # For a picture to be worked over by hand: what the page shows when he looks a little to the right of straight out.
    "mix": {"at": EYE, "look": (math.sin(MIX[0]) * math.cos(MIX[1]), math.cos(MIX[0]) * math.cos(MIX[1]), 1.20 + math.sin(MIX[1])), "lens": 36 / (2 * math.tan(math.radians(22)) * 16 / 9), "size": (2560, 1440)},
    # Mr Ashby alone in his chair: the very picture ../unreal/sitting.py makes of him, for what stands before him (../unreal/lay.py).
    "him": {"at": EYE, "look": (0.24, 1.42, 1.00), "lens": 36 / (2 * math.tan(math.radians(25.5)) * 1.1), "size": (1584, 1440)},
    # The page's own field at rest, for trying things.
    "front": {"at": EYE, "look": (0.0, 1.0, 1.20 - math.tan(math.radians(7))), "lens": 25.06, "size": (2560, 1440)},
    "table": {"at": EYE, "look": (0.05, 1.05, 0.80), "lens": 50, "size": (2560, 1440)},
    "right": {"at": EYE, "look": (1.35, 1.6, 1.00), "lens": 28, "size": (2560, 1440)},
    "left": {"at": EYE, "look": (-1.2, 1.6, 0.95), "lens": 28, "size": (2560, 1440)},
}

VIEWS.update(still_views("inn"))      # the stills of ../../shots.json


def build(state, view):
    s = set(state)
    grey = "grey" in s
    import time
    t0 = [time.time()]

    def lap(n):
        if os.environ.get("LAPS"):
            print(f"RENDERED lap {n} {time.time() - t0[0]:.1f}")
        t0[0] = time.time()

    inn.walls()
    lap("walls")
    inn.floor()
    lap("floor")
    inn.dado()
    lap("dado")
    inn.window()
    lap("window")
    inn.table()
    inn.settle()
    at, turn = CHAIR[next((k for k in CHAIR if k in s), "")]
    inn.chair(*(CLOSE if "gloves" in s else (at, turn)))
    lap("furniture")
    flame = on_table(s)
    lap("table")
    about(s)
    lap("about")
    lights()
    # On trial: he is there to be seen (states `man`; `seen`, by the camera too; `only`, he alone). Nothing else is moved for him.
    if "gloves" in s: seated.sit("Ashby", "gloves", *CLOSE, bool(s & {"only", "seen"}), 0.009)      # as much lower as brings his fingers to the leather
    elif "man" in s: seated.sit("Ashby", "glass" if "glass" in s else "lap", HE[0], HE[1], bool(s & {"only", "seen"}))
    if "only" in s: seated.alone()
    if grey:
        bpy.context.view_layer.material_override = plain((0.42, 0.42, 0.42), 0.75)
    return {"flame": flame, "window": ((X0 + X1) / 2, GLASS, 1.55), "fire": (1.9, 0.0, 0.4)}


def lights():
    # All that comes in by the window: a broad sky, brightest low in the west, and the dimmer water and roofs under it.
    area("sky", (-1.0, 7.5, 5.6), (0, 2.2, 1.55), (17.0, 8.5), 1400.0, "sky")
    area("water", (0.0, 7.5, -1.6), (0, 2.2, 1.55), (15.0, 4.6), 170.0, "sky")
    d = bpy.data.lights.new("sun", "SUN")
    d.energy, d.angle = 5.0, 0.0065
    o = link(bpy.data.objects.new("sun", d))
    a, h = math.radians(SUN[0]), math.radians(SUN[1])
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), -math.sin(h))).to_track_quat("-Z", "Y")
    o.lightgroup = "sun"
    o.visible_camera = False
    # A coal fire in a grate on the north wall, beside him and a little behind.
    area("fire", (RIGHT - 0.42, -0.05, 0.36), (0.6, 1.0, 0.55), (0.52, 0.30), 30.0, "fire")
    point("embers", (RIGHT - 0.50, 0.02, 0.52), 22.0, 0.10, "fire")


# ---------------------------------------------------------------- on the table


def on_table(s):
    left = bool(s & {"step", "flag", "hurt"})          # he has gone, and his hat with him
    ended = left or "stay" in s
    things, top = stick()
    group(things, (*CANDLE, T), (0, 0, 0.7), "candle")["id"] = "candle"
    if "step" in s:
        group([given_up()], (*CANDLE, T), (0, 0, 0.7), "given up")["id"] = "paper"
    flame = (CANDLE[0], CANDLE[1], T + top)
    P.flame_light(flame, 1.0)
    # His glass: not drunk from; or empty; or full to the brim. NOTHING HERE MAY MOVE: a photograph has been made over this layout
    # (as it stood at 2e671210), and the page lights it by these plates.
    group(madeira("his", 1.09 if "hurt" in s else 0.0 if ended else 0.84), (0.100, 1.255, T), (0, 0, 0.4), "glass")["id"] = "glass"
    group(madeira("mine", 0.60), (-0.290, 0.880, T), (0, 0, 1.9), "wine")["id"] = "wine"
    group(bottle(), (-0.375, 1.250, T), (0, 0, 0.8), "bottle")["id"] = "bottle"
    if not left:
        group(cockedhat(), (-0.115, 1.165, T), (0, 0, -0.42), "hat")["id"] = "hat"
    if "flag" not in s:
        group(gloves(), (0.070, 0.910, T), (0, 0, 0.40), "gloves")["id"] = "gloves"
    if not ended and "first" not in s:
        group(letter(), (-0.155, 0.905, T), (0, 0, -0.10), "paper")["id"] = "paper"
    group(plate(), (-0.635, 0.895, T), (0, 0, 0.3), "plate")
    if "gloves" in s:          # a still, and not the live room: his hat is put by, his gloves are under his hands and his glass beside them
        for n, at, turn in (("hat", (-0.62, 1.30, T), 0.3), ("gloves", (0.035, 1.265, T), math.pi - 0.35), ("glass", (-0.205, 1.135, T), 0.4)):
            bpy.data.objects[n].location = at; bpy.data.objects[n].rotation_euler[2] = turn
    return flame


def madeira(name, fill):
    out = P.wineglass(name, max(fill, 0.02), (0.74, 0.42, 0.13), (0.86, 0.60, 0.28))
    if fill <= 0:
        bpy.data.objects.remove(out.pop())
    return out


def letter():
    """
    Captain Pendarves's letter: a quarto sheet of good paper, opened so often along its folds that it no longer shuts and no longer
    lies flat. The writing is a hand's run of loops and says nothing: what it says is in the talk.
    """
    W, H, nx, ny = 0.186, 0.232, 60, 96

    def tent(t, pts):
        for (t0, z0), (t1, z1) in zip(pts, pts[1:]):
            if t <= t1:
                k = (t - t0) / (t1 - t0)
                k = k * 0.7 + 0.3 * k * k * (3 - 2 * k)
                return z0 + (z1 - z0) * k
        return pts[-1][1]

    def height(x, y):
        s, t = x / W + 0.5, y / H + 0.5
        z = tent(t, ((0, 0.0135), (1 / 3, 0.0008), (2 / 3, 0.0165), (1.0, 0.0030)))
        z += tent(s, ((0, 0.0), (0.5, 0.0052), (1.0, 0.0012))) * (0.6 + 0.4 * math.sin(t * 9))
        z += 0.0010 * mnoise.noise((x * 22, y * 18, 6.0)) + 0.0006
        return max(0.0010, z)

    v, uv, f = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = (i / nx - 0.5) * W, (j / ny - 0.5) * H
            v.append((x, y, height(x, y)))
            uv.append((i / nx, j / ny))
    for j in range(ny):
        for i in range(nx):
            q = j * (nx + 1) + i
            f.append((q, q + 1, q + nx + 2, q + nx + 1))
    out = [mesh("sheet", v, f, paper((0.80, 0.750, 0.62), 0.45), True, uv)]
    # The folds, soiled and going at the crossings.
    soil = N("soiled")
    k = soil.rng(soil.noise(soil.coords(), 130.0, 4, 0.65), 0.40, 0.66, 0.0, 0.62)
    sm = soil.done(soil.mixsh(k, soil.shader("ShaderNodeBsdfTransparent"), soil.shader("ShaderNodeBsdfDiffuse", Color=(0.33, 0.235, 0.135))))
    lines = [[(-W / 2 + W * i / 40, y) for i in range(41)] for y in (-H / 6, H / 6)] + [[(0.0, -H / 2 + H * i / 40) for i in range(41)]]
    for ln in lines:
        out.append(curve("fold", [(x, y, height(x, y) + 0.0002) for x, y in ln], 0.0007, sm, res=1))
    ink = plain((0.030, 0.019, 0.011), 0.6)
    cu = bpy.data.curves.new("hand", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 0.00020, 0
    cu.materials.append(ink)
    rr = random.Random(1797)
    y, row = H / 2 - 0.022, 0
    while y > -H / 2 + 0.030:
        x = -W / 2 + (0.018 if row else 0.024) + (0.016 if row in (1, 6, 11) else 0) + rr.uniform(0, 0.002)
        end = W / 2 - 0.010 - rr.uniform(0, 0.010) if row not in (0, 5, 10, 15) else rr.uniform(-0.04, 0.03)
        while x < end:
            pts, letters = [], rr.choice((2, 2, 3, 3, 4, 5, 6, 7))
            for _ in range(letters):
                w, tall = rr.uniform(0.0017, 0.0025), rr.choice((0.0016, 0.0017, 0.0018, 0.0016, 0.0040, -0.0026))
                for q in range(7):
                    t = q / 6
                    up = math.sin(math.pi * t) * tall
                    pts.append((x + w * t + 0.0008 * math.sin(2 * math.pi * t) + up * 0.55, y + up))
                x += w
            pts = [p for p in pts if abs(p[0]) < W / 2 - 0.004]
            if len(pts) > 3:
                sp = cu.splines.new("POLY")
                sp.points.add(len(pts) - 1)
                for q, (px, py) in enumerate(pts):
                    sp.points[q].co = (px, py, height(px, py) + 0.0001, 1)
                    sp.points[q].radius = rr.uniform(0.7, 1.2)
            x += rr.uniform(0.0020, 0.0034)
        y -= 0.0092 + rr.uniform(-0.0003, 0.0003)
        row += 1
    # And his name, large.
    sp = cu.splines.new("POLY")
    N_ = 90
    sp.points.add(N_)
    for q in range(N_ + 1):
        t = q / N_
        px, py = 0.012 + 0.062 * t + 0.0030 * math.sin(t * 40), -H / 2 + 0.020 + 0.0035 * math.sin(t * 47) * (1 - 0.6 * t) + (0.006 * math.exp(-(t / 0.08) ** 2))
        sp.points[q].co = (px, py, height(px, py) + 0.0001, 1)
        sp.points[q].radius = 1.3
    out.append(link(bpy.data.objects.new("hand", cu)))
    return out


def given_up():
    """The letter folded small and left in the dish of the candlestick, one corner of it beginning to go brown."""
    n = N("scorched")
    c = n.coords()
    x, y, _ = n.sep(c)
    a = n.noise(c, 60.0, 5, 0.65)
    near = n.math("ADD", n.math("ADD", x, y), n.math("MULTIPLY", n.math("SUBTRACT", a, 0.5), 0.030))
    col = n.mix(n.rng(near, 0.026, 0.058), (0.78, 0.73, 0.60), (0.20, 0.105, 0.040))
    col = n.mix(n.rng(near, 0.062, 0.078), col, (0.022, 0.016, 0.012))
    m = n.done(n.bsdf(col, 0.8, normal=n.bump(a, 0.25, 0.0006), Specular_IOR_Level=0.2))
    out = []
    for k in range(3):
        o = P.sheet(f"packet{k}", 0.080, 0.058, 30, 22, curl=0.004 + 0.003 * k, folds=(), mat=m, seed=60.0 + k)
        o.location, o.rotation_euler = (0.001 * k, -0.001 * k, 0.0022 * k), (0.03 * k, 0.02 * k, 0.03 * k)
        out.append(o)
    # One edge down in the dish by the stem, the other over its rim.
    return group([group(out, rot=(0, 0, math.pi / 2 + 0.12), name="flat")], (-0.040, -0.026, 0.0165), (0.16, 0.10, 0.5), "packet")


def stick():
    """A plain brass candlestick of the 1770s, the house's best, and a candle a third gone."""
    br = oldbrass(0.62)
    out = [lathe("cs-foot", [(0.0, 0.0), (0.058, 0.0), (0.0605, 0.0020), (0.0605, 0.0052), (0.0570, 0.0072), (0.0500, 0.0082), (0.0445, 0.0115), (0.0420, 0.0155), (0.0330, 0.0185), (0.0220, 0.0230),
                             (0.0148, 0.0310), (0.0118, 0.0420), (0.0110, 0.0500), (0.0150, 0.0540), (0.0192, 0.0585), (0.0192, 0.0620), (0.0140, 0.0665), (0.0102, 0.0730), (0.0098, 0.0850), (0.0118, 0.0980),
                             (0.0158, 0.1070), (0.0168, 0.1130), (0.0145, 0.1175), (0.0125, 0.1210), (0.0128, 0.1390), (0.0160, 0.1425), (0.0232, 0.1440), (0.0240, 0.1456), (0.0232, 0.1470), (0.0122, 0.1472), (0.0118, 0.1300)], mat=br, seg=96, wobble=0.0015)]
    r, b0, top = 0.0112, 0.130, 0.232
    out.append(lathe("cs-candle", [(r * 0.98, b0), (r, b0 + 0.02), (r * 1.01, top - 0.02), (r * 1.03, top - 0.006), (r, top - 0.001), (r * 0.86, top + 0.0005), (r * 0.62, top - 0.0035), (r * 0.25, top - 0.005), (0, top - 0.005)], mat=candlefat(), seg=72, wobble=0.012))
    for k, (a, l, w) in enumerate([(4.4, 0.062, 0.0024), (4.75, 0.030, 0.0019), (2.6, 0.080, 0.0027), (5.7, 0.047, 0.0021), (1.1, 0.030, 0.0018), (3.7, 0.083, 0.0025)]):
        pts = [((r + 0.0004) * math.cos(a + 0.05 * math.sin(i)), (r + 0.0004) * math.sin(a + 0.05 * math.sin(i)), top - 0.001 - l * i / 9) for i in range(10)]
        out.append(curve(f"cs-run{k}", pts, w, candlefat(), radii=[0.55, 0.7, 0.75, 0.7, 0.72, 0.7, 0.78, 0.9, 1.15, 0.8]))
    # What ran down and set in the pan of the socket.
    out.append(lathe("cs-spill", [(0.0, 0.1492), (0.0130, 0.1492), (0.0185, 0.1484), (0.0205, 0.1468), (0.0, 0.1460)], mat=candlefat(), seg=48, wobble=0.07))
    out.append(curve("cs-wick", [(0, 0, top - 0.006), (0.0002, 0, top + 0.004), (0.0012, 0.0004, top + 0.009), (0.0032, 0.0008, top + 0.0125)], 0.0011, plain((0.012, 0.01, 0.009), 0.9)))
    return out, top + 0.022


def candlefat():
    n = N("candlefat")
    a = n.noise(n.coords(), 70, 4, 0.6)
    return n.done(n.bsdf((0.74, 0.665, 0.49), 0.42, normal=n.bump(a, 0.25, 0.0006), Subsurface_Weight=0.5, Subsurface_Radius=(0.008, 0.006, 0.0035), Subsurface_Scale=1.0))


def bottle():
    """A black bottle of the 1790s, blown and shaped by hand: upright sides, a long shoulder, a string of glass under the lip, the cellar's dust on it; the cork drawn and stuck back."""
    n = N("blackglass")
    c = n.coords()
    a, b = n.noise(c, 16.0, 6, 0.68), n.noise(c, 120.0, 4, 0.6)
    _, _, z = n.sep(c)
    dust = n.math("MULTIPLY", n.rng(n.math("ADD", a, n.math("MULTIPLY", b, 0.35)), 0.58, 0.86), n.rng(z, 0.12, 0.23, 0.35, 0.85))
    glassy = n.bsdf((0.010, 0.016, 0.006), n.rng(b, 0.3, 0.7, 0.06, 0.16), normal=n.bump(n.noise(c, 22.0, 3, 0.5), 0.25, 0.0022), Coat_Weight=0.6, Coat_Roughness=0.04, Specular_IOR_Level=0.6)
    m = n.done(n.mixsh(n.math("MULTIPLY", dust, 0.55), glassy, n.shader("ShaderNodeBsdfDiffuse", Color=(0.20, 0.175, 0.135))))
    o = lathe("bottle", [(0.0, 0.010), (0.030, 0.003), (0.0405, 0.0), (0.0440, 0.004), (0.0448, 0.012), (0.0440, 0.060), (0.0436, 0.120), (0.0432, 0.148), (0.0405, 0.166), (0.0340, 0.183), (0.0250, 0.198), (0.0186, 0.214),
                         (0.0162, 0.234), (0.0150, 0.258), (0.0150, 0.262), (0.0188, 0.2640), (0.0192, 0.2680), (0.0180, 0.2715), (0.0146, 0.2730), (0.0144, 0.2790), (0.0130, 0.2800), (0.0105, 0.2795), (0.0100, 0.2700), (0.0, 0.2700)], mat=m, seg=96, wobble=0.006)
    ck = lathe("cork", [(0.0098, -0.018), (0.0100, 0.001), (0.0108, 0.006), (0.0106, 0.0145), (0.0085, 0.0165), (0.0, 0.0160)], mat=timber((0.20, 0.115, 0.055), (0.42, 0.27, 0.14), "Z", 300.0, 0.9, wear=0.2, dirt=0.4), at=(0, 0, 0.280), rot=(0.05, 0.03, 0), seg=40, wobble=0.02)
    return [o, ck]


def cockedhat():
    """
    A sea officer's hat of 1797, plain, as he would wear it ashore on any day: black felt cocked up before and behind, bound with
    silk tape, a black cockade under a loop of gold lace and a button. It stands on the table on its own brim.
    """
    n = N("beaver")
    c = n.coords()
    a, h = n.noise(c, 9.0, 5, 0.6), n.noise(c, 700.0, 3, 0.65)
    col = n.mix(n.rng(a, 0.35, 0.75), (0.020, 0.0185, 0.0180), (0.048, 0.042, 0.038))
    # Rubbed brown where it is taken hold of.
    col = n.mix(n.math("MULTIPLY", n.rng(n.noise(c, 21.0, 6, 0.7), 0.56, 0.72), 0.5), col, (0.080, 0.060, 0.044))
    felt = n.done(n.bsdf(col, n.rng(a, 0.3, 0.7, 0.66, 0.86), normal=n.bump(n.math("ADD", n.math("MULTIPLY", h, 0.5), n.noise(c, 60.0, 4, 0.6)), 0.30, 0.0008), Sheen_Weight=0.12, Specular_IOR_Level=0.15))
    silk = plain((0.024, 0.023, 0.024), 0.30)
    gold = metal((0.86, 0.58, 0.20), 0.34, (0.14, 0.08, 0.03), 0.4, 90.0, 0.4)
    out, nu, nv, HALF = [], 110, 26, 0.200
    edges = []

    def flap(u, t, s):
        e = max(0.0, 1 - abs(u) ** 2.5)
        top = (0.150 if s > 0 else 0.126) * e ** 0.78 + 0.016 * min(1.0, e * 5) + 0.003
        belly = 0.080 * max(0.0, 1 - u * u) ** 0.62
        # The front is caught up to the crown by its loop, and sags a little on either side of it.
        sag = 0.010 * math.exp(-((abs(u) - 0.42) / 0.20) ** 2) * t if s < 0 else 0.004 * math.sin(u * 5) * t
        y = s * (belly * (1 - 0.20 * t) + 0.004 + 0.012 * t * t + sag) + 0.0035 * mnoise.noise((u * 3, t * 2, s))
        z = t * top + 0.005 * (1 - u * u) - 0.004 * abs(u) ** 1.6 + 0.0035 * mnoise.noise((u * 3.4, t * 3, s + 4)) * t + 0.004
        return (HALF * u * (1 + 0.03 * t), y, max(0.0022, z))

    for s in (-1, 1):
        v, f = [], []
        for j in range(nv + 1):
            for i in range(nu + 1):
                v.append(flap(i / nu * 2 - 1, j / nv, s))
        for j in range(nv):
            for i in range(nu):
                q = j * (nu + 1) + i
                f.append((q, q + 1, q + nu + 2, q + nu + 1))
        o = mesh("brim", v, f, felt, True)
        m = o.modifiers.new("thick", "SOLIDIFY")
        m.thickness, m.offset = 0.0032, 0
        out.append(o)
        edges.append(curve("binding", [flap(i / 90 * 2 - 1, 1.0, s) for i in range(91)], 0.0030, silk, res=3))
        edges[-1].scale = (1, 1, 1)
    out += edges
    cr = lathe("crown", [(0.079, 0.006), (0.080, 0.030), (0.076, 0.062), (0.062, 0.086), (0.032, 0.098), (0.0, 0.100)], mat=felt, seg=64)
    cr.scale = (1.12, 0.90, 1)
    out.append(cr)
    # The cockade: a pleated rosette of black silk ribbon.
    ck, ang, R0 = [], 0.0, 0.029
    v, f, seg = [], [], 108
    for ring, (r, z) in enumerate(((0.0, 0.0045), (0.006, 0.0050), (0.014, 0.0046), (R0 - 0.004, 0.0036), (R0, 0.0014))):
        for i in range(seg):
            t = 2 * math.pi * i / seg
            k = (0.0012 * math.cos(t * 18) + 0.0006 * math.cos(t * 5 + 1)) * min(1.0, r / 0.012)
            v.append(((r + (0.0010 * math.cos(t * 18) if ring > 2 else 0)) * math.cos(t), (r + (0.0010 * math.cos(t * 18) if ring > 2 else 0)) * math.sin(t), z + k))
    for j in range(4):
        for i in range(seg):
            p, q = j * seg + i, j * seg + (i + 1) % seg
            f.append((p, q, q + seg, p + seg))
    del ck, ang
    ro = mesh("cockade", v, f, silk, True)
    u0 = 0.17
    foot, head = Vector(flap(u0, 0.62, -1)), Vector(flap(u0, 0.98, -1))
    lie = math.atan2(head.y - foot.y, head.z - foot.z)
    ro.location = foot.lerp(head, 0.42) + Vector((0, -0.0045, 0))
    ro.rotation_euler = (math.pi / 2 - lie, 0, 0)
    out.append(ro)
    a0, a1 = Vector(flap(u0, 0.985, -1)), Vector(flap(u0, 0.40, -1))
    for dx in (-0.0046, 0.0046):
        pts = [tuple(a0.lerp(a1, i / 14) + Vector((dx * (1 - 0.6 * max(0, (i - 11) / 3)), -0.0030 - 0.0062 * math.sin(math.pi * min(1, i / 11)) ** 0.6, 0))) for i in range(15)]
        out.append(curve("loop", pts, 0.0014, gold, res=3))
    out.append(lathe("button", [(0.0088, 0.0), (0.0084, 0.0022), (0.0045, 0.0042), (0.0, 0.0046)], at=tuple(a1 + Vector((0, -0.0030, 0.002))), rot=(math.pi / 2 - lie, 0, 0), mat=gold, seg=32))
    return out


class Glove:
    """
    An empty glove lying flat, as a height over the table: each finger, the thumb, the palm and the cuff is a flat tube of its
    own, so that the leather is thick in the middle of each and drawn down between them. Along +Y from the cuff to the tips.
    """

    def __init__(self, seed, flip, spread):
        rr = random.Random(seed)
        self.seed, self.flip, self.parts = seed, flip, []
        add = self.parts.append
        for i, (x, l, a) in enumerate(((-0.0330, 0.066, -0.20), (-0.0112, 0.083, -0.06), (0.0112, 0.078, 0.07), (0.0325, 0.060, 0.22))):
            a = a * spread + rr.uniform(-0.07, 0.07)
            b = a + rr.uniform(-0.38, 0.38)
            y0 = 0.128 - 0.005 * abs(i - 1.3)
            m = (x + math.sin(a) * l * 0.5, y0 + math.cos(a) * l * 0.5)
            e = (m[0] + math.sin(b) * l * 0.5, m[1] + math.cos(b) * l * 0.5)
            add(((x * 0.93, y0 - 0.022), m, 0.0122, 0.0118, 0.0074))
            add((m, e, 0.0118, 0.0098, 0.0066))
        add(((-0.022, 0.055), (-0.056, 0.092), 0.0165, 0.0130, 0.0078))
        add(((-0.056, 0.092), (-0.058 + rr.uniform(-0.01, 0.01), 0.126), 0.0130, 0.0100, 0.0068))
        for x in (-0.024, -0.008, 0.008, 0.024):
            add(((x, 0.048), (x * 1.05, 0.120), 0.0205, 0.0185, 0.0088))
            add(((x * 1.12, -0.045), (x, 0.048), 0.0200, 0.0205, 0.0072))

    def at(self, x, y):
        """How far inside the glove a point is (metres, negative outside), and how high the leather stands there."""
        best, hh, w = -1.0, 0.0, 0.0
        for (ax, ay), (bx, by), r0, r1, h in self.parts:
            dx, dy = bx - ax, by - ay
            t = max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
            r = r0 + (r1 - r0) * t
            d = r - math.hypot(x - ax - t * dx, y - ay - t * dy)
            if d > best:
                best = d
            if d > 0:
                q = h * math.sqrt(max(0.0, 1 - (1 - d / r) ** 2)) ** 1.5
                hh = max(hh, q)
        return min(best, y + 0.040), hh

    def made(self, under, place):
        """The glove as a mesh, put where `place` says, over whatever stands `under(x, y)` high."""
        s = 0.00100
        nx, ny = int(0.19 / s), int(0.29 / s)
        P0, keep, v = (-0.095, -0.045), {}, []
        val = [[self.at(P0[0] + i * s, P0[1] + j * s) for i in range(nx)] for j in range(ny)]
        for j in range(1, ny - 1):
            for i in range(1, nx - 1):
                d, h = val[j][i]
                if d < -s * 1.5:
                    continue
                x, y = P0[0] + i * s, P0[1] + j * s
                if d < 0:
                    # The outline itself: drawn to where the edge truly runs.
                    gx, gy = (val[j][i + 1][0] - val[j][i - 1][0]) / (2 * s), (val[j + 1][i][0] - val[j - 1][i][0]) / (2 * s)
                    g = math.hypot(gx, gy) or 1.0
                    x, y, h = x - gx / g * d, y - gy / g * d, 0.0
                keep[i, j] = len(v)
                n = self.seed * 1.7
                k = min(1.0, h / 0.006)
                z = 0.66 * h * (0.85 + 0.32 * mnoise.noise((x * 24 + n, y * 17, n)))
                # Slack: long soft wrinkles across the empty fingers and slantwise over the hand.
                z += k * (0.0008 * mnoise.noise((x * 30, y * 80 + 0.6 * math.sin(x * 60), n)) + 0.0009 * mnoise.noise(((x + y * 0.6) * 70, (y - x) * 14, n + 4)))
                # The three rows of pointing down the back of the hand, and the hem at the wrist.
                for px in (-0.0165, 0.0, 0.0165):
                    if 0.050 < y < 0.122:
                        z += 0.0011 * math.exp(-((x - px * (1 + (y - 0.05) * 3)) / 0.0013) ** 2)
                if y < -0.026:
                    z += 0.0007 * k
                # The mouth stands a little open.
                mouth = max(0.0, 1 - (y + 0.040) / 0.045)
                z += 0.0034 * mouth * mouth * max(0.0, 1 - (x / 0.040) ** 2)
                z = max(0.0012 if h > 0 else 0.0006, z) if y > -0.038 else z
                if self.flip:
                    x = -x
                p = place @ Vector((x, y, 0))
                v.append((p.x, p.y, z + under(p.x, p.y)))
        f = []
        for (i, j), a in keep.items():
            q = [keep.get(c) for c in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            if None not in q and max(val[j + b][i + a][0] for a in (0, 1) for b in (0, 1)) > 0:
                f.append(tuple(reversed(q)) if self.flip else tuple(q))
        return mesh("glove", v, f, None, True)


def gloves():
    """A pair of gloves of York tan, the yellow leather gentlemen wore: one laid on the other, both empty."""
    n = N("yorktan")
    c = n.coords()
    a, g, b = n.noise(c, 24.0, 6, 0.66), n.noise(c, 620.0, 3, 0.6), n.noise(c, 90.0, 5, 0.7)
    col = n.mix(n.rng(a, 0.30, 0.72), (0.52, 0.345, 0.150), (0.36, 0.215, 0.085))
    # Dark with handling where the leather stands up, and in the seams.
    col = n.mix(n.math("MULTIPLY", n.rng(n.math("ADD", _grime(n, 0.006, 8), n.math("MULTIPLY", n.math("SUBTRACT", b, 0.5), 0.8)), 0.35, 0.95), 0.75), col, (0.100, 0.052, 0.020))
    lea = n.done(n.bsdf(col, n.rng(b, 0.3, 0.7, 0.62, 0.85), normal=n.bump(n.math("ADD", n.math("MULTIPLY", g, 0.4), b), 0.30, 0.0004), Sheen_Weight=0.15, Specular_IOR_Level=0.25))
    low, top = Glove(3, False, 1.0), Glove(8, True, 1.15)
    M0 = Matrix.Rotation(0.30, 4, "Z")
    M1 = Matrix.Translation((0.016, 0.004, 0)) @ Matrix.Rotation(-0.42, 4, "Z")
    inv = M0.inverted()

    def flat(x, y):
        return 0.0003

    def over(x, y):
        # What the lower glove makes of the ground: smoothed, for leather does not follow every fold beneath it.
        t = 0.0
        for ox, oy in ((0, 0), (0.006, 0), (-0.006, 0), (0, 0.006), (0, -0.006)):
            p = inv @ Vector((x + ox, y + oy, 0))
            t += low.at(p.x, p.y)[1]
        return 0.0006 + t / 5 * 1.08

    out = [low.made(flat, M0), top.made(over, M1)]
    for o in out:
        o.data.materials.clear()
        o.data.materials.append(lea)
        m = o.modifiers.new("thick", "SOLIDIFY")
        m.thickness, m.offset = 0.0011, 1
        w = o.modifiers.new("ease", "SMOOTH")
        w.factor, w.iterations = 0.4, 2
    return out


def plate():
    """A pewter plate, scratched all over by knives, with what is left of bread and cheese, and the knife."""
    n = N("pewter")
    c = n.coords()
    a, b = n.noise(c, 22.0, 6, 0.66), n.noise(c, 5.0, 4, 0.6)
    s = None
    for k, ang in enumerate((0.3, 1.1, 1.9, 2.6)):
        q = n.rng(n.noise(n.map(c, (5, 240, 5), (k * 3.1, k * 1.7, 0), (0, 0, ang)), 1.0, 2, 0.5), 0.665, 0.70)
        s = q if s is None else n.math("MAXIMUM", s, q)
    col = n.mix(n.rng(a, 0.38, 0.70), (0.40, 0.39, 0.365), (0.20, 0.19, 0.17))
    col = n.mix(n.math("MULTIPLY", s, 0.5), col, (0.58, 0.57, 0.54))
    col = n.mix(n.rng(_grime(n, 0.012, 6), 0.35, 0.9, 0, 0.7), col, (0.05, 0.043, 0.035))
    pw = n.done(n.bsdf(col, n.math("ADD", n.rng(b, 0.3, 0.7, 0.26, 0.42), n.math("MULTIPLY", s, 0.10)), 0.95, normal=n.bump(n.math("SUBTRACT", n.math("MULTIPLY", a, 0.4), s), 0.22, 0.0005)))
    out = [lathe("plate", [(0.0, 0.0030), (0.070, 0.0030), (0.0800, 0.0042), (0.0870, 0.0085), (0.0900, 0.0120), (0.0930, 0.0132), (0.1140, 0.0160), (0.1165, 0.0176), (0.1185, 0.0174), (0.1190, 0.0160), (0.1180, 0.0146), (0.0940, 0.0114), (0.0900, 0.0086), (0.0830, 0.0022), (0.0780, 0.0), (0.0, 0.0)], mat=pw, seg=128, wobble=0.0016)]
    cr = N("crumb")
    k = cr.coords()
    q = cr.noise(k, 160.0, 5, 0.7)
    bread = cr.done(cr.bsdf(cr.mix(cr.rng(q, 0.3, 0.7), (0.46, 0.31, 0.155), (0.62, 0.48, 0.29)), 0.95, normal=cr.bump(q, 0.6, 0.0007)))
    ct = N("crust")
    k = ct.coords()
    q = ct.noise(k, 60.0, 6, 0.7)
    crust = ct.done(ct.bsdf(ct.mix(ct.rng(q, 0.3, 0.7), (0.115, 0.048, 0.017), (0.31, 0.165, 0.065)), 0.75, normal=ct.bump(q, 0.6, 0.0014)))

    def lump(r, at, mat, seed, flat=0.75, grit=0.35):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=4 if r > 0.006 else 2, radius=r)
        for v in bm.verts:
            p = v.co.normalized()
            v.co *= 1 + grit * mnoise.noise(p * 1.9 + Vector((seed, 0, 0))) + grit * 0.5 * mnoise.noise(p * 6 + Vector((0, seed, 0)))
            v.co.z *= flat
        me = bpy.data.meshes.new("crumb")
        bm.to_mesh(me)
        bm.free()
        me.materials.append(mat)
        o = link(bpy.data.objects.new("crumb", me))
        o.location = (at[0], at[1], at[2] + r * flat * 0.82)
        return shade(o)

    # The heel of a loaf, torn: crust over the back and top of it, the crumb toward us.
    hm = N("heel")
    k = hm.coords()
    q, big = hm.noise(k, 170.0, 5, 0.72), hm.noise(k, 45.0, 6, 0.68)
    x, y, z = hm.sep(k)
    on = hm.math("ADD", hm.math("ADD", y, hm.math("MULTIPLY", z, 0.45)), hm.math("MULTIPLY", hm.math("SUBTRACT", big, 0.5), 0.016))
    on = hm.rng(on, 0.0120, 0.0140)
    inside = hm.mix(hm.rng(q, 0.32, 0.62), (0.36, 0.235, 0.115), (0.60, 0.465, 0.275))
    outside = hm.mix(hm.rng(big, 0.3, 0.7), (0.105, 0.043, 0.015), (0.33, 0.170, 0.062))
    h = hm.math("ADD", hm.math("MULTIPLY", q, hm.rng(on, 0, 1, 1.0, 0.15)), hm.math("MULTIPLY", big, 0.5))
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1.0)
    for v in bm.verts:
        p = v.co.normalized()
        r = 1 + 0.20 * mnoise.noise(p * 1.7 + Vector((4, 0, 0))) + 0.05 * mnoise.noise(p * 7)
        e = Vector((p.x * 0.043 * r, p.y * 0.030 * r, max(-0.10, p.z) * 0.036 * r + 0.0036))
        if e.y < -0.004:
            # The torn side, pulled about.
            e.y = -0.004 + (e.y + 0.004) * 0.35 + 0.0065 * mnoise.noise(Vector((e.x, 0, e.z)) * 95) + 0.0022 * mnoise.noise(Vector((e.x, 1, e.z)) * 420)
        v.co = e
    me = bpy.data.meshes.new("heel")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(hm.done(hm.bsdf(hm.mix(on, inside, outside), hm.rng(on, 0, 1, 0.95, 0.62), normal=hm.bump(h, 0.5, 0.0009))))
    heel = shade(link(bpy.data.objects.new("heel", me)))
    out.append(group([heel], (0.026, 0.034, 0.0030), (0, 0, 0.25), "heels"))
    ch = N("cheese")
    k = ch.coords()
    q = ch.noise(k, 30.0, 5, 0.6)
    cheese = ch.done(ch.bsdf(ch.mix(ch.rng(q, 0.3, 0.7), (0.55, 0.33, 0.085), (0.66, 0.45, 0.15)), 0.48, normal=ch.bump(q, 0.3, 0.0012), Subsurface_Weight=0.35, Subsurface_Radius=(0.006, 0.003, 0.001), Subsurface_Scale=1.0))
    w = cut_wedge(cheese)
    w.location, w.rotation_euler = (-0.042, 0.010, 0.0034), (0, 0, 0.9)
    out.append(w)
    rr = random.Random(5)
    for i in range(46):
        a, r = rr.uniform(0, 6.283), 0.082 * math.sqrt(rr.random())
        q = rr.uniform(0.0006, 0.0019) if i > 5 else rr.uniform(0.002, 0.0034)
        out.append(lump(q, (r * math.cos(a), r * math.sin(a) - 0.01, 0.0030), bread if rr.random() < 0.7 else crust, i * 1.3, 0.7))
    st = metal((0.46, 0.46, 0.45), 0.24, (0.12, 0.10, 0.08), 0.45, 45.0, 0.12)
    bone = N("bone")
    k = bone.coords()
    q = bone.noise(bone.map(k, (12, 260, 260)), 1.0, 4, 0.6)
    bm_ = bone.done(bone.bsdf(bone.mix(bone.rng(q, 0.35, 0.75), (0.62, 0.53, 0.36), (0.36, 0.26, 0.14)), 0.34, normal=bone.bump(q, 0.15, 0.0004), Subsurface_Weight=0.2, Subsurface_Radius=(0.004, 0.003, 0.002)))
    blade = [(0.0, -0.0060), (0.105, -0.0075), (0.130, -0.0095), (0.142, -0.0040), (0.139, 0.0050), (0.125, 0.0095), (0.10, 0.0085), (0.0, 0.0062)]
    bl = inn.cut_out("blade", [(x, z, 1) if i in (0, 7) else (x, z) for i, (x, z) in enumerate(blade)], 0.0014, st, 3, 0.0004)
    bl.rotation_euler = (math.pi / 2, 0, 0)
    hd = lathe("haft", [(0.0, -0.088), (0.0060, -0.086), (0.0082, -0.078), (0.0078, -0.050), (0.0066, -0.012), (0.0070, -0.004), (0.0060, 0.0), (0.0, 0.0)], rot=(0, math.pi / 2, 0), mat=bm_, seg=32)
    hd.scale = (0.72, 1.0, 1.0)
    out.append(group([bl, hd], (-0.010, -0.052, 0.0195), (0, 0.055, 0.30), "knife"))
    return out


def cut_wedge(mat):
    """The end of a piece of cheese, a wedge with its rind."""
    o = inn.cut_out("cheese", [(0.0, 0.0, 1), (0.050, 0.002, 1), (0.047, 0.021), (0.020, 0.020), (0.001, 0.017, 1)], 0.024, mat, 2, 0.0016)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3)
    for v in bm.verts:
        v.co += Vector((mnoise.noise(v.co * 90), mnoise.noise(v.co * 90 + Vector((3, 0, 0))), 0)) * 0.0012
    bm.to_mesh(o.data)
    bm.free()
    return o


# ---------------------------------------------------------------- about the room


def about(s):
    # The house keeps a glass on the sill, for whoever wants to know a ship.
    group(P.spyglass("houseglass"), (-1.02, WALL - 0.030, 0.8965 + 0.0295), (0, math.pi / 2, 0.045), "telescope")["id"] = "telescope"
    pegs()
    # His greatcoat and his stick go when he does.
    if not s & {"step", "flag", "hurt"}:
        coat()


def pegs():
    """The house's rail of pegs by the window."""
    dark = timber(inn.OAK_D, inn.OAK_L, "X", 60.0, 0.45, wear=0.8)
    y = WALL - 0.012
    box("pegrail", (0.86, 0.022, 0.075), (1.70, y - 0.006, 1.62), mat=dark, bev=0.005, turn=0.004, seg=3)
    for x in (1.36, 1.66, 1.98):
        lathe("peg", [(0.008, 0.0), (0.0072, 0.045), (0.011, 0.052), (0.014, 0.060), (0.011, 0.068), (0.0, 0.070)], at=(x, y - 0.015, 1.615), rot=(math.pi / 2 - 0.22, 0, 0), mat=dark, seg=32)


def coat():
    """Mr Ashby's greatcoat on a peg by the window, brown, its shoulder cape over it, and his stick in the corner."""
    drab = cloth((0.060, 0.036, 0.020), 700.0, 0.95, 0.30, 0.50)
    a = cabin.hung("greatcoat", 1.13, 0.215, 0.040, 2.6, 14.3, drab)
    c = cabin.hung("shoulders", 0.31, 0.225, 0.050, 2.2, 21.7, drab, 0.026, 200, 50)
    col = cabin.hung("collar", 0.105, 0.110, 0.050, 1.6, 5.5, cloth((0.030, 0.018, 0.011), 700.0, 0.95, 0.30, 0.50), 0.044, 120, 24)
    out = [a, c, col]
    for x, sd in ((-0.185, 31.0), (0.190, 44.0)):
        sl = cabin.hung("sleeve", 0.66, 0.066, 0.052, 0.8, sd, drab, 0.030, 90, 70)
        sl.location.x, sl.rotation_euler.y = x, -x * 0.35
        sl.location.z = -0.14
        out.append(sl)
    for o in out:
        o.location.z += 1.60
    y = WALL - 0.012
    e = group(out, (1.66, y, 0.0), (0, 0, 0), "coat")
    e["id"] = "coat"
    mal = wood((0.050, 0.018, 0.007), (0.17, 0.075, 0.028), "Z", 60.0, 0.22, 0.6, 0.3)
    st = [lathe("cane", [(0.0062, 0.0), (0.0068, 0.05), (0.0090, 0.55), (0.0102, 0.86)], mat=mal, seg=32, wobble=0.01),
          lathe("ferrule", [(0.0, 0.0), (0.0066, 0.0005), (0.0074, 0.045), (0.0070, 0.046)], mat=oldbrass(0.5), seg=32),
          lathe("knob", [(0.0108, 0.850), (0.0112, 0.868), (0.0128, 0.880), (0.0165, 0.893), (0.0172, 0.906), (0.0145, 0.919), (0.0080, 0.926), (0.0, 0.928)], mat=metal((0.66, 0.65, 0.62), 0.24, (0.14, 0.12, 0.10), 0.5), seg=48)]
    lean = math.atan2(0.155, 0.90)
    group(st, (RIGHT - 0.20, WALL - 0.21, 0.001), (-lean, lean * 0.62, 0), "stick")
