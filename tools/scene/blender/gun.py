"""
One of the Pelican's guns, close to: a 32-pounder carronade on its slide, lashed for the night (the user, 2026-12-30: the page's own guns have square ropes that hang loose, and a gun at sea is lashed tightly to the ship).
What it is and how it is held, and from where:
  - The gun, the bed and the slide: the plate "Joint Carronade fitted to the Ship's side" (about 1785; Wikimedia Commons, "Carronade (schematics).jpg") and the 68-pounder on HMS Victory's forecastle. The gun has no
    trunnions, but a loop under it, pinned to the bed; the bed slides upon the slide; the slide turns on a bolt at the port, and its inboard end runs on two small trucks. A ring stands over the cascable for the
    breeching, and a screw through the cascable lays the gun. Length, bore and height are the game's (src/ship/guns.ts, the Albatross class), so it stands where the page's gun stood.
  - The breeching: a stout rope through that ring, down each side of the gun, through a ring on each side of the bed, and to a ring-bolt in the ship's side by the port, where its end is turned back and seized to itself.
  - Secured for sea: "the two parts of the breeching are firmly braced together by a rope", which is frapping it, and the tackles "are then securely fastened about it with several turns of the rope" (Falconer, 1780, CANNON).
    So the side tackles are hauled taut, and the lashing goes seven times round breech, breeching and slide together, and is frapped at each side.
`carronade(x)` puts one at a place along her larboard side with its muzzle in the port; `rearm(xs)` takes the page's guns away there and puts these in. Rope is three strands laid up, and round.
"""
import numpy as np

import deck
from kit import *  # noqa: F403

AXIS, MUZZLE, BREECH = 0.62, 4.31, 3.08                                              # above the deck, and across the ship from her middle line
SHUT, SLIDE, BED = 4.27, (0.23, 0.37), (0.37, 0.52)                                  # the inner face of her side; the heights of slide and bed above the deck


@once
def hemp(): return cloth((0.27, 0.205, 0.120), 420.0, 0.95, 0.25, 0.7)


@once
def tarred(): return cloth((0.050, 0.037, 0.024), 420.0, 0.85, 0.15, 0.5)


@once
def black(): return iron(0.16)


@once
def gunmetal():
    """Black paint on cast iron, worn a little on its rings."""
    return oldpaint((0.022, 0.022, 0.023), (0.075, 0.060, 0.050), "Y", 0.40, 0.25, 0.5)


@once
def baulk(): return timber((0.085, 0.048, 0.024), (0.27, 0.165, 0.088), "Y", 40.0, 0.60, wear=0.6, dirt=0.75, grey=0.15)


def smooth(pts, step):
    """A line through places (Catmull and Rom's), at even steps."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        n = max(2, int(np.linalg.norm(c - b) / step) * 2); t = np.linspace(0, 1, n, False)[:, None]; out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.vstack(out + [p[-2:-1]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); at = np.linspace(0, s[-1], max(3, int(s[-1] / step))); return np.stack([np.interp(at, s, q[:, k]) for k in range(3)], 1), s[-1]


def rope(pts, r, mat=None, taut=False, name="rope"):
    """Three strands laid up right-handed along a line. `taut`: straight between its places, as a rope hauled tight goes."""
    lay = r * 6.6; step = lay / 12
    if taut: pts = np.vstack([np.linspace(a, b, max(2, int(np.linalg.norm(np.subtract(b, a)) / 0.05)), False) for a, b in zip(np.asarray(pts, float)[:-1], np.asarray(pts, float)[1:])] + [np.asarray(pts[-1:], float)])
    p, long = smooth(pts, step); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; u = np.cross(t[0], (0.31, 0.2, 0.93)); u /= np.linalg.norm(u); us = []
    for d in t: u = u - d * (u @ d); u /= np.linalg.norm(u); us.append(u)
    us = np.array(us); vs = np.cross(t, us); s = np.linspace(0, long, len(p)); v, f, m = [], [], 9
    for k in range(3):
        a = 2 * math.pi * (s / lay + k / 3); c = p + 0.50 * r * (np.cos(a)[:, None] * us + np.sin(a)[:, None] * vs); base = len(v)
        for i in range(len(p)):
            for j in range(m): b = 2 * math.pi * j / m; v.append(c[i] + 0.53 * r * (math.cos(b) * us[i] + math.sin(b) * vs[i]))
        f += [(base + i * m + j, base + i * m + (j + 1) % m, base + (i + 1) * m + (j + 1) % m, base + (i + 1) * m + j) for i in range(len(p) - 1) for j in range(m)]; f += [tuple(base + j for j in range(m))[::-1], tuple(base + (len(p) - 1) * m + j for j in range(m))]
    return mesh(name, [tuple(map(float, q)) for q in v], f, mat or hemp(), True)


def seizing(a, b, wide, high, r=0.0042, turns=9, up=(0, 0, 1)):
    """Small line wound close round two parts of a rope that lie side by side, from a to b."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, up); u /= np.linalg.norm(u); w = np.cross(u, d); t = np.linspace(0, 1, turns * 16); g = 2 * math.pi * turns * t
    return curve("seizing", [tuple(a + (b - a) * q + wide * math.cos(h) * u + high * math.sin(h) * w) for q, h in zip(t, g)], r, tarred(), res=3)


def ring(at, r, thick, face, mat=None):
    """An iron ring; `face` is the way that its hole looks."""
    f = Vector(face).normalized(); u = f.orthogonal().normalized(); w = f.cross(u); at = Vector(at)
    return curve("ring", [tuple(at + r * (math.cos(a) * u + math.sin(a) * w)) for a in np.linspace(0, 2 * math.pi, 40, False)], thick, mat or black(), cyclic=True, res=5)


def eye(at, out):
    """The bolt that a ring hangs from: its plate against the wood, and its eye."""
    a, o = Vector(at), Vector(out).normalized(); q = lathe("plate", [(0, 0), (0.030, 0), (0.030, 0.007), (0.014, 0.012), (0.012, 0.030), (0, 0.030)], at=tuple(a), mat=black(), seg=20); q.rotation_mode = "QUATERNION"; q.rotation_quaternion = o.to_track_quat("Z", "Y"); return [q, ring(a + o * 0.040, 0.018, 0.0075, o.orthogonal(), black())]


def block(at, way, size=0.13):
    """A wooden block with a strop of tarred rope about it: `way` is along its tackle."""
    d = Vector(way).normalized(); m = timber((0.10, 0.060, 0.030), (0.30, 0.20, 0.11), "Z", 60.0, 0.5, wear=0.6, dirt=0.6); o = lathe("block", [(0, -0.5), (0.20, -0.46), (0.36, -0.28), (0.42, 0), (0.36, 0.28), (0.20, 0.46), (0, 0.5)], mat=m, seg=28); o.scale = (size * 0.62, size, size)
    s = curve("strop", [(0, 0.44 * math.cos(a) * size, 0.53 * math.sin(a) * size) for a in np.linspace(0, 2 * math.pi, 30, False)], 0.0075, tarred(), cyclic=True, res=4); e = group([o, s], tuple(at), name="block"); e.rotation_mode = "QUATERNION"; e.rotation_quaternion = d.to_track_quat("Z", "X"); return e


def hoop_about(y, r, slack=0.0):
    """Once round the gun and its slide at one place along it, as tight as a rope can go: over the barrel, down both sides, and under."""
    a = np.linspace(0, 2 * math.pi, 72, False); g = barrel_at(y) + r; pts = [(g * math.cos(t), AXIS + g * math.sin(t)) for t in a] + [(s * (0.25 + r), z) for s in (-1, 1) for z in (SLIDE[0] - r, SLIDE[1])] + [(s * (BREECHING + 2 * 0.024 + r), z) for s in (-1, 1) for z in (0.50, 0.56)]
    pts = sorted(set(pts)); hull = []
    for run in (pts, pts[::-1]):
        part = []
        for p in run:
            while len(part) > 1 and (part[-1][0] - part[-2][0]) * (p[1] - part[-2][1]) - (part[-1][1] - part[-2][1]) * (p[0] - part[-2][0]) <= 0: part.pop()
            part.append(p)
        hull += part[:-1]
    return hull


PROFILE = [(0, 0.045), (0.050, 0.045), (0.055, 0.03), (0.055, -0.005), (0.098, -0.015), (0.150, 0.000), (0.158, 0.012), (0.158, 0.030), (0.176, 0.036), (0.182, 0.050), (0.182, 0.070), (0.205, 0.078), (0.214, 0.092), (0.214, 0.130), (0.205, 0.140), (0.198, 0.150), (0.190, 0.42), (0.199, 0.426),
           (0.204, 0.44), (0.204, 0.475), (0.199, 0.49), (0.178, 0.498), (0.163, 0.90), (0.176, 0.910), (0.180, 0.925), (0.176, 0.94), (0.163, 0.952), (0.166, 1.05), (0.180, 1.10), (0.190, 1.16), (0.188, 1.20), (0.178, 1.225), (0.110, 1.225), (0.104, 1.20), (0, 1.195)]
BREECHING = 0.215                                                                    # how far out from the gun's middle the breeching lies as it goes by


def barrel_at(y): return float(np.interp(y - BREECH, [p[1] for p in PROFILE[7:-3]], [p[0] for p in PROFILE[7:-3]]))


def carronade(x, wall=SHUT, lashed=True):
    """The gun with all that holds it, at one place along her larboard side. Gives back the empty it hangs on."""
    was = set(bpy.data.objects); D = deck.DECK; fe, wood_ = black(), baulk()
    # the gun
    lathe("gun", [(r, z) for r, z in PROFILE], at=(0, BREECH, AXIS), mat=gunmetal(), seg=72, rot=(-math.pi / 2, 0, 0)); box("vent", (0.06, 0.09, 0.012), (0, BREECH + 0.20, AXIS + 0.195), mat=gunmetal(), bev=0.004); box("sight", (0.030, 0.05, 0.05), (0, BREECH + 0.458, AXIS + 0.215), mat=gunmetal(), bev=0.006)
    lathe("cascable", [(0, -0.07), (0.040, -0.066), (0.048, -0.05), (0.048, 0.05), (0.040, 0.066), (0, 0.07)], at=(0, BREECH - 0.085, AXIS), mat=gunmetal(), seg=32); lathe("neck", [(0.044, 0), (0.044, 0.09)], at=(0, BREECH - 0.085, AXIS), mat=gunmetal(), seg=28, rot=(-math.pi / 2, 0, 0))
    lathe("screw", [(0, -0.20)] + [(0.017 + 0.0022 * (i % 2), -0.20 + i * 0.0085) for i in range(38)] + [(0, 0.123)], at=(0, BREECH - 0.085, AXIS), mat=oldbrass(0.7), seg=24); [curve("bar", [(-0.085, BREECH - 0.085, AXIS + 0.105), (0.085, BREECH - 0.085, AXIS + 0.105)], 0.008, fe)]
    ear = (0, BREECH - 0.022, AXIS + 0.118); ring(ear, 0.048, 0.0165, (1, 0, 0), gunmetal())
    for s in (-1, 1): box("lug", (0.035, 0.16, 0.10), (s * 0.075, BREECH + 0.58, BED[1] - 0.045 + 0.02), mat=fe, bev=0.012)
    box("loop", (0.09, 0.13, 0.12), (0, BREECH + 0.58, BED[1] - 0.02), mat=gunmetal(), bev=0.02); curve("pin", [(-0.13, BREECH + 0.58, BED[1] - 0.005), (0.13, BREECH + 0.58, BED[1] - 0.005)], 0.020, fe)
    # the bed, and under it the slide in two baulks, with its bands, its bolt at the port and its trucks
    y0, y1 = BREECH - 0.22, MUZZLE - 0.20; box("bed", (0.40, y1 - y0, BED[1] - BED[0] - 0.02), (0, (y0 + y1) / 2, (BED[0] + BED[1]) / 2), mat=wood_, bev=0.012, seg=3); box("step", (0.24, 0.20, 0.05), (0, y0 + 0.13, BED[1] + 0.012), mat=wood_, bev=0.008)
    a, b = BREECH - 0.42, SHUT - 0.01
    for s in (-1, 1): box("slide", (0.205, b - a, SLIDE[1] - SLIDE[0]), (s * 0.1475, (a + b) / 2, sum(SLIDE) / 2), mat=wood_, bev=0.010, seg=3)
    for y in (a + 0.07, b - 0.10): box("cross", (0.10, 0.12, SLIDE[1] - SLIDE[0] - 0.02), (0, y, sum(SLIDE) / 2), mat=wood_, bev=0.004)
    for y in (a + 0.05, b - 0.14):
        for s in (-1, 1): box("band", (0.008, 0.055, SLIDE[1] - SLIDE[0] + 0.012), (s * 0.2535, y, sum(SLIDE) / 2), mat=fe, bev=0.002)
        box("band", (0.515, 0.055, 0.007), (0, y, SLIDE[1] + 0.003), mat=fe, bev=0.002)
    box("sole", (0.44, 0.30, SLIDE[0]), (0, b - 0.15, SLIDE[0] / 2), mat=wood_, bev=0.01); box("axle", (0.40, 0.10, 0.09), (0, a + 0.16, SLIDE[0] - 0.045), mat=wood_, bev=0.006)
    for s in (-1, 1): lathe("truck", [(0, -0.040), (0.03, -0.044), (0.035, -0.036), (0.088, -0.036), (0.094, -0.028), (0.094, 0.028), (0.088, 0.036), (0.035, 0.036), (0.03, 0.044), (0, 0.040)], at=(s * 0.17, a + 0.16, 0.095), mat=fe, seg=40, rot=(math.pi / 2, 0, 0))
    # the breeching
    R0 = 0.024; low = 0.485; by = BREECH + 0.30
    for s in (-1, 1):
        q = (s * 0.200, by, low - 0.035); eye((s * 0.200, by, low - 0.06), (s, 0, 0)); ring((s * 0.232, by, low), 0.046, 0.0105, (0, 1, 0.15)); w = (s * 0.60, wall, 0.46); eye(w, (0, -1, 0)); ring((w[0], wall - 0.052, w[2] - 0.045), 0.046, 0.012, (1, 0, 0.0)); hook = np.array([w[0], wall - 0.075, w[2] - 0.055])
        way = [(s * 0.004, ear[1], ear[2] - 0.012), (s * 0.060, BREECH - 0.034, AXIS + 0.094), (s * 0.135, BREECH - 0.036, AXIS + 0.058), (s * 0.205, BREECH + 0.018, AXIS + 0.022), (s * 0.238, BREECH + 0.090, AXIS - 0.015), (s * 0.242, BREECH + 0.17, AXIS - 0.070), (s * (BREECHING + 0.022), by, low), (s * 0.285, by + 0.22, 0.475), (s * 0.44, wall - 0.36, 0.445)]
        rope(way + [tuple(hook + (-s * 0.040, -0.09, 0.028)), tuple(hook + (-s * 0.006, -0.012, 0.018)), tuple(hook + (s * 0.012, 0.018, -0.004)), tuple(hook + (s * 0.018, -0.02, -0.034)), tuple(hook + (-s * 0.022, -0.10, -0.028)), (s * 0.452, wall - 0.345, 0.398), (s * 0.385, wall - 0.47, 0.408)], R0)
        d = np.subtract((s * 0.44, wall - 0.36, 0.422), hook + (-s * 0.040, -0.09, 0.0)); m = np.array(hook + (-s * 0.040, -0.09, 0.0))
        for t in (0.12, 0.86): seizing(m + d * (t - 0.10), m + d * (t + 0.10), R0 * 1.12, R0 * 2.05, turns=8)
        # the side tackle: a block hooked to the bed, one to her side above the breeching, and three taut parts between
        p, z = np.array([s * 0.262, y0 + 0.12, 0.445]), np.array([s * 0.70, wall - 0.12, 0.60]); eye((s * 0.200, y0 + 0.10, 0.445), (s, 0, 0)); eye((z[0], wall, z[2] + 0.015), (0, -1, 0)); u = (z - p) / np.linalg.norm(z - p); block(p + u * 0.075, u, 0.115); block(z - u * 0.02, u, 0.115); g = np.array([0, 0, 1.0])
        for k, c in enumerate((-0.036, 0.0, 0.036)): rope([p + u * 0.11 + g * c * 0.9, z - u * 0.05 + g * c * 0.8], 0.0085, taut=True)
        fall = [z - u * 0.05 + g * 0.05, p + u * 0.30 + g * 0.075, (s * 0.262, y0 + 0.40, 0.60)]
        if lashed: rope(fall + [(s * (barrel_at(BREECH + 0.21) + 0.012), BREECH + 0.205, AXIS + 0.02)], 0.0085, taut=True)
    # the lashing about breech, breeching and slide, and the turns that draw its two sides together
    if lashed:
        r, n, ya = 0.0125, 7, BREECH + 0.175; turn = []
        for k in range(n):
            h = hoop_about(ya + k * 0.0265, r); i = min(range(len(h)), key=lambda q: (h[q][1], abs(h[q][0]))); h = h[i:] + h[:i]; m = len(h); turn += [(a_, ya + (k + j / m) * 0.0265, b_) for j, (a_, b_) in enumerate(h)]
        long = np.array(turn); keep = [0]
        for i in range(1, len(long)):
            if np.linalg.norm(long[i] - long[keep[-1]]) > 0.030 or i == len(long) - 1: keep.append(i)
        q, _ = dense(long[keep]); rope(q, r, name="lashing")
        for s in (-1, 1):                                                           # the frapping: four turns across the lashing's own parts, between the breeching and the slide
            zc, yc, half = 0.415, ya + (n / 2) * 0.0265, n * 0.0265 / 2 + 0.016; t = np.linspace(0, 1, 4 * 20); xo = s * (0.262 + 0.004)
            rope([(xo + s * 0.022 * math.sin(2 * math.pi * 4 * k), yc + half * math.cos(2 * math.pi * 4 * k), zc - 0.045 + 0.09 * k) for k in t], 0.0105, name="frapping")
    e = link(bpy.data.objects.new("carronade", None))
    for o in set(bpy.data.objects) - was - {e}:
        if o.parent is None: o.parent = e
    e.location = (x, 0, D); return e


def dense(p):
    """The same line with a place at every two centimetres, so that nothing cuts a corner."""
    out = []
    for a, b in zip(p[:-1], p[1:]): n = max(1, int(np.linalg.norm(b - a) / 0.02)); out += [a + (b - a) * i / n for i in range(n)]
    return np.array(out + [p[-1]]), len(out)


LARBOARD = (-11.1, -8.0, -5.0, -1.9, 1.2, 4.3, 7.3, 10.4)


def rearm(which=(3, 4), side=1):
    """The page's guns taken off her larboard deck at those places (`side=-1`: her starboard), with all their ropes, and these put there."""
    for o in list(bpy.data.objects):
        if o.type != "MESH" or not o.name.startswith("ship ") or not any(c in o.name for c in ("37373b", "7d5c38", "3b2a1b", "6e5c40", "b8913f")): continue
        b = bmesh.new(); b.from_mesh(o.data); gone = [f for f in b.faces for c in [f.calc_center_median()] if 2.4 < c.y * side < 4.66 and c.z < 1.90 and any(abs(c.x - LARBOARD[k]) < 0.80 for k in which)]
        bmesh.ops.delete(b, geom=gone, context="FACES"); b.to_mesh(o.data); b.free()
    out = [carronade(LARBOARD[k]) for k in which]
    for e in out if side < 0 else (): e.rotation_euler[2] = math.pi
    return out
