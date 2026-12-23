"""
The Pelican's cabin, the evening after the first command: everything the scene is seen from. A view is a place to look
from; `wide` is his own eyes in his chair, taken as a wide band of a sphere so that the page can turn his head in it.
"""
from kit import *  # noqa: F403
import props as P
import room
from room import AFT, TY

T = room.TABLE
EYE = (0.0, 0.30, 1.17)
GROUPS = ["candle", "lantern0", "lantern1", "lantern2", "stove", "sky", "hole"]
CANDLE = (-0.44, TY + 0.40)
LANTERN = (0.52, 2.02, 1.545)     # the ring it hangs by, on a lanyard from the after beam
LETTER = (0.02, TY + 0.250, 0.03)  # x, y, turn
SWING = 0.05                      # how far the lantern's light goes each way, metres
YAW = -0.41                       # a pane towards the table, and not a corner, which would darken the letter as it swung

VIEWS = {
    "wide": {"pano": (-78, 78, -54, 42), "size": (5616, 3456), "at": EYE},
    # The lantern alone, on nothing, for the page to hang and swing.
    "lantern": {"at": EYE, "look": (LANTERN[0], LANTERN[1], LANTERN[2] - 0.13), "lens": 150, "size": (1024, 1024)},
    "paper": {"at": (0.02, TY - 0.13, 1.235), "look": (0.02, TY + 0.257, T), "lens": 38, "size": (3200, 1800)},
    # Got up from the table, with his eye near the hole: the only view of the sea he has down here.
    "hole": {"at": (room.HOLE["x"] - 0.004, AFT - 0.42, room.HOLE["z"] + 0.030), "look": (room.HOLE["x"] + 0.004, AFT + 2.2, room.HOLE["z"] + 0.052), "lens": 56, "size": (2560, 1440)},
    # Not views of the scene, but for looking hard at a thing while it is being made.
    "front": {"at": EYE, "look": (0.0, 2.0, 0.93), "lens": 24, "size": (2560, 1440)},
}


def build(state, view):
    s = set(state)
    if view == "lantern":
        return lantern_alone()
    room.after_bulkhead(s)
    room.lockers()
    room.partitions()
    room.overhead(s)
    room.fore_bulkhead()
    room.deck()
    room.shell()
    room.table()
    room.stove(s)
    if "hole" in s and "patched" not in s:
        room.chips()
    flame = on_table(s)
    about(s)
    # The lantern is drawn by the page, which swings it: here are its light, at three places of the swing, and round each its
    # body, which nothing sees but its own light, so that its roof shades the beams and its corners throw their bars.
    bodies = []
    for k, dx in enumerate((-SWING, 0.0, SWING)):
        L = point(f"lantern{k}", (LANTERN[0] + dx, LANTERN[1], LANTERN[2] - 0.165), 1.0, 0.011, f"lantern{k}")
        parts, _, _ = room.lantern(f"body{k}")
        g = group(parts, (LANTERN[0] + dx, LANTERN[1], LANTERN[2]), (0, 0, YAW), f"lbody{k}")
        g.rotation_euler.y = -dx / 0.165
        for p in parts:
            p.visible_camera = p.visible_diffuse = p.visible_glossy = p.visible_transmission = False
        bodies.append((L, parts))
    unseen = [(L, [p for M, ps in bodies if M is not L for p in ps]) for L, _ in bodies]
    x0, x1, y0, y1 = room.SKY
    area("sky", ((x0 + x1) / 2, (y0 + y1) / 2 + 0.1, room.PLANKS + 1.1), ((x0 + x1) / 2, (y0 + y1) / 2, room.PLANKS), (2.2, 2.2), 40.0, "sky", 1.5 if "day" in s else math.pi)
    if "day" in s:
        # The door behind him stands open on the lit lower deck, and the hands are holystoning: it is a morning in harbour.
        # The sun, about half past nine of a May morning, clears the skylight's forward panes and comes down on the after
        # bulkhead, where the ball came in. Its colour is in the lamp, as it shares the sky's picture.
        d = bpy.data.lights.new("sun", "SUN")
        d.energy, d.angle, d.color = 1.5, 0.02, (1.0, 0.80, 0.52)
        o = link(bpy.data.objects.new("sun", d))
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector((-0.31, 1.0, -0.635)).to_track_quat("-Z", "Y")
        o.lightgroup = "sky"
        area("door", (-0.25, -0.05, 1.35), (0.0, 2.2, 0.95), (1.7, 0.9), 2.4, "sky")
    hx, hz = room.HOLE["x"], room.HOLE["z"]
    if "hole" in s and "patched" not in s:
        area("fog", (hx - 0.1, AFT + 3.2, hz + 0.35), (hx, AFT + 2.2, hz), (1.5, 1.5), 34.0, "hole")
        # What the planking in there gives back of it.
        area("breadroom", (hx + 0.1, AFT + 1.5, room.PLANKS - 0.12), (hx, AFT + 1.2, 0.5), (1.4, 1.4), 3.0, "hole")
    mine = {L.name for L, _ in bodies}
    everybody = [p for _, ps in bodies for p in ps]
    for L in [o for o in bpy.data.objects if o.type == "LIGHT" or o.name.startswith("flame")]:
        shadeless(L, next((ps for M, ps in unseen if M is L), everybody))
    return {"flame": flame, "lantern": LANTERN, "hole": (hx, AFT, hz), "stove": (0.0, AFT + 0.12, 0.42)}


def lantern_alone():
    parts, panes, fl = room.lantern("lantern")
    group(parts + panes, LANTERN, (0, 0, YAW), "hang")
    curve("lanyard", [LANTERN, (LANTERN[0], LANTERN[1], LANTERN[2] + 0.10)], 0.0022, cloth((0.20, 0.14, 0.08), 1500.0, 0.95, 0.4, 0.2))
    at = (LANTERN[0], LANTERN[1], LANTERN[2] + fl)
    P.flame_light(at, 1.0, "lantern1")
    point("room", (CANDLE[0], CANDLE[1], 0.95), 1.0, 0.02, "candle")
    # What the lit room gives back to it.
    area("bounce", (0.2, 0.9, 1.3), (LANTERN[0], LANTERN[1], LANTERN[2] - 0.15), (1.6, 1.2), 2.2, "lantern1")
    area("bulkhead", (0.7, AFT - 0.03, 1.2), (LANTERN[0], LANTERN[1], LANTERN[2] - 0.15), (0.7, 0.8), 1.4, "lantern1")
    return {"flame": at, "lantern": LANTERN}


def shadeless(light, parts):
    """These parts throw no shadow in this light."""
    c = bpy.data.collections.new("shadeless-" + light.name)
    for p in parts:
        c.objects.link(p)
    light.light_linking.blocker_collection = c
    for co in c.collection_objects:
        co.light_linking.link_state = "EXCLUDE"


def on_table(s):
    byday = "day" in s
    the_letter(s)
    things, top = P.candlestick(burnt=0.075)
    group(things, (*CANDLE, T), (0, 0, 2.4), "candle")["id"] = "candle"
    flame = (CANDLE[0], CANDLE[1], T + top)
    P.flame_light(flame, 1.0)
    ix, iy = 0.265, TY + 0.42
    group(P.inkstand(), (ix, iy, T), name="ink")["id"] = "ink"
    group(P.quill(), (ix + 0.0213 * math.cos(0.6), iy + 0.0213 * math.sin(0.6), T + 0.013), (0.35, 0.42, 0.5), "quill")
    group(P.pounce(), (0.350, TY + 0.335, T), name="sand")
    # The stick and the seal lie by the ink until they are wanted, and then by the letter.
    if "wax" in s:
        group(P.waxstick(), (0.125, TY + 0.165, T), (0, 0, 2.2), "wax")
    else:
        group(P.waxstick(), (0.235, TY + 0.20, T), (0, 0, 0.75), "wax")
    if "sealed" in s:
        group(P.handseal(), (LETTER[0] + 0.090, LETTER[1] - 0.035, T + 0.0122), (0, 1.571, 2.3), "seal")
    else:
        group(P.handseal(), (0.285, TY + 0.265, T + 0.0122), (0, 1.571, 1.1), "seal")
    if not byday:
        group(P.wineglass(), (-0.215, TY + 0.535, T), name="wine")["id"] = "wine"
        surgeon_list()
    group(P.book(0.215, 0.33, 0.030, (0.085, 0.030, 0.015)), (0.455, TY + 0.225, T), (0, 0, -0.12), "log")["id"] = "log"
    if "ball" in s:
        # By day it is still there, holding down nothing in particular.
        at = (-0.255, TY + 0.36) if byday else (-0.330, TY + 0.262)
        group(P.ball(0.093), (*at, T + 0.0015 * (not byday)), (0.5, 0.2, 0.9), "ball")["id"] = "ball"
    if "sword" in s:
        group(P.sword(), (0.0, TY + 0.585, T + 0.0085), (math.pi / 2, 0, -0.03), "sword")["id"] = "sword"
    return flame


def surgeon_list():
    lst = P.sheet("list", 0.165, 0.205, 32, 40, curl=0.010, folds=(0.5,), seed=11.0, fold_h=0.0035)
    lst.location = (-0.300, TY + 0.165, T)
    lst.rotation_euler.z = 0.21
    lst["live"] = "list"
    lst["id"] = "list"


def leaf(name, x0, x1, y0, y1, lift, n=(40, 30), live=None, v0=0.0, v1=1.0, seed=0.0, mat=None):
    """Part of a folded sheet: a rectangle of it lying with its own height, `lift(u, v)` metres."""
    v, uv, f = [], [], []
    nx, ny = n
    for j in range(ny + 1):
        for i in range(nx + 1):
            p, q = i / nx, j / ny
            x, y = x0 + (x1 - x0) * p, y0 + (y1 - y0) * q
            v.append((x, y, 0.0006 + lift(p, q) + 0.0006 * (mnoise.noise((x * 14 + seed, y * 11, seed)) + 0.6)))
            uv.append((p, v0 + (v1 - v0) * q))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            f.append((a, a + 1, a + nx + 2, a + nx + 1))
    o = mesh(name, v, f, mat or paper(), True, uv)
    if live:
        o["live"], o["grid"], o["rows"], o["id"] = live, (nx, ny), (v0, v1), live
    return o


def the_letter(s):
    """The letter as it stands: open to be written on; folded; shut, with the wax run, then sealed; turned over; or the answer to it, shut or open."""
    at = Matrix.Translation((LETTER[0], LETTER[1], T)) @ Matrix.Rotation(LETTER[2], 4, "Z")
    pm = paper()
    out = []
    if "fold" in s:
        h = 0.32
        # The top two thirds, the upper of them starting to come over; the foot of the sheet already turned up on the middle.
        out.append(leaf("letter", -0.1, 0.1, -h / 6, h / 2, lambda p, q: 0.0025 * math.exp(-((q - 0.5) / 0.03) ** 2) + 0.050 * max(0.0, (q - 0.5) * 2) ** 1.7 + 0.002 * max(0, 0.06 - q) / 0.06, (40, 60), "letter", 1 / 3, 1.0, 2.0, pm))
        out.append(leaf("turned", -0.0995, 0.0995, -h / 6 - 0.0006, h / 6 - 0.002, lambda p, q: 0.0030 * (1 - math.exp(-q / 0.03)) + 0.011 * q ** 2.6 * (0.8 + 0.4 * p), (40, 40), seed=5.0, mat=pm))
    elif "shut" in s:
        parts = P.packet()
        if "wax" in s or "sealed" in s:
            parts += [q for q in P.sealwax(pressed="sealed" in s)]
            parts[-1].location = (0.001, -0.004, 0.0052)
        out.append(group(parts, name="packet"))
        at = at @ Matrix.Rotation(0.05, 4, "Z")
    elif "cover" in s or "come" in s:
        # Directed, by him or, "come", to him: the admiral's answer as the boat brought it, and again when it is put away.
        parts = P.packet()[:-1]
        top = P.sheet("cover", 0.124, 0.081, 32, 22, curl=0.0020, mat=pm, seed=21.0)
        top.location = (0, 0, 0.0034)
        top["live"] = top["id"] = "cover"
        out.append(group(parts + [top], name="packet"))
        at = at @ Matrix.Rotation(-0.06, 4, "Z")
    elif "day" in s:
        o = P.sheet("letter", folds=(1 / 3, 2 / 3), curl=0.013, mat=paper((0.82, 0.785, 0.67), 0.25), seed=31.0, fold_h=0.0042)
        o["live"] = o["id"] = "letter"
        w = P.sealwax(broken=True)[0]
        # Half the wax came away with the edge it held.
        for q in w.data.vertices:
            cut = -0.001 + 0.0022 * mnoise.noise((q.co.y * 420, 1.0, 2.0)) + 0.001 * mnoise.noise((q.co.y * 1500, 4.0, 2.0))
            if q.co.x > cut:
                q.co.z = -0.012
        w.location = (0.0985, -0.105, 0.0042)
        out += [o, w]
    else:
        o = P.sheet("letter", folds=(), curl=0.0045, seed=2.0, mat=pm)
        o["live"] = o["id"] = "letter"
        out.append(o)
    e = group(out, name="letters")
    e.matrix_world = at


def about(s):
    w = group(P.watch(), (-room.NICHE - 0.022, AFT - 0.028, 1.17), (math.pi / 2, 0, 0), "watch")
    w["id"] = "watch"
    wx = -room.NICHE - 0.022
    curve("hook", [(wx, AFT - 0.02, 1.2205), (wx, AFT - 0.040, 1.2195), (wx, AFT - 0.044, 1.226)], 0.0016, oldbrass(0.6))
    group(P.spyglass(), (-1.36, AFT - 0.24, 0.451 + 0.0295), (0, math.pi / 2, 0.10), "glass")
    for i, (xx, yy, a) in enumerate(((-1.10, 0, 0.02), (-1.045, 0, -0.015), (-1.075, 0, 0.0))):
        group(P.roll(0.84, 0.021 + 0.003 * i), (xx, 1.82 + 0.02 * i, room.PLANKS - room.drop(1.08) - 0.055 - (0.036 if i == 2 else 0)), (0.3 * i, 0, math.pi / 2 + a), "roll")
    rl = timber(room.MAH_D, room.MAH_L, "X", 62.0, 0.42)
    for y in (1.62, 2.02):
        box("rack", (0.24, 0.022, 0.014), (-1.075, y, room.PLANKS - room.drop(1.08) - 0.135), mat=rl, bev=0.003)
        for x in (-1.185, -0.965):
            box("rack", (0.014, 0.022, 0.12), (x, y, room.PLANKS - room.drop(1.08) - 0.08), mat=rl, bev=0.003)
    shelf()
    hat()
    if "ensign" in s:
        o = ensign()
        if o:
            o["id"] = "ensign"
    cloak()


def hat():
    """His hat, on a peg by the recess on the larboard side: a plain cocked hat, black, a black cockade under a loop of lace."""
    felt = cloth((0.011, 0.010, 0.010), 1400.0, 0.92, 0.5, 0.5)
    gold = metal((0.86, 0.58, 0.20), 0.34, (0.14, 0.08, 0.03), 0.4, 90.0, 0.4)
    out = []
    nu, nv = 80, 18
    for s in (-1, 1):
        v, f = [], []
        for j in range(nv + 1):
            t = j / nv
            for i in range(nu + 1):
                u = i / nu * 2 - 1
                e = 1 - abs(u) ** 2.4
                top = (0.158 if s > 0 else 0.128) * max(0.0, e) ** 0.8 + 0.018
                belly = 0.078 * max(0.0, 1 - u * u) ** 0.65
                y = s * (belly * (1 - 0.18 * t) + 0.004 + 0.010 * t * t) + 0.004 * mnoise.noise((u * 3, t * 2, s))
                v.append((0.235 * u * (1 + 0.03 * t), y, t * top + 0.016 * (1 - u * u) - 0.034 * abs(u) ** 1.6 + 0.003 * mnoise.noise((u * 4, t * 3, s + 4))))
        for j in range(nv):
            for i in range(nu):
                a = j * (nu + 1) + i
                f.append((a, a + 1, a + nu + 2, a + nu + 1))
        o = mesh("brim", v, f, felt, True)
        m = o.modifiers.new("thick", "SOLIDIFY")
        m.thickness = 0.0035
        m.offset = 0
        out.append(o)
    cr = lathe("crown", [(0.078, -0.02), (0.080, 0.02), (0.076, 0.06), (0.060, 0.085), (0.030, 0.096), (0.0, 0.098)], mat=felt, seg=48)
    cr.scale = (1.15, 0.90, 1)
    out.append(cr)
    ck = lathe("cockade", [(0.0, 0.006), (0.010, 0.0055), (0.026, 0.004), (0.031, 0.002), (0.031, 0.0), (0.0, 0.0)], at=(0.045, -0.080, 0.075), rot=(math.pi / 2, 0, 0), mat=cloth((0.006, 0.006, 0.007), 300.0, 0.6, 0.3, 0.1), seg=48)
    out.append(ck)
    out.append(curve("loop", [(0.040, -0.0885, 0.108), (0.041, -0.0895, 0.070), (0.043, -0.0885, 0.036), (0.047, -0.0885, 0.036), (0.049, -0.0895, 0.070), (0.050, -0.0885, 0.108)], 0.0021, gold, kind="BEZIER"))
    out.append(lathe("button", [(0.0085, 0.0), (0.0080, 0.002), (0.004, 0.0038), (0.0, 0.0042)], at=(0.045, -0.090, 0.030), rot=(math.pi / 2, 0, 0), mat=gold, seg=32))
    g = group(out, (0.80, AFT - 0.095, 1.225), (0.16, 0.10, 0.0), "hat")
    g["id"] = "hat"
    lathe("hatpeg", [(0.007, 0.0), (0.0065, 0.045), (0.010, 0.052), (0.013, 0.060), (0.010, 0.068), (0.0, 0.070)], at=(0.80, AFT - 0.008, 1.30), rot=(math.pi / 2 - 0.2, 0, 0), mat=timber(room.MAH_D, room.MAH_L, "Z", 62.0, 0.4), seg=32)


def shelf():
    """Books in a rack on the larboard partition, a bar across to keep them in."""
    pt = timber(room.MAH_D, room.MAH_L, "X", 62.0, 0.42, wax=0.12, wear=0.7)
    W, z = 0.60, 0.0
    out = [box("shelf", (W, 0.165, 0.018), (0, -0.085, z), mat=pt, bev=0.004), box("back", (W, 0.010, 0.11), (0, -0.008, z + 0.06), mat=pt, bev=0.002)]
    for x in (-W / 2, W / 2):
        out.append(box("cheek", (0.016, 0.165, 0.27), (x, -0.085, z + 0.11), mat=pt, bev=0.004))
    out.append(box("bar", (W, 0.012, 0.022), (0, -0.160, z + 0.095), mat=pt, bev=0.004))
    parts = [join(out, "rackframe")]
    cols = [(0.10, 0.035, 0.016), (0.055, 0.020, 0.012), (0.13, 0.065, 0.026), (0.030, 0.034, 0.022), (0.09, 0.022, 0.016), (0.15, 0.085, 0.04), (0.05, 0.028, 0.016)]
    x, k = -W / 2 + 0.012, 0
    while x < W / 2 - 0.06:
        t, h, w = R.uniform(0.022, 0.046), R.uniform(0.17, 0.225), R.uniform(0.115, 0.14)
        g = group(P.book(w, h, t, cols[k % len(cols)], f"book{k}"), name=f"vol{k}")
        # Stood on its tail with its spine to the room: the book's X runs in, its Y up, its Z along the shelf.
        g.matrix_world = Matrix(((0, 0, 1, x), (1, 0, 0, -0.150 + w / 2), (0, 1, 0, z + 0.010 + h / 2), (0, 0, 0, 1)))
        parts.append(g)
        x += t + 0.0012
        k += 1
    e = group([], name="shelfgroup")
    for p in parts:
        p.parent = e
    ang = math.atan2(room.HALF0 - room.HALF1, room.AFT)
    y = AFT - 0.86
    e.matrix_world = Matrix.Translation((room.half(y) - 0.02, y, 1.02)) @ Matrix.Rotation(-math.pi / 2 + ang, 4, "Z")


def ensign():
    """A gun-brig's ensign, hauled down and flung on the larboard locker."""
    lid = box("fallon", (1.6, 0.47, 0.06), (1.16, AFT - 0.22, 0.451 - 0.029), mat=plain(), bev=0)
    back = box("fallback", (2.2, 0.06, 1.6), (0.9, AFT + 0.022, 0.8), mat=plain(), bev=0)
    floor = box("fallfloor", (3, 3, 0.06), (0.9, 1.3, -0.03), mat=plain(), bev=0)
    solids = [lid, back, floor]

    def start(u, t):
        # Hauled in hand over hand and dropped: loops laid across one another, the blue going down first and coming up at the end.
        a = u * 2 * math.pi * 2.3 + 0.5
        x = 0.98 + 0.40 * math.sin(a) + 0.09 * mnoise.noise((u * 6, t * 5, 1.0))
        y = AFT - 0.27 + 0.25 * (t - 0.5) * 2 * (0.65 + 0.35 * math.cos(u * 9 + 1)) + 0.09 * mnoise.noise((u * 7, t * 4, 7.0)) - 0.05
        return (x, y, 0.56 + u * 0.75 + 0.14 * mnoise.noise((u * 5, t * 6, 3.0)))

    m = P.bunting(((0.022, 0.036, 0.17), (0.60, 0.56, 0.46), (0.33, 0.018, 0.016)), "tricolour")
    o = P.simcloth("ensign2", 2.6, 1.7, 120, 78, start, solids, m, 80, stiff=5.0)
    for b in solids:
        bpy.data.objects.remove(b)
    return o


def hung(name, long, wide, neck, folds, seed, mat, lift=0.0, n=260, m=110):
    """A heavy cloth hanging from its gathered neck: broad folds of uneven width, running together upward, and an uneven hem."""
    v, uv, f = [], [], []
    for j in range(m + 1):
        t = j / m
        # Narrow at the neck, over the shoulder of the gather, then nearly straight down.
        w = neck + (wide - neck) * (1 - math.exp(-4.2 * t)) * (0.90 + 0.10 * t)
        for i in range(n + 1):
            u = i / n * 2 - 1
            ph = (u + 0.17 * mnoise.noise((u * 1.9, seed, 0.4)) + 0.035 * t * mnoise.noise((u * 3.0, t * 1.4, seed))) * folds
            c = math.cos(ph * math.pi)
            fold = math.copysign(abs(c) ** 0.72, c)
            some = 0.55 + 0.75 * abs(mnoise.noise((math.floor(ph + 0.5) * 1.7, seed, 2.0)))
            depth = (0.010 + 0.034 * (1 - math.exp(-3 * t))) * some
            x = u * w + 0.010 * math.sin(ph * 2 * math.pi) * min(1, 3 * t) + 0.012 * t * mnoise.noise((u * 2, t * 2, seed + 3))
            out = 0.026 + lift + 0.050 * (1 - u * u) * min(1, 2.2 * t) + depth * fold + 0.006 * mnoise.noise((u * 7, t * 5, seed + 8))
            z = -long * t * (1 + 0.020 * mnoise.noise((u * 2.2, 0, seed + 5))) - 0.05 * u * u * math.exp(-5 * t) - 0.010 * fold * t
            v.append((x, -max(0.006 + lift, out), z))
            uv.append((u * wide * 3, t * long * 3))
    for j in range(m):
        for i in range(n):
            q = j * (n + 1) + i
            f.append((q, q + 1, q + n + 2, q + n + 1))
    return mesh(name, v, f, mat, True, uv)


def cloak():
    """His boat cloak on a peg on the starboard partition, its short cape over it: written, not dropped, since it only hangs."""
    y0 = AFT - 0.86
    ang = math.atan2(room.HALF0 - room.HALF1, room.AFT)
    wool = cloth((0.020, 0.028, 0.062), 700.0, 0.95, 0.30, 0.55)
    o = hung("cloak", 0.98, 0.235, 0.030, 5.5, 3.1, wool)
    cape = hung("cape", 0.37, 0.215, 0.034, 4.5, 8.7, wool, 0.020, 200, 50)
    for q in (o, cape):
        q.location.z = 1.44
    pg = lathe("peg", [(0.007, 0.0), (0.0065, 0.045), (0.010, 0.052), (0.013, 0.060), (0.010, 0.068), (0.0, 0.070)], at=(0, -0.012, 1.445), rot=(math.pi / 2 - 0.2, 0, 0), mat=timber(room.MAH_D, room.MAH_L, "Z", 62.0, 0.4), seg=32)
    e = group([o, cape, pg], name="cloakgroup")
    e.matrix_world = Matrix.Translation((-room.half(y0) + 0.02, y0, 0)) @ Matrix.Rotation(math.pi / 2 - ang, 4, "Z")
