"""
The four pictures of the cutting-out that are seen through the captain's night glass (2026-12-30, T286): `SET=nightglass ../week.sh <name> <folder>`. Square, for the glass's round is cut out of them and its marks laid on by
../../night-glass/lay.ts when they are painted. What they are made of is week.py's, the people ../folk.py's, the ropes ../gun.py's.
"""
import math

import again
import week
from again import BLUE, GREY, BROWN, folk, gun, hand, firelock
from week import *  # noqa: F403

GROUPS = week.GROUPS
def glass(at, look, across):
    """A square view so many metres across at the thing looked at."""
    return {"at": at, "look": look, "lens": 36 / (across / (Vector(look) - Vector(at)).length), "size": (2048, 2048)}


VIEWS = {"cutting-light": glass((-60, 0, 3.2), (-65.3, 45, 1.35), 6.6), "cutting-shore": glass((0, 0, 3.4), (-0.32, 60, 8.12), 4.7), "cutting-street": glass((0, -80, 6.5), (0.9, 60, 7.1), 24.0), "cutting-far": glass((0, 0, 4.4), (0.0, 66, 6.75), 17.0), "cutting-sails": glass((0, 0, 5.0), (-0.55, 90, 2.75), 12.4), "cutting-muskets": glass((0, 0, 4.4), (0.2, 62, 3.4), 15.5)}
NIGHT = (0.040, 0.044, 0.052)


def build(state, name):
    bpy.context.scene.render.threads = int(os.environ.get("THREADS", 3)); globals()["_" + name.replace("-", "_")](); return {}


def hang(p, power=1.0):
    """The horn lantern hanging with its ring at a point, lit."""
    was = set(bpy.data.objects); deck.lantern((0, 0), 0.6); new = set(bpy.data.objects) - was; bpy.context.view_layer.update(); top = max((o.matrix_world @ Vector(c)).z for o in new if o.type == "MESH" for c in o.bound_box) - DECK
    for o in new:
        if o.parent is None: o.location = Vector((o.location.x + p[0], o.location.y + p[1], o.location.z - DECK - top + p[2]))
        if o.type == "LIGHT": o.data.energy *= power


def sheet(at, turn):
    """From her own places to the sea's: x toward her bow, y to her left hand; and how a man there is turned who looks some way of hers."""
    c, s = math.cos(turn), math.sin(turn); return (lambda x, y: (at[0] + c * x - s * y, at[1] + s * x + c * y)), (lambda way: turn + way + math.pi / 2)


def vessel(at, turn, half, sails=True):
    """The lugger with nobody in her yet."""
    was = week.man; week.man = lambda *a, **k: None; e = lugger(at, turn, half); week.man = was
    if not sails: [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.split(".")[0] in ("lug", "yard")]
    return e


def _cutting_light():
    """The guard boat: a man on his feet in her bow holds up a lantern and looks into the dark, and two lie on their oars. The village is a dim shape a long way behind."""
    night(NIGHT); sea(0.10, 0.05); harbour(); at, turn = (-65.2, 45.0), math.pi + 0.55; boat(at, turn, 5.4, 0); p, q = sheet(at, turn); wood_ = deck.stuff("7d5c38")
    for x in (0.55, -0.75): box("thwart", (0.20, 1.3, 0.035), (*p(x, 0), 0.30), (0, 0, turn), mat=wood_, bev=0.004)
    e, a = folk.person("Penhallow", dict(folk.POSES["holds-high"], arm_r=((0.40, 0.55, 0.30), (0.10, 0.45, 0.92)), arm_l=((0.20, 0.30, -0.92), (-0.05, 0.60, -0.78)), leg_l=((0.08, 0.35, -0.93), (0.02, 0.0, -1.0)), bend=15, nod=-10, turn=10), p(1.65, 0.0), q(0.55), -0.12, wear=("jacket", "breeches", "hat:breton"), seed=2)
    h = a("hand_r"); hang((h.x, h.y, h.z - 0.05), 2.2)
    for k, (x, who, lean, tone) in enumerate(((0.35, "Renouf", 14, GREY), (-0.95, "Ashby", 26, BROWN))):
        e, b = folk.person(who, dict(folk.POSES["pulls"], bend=lean, turn=(-22, 12)[k]), p(x, (-0.12, 0.10)[k]), q(math.pi), 0.40, wear=("jacket", "breeches", ("hat:cap", "hat:breton")[k]), tone={"coat": tone}, seed=3 + k, ground=False); m = b("hand_l").lerp(b("hand_r"), 0.5); s = (1, -1)[k]
        out = Vector((*p(x - 0.45, s * 3.3), (0.55, 0.12)[k])); d = (out - m).normalized(); curve("oar", [tuple(m - d * 0.35), tuple(m), tuple(out)], 0.024, wood_, radii=[0.8, 1.1, 0.8], res=4); o = box("blade", (0.13, 0.85, 0.018), tuple(out), mat=wood_, bev=0.004); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Y", "Z")
    folk.person("AbbeTwo", folk.POSES["sits"], p(-2.05, 0.0), q(0.2), 0.42, wear=("jacket", "breeches", "hat:round"), seed=6, ground=False)


def lit_window(y, g, L=-2.55, Q=8.52, lamp=(0.26, 2.75, 7.96)):
    """The front of one house, from L to Q, on ground so high: its upper window with a shutter open, a lantern on a table in the room, dim, and a man before it who looks out."""
    wall, wood_, black = deck.granite_far((0.17, 0.16, 0.145)), oldpaint((0.045, 0.062, 0.070), (0.09, 0.06, 0.035), "Z", 0.5, 0.45, 0.5), plain((0.004, 0.004, 0.005), 0.5); x0, x1, z0, z1 = -0.52, 0.52, 7.55, 8.95; L, H = -2.55, 10.15
    for w, h, x, z in ((x0 - L, H - g, (x0 + L) / 2, (H + g) / 2), (Q - x1, H - g, (Q + x1) / 2, (H + g) / 2), (x1 - x0, z0 - g, 0, (z0 + g) / 2), (x1 - x0, H - z1, 0, (H + z1) / 2)): deck.rough_box((w, 0.55, h), (x, y + 0.275, z), wall)
    block = deck.granite_far((0.24, 0.225, 0.20)); deck.rough_box((1.7, 0.60, 0.30), (0, y + 0.26, z1 + 0.13), block); deck.rough_box((1.4, 0.72, 0.16), (0, y + 0.22, z0 - 0.07), block)
    for s in (-1, 1): [deck.rough_box((0.30 + 0.12 * (k % 2), 0.60, 0.33), (s * (x1 + 0.13 + 0.06 * (k % 2)), y + 0.26, z0 + 0.18 + 0.35 * k), block) for k in range(4)]
    slate = plain((0.040, 0.044, 0.050), 0.7); mesh("roof", [(L - 0.25, y - 0.35, H - 0.2), (Q + 0.25, y - 0.35, H - 0.2), (Q + 0.25, y + 3.3, H + 3.4), (L - 0.25, y + 3.3, H + 3.4)], [(0, 1, 2, 3)], slate); [box("slates", (Q - L, 0.02, 0.012), ((Q + L) / 2, y - 0.35 + 0.33 * k, H - 0.19 + 0.33 * k), mat=slate, bev=0) for k in range(9)]
    deck.rough_box((0.55, 6.0, H - g), (L + 0.275, y + 3.2, (H + g) / 2), wall)
    plaster = plain((0.34, 0.29, 0.22), 0.95); [box("room", d, p_, mat=plaster, bev=0) for d, p_ in (((5, 0.1, 3), (0.6, y + 3.7, 8.4)), ((0.1, 3.2, 3), (-1.9, y + 2.1, 8.4)), ((0.1, 3.2, 3), (3.1, y + 2.1, 8.4)), ((5, 3.2, 0.1), (0.6, y + 2.1, 6.55)), ((5, 3.2, 0.1), (0.6, y + 2.1, 9.35)))]; [box("beam", (5, 0.2, 0.22), (0.6, y + 1.2 + k, 9.2), mat=deck.stuff("2e2419"), bev=0.01) for k in range(3)]
    box("table", (1.1, 0.7, 0.05), (0.42, y + 2.7, 7.42), mat=deck.stuff("7d5c38"), bev=0.005); hang((lamp[0], y + lamp[1], lamp[2]), 1.0)
    for x in (0.0,): box("bar", (0.055, 0.05, z1 - z0), (x, y + 0.20, (z0 + z1) / 2), mat=wood_, bev=0.004)
    for z in (z0 + 0.03, z0 + 0.48, z0 + 0.93, z1 - 0.03): box("bar", (x1 - x0, 0.04, 0.035), (0, y + 0.20, z), mat=wood_, bev=0.003)
    for s, a in ((-1, 0.12), (1, 1.05)):             # one shutter back against the wall, and the other half way
        c = (s * (x1 + 0.27 * math.cos(a)), y - 0.03 - 0.27 * math.sin(a), (z0 + z1) / 2); [box("shutter", (0.125, 0.03, z1 - z0), (c[0] + s * (k - 1.5) * 0.132 * math.cos(a), c[1] - (k - 1.5) * 0.132 * math.sin(a), c[2]), (0, 0, -s * a), mat=wood_, bev=0.004) for k in range(4)]; [box("ledge", (0.50, 0.025, 0.09), (c[0], c[1] - 0.03, c[2] + k), (0, 0, -s * a), mat=wood_, bev=0.004) for k in (-0.45, 0.45)]
    folk.person("Penhallow", dict(arm_l=((0.55, 0.45, 0.10), (-0.10, 0.62, 0.78)), arm_r=((0.20, 0.10, -1.0), (0.05, 0.30, -0.95)), bend=12, nod=2, turn=-16), (-0.25, y + 0.95), 0.10, 6.74, wear=("jacket", "breeches"), tone={"coat": (0.10, 0.085, 0.065)}, seed=5)
    return wall, wood_, black, block, H


def _cutting_shore():
    """One house near, with its window."""
    night(NIGHT); sea(0.10, 0.05); y = 60.0; wall, wood_, black, block, H = lit_window(y, 4.4)
    deck.rough_box((0.95, 0.10, 1.9), (2.2, y - 0.02, 5.3), black)                                       # her door below, shut, and a dark window by it
    house(-8.6, y + 9, 3.2, 8, 6, 4.2, None, 0.1)


def shut(x, y, z, wood_, w=0.95, h=1.25, open_=False):
    """A window with nobody at it: its shutters closed, or dark panes."""
    if open_: box("dark", (w, 0.06, h), (x, y - 0.01, z), mat=plain((0.004, 0.004, 0.005), 0.3), bev=0); [box("bar", (0.05, 0.05, h), (x, y - 0.05, z), mat=wood_, bev=0), box("bar", (w, 0.05, 0.05), (x, y - 0.05, z), mat=wood_, bev=0)]; return
    for k in range(6): box("shutter", (w / 6 - 0.012, 0.05, h), (x + (k - 2.5) * w / 6, y - 0.04, z), mat=wood_, bev=0.004)
    for q in (-0.35, 0.35): box("ledge", (w * 0.95, 0.03, 0.08), (x, y - 0.08, z + q * h), mat=wood_, bev=0.004)


def house_front(y, g, lamp):
    """The house of the one light: its front with the window, the others shut, the door, the chimneys."""
    wall, wood_, black, block, H = lit_window(y, g, -2.7, 4.9, lamp); brown, grey = oldpaint((0.07, 0.045, 0.028), (0.03, 0.022, 0.015), "Z", 0.5, 0.45, 0.5), oldpaint((0.075, 0.078, 0.075), (0.09, 0.06, 0.035), "Z", 0.5, 0.45, 0.5)
    [deck.rough_box((0.75, 1.0, 1.7), (x, y + 3.3, H + 3.9), wall) for x in (-2.2, 4.4)]; shut(3.15, y, 8.25, wood_); shut(-0.9, y, 5.1, wood_, open_=True); shut(3.6, y, 5.1, wood_); box("door", (1.05, 0.10, 2.05), (1.5, y - 0.02, g + 1.02), mat=brown, bev=0.01); deck.rough_box((1.5, 0.2, 0.28), (1.5, y - 0.03, g + 2.22), block); deck.rough_box((1.3, 0.5, 0.16), (1.5, y - 0.2, g + 0.06), block)
    return brown, grey


def _cutting_street():
    """The same window from a long way back, as a glass shows it: the quay with its boats, the fronts of the houses along it, others up the hill behind, all dark; and in one upper window a dim light, with a man before it, small."""
    night(NIGHT, star=0.34); sea(0.13, 0.05); y, g = 60.0, 3.6; r = random.Random(11); hills(-90, 90, y + 13, 15, lambda u: 0.62 + 0.20 * math.sin(u * 6 + 1) + 0.10 * math.sin(u * 17), 6.0, deep=70, steep=7, rock=0.35)
    brown, grey = house_front(y, g, (0.26, 2.75, 7.96))
    for x, dy, w, d, h, turn, paint_ in ((-7.7, 0.5, 8.6, 6.2, 3.2, 0.06, grey), (-17.2, 1.4, 9.0, 6.4, 5.4, -0.05, brown), (9.6, 1.2, 7.0, 6.6, 4.0, -0.20, brown), (18.0, 0.2, 9.0, 6.4, 5.6, 0.05, grey)):
        c = y + dy + d / 2; house(x, c, g - 0.1, w, d, h, None, turn); box("door", (1.0, 0.12, 1.95), (x + 0.02 * w, c - d / 2 - 0.08 + 0.02 * w * math.sin(turn), g + 0.95), (0, 0, turn), mat=paint_, bev=0.01)
    for x, dy, w, h, turn in ((-11.5, 21, 9, 3.2, 0.12), (-1.5, 25, 8, 4.6, -0.10), (8.2, 20, 10, 3.0, 0.22), (15.5, 27, 8, 4.8, -0.2)): house(x, y + dy, ground(x, y + dy - 3) - 0.3, w, 6, h, None, turn)
    stone = deck.granite_far((0.15, 0.14, 0.125))                                                          # the quay, in courses, with a stair down to the water
    for j in range(5):
        x = -17 + r.uniform(-1, 0)
        while x < 18: w = r.uniform(0.8, 1.6); deck.rough_box((w - 0.03, 6.5, 0.74), (x + w / 2, y - 3.6 + r.uniform(-0.03, 0.03), 0.28 + 0.74 * j), stone); x += w
    for k in range(8): deck.rough_box((0.55, 1.0, 0.5 + 0.42 * k), (-7.6 + 0.5 * k, y - 7.3, 0.12 + 0.21 * k), stone)
    # what lies about on it: casks, creels, a net hung up to dry on a pole, oars against the wall
    for x, q in ((5.6, 0.0), (6.35, 0.2), (5.95, -0.55)): lathe("cask", [(0, 0), (0.28, 0), (0.36, 0.45), (0.28, 0.9), (0, 0.9)], at=(x, y - 1.6 + q, g + 0.02), mat=deck.stuff("7d5c38"), seg=20)
    for x, z in ((-4.3, 0), (-3.6, 0), (-3.95, 0.42)): lathe("creel", [(0, 0), (0.32, 0), (0.30, 0.30), (0.14, 0.44), (0, 0.44)], at=(x, y - 2.0, g + z), mat=deck.stuff("2e2419"), seg=14)
    for x in (-10.8, -7.9): curve("pole", [(x, y - 1.3, g), (x, y - 1.3, g + 2.2)], 0.05, brown, res=3)
    curve("pole", [(-10.9, y - 1.3, g + 2.15), (-7.8, y - 1.3, g + 2.15)], 0.045, brown, res=3); net = [(-10.7 + 0.28 * i, y - 1.32 + 0.06 * math.sin(i * 2.1), g + 2.15 - q * (1.35 + 0.22 * math.sin(i * 1.3))) for q in (0, 0.5, 1) for i in range(11)]; mesh("net", net, [(k * 11 + i, k * 11 + i + 1, k * 11 + i + 12, k * 11 + i + 11) for k in (0, 1) for i in range(10)], cloth((0.10, 0.075, 0.05), 60.0, 0.95, 0.4, 0.6), True)
    # a fishing boat alongside with her sail stowed, and a small one astern of her
    e = boat((5.2, y - 8.8), 0.04, 7.6, 0, False); curve("mast", [(5.9, y - 8.8, 0.1), (5.75, y - 8.8, 7.2)], 0.075, brown, radii=[1, 0.6], res=3); curve("stowed", [(3.2, y - 8.8, 1.35), (5.0, y - 8.75, 1.55), (7.9, y - 8.8, 1.80)], 0.16, cloth((0.16, 0.09, 0.055), 80.0, 0.95, 0.3, 0.6), radii=[0.6, 1.1, 0.6], res=5); [curve("stay", [(x, y - 8.8 + q, 0.7), (5.77, y - 8.8, 6.7)], 0.014, brown, res=2) for x, q in ((5.3, -0.9), (5.3, 0.9), (8.8, 0))]
    boat((-3.4, y - 9.6), 0.35, 4.4, 0, False)


def _cutting_far():
    """The same light as the glass really has it, at the power it has in `cutting-muskets` (17 metres across at the quay's edge, 66 off): the quay near, and the house with the light 150 metres off, up in the town, where the glass takes in 38. The lamp is out of sight within the room.
    The user: "The figures should look similar in size at similar distances but the man in the window should be much further back from the quay, so much smaller"; "Put the lamp outside the view of the window so it's illuminating without the light source being visible"."""
    night(NIGHT, star=0.34); sea(0.13, 0.05); r = random.Random(5); T_, D = 3.24, 150.0; wall, stone = deck.granite_far((0.17, 0.16, 0.145)), deck.granite_far((0.15, 0.14, 0.125))
    up = lambda x, y: T_ + 0.082 * max(0.0, y - 78) + min(1, max(0, y - 80) / 30) * (0.5 * mnoise.noise((x * 0.07, y * 0.05, 3.0)) - 0.0012 * x * x * 0.2)
    nx, ny = 90, 120; v = [(-60 + 120 * i / nx, 72 + 190 * j / ny, up(-60 + 120 * i / nx, 72 + 190 * j / ny) - 0.02) for j in range(ny + 1) for i in range(nx + 1)]; mesh("land", v, [(q, q + 1, q + nx + 2, q + nx + 1) for j in range(ny) for q in range(j * (nx + 1), j * (nx + 1) + nx)], deck.cliff(), True)
    g = up(1, D) + 0.1; was = set(bpy.data.objects); brown, grey = house_front(60.0, 3.6, (1.9, 2.4, 7.9))
    for o in set(bpy.data.objects) - was:
        if not o.parent: o.location += Vector((0, D - 60.0, g - 3.6))
    for x, y, w, d, h, turn, paint_ in ((-8.6, 78.2, 8.4, 6.0, 2.9, 0.05, grey), (9.6, 79.0, 8.0, 6.2, 3.0, -0.08, brown), (-8.4, 109, 9.0, 5.6, 2.5, 0.16, brown), (8.6, 119, 8.0, 5.8, 2.6, -0.12, grey)):         # on the quay, then up the lane
        z = up(x, y - d / 2) - 0.1; house(x, y, z, w, d, h, None, turn); box("door", (1.0, 0.12, 1.95), (x + 0.03 * w, y - d / 2 - 0.10, z + 0.97), (0, 0, turn), mat=paint_, bev=0.01)
    for x, y, w, h, turn in ((-8.3, 153, 9.0, 3.2, 0.06), (10.6, 154, 9.5, 3.4, -0.07), (-19, 151, 9, 5.2, 0.10), (21, 157, 9, 5.0, -0.12), (-13, 178, 10, 4.8, 0.15), (3.0, 184, 11, 3.4, -0.08), (15, 181, 9, 5.2, 0.2), (-3, 205, 9, 3.4, 0.1), (24, 203, 10, 4.8, -0.2), (-26, 196, 10, 3.4, -0.1)): house(x, y, up(x, y - 3) - 0.3, w, 6.2, h, None, turn)
    x, q = -17.5, 222.0; z = up(x, q); deck.rough_box((3.4, 3.4, 11.0), (x, q, z + 5.2), wall); mesh("spire", [(x - 1.8, q - 1.8, z + 10.7), (x + 1.8, q - 1.8, z + 10.7), (x + 1.8, q + 1.8, z + 10.7), (x - 1.8, q + 1.8, z + 10.7), (x, q, z + 17.0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], plain((0.040, 0.044, 0.050), 0.7)); house(x + 8, q + 1, z - 0.3, 12, 7, 4.4, None, 0.0)      # the church
    house(-3.4, 131, up(-3.4, 129) - 0.1, 3.6, 3.2, 1.7, None, 0.22)
    for a_, b_ in (((-1.9, 92), (-0.9, 116)), ((-0.9, 116), (0.4, 147)), ((0.9, 90), (1.7, 114)), ((1.7, 114), (3.0, 143)), ((-6.0, 121), (-5.4, 146))):      # a crooked lane between garden walls, and a shed
        for k in range(24): t = (k + 0.5) / 24; x, y = a_[0] + (b_[0] - a_[0]) * t, a_[1] + (b_[1] - a_[1]) * t; deck.rough_box((0.45, (b_[1] - a_[1]) / 24 + 0.05, 1.25 + r.uniform(-0.10, 0.10)), (x + r.uniform(-0.04, 0.04), y, up(x, y) + 0.5), wall)
    for j in range(5):                                                                                       # the quay, and what lies on it, where it lies in cutting-muskets
        x = -15.0 + r.uniform(-1, 0)
        while x < 15: w = r.uniform(0.9, 1.7); deck.rough_box((w - 0.03, 7, 0.68), (x + w / 2, 69.4 + r.uniform(-0.03, 0.03), 0.1 + 0.70 * j), stone); x += w
    for x in (-3.1, 6.2): lathe("bollard", [(0, 0), (0.16, 0), (0.15, 0.6), (0.20, 0.7), (0, 0.78)], at=(x, 66.6, T_), mat=stone, seg=14)
    for x, y in ((4.3, 67.4), (5.05, 67.7)): lathe("cask", [(0, 0), (0.28, 0), (0.36, 0.45), (0.28, 0.9), (0, 0.9)], at=(x, y, T_), mat=deck.stuff("7d5c38"), seg=20)
    for x, z in ((-5.6, 0), (-4.9, 0), (-5.25, 0.42)): lathe("creel", [(0, 0), (0.32, 0), (0.30, 0.30), (0.14, 0.44), (0, 0.44)], at=(x, 68.0, T_ + z), mat=deck.stuff("2e2419"), seg=14)
    boat((3.6, 63.6), 0.05, 7.6, 0, False); curve("mast", [(4.5, 63.6, 0.1), (4.38, 63.6, 6.6)], 0.075, brown, radii=[1, 0.6], res=3); curve("stowed", [(1.6, 63.6, 1.35), (3.4, 63.65, 1.55), (6.3, 63.6, 1.80)], 0.16, cloth((0.16, 0.09, 0.055), 80.0, 0.95, 0.3, 0.6), radii=[0.6, 1.1, 0.6], res=5); [curve("stay", [(x, 63.6 + q, 0.7), (4.4, 63.6, 6.2)], 0.014, brown, res=2) for x, q in ((3.7, -0.9), (3.7, 0.9), (7.2, 0))]
    boat((-4.8, 63.0), 0.30, 4.4, 0, False)


def _cutting_sails():
    """The lugger under our own people: three haul up her foresail, one has the tiller and looks back at the shore, the boy waves from her side, and one of our boats has her in tow."""
    night(NIGHT, star=0.55); sea(0.12, 0.05); harbour(); at, turn = (0.2, 90.0), math.radians(245); vessel(at, turn, 0.55); p, q = sheet(at, turn); D = 0.80; hemp = gun.hemp()
    # the halyard comes down the mast to them: one has it above his head, one lies back upon it, one takes in what comes
    spots = []
    for who, x, y, coat, hat, pose in (("Armand", 6.6, 0.90, BLUE, None, dict(arm_l=((0.16, 0.45, 0.88), (-0.05, 0.25, 0.97)), arm_r=((0.16, 0.55, 0.70), (-0.05, 0.40, 0.90)), leg_l=((0.08, 0.35, -0.93), (0.02, 0, -1.0)), bend=4, nod=-22)), ("Ashby", 5.3, 1.30, GREY, "cap", dict(arm_l=((0.10, 0.90, 0.10), (0.0, 0.95, 0.25)), arm_r=((0.10, 0.85, -0.25), (0.0, 0.97, 0.15)), leg_l=((0.10, 0.62, -0.78), (0.02, 0.35, -0.94)), leg_r=((0.08, 0.10, -1.0), (0.02, -0.10, -1.0)), bend=-14, nod=6)), ("Renouf", 4.0, 1.75, BLUE, "round", dict(arm_l=((0.10, 0.75, -0.45), (0.0, 0.90, 0.0)), arm_r=((0.14, 0.30, -0.90), (0.0, 0.70, -0.55)), leg_l=((0.12, 0.50, -0.85), (0.02, -0.10, -1.0)), bend=18, turn=-14))):
        e, a = folk.person(who, pose, p(x, y), q(0.0), D, wear=("jacket", "breeches") + ((f"hat:{hat}",) if hat else ()), tone={"coat": coat, "breeches": (0.09, 0.085, 0.08)}, seed=len(spots) + 1); spots += [a("hand_l").lerp(a("hand_r"), 0.5)]
    gun.rope([(*p(8.62, 0.25), 9.0), tuple(spots[0]), tuple(spots[1]), tuple(spots[2]), (*p(3.4, 1.7), D + 0.05)], 0.016)
    # the tiller, and the man who has it
    curve("tiller", [(*p(-9.1, 0), 1.75), (*p(-7.7, 0.25), 1.80)], 0.045, deck.stuff("7d5c38"), res=4); folk.person("Penhallow", dict(folk.POSES["looks-back"], arm_r=((0.30, 0.15, -0.90), (0.15, 0.35, -0.80))), p(-7.9, 0.75), q(2.0), D, wear=("jacket", "breeches", "hat:round"), tone={"coat": BLUE}, seed=4)
    # the boy, at her side with one hand upon the rail and the other in the air
    folk.person("Lisle", dict(arm_l=((0.38, 0.12, 0.92), (0.22, 0.05, 0.97)), arm_r=((0.30, 0.35, -0.88), (0.05, 0.60, -0.70)), bend=4, nod=-6, turn=6), p(1.0, 1.72), 0.05, D + 0.28, wear=("jacket", "breeches"), tone={"coat": BLUE, "breeches": (0.30, 0.28, 0.24), "hair": (0.20, 0.13, 0.06)}, tall=0.84, seed=5); box("chest", (1.0, 0.5, 0.28), (*p(1.0, 1.6), D + 0.14), (0, 0, turn), mat=deck.stuff("2e2419"), bev=0.01)
    # one lantern, hung at the foremost shroud to find the ropes by
    l = p(2.9, 1.95); hang((l[0], l[1], 2.70), 3.0)
    c = (at[0] - 3.5, at[1] - 18.5); bow = p(9.4, 0); boat(c, math.radians(268), 6.6, 6, True, seed=6); gun.rope([(c[0], c[1] + 3.2, 0.70), (0.5 * (c[0] + bow[0]), 0.5 * (c[1] + 3.2 + bow[1]), 0.72), (*bow, 1.75)], 0.022)


def flash(muzzle, way, k=1.0, power=120):
    """One musket gone off: a short tongue of fire, a ball of smoke that it lights, and its light on whoever stands near."""
    d = Vector(way).normalized(); m = Vector(muzzle); o = lathe("flash", [(0, 0), (0.05 * k, 0.05), (0.15 * k, 0.28 * k), (0.09 * k, 0.55 * k), (0, 0.85 * k)], at=tuple(m), mat=deck.emit((1.0, 0.60, 0.22), 40), seg=12, wobble=0.15); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y"); o.lightgroup = "fire"
    q = point("flashlight", tuple(m + d * 0.25 + Vector((0, -0.25, 0.1))), power, 0.15, "fire"); q.data.color = (1.0, 0.56, 0.22); smoke(tuple(m + d * 0.9 + Vector((0, 0.1, 0.15))), (0.95 * k, 0.6, 0.6 * k), 0.9, 80.0 + m.x)


def fires(who, at, face, floor, coat, hat, up=0.0, seed=0, k=1.0, shows=True):
    """A man with his musket to his shoulder, and what comes out of it. `up`: how far he points it above the level."""
    e, a = folk.person(who, dict(arm_l=((0.05, 0.85, 0.05 + up), (-0.22, 0.95, 0.25 + up)), arm_r=((0.55, 0.45, -0.10 + up), (-0.75, 0.45, 0.42)), leg_l=((0.08, 0.38, -0.92), (0.02, -0.02, -1.0)), leg_r=((0.08, -0.12, -1.0), (0.02, -0.30, -0.95)), bend=8, nod=4), at, face, floor, wear=("jacket", "breeches", f"hat:{hat}"), tone={"coat": coat}, seed=seed)
    l, r = a("hand_l"), a("hand_r"); d = (l - r).normalized(); d.z = up; d.normalize(); s = r - d * 0.32 + Vector((0, 0, 0.03)); firelock(tuple(s), tuple(s + d * 1.45))
    if shows: flash(tuple(s + d * 1.47), d, k)


def _cutting_muskets():
    """The vessel at the quay, her sails not loosed: four muskets in one instant, two from her and two from the quay, each showing a man or two. Nothing burns."""
    night((0.030, 0.033, 0.040)); sea(0.17, 0.06); at, turn = (0.5, 62.0), math.pi + 0.10; vessel(at, turn, 0.02, False); p, q = sheet(at, turn); D = 0.80; wall = deck.granite_far((0.15, 0.14, 0.125)); r = random.Random(3)
    for j in range(5):
        x = -14.0 + r.uniform(-1, 0)
        while x < 15: w = r.uniform(0.9, 1.7); deck.rough_box((w - 0.03, 7, 0.68), (x + w / 2, 69.4 + r.uniform(-0.03, 0.03) - 0.05 * j * 0, 0.1 + 0.70 * j), wall); x += w
    T_ = 3.24; house(-7.5, 82, 3.2, 9, 6, 3.2, None, 0.05); house(4.5, 84, 3.2, 12, 6, 5.2, None, -0.06); harbour()
    for x in (-3.1, 6.2): lathe("bollard", [(0, 0), (0.16, 0), (0.15, 0.6), (0.20, 0.7), (0, 0.78)], at=(x, 66.6, T_), mat=wall, seg=14)
    lathe("cask", [(0, 0), (0.28, 0), (0.36, 0.45), (0.28, 0.9), (0, 0.9)], at=(5.0, 67.4, T_), mat=deck.stuff("7d5c38"), seg=20); lathe("cask", [(0, 0), (0.28, 0), (0.36, 0.45), (0.28, 0.9), (0, 0.9)], at=(5.75, 67.7, T_), mat=deck.stuff("7d5c38"), seg=20)
    fires("Armand", p(2.2, 0.3), 2.35, D, BLUE, "cap", 0.32, 1); fires("Renouf", p(-6.0, 0.4), 0.75 + math.pi / 2, D, GREY, "round", 0.22, 2)
    fires("Ashby", (-5.6, 67.2), 1.10, T_, BROWN, "breton", -0.18, 3); fires("Penhallow", (7.0, 66.9), -1.50, T_, GREY, "breton", -0.15, 4)
    # others whom the flashes catch: one stoops at the cable with an axe's work to do, one crouches behind the casks, one runs
    folk.person("AbbeTwo", folk.POSES["stoops"], p(3.6, 0.8), q(0.2), D, wear=("jacket", "breeches", "hat:cap"), tone={"coat": BLUE}, seed=5); folk.person("Lisle", folk.POSES["kneels"], (5.4, 68.4), -1.2, T_, wear=("jacket", "breeches", "hat:breton"), seed=6); folk.person("Armand", folk.POSES["walks"], (-7.4, 68.4), -1.3, T_, wear=("jacket", "breeches", "hat:breton"), tone={"coat": BROWN}, seed=7)
