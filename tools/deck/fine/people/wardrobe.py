"""The clothes, heads and hats, piece by piece (docs/design/the-naval-view.md, "The people"). After what is said of sea dress in the 1790s: no
uniform for seamen (short jackets, checked or white shirts, long loose trousers, round hats tarred or of straw, knitted caps, a neckerchief,
the hair long and tied); blue coats with white facings for officers, worn with white breeches and a cocked hat; marines in red with white belts."""
from tailor import *  # noqa: F401,F403
import tailor

b = Body()
V0, JO = hang(b, b.V)
TI = b.faces["helper-tights"]
OF = {n: b.of([n]) for n in NAMES}
ARM = b.of([n for n in NAMES if n[:4] in ("uarm", "farm", "hand", "fing", "tips", "thum")])
LEG = b.of([n for n in NAMES if n[:4] in ("thig", "shin", "foot")])
WRIST = {s: JO[J("hand" + s)] for s in "LR"}
ELBOW = {s: JO[J("farm" + s)] for s in "LR"}
SHOULDER = {s: JO[J("uarm" + s)] for s in "LR"}
Z = V0[:, 2]


def arm_at(P):
    """How far down the arm a point lies (0 shoulder, 1 elbow, 2 wrist), and its place on the arm's middle line."""
    out, mid = np.zeros(len(P)), np.zeros((len(P), 3))
    for i, p in enumerate(P):
        s = "L" if p[1] > 0 else "R"; best = 9
        for k, (a, c) in enumerate(((SHOULDER[s], ELBOW[s]), (ELBOW[s], WRIST[s]))):
            t = np.clip((p - a) @ (c - a) / ((c - a) @ (c - a)), -0.3 if k == 0 else 0, 1 if k == 0 else 1.25); q = a + t * (c - a); d = np.linalg.norm(p - q)
            if d < best: best = d; out[i] = k + t; mid[i] = q
    return out, mid


def leg_mid(P):
    m = np.zeros((len(P), 3))
    for i, p in enumerate(P):
        s = "L" if p[1] > 0 else "R"; h, k, f = (JO[J(n + s)] for n in ("thig", "shin", "foot")); a, c = (h, k) if p[2] > k[2] else (k, f)
        t = (p[2] - a[2]) / (c[2] - a[2]); m[i] = a + t * (c - a)
    return m


def loosen(P, mid, r, on):
    """Out to at least `r` from the middle line, by `on`."""
    d = P - mid; d -= 0; l = np.linalg.norm(d, axis=1); w = np.maximum(l, r) / np.maximum(l, 1e-4); return P + (d * (w - 1)[:, None]) * on[:, None]


bpy.ops.wm.read_factory_settings(use_empty=True)
FULL = [f for f in b.faces["body"]]
u_ = np.unique(np.concatenate([np.array(f) for f in FULL])); m_ = {v: i for i, v in enumerate(u_)}
WALL = to_blender("wall", V0[u_], [[m_[v] for v in f] for f in FULL])
NT = normals(V0, TI)
# What a coat hangs on: the man in his waistcoat.
_n = normals(V0[u_], [[m_[v] for v in f] for f in FULL]); _t = (0.017 + 0.013 * ease(1.08, 1.00, Z[u_])) * (ARM[u_] < 0.35) * ease(0.76, 0.86, Z[u_]) * ease(1.50, 1.44, Z[u_])
CLAD = to_blender("clad", V0[u_] + _n * _t[:, None], [[m_[v] for v in f] for f in FULL])


def suit(keep, off):
    P, F, u = cut(V0, TI, keep); return P + NT[u] * off(P, u)[:, None], F, u


def sleeve(P, u, k, cuff):
    """Sleeves let out: `k` the least radius at the elbow, gathered to `cuff` at the wrist."""
    s, mid = arm_at(P); r = np.interp(s, [0, 0.35, 1, 1.75, 1.95, 2.2], [0, k * 1.02, k, k * 0.92, cuff, cuff]); return loosen(P, mid, r, ease(0.45, 0.9, ARM[u]) * ease(0.1, 0.5, s))


def finish(P, F, mat, W=None):
    return Piece(P, F, mat, holds(P, V0[u_], b.W[u_]) if W is None else W)


def hung(P, F, mat):
    """A coat's hold on the man: its skirts, reached from its back without passing down a sleeve, go with his back and hips and never with his arms."""
    W = holds(P, V0[u_], b.W[u_]); arms = [J(n) for n in NAMES if n[:4] in ("uarm", "farm", "hand", "fing", "tips", "thum")]
    _, mid = arm_at(P); wall = (P[:, 2] < 1.33) & (P[:, 2] > 1.17) & (np.linalg.norm(P - mid, axis=1) < 0.095) & (np.abs(P[:, 1]) > 0.13); near = [set() for _ in P]
    for f in F:
        for i in range(len(f)): near[f[i]].add(f[i - 1]); near[f[i - 1]].add(f[i])
    seen = np.zeros(len(P), bool); go = [int(np.argmin(np.abs(P[:, 2] - 1.12) + np.abs(P[:, 1]) + (P[:, 0] > 0) * 9))]; seen[go[0]] = True
    while go:
        for j in near[go.pop()]:
            if not seen[j] and not wall[j]: seen[j] = True; go.append(j)
    skirt = seen & (P[:, 2] < 1.19); trunk = u_[ARM[u_] < 0.05]; W[skirt] = holds(P[skirt], V0[trunk], b.W[trunk]); W[np.ix_(skirt, arms)] = 0; W[skirt] /= W[skirt].sum(1, keepdims=True); print("skirt", skirt.sum(), "of", len(P)); return Piece(P, F, mat, W)


def sleeved(P, F):
    """Which points of a garment are its sleeves. Not by the nearest skin: his arms hang by his sides, and the shirt at his waist is nearer to his elbow than to
    his ribs. Below the hollow of his arm a sleeve is a part of the cloth by itself, going round the arm."""
    a = holds(P, V0[u_], b.W[u_])[:, [J(n) for n in NAMES if n[:4] in ("uarm", "farm", "hand")]].sum(1) > 0.5; low = P[:, 2] < 1.24; near = [[] for _ in P]
    for f in F:
        for i in range(len(f)): near[f[i]].append(f[i - 1]); near[f[i - 1]].append(f[i])
    _, mid = arm_at(P); out = np.where(low, False, a); seen = np.zeros(len(P), bool)
    for g in np.flatnonzero(low):
        if seen[g]: continue
        seen[g] = True; part = [g]
        for k in part:
            for j in near[k]:
                if low[j] and not seen[j]: seen[j] = True; part.append(j)
        d = P[part] - mid[part]
        if np.linalg.norm(d, axis=1).max() < 0.17 and d[:, 1].min() < -0.02 and d[:, 1].max() > 0.02: out[part] = True
    print("sleeves", out.sum(), "of", len(P), "and not", (a & ~out).sum()); return out


def shirt():
    P, F, u = suit(((ARM > 0.5) | (Z > 0.90)) & (LEG < 0.62), lambda P, u: 0.012 + 0.022 * ease(1.30, 1.08, P[:, 2]) * ease(0.965, 1.05, P[:, 2]) * (ARM[u] < 0.5))
    P = sleeve(P, u, 0.074, 0.036); P, F, k = opened(P, F, lambda z: np.interp(z, [1.30, 1.32, 1.44, 1.5], [0, 0.014, 0.040, 0.050])); P, F = collar(P, F, 0.017, 0.022); P, F = finer(P, F)
    s, _ = arm_at(P); armed = sleeved(P, F)
    pin = np.where(armed, ease(1.88, 1.98, s), 0); pin = np.maximum(pin, ease(0.99, 0.965, P[:, 2]) * ~armed); pin = np.maximum(pin, ease(1.435, 1.46, P[:, 2]))
    P, F = drape("shirt", P, F, [WALL], pin, grow=0.07, bend=0.05, mass=0.15, stiff=8); return finish(P, F, SHIRT)


def rolled(sh):
    """The same shirt with its sleeves rolled above the elbow."""
    s, mid = arm_at(sh.V); armed = sleeved(sh.V, sh.F)
    keep = ~armed | (s < 0.84); P, F, u = cut(sh.V, sh.F, keep); P = P.copy(); W = sh.W[u].copy()
    for sd in "LR": W[:, J("uarm" + sd)] += W[:, J("farm" + sd)] + W[:, J("hand" + sd)]; W[:, J("farm" + sd)] = W[:, J("hand" + sd)] = 0    # rolled above the elbow, it does not bend with it
    out = Piece(P, F, SHIRT, W)
    for sd in "LR":
        a = SHOULDER[sd] + (ELBOW[sd] - SHOULDER[sd]) * 0.77; d = norm(ELBOW[sd] - SHOULDER[sd]); pts = [a + d * t for t in (0, 0.010, 0.028, 0.045, 0.055, 0.05)]
        T, G = tube(pts, [0.060, 0.0715, 0.0725, 0.0705, 0.064, 0.044], 18, cap=False); out += Piece(T, G, SHIRT).held(("uarm" + sd, 1))
    return out


def trousers(wide=0.090, hem=0.096, stop=0.135):
    P, F, u = suit((Z < 1.005) & (Z > 0.055) & (ARM < 0.3), lambda P, u: 0.011 + 0.013 * ease(0.92, 0.965, P[:, 2])); m = leg_mid(P); z = P[:, 2]
    r = np.interp(z, [0.05, 0.45, 0.72, 0.84, 0.95], [hem, wide, wide * 0.98, 0.05, 0.0]); c = loosen(P, m, r, ease(0.86, 0.76, z)); P = c
    P[:, 2] = np.where(P[:, 2] < stop, stop - (stop - P[:, 2]) * 0.05, P[:, 2]); s = np.sign(P[:, 1]); P[:, 1] = s * np.maximum(np.abs(P[:, 1]), 0.006 * ease(0.86, 0.80, P[:, 2]))
    P, F = finer(P, F); pin = ease(0.955, 0.985, P[:, 2]); P, F = drape("trousers", P, F, [WALL], pin, grow=0.045, bend=0.4, mass=0.3, stiff=12); return finish(P, F, LEGS)


def petticoat():
    """A seaman's petticoat breeches: wide as a kilt, to below the knee, over bare or stockinged legs."""
    return trousers(0.125, 0.150, 0.40)


def breeches(hose=HOSE):
    P, F, u = suit((Z < 1.005) & (ARM < 0.3) & (Z > 0.075), lambda P, u: np.where(P[:, 2] > 0.44, 0.0075, 0.003)); P, F = finer(P, F)
    near = np.abs(P[:, 2] - 0.445) < 0.011; P[near, 2] = 0.445; mid = np.array([P[f, 2].mean() for f in F]); return finish(P, F, np.where(mid > 0.445, LEGS, hose))


def shoes():
    P, F, u = suit(Z < 0.125, lambda P, u: 0.006 + 0 * P[:, 2]); P, F = finer(P, F); P[:, 2] = np.maximum(P[:, 2], 0.0); out = finish(P, F, SHOE)
    for s, e in (("L", 1), ("R", -1)):
        q = P[P[:, 1] * e > 0]; top = q[np.abs(q[:, 0] - (q[:, 0].min() + 0.62 * np.ptp(q[:, 0]))) < 0.012]; t = top[top[:, 2].argmax()]
        B, G = tube([t + np.array([0, dy, dz]) for dy, dz in ((-0.017, -0.004), (0.017, -0.004))], 0.012, 4); out += Piece(B, G, BRASS).held(("foot" + s, 1))
    return out


def feet(face):
    P, F, u = cut(face, b.faces["body"], Z < 0.50); return Piece(P, F, SKIN, b.W[u])


def hands():
    P, F, u = cut(V0, b.faces["body"], ARM > 0.6); s, _ = arm_at(P); keep = np.zeros(len(V0), bool); keep[u] = s > 0.55
    P, F, u = cut(V0, b.faces["body"], keep); return Piece(P, F, SKIN, b.W[u])


def opened(P, F, half):
    """Slit down the front: `half(z)` how far from the middle the edge stands."""
    keep = ~((np.abs(P[:, 1]) < half(P[:, 2])) & (P[:, 0] > 0.02)); return cut(P, F, keep)


def collar(P, F, rise, lean, at=1.44):
    """A collar stood up on the neck's edge."""
    lo = max(rings(P, F), key=lambda l: P[l, 2].max()); hi = [i for i in lo if P[i, 2] > at]
    k = next((i for i in range(len(lo)) if lo[i] in hi and lo[i - 1] not in hi), 0); lo = [i for i in lo[k:] + lo[:k] if i in hi]; c = P[lo].mean(0); n = len(P); d = P[lo] - c; d[:, 2] = 0; d = norm(d)
    a = P[lo] + d * lean * 0.5 + [0, 0, rise * 0.6]; e = P[lo] + d * lean + [0, 0, rise]; g = P[lo] + d * (lean + 0.012) + [0, 0, rise * 0.45]; m = len(lo)
    P = np.concatenate([P, a, e, g]); R = [lo] + [list(range(n + i * m, n + (i + 1) * m)) for i in range(3)]
    return P, F + [[R[i][j + 1], R[i][j], R[i + 1][j], R[i + 1][j + 1]] for i in range(3) for j in range(m - 1)]


def buttons(P, F, zs, at, r=0.0085, mat=BRASS, W=None):
    t = BVHTree.FromPolygons([tuple(p) for p in P], F); out = None
    for z in zs:
        for y in at(z):
            h = t.ray_cast(Vector((0.6, y, z)), Vector((-1, 0, 0)))
            if h[0] is None or h[0][0] < 0.03: continue
            B, G = ball(np.array(h[0]) + np.array(h[1]) * 0.001, r, 4, 6, (0.6, 1, 1)); q = Piece(B, G, mat, holds(np.array([h[0]]), P, W).repeat(len(B), 0)); out = q if out is None else out + q
    return out


def along(P, inset):
    """Places for buttons a little in from the front edges, wherever the cloth has settled."""
    def at(z):
        out = []
        for e in (1, -1):
            y = P[(np.abs(P[:, 2] - z) < 0.014) & (P[:, 0] > 0.03) & (P[:, 1] * e > 0) & (np.abs(P[:, 1]) < 0.17), 1] * e
            if len(y): out.append(e * (y.min() + inset))
        return out
    return at


def jacket():
    P, F, u = suit(((ARM > 0.5) | (Z > 0.885)) & (LEG < 0.75), lambda P, u: 0.027 + 0.020 * ease(1.25, 0.98, P[:, 2]) * (ARM[u] < 0.5))
    P = sleeve(P, u, 0.071, 0.047); P, F, k = opened(P, F, lambda z: np.interp(z, [0.88, 1.1, 1.36, 1.5], [0.055, 0.042, 0.040, 0.045])); P, F = collar(P, F, 0.026, 0.006)
    P, F = finer(P, F); pin = np.maximum(ease(1.43, 1.46, P[:, 2]), 0.0); s, _ = arm_at(P); pin = np.maximum(pin, 0.5 * ease(1.9, 2.0, s) * (np.abs(P[:, 1]) > 0.2))
    P, F = drape("jacket", P, F, [CLAD], pin, grow=0.03, bend=2.5, mass=0.4, stiff=25); o = hung(P, F, TOP)
    q = buttons(P, F, np.arange(0.96, 1.36, 0.058), along(P, 0.024), W=o.W); return o + q


def waistcoat(under=False):
    o_ = (0.008, 0.020) if under else (0.023, 0.014); front = V0[:, 0] > (-0.02 if under else -9)
    P, F, u = suit((Z > 0.90) & (ARM < (0.30 if under else 0.42)) & (LEG < 0.62) & (Z < 1.475) & front, lambda P, u: o_[0] + o_[1] * ease(1.25, 1.0, P[:, 2])); P, F, k = opened(P, F, lambda z: np.interp(z, [0.9, 1.26, 1.44, 1.5], [0.0, 0.0, 0.060, 0.075]))
    P, F = finer(P, F); o = finish(P, F, VEST); return o + buttons(P, F, np.arange(0.95, 1.27, 0.047), lambda z: [0.0], 0.0075, W=o.W)


def linen(open_=True):
    """What shows of the shirt in the opening of a waistcoat or a coat."""
    P, F, u = suit((Z > 1.12) & (ARM < 0.3) & (Z < 1.485) & (V0[:, 0] > -0.02), lambda P, u: 0.0045 + 0 * P[:, 2])
    if open_: P, F, k = opened(P, F, lambda z: np.interp(z, [1.33, 1.35, 1.44, 1.5], [0, 0.012, 0.035, 0.045]))
    P, F = finer(P, F); return finish(P, F, SHIRT)


def coat(tails=0.50, back=False):
    """An officer's or a marine's coat: buttoned back from the chest, cut away over the hips, its tails to the knee behind."""
    P, F, u = suit(((ARM > 0.5) | (Z > 0.93)) & (LEG < 0.7), lambda P, u: 0.027 + 0.014 * ease(1.2, 1.0, P[:, 2]) * (ARM[u] < 0.5)); P = sleeve(P, u, 0.066, 0.050)
    s, mid = arm_at(P); cuffed = (ARM[u] > 0.5) & (s > 1.62); P = np.where(cuffed[:, None], P + norm(P - mid) * 0.010, P)
    P, F, k = opened(P, F, lambda z: np.interp(z, [0.92, 1.12, 1.30, 1.42, 1.5], [0.105, 0.085, 0.048, 0.045, 0.045])); P, F = collar(P, F, 0.040, 0.004)
    lo = max((l for l in rings(P, F)), key=lambda l: (P[l, 2] < 0.97).sum()); lo = [i for i in lo if P[i, 2] < 0.985 and abs(P[i, 1]) < 0.25]
    a = np.arctan2(P[lo, 1], -P[lo, 0] - 0.02); o = np.argsort(a); lo = [lo[i] for i in o]; a = a[o]; n = len(lo); z0 = P[lo, 2].copy(); rad = np.hypot(P[lo, 0] + 0.02, P[lo, 1]); prev = lo; N = 11
    for i in range(1, N + 1):
        t = i / N; z = z0 + (tails - z0) * t; k_ = 1 - 0.50 * t ** 0.7; aa = a * k_; r = np.maximum(rad, 0.135 + 0.045 * np.abs(np.sin(aa))) + 0.012 + 0.055 * t; Q = np.stack([-0.02 - r * np.cos(aa), r * np.sin(aa), z], 1)
        m = len(P); P = np.concatenate([P, Q]); new = list(range(m, m + n)); F = F + [[prev[j], prev[j + 1], new[j + 1], new[j]] for j in range(n - 1)]; prev = new
    # Every face the same way out.
    c = np.array([-0.02, 0]); F = [f if (np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]])[:2] @ (P[f].mean(0)[:2] - c) > 0 or P[f, 2].mean() > 0.955) else f[::-1] for f in F]
    P, F = finer(P, F); s, _ = arm_at(P); pin = np.maximum(ease(1.40, 1.45, P[:, 2]), 0.6 * ease(1.9, 2.0, s) * (np.abs(P[:, 1]) > 0.2) * (P[:, 2] > 0.75) * (P[:, 0] > -0.05)); pin = np.maximum(pin, 0.35 * ease(0.10, 0.03, np.abs(P[:, 2] - 1.03)) * (np.abs(P[:, 1]) < 0.17))
    P, F = drape("coat", P, F, [CLAD], pin, grow=0.02, bend=4, mass=0.45, stiff=30); o = hung(P, F, TOP)
    q = buttons(P, F, np.arange(1.0, 1.40, 0.052), along(P, 0.026), 0.0095, W=o.W); return o + q


# --- Heads -------------------------------------------------------------------------------------------------------------------------------
HEAD = JO[J("head")]
MOVED = JO[J("head")] - b.joints[J("head")]


def head(shapes, long_hair=True):
    P0 = hang(b, b.face(shapes))[0]; keep = ((Z > 1.40) | ((Z > 1.25) & (V0[:, 0] > 0.03) & (np.abs(V0[:, 1]) < 0.10))) & (ARM < 0.35); P, F, u = cut(P0, b.faces["body"], keep); W = b.W[u]
    N = normals(P, F); x, y, z = (P - HEAD).T; top = z.max()
    # The hair's edge: over the brow, before the ear, and down behind it to the nape.
    fall = np.interp(x, [-0.09, -0.03, 0.005, 0.03, 0.075, 0.12], [-0.035, -0.015, 0.045, 0.075, 0.135, 0.150]); on = ease(-0.004, 0.012, z - fall) * (OF["head"][u] > 0.5); ear = (np.abs(y) > 0.071) & (z < 0.105) & (z > 0.02) & (x < 0.035) & (x > -0.03); on = on * ~ear
    G = P + N * (0.009 * on * (0.75 + 0.5 * rng.random(len(P))))[:, None]; mid = np.array([on[f].min() for f in F]); o = Piece(G, F, np.where(mid > 0.45, HAIR, SKIN), W)
    for e in ("helper-l-eye", "helper-r-eye"):
        E, H, v = cut(P0, b.faces[e], np.ones(len(P0), bool)); o += Piece(E, H, EYE).held(("head", 1))
    if long_hair:
        nape = P[(x < -0.05) & (np.abs(y) < 0.02)]; c = nape[np.abs(nape[:, 2] - HEAD[2] + 0.005).argmin()]
        T, H = tube([c + np.array([0.012, 0, 0.045]), c + np.array([-0.008, 0, 0.012]), c + np.array([-0.030, 0, -0.03]), c + np.array([-0.046, 0, -0.09]), c + np.array([-0.050, 0, -0.16]), c + np.array([-0.044, 0, -0.215])], [0.030, 0.026, 0.0145, 0.015, 0.012, 0.003], 9)
        o += Piece(T, H, HAIR).held(("head", 0.65), ("chest", 0.35)); T, H = tube([c + np.array([-0.024, 0, -0.018]), c + np.array([-0.0345, 0, -0.044])], [0.0175, 0.0175], 9); o += Piece(T, H, RIBBON).held(("head", 0.8), ("chest", 0.2))
    return o


_h = V0[u_][(OF["head"][u_] > 0.9) & (np.abs(Z[u_] - HEAD[2] - 0.118) < 0.014)]
CROWN = np.array([(_h[:, 0].max() + _h[:, 0].min()) / 2, 0, HEAD[2] + 0.118])     # where a hat's band sits
LONG, BROAD = np.ptp(_h[:, 0]) / 2 + 0.013, np.ptp(_h[:, 1]) / 2 + 0.012; print("head", LONG, BROAD, "crown", CROWN, "top", V0[:, 2].max())


def on_head(P, F, mat, tip=(0, 0)):
    P = np.array(P, float); a, c = np.radians(tip); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]) @ np.array([[1, 0, 0], [0, np.cos(c), -np.sin(c)], [0, np.sin(c), np.cos(c)]])
    return Piece(P @ R.T + CROWN, F, mat).held(("head", 1))


OVAL = lambda p, a: p * [LONG / 0.090, BROAD / 0.090, 1]


def round_hat(brim=0.062, tall=0.098, tip=(-7, 3), mat=HAT):
    r = 0.090; wave = lambda p, a: OVAL(p, a) + [0, 0, 0.007 * np.sin(2 * a + 0.6) * (np.hypot(*p[:2]) > r + 0.02) - 0.010 * (np.hypot(*p[:2]) > r + 0.02) * np.cos(2 * a)]
    prof = [(r - 0.004, -0.012), (r + 0.004, -0.004), (r + brim, 0.000), (r + brim + 0.003, 0.004), (r + brim, 0.008), (r + 0.004, 0.006), (r - 0.001, 0.014), (r - 0.004, tall * 0.6), (r - 0.007, tall * 0.92), (r - 0.018, tall), (r * 0.4, tall + 0.003), (0.0005, tall + 0.003)]
    P, F = turned(prof, (0, 0, 0), 28, wave); o = on_head(P, F, mat, tip); B, G = turned([(r - 0.001, 0.006), (r + 0.0045, 0.008), (r + 0.004, 0.026), (r - 0.002, 0.028)], (0, 0, 0), 28, OVAL); return o + on_head(B, G, RIBBON, tip)


def cap(tip=(-12, 0)):
    """A knitted cap: a turned-up edge, and a soft crown fallen a little to one side."""
    sag = lambda p, a: OVAL(p, a) + [-0.25 * max(0, p[2] - 0.05), 0.35 * max(0, p[2] - 0.05), 0]
    P, F = turned([(0.090, -0.022), (0.1, -0.02), (0.102, -0.002), (0.100, 0.014), (0.094, 0.017), (0.0965, 0.035), (0.092, 0.062), (0.076, 0.088), (0.050, 0.104), (0.022, 0.110), (0.0005, 0.111)], (0, 0, 0), 24, sag); return on_head(P, F, HAT, tip)


def kerchief(tip=(-16, 0)):
    P, F = turned([(0.091, -0.020), (0.0965, -0.014), (0.0975, 0.006), (0.094, 0.032), (0.082, 0.062), (0.058, 0.084), (0.028, 0.094), (0.0005, 0.096)], (0, 0, 0), 24, OVAL); o = on_head(P, F, HAT, tip)
    K, G = ball((-0.121, 0, -0.012), 0.016); o += on_head(K, G, HAT, tip)
    for y in (0.018, -0.02): T, H = tube([(-0.122, y * 0.3, -0.014), (-0.134, y, -0.040), (-0.136, y * 1.5, -0.078)], [0.007, 0.0155, 0.011], 5); o += on_head(T, H, HAT, tip)
    return o


def cocked(athwart=True, tip=(-5, 0)):
    """A cocked hat: a low crown down on the head, its brim turned up before and behind in two leaves, highest in the middle, meeting in points."""
    n, m = 72, 9; P, F = [], []
    for i in range(m + 1):
        t = i / m
        for j in range(n):
            a = 2 * np.pi * j / n; c, s = np.cos(a), np.sin(a); q = np.abs(s); tall = 0.138 if c < 0 else 0.120
            foot = np.array([LONG * c, BROAD * s, -0.010]); top = np.array([np.sign(c) * 0.0055 * (1 - q ** 2) - 0.014, 0.190 * np.sign(s) * q ** 1.15, tall * (1 - q ** 2.1) + 0.020 * q ** 4])
            P.append(foot + (top - foot) * t + np.array([0, 0, -0.030 * np.sin(np.pi * t) * q ** 2]) + np.array([c, 0, 0]) * 0.022 * np.sin(np.pi * t ** 0.8))
    for i in range(m):
        for j in range(n): F.append([i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n])
    # The crown within, and the leaves' other face.
    C, G = turned([(0.090, -0.016), (0.086, 0.012), (0.066, 0.030), (0.036, 0.042), (0.0005, 0.045)], (0, 0, 0), 24, OVAL)
    P = np.array(P); N = normals(P, F); inner = P - N * 0.0045; k = len(P); F = F + [[i + k for i in f[::-1]] for f in F] + [[m * n + j, m * n + j + k, m * n + (j + 1) % n + k, m * n + (j + 1) % n] for j in range(n)]; P = np.concatenate([P, inner])
    o = Piece(P, F, HAT) + Piece(C, G, HAT)
    # Its black cockade with a gold loop, on the left of the front leaf.
    B, G = turned([(0.027, 0), (0.026, 0.004), (0.0005, 0.006)], (0, 0, 0), 14); B = np.stack([B[:, 2] - 0.62 * B[:, 1] + LONG * 0.50 + 0.022, B[:, 0] + 0.045, B[:, 1] + 0.066], 1); o += Piece(B, G, RIBBON)
    T, H = tube([(LONG * 0.50 + 0.026, 0.045, 0.066), (LONG + 0.016, 0.045, 0.030)], 0.0035, 5); o += Piece(T, H, BRASS); T, H = ball((LONG + 0.017, 0.045, 0.026), 0.009, 4, 7); o += Piece(T, H, BRASS)
    if not athwart: o.V = o.V @ np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1]]).T
    return on_head(o.V, o.F, o.mat, tip)


# --- Neckcloths, and things carried ------------------------------------------------------------------------------------------------------
def neck_ring(rise, thick, z0, tilt=0.35, n=26):
    c = JO[J("neck")]; H = WALL_T; P = []
    for j in range(n):
        a = 2 * np.pi * j / n; d = np.array([np.cos(a), np.sin(a), 0]); p = c + [0, 0, z0] - np.array([0, 0, tilt * 0.06 * np.cos(a)]); h = H.ray_cast(Vector(p + d * 0.16), Vector(-d)); r = np.linalg.norm(np.array(h[0]) - p) if h[0] else 0.06; P.append((p, d, min(r, 0.085)))
    V, F = [], []
    for t, k in ((0, 0), (0.12, 1), (0.5, 1.25), (0.88, 1), (1, 0)): V += [p + d * (r + 0.001 + thick * k) + [0, 0, rise * (t - 0.5)] for p, d, r in P]
    for i in range(4):
        for j in range(n): F.append([i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j])
    return Piece(V, F, NECK).held(("neck", 0.6), ("chest", 0.4)), P


def neckerchief():
    o, P = neck_ring(0.034, 0.010, 0.008, 0.9); p, d, r = P[0]; k = p + d * (r + 0.020); B, G = ball(k, 0.018, 6, 8, (0.8, 1, 0.9)); o += Piece(B, G, NECK).held(("chest", 0.7), ("neck", 0.3))
    for y, l in ((0.022, 0.125), (-0.020, 0.105)): T, H = tube([k, k + [0.006, y, -0.035], k + [0.008, y * 1.7, -0.08], k + [0.002, y * 2.0, -l]], [0.008, 0.017, 0.021, 0.004], 7); T[:, 0] = k[0] + (T[:, 0] - k[0]) * 0.55; o += Piece(T, H, NECK).held(("chest", 1))
    return o


def stock():
    o, P = neck_ring(0.052, 0.005, 0.018, 0.5); p, d, r = P[0]
    for i, z in enumerate((-0.025, -0.055, -0.088)): T, H = tube([p + d * (r + 0.012) + [0.006 * i, -0.024, z], p + d * (r + 0.020) + [0.006 * i, 0, z - 0.006], p + d * (r + 0.012) + [0.006 * i, 0.024, z]], [0.006, 0.016, 0.006], 7); o += Piece(T, H, SHIRT).held(("chest", 1))
    return o


def musket():
    """A sea-service musket, its butt at 0 and its muzzle up; the page puts it in his hand."""
    S, F = tube([(0.0, 0, 0.0), (0.0, 0, 0.11), (0.018, 0, 0.24), (0.030, 0, 0.36), (0.032, 0, 1.04)], [0.030, 0.027, 0.019, 0.019, 0.013], 7); S[:, 1] *= 0.62; o = Piece(S, F, WOOD); T, G = tube([(0.046, 0, 0.36), (0.046, 0, 1.34)], [0.0125, 0.0100], 8); o += Piece(T, G, STEEL)
    for z in (0.62, 0.88): T, G = tube([(0.038, 0, z), (0.038, 0, z + 0.02)], 0.0205, 8); o += Piece(T, G, BRASS)
    T, G = tube([(0.030, -0.014, 0.33), (0.030, -0.014, 0.42)], 0.011, 6); o += Piece(T, G, STEEL); T, G = tube([(0.046, 0.022, 1.30), (0.046, 0.028, 1.42), (0.046, 0.028, 1.74)], [0.006, 0.011, 0.001], 4); return (o + Piece(T, G, STEEL)).held(("chest", 1))


def telescope():
    T, F = tube([(0, 0, -0.20), (0, 0, 0.08)], 0.021, 12); o = Piece(T, F, BELT); T, F = tube([(0, 0, 0.08), (0, 0, 0.22)], 0.0165, 12); o += Piece(T, F, BRASS); T, F = tube([(0, 0, -0.22), (0, 0, -0.20)], 0.0235, 12); return (o + Piece(T, F, BRASS)).held(("handR", 1))


WALL_T = BVHTree.FromPolygons([tuple(p) for p in V0[u_]], [[m_[v] for v in f] for f in FULL])
HEADS = {
    "young": {"caucasian-male-young": 0.9, "head-oval": 0.6, "nose-point-up": 0.4},
    "hard": {"caucasian-male-young": 0.6, "caucasian-male-old": 0.35, "head-square": 0.8, "chin-prominent-incr": 0.6, "nose-hump-incr": 0.8, "l-cheek-bones-incr": 0.7, "r-cheek-bones-incr": 0.7},
    "old": {"caucasian-male-old": 0.85, "head-rectangular": 0.6, "nose-scale-vert-incr": 0.6, "nose-volume-incr": 0.6, "head-age-incr": 0.6, "l-ear-wing-incr": 0.5, "r-ear-wing-incr": 0.5},
    "stout": {"caucasian-male-young": 0.7, "caucasian-male-old": 0.25, "head-fat-incr": 0.9, "nose-width2-incr": 0.8, "chin-width-incr": 0.5},
    "dark": {"african-male-young": 0.95, "chin-prominent-incr": 0.3},
    "gaunt": {"caucasian-male-young": 0.55, "caucasian-male-old": 0.45, "head-rectangular": 0.7, "l-cheek-inner-decr": 0.8, "r-cheek-inner-decr": 0.8, "nose-point-down": 0.15, "nose-volume-incr": 0.25, "chin-height-incr": 0.4},
}


def wardrobe():
    sh = shirt(); tr, pe = trousers(), petticoat()     # before the coats, whose padding would push them about
    W = {"shirt": sh, "rolled": rolled(sh), "jacket": jacket(), "waistcoat": waistcoat(), "vest": waistcoat(True), "linen": linen(), "front": linen(False), "coat": coat(0.50), "redcoat": coat(0.66), "trousers": tr, "petticoat": pe, "breeches": breeches(), "gaiters": breeches(BELT)}
    W.update(shoes=shoes(), feet=feet(V0), hands=hands(), roundhat=round_hat(), widehat=round_hat(0.078, 0.080, (-9, -4)), marinehat=round_hat(0.050, 0.125, (0, 0)), cap=cap(), kerchief=kerchief(), cocked=cocked(True), foreaft=cocked(False), neckerchief=neckerchief(), stock=stock(), musket=musket(), telescope=telescope())
    for n, s in HEADS.items(): W["head-" + n] = head(s, n not in ("dark", "stout"));
    return W


def made():
    """The wardrobe, kept in raw/ until the body, the tailor or the patterns change: the picture and the export both read it."""
    import hashlib, pickle
    here = os.path.dirname(os.path.abspath(__file__)); key = hashlib.sha1(b"".join(open(os.path.join(here, f), "rb").read() for f in ("body.py", "tailor.py", "wardrobe.py"))).hexdigest(); kept = os.path.join(here, "..", "raw", "wardrobe.pkl")
    if os.path.exists(kept):
        k, W = pickle.load(open(kept, "rb"))
        if k == key: return {n: Piece(*q) for n, q in W.items()}
    W = wardrobe(); pickle.dump((key, {n: (q.V, q.F, q.mat, q.W) for n, q in W.items()}), open(kept, "wb")); return W
