"""
Plain figures that can be put in any posture: a man lying, a man carried between two others, one on another's back. The bodies are those born for the portraits (../unreal/born.py keeps each one's skin and joints in
~/.local/opt/unreal/work), and the clothes are cut here, loose, as tubes about the body with folds in them: a jacket, wide breeches, stockings, shoes, a hat, or a gown. They are for people who are small, dark or
turned away, since the painter paints over them; a face that is to be looked at is Unreal's (../unreal/still.py).
A posture is given as the ways his limbs go, each as (out to his own side, forward, up), before his trunk is bent. He faces -Y, his left is toward +X, and he stands upon nought.
"""
import json
import os
import random

import numpy as np

from kit import *  # noqa: F403

WORK = os.path.expanduser("~/.local/opt/unreal/work/")
DOWN, SIDES = (0.08, 0.0, -1.0), {"l": 1.0, "r": -1.0}

# arms (upper, fore) and legs (thigh, shin) for his left and his right; `bend` of the trunk forward, `lean` to his left, `twist`; `nod` and `turn` of the head; angles in degrees.
HANG = ((0.16, 0.02, -1.0), (0.10, 0.22, -1.0))
STAND = ((0.05, 0.02, -1.0), (0.03, -0.03, -1.0))
POSES = {
    "stands": {},
    "walks": dict(leg_l=((0.04, 0.42, -0.90), (0.02, 0.02, -1.0)), leg_r=((0.04, -0.20, -1.0), (0.02, -0.62, -0.80)), bend=8),
    "wades": dict(arm_l=((0.55, 0.25, -0.80), (0.35, 0.85, 0.05)), arm_r=((0.55, 0.25, -0.80), (0.35, 0.85, 0.05)), leg_l=((0.05, 0.30, -0.95), (0.02, -0.05, -1.0)), bend=10),
    "looks-back": dict(arm_l=((0.25, 0.20, -0.95), (0.20, 0.55, -0.80)), twist=35, turn=40, nod=-4),
    "lifts": dict(arm_l=((0.12, 0.72, -0.68), (-0.02, 0.95, 0.12)), arm_r=((0.12, 0.72, -0.68), (-0.02, 0.95, 0.12)), bend=16, nod=6),
    "lifts-up": dict(arm_l=((0.12, 0.90, 0.05), (0.02, 0.80, 0.60)), arm_r=((0.12, 0.90, 0.05), (0.02, 0.80, 0.60)), bend=4, nod=-18),
    "reaches-down": dict(arm_l=((0.14, 0.52, -0.84), (0.0, 0.35, -0.94)), arm_r=((0.14, 0.52, -0.84), (0.0, 0.35, -0.94)), leg_l=((0.12, 0.50, -0.86), (0.04, -0.30, -0.95)), leg_r=((0.12, 0.10, -1.0), (0.04, -0.45, -0.90)), bend=52, nod=-24),
    "carries-end": dict(arm_l=((0.14, 0.05, -1.0), (0.04, 0.24, -0.97)), arm_r=((0.14, 0.05, -1.0), (0.04, 0.24, -0.97)), leg_l=((0.04, 0.36, -0.93), (0.02, 0.0, -1.0)), leg_r=((0.04, -0.16, -1.0), (0.02, -0.55, -0.84)), bend=10),
    "shoulders": dict(arm_l=((0.55, 0.30, 0.25), (-0.40, 0.10, 0.90)), arm_r=((0.20, 0.10, -1.0), (0.10, 0.45, -0.90)), leg_l=((0.04, 0.34, -0.94), (0.02, 0.0, -1.0)), leg_r=((0.04, -0.14, -1.0), (0.02, -0.50, -0.86)), bend=6),
    "half-turned": dict(arm_l=((0.55, 0.30, 0.25), (-0.40, 0.10, 0.90)), arm_r=((0.35, 0.05, -0.95), (0.25, 0.40, -0.88)), twist=30, turn=42),
    "chair-l": dict(arm_l=((0.05, 0.45, -0.88), (-0.55, 0.75, -0.25)), arm_r=((0.05, 0.45, -0.88), (-0.45, 0.80, -0.30)), leg_l=((0.04, 0.34, -0.94), (0.02, 0.0, -1.0)), leg_r=((0.04, -0.14, -1.0), (0.02, -0.50, -0.86)), bend=10, turn=12),
    "holds-lantern": dict(arm_r=((0.22, 0.38, -0.88), (0.12, 0.55, -0.80)), leg_l=((0.05, -0.18, -1.0), (0.02, -0.40, -0.92)), bend=14, nod=10),
    "holds-high": dict(arm_r=((0.30, 0.55, -0.30), (0.05, 0.75, 0.62)), nod=4),
    "sits": dict(arm_l=((0.14, 0.30, -0.93), (-0.12, 0.85, -0.35)), arm_r=((0.14, 0.30, -0.93), (-0.12, 0.85, -0.35)), leg_l=((0.14, 1.0, 0.02), (0.02, 0.05, -1.0)), leg_r=((0.14, 1.0, 0.02), (0.02, 0.05, -1.0)), bend=8),
    "sits-ground": dict(arm_l=((0.14, 0.42, -0.88), (-0.25, 0.85, 0.05)), arm_r=((0.14, 0.42, -0.88), (-0.25, 0.85, 0.05)), leg_l=((0.18, 0.85, 0.52), (0.02, 0.55, -0.84)), leg_r=((0.20, 0.95, 0.30), (0.02, 0.80, -0.60)), bend=14, nod=12),
    "pulls": dict(arm_l=((0.10, 0.80, -0.55), (-0.02, 0.98, 0.02)), arm_r=((0.10, 0.80, -0.55), (-0.02, 0.98, 0.02)), leg_l=((0.12, 1.0, 0.05), (0.02, 0.55, -0.84)), leg_r=((0.12, 1.0, 0.05), (0.02, 0.55, -0.84)), bend=26),
    "slung": dict(arm_l=((0.18, 0.40, -0.75), (-0.10, 0.55, 0.80)), arm_r=((0.18, 0.40, -0.75), (-0.10, 0.55, 0.80)), leg_l=((0.10, 0.97, -0.12), (0.02, 0.95, -0.22)), leg_r=((0.10, 0.92, -0.25), (0.02, 0.22, -0.97)), bend=-6, nod=14),
    "carried": dict(arm_l=((0.85, 0.10, -0.10), (0.75, 0.10, -0.55)), arm_r=((0.85, 0.10, -0.10), (0.75, 0.10, -0.55)), leg_l=((0.10, 0.92, -0.30), (0.02, 0.35, -0.94)), leg_r=((0.10, 0.92, -0.30), (0.02, 0.35, -0.94)), bend=-4, nod=20),
    "on-back": dict(arm_l=((0.05, 0.85, -0.35), (-0.50, 0.55, -0.60)), arm_r=((0.05, 0.85, -0.35), (-0.50, 0.55, -0.60)), leg_l=((0.40, 0.85, -0.30), (-0.05, 0.40, -0.92)), leg_r=((0.40, 0.85, -0.30), (-0.05, 0.40, -0.92)), bend=22, turn=35, nod=-4),
    "bears": dict(arm_l=((0.22, -0.18, -0.92), (0.05, 0.80, -0.45)), arm_r=((0.22, -0.18, -0.92), (0.05, 0.80, -0.45)), leg_l=((0.06, 0.40, -0.90), (0.02, -0.05, -1.0)), leg_r=((0.06, -0.05, -1.0), (0.02, -0.55, -0.84)), bend=30, nod=-20),
    "lies": dict(arm_l=((0.22, 0.10, -1.0), (-0.45, 0.45, -0.60)), arm_r=((0.30, 0.02, -1.0), (0.05, 0.12, -1.0)), leg_l=((0.12, 0.0, -1.0), (0.06, 0.0, -1.0)), leg_r=((0.14, 0.10, -1.0), (0.04, -0.12, -1.0)), nod=8, turn=18),
    "kneels": dict(arm_l=((0.14, 0.62, -0.75), (-0.05, 0.75, -0.62)), arm_r=((0.14, 0.62, -0.75), (-0.05, 0.75, -0.62)), leg_l=((0.12, 0.98, -0.10), (0.02, 0.02, -1.0)), leg_r=((0.10, 0.10, -1.0), (0.02, -1.0, -0.10)), bend=24, nod=16),
    "stoops": dict(arm_l=((0.10, 0.60, -0.78), (-0.15, 0.80, -0.55)), arm_r=((0.10, 0.60, -0.78), (-0.15, 0.80, -0.55)), bend=38, nod=18),
    "heaves": dict(arm_l=((0.10, 0.92, -0.10), (0.0, 0.98, 0.05)), arm_r=((0.10, 0.92, -0.10), (0.0, 0.98, 0.05)), leg_l=((0.05, 0.60, -0.80), (0.02, -0.25, -0.97)), leg_r=((0.05, -0.30, -0.95), (0.02, -0.55, -0.84)), bend=34, nod=-14),
}


def ease(a, b, x): q = np.clip((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)


def spun(axis, angle, w):
    """A turn about an axis for each point by its own share, as matrices."""
    a = np.asarray(axis, float); a = a / (np.linalg.norm(a) + 1e-12); t = angle * np.asarray(w, float); c, s = np.cos(t), np.sin(t); k = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) * c[:, None, None] + s[:, None, None] * k + (1 - c)[:, None, None] * np.outer(a, a)


def round_(p, at, axis, angle, w): return at + np.einsum("nij,nj->ni", spun(axis, angle, w), p - at)


def between(a, b):
    """The axis and angle that take one way into another."""
    a, b = np.asarray(a, float) / np.linalg.norm(a), np.asarray(b, float) / np.linalg.norm(b); x = np.cross(a, b); s = np.linalg.norm(x); return (x / s if s > 1e-6 else np.array([1.0, 0, 0])), math.atan2(s, float(a @ b))


class Body:
    """One figure as he was born, in centimetres: his skin, his face and his joints, arms held a little out."""
    made = {}

    def __init__(self, who):
        self.who = who; self.j = {k: np.array([v[0], -v[1], v[2]]) for k, v in json.load(open(f"{WORK}{who}-joints.json")).items()}
        self.skin, self.face = self.read("Body"), self.read("Face"); self.top = self.face[0][:, 2].max()

    def read(self, part):
        v, f = [], []
        for l in open(f"{WORK}{self.who}-{part}.obj"):
            a = l.split()
            if a and a[0] == "v": v.append((float(a[1]), -float(a[2]), float(a[3])))
            elif a and a[0] == "f": f.append([int(i.split("/")[0]) - 1 for i in a[1:4]])
        return np.array(v), np.array(f)

    @classmethod
    def of(cls, who): cls.made[who] = cls.made.get(who) or cls(who); return cls.made[who]

    def line(self, limb):
        s = limb[-1]; return [self.j[n + s] for n in (("upperarm_", "lowerarm_", "hand_") if limb.startswith("arm") else ("thigh_", "calf_", "foot_"))]

    def is_arm(self, p, s):
        """How far from the line of his arm each point is, and how far along it; for telling his arms from his sides."""
        a, b, c = self.line("arm_" + s); tip = c + (c - b) / np.linalg.norm(c - b) * 20; best = np.full(len(p), 1e9)
        for u, w in ((a, b), (b, c), (c, tip)): t = np.clip((p - u) @ (w - u) / ((w - u) @ (w - u)), 0, 1); best = np.minimum(best, np.linalg.norm(p - u - t[:, None] * (w - u), axis=1))
        d = (b - a) / np.linalg.norm(b - a); return (best < 9.5) & ((p - a) @ d > 0) & (p[:, 0] * SIDES[s] > 11)


class Posed:
    """How one posture moves any point of a figure, be it of his skin or of a garment."""
    def __init__(self, body, pose):
        self.b = body; p = {"arm_l": HANG, "arm_r": HANG, "leg_l": STAND, "leg_r": STAND, "bend": 0, "lean": 0, "twist": 0, "nod": 0, "turn": 0, "grip": 35, **(POSES[pose] if isinstance(pose, str) else pose)}; self.p = p; self.limbs = {}
        for limb in ("arm_l", "arm_r", "leg_l", "leg_r"):
            a, b, c = body.line(limb); s = SIDES[limb[-1]]; way = lambda v: np.array([s * v[0], -v[1], v[2]], float); up, fore = b - a, c - b; ax, an = between(up, way(p[limb][0])); m = spun(ax, an, [1.0])[0]; bx, bn = between(fore, m.T @ way(p[limb][1])); self.limbs[limb] = (a, b, c, (ax, an), (bx, bn))

    def limb(self, p, limb, w=None):
        """A point of an arm or a leg: the joint in its middle first, then the one at its root, each eased over the flesh about it."""
        a, b, c, (ax, an), (bx, bn) = self.limbs[limb]; u, f = (b - a) / np.linalg.norm(b - a), (c - b) / np.linalg.norm(c - b); soft = 5.0 if limb.startswith("arm") else 7.5
        if limb.startswith("leg"):                                                  # his foot stays level under a leg that is upright, and goes with the shin by degrees as it lies over
            whole = spun(ax, an, [1.0])[0] @ spun(bx, bn, [1.0])[0]; d = whole @ f; level = max(0.0, -d[2]); x, n = between(whole @ np.array([0, 0, 1.0]), [0, 0, 1.0]); q = whole.T @ x; p = round_(p, c, q, n * level * 0.9, ease(4.0, -3.0, p[:, 2] - c[2] + 1))
        p = round_(p, b, bx, bn, ease(-soft, soft, (p - b) @ ((u + f) / np.linalg.norm(u + f)))); k = (p - a) @ u; return round_(p, a, ax, an, ease(-5.5, 6.5, k) if w is None else w)

    def trunk(self, p):
        q, j = self.p, self.b.j; low = j["pelvis"] + [0, 0, 4]; h = ease(low[2] - 6, low[2] + 34, p[:, 2])
        for axis, a in (((0, 0, 1), q["twist"]), ((0, 1, 0), q["lean"]), ((1, 0, 0), q["bend"])):
            if a: p = round_(p, low, axis, math.radians(a), h)
        return p

    def head(self, p, w=1.0):
        q, n = self.p, self.b.j["neck_01"]; k = ease(n[2] - 2, n[2] + 10, p[:, 2]) * w
        for axis, a in (((0, 0, 1), q["turn"]), ((1, 0, 0), q["nod"])):
            if a: p = round_(p, n + [0, 0, 5], axis, math.radians(a), k)
        return p

    def __call__(self, p, part):
        """`part`: skin, trunk, head, arm_l, arm_r, leg_l, leg_r, or gown."""
        p = np.asarray(p, float).copy(); rest = p.copy()
        if part == "skin":
            done = np.zeros(len(p), bool)
            for s in "lr": k = self.b.is_arm(rest, s); p[k] = self.trunk_of_limb(rest[k], "arm_" + s); done |= k
            low = rest[:, 2] < self.b.j["thigh_l"][2]
            for s in "lr": k = ~done & low & (rest[:, 0] * SIDES[s] >= 0); p[k] = self.limb(rest[k], "leg_" + s); done |= k
            k = ~done; p[k] = self.trunk(self.head(rest[k])); return p
        if part == "head": return self.trunk(self.head(p))
        if part.startswith("arm"): return self.trunk_of_limb(p, part)
        if part.startswith("leg"): return self.trunk(self.limb(p, part, ease(8.0, -7.0, p[:, 2] - self.b.j["thigh_l"][2])))
        hip = self.b.j["thigh_l"]; out = self.trunk(p)
        if part == "trunk":                                                       # the skirts of a jacket go some way with his thighs
            for s in "lr":
                w = ease(4.0, -14.0, p[:, 2] - hip[2]) * ease(-3.0, 5.0, p[:, 0] * SIDES[s]) * ease(5.0, -9.0, p[:, 1]) * 0.92; a, _, _, (ax, an), _ = self.limbs["leg_" + s]; k = w > 0; out[k] = round_(out[k], a, ax, an, w[k])
        if part == "gown":                                                        # and a gown with both, and with his knees below that
            for s in "lr":
                w = ease(2.0, -16.0, p[:, 2] - hip[2]) * ease(-7.0, 7.0, p[:, 0] * SIDES[s]); a, b, _, (ax, an), (bx, bn) = self.limbs["leg_" + s]; q = round_(p, b, bx, bn, ease(9.0, -9.0, p[:, 2] - b[2]) * 0.9); q = round_(q, a, ax, an, np.ones(len(q))); e = ease(2.0, -16.0, p[:, 2] - hip[2])[:, None]; side = ease(-7.0, 7.0, p[:, 0] * SIDES[s])[:, None]; out = out * (1 - e * side) + q * e * side
        return out

    def trunk_of_limb(self, p, limb): return self.trunk(self.limb(p, limb))

    def of(self, joint):
        """Where one of his joints has come to."""
        p = self.b.j[joint][None]; part = "arm_" + joint[-1] if joint[:-2] in ("upperarm", "lowerarm", "hand", "middle_01", "middle_03") else "leg_" + joint[-1] if joint[:-2] in ("thigh", "calf", "foot", "ball") else "head" if joint == "head" else "trunk"; return self(p, part)[0]


def grip(body, v, s, deg):
    """The fingers of a hand shut a little, for an open hand is a paddle."""
    j = body.j; g = lambda n: j[f"{n}_{s}"]; palm = np.cross(g("index_01") - g("pinky_01"), g("middle_01") - g("hand")); axis = g("index_01") - g("pinky_01"); far = np.array([(g("middle_03") - g("hand"))]); f = (g("middle_01") - g("hand")) / np.linalg.norm(g("middle_01") - g("hand")); k = body.is_arm(v, s) & ((v - g("middle_01")) @ f > -1.5) & (np.linalg.norm(v - g("thumb_02"), axis=1) > 3.2) & (np.linalg.norm(v - g("thumb_03"), axis=1) > 3.4)
    trial = round_(far + g("hand"), g("middle_01"), axis, 0.8, [1.0])[0]; sign = 1.0 if np.linalg.norm(trial - j["pelvis"]) < np.linalg.norm(far[0] + g("hand") - j["pelvis"]) else -1.0; out = v.copy()
    for n in ("middle_03", "middle_02", "middle_01"): d = (v[k] - g(n)) @ f; out[k] = round_(out[k], g(n), axis, sign * math.radians(deg), ease(-0.8, 0.8, d))
    return out


# ---------------------------------------------------------------- the clothes, cut about him as he was born

def around(p, c, u, v, n, loose=0.0):
    """How far a body's surface stands from a line, every way round: the widest of what lies in each direction, so that cloth goes straight over its hollows."""
    d = p - c; x, y = d @ u, d @ v; a = np.linspace(0, 2 * math.pi, n, False)
    if len(p) < 4: return np.full(n, 6.0)
    pts = np.stack([x, y], 1); m = pts.mean(0); far = np.array([((pts - m) @ [math.cos(t), math.sin(t)]).max() for t in a])      # the support of it, which is what a stretched band would touch
    ring = np.array([m + far[i] * np.array([math.cos(a[i]), math.sin(a[i])]) for i in range(n)]); w = np.array([1, 4, 6, 4, 1]) / 16; far = sum(w[k] * np.roll(far, k - 2) for k in range(5)); return m, far


def tube(points, line, n, out, folds, seed, long=2.0, turns=5.0, neck=None):
    """A garment about a line of places: at each a ring as wide as what is there of him, let out by `out` (a number or one for each place) and thrown into folds."""
    line = np.asarray(line, float); rows, rng = [], seed * 7.31
    way = np.gradient(line, axis=0); way /= np.linalg.norm(way, axis=1)[:, None]; fwd = np.array([0, -1.0, 0]); got = []
    for i, c in enumerate(line):
        d = way[i]; u = np.cross(d, fwd); u /= np.linalg.norm(u); v = np.cross(u, d); h = (points - c) @ d; near = points[abs(h) < 2.2]; near = near[np.linalg.norm(near - c, axis=1) < 34]; got.append((c, u, v, around(near, c, u, v, n) if len(near) > 6 else None))
    last = next(g[3] for g in got if g[3] is not None); far, mid = [], []
    for g in got: last = g[3] if g[3] is not None else last; mid.append(last[0]); far.append(last[1])
    far, mid = np.array(far), np.array(mid)
    for _ in range(3): far[1:-1] = (far[:-2] + 2 * far[1:-1] + far[2:]) / 4; mid[1:-1] = (mid[:-2] + 2 * mid[1:-1] + mid[2:]) / 4
    if neck is not None:                                                       # from the points of his shoulders cloth slopes up to his neck, as the arms that were left out would have it
        lo, hi = neck; k = np.clip((line[:, 2] - lo) / (hi - lo), 0, 1); at = int(np.argmin(abs(line[:, 2] - lo))); k = (k ** 1.1)[:, None]; far = np.where(k > 0, far[at] * (1 - k) + 8.0 * k, far); mid = np.where(k > 0, mid[at] * (1 - k) + mid * k, mid)
    out = np.broadcast_to(np.asarray(out, float), (len(line),)); folds = np.broadcast_to(np.asarray(folds, float), (len(line),)); a = np.linspace(0, 2 * math.pi, n, False); V = []
    for i, (c, u, v, _) in enumerate(got):
        r = far[i] + out[i] + folds[i] * np.array([mnoise.noise((math.cos(t) * turns * 0.5, math.sin(t) * turns * 0.5, i / long * 0.28 + rng)) + 0.5 * mnoise.noise((math.cos(t) * turns, math.sin(t) * turns, i / long * 0.7 + rng + 9)) for t in a])
        V.append(c + (mid[i][0] + r * np.cos(a))[:, None] * u + (mid[i][1] + r * np.sin(a))[:, None] * v)
    V = np.concatenate(V); m = len(line); f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(m - 1) for i in range(n)]; return V, f


def along(a, b, n): return [np.asarray(a) + (np.asarray(b) - np.asarray(a)) * i / (n - 1) for i in range(n)]


def hat_of(kind, body):
    """What he has on his head: `breton` broad and low, `round`, `cocked`, a knitted `cap`, or a woman's white `coif`."""
    head = body.face[0]; top = body.top; near = head[(head[:, 2] > top - 9)]; mid = np.array([0, (near[:, 1].min() + near[:, 1].max()) / 2, top - 2.0]); n = 44
    prof = {"breton": [(0.1, 7.0), (6.6, 6.8), (8.6, 5.6), (9.5, 0.4), (10.0, -4.2), (17.5, -4.6), (21.5, -3.4), (21.9, -4.0), (10.2, -5.4)], "round": [(0.1, 8.6), (7.4, 8.4), (8.9, 7.2), (9.5, 0.6), (10.0, -4.4), (15.6, -3.8), (15.9, -4.4), (10.0, -5.6)], "cocked": [(0.1, 7.0), (6.8, 6.6), (9.2, 4.4), (10.0, -4.0), (10.6, -4.8)],
            "cap": [(0.1, 5.0), (3.6, 4.6), (7.4, 2.0), (9.8, -2.4), (10.5, -5.4), (10.9, -5.6), (10.8, -8.2), (9.8, -8.2)], "coif": [(0.1, 4.4), (4.4, 3.8), (8.2, 1.4), (10.4, -2.8), (11.0, -7.0), (11.4, -12.0), (10.2, -12.0)]}[kind]; v = []
    for r, z in prof:
        for i in range(n):
            t = 2 * math.pi * i / n; x, y = r * 0.90 * math.cos(t), r * 1.10 * math.sin(t); lift = 0.0
            if r > 11 and kind in ("breton", "round"): lift = (0.07 if kind == "round" else 0.045) * r * math.cos(2 * t) + (0.8 * mnoise.noise((math.cos(t), math.sin(t), 3.0)) if kind == "breton" else 0)
            if kind == "coif" and z < -4: front = max(0.0, -math.sin(t)) ** 0.5; lift = (max(z, -4.6) - z) * front; y += 1.2 * (1 - front)
            v.append((x, y, z + lift))
    if kind == "cocked":                                                        # the brim turned up before and behind, its corners over his ears
        for r, z in ((11.4, -4.6), (12.6, 1.0), (12.2, 6.5)):
            for i in range(n): t = 2 * math.pi * i / n; c = abs(math.cos(t)); v.append(((r + 9.0 * c ** 5 * (0.3 + 0.7 * (z > -4))) * math.cos(t), (r - 0.6) * math.sin(t) * 0.92, z - (3.4 * c ** 4 if z > 0 else 0)))
        prof = prof + [0] * 3
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(prof) - 1) for i in range(n)]; return np.array(v) * 1.0 + mid, f


def dressed(who, wear, seed=0):
    """His skin and clothes as he was born: a list of (what, part, points, faces). `wear` names what he has on."""
    b = Body.of(who); j = b.j; skin, sf = b.skin; head, hf = b.face; out = []; arms = {s: b.is_arm(skin, s) for s in "lr"}; body = skin[~arms["l"] & ~arms["r"]]; r = random.Random(seed); neck = j["neck_01"][2]; hip = j["thigh_l"][2]; gown = "gown" in wear
    bare = "shirt" in wear or "rolled" in wear; barefoot = "barefoot" in wear
    # his skin, where it shows
    v = skin
    for s in "lr": v = grip(b, v, s, 38)
    keep = np.zeros(len(skin), bool)
    for s in "lr":
        a, e, h = b.line("arm_" + s); d = (h - e) / np.linalg.norm(h - e); keep |= arms[s] & ((skin - e) @ d > (np.linalg.norm(h - e) - 5 if not bare else 2))
    low = j["foot_l"][2] + (4 if not barefoot else 30)
    if barefoot: keep |= skin[:, 2] < low
    f = sf[keep[sf].all(1)]; used, at = np.unique(f, return_inverse=True); out.append(("skin", "skin", v[used], at.reshape(-1, 3))); face = hf[head[hf][:, :, 2].min(1) > neck - 0.5]; used, at = np.unique(face, return_inverse=True); out.append(("skin", "head", head[used], at.reshape(-1, 3)))
    # his hair: what of his head is not his face, stood off it
    c = head[hf].mean(1); top = b.top; crown = ((c[:, 2] > top - 17) | ((c[:, 1] > 3.5) & (c[:, 2] > top - 22))) & ((c[:, 1] > -3.5 + 0.55 * (top - 6 - c[:, 2]).clip(0)) | (c[:, 2] > top - 4.5)); mid = np.array([0, head[head[:, 2] > top - 12][:, 1].mean(), top - 10])
    def stood(which, by, rough): used, at = np.unique(hf[which], return_inverse=True); h = head[used]; d = h - mid; d /= np.linalg.norm(d, axis=1)[:, None]; return h + d * (by + rough * np.sin(h[:, :1] * 3.1 + h[:, 2:] * 1.3)), at.reshape(-1, 3)
    if gown or "bald" not in wear: out.append(("hair", "head", *stood(crown, 1.4, 0.5)))
    if "beard" in wear: jaw = (c[:, 2] < top - 17.5) & (c[:, 2] > top - 25.5) & (c[:, 1] < 0.5); out.append(("hair", "head", *stood(jaw, 1.0, 0.6)))
    # the trunk: a jacket to the top of his thighs, a shirt to his waist, or a gown to the ground
    foot = {"jacket": hip - 13, "coat": hip - 40, "shirt": hip + 2, "gown": 2.0}; kind = next(k for k in ("gown", "coat", "jacket", "shirt") if k in wear); z0, z1 = foot[kind], neck + 1.0; n = 26 if kind != "gown" else 40; zs = np.linspace(z1, z0, n)
    line = [np.array([0, 0, z]) for z in zs]; h = np.linspace(0, 1, n); skirt = np.clip((hip + 6 - zs) / max(1, hip + 6 - z0), 0, 1); trunk = body[abs(body[:, 0]) < 21]
    if kind == "gown": waist = np.exp(-((zs - hip - 18) / 9) ** 2); loose = 1.6 + 18 * skirt ** 0.8 - 0.8 * waist; folds = 0.5 + 3.4 * skirt
    else: loose = (2.0 if kind != "shirt" else 1.8) + (3.0 if kind == "jacket" else 9.0 if kind == "coat" else 1.0) * skirt; folds = (1.0 if kind != "shirt" else 1.7) + 1.6 * skirt
    loose = np.where(zs > neck - 6, loose * 0.45, loose); q, g = tube(trunk, line, 56, loose, folds, seed + 1, turns=5.0 if kind != "gown" else 8.0, neck=(j["upperarm_l"][2] + 1.0, neck + 1.0)); out.append(("gown" if kind == "gown" else "shirt" if kind == "shirt" else "coat", "gown" if kind == "gown" else "trunk", q, g))
    for s in "lr":
        a, e, w = b.line("arm_" + s); d = (e - a) / np.linalg.norm(e - a); k = 0.50 if bare else 0.94; up = a - d * 5.5; line = along(up, e, 15) + along(e, e + (w - e) * k, 12)[1:]
        if bare: line = line[:15] + along(e, e + (w - e) * 0.10, 3)[1:]
        q, g = tube(skin[arms[s] | ((abs(skin - a).max(1) < 9) & (skin[:, 0] * SIDES[s] > 12))], line, 28, 1.5 if not bare else 2.0, 0.95 if not bare else 1.6, seed + 3 + SIDES[s], turns=4.0); out.append(("shirt" if kind == "shirt" else "gown" if kind == "gown" else "coat", "arm_" + s, q, g))
        if gown: continue
        t, kn, an = b.line("leg_" + s); leg = body[(body[:, 0] * SIDES[s] > -0.5) & (body[:, 2] < hip + 14)]; full = "breeches" in wear; end = kn[2] - (6 if full else 34); up = np.array([t[0] * 0.92, t[1] * 0.4, hip + 13]); line = along(up, kn, 20) + [x for x in along(kn, an, 16)[1:] if x[2] > end]; hs = np.array([x[2] for x in line])
        wide = 1.2 + (4.6 * np.exp(-((hs - (hip + kn[2]) / 2 + 6) / 24) ** 2) if full else 1.6 * ease(hip + 5, kn[2], hs)); high = ease(hip - 6, hip - 18, hs); wide = np.where(full & (hs < kn[2] - 3), 0.6, 0.4 + (wide - 0.4) * high); q, g = tube(leg, line, 36, wide, (0.3 + 2.1 * high) if full else 1.0, seed + 5 + SIDES[s], turns=6.0); out.append(("breeches", "leg_" + s, q, g))
        if not barefoot:
            line = along(kn, [an[0], an[1], an[2] - 1], 14); q, g = tube(body[(body[:, 0] * SIDES[s] > 0) & (body[:, 2] < kn[2] + 4) & (body[:, 1] < 12)], line, 24, 0.5, 0.35, seed + 8, turns=3.0); out.append(("stockings", "leg_" + s, q, g)); w = (skin[sf].mean(1)[:, 2] < an[2] + 1.5) & (skin[sf].mean(1)[:, 0] * SIDES[s] > 0)
            used, at = np.unique(sf[w], return_inverse=True); q = skin[used]; m = q.mean(0); d = q - np.array([m[0], m[1], an[2] - 1]); d /= np.linalg.norm(d, axis=1)[:, None]; q = q + d * 0.7; out.append(("shoes", "leg_" + s, q, at.reshape(-1, 3)))
    if "fleece" in wear:                                                        # the edge of a sheepskin worn inside out: about his neck and down his front
        q = np.array([(2.5, 0, neck - 1 - t * (neck - hip + 10)) for t in np.linspace(0, 1, 16)]); q[:, 1] = [trunk[(abs(trunk[:, 2] - p[2]) < 3) & (abs(trunk[:, 0] - p[0]) < 4)][:, 1].min(initial=-9.0) - 3.2 for p in q]; rolls = [(q, 1.0)]; t = np.linspace(-0.4, 2 * math.pi - 0.8, 26); m = j["neck_01"]; rolls.append((np.array([(m[0] + 8.6 * math.sin(a), m[1] + 1.0 - 8.4 * math.cos(a), neck + 0.6 + 1.6 * -math.cos(a)) for a in t]), 1.5))
        for q, fat in rolls: line, g = tube(np.concatenate([q + [dx, dy, 0] for dx in (-fat, 0, fat) for dy in (-fat, 0, fat)]), q, 12, 0.5, 1.1, seed + 11, turns=5.0); out.append(("fleece", "trunk", line, g))
    for w in wear:                                                              # a rag about a limb: bound:leg_l:0.6 is six tenths of the way down it
        if w.startswith("bound:"):
            _, limb, at_ = w.split(":")
            if limb == "head": hh = [np.array([0, mid[1], top - z]) for z in (4.0, 6.0, 8.0, 10.0)]; q, g = tube(head[head[:, 2] > top - 14], hh, 40, 1.9, 0.4, seed, turns=3.0); out.append(("rag", "head", q, g)); continue
            a, e, c_ = b.line(limb); t = float(at_) * 2; x, y = (a, e) if t <= 1 else (e, c_); t = t if t <= 1 else t - 1; d = (y - x) / np.linalg.norm(y - x); m = x + (y - x) * t; src = [q for n_, p_, q, _ in out if p_ == limb] + [body if limb.startswith("leg") else skin]; pts = np.concatenate(src); pts = pts[np.linalg.norm(pts - m, axis=1) < 16]; q, g = tube(pts, [m + d * h for h in np.linspace(-7, 7, 8)], 32, 0.6, 0.5, seed + 2, turns=4.0); out.append(("rag", limb, q, g))
    for w in wear:
        if w.startswith("hat:"): q, g = hat_of(w[4:], b); out.append(("coif" if w[4:] == "coif" else "hat", "head", q, g))
        if w == "cockade": t = np.linspace(0, 2 * math.pi, 14, False); q = np.array([(7.6, mid[1] - 8.2, top + 2.2)] + [(7.6 + 2.2 * math.cos(a) * 0.5, mid[1] - 8.4 + 2.2 * math.cos(a) * -0.5, top + 2.2 + 2.2 * math.sin(a)) for a in t]); out.append(("rag", "head", q, [(0, 1 + i, 1 + (i + 1) % 14) for i in range(14)]))
    return out


FLESH = (0.34, 0.19, 0.13)
_m, _cut, _set = {}, {}, {}


def stuff(what, color):
    key = (what, color)
    if key not in _m: _m[key] = plain(color, 0.6) if what == "skin" else plain(color, 0.88) if what == "hair" else plain(color, 0.5) if what in ("shoes",) else cloth(color, 420.0, 0.95, 0.15, 0.6)
    return _m[key]


def person(who, pose, at=(0, 0), turn=0.0, floor=0.0, wear=("jacket", "breeches", "hat:breton"), tone=None, seed=0, laid=None, tall=1.0, ground=True):
    """One of them. `at` is where he stands, `turn` as in shots/seated.py (he faces -Y at nought), `floor` how high the ground is; `ground=False`: `floor` is where his hips come. `laid`: he lies on his back (`back`) or side (`left`, `right`).
    Gives back his empty and his posture, whose `of(joint)` says where a hand came to."""
    tone = {"coat": (0.080, 0.058, 0.038), "breeches": (0.105, 0.088, 0.065), "stockings": (0.15, 0.13, 0.10), "shoes": (0.022, 0.017, 0.013), "hat": (0.014, 0.012, 0.011), "shirt": (0.36, 0.33, 0.27), "gown": (0.060, 0.060, 0.066), "coif": (0.50, 0.48, 0.42), "rag": (0.55, 0.52, 0.45), "fleece": (0.40, 0.35, 0.26), "hair": (0.045, 0.028, 0.017), "skin": FLESH, **(tone or {})}
    key = (who, tuple(wear), seed); _cut[key] = _cut.get(key) or dressed(who, wear, seed); body = Body.of(who); how = Posed(body, pose)
    lay = {None: np.eye(3), "back": np.array([[1, 0, 0], [0, 0, 1.0], [0, -1.0, 0]]), "left": np.array([[0, -1.0, 0], [0, 0, 1.0], [-1.0, 0, 0]]), "right": np.array([[0, 1.0, 0], [0, 0, 1.0], [1.0, 0, 0]])}[laid]; hips = body.j["pelvis"] * ([1, 1, 0] if not laid else [1, 1, 1])
    same = (key, repr(pose), laid, tall, tuple(sorted(tone.items())))                  # the same man in the same posture is made once, however many of him lie about
    if same not in _set:
        made, low = [], 1e9
        for what, part, v, f in _cut[key]:
            q = (how(v, part) - hips) @ lay.T * 0.01 * tall; low = min(low, q[:, 2].min()); me = bpy.data.meshes.new(what); me.from_pydata(q.tolist(), [], [list(map(int, t)) for t in f]); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.materials.append(stuff(what, tuple(tone[what]))); made.append((what, me))
        _set[same] = made, low
    made, low = _set[same]; down = -low if ground else -(0.0 if laid else float(body.j["pelvis"][2]) * 0.01 * tall); e = link(bpy.data.objects.new("person", None)); e.location, e.rotation_euler = (*at, floor + down), (0, 0, turn)
    for what, me in made:
        o = link(bpy.data.objects.new("person " + what, me)); o.parent = e
        if what in ("coat", "gown", "shirt", "breeches", "rag", "coif", "stockings"): s = o.modifiers.new("thick", "SOLIDIFY"); s.thickness, s.offset = 0.004, -1
    c, s_ = math.cos(turn), math.sin(turn)
    def place(joint): p = (how.of(joint) - hips) @ lay.T * 0.01 * tall; return Vector((at[0] + c * p[0] - s_ * p[1], at[1] + s_ * p[0] + c * p[1], floor + down + p[2]))
    return e, place
