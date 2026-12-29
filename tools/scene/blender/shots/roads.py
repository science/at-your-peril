"""
Gorey roads from Captain d'Auvergne's window (castle.py), forty-five metres below: the Pelican at anchor among two hoys, a lugger and a fishing boat, noon in late November, a pale
wind over the water. The same measure as the castle's room, so that its cameras are this one's too; ../../unreal/still.py lays it in where the window is.
"""
import innroom  # noqa: F401
import deck
from kit import *  # noqa: F403

GROUPS = ["sky", "sun"]
LOW = -45.0
VIEWS = {k: v for k, v in still_views("castle").items() if "probe" not in v}
VIEWS["window"] = {"at": (-0.92, 3.05, 1.52), "look": (-1.12, 5.2, 1.05), "lens": 24, "size": (3840, 2160)}
VIEWS["room"] = {"at": (0.62, -2.30, 1.58), "look": (-0.12, 2.2, 1.20), "lens": 23, "size": (3840, 2160)}
VIEWS["glass"] = {"at": (-1.0, 4.9, 1.5), "look": (-1.12, 9.0, 0.9), "lens": 30, "size": (2560, 1440)}


def moored(name, at, turn):
    """What was made since the last call, put down on the water there."""
    e = link(bpy.data.objects.new(name, None))
    for o in [o for o in bpy.data.objects if o is not e and not o.parent and o.get("was") is None]: o.parent = e; o["was"] = 1
    e["was"] = 1; e.location, e.rotation_euler.z = (*at, LOW), turn


def hull(long, wide, high, paint, sheer=0.10, stern=0.7):
    """A small vessel's hull and deck, her bow to +x."""
    v, f, nx, nz = [], [], 40, 10
    for i in range(nx + 1):
        t = i / nx * 2 - 1; w = (1 - max(0, t) ** 2.6) * (1 - (1 - stern) * max(0, -t) ** 3); top = high * (1 + sheer * 4 * t * t * (1.3 if t > 0 else 0.8))
        for s in (-1, 1):
            for j in range(nz + 1):
                z = j / nz; v.append((t * long / 2 + (0.06 * long * z if t > 0.9 else 0), s * wide / 2 * w * (0.35 + 0.65 * z ** 0.45), -0.5 + z * (top + 0.5)))
    row = 2 * (nz + 1)
    for i in range(nx):
        for s in (0, nz + 1):
            for j in range(nz): q = i * row + s + j; f.append((q, q + 1, q + row + 1, q + row) if s else (q, q + row, q + row + 1, q + 1))
        q = i * row; f.append((q + nz - 1, q + row + nz - 1, q + row + 2 * nz, q + 2 * nz))
    f.append(tuple(range(nz + 1)) + tuple(range(2 * nz + 1, nz, -1))); mesh("hull", v, f, paint, True)


def spar(a, b, r, m): curve("spar", [a, tuple((p + q) / 2 for p, q in zip(a, b)), b], r, m, radii=[1.1, 1, 0.55], res=2)


def rope(a, b, r=0.02): curve("rope", [a, tuple((p + q) / 2 for p, q in zip(a, b)), b], r, plain((0.05, 0.042, 0.03), 0.9), res=2)


def small(long, paint, masts, gaff=True, sail=None):
    """masts: how far forward of her middle (in her lengths) and how high, each. Her sails are stowed, unless `sail` gives their colour."""
    wood = plain((0.20, 0.13, 0.07), 0.7); stow = plain((0.20, 0.085, 0.045) if not gaff else (0.40, 0.355, 0.27), 0.95); hull(long, long * 0.30, long * 0.10, paint)
    for x, h in masts:
        x *= long; spar((x, 0, 0), (x - 0.03 * h, 0, h), 0.012 * h, wood)
        for s in (-1, 1):
            for d in (-0.4, 0.3): rope((x + d, s * long * 0.135, long * 0.1), (x - 0.025 * h, 0, h * 0.86))
        if gaff: spar((x - 0.3, 0, 1.9), (x - long * 0.52, 0, 2.6), 0.13, wood); curve("stowed", [(x - 0.5, 0, 2.25), (x - long * 0.26, 0, 2.62), (x - long * 0.48, 0, 2.8)], 0.30, stow, radii=[1, 1.15, 0.6], res=3)
        else: curve("stowed", [(x - 2.0, 0.1, 1.5), (x, 0.2, 1.9), (x + 2.4, 0.1, 2.3)], 0.24, stow, radii=[0.6, 1.1, 0.6], res=3)
    x, h = masts[0]; x *= long; rope((long * 0.5, 0, long * 0.12), (x, 0, h * 0.9)); spar((long * 0.42, 0, long * 0.115), (long * 0.74, 0, long * 0.17), 0.10, wood)
    rope((long * 0.52, 0, long * 0.12), (long * 0.80, 0.3, 0))


def pier():
    """The end of the harbour's pier under the castle, and the rocks the tide has left."""
    m, r = deck.granite_far((0.13, 0.115, 0.092)), deck.granite_far((0.060, 0.055, 0.045))
    y = 30.0
    while y < 180:                                                  # in courses of great stones, none quite level with the next
        for x in (-65.6, -63.2, -60.8, -58.4): deck.rough_box((2.34, 3.92, 8), (x + jit(0.05), y, LOW + 0.9 + jit(0.09)), m)
        deck.rough_box((1.1, 3.94, 1.0), (-66.4, y, LOW + 5.3 + jit(0.05)), m); y += 4
    lathe("head", [(0, -2), (6.6, -2), (6.1, 4.8), (6.1, 5.1), (0, 5.0)], at=(-62, 181, LOW), mat=m, seg=40)
    for k in range(60):
        x, y, s = R.uniform(-30, 45), 118 + abs(R.gauss(0, 13)), R.uniform(1.2, 5.5)
        v, f = [], []
        for j in range(7):
            for i in range(12):
                a, b = i / 12 * 2 * math.pi, j / 6 * math.pi / 2; d = Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), 0.42 * math.sin(b))); q = s * (1 + 0.55 * mnoise.noise(d * 1.7 + Vector((k * 7.0, 0, 0))))
                v.append((x + d.x * q, y + d.y * q, LOW - 0.3 + d.z * q))
        for j in range(6):
            for i in range(12): p, n = j * 12 + i, j * 12 + (i + 1) % 12; f.append((p, n, n + 12, p + 12))
        mesh("rock", v, f, r, True)


def build(state, view):
    paint = lambda c: plain(c, 0.55)
    deck.ship(False); moored("pelican", (-52, 330), 2.75)
    small(17, paint((0.030, 0.027, 0.022)), [(0.10, 19)]); moored("hoy", (-128, 292), 2.95)
    small(15, paint((0.060, 0.040, 0.022)), [(0.10, 17)]); moored("hoy", (-22, 470), 2.6)
    small(20, paint((0.016, 0.016, 0.018)), [(0.34, 14), (-0.08, 17), (-0.44, 9)], False); moored("lugger", (-150, 520), 2.85)
    small(7, paint((0.055, 0.075, 0.085)), [(0.22, 6), (-0.2, 5)], False); moored("boat", (-84, 205), 2.3)
    pier()
    # The water, with the wind's paths over it and the shoals showing pale under the rocks.
    n = N("roads"); c = n.coords(); a, b, d, e = n.noise(n.map(c, (0.30, 0.55, 1)), 1.0, 5, 0.6), n.noise(n.map(c, (1.6, 2.6, 1)), 1.0, 4, 0.6), n.noise(n.map(c, (0.004, 0.016, 1)), 1.0, 5, 0.6), n.noise(c, 0.012, 4, 0.55)
    _, y, _ = n.sep(c); near = n.rng(y, 110.0, 250.0, 1.0, 0.0, True)
    col = n.mix(n.math("MULTIPLY", near, n.rng(e, 0.40, 0.62)), n.mix(n.rng(d, 0.35, 0.65), (0.014, 0.040, 0.046), (0.024, 0.058, 0.062)), (0.060, 0.098, 0.078))
    h = n.math("ADD", a, n.math("MULTIPLY", b, 0.18)); s = 14000.0
    mesh("sea", [(-s, 60, LOW), (s, 60, LOW), (s, s, LOW), (-s, s, LOW)], [(0, 1, 2, 3)], n.done(n.bsdf(col, n.rng(d, 0.3, 0.7, 0.10, 0.24), normal=n.bump(h, 1.0, 0.8), IOR=1.33)))
    # France, eleven miles off, low and thin at the edge of the sea.
    far = mesh("france", [p for i in range(121) for p in ((-9000 + 150 * i, 13800, LOW - 60), (-9000 + 150 * i, 13800, LOW + 42 + 34 * mnoise.noise((i * 0.13, 0, 0)) - abs(i - 55) * 0.55))], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(120)], deck.emit((0.44, 0.51, 0.58), 0.84)); far.lightgroup = "sky"
    deck.world("morning")
    d = bpy.data.lights.new("sun", "SUN"); d.energy, d.angle = 3.6, 0.01; o = link(bpy.data.objects.new("sun", d)); a, h = math.radians(-20), math.radians(17)
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((-math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), -math.sin(h))).to_track_quat("-Z", "Y"); o.lightgroup, o.visible_camera = "sun", False
    return {}
