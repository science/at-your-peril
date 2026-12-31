"""
The week's pictures that the user sent back (2026-12-30, T286), photographed again: `SET=again ../week.sh <name> <folder>`. What they are made of is week.py's; the guns are ../gun.py's, lashed; the people are ../folk.py's, each at
something of his own.
"""
import os
import sys

import deck
import week
from week import *  # noqa: F403

sys.path.append(os.environ.get("FOLK", ""))                                          # where ../folk.py is, while it is not beside us
import folk  # noqa: E402
import gun  # noqa: E402

GROUPS = week.GROUPS
VIEWS = {
    "gun": view((0.10, 1.75, 2.15), (1.22, 3.62, 1.42), 44), "gun-side": view((-0.75, 2.55, 1.75), (1.05, 3.62, 1.45), 44),
    "battery-away": week.VIEWS["battery-away"], "battery-back": view((-0.80, 1.15, 2.85), (0.16, 4.80, 1.28), 43), "battery-muskets": week.HEAD, "battery-dark": week.VIEWS["battery-dark"],
    "mem-master": view((0.30, -2.55, 1.22), (0.30, 0.0, 1.52), 37),
}


def build(state, name):
    bpy.context.scene.render.threads = int(os.environ.get("THREADS", 3)); globals()["_" + name.replace("-", "_")](); return {}


def _battery_away():
    """As it was, but for the guns."""
    week._battery_away(); gun.rearm()


# The seamen of the raid: jackets of blue and grey and brown, none like his neighbour, and the strip of white canvas on the left arm of each.
BLUE, GREY, BROWN, CHECK = (0.020, 0.027, 0.058), (0.060, 0.062, 0.066), (0.075, 0.050, 0.030), (0.30, 0.29, 0.27)
SLOPS = {"breeches": (0.17, 0.155, 0.125), "stockings": (0.10, 0.09, 0.08), "rag": (0.78, 0.75, 0.66)}


def hand(who, pose, at, turn, floor, coat=BLUE, hat="cap", more=(), seed=0, hair=(0.045, 0.028, 0.017), **k):
    return folk.person(who, pose, at, turn, floor, wear=("jacket", "breeches", "bound:arm_l:0.32") + ((f"hat:{hat}",) if hat else ()) + tuple(more), tone={**SLOPS, "coat": coat, "hair": hair}, seed=seed, **k)


def firelock(a, b):
    """A musket from its butt to its muzzle."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); at = lambda t: tuple(a + d * t); stock = timber((0.08, 0.040, 0.020), (0.24, 0.13, 0.065), "X", 60.0, 0.45); l = (b - a).length
    curve("stock", [at(0), at(0.10), at(0.34), at(0.45), at(l * 0.86)], 0.021, stock, radii=[1.9, 1.7, 1.0, 1.1, 0.75], res=5); curve("barrel", [at(0.42), at(l)], 0.0105, iron(0.1), res=5); box("lock", (0.03, 0.14, 0.05), at(0.45), mat=iron(0.1), bev=0.004)


def _battery_back():
    """They come back aboard: one over the sill with his hand on the side rope, one behind him handing up a musket to a man who stoops for it, and in the boat each at something of his own."""
    ship(True); gun.rearm(); night(); sea(0.12, 0.05); sidelamp((GANG - 0.98, 3.72), 0.5); low_coast(900, 22)
    # over the sill: his left foot upon it and the other still on the step without, his weight going forward on to it, his right hand on the rope at his right side
    e, at = hand("Armand", dict(arm_r=((0.62, 0.42, 0.05), (-0.05, 0.42, 0.90)), arm_l=((0.35, 0.45, -0.80), (0.05, 0.80, -0.55)), leg_l=((0.10, 0.90, -0.30), (0.04, -0.10, -1.0)), leg_r=((0.06, -0.10, -1.0), (0.02, -0.25, -0.97)), bend=24, nod=-12, turn=14, grip=60), (GANG - 0.12, 4.98), 0.10, DECK - 0.30, BLUE, None, seed=1, hair=(0.10, 0.055, 0.022))
    r = at("hand_r"); hemp = gun.hemp(); gun.rope([(GANG - 0.60, 4.50, DECK + 1.50), (r.x - 0.02, r.y - 0.01, r.z + 0.06), (r.x - 0.03, r.y + 0.02, r.z - 0.10), (GANG - 0.62, 4.90, DECK + 0.10), (GANG - 0.62, 4.94, DECK - 0.60)], 0.017)
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith("manrope") and o.data.splines[0].points[0].co.x < GANG]
    # behind him in the boat, one who sets a bag upon the sill for him
    lift = dict(arm_l=((0.12, 0.62, -0.62), (-0.10, 0.95, 0.42)), arm_r=((0.12, 0.62, -0.62), (-0.10, 0.95, 0.42)), bend=14, nod=-10, turn=-16, grip=20); hand("Ashby", lift, (GANG + 0.42, 5.52), 0.10, -0.10, BROWN, "cap", ("beard",), seed=3); canvas_bag((GANG + 0.20, 4.86), 0.10, DECK + 0.05, 1.05)
    x, y = GANG + 0.45, 6.30; boat((x, y), 0.04, 7.4, 0, False); wood_ = deck.stuff("7d5c38")
    for k in (-1.9, -0.9, 1.1, 2.1): box("thwart", (0.20, 1.7, 0.035), (x + k, y + 0.04 * k, 0.30), mat=wood_, bev=0.004)
    # a hurt man on his feet, a rag round his head, and the friend who has him about the waist
    hand("Penhallow", dict(folk.POSES["half-turned"], nod=22, lean=8), (0.50, 6.60), 0.35, -0.12, GREY, None, ("bound:head:0.5",), seed=4); hand("AbbeTwo", dict(folk.POSES["bears"], bend=10, turn=30), (0.84, 6.86), 0.25, -0.12, BLUE, "round", seed=5)
    # and one on his feet at the bow of her, lifting his oar in
    e, a3 = hand("Renouf", dict(arm_l=((0.35, 0.60, -0.35), (0.05, 0.60, 0.70)), arm_r=((0.25, 0.60, -0.70), (0.0, 0.95, 0.05)), leg_l=((0.12, 0.35, -0.93), (0.02, -0.1, -1.0)), bend=8, turn=-14, nod=-16), (-0.98, 6.95), 0.75, -0.12, GREY, "cap", seed=6); p, q = a3("hand_l"), a3("hand_r"); d = Vector((0.42, 0.12, 0.90)).normalized(); m = p.lerp(q, 0.5); s, t = m - d * 0.9, m + d * 2.5
    curve("oar", [tuple(s), tuple(m), tuple(t)], 0.024, wood_, radii=[0.8, 1.1, 0.8], res=4); b = box("blade", (0.13, 0.85, 0.018), tuple(t), mat=wood_, bev=0.004); b.rotation_mode = "QUATERNION"; b.rotation_quaternion = d.to_track_quat("Y", "Z")
    point("below", (GANG - 0.40, 5.60, 2.45), 9.0, 0.06, "lantern")


def _battery_muskets():
    """One flash of powder behind the wall, which stands black before it and whole. No fire, and nobody to be seen."""
    ship(); night((0.024, 0.027, 0.034)); sea(0.10, 0.05); y, z = headland(); wall = deck.granite_far((0.19, 0.18, 0.16))
    for k in (-8, -3, 3, 8): deck.rough_box((2.2, 1.8, 10.1), (HX + k * 2.1, y + 0.012 * k * k, z + 1.52 - 3.5), wall)
    x = HX - 7.0; q = point("flashlight", (x, y + 6.0, z + 2.6), 5.0e5, 0.9, "fire"); q.data.color, q.visible_glossy = (1.0, 0.62, 0.27), False; q = point("flashlight", (x, y + 7.0, z + 6.5), 2.0e5, 0.9, "fire"); q.data.color, q.visible_glossy = (1.0, 0.62, 0.27), False
    o = lathe("flash", [(0, -2.2), (1.5, -1.5), (2.3, 0), (1.7, 1.6), (0.8, 2.9), (0, 3.6)], at=(x, y + 7.0, z + 2.6), mat=deck.emit((1.0, 0.72, 0.34), 14), seg=20, wobble=0.12); o.lightgroup = "fire"
    for k, (dx, dz, w, h) in enumerate(((0, 4.0, 10, 4.5), (-7, 3.0, 8, 3.4), (7, 3.4, 9, 3.6), (4, 7.0, 8, 3.4))): smoke((x + dx, y + 9, z + dz), (w, 6, h), 0.09, 60.0 + k)


def _battery_dark():
    """The same head by starlight and nothing on it. Close to us an unlit lantern hangs from above, for nobody is to be called back."""
    ship(); night((0.043, 0.047, 0.055)); sea(0.10, 0.06); headland(); v = VIEWS["battery-dark"]; at = Vector(v["at"]); q = (Vector(v["look"]) - at).to_track_quat("-Z", "Y"); k = 18 / v["lens"]; p = at + q @ (Vector(((2 * 0.135 - 1) * k, (1 - 2 * 0.60) * k * 9 / 16, -1)) * 2.35)
    was = set(bpy.data.objects); deck.lantern((0, 0), 0.6); made = [o for o in set(bpy.data.objects) - was if o.parent is None]; lamps = [o for o in set(bpy.data.objects) - was if o.type == "LIGHT" or "flame" in o.name]
    for o in lamps: o.hide_render = True
    bpy.context.view_layer.update(); top = max((o.matrix_world @ Vector(c)).z for o in set(bpy.data.objects) - was if o.type == "MESH" for c in o.bound_box) - DECK
    for o in made: o.location = Vector((o.location.x + p.x, o.location.y + p.y, o.location.z - DECK + p.z))
    gun.rope([(p.x, p.y, p.z + top - 0.02), (p.x + 0.004, p.y, p.z + top + 0.5), (p.x, p.y, p.z + top + 1.2)], 0.008)
    area("star", (p.x - 1.2, p.y - 1.4, p.z + 1.2), tuple(p), (1.2, 1.2), 2.2, "sky")


def pointing(body, v, s, deg):
    """As folk.grip, but the forefinger of his left hand is out straight."""
    if s != "l": return folk_grip(body, v, s, deg)
    j = body.j; g = lambda n: j[f"{n}_{s}"]; out = folk_grip(body, v, s, 66); chain = [g("index_01"), g("index_02"), g("index_03")]; chain.append(chain[2] + (chain[2] - chain[1]) * 1.6); near = np.full(len(v), 1e9); mid = [g("middle_01"), g("middle_02"), g("middle_03")]; mid.append(mid[2] + (mid[2] - mid[1]) * 1.6); far = np.full(len(v), 1e9)
    for line, d in ((chain, near), (mid, far)):
        for a, b in zip(line, line[1:]): t = np.clip((v - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); d[:] = np.minimum(d, np.linalg.norm(v - a - t[:, None] * (b - a), axis=1))
    k = (near < 1.6) & (near < far); out[k] = v[k]; return out


folk_grip = folk.grip


def _mem_master():
    """The master's body for the old painting: turned to the right, one foot before him, leaning on to it, his left arm up and the forefinger out, his eyes along it. Alone upon nothing, to be laid over the painting."""
    folk.grip = pointing; night((0.6, 0.6, 0.6), (0.5, 0.52, 0.56), 1.5); bpy.context.scene.render.film_transparent = True
    folk.person("Penhallow", dict(arm_l=((0.42, 0.62, 0.80), (0.20, 0.62, 0.86)), arm_r=((0.25, -0.25, -0.95), (0.10, 0.35, -0.93)), leg_l=((0.06, 0.55, -0.83), (0.02, 0.02, -1.0)), leg_r=((0.06, -0.25, -0.97), (0.02, -0.45, -0.90)), bend=19, nod=-40, turn=-4), (-0.42, 0.0), 0.86, 0.0, wear=("coat", "breeches", "hat:round"), tone={"coat": (0.020, 0.026, 0.050), "breeches": (0.42, 0.36, 0.26), "hair": (0.5, 0.48, 0.44)}, seed=3)
    area("day", (2.0, -2.5, 3.6), (0, 0, 1.5), (2.0, 2.0), 60, "sky")


def _gun():
    ship(); night((0.35, 0.36, 0.38), (0.25, 0.27, 0.30), 1.0); gun.rearm((4,)); area("day", (-1.0, 1.0, 4.5), (1.2, 3.6, 1.3), (1.6, 1.6), 90, "sky")


_gun_side = _gun
