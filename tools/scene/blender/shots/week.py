"""
The pictures of mission 2's week that nobody had photographed (T286, part C): the boats going in for a vessel (`cutting-...`) and against a battery (`battery-...`), as ../../cards.json describes them. Each view is one
picture and builds what it needs: her cabin (council.py), her own deck, rail and boat (deck.py, from the game's shape of her), the lugger from the game's shape of a lugger, and a low granite coast.
The people are the bodies cut for the other pictures (../../unreal/coat/coat.py), bent and given hats, for here they are small, dark, or seen from behind. On the processor alone:
  CUDA_VISIBLE_DEVICES="" DENOISE=cpu ../week.sh <name> [spp] [scale]
X runs forward and Y to larboard on her deck; the land lies over her larboard rail, toward +Y. What a mile's shore is here, is some hundreds of metres off, as an artist would have it.
"""
import json
import os

import numpy as np

import cabin
import castle
import council
import deck
import props as P
import room
import supper
from kit import *  # noqa: F403

GROUPS = ["sky", "lantern", "lamp", "fire", "town"]
WORK, RAW = os.path.expanduser("~/.local/opt/unreal/work/"), os.path.expanduser("~/dev/at-your-peril/tools/scene/raw/jersey/")
SHAPES = os.environ.get("SHAPES", RAW + "ship/shapes.json")                         # ../../shapes.ts: every class's shape, as the game has it
T, DECK, GANG = supper.T, deck.DECK, -0.35                                          # the gangway is between the second and third guns from the main mast
BAY = RAW + "chart/bay-rose.png"


def lens(fov): return 36 / (2 * math.tan(math.radians(fov / 2)) * 16 / 9)


def view(at, look, fov, **k): return {"at": at, "look": look, "lens": lens(fov), "size": (3840, 2160), **k}


EYE = (-11.3, 0.60, 2.68)
FAR = view(EYE, (-17.6, 40.0, 1.65), 17)
HEAD = view(EYE, (-22.2, 40.0, 2.5), 12)
VIEWS = {
    "cutting-cabin": view((1.12, -1.5, 1.56), (0.18, 1.5, 1.10), 41),
    "cutting-chart": view((-0.10, 0.62, 1.40), (-0.055, 1.03, T), 38),
    "cutting-away": view((-3.0, 3.15, 3.35), (1.6, 17.0, -0.1), 34),
    "cutting-light": FAR, "cutting-shore": view(EYE, (-19.0, 40.0, 2.3), 11.5), "cutting-muskets": FAR,
    "cutting-sails": view(EYE, (-17.6, 40.0, 2.2), 17),
    "cutting-dark": view((-11.6, 1.05, 3.02), (-10.45, 4.3, 2.50), 34),
    "cutting-back": view((-0.72, 1.75, 2.75), (0.02, 5.2, 0.92), 42),
    "battery-chart": view((-0.50, 0.12, 1.62), (-0.03, 1.06, T), 38),
    "battery-table": view((-0.05, 0.40, 1.32), (0.04, 1.10, T + 0.01), 37),
    "battery-away": view((-1.75, 1.05, 3.02), (-0.02, 5.2, 1.22), 46),
    "battery-lantern": HEAD, "battery-road": HEAD, "battery-muskets": HEAD, "battery-fire": view(EYE, (-20.0, 40.0, 5.0), 20),
    "battery-dark": view((-11.3, 1.75, 2.80), (-18.6, 40.0, -0.4), 24),
    "battery-beach": view((-11.3, 0.60, 3.4), (-21.6, 40.0, 3.6), 10),
    "battery-back": view((-0.85, 0.85, 2.78), (0.12, 4.55, 1.02), 43),
}


# ---------------------------------------------------------------- the people

NAVY, SHIRT, SLOP, FLESH = (0.016, 0.023, 0.055), (0.42, 0.39, 0.32), (0.040, 0.045, 0.058), (0.34, 0.19, 0.13)
_body = {}


def ease(a, b, x): q = np.clip((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)


def tip(v, about, angle, w):
    """Turns points about a line that runs across him, each by its own share of the angle; forward is -Y."""
    a = angle * w; y, z = v[:, 1] - about[0], v[:, 2] - about[1]; c, s = np.cos(a), np.sin(a); out = v.copy(); out[:, 1], out[:, 2] = about[0] + c * y - s * z, about[1] + s * y + c * z; return out


def body(who, arms, seated_=False, bend=0.0, nod=0.0, step=0.0, coat=True, hair=(0.05, 0.032, 0.02), hat=None, band=False):
    """His parts as meshes, once for each way of standing: the arms and trunk of one pose, and the legs he stands on. `bend` at the hips, `nod` of the head, `step` the left leg raised."""
    if not os.path.exists(f"{WORK}{who}-{arms}.npz"): arms = "lap"                    # not everybody was cut in every pose
    key = (who, arms, seated_, bend, nod, step, coat, hair, hat, band)
    if key in _body: return _body[key]
    up, low = np.load(f"{WORK}{who}-{arms}.npz"), None if seated_ else np.load(f"{WORK}{who}-standing.npz"); parts, top = [], up["skin_v"][:, 2].max()
    def take(d, part, keep):
        v, f = d[part + "_v"].astype(np.float64), d[part + "_f"]; f = f[keep(v[f].mean(1))]; used, at = np.unique(f, return_inverse=True); return v[used], at.reshape(-1, 3)
    for part in ("dark", "light", "skin"):
        if seated_ or arms == "standing": parts.append((part, *take(up, part, (lambda c: c[:, 2] > -9) if coat or part != "dark" else (lambda c: (c[:, 2] > 92) | (c[:, 2] < 12)))))
        else:
            parts.append((part, *take(up, part, (lambda c: c[:, 2] > 97) if part != "light" else (lambda c: (c[:, 2] > 97) & ~((c[:, 2] < 117) & (c[:, 1] < -13) & (c[:, 1] > -36))))))      # without the thighs that he sat on
            if part != "skin": parts.append((part, *take(low, part, (lambda c: c[:, 2] < 101) if coat or part == "light" else (lambda c: ((c[:, 2] > 92) & (c[:, 2] < 101)) | (c[:, 2] < 12)))))
    lift = float(up["lift"]) if seated_ else 0.0; out, chin = [], top - 24
    for part, v, f in parts:
        if part == "skin":                                                          # his hair is what of his head is not his face, stood a little off it
            c = v[f].mean(1); head = (((c[:, 2] > top - 17) | ((c[:, 1] > 3.5) & (c[:, 2] > top - 21.5)))) & ((c[:, 1] > -3.5 + 0.55 * (top - 6 - c[:, 2]).clip(0)) | (c[:, 2] > top - 4.5)); mid = np.array([0, float(v[v[:, 2] > top - 12][:, 1].mean()), top - 10])
            used, at = np.unique(f[head], return_inverse=True); h = v[used]; d = h - mid; d /= np.linalg.norm(d, axis=1)[:, None]; h = h + d * (1.4 + 0.5 * np.sin(h[:, :1] * 3.1 + h[:, 2:] * 1.3)); out.append(("hair", h, at.reshape(-1, 3)))
        out.append((part, v, f))
    if hat:
        n, prof = 40, {"round": [(0.1, 6.5), (7.0, 6.4), (9.6, 5.6), (10.2, 0.6), (10.5, -4.6), (16.8, -4.0), (17.0, -4.6), (10.0, -5.6)], "cap": [(0.1, 3.4), (4.5, 2.8), (7.8, 0.4), (9.6, -3.6), (10.2, -7.6), (9.6, -8.0)]}[hat]
        v = np.array([(r * 0.92 * math.cos(2 * math.pi * i / n), 1.0 + r * 1.08 * math.sin(2 * math.pi * i / n), top - 1.5 + z + (0.10 * r * math.cos(4 * math.pi * i / n) if r > 12 else 0)) for r, z in prof for i in range(n)]); v[:, 1] += up["skin_v"][up["skin_v"][:, 2] > top - 10][:, 1].mean() - 1.0
        out.append(("hat", v, np.array([t for k in range(len(prof) - 1) for i in range(n) for a, b, c, d in [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i)] for t in ((a, b, c), (a, c, d))])))
    if band:                                                                        # the strip of white canvas, round the thick of his left arm
        dv = np.concatenate([v for p, v, f in out if p == "dark"]); hi = dv[:, 2].max(); z0 = hi - (27 if arms == "standing" else 19); near = dv[(np.abs(dv[:, 2] - z0) < 3.0) & (dv[:, 1] > -12) & (dv[:, 1] < 18)]; ring = near[near[:, 0] > near[:, 0].max() - 11.0]; c = (ring.min(0) + ring.max(0)) / 2; r = (ring.max(0) - ring.min(0)) / 2; n = 36
        v = np.array([(c[0] + (r[0] + 0.9) * math.cos(a), c[1] + (r[1] + 0.9) * math.sin(a), z0 + z + 0.5 * math.sin(3 * a)) for z in (-3.0, -1.0, 1.0, 3.0) for a in np.linspace(0, 2 * math.pi, n, False)])
        out.append(("band", v, np.array([t for k in range(3) for i in range(n) for a, b, c_, d in [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i)] for t in ((a, b, c_), (a, c_, d))])))
    done = []
    for part, v, f in out:
        if step and part in ("dark", "light"):
            leg = ease(1.0, 4.0, v[:, 0]) * (1 - ease(84, 96, v[:, 2])); knee = leg * (1 - ease(46, 56, v[:, 2])); v = tip(v, (0.0, 50.0), -step * 1.15, knee); v = tip(v, (2.0, 92.0), step, leg)
        if nod: v = tip(v, (3.0, chin), nod, ease(chin - 5, chin + 6, v[:, 2]))
        if bend: v = tip(v, (6.0, 94.0), bend, ease(86, 104, v[:, 2]))
        done.append((part, (v + [0, 0, lift]) * 0.01, f))
    _body[key] = done; return done


_mat = {}


def man(who, arms, at, turn=0.0, floor=0.0, seated_=False, roll=0.0, tone=(NAVY, SLOP), hair=(0.05, 0.032, 0.02), **k):
    """One of them, on a floor so high. `turn` is as in ../seated.py: he faces -Y at nought. `tone` is his coat and what he wears under it."""
    e = link(bpy.data.objects.new("man", None)); e.location, e.rotation_euler = (*at, floor), (0, roll, turn)
    for i, (part, v, f) in enumerate(body(who, arms, seated_, hair=hair, **k)):
        color = {"dark": tone[0], "light": tone[1], "skin": FLESH, "hair": hair, "hat": (0.012, 0.011, 0.010), "band": (0.80, 0.78, 0.70)}[part]; key = (i, part, color, who, arms, seated_, *sorted(k.items()))
        if key not in _mat:
            m = {"skin": lambda: plain(color, 0.6), "hair": lambda: plain(color, 0.85), "hat": lambda: plain(color, 0.45)}.get(part, lambda: cloth(color, 500.0, 0.95, 0.12, 0.5))()
            me = bpy.data.meshes.new(part); me.from_pydata(v.tolist(), [], f.tolist()); me.polygons.foreach_set("use_smooth", [True] * len(f)); me.materials.append(m); _mat[key] = me
        o = link(bpy.data.objects.new("man " + part, _mat[key])); o.parent = e
    return e


# ---------------------------------------------------------------- the ship

def hoops():
    """The middles of the faces of one part of the game's drawing of her: the light tackle at each gun, which stands up there in the shape of an n (the user, 2026-12-30: taken out)."""
    v, now, out = [], None, set()
    for l in open(deck.SHAPE):
        if l[0] == "v": v.append(tuple(map(float, l.split()[1:])))
        elif l[0] == "o": now = l.split()[1]
        elif l[0] == "f" and now == "part95": q = [v[int(i) - 1] for i in l.split()[1:]]; out.add(tuple(round(sum(p[k] for p in q) / 3, 2) for k in range(3)))
    return out


def ship(gangway=False, launched=True):
    """Her hull and deck without her sails. `launched`: her boat is off the booms. `gangway`: the boards of her side are unshipped between two guns, where men go up and down."""
    deck.ship(False); gone = hoops()
    for o in list(bpy.data.objects):
        if not o.name.startswith("ship ") or o.type != "MESH": continue
        me = o.data; b = bmesh.new(); b.from_mesh(me)
        if "6e5c40" in o.name: bmesh.ops.delete(b, geom=[f for f in b.faces if tuple(round(c, 2) for c in f.calc_center_median()) in gone or any((round(f.calc_center_median().x + i, 2), round(f.calc_center_median().y + j, 2), round(f.calc_center_median().z + k, 2)) in gone for i in (-.003, .003) for j in (-.003, .003) for k in (-.003, .003))], context="FACES")
        if launched: bmesh.ops.delete(b, geom=[f for f in b.faces if -1.75 < f.calc_center_median().x < 6.7 and abs(f.calc_center_median().y) < 1.08 and f.calc_center_median().z > 1.30], context="FACES")
        if gangway:
            for co, no in (((GANG - 0.62, 0, 0), (1, 0, 0)), ((GANG + 0.62, 0, 0), (1, 0, 0)), ((0, 0, DECK + 0.05), (0, 0, 1))): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=co, plane_no=no, dist=1e-5)
            bmesh.ops.delete(b, geom=[f for f in b.faces if abs(f.calc_center_median().x - GANG) < 0.62 and f.calc_center_median().y > 3.4 and DECK + 0.05 < f.calc_center_median().z < 3.4], context="FACES")
        b.to_mesh(me); b.free()
    if gangway:
        red, cap = deck.stuff("8c3b26"), deck.stuff("3b2a1b"); hemp = cloth((0.20, 0.15, 0.085), 260.0, 0.95, 0.25, 0.5)
        for s in (-1, 1):
            box("jamb", (0.10, 0.30, 1.20), (GANG + s * 0.66, 4.60, DECK + 0.62), mat=red, bev=0.01); box("post", (0.09, 0.09, 1.65), (GANG + s * 0.64, 4.50, DECK + 0.82), mat=cap, bev=0.012)
            top = (GANG + s * 0.60, 4.50, DECK + 1.55); curve("manrope", [top, (top[0] - s * 0.02, 4.72, DECK + 1.20), (top[0] - s * 0.04, 4.86, DECK + 0.45), (top[0] - s * 0.05, 4.90, DECK - 0.55)], 0.016, hemp, res=6); lathe("knot", [(0, -0.03), (0.034, -0.015), (0.036, 0.012), (0, 0.035)], at=top, mat=hemp, seg=20)
        box("sill", (1.34, 0.42, 0.06), (GANG, 4.62, DECK + 0.02), mat=cap, bev=0.012)


def boat(at, turn, long=6.6, men=8, oars=False, band=False, up=0.0, hats=True, aft=None, seed=1, tone=(NAVY, SLOP), hollow=False, roll=0.0):
    """One of her boats, open, with her people on the thwarts; the oars out if they pull, with canvas round them where they work. Her bow is toward +X at nought."""
    r = random.Random(seed); wide = long * 0.27; name = "boat"; was = set(bpy.data.objects); wood, dark_, black = deck.stuff("7d5c38"), deck.stuff("2e2419"), oldpaint((0.020, 0.022, 0.026), (0.09, 0.06, 0.035), "X", 0.5, 0.45, 0.5)
    nx, nz, shell = 44, 12, []
    for inner in (0, 1):
        v, f = [], []
        for i in range(nx + 1):
            t = i / nx * 2 - 1; w = max(0.02, (1 - max(0, t) ** 2.7)) * (1 - 0.32 * max(0, -t) ** 2.4); top = 0.55 + 0.20 * t * t * (1.25 if t > 0 else 0.7)
            for s in (-1, 1):
                for j in range(nz + 1):
                    z = j / nz; y = (wide / 2 - 0.035 * inner) * w * math.sin(min(1, 0.06 + z * 1.02) * math.pi / 2) ** 0.55; v.append((t * long / 2 * (0.93 + 0.07 * z if t > 0 else 1), s * y, -0.30 + 0.05 * inner + z * (top + 0.30 - 0.05 * inner)))
        row = 2 * (nz + 1)
        for i in range(nx):
            for s in (0, nz + 1):
                for j in range(nz): q = i * row + s + j; f.append((q, q + 1, q + row + 1, q + row) if s else (q, q + row, q + row + 1, q + 1))
            q = i * row; f.append((q, q + nz + 1, q + row + nz + 1, q + row))
        f.append(tuple(range(nz + 1)) + tuple(range(2 * nz + 1, nz, -1))); shell.append(mesh(name, v, f, wood if inner else black, True))
    for s in (-1, 1):
        pts = []
        for i in range(0, nx + 1, 2): t = i / nx * 2 - 1; w = max(0.02, (1 - max(0, t) ** 2.7)) * (1 - 0.32 * max(0, -t) ** 2.4); pts.append((t * long / 2, s * (wide / 2 + 0.005) * w, 0.565 + 0.20 * t * t * (1.25 if t > 0 else 0.7)))
        curve("gunwale", pts, 0.032, wood, res=3)
    n = max(1, (men + 1) // 2); xs = [long * (0.30 - 0.56 * k / max(1, n - 1)) if n > 1 else 0 for k in range(n)]
    for x in xs: box("thwart", (0.20, wide * 0.90, 0.035), (x, 0, 0.30), mat=wood, bev=0.004)
    box("sheets", (0.65, wide * 0.72, 0.035), (-long * 0.41, 0, 0.31), mat=wood, bev=0.004)
    k = 0
    for i, x in enumerate(xs):
        for s in (-1, 1):
            if k >= men: break
            who, arms = (("Ashby", "listening"), ("Armand", "leaning"), ("Lisle", "lap"), ("Renouf", "leaning"), ("Ashby", "glass"))[(k * 3 + seed) % 5] if not oars else (("Ashby", "listening"), ("Armand", "leaning"), ("Renouf", "leaning"))[(k + seed) % 3]; k += 1
            m = man(who, arms, (x + r.uniform(-0.04, 0.04) + 0.16, s * wide * 0.215), (-math.pi / 2 if oars else r.uniform(0, 6.28) if band else -math.pi / 2 + r.uniform(-0.7, 0.7)), -0.10, True, roll=0, bend=round((0.42 if oars else r.choice((0.05, 0.16, 0.26))), 2), nod=-up if up else r.choice((0.0, 0.15)), hat=r.choice(("round", "cap", "cap")) if hats else None, band=band, tone=tone, coat=True)
            if oars:
                a = (x - 0.32, s * wide * 0.44, 0.70); d = Vector((-0.10 + 0.05 * s, s * 1.0, -0.20)).normalized(); p, q = Vector(a) - d * 0.75, Vector(a) + d * 2.9
                curve("oar", [tuple(p), a, tuple(q)], 0.024, wood, radii=[0.8, 1.1, 0.8], res=3); curve("canvas", [tuple(Vector(a) - d * 0.20), tuple(Vector(a) + d * 0.20)], 0.046, cloth((0.30, 0.27, 0.21), 200.0, 0.95, 0.2, 0.6), res=3); b = box("blade", (0.13, 0.85, 0.018), tuple(q), mat=wood, bev=0.004); b.rotation_mode = "QUATERNION"; b.rotation_quaternion = d.to_track_quat("Y", "Z")
    if aft: man(aft, "lap", (-long * 0.40, 0), math.pi / 2, -0.06, True, hat="round", tone=tone, nod=0.05)
    e = link(bpy.data.objects.new("boat", None))
    for o in set(bpy.data.objects) - was - {e}:
        if o.parent is None: o.parent = e
    e.location, e.rotation_euler = (at[0], at[1], at[2] if len(at) > 2 else 0.0), (roll, 0, turn); return e


def lugger(at, turn, half=0.5):
    """The privateer, from the game's own shape of a lugger: her main lugsail set, her fore one half up, her mizzen bare; nobody has shipped her jib."""
    s = json.load(open(SHAPES))["lugger"]; h = s["hull"]; was = set(bpy.data.objects); L, W, top = h["lwl"], h["beam"], h["rail"]; out = [p for p in h["outline"]]
    v, f, nz = [], [], 8; n = len(out)
    for j in range(nz + 1):
        z = j / nz
        for x, y in out: v.append((x * (0.93 + 0.09 * z), y * (0.55 + 0.45 * z ** 0.5) * (1 - 0.05 * max(0, z - 0.7) / 0.3), -0.8 + z * (top + 0.8 + 0.55 * (x / (L / 2)) ** 2)))
    for j in range(nz):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    mesh("lugger", v, f, plain((0.014, 0.013, 0.013), 0.6), False); mesh("lugger deck", [(x * 0.97, y * 0.93, h["deck"] + 0.1) for x, y in out], [tuple(range(n))], plain((0.08, 0.06, 0.04), 0.8))
    wood = plain((0.085, 0.055, 0.032), 0.8); tan = N("tan"); c = tan.coords(); sail = tan.done(tan.bsdf(tan.mix(tan.noise(c, 0.35, 5, 0.6), (0.40, 0.36, 0.29), (0.60, 0.54, 0.43)), 0.95)); hemp = plain((0.03, 0.025, 0.018), 0.9)
    for m in s["masts"]: x, t = m["x"], m["tops"][-1] * (0.86 if m["id"] != "mizzen" else 1); curve("mast", [(x, 0, 0), (x - 0.01 * t, 0, t * 0.5), (x - 0.025 * t, 0, t)], m["radius"] * 0.8, wood, radii=[1, 0.9, 0.5], res=3); [curve("shroud", [(x - 0.5, q * W * 0.47, top), (x - 0.024 * t, 0, t * 0.9)], 0.02, hemp, res=2) for q in (-1, 1)]
    a, b = s["bowsprit"]["from"], s["bowsprit"]["to"]; curve("bowsprit", [(a[0], 0, a[1]), (b[0] - 1.2, 0, b[1])], 0.12, wood, res=3)
    for id_, up in (("main-lug", 1.0), ("fore-lug", half)):
        q = [Vector(p) for p in next(x for x in s["sails"] if x["id"] == id_)["points"]]; nu, nv, v, f = 24, 24, [], []       # luff foot, luff head, peak, clew
        for j in range(nv + 1):
            for i in range(nu + 1):
                a, b = i / nu, j / nv; lo, hi = q[0].lerp(q[3], a), q[1].lerp(q[2], a); p = lo.lerp(hi, b); z = lo.z + (p.z - lo.z) * up; belly = 1.5 * math.sin(math.pi * a) * math.sin(math.pi * min(1, b * 0.9 + 0.05)) * (1 if up == 1 else 0.6); fold = 0 if up == 1 else 0.35 * math.sin(b * 26 + a * 3) * (1 - b) + 0.22 * math.sin(a * 31 + b * 9) * (1 - b)
                v.append((p.x, 0.35 + belly + fold + (p.x - q[0].x) * 0.20, z))
        for j in range(nv):
            for i in range(nu): k = j * (nu + 1) + i; f.append((k, k + 1, k + nu + 2, k + nu + 1))
        mesh("lug", v, f, sail, True); a, b = Vector(v[nv * (nu + 1)]), Vector(v[-1]); curve("yard", [tuple(a - (b - a) * 0.03), tuple(b + (b - a) * 0.03)], 0.13, wood, res=3)
    for k, (x, y) in enumerate(((7.2, 0.6), (6.3, -0.5), (3.4, 0.7), (1.8, -0.8), (-3.0, 0.4), (-7.0, 0.5))): man("Ashby" if k % 2 else "Lisle", "listening", (x, y), k * 1.3, h["deck"] + 0.1, bend=0.3, hat="cap")
    e = link(bpy.data.objects.new("lugger", None))
    for o in set(bpy.data.objects) - was - {e}:
        if o.parent is None: o.parent = e
    e.location, e.rotation_euler.z = (*at, 0), turn; return e


# ---------------------------------------------------------------- the coast by night

def night(horizon=(0.037, 0.041, 0.048), top=(0.0055, 0.0085, 0.016), star=0.20):
    """No moon: a sky a little paler than the land, palest where it meets the sea, with thin cloud in it."""
    w = bpy.data.worlds.new("night"); bpy.context.scene.world = w; w.use_nodes = True; w.lightgroup = "sky"; t = w.node_tree; bg = t.nodes["Background"]
    n = N.__new__(N); n.t = t; g = n.node("ShaderNodeTexCoord").outputs["Generated"]; x, y, z = n.sep(g); c = n.noise(n.map(g, (1.3, 1.3, 7.0)), 2.2, 7, 0.58); r = n.ramp(z, [(0.0, horizon), (0.06, tuple(0.72 * h + 0.28 * q for h, q in zip(horizon, top))), (0.24, tuple(0.25 * h + 0.75 * q for h, q in zip(horizon, top))), (1.0, top)])
    n.put(bg.inputs[0], n.mix(1.0, r, n.ramp(c, [(0.30, (0.62, 0.64, 0.68)), (0.68, (1.30, 1.27, 1.22))]), "MULTIPLY")); bg.inputs[1].default_value = 1.0; bpy.context.scene.render.film_transparent = False
    d = bpy.data.lights.new("starlight", "SUN"); d.energy, d.angle = star, 1.2; o = link(bpy.data.objects.new("starlight", d)); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0.55, 0.62, -0.55)).to_track_quat("-Z", "Y"); o.lightgroup, o.visible_camera = "sky", False      # from behind us: what gives the land and the men a shape at all


def sea(rough=0.10, high=0.05):
    deck.sea(rough, high)


def hills(x0, x1, y0, height, shape, seed=0.0, deep=420.0, steep=16.0, rock=1.0, nx=520, ny=90):
    """Land from x0 to x1 whose foot is about y0 off: `shape(u)` is how high its skyline stands at each place along it, from nought to one."""
    v, f = [], []
    for j in range(ny + 1):
        d = j / ny
        for i in range(nx + 1):
            u = i / nx; x = x0 + (x1 - x0) * u; a = shape(u); wob = 14 * mnoise.noise((x * 0.013, seed, 1.0)) + 5 * mnoise.noise((x * 0.05, seed, 4.0)); y = y0 + wob + deep * d ** 1.7
            face = 1 - math.exp(-steep * d); z = -2.5 + (height * a + 2.5) * face + 0.10 * height * a * mnoise.noise((x * 0.006, d * 3, seed + 3.0)) * face + a * rock * (2.6 * mnoise.noise((x * 0.045, d * 14, seed)) + 1.5 * abs(mnoise.noise((x * 0.16, d * 30, seed + 5)))) * min(1, d * 12); v.append((x, y, z if a > 0.004 else -3.0))
    for j in range(ny):
        for i in range(nx): q = j * (nx + 1) + i; f.append((q, q + 1, q + nx + 2, q + nx + 1))
    return mesh("land", v, f, deck.cliff(), True)


def under(name, u, w):
    """What of her lies under one place in a picture, given across and down it from its top left corner."""
    v = VIEWS[name]; at = Vector(v["at"]); q = (Vector(v["look"]) - at).to_track_quat("-Z", "Y"); k = 18 / v["lens"]; bpy.context.view_layer.update()
    return bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), at, q @ Vector(((2 * u - 1) * k, (1 - 2 * w) * k * 9 / 16, -1)).normalized())[1]


def ground(x, y):
    """How high the land stands there: by a line let down upon it."""
    bpy.context.view_layer.update(); hit, p, *_ = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, 400)), Vector((0, 0, -1))); return p.z if hit else 0.0


def house(x, y, z, w, d, h, lit=None, turn=0.0):
    """A Breton house: granite, a steep slate roof, a chimney at each gable, small windows, all of them dark but one."""
    wall, slate, hole = deck.granite_far((0.17, 0.16, 0.145)), plain((0.040, 0.044, 0.050), 0.7), plain((0.004, 0.004, 0.005), 0.4); out = [deck.rough_box((w, d, h + 3), (0, 0, h / 2 - 1.5), wall)]
    r = 0.55 * d; out.append(mesh("roof", [(-w / 2 - 0.2, -d / 2 - 0.3, h - 0.15), (w / 2 + 0.2, -d / 2 - 0.3, h - 0.15), (w / 2 + 0.2, d / 2 + 0.3, h - 0.15), (-w / 2 - 0.2, d / 2 + 0.3, h - 0.15), (-w / 2 - 0.2, 0, h + r), (w / 2 + 0.2, 0, h + r)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], slate))
    for s in (-1, 1): out.append(deck.rough_box((0.7, 1.0, 1.6), (s * (w / 2 - 0.5), 0, h + r + 0.35), wall))
    for k in range(max(2, int(w / 3))):
        for q in range(2 if h > 4.5 else 1): out.append(deck.rough_box((0.75, 0.1, 1.0), (-w / 2 + 1.5 + k * (w - 3) / max(1, max(2, int(w / 3)) - 1), -d / 2 - 0.02, 1.7 + 2.6 * q), hole))
    if lit is not None:
        x0 = -w / 2 + 1.5 + lit * (w - 3) / max(1, max(2, int(w / 3)) - 1); o = deck.rough_box((0.62, 0.08, 0.86), (x0, -d / 2 - 0.10, 4.3), deck.emit((1.0, 0.52, 0.17), 26)); o.lightgroup = "town"; out.append(o)
    for o in out: o.location = Matrix.Rotation(turn, 3, "Z") @ o.location + Vector((x, y, z)); o.rotation_euler.z = turn


def lamp(at, r=0.16, k=60.0, power=0.0, color=(1.0, 0.55, 0.18), grp="town", path=True):
    """A light a long way off."""
    o = lathe("lamp", [(0, -r), (r * 0.8, -r * 0.5), (r, 0), (r * 0.8, r * 0.5), (0, r)], at=at, mat=deck.emit(color, k), seg=12); o.lightgroup = grp; o.visible_shadow = False; o.visible_glossy = path
    if power: l = point("lamplight", at, power, r, grp); l.data.color = color; l.visible_glossy = path


def smoke(at, size, thick=0.10, seed=0.0, turn=0.0, lump=0.35):
    """A bank of smoke, thicker in the middle: it is lit by whatever burns in it."""
    n = N("smoke%.2f" % seed); c = n.coords(); q = n.node("ShaderNodeVectorMath", operation="LENGTH"); n.put(q.inputs[0], c); d = n.rng(n.math("ADD", n.math("SUBTRACT", 1.0, q.outputs["Value"]), n.math("MULTIPLY", n.math("SUBTRACT", n.noise(n.map(c, (1, 1, 1), (seed, seed * 2, 0)), 2.4, 5, 0.62), 0.5), lump * 5)), 0.15, 0.75, 0.0, thick)
    v = n.node("ShaderNodeVolumePrincipled"); n.put(v.inputs["Color"], (0.72, 0.70, 0.67)); n.put(v.inputs["Density"], d); n.put(v.inputs["Anisotropy"], 0.2); n.put(n.out.inputs["Volume"], v.outputs[0])
    o = lathe("smoke", [(0, -1)] + [(math.cos(a), math.sin(a)) for a in np.linspace(-1.3, 1.3, 11)] + [(0, 1)], at=at, mat=n.m, seg=24); o.scale, o.rotation_euler.z = size, turn; return o


def musket(at, way=0.0, k=1.0, power=900.0, r=None):
    """A flash: a tongue of fire from the muzzle, and what it lights."""
    r = r or R; l = 1.15 * r.uniform(0.7, 1.35) * k; o = lathe("flash", [(0, 0), (0.10 * k, 0.10 * l), (0.24 * k, 0.45 * l), (0.13 * k, 0.8 * l), (0, l)], at=at, mat=deck.emit((1.0, 0.47, 0.11), 30 * r.uniform(0.6, 1.3)), seg=10); o.rotation_mode = "XYZ"; o.rotation_euler = (0, 1.45 * (1 if math.cos(way) > 0 else -1), r.uniform(-0.6, 0.6)); o.lightgroup = "fire"
    q = point("flashlight", (at[0], at[1] - 0.5, at[2] + 0.3), power * r.uniform(0.6, 1.4), 0.3, "fire"); q.data.color = (1.0, 0.50, 0.16)


VX, VY = -140.0, 560.0                       # the harbour: the quay's middle


def harbour(window=False):
    """A small harbour under a hill, as at Saint-Quay or in the river at Le Legue: a stone quay with a round end, and a dozen low houses climbing behind it."""
    hills(-760, 330, VY + 34, 46, lambda u: min(1, 0.52 + 0.30 * math.sin(u * 5.0 + 0.4) + 0.14 * math.sin(u * 13)) * ease_(1.0, 0.80, u) * (1 - 0.55 * math.exp(-((u - 0.60) / 0.07) ** 2)), 3.0, steep=9)
    hills(80, 900, VY + 900, 40, lambda u: 0.55 * ease_(0.0, 0.25, u) * (0.8 + 0.2 * math.sin(u * 9)), 9.0)
    wall = deck.granite_far((0.15, 0.14, 0.125)); x = VX - 78
    while x < VX + 84: w = R.uniform(2.2, 3.6); deck.rough_box((w - 0.05, 9, 6.4), (x + w / 2, VY + jit(0.10), 1.0 + jit(0.06)), wall); x += w
    lathe("quayhead", [(0, -2), (6.4, -2), (5.9, 4.3), (0, 4.3)], at=(VX + 86, VY, 0), mat=wall, seg=36)
    r = random.Random(12)      # each house by hand, for a row of like ones is a toy: how far along and up, how wide and deep, how high in the wall, and how turned (a quarter turn shows us the gable)
    row = [(-72, 27, 11, 6.0, 3.0, 0.10), (-60.5, 25, 7.5, 6.4, 5.4, -0.06), (-51, 28, 9, 6.2, 3.2, 1.45), (-42.5, 24, 13, 6.0, 5.2, 0.04), (-30, 29, 8, 5.6, 2.9, -0.35), (-18, 25, 10, 6.4, 5.8, 0.12), (-7.5, 26, 8, 5.8, 4.4, 0.02), (3, 32, 9, 6.0, 3.0, 1.70), (17, 26, 14, 6.4, 3.4, -0.10), (33, 28, 8, 5.6, 3.0, 0.50),
           (-65, 47, 8, 5.8, 3.0, -0.45), (-50, 50, 12, 6.2, 5.0, 0.22), (-33, 46, 7, 5.6, 3.0, 1.30), (-22, 52, 10, 6.0, 5.4, -0.18), (-2, 50, 12, 6.0, 3.2, 0.30), (13, 55, 8, 5.8, 5.2, -0.50), (-43, 77, 9, 5.8, 3.0, 0.55), (-26, 84, 13, 6.4, 3.4, -0.12), (3, 82, 11, 6.2, 5.6, 0.10)]
    for dx, dy, w, d, h, turn in row: house(VX + dx, VY + dy, max(3.6, ground(VX + dx, VY + dy - 4) - 0.2), w, d, h + r.uniform(-0.2, 0.2), 1 if window and dy == 82 else None, turn)


def ease_(a, b, x): q = min(1, max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q)


HX, HY = -205.0, 610.0                       # the battery's middle


def headland(broken=False):
    """The point with its battery: the land falling from the left to a blunt head, and on the head a low wall with its openings, a guardhouse roof behind it. Beyond is only the sea."""
    hills(-900, -100, HY - 30, 38, lambda u: (0.62 + 0.10 * math.sin(u * 11) + 0.38 * math.exp(-((u - 0.42) / 0.16) ** 2)) * ease_(1.0, 0.88, u), 5.0, deep=330, steep=20, rock=1.5)
    hills(300, 1500, HY + 1900, 60, lambda u: 0.5 * ease_(0.0, 0.3, u) * (0.8 + 0.2 * math.sin(u * 7)), 2.0)
    wall = deck.granite_far((0.19, 0.18, 0.16)); y = HY + 6; z = max(ground(HX + d, y) for d in (-24, -12, 0, 12, 24)) - 0.6; r = random.Random(4)
    for k in range(-13, 14):                                        # the parapet, with an opening for each of its guns
        x = HX + k * 2.1; gap = k in (-8, -3, 3, 8); h = 0.9 if gap else 3.1
        if broken and -6 < k < 9: h *= r.uniform(0.05, 0.75)
        deck.rough_box((2.14, 1.8, h + 7), (x, y - abs(k) * 0.16 * 0 + 0.012 * k * k, z + h / 2 - 3.5), wall)
    if not broken: house(HX + 14, y + 17, z - 1.2, 13, 6, 2.9)
    return y, z


def rail_things(): ship(launched=True)


# ---------------------------------------------------------------- the pictures

def build(state, name):
    bpy.context.scene.render.threads = int(os.environ.get("THREADS", 6))
    globals()["_" + name.replace("-", "_")](); return {}


def company(back=False):
    """The cabin; `back` where the picture is taken from beyond the bulkhead behind the captain, which is then not there."""
    supper.company(set())
    if back: [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith("shell") and o.location.y < -1.5]


def hung(at, power=1.0):
    parts, panes, fl = room.lantern("hanging"); group(parts + panes, at, (0, 0, 0.3), "hang"); curve("lanyard", [at, (at[0], at[1], at[2] + 0.22)], 0.0022, plain((0.10, 0.07, 0.04), 0.9)); point("flame-hanging", (at[0], at[1], at[2] + fl), power, 0.0075, "lamp")


def skylight(power=26.0):
    x0, x1, y0, y1 = room.SKY; area("sky", ((x0 + x1) / 2, (y0 + y1) / 2 + 0.25, room.PLANKS + 1.1), ((x0 + x1) / 2, (y0 + y1) / 2 + 0.05, room.PLANKS), (2.2, 2.2), power, "sky", 2.2)


def _cutting_cabin():
    """Four o'clock, and three of them over the chart: one with his back to us, one at the table's end, one across it."""
    company(True); supper.table(False); castle.chart_sheet("chart", 1.12, 0.95, (0.0, 1.14, T + 0.002), 0.0, BAY, 0.02); skylight(30.0); hung((-0.27, 1.44, 1.79), 1.3); area("door", (-0.4, -2.2, 1.5), (0.0, 1.6, 0.9), (1.6, 1.0), 1.6, "sky")
    man("Ashby", "listening", (0.12, 0.40), math.pi + 0.16, bend=0.52, nod=0.30, tone=(NAVY, SHIRT), hair=(0.055, 0.030, 0.014))
    man("Penhallow", "stooping", (-1.24, 1.16), math.pi / 2 + 0.05, bend=0.50, nod=0.34, tone=(NAVY, (0.16, 0.14, 0.11)), hair=(0.40, 0.38, 0.35))
    man("Armand", "leaning", (0.50, 1.96), -0.16, bend=0.62, nod=0.42, tone=((0.030, 0.042, 0.075), SHIRT), hair=(0.16, 0.10, 0.05))
    # What they have put down on the locker, to the right: two cloaks, a round hat and a cocked one, and a cutlass across them.
    dark_, blue = cloth((0.050, 0.048, 0.050), 500.0, 0.95, 0.1, 0.5), cloth((0.030, 0.044, 0.095), 500.0, 0.95, 0.1, 0.5)
    for (x, y, z, w, d, h), m, s in (((0.98, 2.17, 0.45, 0.72, 0.38, 0.16), dark_, 3.0), ((0.86, 2.13, 0.56, 0.52, 0.34, 0.13), blue, 8.0)):
        v, f, n = [], [], 40
        for j in range(n + 1):
            for i in range(n + 1): a, b = i / n * 2 - 1, j / n * 2 - 1; e = max(0, 1 - a ** 4) * max(0, 1 - b ** 4); v.append((x + a * w / 2, y + b * d / 2, z + h * e * (0.75 + 0.35 * mnoise.noise((a * 2.2, b * 3.5, s))) + 0.02 * math.sin(a * 13 + 3 * mnoise.noise((a * 2, b * 2, s))) * e))
        for j in range(n):
            for i in range(n): q = j * (n + 1) + i; f.append((q, q + 1, q + n + 2, q + n + 1))
        mesh("cloak", v, f, m, True)
    felt = plain((0.012, 0.011, 0.010), 0.75); lathe("hat", [(0, 0.125), (0.065, 0.123), (0.088, 0.112), (0.094, 0.02), (0.097, 0.0), (0.165, 0.006), (0.167, 0.0), (0.095, -0.006)], at=(1.16, 2.12, 0.60), mat=felt, seg=64, rot=(0.12, -0.1, 0))
    steel, br = metal((0.55, 0.55, 0.56), 0.28), plain((0.02, 0.018, 0.016), 0.5); g = [curve("cutlass", [(-0.36, 0.012, 0), (0.0, 0, 0), (0.28, 0.0, 0)], 0.013, steel, radii=[0.35, 1, 1], res=6)]; g[0].scale.z = 0.3; g += [curve("grip", [(0.28, 0, 0), (0.40, 0, 0)], 0.015, br, res=4), lathe("guard", [(0, 0), (0.058, 0.004), (0.060, 0.008), (0, 0.010)], at=(0.285, 0, 0), rot=(0, math.pi / 2, 0), mat=br, seg=40)]; group(g, (0.86, 1.99, 0.665), (0.05, 0.08, 0.22), "cutlass")


def hands(k_h, k_m, at, turn, size=1.0):
    """The captain's watch lying open, at that hour."""
    parts = P.watch(); ink = plain((0.012, 0.012, 0.02), 0.35)
    for o in [o for o in parts if "-hand" in o.name]: parts.remove(o); bpy.data.objects.remove(o)
    for a, l, w in ((2 * math.pi * k_h / 12, 0.0105, 0.0013), (2 * math.pi * k_m / 60, 0.0165, 0.0008)): parts.append(box("hand", (w, l, 0.0003), (math.sin(a) * l / 2, math.cos(a) * l / 2, 0.0128), rot=(0, 0, -a), mat=ink, bev=0))
    lid = [lathe("lid", [(0, 0.0), (0.021, 0.0004), (0.0262, 0.003), (0.0272, 0.007), (0.0258, 0.0068), (0.020, 0.0030), (0, 0.0022)], at=(0.0, 0, 0), mat=metal((0.72, 0.70, 0.66), 0.2, (0.12, 0.11, 0.10), 0.3, 60.0, 0.05), seg=80)]; group(lid, (at[0] - 0.052 * math.cos(turn), at[1] - 0.052 * math.sin(turn), T + 0.004), (0, -0.25, turn), "lid")
    g = group(parts, (*at, T + 0.004), (0, 0, turn), "watch"); g.scale = (size,) * 3


def slate(at, turn):
    """The master's slate: three figures of the tide, one of them half rubbed out."""
    frame, face, chalk = timber((0.10, 0.060, 0.030), (0.30, 0.20, 0.11), "X", 60.0, 0.6, wear=0.8, dirt=0.7), N("slate"), plain((0.58, 0.57, 0.54), 0.95); c = face.coords(); face = face.done(face.bsdf(face.mix(face.noise(c, 14.0, 6, 0.7), (0.020, 0.022, 0.026), (0.060, 0.063, 0.068)), 0.6)); w, h = 0.185, 0.26
    g = [box("slate", (w, h, 0.005), (0, 0, 0.006), mat=face, bev=0.0005)] + [box("frame", (0.020, h + 0.04, 0.011), (s * (w / 2 + 0.008), 0, 0.006), mat=frame, bev=0.002) for s in (-1, 1)] + [box("frame", (w + 0.036, 0.020, 0.0112), (0, s * (h / 2 + 0.008), 0.006), mat=frame, bev=0.002) for s in (-1, 1)]
    def stroke(pts, r=0.0017): g.append(curve("chalk", [(x + 0.0006 * mnoise.noise((x * 300, y * 300, 1)), y + 0.0006 * mnoise.noise((x * 300, y * 300, 7)), 0.0088) for x, y in pts], r, chalk, res=5))
    def ring(x, y, a, b, k0=0.0, k1=6.4): return [(x + a * math.cos(k0 + (k1 - k0) * i / 14), y + b * math.sin(k0 + (k1 - k0) * i / 14)) for i in range(15)]
    stroke([(-0.055, 0.086), (-0.053, 0.060)]); stroke([(-0.036, 0.086), (-0.035, 0.060)]); stroke([(-0.054, 0.073), (-0.036, 0.073)])                                                   # H
    stroke([(-0.022, 0.085), (-0.016, 0.061), (-0.010, 0.078), (-0.003, 0.061), (0.003, 0.086)])                                                                                  # W
    stroke(ring(0.038, 0.079, 0.010, 0.008, 2.4, -2.2) + ring(0.038, 0.066, 0.011, 0.0085, 1.8, -2.6)); stroke(ring(0.064, 0.072, 0.008, 0.013))                                     # 3 0
    stroke([(-0.054, 0.030), (-0.053, 0.005), (-0.036, 0.004)]); stroke([(-0.022, 0.030), (-0.016, 0.006), (-0.010, 0.022), (-0.003, 0.006), (0.003, 0.031)]); stroke([(0.044, 0.030), (0.030, 0.013), (0.052, 0.013)]); stroke([(0.045, 0.020), (0.044, 0.002)])      # L W 4
    stroke([(-0.066, -0.018), (0.070, -0.015)], 0.0012); stroke(ring(-0.02, -0.050, 0.009, 0.013, 0.4, 4.4), 0.0011)
    lathe("chalkstick", [(0, 0), (0.0045, 0), (0.005, 0.045), (0, 0.046)], at=(0.045, -0.085, 0.0135), rot=(0, math.pi / 2, 0.7), mat=chalk, seg=20); group(g, (*at, T + 0.004), (0, 0, turn), "slate")


def _cutting_chart():
    """The corner of the bay where they are going, by the lamp: a harbour in a rocky shore, soundings, and what lies about on it."""
    company(); supper.table(False); castle.chart_sheet("chart", 1.12, 0.95, (0.30, 1.22, T + 0.002), 0.0, BAY, 0.03)
    lead = metal((0.17, 0.17, 0.18), 0.55); lathe("weight", [(0, 0), (0.030, 0.0), (0.031, 0.004), (0.028, 0.030), (0.020, 0.036), (0.008, 0.037), (0.006, 0.046), (0.0, 0.048)], at=(-0.205, 0.815, T + 0.006), mat=lead, seg=48, wobble=0.02)
    slate((-0.385, 1.10), 0.16); hands(4.55, 33, (-0.33, 0.845), -0.5); hung((-0.62, 1.30, 1.44), 1.2)
    area("fill", (0.2, 0.2, 1.7), (0, 1.1, T), (0.8, 0.8), 0.6, "sky")


def names(at, turn):
    """The first lieutenant's list: a long column of names in a quick hand that nobody could read from here, and a line ruled under the fiftieth."""
    n = N("names"); uv = n.coords("UV"); u, w, _ = n.sep(uv); rows = 40.0; r = n.math("FRACT", n.math("MULTIPLY", w, rows)); row = n.math("FLOOR", n.math("MULTIPLY", w, rows)); wig = n.noise(n.comb(n.math("MULTIPLY", u, 60.0), n.math("MULTIPLY", w, rows * 1.0), 0.0), 2.4, 3, 0.7)
    ink = n.math("LESS_THAN", n.math("ABSOLUTE", n.math("SUBTRACT", n.math("SUBTRACT", r, 0.5), n.math("MULTIPLY", n.math("SUBTRACT", wig, 0.5), 1.9))), 0.13); long = n.rng(n.noise(n.comb(0.0, row, 3.0), 1.7, 0, 0.5), 0.3, 0.7, 0.34, 0.66); gap = n.math("GREATER_THAN", n.noise(n.comb(n.math("MULTIPLY", u, 9.0), row, 8.0), 1.3, 1, 0.5), 0.36)
    page = n.math("MULTIPLY", n.math("MULTIPLY", n.math("GREATER_THAN", u, 0.14), n.math("LESS_THAN", u, long)), n.math("MULTIPLY", n.math("GREATER_THAN", w, 0.06), n.math("LESS_THAN", w, 0.95))); line = n.math("LESS_THAN", n.math("ABSOLUTE", n.math("SUBTRACT", w, 0.325)), 0.0022)
    m = n.done(n.bsdf(n.mix(n.math("MAXIMUM", n.math("MULTIPLY", n.math("MULTIPLY", ink, gap), page), n.math("MULTIPLY", line, n.math("MULTIPLY", n.math("GREATER_THAN", u, 0.08), n.math("LESS_THAN", u, 0.90)))), (0.66, 0.60, 0.47), (0.045, 0.032, 0.022)), 0.9)); group([P.sheet("list", 0.205, 0.40, 40, 70, 0.012, (0.5,), m, 4.0)], (*at, T + 0.006), (0, 0, turn), "list")


def _battery_chart():
    """Three in the afternoon: the whole bay across the table, by the last grey light from overhead."""
    company(); supper.table(False); castle.chart_sheet("chart", 1.12, 0.95, (0.10, 1.14, T + 0.002), 0.0, BAY, 0.055)
    group(P.inkstand(), (-0.40, 1.555 - 0.02, T + 0.006), (0, 0, 0.4), "ink"); q = P.quill(); group(q if isinstance(q, list) else [q], (-0.385, 1.545, T + 0.026), (0.30, 0.16, 0.8), "quill"); names((-0.545, 0.93), 0.13); skylight(46.0); area("door", (-0.55, -0.45, 1.5), (0.0, 1.6, 0.8), (1.5, 1.0), 5.0, "sky")


def hammer(at, turn, seed):
    r = 1.0 if seed else 0.88; ash = timber((0.12, 0.075, 0.040), (0.36, 0.25, 0.145), "X", 60.0, 0.55, wear=0.9, dirt=0.8); fe = iron(0.25)
    g = [curve("haft", [(0, 0, 0.022), (0.14, 0.003, 0.020), (0.30 * r, 0, 0.016)], 0.0125, ash, radii=[0.85, 1.0, 1.2], res=8), box("head", (0.034 * r, 0.098 * r, 0.034 * r), (0.0, 0, 0.022), mat=fe, bev=0.005, seg=3), box("face", (0.039 * r, 0.022, 0.039 * r), (0.0, 0.047 * r, 0.022), mat=fe, bev=0.006, seg=3)]; group(g, (*at, T + 0.004), (0, 0, turn), "hammer")


def spike(at, turn, l=0.085):
    v = [(-0.0042, -0.0042, 0), (0.0042, -0.0042, 0), (0.0042, 0.0042, 0), (-0.0042, 0.0042, 0), (-0.0009, -0.0009, l), (0.0009, -0.0009, l), (0.0009, 0.0009, l), (-0.0009, 0.0009, l), (-0.0062, -0.0062, -0.004), (0.0062, -0.0062, -0.004), (0.0062, 0.0062, -0.004), (-0.0062, 0.0062, -0.004)]
    o = mesh("spike", v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (8, 9, 1, 0), (9, 10, 2, 1), (10, 11, 3, 2), (11, 8, 0, 3), (11, 10, 9, 8)], metal((0.42, 0.43, 0.45), 0.34, (0.06, 0.045, 0.035), 0.4, 60.0, 0.1)); o.rotation_euler = (0, math.pi / 2, turn); o.location = (*at, T + 0.0105)


def canvas_bag(at, turn, floor, size=1.0, spill=True):
    """A seaman's canvas bag, thrown down on its side with its mouth open and its cord out."""
    m = deck.canvas((0.36, 0.32, 0.24)); v, f, nu, nv = [], [], 72, 44; rad = lambda t: 0.105 * min(1, 0.35 + 3.2 * t) * (1 - 0.16 * math.sin(t * 6)) * (1 if t < 0.86 else 1.05)
    for j in range(nv + 1):
        t = j / nv
        for i in range(nu):
            a = 2 * math.pi * i / nu; q = rad(t) * (1 + 0.13 * mnoise.noise((math.cos(a) * 1.6, math.sin(a) * 1.6, t * 4)) + 0.05 * math.sin(a * 5 + t * 9)); y, z = q * 1.30 * math.cos(a), q * math.sin(a); z = max(-0.055, z * (0.72 + 0.10 * mnoise.noise((t * 5, a, 3)))); z = z if z < 0.02 else 0.02 + (z - 0.02) * (0.62 + 0.38 * (0.5 + 0.5 * math.cos(t * 5.0))); v.append((t * 0.40 + 0.012 * math.sin(a * 3) * (t > 0.95), y, z + 0.057))
    for j in range(nv):
        for i in range(nu): f.append((j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i))
    f.append(tuple(range(nu))[::-1]); o = mesh("bag", v, f, m, True); s = o.modifiers.new("t", "SOLIDIFY"); s.thickness = 0.003; cord = curve("cord", [(0.37 + 0.05 * math.cos(k * 0.5) * (1 + k * 0.05), 0.14 + 0.012 * k, 0.006 + 0.003 * math.sin(k)) for k in range(14)], 0.0035, cloth((0.30, 0.24, 0.15), 900.0, 0.95, 0.3, 0.4), res=4); g = group([o, cord], (*at, floor), (0, 0, turn), "bag"); g.scale = (size,) * 3; return g


def _battery_table():
    """The gunner's bag turned out upon the green cloth: two hammers, twelve spikes, a coil of slow match."""
    company(); supper.table(False); g = N("baize"); c = g.coords(); w = g.noise(c, 700.0, 3, 0.7); green = g.done(g.bsdf(g.mix(g.noise(c, 6.0, 5, 0.6), (0.014, 0.050, 0.026), (0.030, 0.085, 0.045)), 0.97, normal=g.bump(w, 0.35, 0.0006), Sheen_Weight=0.2)); v, f, nx, ny = [], [], 160, 90
    for j in range(ny + 1):
        for i in range(nx + 1): x, y = -0.98 + 1.96 * i / nx, 0.70 + 0.88 * j / ny; v.append((x, y, T + 0.001 + 0.0022 * (0.5 + mnoise.noise((x * 4, y * 5, 2))) + 0.004 * math.exp(-((x * 0.4 + y - 1.32 + 0.03 * math.sin(x * 6)) / 0.014) ** 2)))
    for j in range(ny):
        for i in range(nx): q = j * (nx + 1) + i; f.append((q, q + 1, q + nx + 2, q + nx + 1))
    mesh("baize", v, f, green, True); council.roll((-0.02, 1.46, 0.004), 0.98, 0.034, 0.03); canvas_bag((-0.44, 1.25), -0.16, T + 0.004, 0.84)
    hammer((-0.30, 0.985), 0.24, 1); hammer((-0.20, 0.885), -0.08, 0); r = random.Random(5)
    for k in range(12): spike((0.045 + 0.030 * (k % 6) + r.uniform(-0.008, 0.008), 1.10 - 0.085 * (k // 6) + r.uniform(-0.016, 0.016)), 1.25 + r.uniform(-0.5, 0.5))      # none lies upon another, so that they may be counted
    match = cloth((0.24, 0.19, 0.125), 500.0, 0.95, 0.3, 0.5); pts = []
    for k in range(420): a = k * 0.12; q = 0.062 + 0.011 * math.sin(k * 0.05) + 0.005 * math.sin(k * 0.37); pts.append((0.335 + q * math.cos(a), 1.16 + 0.86 * q * math.sin(a), T + 0.009 + 0.034 * (k / 420) + 0.003 * math.sin(k * 0.21)))
    x, y, z = pts[-1]; pts += [(x + 0.02 * k, y - 0.012 * k - 0.0016 * k * k, max(T + 0.008, z - 0.010 * k)) for k in range(1, 8)]; curve("match", pts, 0.0048, match, res=2); curve("tie", [(0.335 + 0.040 + 0.024 * math.cos(t), 1.16 + 0.040 + 0.004 * math.sin(3 * t), T + 0.024 + 0.026 * math.sin(t)) for t in np.linspace(0, 6.2, 22)], 0.0022, cloth((0.10, 0.07, 0.045), 900.0, 0.95), res=3)
    hung((-0.40, 1.52, 1.62), 1.8); area("fill", (0.2, 0.2, 1.7), (0, 1.1, T), (0.8, 0.8), 0.7, "sky")


def low_coast(y=900.0, high=26.0, x0=-1500.0, x1=900.0):
    hills(x0, x1, y, high, lambda u: 0.55 + 0.28 * math.sin(u * 7 + 1) + 0.12 * math.sin(u * 19), 7.0, deep=500)


def _cutting_away():
    """The launch and the two cutters going away from her, close together, toward the land."""
    ship(); night(); sea(0.12, 0.06); low_coast()
    boat((0.3, 12.6), 1.36, 7.4, 10, True, aft="Ashby", seed=2); boat((-2.6, 20.5), 1.50, 6.6, 8, True, aft="Lisle", seed=3); boat((6.1, 24.5), 1.30, 6.6, 8, True, aft="Lisle", seed=4)


def _cutting_light():
    """The guard boat's lantern, low on the water between the land and the boats."""
    ship(); night(); sea(0.10, 0.05); harbour(); boat((-128, 455), 2.9, 5.5, 3, True, seed=5); lamp((-125.8, 454.4, 1.25), 0.26, 14, 60)


def _cutting_shore():
    """One window high among the houses, and a dog on the quay's end."""
    ship(); night(); sea(0.10, 0.05); harbour(True); d, k = plain((0.010, 0.009, 0.008), 0.9), (VX + 88, VY - 1.0, 4.3)
    g = [curve("dogback", [(-0.42, 0, 0.62), (0.0, 0, 0.60), (0.40, 0, 0.68)], 0.17, d, radii=[0.8, 1.0, 1.15], res=6), curve("dogneck", [(0.36, 0, 0.70), (0.58, 0, 0.98)], 0.12, d, res=4), curve("doghead", [(0.52, 0, 0.98), (0.70, 0, 1.03), (0.90, 0, 1.00)], 0.11, d, radii=[1.1, 1.0, 0.5], res=5), curve("dogtail", [(-0.50, 0, 0.66), (-0.72, 0, 0.92), (-0.70, 0, 1.12)], 0.045, d, res=5), curve("ear", [(0.60, 0.05, 1.05), (0.56, 0.05, 1.20)], 0.05, d, radii=[1, 0.2], res=3)] + [curve("dogleg", [(x, y, 0.60), (x + 0.02, y, 0.0)], 0.055, d, res=3) for x in (-0.38, 0.36) for y in (-0.09, 0.09)]
    group(g, k, (0, 0, 0.0), "dog").scale = (1.25,) * 3


def _cutting_muskets():
    """Muskets all in one place by the quay, in their own smoke, and a small vessel's masts before it."""
    ship(); night((0.027, 0.030, 0.037)); sea(0.10, 0.05); harbour(); r = random.Random(8); x0, y0 = VX + 34, VY - 9
    lugger((x0 + 4, y0 - 15), 2.95, 0.02)
    for o in [o for o in bpy.data.objects if o.name.startswith("lug.") or o.name == "lug" or o.name.startswith("yard")]: bpy.data.objects.remove(o)            # she has made no sail yet
    for k in range(27): a = r.gauss(0, 13); low = r.random() < 0.45; musket((x0 + a, y0 + (r.uniform(-3, 3) if low else r.uniform(5, 9)), (2.4 + r.uniform(-0.4, 0.8)) if low else 5.6 + r.uniform(-0.3, 0.5)), r.uniform(0, 3.1), 1.25, 420, r)
    for k in range(7): smoke((x0 + r.gauss(0, 13), y0 + r.uniform(-4, 6), 6.5 + r.uniform(-1.5, 4)), (r.uniform(8, 13), 6, r.uniform(3.5, 6)), 0.10, 1.0 + k)


def _cutting_sails():
    """She comes away from the land, with one sail set, the other half up, and two boats close under her side."""
    ship(); night((0.040, 0.044, 0.052)); sea(0.10, 0.05); harbour(); lugger((-52, 196), 3.50, 0.52); boat((-36.5, 181.0), 3.40, 6.6, 7, True, seed=6); boat((-57.0, 178.0), 3.60, 6.6, 6, True, seed=7)


def _cutting_dark():
    """The master at the rail, with his back to us, and nothing to look at."""
    ship(); night((0.031, 0.034, 0.041)); sea(0.12, 0.05); low_coast(1000, 30)
    man("Penhallow", "stooping", (-10.75, 3.35), math.pi - 0.22, DECK, bend=0.42, nod=-0.18, tone=((0.020, 0.024, 0.036), (0.05, 0.05, 0.05)), hair=(0.22, 0.21, 0.19), hat="round")


def sidelamp(at, turn=0.5, shade=None):
    deck.lantern(at, turn)
    if shade is not None: a = shade; box("shade", (0.24, 0.012, 0.36), (at[0] + 0.14 * math.cos(a), at[1] + 0.14 * math.sin(a), DECK + 0.20), (0, 0, a + math.pi / 2), mat=deck.canvas((0.10, 0.085, 0.06)), bev=0)


def wet():
    """Puddles on her planks by the gangway, where men have come in out of the sea."""
    n = N("puddle"); m = n.done(n.bsdf((0.075, 0.055, 0.036), 0.04, Specular_IOR_Level=0.8)); r = random.Random(3)
    for k in range(16):
        x, y, s = GANG + r.gauss(0, 0.42), 4.15 - abs(r.gauss(0, 0.55)), r.uniform(0.05, 0.20); mesh("wet", [(x + s * (1 + 0.35 * mnoise.noise((math.cos(a), math.sin(a), k * 3.0))) * math.cos(a), y + 0.62 * s * (1 + 0.35 * mnoise.noise((math.cos(a), math.sin(a), k * 3.0 + 1))) * math.sin(a), DECK + 0.0016 + 0.0001 * k) for a in np.linspace(0, 2 * math.pi, 30, False)], [tuple(range(30))], m)


def _cutting_back():
    """The first of them coming level with the deck, by a lantern held low; the rest below him in the boat, looking up."""
    ship(True); night(); sea(0.12, 0.05); wet(); sidelamp((GANG - 0.95, 4.02), 0.5); low_coast(900, 22)
    man("Ashby", "listening", (GANG + 0.02, 5.02), -0.06, DECK - 1.24, bend=0.16, nod=-0.10, tone=(NAVY, SLOP), hat="round"); boat((GANG + 0.5, 6.15), 0.04, 7.2, 10, False, up=0.42, seed=9)
    q = point("below", (GANG - 0.6, 5.3, 1.55), 2.2, 0.06, "lantern"); q.data.color = (1, 1, 1)


def footmarks():
    """Wet marks of boots coming in from the gangway, and the sand they brought."""
    n = N("bootwet"); m = n.done(n.bsdf((0.095, 0.070, 0.045), 0.10, Specular_IOR_Level=0.7)); r = random.Random(6); sole = [(0.0, -0.135), (0.032, -0.125), (0.036, -0.08), (0.028, -0.03), (0.036, 0.03), (0.046, 0.08), (0.036, 0.125), (0.0, 0.142), (-0.034, 0.122), (-0.042, 0.075), (-0.034, 0.02), (-0.026, -0.03), (-0.034, -0.08), (-0.030, -0.125)]
    for path in range(5):
        x, y, a = GANG + r.uniform(-0.34, 0.34), 4.25, math.pi + r.uniform(-0.5, 0.5)
        for k in range(8):
            s = 0.10 if k % 2 else -0.10; c, d = math.cos(a), math.sin(a); mesh("boot", [(x + s * c + 1.05 * (u * c - w * d), y + s * d + 1.05 * (u * d + w * c), DECK + 0.0018 + 0.00006 * (path * 8 + k)) for u, w in sole], [tuple(range(len(sole)))], m); x -= 0.34 * d; y += 0.34 * c; a += r.uniform(-0.14, 0.14)
    sand = plain((0.46, 0.37, 0.235), 0.95); g = []
    for k in range(900): u = r.random(); x, y = GANG + r.gauss(0, 0.30 + 0.35 * u), 4.30 - 2.2 * u * r.random(); s = r.uniform(0.0025, 0.0065); g.append(box("grain", (s, s, s * 0.6), (x, y, DECK + s * 0.3), (0, 0, r.random() * 3), sand, 0))
    join(g, "sand")


def _battery_back():
    """What has been brought back: a bag with a hammer half out of it, sand, and the marks of wet boots; the rest wait below in the boat."""
    ship(True); night(); sea(0.12, 0.05); footmarks(); sidelamp((GANG - 1.00, 3.62), 0.5); low_coast(900, 22)
    canvas_bag((GANG - 0.38, 2.98), -0.50, DECK, 1.35); was = set(bpy.data.objects); hammer((0, 0), 0, 1)
    h = next(o for o in set(bpy.data.objects) - was if o.type == "EMPTY"); h.location, h.rotation_euler = (GANG + 0.33, 2.60, DECK + 0.006), (0, 0, math.pi - 0.42)
    boat((GANG + 0.35, 6.05), 0.05, 7.2, 10, False, band=True, up=0.15, seed=11); boat((GANG + 1.2, 8.6), 0.1, 6.6, 8, False, band=True, seed=12); point("below", (GANG - 0.5, 5.2, 1.7), 2.6, 0.06, "lantern")


def _battery_away():
    """They go over her side one at a time, each with the white strip on his arm."""
    ship(True); night((0.031, 0.034, 0.041)); sea(0.12, 0.05); sidelamp((-2.75, 2.15), 0.2); point("below", (GANG - 0.6, 5.4, 1.7), 1.6, 0.06, "lantern"); k = dict(band=True, coat=False, tone=((0.022, 0.028, 0.050), (0.055, 0.055, 0.060)))
    man("Ashby", "listening", (GANG + 0.16, 5.02), math.pi + 0.10, DECK - 0.86, bend=0.18, nod=0.25, hat="cap", **k); man("Lisle", "lap", (GANG - 0.05, 4.26), math.pi - 0.10, DECK, bend=0.30, nod=0.22, step=0.55, hat="round", **k)
    man("Ashby", "listening", (-1.22, 3.02), math.pi - 0.35, DECK, bend=0.12, nod=0.1, hat="cap", **k); man("Lisle", "lap", (GANG + 1.05, 3.35), math.pi + 0.75, DECK, bend=0.08, nod=0.05, hat="cap", **k)
    boat((GANG + 1.3, 6.2), 0.03, 7.2, 8, False, band=True, seed=13); boat((GANG + 6.0, 7.9), 0.12, 6.6, 8, False, band=True, seed=14)


def _battery_lantern(road=False):
    ship(); night(); sea(0.10, 0.05); y, z = headland(); x = HX - 6
    for h in (3.8, 5.7): lamp((x, y - 1.2, z + h), 0.34, 5, 26, path=False)
    curve("staff", [(x + 0.3, y - 0.8, z + 2), (x + 0.3, y - 0.8, z + 6.2)], 0.05, plain((0.03, 0.02, 0.015), 0.9), res=2)
    if road:
        for k, u in enumerate((0, 9, 16.5, 27, 35, 45)): xx = HX - 40 - u * 1.05; yy = HY - 8 + u * 0.12; lamp((xx, yy, max(ground(xx, yy), 4) + 1.6), 0.26, 4, 12, path=False)


def _battery_road(): _battery_lantern(True)


def _battery_muskets():
    """The wall black against the smoke of the muskets behind it, with men on the top of it."""
    ship(); night((0.027, 0.030, 0.037)); sea(0.10, 0.05); y, z = headland(); r = random.Random(3)
    for k in range(17): musket((HX + r.uniform(-24, 24), y + r.uniform(5, 13), z + r.uniform(1.2, 3.6)), r.uniform(0, 3.1), 1.1, 2200, r)
    for k in range(9): smoke((HX + r.uniform(-24, 24), y + r.uniform(8, 16), z + r.uniform(3, 9)), (r.uniform(9, 14), 6, r.uniform(4, 7)), 0.11, 20.0 + k)
    for k, (dx, a, b) in enumerate(((-19, 0.1, 0.2), (-11.5, 1.2, 0.5), (-8.8, 0.5, 0.15), (2.3, 2.6, 0.35), (9, 0.2, 0.1), (13, 3.6, 0.45), (21, 1.8, 0.2))): man("Ashby" if k % 2 else "Lisle", "listening" if k % 2 else "lap", (HX + dx, y), a, z + 3.05, bend=b, hat="cap", coat=False)


def _battery_dark():
    """The same head by starlight, and nothing on it; her rail in the near corner, with a night-glass."""
    ship(); night((0.043, 0.047, 0.055)); sea(0.10, 0.06); headland(); p = under("battery-dark", 0.17, 0.845); group(P.spyglass(L=0.58), (p.x - 0.02, p.y, p.z + 0.030), (0, math.pi / 2, 0.10), "nightglass")


def _battery_fire():
    """The magazine: fire standing up behind the broken wall, stones in the air, the sea red, and two boats on it."""
    ship(); night((0.024, 0.026, 0.032)); sea(0.13, 0.07); y, z = headland(True); r = random.Random(7)
    n = N("fire"); c = n.coords(); q = n.sep(c); rr = n.node("ShaderNodeVectorMath", operation="LENGTH"); n.put(rr.inputs[0], n.vmath("MULTIPLY", c, (1.0, 1.0, 0.0))); wide = n.rng(q[2], -1.0, 1.0, 0.42, 0.95); edge = n.math("SUBTRACT", wide, rr.outputs["Value"]); lump = n.math("MULTIPLY", n.math("SUBTRACT", n.noise(n.map(c, (1, 1, 0.75)), 2.6, 7, 0.68), 0.5), 1.7); d = n.rng(n.math("ADD", edge, lump), 0.05, 0.45); d = n.math("MULTIPLY", d, n.rng(q[2], 1.0, 0.35, 0.0, 1.0, True)); hot = n.math("MULTIPLY", d, n.rng(q[2], -1.0, 0.75, 1.0, 0.03))
    v = n.node("ShaderNodeVolumePrincipled"); n.put(v.inputs["Color"], (0.35, 0.30, 0.26)); n.put(v.inputs["Density"], n.math("MULTIPLY", d, 0.16)); n.put(v.inputs["Emission Color"], n.ramp(hot, [(0.0, (0.55, 0.035, 0.004)), (0.35, (1.0, 0.15, 0.015)), (0.8, (1.0, 0.50, 0.12))])); n.put(v.inputs["Emission Strength"], n.math("MULTIPLY", n.math("POWER", hot, 2.0), 2.6)); n.put(n.out.inputs["Volume"], v.outputs[0])
    o = lathe("fire", [(0, -1), (1, -1), (1, 1), (0, 1)], at=(HX + 3, y + 13, z + 25), mat=n.m, seg=24); o.scale = (22, 13, 26); o.lightgroup = "fire"
    for k in range(3): p = point("blast", (HX + 3 + 7 * (k - 1), y + 8, z + 9 + 6 * (k == 1)), 2.5e5, 5.0, "fire"); p.data.color = (1.0, 0.34, 0.08)
    p = point("blast", (HX + 4, y + 2, z + 38), 1.3e5, 4.0, "fire"); p.data.color = (1.0, 0.36, 0.09)
    for k in range(8): smoke((HX + 3 + r.gauss(0, 15), y + 15 + r.uniform(-4, 8), z + 47 + r.uniform(-8, 10)), (r.uniform(16, 26), 12, r.uniform(9, 14)), 0.10, 40.0 + k)
    stone = deck.granite_far((0.12, 0.11, 0.10))
    for k in range(80): a, q = r.uniform(0.25, 2.9), r.uniform(12, 52); s = r.uniform(0.35, 1.5); b = deck.rough_box((s, s * 0.8, s * 0.7), (HX + 3 + q * math.cos(a) * 1.1, y + r.uniform(-8, 6), z + 4 + q * math.sin(a) * 0.95), stone); b.rotation_euler = (r.random() * 3, r.random() * 3, r.random() * 3)
    boat((-46.0, 128.0), 5.3, 6.8, 8, True, seed=15); boat((-53.0, 176.0), 5.1, 6.8, 8, True, seed=16)


def _battery_beach():
    """The foot of a dark slope, muskets there, and two boats putting off with men still coming in over their sides."""
    ship(); night((0.035, 0.038, 0.046)); sea(0.12, 0.05); hills(-520, 120, 392, 40, lambda u: (0.62 + 0.25 * math.sin(u * 5 + 0.5) + 0.08 * math.sin(u * 17)) * ease_(1.0, 0.82, u), 11.0, deep=240, steep=9); r = random.Random(21); bx, by = -118.0, 352.0
    n = N("sand"); c = n.coords(); m = n.done(n.bsdf(n.mix(n.noise(c, 0.25, 6, 0.65), (0.115, 0.098, 0.072), (0.215, 0.185, 0.135)), 0.95, normal=n.bump(n.noise(c, 0.9, 5, 0.6), 0.5, 0.2))); v, f, nx, ny = [], [], 140, 30
    for j in range(ny + 1):
        for i in range(nx + 1): u, w = i / nx, j / ny; x = -330 + 420 * u; v.append((x, by - 6 + 5 * mnoise.noise((x * 0.02, 0, 0)) + 70 * w, -0.9 + 5.5 * w ** 1.1 + 0.35 * mnoise.noise((x * 0.06, w * 5, 2))))
    for j in range(ny):
        for i in range(nx): q = j * (nx + 1) + i; f.append((q, q + 1, q + nx + 2, q + nx + 1))
    mesh("sand", v, f, m, True)
    for k in range(15): musket((bx - 12 + r.gauss(0, 22), 396 + r.uniform(-5, 7), 5.0 + r.uniform(-0.6, 2.2)), r.uniform(0, 3.1), 0.95, 300, r)
    for k in range(5): smoke((bx - 12 + r.gauss(0, 20), 399 + r.uniform(-3, 4), 7.6 + r.uniform(-1, 2)), (r.uniform(7, 11), 5, r.uniform(2.5, 4)), 0.10, 60.0 + k)
    for k, (dx, dy, t) in enumerate(((0, -11, -1.35), (17, -8, -1.75))):
        boat((bx + dx, by + dy), t, 7.0, 6, k == 0, band=True, seed=17 + k)
        for i, (a, b, s, bend) in enumerate(((-3.0, 1.3, -0.55, 0.55), (-3.8, -0.6, -0.45, 0.35), (-1.6, 1.9, -0.75, 0.70), (-5.4, 0.8, -0.2, 0.30))): c_, s_ = math.cos(t), math.sin(t); man("Ashby" if i % 2 else "Lisle", "listening" if i % 2 else "lap", (bx + dx + a * c_ - b * s_, by + dy + a * s_ + b * c_), t + math.pi / 2 + 0.2 * i, s, bend=bend, hat="cap", band=True, coat=False)
    for i in range(5): man("Ashby", "listening", (bx + 4 + r.uniform(-14, 22), by + 6 + r.uniform(0, 9)), r.uniform(-0.6, 0.6), 0.6, bend=0.35, step=0.5, hat="cap", band=True, coat=False)
