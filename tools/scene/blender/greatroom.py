"""
The great cabin of the flagship, a 74 of the 1780s, in Cawsand Bay on a November afternoon (docs/design/the-admirals-cabin.md). X is to the captain's
right as he faces aft, Y is aft, Z up from the deck, in metres. He sits with his eyes at (0, 0, 1.20); the admiral sits over the table from him with his
back to the stern windows, and is not here: he is a picture of his own, laid over this one by the page. Outside the glass nothing is drawn.
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

import props as P
from innroom import cut_out, run_of
from kit import *  # noqa: F403
from room import framed

STERN, SILL, HEAD = 5.05, 0.80, 1.84          # how far aft the windows are at the sill amidships; the opening's foot and head
RAKE = math.radians(9)                         # the stern leans aft as it goes up
LIGHTS, PITCH, WIDE = 7, 0.80, 0.66            # seven lights; from one to the next; and how wide each is
OVER, DEEP = 2.20, 0.19                        # the under side of the deck overhead, and how deep its beams are
DESK = 0.755
DX0, DX1, DY0, DY1 = -0.98, 0.98, 0.80, 1.80
HIM = (0.06, 2.03)                             # where he sits
BEAMS = [-0.55, 0.62, 1.78, 2.94, 4.10]
PORT = 3.45                                    # how far aft the gun ports are

STONE = (0.545, 0.530, 0.440)                  # a pale stone colour, and white over it
WHITE = (0.660, 0.640, 0.560)
UNDER = (0.20, 0.13, 0.07)
MAHOG_D, MAHOG_L = (0.050, 0.0125, 0.0060), (0.200, 0.066, 0.028)


def bow(x):
    """How much further aft the stern is amidships than at the quarters."""
    return -0.034 * x * x


def side(y, z):
    """Half the breadth between her sides."""
    return 3.16 - 0.055 * max(0, y) - 0.085 * z


def camber(x):
    return 0.055 * (1 - (x / 3.2) ** 2)


def stone(axis="Z", flake=0.10):
    return oldpaint(STONE, UNDER, axis, 0.46, 0.45, 0.60, flake=flake)


def white(axis="Z", flake=0.10):
    return oldpaint(WHITE, UNDER, axis, 0.46, 0.45, 0.60, flake=flake)


def gilt():
    return metal((0.78, 0.53, 0.20), 0.34, (0.20, 0.11, 0.03), 0.35, 40.0, 0.10)


# ---------------------------------------------------------------- the stern


def light_at(x):
    """One of the stern lights stands in its own frame of reference: along the stern, out of it, and up it."""
    a = math.atan(-2 * 0.034 * x)
    return Matrix.Translation((x, STERN + bow(x), SILL)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(-RAKE, 4, "X")


def stern():
    pz, px, g = white("Z"), white("X"), gilt()
    H = (HEAD - SILL) / math.cos(RAKE)
    for k in range(LIGHTS):
        x = (k - (LIGHTS - 1) / 2) * PITCH
        fr, w = [], WIDE
        for s in (-1, 1):
            fr.append(box("case", (0.030, 0.110, H), (s * (w / 2 + 0.013), 0, H / 2), mat=pz, bev=0.004))
        fr.append(box("case", (w + 0.056, 0.110, 0.034), (0, 0, H - 0.017), mat=px, bev=0.004))
        fr.append(box("case", (w + 0.056, 0.130, 0.030), (0, -0.008, 0.015), mat=px, bev=0.006, seg=3))
        # Two sashes, three panes across and two up in each; the upper stands outside the lower.
        mid = H * 0.5
        for low in (True, False):
            y = -0.020 if low else 0.018
            z0, z1 = (0.030, mid + 0.014) if low else (mid - 0.014, H - 0.034)
            st, tr, br = 0.034, 0.030, 0.050 if low else 0.030
            sag = jit(0.0012)
            for s in (-1, 1):
                fr.append(box("stile", (st, 0.034, z1 - z0), (s * (w / 2 - st / 2), y, (z0 + z1) / 2 + sag), mat=pz, bev=0.0035, turn=0.0008))
            for zz, h in ((z1 - tr / 2, tr), (z0 + br / 2, br)):
                fr.append(box("rail", (w - 2 * st + 0.001, 0.0335, h), (0, y, zz + sag), mat=px, bev=0.0035, turn=0.0006))
            gx, g0, g1 = w / 2 - st, z0 + br, z1 - tr
            for i in (1, 2):
                fr.append(box("bar", (0.0165, 0.032, g1 - g0 + 0.002), (-gx + 2 * gx * i / 3 + jit(0.0005), y, (g0 + g1) / 2 + sag), mat=pz, bev=0.0062, turn=0.0007, seg=3))
            for i in range(3):
                fr.append(box("bar", (2 * gx / 3 + 0.003, 0.0315, 0.0165), (-gx + 2 * gx * (i + 0.5) / 3, y, (g0 + g1) / 2 + sag + jit(0.0005)), mat=px, bev=0.0062, turn=0.0007, seg=3))
        join(fr, "stern light").matrix_world = light_at(x)
    # Between the lights a flat pilaster with a sunk face and a thread of gold; and one half as wide again at each quarter.
    for k in range(LIGHTS + 1):
        x = (k - LIGHTS / 2) * PITCH
        w = PITCH - WIDE - 0.050
        ends = k in (0, LIGHTS)
        x += (0.035 if k == LIGHTS else -0.035) if ends else 0
        out = [box("pilaster", (w + (0.09 if ends else 0), 0.150, H + 0.05), (0, 0, H / 2), mat=pz, bev=0.005, seg=3)]
        for s in (-1, 1):
            out.append(box("reed", (0.010, 0.012, H - 0.12), (s * (w / 2 - 0.012), -0.079, H / 2), mat=pz, bev=0.0045, seg=4))
        out.append(box("cap", (w + 0.030, 0.185, 0.040), (0, 0, H - 0.030), mat=px, bev=0.010, seg=4))
        out.append(box("foot", (w + 0.024, 0.180, 0.050), (0, 0, 0.026), mat=px, bev=0.008, seg=3))
        out.append(box("gold", (w - 0.045, 0.004, H - 0.20), (0, -0.0765, H / 2), mat=g, bev=0.001))
        out.append(box("sunk", (w - 0.053, 0.006, H - 0.208), (0, -0.0775, H / 2), mat=pz, bev=0.001))
        join(out, "pilaster").matrix_world = light_at(x)
    # Over them a frieze and a cornice, following the stern round; under them a sill.
    n = 24
    xs = [-3.05 + 6.10 * i / n for i in range(n + 1)]
    up = STERN + math.tan(RAKE) * (HEAD - SILL)
    for i in range(n):
        a, b = xs[i], xs[i + 1]
        ya, yb = bow(a), bow(b)
        run_of("frieze", [(-0.02, 0), (0.060, 0), (0.060, 0.022), (0.046, 0.030), (0.046, 0.150), (0.062, 0.160), (0.075, 0.180), (0.110, 0.205), (0.118, 0.225), (0.118, 0.42), (-0.02, 0.42)], (a, up + ya, HEAD - 0.004), (b, up + yb, HEAD - 0.004), (0, -1, 0), px)
        run_of("thread", [(0.044, 0.040), (0.0495, 0.040), (0.0495, 0.046), (0.044, 0.046)], (a, up + ya, HEAD), (b, up + yb, HEAD), (0, -1, 0), g)
        run_of("sill", [(-0.05, -0.040), (0.115, -0.040), (0.128, -0.028), (0.128, -0.008), (0.118, 0.0), (-0.05, 0.0)], (a, STERN + ya, SILL), (b, STERN + yb, SILL), (0, -1, 0), px)


def locker():
    """The long seat under the windows, from quarter to quarter: a locker with a panelled front, and squabs of old red morocco on it."""
    pz, px = stone("Z"), white("X")
    L, top, front = 5.55, 0.43, STERN - 0.66
    st, pn = framed("front", 0.0, L, 0.0, top - 0.02, [L * i / 7 for i in range(1, 7)], [], pz, stile=0.075, thick=0.030)
    g = group([join(st + pn, "locker front")], name="locker")
    g.location = (-L / 2, front, 0.0)
    box("locker top", (L + 0.03, 0.70, 0.026), (0, front + 0.335, top - 0.012), mat=px, bev=0.008, seg=3)
    box("skirting", (L, 0.020, 0.070), (0, front - 0.022, 0.035), mat=px, bev=0.005)
    st, pn = framed("back", 0.0, L, 0.0, SILL - top - 0.02, [L * i / 7 for i in range(1, 7)], [], pz, stile=0.055, thick=0.024)
    for i, o in enumerate([join(st + pn, "locker back")]):
        o.location = (-L / 2, STERN - 0.26, top)
    box("shelf", (L, 0.30, 0.020), (0, STERN - 0.13, SILL - 0.030), mat=px, bev=0.004)
    red = leather((0.115, 0.018, 0.012), 0.42, 0.75)
    pip = leather((0.070, 0.012, 0.009), 0.45, 0.6)
    w = L / 4
    for k in range(4):
        x = -L / 2 + w * (k + 0.5)
        v, f, nx, ny = [], [], 48, 24
        for lo in (0, 1):
            for j in range(ny + 1):
                for i in range(nx + 1):
                    a, b = i / nx * 2 - 1, j / ny * 2 - 1
                    e = (1 - abs(a) ** 7) * (1 - abs(b) ** 5)
                    h = 0.030 + 0.040 * max(0, e) ** 0.35
                    if not lo:      # buttoned down in two rows, and sat on
                        for bx in (-0.62, 0.0, 0.62):
                            for by in (-0.35, 0.35):
                                h -= 0.020 * math.exp(-(((a - bx) * w / 2) ** 2 + ((b - by) * 0.23) ** 2) / 0.0014)
                        h -= 0.008 * math.exp(-((a - 0.2 * math.sin(k * 2.2)) ** 2 + (b + 0.3) ** 2) / 0.12) + 0.0025 * mn(a * 5 + k * 9, b * 5, 2.0)
                    v.append((a * (w / 2 - 0.006), b * 0.235, h if not lo else 0.002 + (0.028 - 0.026 * max(0, e) ** 0.35)))
        N1 = (nx + 1) * (ny + 1)
        for lo in (0, 1):
            for j in range(ny):
                for i in range(nx):
                    q = lo * N1 + j * (nx + 1) + i
                    f.append((q, q + 1, q + nx + 2, q + nx + 1) if not lo else (q, q + nx + 1, q + nx + 2, q + 1))
        o = mesh("squab", v, f, red, True)
        o.location = (x, front + 0.245, top)
        curve("piping", [(x + math.copysign(min(1, abs(math.cos(t)) ** 0.18), math.cos(t)) * (w / 2 - 0.008), front + 0.245 + math.copysign(min(1, abs(math.sin(t)) ** 0.18), math.sin(t)) * 0.233, top + 0.030) for t in [2 * math.pi * i / 120 for i in range(120)]], 0.0042, pip, cyclic=True)
    return g


def mn(x, y, z):
    from mathutils import noise
    return noise.noise((x, y, z))


# ---------------------------------------------------------------- her sides, the deck and what is overhead


def sides():
    """Wainscot to the deck overhead, a port on either side with its gun, and a door in the after corner to the quarter gallery."""
    pz, px, g = stone("Z"), white("Y"), gilt()
    dark = plain((0.02, 0.02, 0.022), 0.8)
    for s in (-1, 1):
        # Panels in three runs: before the port, abaft it, and over it, each leaning in with her side.
        lean = math.atan(0.085)
        def run(y0, y1, z0, z1, cols, rows):
            st, pn = framed("wainscot", 0.0, y1 - y0, 0.0, z1 - z0, cols, rows, pz, stile=0.080, thick=0.030)
            o = join(st + pn, "wainscot")
            # Its face looks inboard: its own X runs aft (or forward), and it leans.
            m = Matrix.Translation((s * side(y1 if s > 0 else y0, z0), y1 if s > 0 else y0, z0)) @ Matrix.Rotation(math.radians(-90 if s > 0 else 90) + s * 0.055, 4, "Z") @ Matrix.Rotation(lean, 4, "X")
            o.matrix_world = m
        P0, P1 = PORT - 0.46, PORT + 0.46
        n = 4
        run(-1.75, P0, 0.0, 0.78, [(P0 + 1.75) * i / n for i in range(1, n)], [])
        run(-1.75, P0, 0.80, OVER, [(P0 + 1.75) * i / n for i in range(1, n)], [])
        run(P1, STERN + 0.10, 0.0, OVER, [0.68], [1.02])
        run(P0, P1, 1.42, OVER, [], [])
        run(P0, P1, 0.0, 0.50, [], [])
        run_of("dado rail", [(0, 0), (0.030, 0), (0.040, 0.012), (0.040, 0.026), (0.026, 0.040), (0, 0.044)], (s * side(-1.75, 0.78), -1.75, 0.775), (s * side(P0, 0.78), P0, 0.775), (-s, 0, 0), px)
        x = s * side(PORT, 0.95)
        for yy in (P0, P1):
            box("port side", (0.30, 0.055, 0.94), (x + s * 0.10, yy, 0.96), rot=(0, -s * lean, 0), mat=px, bev=0.006)
        for zz in (0.50, 1.42):
            box("port sill", (0.30, 0.95, 0.055), (x + s * 0.10, PORT, zz), mat=px, bev=0.006)
        for yy, w in ((P0 - 0.03, 0.06), (P1 + 0.03, 0.06)):
            box("port post", (0.05, w, OVER), (s * (side(PORT, 1.1) + 0.02), yy, OVER / 2), rot=(0, -s * lean, 0), mat=pz, bev=0.005)
        # The port is shut against November, a line of grey round its lid.
        box("lid", (0.05, 0.855, 0.855), (x + s * 0.20, PORT, 0.96), mat=oldpaint((0.10, 0.012, 0.010), UNDER, "Y", 0.5, 0.6, 0.6), bev=0.006)
        gun(s)
    for y in (-1.75,):
        st, pn = framed("bulkhead", 0.0, 6.4, 0.0, OVER, [6.4 * i / 8 for i in range(1, 8)], [0.80], pz, stile=0.085, thick=0.034)
        o = join(st + pn, "bulkhead")
        o.matrix_world = Matrix.Translation((3.2, y, 0)) @ Matrix.Rotation(math.pi, 4, "Z")
    # Nothing comes in but by the windows.
    for at, size in (((3.60, 1.7, 1.1), (0.4, 7.2, 3.0)), ((-3.60, 1.7, 1.1), (0.4, 7.2, 3.0)), ((0, -2.05, 1.1), (7.4, 0.4, 3.0)), ((0, 1.7, 2.42), (7.4, 7.6, 0.18)), ((3.28, 1.7, 2.10), (0.50, 7.2, 0.50)), ((-3.28, 1.7, 2.10), (0.50, 7.2, 0.50)), ((0, STERN + 0.30, 0.34), (7.4, 0.5, 0.80)), ((0, STERN + 0.60, 2.28), (7.4, 0.7, 0.72)),
                     ((3.32, STERN + 0.06, 1.2), (0.86, 0.30, 2.6)), ((-3.32, STERN + 0.06, 1.2), (0.86, 0.30, 2.6))):
        box("hull", size, at, mat=dark, bev=0)


def gun(s):
    """An eighteen-pounder run in and secured for harbour: black, polished by the after-guard, its breeching seized and its tackles made up."""
    bl = metal((0.030, 0.030, 0.033), 0.36, (0.06, 0.045, 0.035), 0.35, 26.0, 0.10)
    ye = oldpaint((0.145, 0.016, 0.012), UNDER, "X", 0.46, 0.7, 0.8, flake=0.2)
    hemp = plain((0.24, 0.175, 0.095), 0.9)
    tar = plain((0.018, 0.014, 0.011), 0.6)
    out = []
    # The barrel along its own Z, breech at nought: radii in metres for a gun of nine feet.
    prof = [(0.0, -0.165), (0.030, -0.163), (0.058, -0.145), (0.066, -0.115), (0.058, -0.088), (0.040, -0.070), (0.050, -0.055), (0.150, -0.038), (0.212, -0.012), (0.232, 0.0), (0.236, 0.022), (0.226, 0.040), (0.218, 0.052), (0.212, 0.30), (0.222, 0.308), (0.222, 0.330), (0.208, 0.338),
            (0.196, 0.80), (0.204, 0.808), (0.204, 0.828), (0.188, 0.836), (0.170, 1.45), (0.178, 1.458), (0.178, 1.478), (0.164, 1.486), (0.136, 2.42), (0.150, 2.46), (0.178, 2.60), (0.182, 2.66), (0.160, 2.70), (0.075, 2.705), (0.070, 2.60), (0.0, 2.55)]
    z = 0.93
    out.append(lathe("barrel", prof, mat=bl, seg=72))
    out.append(lathe("trunnion", [(0.0, -0.36), (0.066, -0.36), (0.070, -0.352), (0.070, 0.352), (0.066, 0.36), (0.0, 0.36)], at=(0, 0, 1.16), rot=(math.pi / 2, 0, 0), mat=bl, seg=32))
    out.append(box("vent", (0.018, 0.05, 0.09), (0.226, 0, 0.18), mat=bl, bev=0.006))
    b = join(out, "barrel")
    b.matrix_world = Matrix.Translation((s * 1.52, PORT, z)) @ Matrix.Rotation(s * math.radians(90 - 1.5), 4, "Y")
    c = []
    for q in (-1, 1):
        o = cut_out("cheek", [(0.0, 0.16), (0.0, 0.30), (0.20, 0.30, 1), (0.20, 0.43, 1), (0.42, 0.43, 1), (0.42, 0.56, 1), (0.64, 0.56, 1), (0.64, 0.69, 1), (1.36, 0.69), (1.42, 0.62), (1.42, 0.16), (1.02, 0.16), (0.90, 0.25), (0.52, 0.25), (0.40, 0.16)], 0.115, ye, 2, 0.007)
        o.location = (0, q * 0.27, 0)
        c.append(o)
        for xx, r in ((0.20, 0.155), (1.18, 0.185)):
            c.append(lathe("truck", [(0.0, -0.055), (r - 0.012, -0.055), (r, -0.042), (r, 0.042), (r - 0.012, 0.055), (0.0, 0.055)], at=(xx, q * 0.42, r), rot=(math.pi / 2, 0, 0), mat=ye, seg=40))
    for xx, r in ((0.20, 0.155), (1.18, 0.185)):
        c.append(box("axle", (0.14, 0.95, 0.13), (xx, 0, r), mat=ye, bev=0.012))
    c.append(box("bed", (0.80, 0.24, 0.09), (0.44, 0, 0.45), mat=ye, bev=0.010))
    c.append(box("quoin", (0.42, 0.17, 0.13), (0.22, 0, 0.555), rot=(0, 0.13, 0), mat=ye, bev=0.010))
    o = join(c, "carriage")
    o.matrix_world = Matrix.Translation((s * 1.62, PORT, 0)) @ (Matrix.Identity(4) if s > 0 else Matrix.Rotation(math.pi, 4, "Z"))
    # The breeching: from the ship's side round the button and back; and a tackle each side, its fall in a flat coil.
    side_x = s * (side(PORT, 0.8) - 0.03)
    for q in (-1, 1):
        a, bb = Vector((side_x, PORT + q * 0.56, 0.72)), Vector((s * 1.46, PORT + q * 0.055, 0.925))
        pts = [a.lerp(bb, t) + Vector((0, q * 0.10 * math.sin(math.pi * t), -0.20 * math.sin(math.pi * t))) for t in [i / 30 for i in range(31)]]
        curve("breeching", pts, 0.030, hemp, res=5)
        a, bb = Vector((side_x, PORT + q * 0.60, 0.56)), Vector((s * 1.95, PORT + q * 0.36, 0.48))
        for k in (-0.018, 0.0, 0.018):
            curve("tackle", [a + Vector((0, k, k * 0.5)), bb + Vector((0, k, -k * 0.5))], 0.0085, hemp, res=3)
        for p, t in ((a, 0.10), (bb, -0.10)):
            box("block", (0.15, 0.055, 0.10), p + (bb - a).normalized() * t, rot=(0, 0, math.atan2(bb.y - a.y, bb.x - a.x)), mat=tar, bev=0.020, seg=4)


def deck():
    """Sailcloth painted in black and white squares over the planks, as a flagship's cabin had it."""
    box("floorcloth", (6.8, 7.4, 0.006), (0, 1.75, -0.003), mat=floorcloth((0.330, 0.310, 0.245), (0.030, 0.027, 0.024), 0.42), bev=0)


def overhead():
    px, py = white("X", 0.05), white("Y", 0.05)
    xs = [-3.2 + 6.4 * i / 32 for i in range(33)]
    # The planks of the deck above, fore and aft.
    x = -3.2
    while x < 3.2:
        w = 0.215
        box("plank", (w - 0.004, 7.6, 0.03), (x + w / 2, 1.75, OVER + camber(x + w / 2) + 0.015 + jit(0.0012)), mat=py, bev=0.004)
        x += w
    # The beams, each rounded up to the middle; a bead run along its lower edges; and carlings between.
    for y in BEAMS:
        v, f = [], []
        sec = [(-0.130, 0.0), (-0.130, -DEEP + 0.026), (-0.121, -DEEP + 0.022), (-0.121, -DEEP + 0.012), (-0.108, -DEEP), (0.108, -DEEP), (0.121, -DEEP + 0.012), (0.121, -DEEP + 0.022), (0.130, -DEEP + 0.026), (0.130, 0.0)]
        for xx in xs:
            v += [(xx, y + a, OVER + camber(xx) + b) for a, b in sec]
        n = len(sec)
        for i in range(len(xs) - 1):
            f += [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for j in range(n - 1)]
        o = mesh("beam", v, f, px)
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        bevel(o, 0.003, 2, 0.5)
    for a, b in zip(BEAMS, BEAMS[1:]):
        for xx in (-1.55, 1.55):
            box("carling", (0.145, b - a - 0.26, 0.115), (xx, (a + b) / 2, OVER + camber(xx) - 0.055), mat=py, bev=0.008, seg=3)
    ir = metal((0.70, 0.46, 0.18), 0.28, (0.12, 0.07, 0.03), 0.45, 30.0, 0.1)
    lathe("hook", [(0, 0), (0.022, 0), (0.024, 0.004), (0.010, 0.012), (0.0, 0.014)], at=(0.0, BEAMS[2], OVER + camber(0) - DEEP - 0.012), mat=ir, seg=24)


# ---------------------------------------------------------------- the furniture


def desk():
    """A mahogany writing table with a pedestal of drawers at either hand, panelled on the side a visitor sees, its top let in with green leather gone brown."""
    mx, mz = (timber(MAHOG_D, MAHOG_L, a, 34.0, 0.26, wax=0.45, wear=0.6, dirt=0.6, var=0.12, pore=0.5) for a in "XZ")
    my = timber(MAHOG_D, MAHOG_L, "Y", 34.0, 0.26, wax=0.45, wear=0.6, dirt=0.6, var=0.12, pore=0.5)
    br = oldbrass(0.75)
    W, D, cx, cy = DX1 - DX0, DY1 - DY0, (DX0 + DX1) / 2, (DY0 + DY1) / 2
    e = 0.095
    out = []
    for q, o in ((-1, "front"), (1, "back")):
        out.append(box("top " + o, (W - 2 * e + 0.001, e, 0.034), (cx, cy + q * (D - e) / 2, DESK - 0.017), mat=mx, bev=0.006, seg=4))
    for q in (-1, 1):
        out.append(box("top end", (e, D, 0.034), (cx + q * (W - e) / 2, cy, DESK - 0.017), mat=my, bev=0.006, seg=4))
    join(out, "desk top")
    box("desk leather", (W - 2 * e + 0.002, D - 2 * e + 0.002, 0.030), (cx, cy, DESK - 0.0162), mat=leather((0.020, 0.034, 0.018), 0.50, 0.8), bev=0.001)
    g = gilt()
    for k, d in enumerate((0.012, 0.022)):
        a, b = W / 2 - e - d, D / 2 - e - d
        curve("tooling", [(cx - a, cy - b, DESK - 0.0011), (cx + a, cy - b, DESK - 0.0011), (cx + a, cy + b, DESK - 0.0011), (cx - a, cy + b, DESK - 0.0011)], 0.0011 if k == 0 else 0.0006, g, cyclic=True, res=2)
    # The mould under the top, the frieze, the two pedestals.
    run = [(0, 0), (0.012, 0.002), (0.020, 0.012), (0.024, 0.020), (0, 0.020)]
    for a, b, o in (((DX0 + 0.03, DY0 + 0.03), (DX1 - 0.03, DY0 + 0.03), (0, -1, 0)), ((DX0 + 0.03, DY1 - 0.03), (DX0 + 0.03, DY0 + 0.03), (-1, 0, 0)), ((DX1 - 0.03, DY0 + 0.03), (DX1 - 0.03, DY1 - 0.03), (1, 0, 0))):
        run_of("mould", run, (*a, DESK - 0.054), (*b, DESK - 0.054), o, mx if o[0] == 0 else my)
    box("frieze", (W - 0.08, 0.022, 0.115), (cx, DY0 + 0.042, DESK - 0.092), mat=mx, bev=0.002)
    for q in (-1, 1):
        box("frieze", (0.022, D - 0.08, 0.115), (cx + q * (W / 2 - 0.042), cy, DESK - 0.092), mat=my, bev=0.002)
        x0 = DX0 + 0.045 if q < 0 else DX1 - 0.045 - 0.46
        st, pn = framed("pedestal", 0.0, 0.46, 0.0, 0.555, [], [], mz, stile=0.060, thick=0.024)
        o = join(st + pn, "pedestal front"); o.location = (x0, DY0 + 0.055, 0.050)
        st, pn = framed("pedestal", 0.0, D - 0.11, 0.0, 0.555, [(D - 0.11) / 2], [], mz, stile=0.060, thick=0.024)
        o = join(st + pn, "pedestal side")
        o.matrix_world = Matrix.Translation((x0 + (0 if q < 0 else 0.46), DY1 - 0.055 if q < 0 else DY0 + 0.055, 0.050)) @ Matrix.Rotation(-math.pi / 2 if q < 0 else math.pi / 2, 4, "Z")
        inn = x0 + 0.46 if q < 0 else x0
        box("pedestal in", (0.020, D - 0.11, 0.56), (inn, cy, 0.33), mat=mz, bev=0.002)
        box("plinth", (0.485, D - 0.085, 0.056), (x0 + 0.23, cy, 0.028), mat=mx, bev=0.006, seg=3)
    box("modesty", (0.92, 0.018, 0.50), (cx, DY1 - 0.33, 0.40), mat=mx, bev=0.002)
    for q in (-1, 1):       # a brass drop handle at either end of the frieze: false drawers on this side
        lathe("rose", [(0, 0), (0.019, 0), (0.020, 0.003), (0.010, 0.006), (0.006, 0.016), (0, 0.017)], at=(cx + q * 0.62, DY0 + 0.031, DESK - 0.092), rot=(math.pi / 2, 0, 0), mat=br, seg=28)


def hisseat():
    """The top of his chair, seen past him: an arm-chair of the last reign, its back stuffed and covered in dark green, close-nailed."""
    m = timber(MAHOG_D, MAHOG_L, "Z", 34.0, 0.28, wax=0.4, wear=0.8, dirt=0.6, var=0.1, pore=0.5)
    x, y = HIM[0], HIM[1] + 0.27
    br = oldbrass(0.8)
    o = cut_out("chair back", [(-0.30, 0.46, 1), (-0.325, 1.02), (-0.30, 1.10), (-0.17, 1.135), (0.0, 1.150), (0.17, 1.135), (0.30, 1.10), (0.325, 1.02), (0.30, 0.46, 1)], 0.040, m, 3, 0.008)
    o.location, o.rotation_euler.x = (x, y - 0.03, 0), -0.10
    p = cut_out("chair stuffing", [(-0.255, 0.50, 1), (-0.278, 1.00), (-0.255, 1.055), (-0.15, 1.085), (0.0, 1.098), (0.15, 1.085), (0.255, 1.055), (0.278, 1.00), (0.255, 0.50, 1)], 0.085, leather((0.016, 0.030, 0.018), 0.5, 0.7), 3, 0.024)
    p.location, p.rotation_euler.x = (x, y - 0.035, 0), -0.10
    for q in (-1, 1):
        c = box("arm", (0.050, 0.46, 0.034), (x + q * 0.315, y - 0.25, 0.70), mat=m, bev=0.014, seg=4)
        box("arm post", (0.036, 0.036, 0.26), (x + q * 0.312, y - 0.45, 0.56), mat=m, bev=0.010, seg=3)


def sideboard():
    """Against her side on the captain's right, forward of the gun: a chest of drawers with a railed top; a case of bottles, a hat, and rolled charts."""
    m, mx = timber(MAHOG_D, MAHOG_L, "Z", 34.0, 0.27, wax=0.4, wear=0.6, dirt=0.6, var=0.1, pore=0.5), timber(MAHOG_D, MAHOG_L, "Y", 34.0, 0.27, wax=0.4, wear=0.6, dirt=0.6, var=0.1, pore=0.5)
    br = oldbrass(0.8)
    X, y0, y1, H, D = side(1.7, 0.4) - 0.03, 1.10, 2.30, 0.92, 0.50
    box("chest", (D - 0.02, y1 - y0 - 0.03, H - 0.10), (X - D / 2, (y0 + y1) / 2, H / 2 + 0.02), mat=m, bev=0.004)
    box("chest top", (D + 0.03, y1 - y0 + 0.02, 0.028), (X - D / 2 - 0.01, (y0 + y1) / 2, H - 0.014), mat=mx, bev=0.008, seg=4)
    z = 0.09
    for h in (0.245, 0.215, 0.185, 0.150):
        for a, b in (((y0, y1),) if h > 0.16 else ((y0, (y0 + y1) / 2), ((y0 + y1) / 2, y1))):
            box("drawer", (0.022, b - a - 0.055, h - 0.014), (X - D + 0.004, (a + b) / 2, z + h / 2), mat=mx, bev=0.0035, seg=3)
            for q in (-0.30, 0.30) if b - a > 0.8 else (0,):
                yy = (a + b) / 2 + q
                curve("bail", [(X - D - 0.012 - 0.012 * math.sin(math.pi * t), yy - 0.042 + 0.084 * t, z + h / 2 + 0.010 - 0.030 * math.sin(math.pi * t)) for t in [i / 14 for i in range(15)]], 0.0030, br, res=4)
                box("plate", (0.003, 0.100, 0.034), (X - D - 0.0075, yy, z + h / 2 + 0.010), mat=br, bev=0.001)
        z += h
    for k, yy in enumerate((1.28, 1.42)):
        P_ = P.wineglass(f"side{k}", 0.02)
        bpy.data.objects.remove(P_.pop())
        group(P_, (X - 0.22 - 0.07 * k, yy, H), name="glass")
    group(decanter(), (X - 0.24, 1.60, H), (0, 0, 0.5), "decanter")["id"] = "decanter"
    for k, (yy, l, r) in enumerate(((2.02, 0.62, 0.026), (2.09, 0.55, 0.021), (2.155, 0.66, 0.030))):
        o = P.roll(l, r, f"roll{k}")
        group(o if isinstance(o, list) else [o], (X - 0.27, yy, H + 0.001), (0, 0, 0.05 * (k - 1)), "roll")


def decanter(fill=0.62):
    """A ship's decanter, broad at the foot so that she may roll."""
    gl = glass((0.95, 0.98, 0.95), 0.015)
    wine = glass((0.38, 0.018, 0.012), 0.01)
    out = [(0.0, 0.0), (0.100, 0.0), (0.108, 0.006), (0.105, 0.020), (0.078, 0.060), (0.050, 0.105), (0.030, 0.145), (0.0195, 0.175), (0.0185, 0.205), (0.027, 0.222), (0.030, 0.226), (0.0295, 0.229)]
    ins = [(0.0155, 0.224), (0.0130, 0.205), (0.0140, 0.176), (0.0245, 0.146), (0.0445, 0.104), (0.0725, 0.058), (0.0985, 0.020), (0.099, 0.012), (0.0, 0.010)]
    a = lathe("decanter", out + ins, mat=gl, seg=80)
    top = 0.010 + 0.10 * fill
    liq = [(0.0, 0.0101), (0.0986, 0.0121), (0.0981, 0.020)] + [(r, z) for r, z in reversed(ins[1:6]) if z < top] + [(0.0445 + (0.0725 - 0.0445) * max(0, (0.104 - top) / 0.046), top), (0.0, top)]
    b = lathe("wine", liq, mat=wine, seg=80)
    c = lathe("stopper", [(0.0, 0.205), (0.0118, 0.205), (0.0138, 0.226), (0.010, 0.232), (0.024, 0.246), (0.027, 0.262), (0.018, 0.280), (0.0, 0.284)], mat=gl, seg=48)
    for i in range(3):
        a2 = lathe("ring", [(0.0215 + 0.0045 * math.cos(t), 0.158 + 0.013 * i + 0.0045 * math.sin(t)) for t in [2 * math.pi * k / 12 for k in range(13)]], mat=gl, seg=64)
        a = join([a, a2], "decanter")
    return [a, b, c]


def lamp():
    """An Argand lamp for the table: a brass urn of oil, a burner with its glass, a green silk shade put aside."""
    br = oldbrass(0.85)
    gl = glass((0.97, 0.985, 0.96), 0.01)
    out = [lathe("lamp", [(0, 0), (0.068, 0), (0.070, 0.006), (0.062, 0.014), (0.030, 0.026), (0.014, 0.045), (0.0105, 0.075), (0.017, 0.092), (0.011, 0.104), (0.0098, 0.20), (0.020, 0.212), (0.042, 0.225), (0.050, 0.245), (0.050, 0.278), (0.040, 0.296), (0.018, 0.306), (0.0145, 0.315), (0.0165, 0.350), (0.0225, 0.356), (0.0225, 0.366), (0.012, 0.366), (0.0110, 0.352), (0.0, 0.352)], mat=br, seg=64),
           lathe("gallery", [(0.0225, 0.352), (0.029, 0.352), (0.030, 0.364), (0.0285, 0.366), (0.0275, 0.356), (0.0225, 0.356)], mat=br, seg=48),
           lathe("chimney", [(0.0270, 0.360), (0.0275, 0.395), (0.0205, 0.418), (0.0185, 0.440), (0.0180, 0.560), (0.0170, 0.560), (0.0175, 0.440), (0.0195, 0.417), (0.0263, 0.394), (0.0258, 0.360)], mat=pane((0.97, 0.985, 0.95), 0.05), seg=64)]
    return out, 0.392
