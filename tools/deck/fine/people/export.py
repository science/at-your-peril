"""Makes the men's things and writes them for the page: people.bin and people.json (docs/design/the-naval-view.md, "The people").

    blender -b --factory-startup -P tools/deck/fine/people/export.py -- tools/deck/public/people
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wardrobe import *  # noqa

OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); W = made()
# Triangles for each at three distances: by his side, along the deck, and far off.
MANY = {"head": (2600, 700, 160), "hands": (1500, 260, 60), "feet": (1000, 200, 60), "shoes": (700, 160, 50), "coat": (3600, 900, 220), "redcoat": (3600, 900, 220), "jacket": (3000, 760, 190), "shirt": (3000, 760, 190), "rolled": (2800, 700, 180),
        "waistcoat": (1800, 420, 110), "vest": (1100, 240, 60), "linen": (500, 130, 30), "front": (500, 130, 30), "trousers": (2000, 460, 120), "petticoat": (2000, 460, 120), "breeches": (1800, 400, 110), "gaiters": (1800, 400, 110)}
OTHER = (1400, 320, 80); OTHERS = ("cocked", "foreaft", "shoes", "musket", "telescope")
BODY = V0[u_]; BF = [[m_[v] for v in f] for f in FULL]
dirs = []
for i in range(40): a = i * 2.39996; z = 1 - (i + 0.5) / 40; dirs.append((np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z))
dirs = np.array(dirs)


def shade(P, N, trees, reach=0.22):
    """How open to the sky each point is, 0 to 1."""
    out = np.zeros(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        t = norm(np.cross(n, [0.3, 0.9, 0.31])); D = dirs[:, :1] * t + dirs[:, 1:2] * np.cross(n, t) + dirs[:, 2:] * n; o = Vector(p + n * 0.004); k = 0
        for d in D: k += any(tr.ray_cast(o, Vector(d), reach)[0] is not None for tr in trees)
        out[i] = 1 - k / len(D)
    return out


faces = {}
blob, index, bodytree = bytearray(), {}, BVHTree.FromPolygons([tuple(p) for p in BODY], BF)
for name, q in W.items():
    kind = "head" if name.startswith("head") else name; full = q; Nf = normals(full.V, full.F); tr = BVHTree.FromPolygons([tuple(p) for p in full.V], full.F)
    skin = kind in ("head", "hands", "feet", "musket", "telescope"); ao = shade(full.V, Nf, [tr] if skin else [tr, bodytree]) if len(full.V) < 9000 else np.ones(len(full.V))
    near = KDTree(len(full.V)); [near.insert(Vector(p), i) for i, p in enumerate(full.V)]; near.balance(); fmat = {}
    levels = []
    if kind == "head":      # where his eyes, his nose and his chin are, for the page to draw brows, lips and beard by
        e = np.unique([i for f, m in zip(full.F, full.mat) if m == EYE for i in f]); E = full.V[e]; E = E[E[:, 1] > 0]; fr = full.V[(np.abs(full.V[:, 1]) < 0.012) & (full.V[:, 2] > HEAD[2] - 0.02)]; nose = fr[fr[:, 0].argmax()]
        faces[name] = [round(float(x), 4) for x in (E[:, 0].max(), (E[:, 2].max() + E[:, 2].min()) / 2, (E[:, 1].max() + E[:, 1].min()) / 2, nose[2])]
    for faces_ in MANY.get(kind, OTHER):
        P, F, M = [], [], []
        for m in np.unique(full.mat):       # each stuff thinned by itself, so that no edge between two is lost
            sub = [f for f, k in zip(full.F, full.mat) if k == m]; A, G, _ = cut(full.V, sub, np.ones(len(full.V), bool)); share = max(12, int(faces_ * sum(len(f) - 2 for f in sub) / sum(len(f) - 2 for f in full.F)))
            if m == BRASS and faces_ < 400 and kind not in OTHERS: continue
            if m == EYE: share = max(share, 60 if faces_ > 2000 else 16)
            A, G = fewer(A, G, share); n = len(P); P += list(A); F += [[i + n for i in f] for f in G]; M += [m] * len(A)
        P = np.array(P); T = [(f[0], f[i], f[i + 1]) for f in F for i in range(1, len(f) - 1)]; own = np.array([near.find(Vector(p))[1] for p in P]); N = Nf[own]; a = ao[own]
        # On bones: the four that hold it most.
        w = full.W[own]; o = np.argsort(-w, 1)[:, :4]; h = np.take_along_axis(w, o, 1); h /= h.sum(1, keepdims=True); hb = np.round(h * 255).astype(int); hb[:, 0] += 255 - hb.sum(1)
        # In the page's axes: x forward, y up, z to his right.
        xyz = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); nn = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1); n = len(P)
        rec = np.zeros(n, dtype=[("p", "<i2", 3), ("n", "i1", 3), ("m", "u1"), ("b", "u1", 4), ("w", "u1", 4), ("a", "u1"), ("_", "u1")])
        rec["p"] = np.round(xyz * 16000).clip(-32767, 32767); rec["n"] = np.round(nn * 127); rec["m"] = M; rec["b"] = o; rec["w"] = hb; rec["a"] = np.round(a * 255)
        at = len(blob); blob += rec.tobytes(); it = len(blob); blob += np.array(T, dtype="<u2").tobytes(); blob += b"\0" * (-len(blob) % 4); levels.append([at, n, it, len(T) * 3])
    index[name] = levels; print(name, [(l[1], l[3] // 3) for l in levels])
open(os.path.join(OUT, "people.bin"), "wb").write(blob)
json.dump({"stride": 20, "bones": [{"name": n, "parent": p, "at": [round(float(j[0]), 4), round(float(j[2]), 4), round(float(-j[1]), 4)]} for n, p, j in zip(NAMES, PARENT, JO)], "crown": [float(CROWN[0]), float(CROWN[2])], "faces": faces, "pieces": index}, open(os.path.join(OUT, "people.json"), "w"), separators=(",", ":"))
print("bytes", len(blob))
