"""The body the men on deck are made from (docs/design/the-naval-view.md, "The people"): MakeHuman's base mesh and shapes, released as CC0
(https://github.com/makehumancommunity/makehuman, LICENSE.ASSETS.md), read here without MakeHuman itself, with its many bones gathered into
the few this page moves. In metres; x the way he faces, y to his left, z up; his soles at 0."""
import json
import os
import numpy as np

SRC = os.path.join(os.path.dirname(__file__), "..", "raw", "mh")
TALL = 1.70

# The bones, each with its parent, the MakeHuman joint at its head, and the MakeHuman bones it gathers.
SIDE = {"L": ".L", "R": ".R"}
BONES = [("root", None, "root____head", ["root", "pelvis.L", "pelvis.R", "spine05"]),
         ("spine", "root", "spine04____head", ["spine04", "spine03"]),
         ("chest", "spine", "spine02____head", ["spine02", "spine01", "breast.L", "breast.R", "clavicle.L", "clavicle.R", "shoulder01.L", "shoulder01.R"]),
         ("neck", "chest", "neck01____head", ["neck01", "neck02"]),
         ("head", "neck", "neck03____head", ["*"])]
for s, e in SIDE.items():
    BONES += [("uarm" + s, "chest", "upperarm01%s____head" % e, ["upperarm01" + e, "upperarm02" + e]),
              ("farm" + s, "uarm" + s, "lowerarm01%s____head" % e, ["lowerarm01" + e, "lowerarm02" + e]),
              ("hand" + s, "farm" + s, "wrist%s____head" % e, ["wrist" + e] + ["metacarpal%d%s" % (i, e) for i in range(1, 5)] + ["finger1-1" + e]),
              ("fing" + s, "hand" + s, "finger3-1%s____head" % e, ["finger%d-1%s" % (i, e) for i in range(2, 6)]),
              ("tips" + s, "fing" + s, "finger3-2%s____head" % e, ["finger%d-%d%s" % (i, k, e) for i in range(2, 6) for k in (2, 3)]),
              ("thum" + s, "hand" + s, "finger1-2%s____head" % e, ["finger1-2" + e, "finger1-3" + e]),
              ("thig" + s, "root", "upperleg01%s____head" % e, ["upperleg01" + e, "upperleg02" + e]),
              ("shin" + s, "thig" + s, "lowerleg01%s____head" % e, ["lowerleg01" + e, "lowerleg02" + e]),
              ("foot" + s, "shin" + s, "foot%s____head" % e, ["foot" + e] + ["toe%d-%d%s" % (i, k, e) for i in range(1, 6) for k in (1, 2, 3)])]
NAMES = [b[0] for b in BONES]
PARENT = [NAMES.index(b[1]) if b[1] else -1 for b in BONES]


def _obj():
    V, F, g = [], {}, None
    for l in open(os.path.join(SRC, "base.obj")):
        if l.startswith("v "): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith("g "): g = l[2:].strip()
        elif l.startswith("f "): F.setdefault(g, []).append([int(x.split("/")[0]) - 1 for x in l.split()[1:]])
    return np.array(V), F


def _shape(name, n):
    d = np.zeros((n, 3))
    for l in open(os.path.join(SRC, name + ".target")):
        if l[0] != "#" and l.strip():
            a = l.split(); d[int(a[0])] = [float(x) for x in a[1:4]]
    return d


class Body:
    def __init__(self):
        V, self.faces = _obj()
        n = len(V)
        skel, wts = json.load(open(os.path.join(SRC, "default.mhskel"))), json.load(open(os.path.join(SRC, "default_weights.mhw")))["weights"]
        W = np.zeros((n, len(BONES)))
        own = {m: i for i, b in enumerate(BONES) for m in b[3]}
        for m, vw in wts.items():
            i = own.get(m, NAMES.index("head"))
            for v, w in vw: W[v, i] += w
        s = W.sum(1); bare = s < 1e-6; W[~bare] /= s[~bare][:, None]
        self.W, self.bare = W, bare
        man = _shape("caucasian-male-young", n)
        base = V + man
        self.k = TALL / np.ptp(base[:13380, 1]); self.floor = base[:13380, 1].min()
        self.raw, self.man, self.n, self.skel = V, man, n, skel
        self.V = self.place(base)
        self.joints = np.array([self.V[skel["joints"][b[2]]].mean(0) for b in BONES])

    def place(self, M):
        return np.stack([M[:, 2], M[:, 0], M[:, 1] - self.floor], 1) * self.k

    def face(self, shapes):
        """The body with another man's head on it: the shapes tell on the head only, and fade out down the neck."""
        d = sum(w * _shape(s, self.n) for s, w in shapes.items()) - self.man * sum(w for s, w in shapes.items() if "male" in s)
        z = self.V[:, 2]; j = self.joints[NAMES.index("neck")]
        on = np.clip((z - j[2] - 0.02) / 0.08, 0, 1) * (np.hypot(self.V[:, 0] - j[0], self.V[:, 1]) < 0.16)
        # His head's place stays: only its form changes.
        P = self.V + on[:, None] * np.stack([d[:, 2], d[:, 0], d[:, 1]], 1) * self.k
        h = np.arange(self.n) < 13380; m = h & (on > 0.99)
        P[on > 0] -= ((P[m].mean(0) - self.V[m].mean(0)) * on[on > 0][:, None]) * np.array([1, 1, 1])
        return P

    def of(self, bones):
        return self.W[:, [NAMES.index(b) for b in bones]].sum(1)
