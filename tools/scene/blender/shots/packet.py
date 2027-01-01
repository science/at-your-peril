"""
The Weymouth packet, a cutter, going out by the castle at Gorey with the news, close-hauled and wet (docs/design/level-3-the-news.md, `m3-cutter-away`). The game has no cutter of her size, so she is
built here: nineteen metres on deck, one mast, a gaff mainsail on a boom far longer than she is broad, a foresail and a jib on a long running bowsprit. All of plain figures; on the processor alone, or the card:
  THREADS=6 SET=packet ../week.sh m3-cutter-away <folder> 24 0.25
In her own measure X runs forward, Y to larboard and Z up from the water; the wind is from larboard. The camera looks along +Y, which is north-north-east, and the sun has just risen to the right.
"""
import hurt
from hurt import *  # noqa: F403

GROUPS = [*hurt.GROUPS]
VIEWS = {"m3-cutter-away": view((0.0, 0.0, 2.9), (3.0, 39.0, 7.3), 40)}
HEADING, HEEL, PITCH, AT = math.radians(36), math.radians(13), math.radians(-2.5), (-0.6, 39.0, -0.10)
L0, L1 = -9.4, 9.6


def beam(x):
    """Half her breadth at the rail: full forward, as they were, and narrowing a little to the transom."""
    t = (x - L0) / (L1 - L0); return 3.05 * min(1.0, (max(0, 1 - t) / 0.42) ** 0.55) * (0.74 + 0.26 * math.sin(min(1.0, t / 0.5) * math.pi / 2))


def rail(x): return 1.62 + 0.0062 * (x + 1.5) ** 2 + (0.012 * max(0, x) if x > 0 else 0)


def hull():
    black, white, red, wale = plain((0.014, 0.013, 0.013), 0.45), plain((0.50, 0.46, 0.36), 0.6), plain((0.16, 0.022, 0.016), 0.6), plain((0.34, 0.19, 0.05), 0.55); out = []; xs = np.linspace(L0, L1 - 0.02, 70)
    rows = [(0.0, -0.05, 0), (-0.05, 1.0, 0), (-0.30, 1.0, 1), (-0.48, 1.005, 0), (-1.05, 0.99, 0), (-1.60, 0.90, 0), (-2.2, 0.62, 2), (-2.8, 0.15, 2)]      # from the rail down, as shares of her breadth
    def skin(name, a, b, mat, grow=0.0):
        v = []; f = []
        for s in (1, -1):
            o = len(v)
            for x in xs:
                for d, w, _ in (a, b): v.append((x, s * (beam(x) * w + grow), rail(x) + d))
            for i in range(len(xs) - 1): q = o + 2 * i; f.append((q, q + 2, q + 3, q + 1))
        out.append(mesh(name, v, f, mat, True))
    R_ = [(-0.0, 1.0, 0), (-0.28, 1.0, 0), (-0.44, 1.005, 0), (-0.95, 0.99, 0), (-1.45, 0.92, 0), (-2.1, 0.62, 0), (-2.8, 0.10, 0)]
    for k, m in enumerate((black, wale, black, black, white, white)): skin("side", R_[k], R_[k + 1], m, 0.02 if k == 1 else 0)
    skin("inside", (0.0, 0.965, 0), (-0.72, 0.955, 0), red)
    y = beam(L0); z = rail(L0); out.append(mesh("transom", [(L0, -y, z), (L0, y, z), (L0 + 0.35, y * 0.95, z - 1.2), (L0 + 0.5, y * 0.5, z - 2.0), (L0 + 0.5, -y * 0.5, z - 2.0), (L0 + 0.35, -y * 0.95, z - 1.2)], [(0, 1, 2, 3, 4, 5)], black)); out.append(box("moulding", (0.06, 2 * y, 0.10), (L0 - 0.02, 0, z - 0.42), mat=wale, bev=0.01))
    for s in (-1, 1): out.append(box("stern window", (0.03, 0.44, 0.30), (L0 + 0.04, s * 0.62, z - 0.78), rot=(0, 0.28, 0), mat=plain((0.05, 0.055, 0.06), 0.08), bev=0.01))
    cap = timber((0.07, 0.042, 0.022), (0.24, 0.155, 0.085), "X", 40.0, 0.6, wear=0.7)
    for s in (1, -1): out.append(curve("cap", [(x, s * (beam(x) - 0.03), rail(x) + 0.02) for x in xs], 0.055, cap))
    out.append(box("taffrail", (0.13, 2 * y, 0.08), (L0 + 0.02, 0, z + 0.02), mat=cap, bev=0.01))
    dk = deck.planking(); out.append(mesh("her deck", [(x, s * beam(x) * 0.96, rail(x) - 0.72) for x in xs for s in (1, -1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(xs) - 1)], dk, True))
    D = lambda x: rail(x) - 0.72
    for x, y_, a, b, h in ((-4.6, 0, 1.5, 1.1, 0.5), (-0.6, 0, 1.7, 1.3, 0.42), (5.4, 0, 0.9, 0.9, 0.4)): out.append(box("hatch", (a, b, h), (x, y_, D(x) + h / 2), mat=cap, bev=0.03)); out.append(box("cover", (a + 0.1, b + 0.1, 0.06), (x, y_, D(x) + h), mat=plain((0.05, 0.048, 0.042), 0.8), bev=0.02))
    out.append(box("windlass", (0.35, 2.4, 0.35), (6.6, 0, D(6.6) + 0.45), mat=cap, bev=0.06))
    for s in (1, -1):
        for x in (-2.8, 0.9): out.append(lathe("gun", [(0, 0), (0.10, 0), (0.11, 0.10), (0.085, 0.5), (0.07, 1.0), (0.085, 1.06), (0.05, 1.08), (0, 1.0)], at=(x, s * 1.45, D(x) + 0.42), rot=(-s * math.pi / 2, 0, 0), mat=iron(0.3), seg=20)); out.append(box("carriage", (0.35, 0.85, 0.28), (x, s * 1.65, D(x) + 0.2), mat=red, bev=0.02))
    out.append(curve("tiller", [(L0 + 0.15, 0, z - 0.02), (L0 + 1.1, -0.05, z + 0.10), (L0 + 2.1, -0.28, z + 0.08)], 0.055, cap, radii=[1.5, 1.1, 0.8]))
    return out


def cloth_of(name, a, b, c, d, belly, mat, seams=9):
    """A sail of four corners (tack, clew, peak, throat; of three if two are one), bellied out to leeward, which is -Y."""
    a, b, c, d = map(Vector, (a, b, c, d)); nu, nv, v, uv = 44, 60, [], []
    for j in range(nv + 1):
        t = j / nv
        for i in range(nu + 1):
            u = i / nu; p = (a.lerp(b, u)).lerp(d.lerp(c, u), t); deep = belly * (math.sin(math.pi * min(1, u * 1.25) ** 0.8) if u < 0.8 else math.sin(math.pi * 1.0) + max(0, (1 - u) / 0.2) * 0.0 + 0.55 * (1 - u) / 0.2) * math.sin(math.pi * (0.12 + 0.80 * t)) ** 0.8
            p = p + Vector((0, -deep - 0.02 * mnoise.noise((u * 9, t * 9, 1)), 0)); v.append(tuple(p)); uv.append((u, t))
    f = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    return mesh(name, v, f, mat, True, uv)


def sailcloth(seams):
    n = N("sailcloth%d" % seams); u, v, _ = n.sep(n.coords("UV")); line = n.math("LESS_THAN", n.math("FRACT", n.math("MULTIPLY", u, float(seams))), 0.035); blot = n.noise(n.coords("UV"), 5.0, 6, 0.6); reef = n.math("LESS_THAN", n.math("ABSOLUTE", n.math("SUBTRACT", n.math("FRACT", n.math("MULTIPLY", v, 8.0)), 0.5)), 0.03); reef = n.math("MULTIPLY", reef, n.math("LESS_THAN", v, 0.40))
    col = n.mix(blot, (0.60, 0.54, 0.41), (0.42, 0.37, 0.27)); col = n.mix(n.math("MULTIPLY", n.math("MAXIMUM", line, reef), 0.35), col, (0.20, 0.17, 0.12)); return n.done(n.mixsh(0.38, n.bsdf(col, 0.9), n.shader("ShaderNodeBsdfTranslucent", Color=col)))


def rig():
    spar, tar = timber((0.10, 0.060, 0.030), (0.32, 0.21, 0.11), "Z", 50.0, 0.5, wear=0.5), plain((0.018, 0.015, 0.012), 0.8); hemp = plain((0.20, 0.15, 0.09), 0.9); out = []
    M, top, hounds = 2.6, 21.6, 14.8; lean = lambda z: (M - 0.035 * z, 0, z); pole = lambda n, pts, r, **k: out.append(curve(n, pts, r, k.pop("mat", spar), **k))
    pole("mast", [lean(0.8), lean(8), lean(16.4)], 0.215, radii=[1.0, 1.0, 0.75]); pole("topmast", [lean(14.4), lean(top)], 0.10, radii=[1.0, 0.6])
    a = math.radians(13); boom = lambda d, z: (M - 0.3 - d * math.cos(a), -d * math.sin(a), z); b1, b2 = boom(0, 2.65), boom(13.9, 3.55); g = math.radians(18); gaff = lambda d, z: (M - 0.5 - d * math.cos(g), -d * math.sin(g), z); g1, g2 = gaff(0, 11.9), gaff(8.0, 16.9)
    pole("boom", [b1, boom(7, 3.1), b2], 0.16, radii=[0.8, 1.0, 0.7]); pole("gaff", [g1, g2], 0.105, radii=[1, 0.7]); pole("bowsprit", [(6.6, 0.25, 1.75), (17.6, 0.25, 2.9)], 0.15, radii=[1, 0.6]); pole("yard", [(M + 0.3 + 0.55, 3.9, 13.6), (M + 0.3, 0, 13.7), (M + 0.3 - 0.55, -3.9, 13.6)], 0.10, radii=[0.6, 1.0, 0.6])
    out.append(cloth_of("mainsail", boom(0.15, 2.95), boom(13.5, 3.80), gaff(7.8, 16.65), gaff(0.1, 11.75), 0.85, sailcloth(17))); out.append(cloth_of("foresail", (9.3, 0, 2.7), (3.9, -1.55, 2.75), (3.15, -0.15, 13.0), (3.35, 0, 13.2), 0.45, sailcloth(8))); out.append(cloth_of("jib", (16.6, 0.15, 3.3), (6.9, -1.75, 4.1), (3.25, -0.12, 15.6), (3.55, 0, 15.9), 0.75, sailcloth(10)))
    for s in (1, -1):
        for k in range(4): pole("shroud", [lean(hounds), (M - 0.9 + 0.62 * k - 0.3, s * (beam(M) + 0.05), rail(M) - 0.1)], 0.018, mat=tar)
        for z in np.arange(2.3, 12.5, 0.42): q = (z - 1.6) / (hounds - 1.6); w = (1 - q); pole("ratline", [(M - 1.2 * w - 0.035 * z * q, s * (beam(M) + 0.05) * w, z), (M + 0.66 * w - 0.035 * z * q, s * (beam(M) + 0.05) * w, z)], 0.008, mat=tar)
        pole("backstay", [lean(hounds + 0.3), (-3.8, s * (beam(-3.8)), rail(-3.8))], 0.015, mat=tar)
    pole("forestay", [lean(hounds), (9.5, 0, 2.3)], 0.024, mat=tar); pole("lift", [lean(15.6), b2], 0.012, mat=tar); pole("topmast stay", [lean(top - 0.3), (17.5, 0.25, 2.95)], 0.010, mat=tar); pole("bobstay", [(17.4, 0.25, 2.8), (9.6, 0, 0.4)], 0.02, mat=tar)
    for q in (0.3, 0.75): pole("peak halyard", [lean(15.8), gaff(8 * q, 11.9 + 5 * q)], 0.010, mat=hemp)
    for d in (11.2, 11.5): pole("sheet", [boom(d, 3.35), (L0 + 0.5, -0.3, rail(L0) - 0.3)], 0.014, mat=hemp)
    red = plain((0.30, 0.02, 0.02), 0.9); v = []
    for i in range(22): u = i / 21; v += [(g2[0] - 0.15 - 1.75 * u + 0.09 * math.sin(u * 9), g2[1] - 1.65 * u - 0.10 * math.sin(u * 9), g2[2] - 0.2 - 0.25 * u + h + 0.06 * math.sin(u * 8 + h)) for h in (-1.35, 0.0)]
    out.append(mesh("ensign", v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(21)], red, True)); return out


def crew():
    """Who is on her deck, each at his own work: the officer right aft who looks back, the man at the tiller, one at the mainsheet, one on his knees at the pump, two forward at a halyard and a coil."""
    D = lambda x: rail(x) - 0.72; oil, out = {"coat": (0.10, 0.075, 0.030), "breeches": (0.11, 0.10, 0.09), "hair": (0.20, 0.13, 0.07)}, []
    out.append(person("Lisle", {"arm_l": ((0.45, -0.10, -0.85), (0.55, 0.30, -0.45)), "arm_r": ((0.25, 0.55, -0.55), (-0.45, 0.45, 0.75)), "turn": -14, "lean": 6, "nod": 2}, (-8.35, 1.15), face(-1, -0.25), D(-8.35), wear=("coat", "hat:round"), tone=oil, seed=1, tall=1.0)[0])
    out.append(hurt.seaman(1, {**folk.POSES["stands"], "arm_l": ((0.20, 0.45, -0.85), (-0.35, 0.85, -0.25)), "arm_r": ((0.30, 0.50, -0.80), (-0.10, 0.95, -0.15)), "bend": 12, "nod": -16}, (-7.5, 0.55), face(0.35, -1), D(-7.5), hat="hat:round")[0])
    out.append(hurt.seaman(4, {**folk.POSES["pulls"], "leg_l": ((0.10, 0.75, -0.62), (0.02, 0.30, -0.95)), "leg_r": ((0.14, 0.30, -0.95), (0.02, -0.20, -0.98)), "bend": -16, "nod": -10}, (-6.2, -1.15), face(-1, 0.1), D(-6.2), hat="hat:cap")[0])
    out.append(hurt.seaman(2, {**folk.POSES["kneels"], "turn": 24}, (-2.0, 1.25), face(0.4, -1), D(-2), hat="hat:cap")[0]); out.append(hurt.seaman(5, {"arm_l": ((0.15, 0.55, 0.80), (-0.10, 0.25, 0.95)), "arm_r": ((0.15, 0.80, 0.25), (-0.15, 0.45, 0.80)), "bend": -8, "nod": -22}, (2.0, 0.85), face(1, -0.3), D(2.0), hat="hat:cap")[0])
    out.append(hurt.seaman(3, {**folk.POSES["stoops"], "turn": -18}, (4.6, -1.0), face(0.6, 1), D(4.6), hat="hat:round")[0]); return out


def water():
    """Short steep seas running from the left, and the broken white that she leaves and that she throws from her bow."""
    n = N("seas"); c = n.coords(); foam = n.noise(n.map(c, (0.9, 0.5, 1)), 1.3, 8, 0.72); _, _, z = n.sep(c); x, y, _ = n.sep(c)
    ca, sa = math.cos(HEADING), math.sin(HEADING); along = n.math("ADD", n.math("MULTIPLY", n.math("SUBTRACT", x, AT[0]), sa), n.math("MULTIPLY", n.math("SUBTRACT", y, AT[1]), ca)); across = n.math("ABSOLUTE", n.math("SUBTRACT", n.math("MULTIPLY", n.math("SUBTRACT", x, AT[0]), ca), n.math("MULTIPLY", n.math("SUBTRACT", y, AT[1]), sa)))
    wake = n.math("MULTIPLY", n.rng(across, 2.9, 1.3), n.math("MULTIPLY", n.rng(along, -6.0, -9.0), n.rng(along, -36.0, -14.0))); side = n.math("MULTIPLY", n.math("MULTIPLY", n.rng(across, 4.6, 3.3), n.rng(across, 1.5, 2.3)), n.math("MULTIPLY", n.rng(along, -11.0, -4.0), n.rng(along, 12.0, 9.0)))
    w = n.math("MAXIMUM", n.math("MULTIPLY", n.rng(z, 0.34, 0.62), n.rng(foam, 0.46, 0.56)), n.math("MULTIPLY", n.math("MAXIMUM", wake, side), n.rng(foam, 0.38, 0.54))); h = n.math("ADD", n.noise(n.map(c, (1.2, 2.0, 1)), 1.0, 6, 0.65), n.math("MULTIPLY", n.noise(c, 6.0, 4, 0.6), 0.25))
    m = n.done(n.bsdf(n.mix(w, (0.016, 0.040, 0.040), (0.72, 0.72, 0.68)), n.mix(w, (0.10,) * 3, (0.9,) * 3), normal=n.bump(h, 0.7, 0.16), IOR=1.33)); X, Y = np.linspace(-62, 78, 330), np.concatenate([np.linspace(1.2, 70, 330), np.linspace(71, 260, 120)]); W_ = len(X)
    def high(x, y):
        q = (x * 0.94 - y * 0.34); a = q * 0.52 + 1.5 * mnoise.noise((x * 0.05, y * 0.05, 3.0)); k = 1 - min(1, y / 420); near = 0.62 * math.sin(a) + 0.22 * math.sin(2 * a + 0.6) + 0.30 * mnoise.noise((x * 0.22, y * 0.16, 5.0)) + 0.12 * mnoise.noise((x * 0.7, y * 0.5, 9.0)); return 0.62 * k * near
    mesh("seas", [(x, y, high(x, y)) for y in Y for x in X], [(j * W_ + i, j * W_ + i + 1, (j + 1) * W_ + i + 1, (j + 1) * W_ + i) for j in range(len(Y) - 1) for i in range(W_ - 1)], m, True)
    spray = plain((0.80, 0.80, 0.76), 0.9); r = random.Random(7)
    for k in range(900):
        t = r.random() ** 1.5; s = 0.016 + 0.05 * r.random() ** 3; u, side_ = 8.6 - 9.0 * t, 1.5 + 2.2 * t + r.gauss(0, 0.5); z = max(0.1, 1.5 + 3.0 * math.sin(math.pi * min(1, t * 1.25)) * r.random() - 1.2 * t); px, py = u, side_ if k % 3 else -side_ - 0.6
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(AT[0] + px * sa + -py * ca, AT[1] + px * ca + py * sa, z)) if k < 1 else None; o = bpy.data.objects.new("drop", bpy.data.meshes["Icosphere"]); link(o); o.location = (AT[0] + px * sa - py * ca, AT[1] + px * ca + py * sa, z); o.scale = (s / 0.016,) * 3
    bpy.data.meshes["Icosphere"].materials.append(spray)


def _m3_cutter_away():
    parts = hull() + rig() + crew(); e = link(bpy.data.objects.new("packet", None))
    for o in parts:
        q = o.parent
        if q is None: o.parent = e
    e.rotation_mode = "XYZ"; e.rotation_euler = (HEEL, PITCH, math.pi / 2 - HEADING); e.location = AT
    deck.CASTLE[:] = [-118.0, 470.0]; deck.shore(False, False); deck.world("sunup"); deck.sea(0.06, 0.12); next(o for o in bpy.data.objects if o.name == "sea").location.z = -0.9; water()
    for n in bpy.context.scene.world.node_tree.nodes:
        if n.type == "BACKGROUND": n.inputs[1].default_value *= 0.42
    d = bpy.data.lights.new("sun", "SUN"); d.energy, d.angle = 9.0, 0.03; o = link(bpy.data.objects.new("sun", d)); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((-0.94, 0.26, -0.22)).to_track_quat("-Z", "Y"); o.lightgroup, o.visible_camera = "sun", False


def build(state, name):
    bpy.context.scene.render.threads = int(os.environ.get("THREADS", 6)); _m3_cutter_away(); return {}
