"""Cuts an officer's coat, waistcoat and neckcloth to a figure's own shape, for the portrait studio (../studio.py).
  WORK  the folder outside the repository that holds <name>-Body.obj, -Face.obj and -joints.json (../shape.py)
  blender -b --factory-startup -P coat.py -- <name> <cut> [look.png]
The cuts are CUTS, below: an officer's, by his rank, and what a man ashore wore. CLOAK=1 lays a cloak over whichever it is, its hood lying back. The cloths' own colours are
the studio's (../wardrobe.py), for each person.
Centimetres. Unreal's y is turned over on the way in, so that here he faces -y with his left hand at +x. Nothing of Epic's is in what comes out:
the body is only the tailor's dummy."""
import json, math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

name, rank = sys.argv[sys.argv.index("--") + 1:][:2]
look = (sys.argv[sys.argv.index("--") + 3:] or [None])[0]
pose = os.environ.get("POSE")                                       # how he sits (POSES); without it he stands with his arms down, for a portrait
made_for = name + (f"-{pose}" if pose else "")
WORK = os.environ["WORK"]
J = {k: Vector((v[0], -v[1], v[2])) for k, v in json.load(open(f"{WORK}/{name}-joints.json")).items()}
RISE = 162.4 - J["neck_01"].z                                       # the pattern's heights are for a man whose neck is here: another is lifted to it, and let down again when all is cut
for v in J.values(): v.z += RISE
for o in list(bpy.data.objects): bpy.data.objects.remove(o)


def ease(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def read(part):
    vs, fs = [], []
    for l in open(f"{WORK}/{name}-{part}.obj"):
        a = l.split()
        if a[0] == "v": vs.append((float(a[1]), -float(a[2]), float(a[3]) + RISE))
        elif a[0] == "f": fs.append([int(i) - 1 for i in a[1:]])
    return vs, fs


def mesh(n, vs, fs, mat=None, smooth=True):
    m = bpy.data.meshes.new(n)
    m.from_pydata([tuple(v) for v in vs], [], fs)
    m.validate(); m.update()
    o = bpy.data.objects.new(n, m)
    bpy.context.scene.collection.objects.link(o)
    if mat: m.materials.append(mat)
    if smooth: m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    return o


def cloth(n, rgb, rough=0.85):
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value, b.inputs["Roughness"].default_value = (*rgb, 1), rough
    if n == "gilt": b.inputs["Metallic"].default_value = 1.0
    return m


# facing: the lapels' cloth; edge: the collar's piping; lace: rows of it on the cuff; bullion: his epaulettes; stock: a black stock and no neckcloth tied; button: of what;
# fall: a collar that turns down, and of what; shut: buttoned to the throat; kerchief: knotted about the neck, of its own cloth; ease: cut for a stouter man, in centimetres; fallen: how much lower his shoulders hang than other men's, for one who has no heart left.
CUTS = {"lieutenant": dict(facing="white", edge="white"), "admiral": dict(lace=3, bullion=True), "captain": dict(bullion=True), "captain-stock": dict(bullion=True, stock=True),
        "civil": dict(button="horn", fall="blue"), "gentleman": dict(button="horn", fall="velvet", ease=0.7), "riding": dict(button="horn", fall="blue", shut=True), "riding-hangs": dict(button="horn", fall="blue", shut=True, ease=0.9, fallen=1.2),
        "jacket": dict(button="horn", fall="blue", kerchief=True, ease=0.4), "gown": dict(button="horn", gown=True, shut=True),
        "shirt": dict(button="horn", fall="linen", shut=True, shirt=True, ease=1.3)}      # a man at work in his shirt, the sleeves of it turned up above the elbow and his forearms bare
CUT = CUTS[rank]
CLOAK = os.environ.get("CLOAK") == "1"
if CLOAK: made_for += "-cloak"
BLUE, WHITE, LINEN, GILT = cloth("blue", (0.012, 0.018, 0.045)), cloth("white", (0.62, 0.59, 0.51)), cloth("linen", (0.78, 0.76, 0.71)), cloth("gilt", (0.83, 0.58, 0.22), 0.32)
HORN, VELVET, STOCK, KERCHIEF, WOOL = cloth("horn", (0.03, 0.022, 0.016), 0.4), cloth("velvet", (0.035, 0.022, 0.014)), cloth("stock", (0.008, 0.008, 0.009), 0.6), cloth("kerchief", (0.30, 0.03, 0.02)), cloth("cloak", (0.05, 0.03, 0.02))
BREECHES = WHITE if rank.split("-")[0] in ("lieutenant", "admiral", "captain") else cloth("breeches", (0.08, 0.066, 0.05))      # an officer's are white as his waistcoat; a landsman's of darker stuff
if CUT.get("shirt"): BLUE = LINEN
STEEL = cloth("steel", (0.40, 0.40, 0.41), 0.35)
NAMED = {"white": WHITE, "blue": BLUE, "linen": LINEN, "velvet": VELVET, "horn": HORN, "gilt": GILT}
CUT_HAT = cloth("felt", (0.012, 0.011, 0.010), 0.9)
AT_NECK = KERCHIEF if CUT.get("kerchief") else STOCK if CUT.get("stock") else LINEN


def apply(o, kind, **kw):
    if kind == "SUBSURF" and not kw.get("levels"): return
    m = o.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)


# --- the dummy: his body with the arms let down from the way Unreal stands him, and what is under the coat only
vs, fs = read("Body")
DOWN = math.radians(24)
STANDS = (pose or "").startswith("standing")                         # on his feet: `standing` has his hands behind him, to be seen from behind; standing-breath and the others have them before him
BEFORE = STANDS and pose != "standing"                             # his arms are before him: his trunk is cut as if they hung, hands and all, and they are laid over it
SEAT = 0 if STANDS else 55.0 - (J["thigh_l"].z - RISE + 1.5)               # how far he comes down when he sits: his hips to 55 cm from the deck
# Where each arm goes when he sits at a table: which way the upper arm and the forearm point (outward, forward, up), and how far each finger's joints are
# bent, in degrees from the way Unreal stands him. `lie`: the back of the hand up (0) or turned to its little finger's edge (90).
POSES = {
    "writing": {"r": dict(upper=(0.22, 0.52, -0.83), fore=(-0.30, 0.95, -0.03), lie=38, curl=(34, 40, 22), first=(26, 34, 14), thumb=(14, 26)),
                "l": dict(upper=(0.32, 0.46, -0.83), fore=(-0.42, 0.90, -0.03), lie=4, curl=(2, 6, 4), first=(0, 4, 2), thumb=(-4, 4))},
    "listening": {"r": dict(upper=(0.26, 0.50, -0.83), fore=(-0.56, 0.83, -0.02), lie=10, curl=(4, 8, 6), first=(1, 5, 4), thumb=(0, 4)),
                  "l": dict(upper=(0.28, 0.40, -0.87), fore=(-0.50, 0.86, 0.02), lie=16, curl=(7, 12, 8), first=(4, 8, 6), thumb=(2, 6))},
    # Both on the table, over his gloves.
    "gloves": {"r": dict(upper=(0.24, 0.46, -0.85), fore=(-0.52, 0.85, -0.02), lie=14, curl=(16, 20, 12), first=(9, 15, 9), thumb=(4, 10)),
               "l": dict(upper=(0.26, 0.38, -0.88), fore=(-0.52, 0.85, 0.02), lie=18, curl=(13, 18, 11), first=(8, 13, 8), thumb=(4, 10))},
    # Both hands about the foot of his glass, which stands to his right (../../blender/shots/inn.py).
    "glass": {"r": dict(upper=(0.22, 0.02, -0.97), fore=(-0.10, 0.98, 0.10), lie=58, curl=(26, 30, 18), first=(18, 26, 14), thumb=(4, 14)),
              "l": dict(upper=(0.20, 0.36, -0.91), fore=(-0.86, 0.50, 0.05), lie=46, curl=(26, 30, 18), first=(18, 26, 14), thumb=(4, 14))},
    # Nothing in them: his left hand laid over his right, in his lap. `on`: how high above the floor what they lie on is, if it is not the table.
    "lap": {"r": dict(upper=(0.20, 0.16, -0.97), fore=(-0.60, 0.78, -0.20), lie=24, curl=(20, 24, 14), first=(14, 20, 10), thumb=(4, 10), on=65.5),
            "l": dict(upper=(0.22, 0.20, -0.96), fore=(-0.72, 0.68, -0.15), lie=14, curl=(18, 22, 12), first=(12, 18, 10), thumb=(4, 12), on=68.8)},
    "standing": {"r": dict(upper=(0.30, -0.24, -0.92), fore=(-0.80, -0.50, -0.32), lie=70, curl=(24, 28, 16), first=(18, 24, 12), thumb=(4, 10), on=93.0),
                 "l": dict(upper=(0.30, -0.28, -0.91), fore=(-0.78, -0.55, -0.30), lie=70, curl=(28, 32, 18), first=(20, 26, 14), thumb=(6, 12), on=97.0)},
    "giving": {"r": dict(upper=(0.12, 0.80, -0.58), fore=(-0.16, 0.98, -0.06), lie=30, curl=(30, 34, 18), first=(20, 28, 12), thumb=(10, 24)),
               "l": dict(upper=(0.34, 0.44, -0.83), fore=(-0.72, 0.69, -0.03), lie=6, curl=(8, 12, 8), first=(4, 8, 6), thumb=(0, 6))},
    # At supper, and busy (T286). `free`: the hand is in the air, where the arm holds it, and is not let down on the table. Those who lean in are bent forward afterwards (`bend` in
    # ../../shots.json), and the table is as much higher on them.
    "eating": {"r": dict(upper=(0.30, 0.34, -0.89), fore=(-0.50, 0.78, 0.36), lie=62, curl=(46, 52, 28), first=(34, 44, 20), thumb=(14, 26), free=True),
               "l": dict(upper=(0.30, 0.52, -0.80), fore=(-0.42, 0.90, 0.0), lie=16, curl=(16, 22, 12), first=(10, 16, 9), thumb=(4, 10))},
    "telling": {"r": dict(upper=(0.38, 0.30, -0.87), fore=(0.02, 0.74, 0.67), lie=112, curl=(10, 16, 10), first=(2, 8, 5), thumb=(-6, 2), free=True),
                "l": dict(upper=(0.30, 0.52, -0.80), fore=(-0.46, 0.88, 0.0), lie=12, curl=(12, 16, 10), first=(6, 11, 7), thumb=(3, 8))},
    "drinking": {"l": dict(upper=(0.30, 0.30, -0.91), fore=(-0.30, 0.80, 0.52), lie=78, curl=(40, 46, 26), first=(30, 38, 18), thumb=(14, 24), free=True),
                 "r": dict(upper=(0.32, 0.54, -0.78), fore=(-0.50, 0.86, 0.0), lie=14, curl=(16, 20, 12), first=(10, 15, 9), thumb=(4, 10))},
    "leaning": {"r": dict(upper=(0.26, 0.60, -0.76), fore=(-0.62, 0.78, 0.0), lie=10, curl=(14, 18, 11), first=(8, 13, 8), thumb=(4, 10), on=83.0),
                "l": dict(upper=(0.28, 0.52, -0.80), fore=(-0.66, 0.75, 0.0), lie=16, curl=(16, 22, 12), first=(10, 16, 9), thumb=(4, 10), on=86.5)},
    "breaking": {"r": dict(upper=(0.28, 0.44, -0.85), fore=(-0.50, 0.84, 0.20), lie=66, curl=(42, 48, 26), first=(34, 42, 20), thumb=(16, 26), free=True),
                 "l": dict(upper=(0.28, 0.44, -0.85), fore=(-0.50, 0.84, 0.20), lie=66, curl=(42, 48, 26), first=(34, 42, 20), thumb=(16, 26), free=True)},
    # Over the chart: the dividers in his right hand, their points on the paper, and his left laid flat on it.
    "measuring": {"r": dict(upper=(0.24, 0.50, -0.83), fore=(-0.36, 0.93, 0.0), lie=44, curl=(40, 46, 24), first=(28, 36, 14), thumb=(14, 26), on=80.0),
                  "l": dict(upper=(0.34, 0.50, -0.80), fore=(-0.24, 0.97, 0.0), lie=4, wrist=8, curl=(4, 7, 5), first=(1, 5, 3), thumb=(-4, 4), on=81.5)},
    # On his feet and bent a long way over the table (`bend` 32, and lifted, for he was cut sitting; his legs are not made): he leans on his right hand, bent back at the wrist, and his left hangs behind the chair.
    "stooping": {"r": dict(upper=(0.30, 0.72, -0.62), fore=(0.02, 0.93, -0.36), lie=0, wrist=52, curl=(4, 8, 5), first=(0, 5, 3), thumb=(-6, 2), up=(0, -0.53, 0.85), free=True),
                 "l": dict(upper=(0.26, 0.06, -0.96), fore=(0.05, 0.50, -0.86), lie=60, curl=(34, 42, 24), first=(26, 34, 18), thumb=(8, 18), free=True)},
    # At the gangway. Out of breath, his right hand laid on his breast; at his uncle's elbow, the other hand on his hilt; with something held close against his chest inside his coat; and showing them the way.
    "standing-breath": {"r": dict(upper=(0.32, 0.30, -0.90), fore=(-0.66, 0.50, 0.56), lie=30, curl=(10, 14, 9), first=(6, 10, 6), thumb=(2, 6), free=True),
                        "l": dict(upper=(0.16, 0.02, -0.99), fore=(0.02, 0.24, -0.97), lie=80, curl=(20, 26, 15), first=(14, 20, 10), thumb=(4, 10), free=True)},
    "standing-sword": {"l": dict(upper=(0.34, -0.10, -0.93), fore=(-0.10, 0.62, -0.78), lie=20, curl=(46, 54, 28), first=(38, 46, 20), thumb=(10, 20), free=True),
                       "r": dict(upper=(0.34, 0.26, -0.90), fore=(0.30, 0.86, -0.08), lie=40, curl=(20, 26, 14), first=(12, 18, 10), thumb=(4, 12), free=True)},
    "standing-holds": {"r": dict(upper=(0.30, 0.34, -0.89), fore=(-0.70, 0.52, 0.50), lie=24, curl=(26, 32, 18), first=(20, 26, 14), thumb=(6, 14), free=True),
                       "l": dict(upper=(0.30, 0.32, -0.90), fore=(-0.76, 0.60, 0.26), lie=24, curl=(26, 32, 18), first=(20, 26, 14), thumb=(6, 14), free=True)},
    # By the hammocks, a hand on them till he has his breath, his hat held before him in the other.
    "standing-rail": {"r": dict(upper=(0.62, 0.02, -0.78), fore=(0.62, 0.40, 0.10), lie=4, curl=(16, 24, 14), first=(10, 18, 10), thumb=(0, 8), free=True),
                      "l": dict(upper=(0.30, 0.20, -0.93), fore=(-0.36, 0.88, -0.22), lie=100, curl=(38, 44, 24), first=(32, 38, 18), thumb=(12, 22), free=True)},
    # Bent low behind a gun (`bend` 55, and let down as much as his knees would give; the gun hides his legs): his right hand laid on the breech, his left keeping the sword back.
    "standing-lays": {"r": dict(upper=(0.12, 0.90, -0.42), fore=(-0.16, 0.98, 0.10), lie=0, wrist=50, curl=(10, 14, 9), first=(4, 9, 6), thumb=(-4, 4), up=(0, -0.80, 0.60), free=True),
                      "l": dict(upper=(0.36, 0.10, -0.93), fore=(-0.10, 0.66, -0.74), lie=20, curl=(46, 54, 28), first=(38, 46, 20), thumb=(10, 20), free=True)},
    # On one knee behind a carronade, his right knee on the deck and his left leg bent, his eye over the top of the barrel (T286): his right hand is laid on the breech, on the far side of it, and his left
    # presses the hilt down, so that the scabbard stands out behind him. `room`: these ways are the room's, for he is leaned forward afterwards by KNEEL.
    "standing-kneels": {"r": dict(upper=(0.14, 0.77, -0.62), fore=(-0.27, 0.83, 0.48), lie=30, wrist=20, curl=(16, 22, 14), first=(10, 16, 9), thumb=(2, 10), room=True, free=True),
                        "l": dict(upper=(0.42, -0.70, -0.48), fore=(-0.16, -0.22, -0.96), lie=60, curl=(46, 54, 28), first=(38, 46, 20), thumb=(10, 20), room=True, free=True)},
    # He has come out of turn to say something (`kergoat-news`): his wet hat in his left hand, the right open and a little out. And she rolls her sleeve up as she looks about her.
    "standing-news": {"r": dict(upper=(0.20, 0.24, -0.95), fore=(0.14, 0.90, -0.40), lie=130, curl=(12, 18, 11), first=(4, 10, 6), thumb=(-4, 4), free=True),
                      "l": dict(upper=(0.20, 0.16, -0.97), fore=(-0.24, 0.72, -0.64), lie=100, curl=(38, 44, 24), first=(32, 38, 18), thumb=(12, 22), free=True)},
    "standing-rolls": {"r": dict(upper=(0.26, 0.40, -0.88), fore=(-0.86, 0.50, 0.12), lie=20, curl=(34, 40, 22), first=(26, 34, 16), thumb=(12, 22), free=True),
                       "l": dict(upper=(0.24, 0.24, -0.94), fore=(-0.40, 0.90, 0.16), lie=60, curl=(26, 32, 18), first=(18, 26, 14), thumb=(6, 14), free=True)},
    # On one knee by a man who lies there, as at the carronade but with no sword: two fingers on his wrist, the other hand beside him.
    "standing-tends": {"r": dict(upper=(0.20, 0.60, -0.77), fore=(-0.24, 0.72, -0.65), lie=20, curl=(24, 30, 18), first=(6, 14, 8), thumb=(6, 14), room=True, free=True),
                       "l": dict(upper=(0.20, 0.52, -0.83), fore=(-0.16, 0.66, -0.73), lie=30, curl=(20, 26, 15), first=(12, 18, 10), thumb=(4, 12), room=True, free=True)},
    # Level 3's road home. A letter in his right hand and a candlestick held up beside it in his left (`m3-gorey`); the account in his right and a hand bell rung in his left (`m3-dock`); a boy with a slate held before him, a finger on
    # one of its strokes; and the lieutenant who takes hold of it by the edge, his speaking trumpet hanging in the other hand (`m3-hext-slate`).
    "standing-reads": {"r": dict(upper=(0.20, 0.30, -0.93), fore=(-0.34, 0.82, 0.42), lie=40, curl=(30, 36, 20), first=(20, 28, 14), thumb=(8, 18), free=True),
                       "l": dict(upper=(0.34, 0.26, -0.90), fore=(0.02, 0.90, 0.34), lie=84, curl=(44, 52, 28), first=(36, 44, 20), thumb=(12, 24), free=True)},
    "standing-rings": {"r": dict(upper=(0.24, 0.26, -0.93), fore=(-0.24, 0.86, 0.40), lie=44, curl=(30, 36, 20), first=(20, 28, 14), thumb=(8, 18), free=True),
                       "l": dict(upper=(0.34, 0.38, -0.86), fore=(0.10, 0.93, -0.24), lie=74, curl=(44, 52, 28), first=(36, 44, 20), thumb=(12, 24), free=True)},
    "standing-shows": {"l": dict(upper=(0.24, 0.22, -0.94), fore=(-0.22, 0.88, 0.36), lie=50, curl=(36, 42, 24), first=(28, 36, 18), thumb=(8, 20), free=True),
                       "r": dict(upper=(0.26, 0.34, -0.90), fore=(-0.46, 0.76, 0.44), lie=30, curl=(52, 60, 30), first=(4, 10, 6), thumb=(16, 28), free=True)},
    "standing-takes": {"r": dict(upper=(0.24, 0.46, -0.85), fore=(-0.06, 0.97, 0.10), lie=50, curl=(34, 40, 22), first=(26, 34, 16), thumb=(8, 20), free=True),
                       "l": dict(upper=(0.24, 0.0, -0.97), fore=(0.06, 0.36, -0.93), lie=84, curl=(46, 54, 28), first=(38, 46, 20), thumb=(10, 20), free=True)},
    # Both hands about a tin cup before him, for the warmth. And bent over a man on the table (`bend` 30, as `stooping`), both hands at one arm of his.
    "cup": {"r": dict(upper=(0.26, 0.46, -0.85), fore=(-0.50, 0.86, 0.0), lie=66, curl=(34, 40, 22), first=(26, 34, 16), thumb=(10, 20)),
            "l": dict(upper=(0.26, 0.46, -0.85), fore=(-0.50, 0.86, 0.0), lie=66, curl=(36, 42, 23), first=(28, 36, 17), thumb=(10, 20))},
    # At breakfast: he wipes a small knife clean on his napkin, as he would an instrument; he turns a crust over and over; two fingers mark a place on the chart.
    "wiping": {"r": dict(upper=(0.26, 0.42, -0.87), fore=(-0.56, 0.80, 0.22), lie=58, curl=(40, 46, 26), first=(18, 26, 14), thumb=(12, 20), free=True),
               "l": dict(upper=(0.26, 0.42, -0.87), fore=(-0.58, 0.80, 0.16), lie=44, curl=(42, 48, 26), first=(34, 42, 20), thumb=(16, 26), free=True)},
    "crust": {"r": dict(upper=(0.26, 0.40, -0.88), fore=(-0.54, 0.84, 0.0), lie=60, curl=(38, 44, 24), first=(26, 34, 16), thumb=(14, 24)),
              "l": dict(upper=(0.26, 0.36, -0.90), fore=(-0.62, 0.78, 0.0), lie=14, curl=(18, 22, 12), first=(12, 18, 10), thumb=(4, 12))},
    "points": {"r": dict(upper=(0.24, 0.50, -0.83), fore=(-0.36, 0.93, 0.0), lie=30, curl=(52, 60, 30), first=(4, 10, 6), thumb=(16, 28), on=80.0),
               "l": dict(upper=(0.34, 0.50, -0.80), fore=(-0.24, 0.97, 0.0), lie=4, wrist=8, curl=(4, 7, 5), first=(1, 5, 3), thumb=(-4, 4), on=81.5)},
    "tying": {"r": dict(upper=(0.20, 0.62, -0.76), fore=(-0.30, 0.94, 0.12), lie=48, curl=(36, 42, 24), first=(24, 32, 16), thumb=(12, 24), free=True),
              "l": dict(upper=(0.20, 0.56, -0.80), fore=(-0.34, 0.93, 0.06), lie=36, curl=(32, 38, 22), first=(20, 28, 14), thumb=(10, 20), free=True)},
    # On her knees beside one who sits (`drop` 40, `bend` 18: `sister-cup`): her left arm behind his back with the hand laid flat on his shoulder, and in her right a cup. And asleep on the planks (`drop` 45: `sister-asleep`): her right hand still on the roll of
    # bandage in her lap (../../blender/shots/hurt.py, `morning_watch`), the left one fallen open beside it.
    "standing-gives": {"l": dict(upper=(0.30, 0.80, -0.48), fore=(-0.05, 0.96, 0.20), lie=86, curl=(12, 16, 10), first=(6, 12, 8), thumb=(-2, 6), free=True),
                       "r": dict(upper=(0.30, 0.48, -0.82), fore=(-0.35, 0.24, 0.90), lie=78, curl=(38, 44, 24), first=(30, 38, 18), thumb=(12, 22), free=True)},
    "asleep": {"r": dict(upper=(0.20, 0.14, -0.97), fore=(-0.52, 0.82, -0.20), lie=10, curl=(22, 28, 16), first=(16, 22, 12), thumb=(4, 12), on=71.5),
               "l": dict(upper=(0.30, 0.10, -0.95), fore=(-0.34, 0.90, -0.24), lie=168, curl=(20, 26, 15), first=(12, 18, 11), thumb=(4, 10), on=66.0)},
    # On the arms-chest, a week in those clothes (`fetched-four`). `legs`: where his knee, his ankle and his toes are, if he does not sit at a table: sideways outward, before him, and up from the deck. The nephew (`bend` 26), an elbow on his knee,
    # holds half of his biscuit out to his left; the abbe's hands are empty, and he has them open before him; the count has slid down asleep with one hand on his waistcoat and his feet a long way off; and she sleeps with her hands under her apron.
    "shares": {"l": dict(upper=(0.42, 0.62, -0.66), fore=(0.40, 0.86, 0.20), lie=128, curl=(30, 36, 20), first=(18, 26, 14), thumb=(6, 16), free=True),
               "r": dict(upper=(0.20, 0.44, -0.88), fore=(-0.22, 0.90, 0.02), lie=60, curl=(34, 40, 22), first=(26, 34, 16), thumb=(10, 20), free=True),
               "tilt": 24, "legs": {"l": ((17, -46, 51), (19, -40, 8), (23, -58, 2.5)), "r": ((17, -47, 50), (15, -56, 8), (18, -74, 2.5))}},
    "empty": {"l": dict(upper=(0.24, 0.16, -0.96), fore=(0.06, 0.96, 0.10), lie=150, curl=(16, 22, 13), first=(6, 12, 8), thumb=(-4, 4), free=True),
              "r": dict(upper=(0.20, 0.26, -0.94), fore=(-0.22, 0.95, -0.08), lie=128, curl=(22, 28, 16), first=(12, 18, 10), thumb=(0, 8), free=True),
              "legs": {"l": ((8, -47, 52), (7, -42, 8), (8, -60, 2.5)), "r": ((8, -47, 52), (9, -45, 8), (13, -62, 2.5))}},
    "slid": {"r": dict(upper=(0.24, 0.02, -0.97), fore=(-0.72, 0.66, 0.10), lie=18, curl=(20, 26, 15), first=(12, 18, 10), thumb=(4, 12), free=True),
             "l": dict(upper=(0.22, 0.10, -0.97), fore=(0.02, 0.97, -0.22), lie=100, curl=(28, 34, 19), first=(20, 28, 14), thumb=(4, 12), free=True),
             "tilt": -11, "legs": {"l": ((11, -49, 44), (8, -88, 9), (17, -99, 15)), "r": ((14, -47, 51), (17, -60, 8), (26, -74, 2.5))}},
    "huddled": {"r": dict(upper=(0.20, 0.10, -0.97), fore=(-0.34, 0.80, -0.50), lie=30, curl=(20, 26, 15), first=(14, 20, 12), thumb=(4, 12), free=True),
                "l": dict(upper=(0.20, 0.14, -0.97), fore=(-0.30, 0.82, -0.48), lie=30, curl=(20, 26, 15), first=(14, 20, 12), thumb=(4, 12), free=True)},
    # On the stair, a step above us: his left hand on the rope at the wall, and the other at his side (`castle-stair`).
    "standing-rope": {"l": dict(upper=(0.52, 0.24, -0.80), fore=(0.62, 0.66, 0.12), lie=84, curl=(50, 58, 30), first=(42, 50, 24), thumb=(22, 34), free=True),
                      "r": dict(upper=(0.20, 0.06, -0.97), fore=(-0.06, 0.36, -0.93), lie=78, curl=(24, 30, 17), first=(16, 22, 12), thumb=(4, 12), free=True)},
    # On the jetty at Gorey, seen from behind: his right hand on the edge of a hurdle, and his hat under the other arm (`gorey-captain`).
    "standing-edge": {"r": dict(upper=(0.34, 0.46, -0.82), fore=(0.06, 0.86, -0.50), lie=12, curl=(26, 32, 18), first=(20, 26, 14), thumb=(4, 12), free=True),
                      "l": dict(upper=(0.30, -0.10, -0.95), fore=(-0.30, 0.80, 0.16), lie=90, curl=(40, 48, 26), first=(34, 42, 20), thumb=(12, 22), free=True)},
    "standing-hail": {"r": dict(upper=(0.30, 0.34, -0.89), fore=(0.20, 0.92, 0.10), lie=150, curl=(8, 12, 8), first=(2, 6, 4), thumb=(-6, 2), free=True),
                      "l": dict(upper=(0.18, 0.02, -0.98), fore=(0.0, 0.26, -0.96), lie=80, curl=(20, 26, 15), first=(14, 20, 10), thumb=(4, 10), free=True)},
}
# He kneels: how far he leans forward, about a line 55 cm from the deck, and how far he is let down; `bend` and `drop` of his shot must say the same.
KNEEL = dict(bend=45, drop=38)
def leaned(v):
    """A way in the room (outward, forward, up), as it is on him before he is leaned."""
    b = math.radians(KNEEL["bend"]); return (v[0], v[1] * math.cos(b) - v[2] * math.sin(b), v[1] * math.sin(b) + v[2] * math.cos(b))
def in_room(x, y, z):
    """A place by the deck (he looks along -y), as it is on him before he is leaned and let down."""
    b = math.radians(KNEEL["bend"]); z += KNEEL["drop"] - 55; return (x, y * math.cos(b) + z * math.sin(b), -y * math.sin(b) + z * math.cos(b) + 55 + RISE)
for n_ in ("standing-kneels", "standing-tends"):
    for q in POSES[n_].values(): q["upper"], q["fore"] = leaned(q["upper"]), leaned(q["fore"])
LEGS = POSES[pose].pop("legs", None) if pose in POSES else None
TILT = math.radians(POSES[pose].pop("tilt", 0)) if pose in POSES else 0      # he is to be bent so far forward (`bend` in ../../shots.json), and that turns all of him about his hips: his legs are cut that much the other way, so that his feet come down on the deck
KNEELS = pose in ("standing-kneels", "standing-tends")
if CLOAK: POSES["standing"] = {k: dict(upper=(0.20, 0.10, -0.97), fore=(0.04, 0.22, -0.97), lie=80, curl=(20, 24, 14), first=(14, 20, 10), thumb=(4, 10), on=80.0) for k in "rl"}      # under it his arms hang
from mathutils import Quaternion


def part_turn(q, w): return Quaternion().slerp(q, w)


class Arm:
    """One arm: bends any point of it, from the finger ends up to the shoulder, each joint's turn eased in over the flesh about it."""
    def __init__(self, k, how):
        self.s = 1 if k == "l" else -1
        g = lambda n: J[f"{n}_{k}"]
        self.a, self.b, self.c = g("upperarm"), g("lowerarm"), g("hand")
        way = lambda v: Vector((self.s * v[0], -v[1], v[2])).normalized()
        U, F = way(how["upper"]), way(how["fore"])
        u, f = (self.b - self.a).normalized(), (self.c - self.b).normalized()
        self.up = u.rotation_difference(U)
        self.bend = f.rotation_difference(self.up.inverted() @ F)
        whole = self.up @ self.bend
        # The hand's back: across the knuckles and along the hand.
        knuckles = g("middle_01") - self.c
        back = (g("index_01") - g("pinky_01")).cross(knuckles) * self.s
        back = (whole @ back); back = (back - F * back.dot(F)).normalized()
        want = way(how["up"]) if "up" in how else Vector((0, 0, 1)); want = (want - F * want.dot(F)).normalized()
        want = Quaternion(F, self.s * -math.radians(how["lie"])) @ want
        t = math.atan2(back.cross(want).dot(F), back.dot(want))
        self.twist = Quaternion(f, t)
        self.flex = (knuckles.normalized()).rotation_difference(f)      # the hand laid out in the line of the arm
        if how.get("wrist"): b_ = back_rest(g) * self.s; self.flex = Quaternion(f.cross(self.flex @ b_).normalized(), math.radians(how["wrist"])) @ self.flex      # and bent back from it
        self.fingers = []
        across = (g("index_01") - g("pinky_01")).normalized()
        for finger in ("index", "middle", "ring", "pinky", "thumb"):
            js = [g(f"{finger}_0{i}") for i in (1, 2, 3)]
            js.append(js[2] + (js[2] - js[1]) * 0.9)
            curl = how["thumb"] if finger == "thumb" else how["first"] if finger == "index" else how["curl"]
            axis = across if finger != "thumb" else (js[3] - js[0]).cross(back_rest(g)).normalized()
            shut = lambda x: ((js[1] + Quaternion(x, 0.8) @ (js[3] - js[1])) - (g("middle_01") + (self.c - g("middle_01")) * 0.3 if finger == "thumb" else self.c)).length
            self.fingers.append((js, curl, axis if shut(axis) < shut(-axis) else -axis))      # bent the way that shuts the hand
        self.la, self.lb = (self.b - self.a).length, (self.c - self.b).length
        self.B = self.a + self.up @ (self.b - self.a)
        self.C = self.at(self.c)

    def near(self, v):
        """How much of a point is arm: all of it near the arm's bones and below the shoulder, none of it in the breast."""
        along = (v - self.a).dot((self.b - self.a).normalized())
        if v.x * self.s < 11: return 0
        return ease(-5.5, 6.5, along)

    def at(self, v, w=1.0):
        p = Vector(v)
        d = min(self.fingers, key=lambda q: min((p - x).length for x in q[0][1:]))
        if min((p - x).length for x in d[0]) < 4.5 and (p - self.c).length > 6.0:
            js, curl, axis = d
            for i in range(len(curl) - 1, -1, -1):
                k = i + (3 - len(curl))
                ahead = (p - js[k]).dot((js[k + 1] - js[k]).normalized())
                p = js[k] + part_turn(Quaternion(axis, math.radians(curl[i])), ease(-0.7, 0.7, ahead)) @ (p - js[k])
        f = (self.c - self.b).normalized()
        out = (p - self.b).dot(f)
        p = self.c + part_turn(self.flex, ease(self.lb - 1.5, self.lb + 2.5, out)) @ (p - self.c)
        core = self.b + f * out
        if out > 0: p = core + part_turn(self.twist, ease(1, self.lb, out)) @ (p - core)
        u = (self.b - self.a).normalized()
        turn = ease(-4.5, 4.5, (p - self.b).dot((u + f).normalized()))
        p = self.b + part_turn(self.bend, turn) @ (p - self.b)
        return self.a + part_turn(self.up, w) @ (p - self.a)

    def is_(self, p, far=7.5):
        """Whether a point of a garment, as he sits, belongs to this sleeve, and how far down it: from the shoulder in centimetres."""
        def on(a, b):
            t = max(0, min(1, (p - a).dot(b - a) / (b - a).length_squared)); return (p - a.lerp(b, t)).length, t
        d2, t2 = on(self.B, self.C + (self.C - self.B).normalized() * 18)
        if d2 < far: return self.la + (p - self.B).dot((self.C - self.B).normalized())
        d1, t1 = on(self.a, self.B)
        if d1 < far + 1 and p.x * self.s > 17: return self.la * t1
        return None


def back_rest(g):
    return (g("index_01") - g("pinky_01")).cross(g("middle_01") - g("hand"))


BOARD = 75.6 - SEAT + RISE                                         # the table's top, as high as it comes on him
arms = {}
for s, k in ((1, "l"), (-1, "r")) if pose else ():
    how = dict(POSES[pose][k])
    c, f = J["hand_" + k], (J["hand_" + k] - J["lowerarm_" + k]).normalized()
    palm = [Vector(v) for v in vs if (Vector(v) - c).length < 24 and (Vector(v) - c).dot(f) > 0][::3]
    for _ in range(6):                                              # the forearm raised or lowered until his hand lies on the table and not in it
        arms[s] = Arm(k, how)
        if how.get("free"): break
        low_ = min(arms[s].at(v).z for v in palm) - BOARD + (75.6 - how.get("on", 75.6))
        x, y, z = how["fore"]; how["fore"] = (x, y, z - low_ / (arms[s].lb + 9))
low, hands, hangs = [], [], []
for v in vs:
    v = Vector(v)
    s = 1 if v.x > 0 else -1
    a, b = J["upperarm_" + ("l" if s > 0 else "r")], J["lowerarm_" + ("l" if s > 0 else "r")]
    along = (v - a).dot((b - a).normalized())
    w = ease(-5.5, 6.5, along) if abs(v.x) > 11 else 0
    if arms and (v.z < 92 and (v - arms[s].c).length > 26): w = 0       # his hips are no part of his arms
    if arms and w and v.z < 112 and min((v - p_.lerp(q_, max(0, min(1, (v - p_).dot(q_ - p_) / (q_ - p_).length_squared)))).length for p_, q_ in ((arms[s].a, arms[s].b), (arms[s].b, arms[s].c + (arms[s].c - arms[s].b).normalized() * 20))) > 11: w = 0      # nor is a small woman's waist, which is as high
    is_hand = False
    if w:
        c = J["hand_" + ("l" if s > 0 else "r")]
        is_hand = bool(arms) and ((v - b).dot((c - b).normalized()) > (c - b).length - 3 if not CUT.get("shirt") else along > (b - a).length - 7)      # in a shirt with its sleeves turned up, his forearms too
        core = a + (b - a).normalized() * along                     # the coats of the time sat close on the arm: his is drawn in towards its bone
        if BEFORE:                                                  # where this would be if his arm hung
            q = core + (v - core) * (1 - 0.20 * w); hangs.append(a + Matrix.Rotation(s * DOWN * w, 3, "Y") @ (q - a))
        hung = not arms or (STANDS and not is_hand)                 # with his arms behind him his trunk is made as if they hung, and his sleeves apart
        if hung: v = core + (v - core) * (1 - 0.20 * w)
        v = arms[s].at(v, w) if not hung else a + Matrix.Rotation(s * DOWN * w, 3, "Y") @ (v - a)
    v.z -= 1.5 * ease(9, 19, abs(v.x)) * ease(138, 150, v.z)          # and sloped from the neck
    low.append(v); hands.append(is_hand)
    if BEFORE: hangs = hangs[:len(low) - 1] + [hangs[-1] - Vector((0, 0, 1.5 * ease(9, 19, abs(hangs[-1].x)) * ease(138, 150, hangs[-1].z))) if w else v.copy()]
fv, ff = read("Face")
# The body ends in a ragged edge on the breast, where the head's own model takes over: the two are sewn, cut off under the jaw, and stopped.
# An arm lifted far forward draws the body's side of the seam away from the head's, and a body left open makes a shrivelled coat: the head's side goes with the point it is sewn to.
sewn = KDTree(len(vs)); [sewn.insert(v, i) for i, v in enumerate(vs)]; sewn.balance(); moved_ = hangs if BEFORE else low
on_it = [moved_[i].copy() if d < 0.12 else Vector(v) for v, (_, i, d) in ((v, sewn.find(v)) for v in fv)]
body = mesh("body", moved_ + on_it, fs + [[i + len(low) for i in f] for f in ff])
for cut_ in (163, 162, 161, 160, 159, 158):                         # a long jaw may come under the cut, and then the neck is no one ring and is not stopped: cut lower, till it is
    b = bmesh.new(); b.from_mesh(body.data)
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > cut_], context="VERTS")
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.12)
    bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=0)
    if sum(e.is_boundary for e in b.edges) < 20: break
b.to_mesh(body.data); print("AYP dummy", len(b.verts), "points,", sum(e.is_boundary for e in b.edges), "open edges"); b.free()
face = mesh("face", fv, ff, cloth("skin", (0.5, 0.3, 0.22), 0.5))
skin = BVHTree.FromPolygons([Vector(v) for v in fv] + low, ff + [[i + len(fv) for i in f] for f in fs])


def sleeve(p):
    """How far down a sleeve this is, or None if it is not one (he sits), and how long that arm is to the wrist."""
    for A in () if BEFORE else arms.values():
        d = A.is_(p)
        if d is not None: return d, A.la + A.lb
    return None



def shell(n, out, mat, keep, voxel=0.9, rounds=14, loose=1.0):
    """The dummy's skin smoothed into a garment's, standing `out` off it; keep(v) says which of it is cloth."""
    o = mesh(n, [v.co for v in body.data.vertices], [list(p.vertices) for p in body.data.polygons], mat)
    apply(o, "REMESH", mode="VOXEL", voxel_size=voxel, use_smooth_shade=True)
    apply(o, "SMOOTH", factor=0.5, iterations=rounds)
    for v in o.data.vertices if CUT.get("fallen") else (): v.co.z -= CUT["fallen"] * ease(8, 18, abs(v.co.x)) * ease(134, 150, v.co.z)      # here, and not in the dummy, which comes open at the seams for it
    o.data.update()
    off = [v.co + v.normal * (out(v.co) if callable(out) else out) for v in o.data.vertices]
    for v, p in zip(o.data.vertices, off): v.co = p
    apply(o, "SMOOTH", factor=0.5, iterations=6)
    folds = []
    for v in o.data.vertices:                                       # slow folds where cloth is dragged: the arm's hollow, the elbow, a little across the breast
        p = v.co
        arm = ease(15.5, 20, abs(p.x))
        near = (Vector((abs(p.x), p.y, p.z)) - (J["upperarm_l"] + Vector((-2.5, -3, -10)))).length
        drag = ease(15, 3, near)
        q = Vector((abs(p.x) * 0.16 + p.z * 0.10, p.y * 0.12, p.z * 0.16 - abs(p.x) * 0.14 + (3 if p.x > 0 else 0)))
        folds.append(p + v.normal * loose * ((0.16 + 0.34 * arm + 0.9 * drag) * noise.noise(q * 1.9) + 0.30 * arm * noise.noise(Vector((p.x * 0.12, p.y * 0.12, p.z * 0.42)))))
    for v, p in zip(o.data.vertices, folds): v.co = p
    o.data.update()
    if arms:                                                        # what the fronts are laid on is his trunk without his arms, which are before it
        fs_ = [list(p.vertices) for p in o.data.polygons if not (sleeve(p.center) and (sleeve(p.center)[0] > 12 or p.center.y < J["spine_05"].y - 17))]
        whole = BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], fs_)
    else: whole = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    b = bmesh.new(); b.from_mesh(o.data)
    bmesh.ops.delete(b, geom=[f for f in b.faces if not keep(f.calc_center_median())], context="FACES")
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context="VERTS")
    rim = [v for v in b.verts if v.is_boundary]
    for _ in range(25):                                             # the cut edge drawn fair, as shears would leave it
        to = {v: sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary), Vector()) / max(1, sum(e.is_boundary for e in v.link_edges)) for v in rim}
        for v in rim: v.co = v.co.lerp(to[v], 0.5)
    b.to_mesh(o.data); b.free()
    return o, whole


NECK = J["neck_01"].copy()
MID = 158.0                                                        # the pit of the neck, near enough


def opening(z):                                                    # half the width of the coat's opening at each height
    if CUT.get("shut"): return 0.25 + 3.0 * ease(153.5, 158, z)
    return 3.4 + 2.2 * ease(142, 156, z) + 5.5 * ease(122, 96, z)


def ring(p):                                                       # how far from the neck's own line
    return math.hypot(p.x, (p.y - (NECK.y + 0.6)) * 0.92)


MADE_FOOT = STANDS and not CUT.get("gown")                         # on his feet, waistcoat and coat are made pieces below the waist (`round_him`): they followed the figure's own belly and thighs, and swelled
HIGHER = 0.6 * RISE if MADE_FOOT else 0                            # a shorter man's hips are higher in the pattern, and his fronts stop higher, or there is no room for the curve of them


def coat_is(p):
    if MADE_FOOT and p.z < 111.5 + HIGHER and p.y < 1.5: return False
    if not BEFORE and p.y < J["spine_05"].y - 17 and any((p - A.C).dot((A.C - A.B).normalized()) > -2.5 and (p - A.C).length < 26 for A in arms.values()): return False
    if STANDS and not BEFORE and p.y > 13.5 and any((p - A.C).length < 24 and (p - A.C).dot((A.C - A.B).normalized()) > -2.5 for A in arms.values()): return False
    if STANDS and p.z < 145 and abs(p.x) > 17.5 - 3.4 * ease(145, 141, p.z): return False      # his sleeves are made apart: so near his back they would be torn off it; and his sides (`side`, below)
    if CUT.get("shirt") and any(-1 < (p - A.B).dot((A.C - A.B).normalized()) < A.lb + 20 and (p - A.B).cross((A.C - A.B).normalized()).length < 9.5 for A in (arms.values() if not BEFORE else ())): return False      # and no rag of it below the roll
    arm = sleeve(p)
    if arm and (arm[0] > 12 or abs(p.x) > 19): return arm[0] < (arm[1] - 2.5 if not CUT.get("shirt") else (J["lowerarm_l"] - J["upperarm_l"]).length - 5)
    if p.z < 90 or (p.y < J["spine_05"].y and abs(p.x) < opening(p.z)): return False
    return not (ring(p) < (8.6 if CUT.get("shut") else 9.4) and p.z > (152.5 if CUT.get("shut") else 148)) and p.z < 168


def vest_is(p):
    if STANDS and abs(p.x) > 11.5: return False                     # what is under his arms is all coat
    if (sleeve(p) or (0,))[0] > 12: return False
    return (113 + HIGHER if MADE_FOOT else 92) < p.z < 156 and abs(p.x) < 15 and p.y < J["spine_05"].y + 2 and not (abs(p.x) < 5.2 * ease(143, 153, p.z) + 0.1 and p.z > 143)


def out(p):                                                        # a coat stands off more at the breast and the arm's hollow than on the shoulder
    return CUT.get("ease", 0) + 1.7 + 0.9 * ease(142, 128, p.z) * ease(19, 15, abs(p.x)) - 0.5 * ease(16, 21, abs(p.x))


coat, coat_all = shell("coat", out, BLUE, coat_is)
vest, vest_all = shell("vest", 0.95, WHITE, vest_is, rounds=20, loose=0.25)
shirt, shirt_all = shell("shirt", 0.45, LINEN, lambda p: 138 < p.z < 161 and abs(p.x) < 12 and p.y < NECK.y + 3 and not sleeve(p) and p.y > NECK.y - 22, loose=0.6)


def front(tree, x, z, off, start=-60):
    """The point of a garment met from before him, and `off` out from it."""
    p, n, _, _ = tree.ray_cast(Vector((x, start, z)), Vector((0, 1, 0)))
    if p is None: return None
    if n.y > 0: n = -n
    return p + n * off


def strip(n, rows, mat, thick=0.32, closed=False, level=1):
    """A piece of cloth from a grid of points (rows of equal length), with a thickness and a rounded edge."""
    w = len(rows[0])
    vs = [p for r in rows for p in r]
    fs = [[i * w + j, i * w + (j + 1) % w, (i + 1) * w + (j + 1) % w, (i + 1) * w + j] for i in range(len(rows) - 1) for j in range(w if closed else w - 1)]
    o = mesh(n, vs, fs, mat)
    apply(o, "SOLIDIFY", thickness=thick, offset=0)
    apply(o, "SUBSURF", levels=level, render_levels=level)
    return o


def soft(rows, times=2):
    """The rows evened, so that a strip laid on a rough shell lies like cloth."""
    for _ in range(times):
        rows = [[(rows[i][j] * 2 + rows[max(0, i - 1)][j] + rows[min(len(rows) - 1, i + 1)][j]) / 4 for j in range(len(rows[0]))] for i in range(len(rows))]
        rows = [[(r[j] * 2 + r[max(0, j - 1)] + r[min(len(r) - 1, j + 1)]) / 4 for j in range(len(r))] for r in rows]
    return rows


def button(n, at, way, r=1.05):
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=20, v_segments=10, radius=1)
    for v in b.verts:
        v.co.z = max(-0.1, v.co.z) * 0.34
        d = math.hypot(v.co.x, v.co.y)
        if 0.78 < d < 0.93: v.co.z += 0.05                          # the raised rim
    m = bpy.data.meshes.new(n); b.to_mesh(m); b.free()
    o = bpy.data.objects.new(n, m); bpy.context.scene.collection.objects.link(o)
    o.matrix_world = Matrix.Translation(at) @ way.to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Scale(r, 4)
    m.materials.append(NAMED[CUT.get("button", "gilt")]); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    return o


def round_him(n, tree, mat, a, b, top, foot, way, off, thick, over=None):
    """A piece that leaves a garment at the height `top` and hangs from there to `foot`, drawn in to a round of a by b; way(h) says from what angle to what, from his front, it goes."""
    rows, c = [], Vector((0, 0.8, 0))
    for i in range(26):
        h = i / 25; q0, q1 = way(h); row = []
        for j in range(44):
            q = q0 + (q1 - q0) * j / 43; d = Vector((math.sin(q), -math.cos(q), 0)); z = top + (foot(q) - top) * h
            hit = tree.ray_cast(c + Vector((0, 0, max(z, top - 5))), d)[0]; even = 1 / math.hypot(d.x / a, d.y / b); r_ = Vector((hit.x, hit.y - c.y)).length + off if hit is not None else even
            under = over.ray_cast(c + Vector((0, 0, max(z, top - 5))), d)[0] if over else None
            if under is not None: r_ = max(r_, Vector((under.x, under.y - c.y)).length + 1.3)      # and never within what it lies on
            row.append(c + d * (r_ + (even - r_) * (ease(0.05, 0.75, h) if not over else ease(0.15, 1.0, h))) + Vector((0, 0, z)))
        rows.append(row)
    return strip(n, soft(rows, 5), mat, thick)


if MADE_FOOT:
    round_him("vest-foot", vest_all, WHITE, 15.3, 10.9 + 0.2 * RISE, 117 + HIGHER, lambda q: 97.0 + RISE + 1.6 * math.exp(-(q / 0.07) ** 2), lambda h: (-1.25, 1.25), 0.25, 0.3)
    for s in (1, -1):
        edge_ = 0.02 if CUT.get("shut") else 0.42                   # the fronts are cut away in a curve from the lapel's foot to the skirts at his side
        round_him(f"front-foot{s}", coat_all, BLUE, 16.9, 12.4 + 0.2 * RISE, 114.5 + HIGHER, lambda q: 97.0 + RISE, lambda h: (s * (edge_ + (1.42 - edge_) * h ** 1.15), s * 1.75), -0.1, 0.4, vest_all)
coat_whole = BVHTree.FromPolygons([v.co.copy() for v in coat.data.vertices], [list(p.vertices) for p in coat.data.polygons])
FACING = NAMED[CUT.get("facing", "blue")]
TOP, FOOT = 155.6, 112.0 + HIGHER
if CUT.get("shut") and not CUT.get("gown") and not CUT.get("shirt"):                          # one row of buttons down the middle, the left front lapped over the right
    rows = soft([[front(coat_all, -1.6 + 3.4 * j / 9, 153.5 - (41 - HIGHER) * i / 40, 0.5 + 0.12 * math.sin(i * 0.9)) or Vector((0, -12, 150)) for j in range(10)] for i in range(41)])
    strip("lap", rows, BLUE, 0.4)
    for k in range(8): button(f"front{k}", rows[1 + 5 * k][5] + Vector((0, -0.35, 0)), Vector((0, -1, 0.08)), 0.95)
if CUT.get("shirt"):                                                # a surgeon's apron over it, hung from the neck, for the shirt's own breast is the dummy's too closely
    xs, zs = [[(j / 30 - 1) * (9.5 + 3.0 * ease(155, 141, 156 - 55 * i / 45)) for j in range(61)] for i in range(46)], [156 - (55 - HIGHER) * i / 45 for i in range(46)]
    ys = np.array([[(front(coat_all, xs[i][j], zs[i], 0.8) or Vector((0, 99, 0))).y for j in range(61)] for i in range(46)]); ys[ys > 50] = np.nan; ys = np.where(np.isnan(ys), np.nanmedian(ys, 1)[:, None], ys)
    for times, how in ((3, "over"), (30, "soft")):                  # over the highest of what is under it, and then drawn smooth
        for _ in range(times): e = np.pad(ys, 1, "edge"); n4 = (e[:-2, 1:-1], e[2:, 1:-1], e[1:-1, :-2], e[1:-1, 2:]); ys = np.minimum.reduce([ys, *n4]) if how == "over" else (4 * ys + sum(n4)) / 8
    rows = []
    for i in range(46):
        h = i / 45; row = []
        for j in range(61): u = j / 30 - 1; row.append(Vector((xs[i][j], ys[i][j] - 0.3 - 0.8 * h - (0.5 + 0.8 * h) * (0.5 + noise.noise(Vector((u * 5.5, h * 1.5, 4)))) + 2.4 * ease(0.78, 1.0, abs(u)) + 1.3 * math.exp(-(u * 14) ** 2) * ease(0.40, 0.05, h), zs[i])))
        rows.append(row)
    strip("breast", rows, LINEN, 0.3)
for s in () if CUT.get("shut") else (1, -1):
    rows, ups = [], 34
    for i in range(ups):
        z = TOP + (FOOT - TOP) * i / (ups - 1)
        wide = 9.4 - 3.0 * ease(150, 118, z) - 4.4 * ease(150.5, 157, z)
        row = []
        for j in range(12):
            u = j / 11
            x = opening(z) - 0.5 + wide * u
            lift = 0.66 + 0.55 * math.sin(math.pi * u) * (0.6 + 0.4 * math.sin(z * 0.33 + s)) + 0.9 * (1 - u) ** 6      # rolled where it is turned back
            p = front(coat_all, s * x, z + 1.6 * u * ease(146, 154, z), lift)
            if p is None and not row: p = rows[-1][0] if rows else next((q_ for d_ in range(1, 24) for q_ in [front(coat_all, s * x, z - 0.5 * d_, lift)] if q_), None); print("AYP no cloth under the lapel at", round(s * x, 1), round(z, 1), p and [round(c_, 1) for c_ in p])      # an arm is held right before it
            row.append((p if p is not None else row[-1]).copy())
        rows.append(row)
    rows = soft(rows)
    for r in rows:                                                  # evened, it may have sunk into a fold of the coat that it lies on; but a sleeve before him is no fold
        for q in r:
            on = front(coat_whole, q.x, q.z, 0.62, q.y - 2.2)
            if on is not None and on.y < q.y: q.y = on.y
    strip(f"lapel{s}", rows, FACING, 0.34)
    # Where he leans on a table the coat puckers under his arm, and a fold of it may come out before the lapel: that much of it is cut away.
    laid = BVHTree.FromPolygons([q for r in rows for q in r], [[i * 12 + j, i * 12 + j + 1, i * 12 + j + 13, i * 12 + j + 12] for i in range(ups - 1) for j in range(11)])
    b = bmesh.new(); b.from_mesh(coat.data); gone = []
    for f in b.faces:
        c = f.calc_center_median(); hit = laid.ray_cast(c - Vector((0, 0.7, 0)), Vector((0, 1, 0)), 9)[0]
        if hit is not None and (sleeve(c) or (0,))[0] < 26: gone.append(f)
    print("AYP cut away before the lapel:", len(gone)); bmesh.ops.delete(b, geom=gone, context="FACES"); b.to_mesh(coat.data); b.free()
    many = 9 if CUT.get("button", "gilt") == "gilt" else 6           # nine a side, on the lapel's outer edge; fewer on a plain coat
    for k in range(many):
        i = 1 + (ups - 4) * k / (many - 1)
        r = rows[int(i)]
        n = (r[9] - r[11]).cross(rows[int(i) + 1][10] - r[10]).normalized()
        if n.y > 0: n = -n
        button(f"button{s}{k}", r[10] + n * 0.24, n, 1.0)

# --- the standing collar, open in front, a little away from the neck, its top edge rolling out
rows = []
for i in range(9):
    h = i / 8
    row = []
    for j in range(49):
        t = math.radians(-146 + 292 * j / 48)                      # from his right front round the back to his left
        d = Vector((math.sin(t), math.cos(t) * 1.05, 0))
        r = 9.7 - 1.0 * math.sin(math.pi * h * 0.55) + 0.9 * h ** 3
        fore = ease(0.2, 1.0, -math.cos(t))
        hit = coat_all.ray_cast(Vector((NECK.x, NECK.y + 0.6, 190)) + d * 10.2, Vector((0, 0, -1)))[0]
        base = (min(hit.z, 159.5) if hit is not None else 154) - 0.5
        row.append(Vector((NECK.x, NECK.y + 0.6, 0)) + d * r + Vector((0, -0.6 * h * (1 - fore), base + (9.4 - 1.2 * fore) * h)))
    rows.append(row)
rows = [r for r in rows]
for _ in range(8): rows = [[(r[j] * 2 + r[max(0, j - 1)] + r[min(48, j + 1)]) / 4 for j in range(49)] for r in rows]
if CUT.get("fall"):                                                  # turned down: up to the neckcloth's edge, over, and down outside itself upon his shoulders
    about = Vector((NECK.x, NECK.y + 0.6, 0)); up, down = [], []
    way = [(Vector((p.x, p.y, 0)) - about).normalized() for p in rows[0]]
    for i in range(7): up.append([rows[0][j].lerp(rows[-1][j], 0.76 * i / 6) for j in range(49)])
    for i in range(1, 10):
        h = i / 9; fore = [ease(0.2, 1.0, -w.y) for w in way]
        down.append([up[-1][j] + way[j] * (1.15 * math.sin(math.pi * min(1, h * 1.6) / 2) + 1.7 * h ** 1.6 + 0.12 * math.sin(j * 0.7)) + Vector((0, 0, 0.5 * math.sin(math.pi * min(1, h * 3)) - (6.2 + 0.7 * fore[j]) * h ** 1.25)) for j in range(49)])
    strip("collar", up + down, NAMED[CUT["fall"]], 0.45)
elif not CUT.get("gown"): strip("collar", rows, BLUE, 0.55)
edge = NAMED[CUT.get("edge", "blue")]                      # an admiral's undress coat of 1795 has no lace but on the cuffs
rows = [[p + (p - Vector((NECK.x, NECK.y + 0.6, p.z))).normalized() * 0.12 for p in r] for r in rows]
if not CUT.get("fall") and not CUT.get("gown"): strip("collar-edge", [[p + Vector((0, 0, 0.16)) for p in rows[-1]], [p.lerp(q, 0.35) + (p - Vector((NECK.x, NECK.y, p.z))).normalized() * 0.32 for p, q in zip(rows[-1], rows[-2])]], edge, 0.22)

# --- the neckcloth: wound twice, its folds running round and sinking to the front; then the knot, and its ends over the shirt's frill
rows, only_face = [], BVHTree.FromPolygons([Vector(v) for v in fv], ff)


def throat(j, z):
    """How far out his throat is, that way and at that height."""
    t = 2 * math.pi * j / 96
    d = Vector((math.sin(t), math.cos(t), 0)); hit = only_face.ray_cast(Vector((0, NECK.y + 0.4 + (z - 160) * -0.13, z)) + d * 22, -d, 22)      # from without: the body's own neck is within the head's
    return 22 - hit[3] if hit[0] is not None else 6.0


# It goes up to the jaw, and under the chin to where the chin begins, or his skin would come through it.
tops = [next((z / 10 for z in range(1718, 1600, -2) if all(throat(j, z / 10 - k) < 8.3 for k in (0, 0.4, 0.8))), 160.0) for j in range(96)]
for _ in range(3): tops = [min(tops[j], (tops[j - 1] + tops[j] + tops[(j + 1) % 96]) / 3) for j in range(96)]
if CUT.get("gown"): tops = [154.2 + 1.0 * math.cos(2 * math.pi * j / 96) + 0.40 * (tops[j] - 154.2) for j in range(96)]      # a kerchief low about her neck, and no man's neckcloth
print("AYP the neckcloth's top, back, side, front, side:", [round(tops[j], 1) for j in (0, 24, 48, 72)])
for i in range(40):
    h = i / 39
    row = []
    for j in range(96):
        t = 2 * math.pi * j / 96
        d = Vector((math.sin(t), math.cos(t), 0))
        fore = ease(0.0, 1.0, -math.cos(t))
        z = (156.2 - 2.0 * fore) * (1 - h) + tops[j] * h      # to the jaw, as it was worn
        c = Vector((0, NECK.y + 0.4 + (z - 160) * -0.13, z)); r = throat(j, z)
        row.append(c + d * (min(r, 7.3 + 1.0 * ease(0.70, 0.95, -math.cos(t))) + 0.55 + 0.5 * math.sin(math.pi * min(1, h * 1.12))))
    rows.append(row)
for _ in range(4): rows = [[(r[j] * 2 + r[j - 1] + r[(j + 1) % 96]) / 4 for j in range(96)] for r in rows]      # the throat's own shape gone
for i in range(40):
    h = i / 39
    for j in range(96):
        t = 2 * math.pi * j / 96
        d = Vector((math.sin(t), math.cos(t), 0))
        slant = (2.2 if CUT.get("stock") else 2.8 if CUT.get("gown") else 6.6) * h + 0.42 * math.sin(t + 0.7) + 0.20 * math.sin(2 * t) + 0.55 * noise.noise(Vector((d.x * 1.6, d.y * 1.6, h * 2.2)))
        f = slant % 1.0                                             # each turn of it laps over the one below: a slow swell and a quick fall
        fold = 0.55 * (f ** 0.8 if f < 0.86 else (1 - f) / 0.14 * 0.886) - 0.12
        fold += 0.20 * noise.noise(Vector((d.x * 4 + 9, d.y * 4, h * 11)))
        rows[i][j] += d * fold * (0.35 + 0.65 * math.sin(math.pi * min(1, 0.08 + h)))
strip("neckcloth", rows, AT_NECK, 0.3, closed=True)


def tail(n, a, b, wide, seed, lift, mat=LINEN, pleats=3.0, cup=0.5):
    """A hanging end of linen from a to b, gathered at the top."""
    rows = []
    for i in range(22):
        h = i / 21
        w = wide * (0.34 + 0.66 * ease(0, 0.55, h))
        row = []
        for j in range(25):
            u = j / 24 * 2 - 1
            p = a.lerp(b, h) + Vector((u * w, 0, -0.5 * abs(u) * h))
            y = front(vest_all, p.x, min(p.z, 153), 0)
            deep = (y.y if y is not None else p.y) - lift
            depth = 0.42 * math.sin(u * math.pi * pleats + seed + 1.4 * h) * (1.15 - 0.45 * h) + 0.5 * noise.noise(Vector((u * 2 + seed, h * 3, seed)))
            row.append(Vector((p.x, min(p.y, deep) + depth - cup * (1 - u * u), p.z)))
        rows.append(row)
    return strip(n, soft(rows, 1), mat, 0.16)


low_front = rows[8][48] + Vector((0, -0.9, 0))
breast = min(p.y for p in rows[2]) - 0.8
if not CUT.get("shut") and not CUT.get("kerchief"):
  tail("frill-l", Vector((1.0, breast + 0.6, 153.5)), Vector((2.0, low_front.y, 137.5)), 3.4, 0.3, 0.7, pleats=4.5)
  tail("frill-r", Vector((-1.0, breast + 0.6, 153.5)), Vector((-1.7, low_front.y, 137.5)), 3.4, 2.1, 0.7, pleats=4.5)
TIED = not CUT.get("stock") and not CUT.get("shut")
if TIED:
    tail("end-l", low_front + Vector((0.5, -0.4, 0.2)), Vector((2.7, breast - 1.0, 146.5)), 2.5, 1.1, 2.0, AT_NECK, pleats=1.6)
    tail("end-r", low_front + Vector((-0.5, -0.5, 0.2)), Vector((-1.8, breast - 1.0, 145.0)), 2.6, 4.0, 2.3, AT_NECK, pleats=1.6)
rows = []
for i in range(14):                                                 # the knot
    a = math.pi * i / 13
    row = []
    for j in range(24):
        t = 2 * math.pi * j / 24
        r = max(0.02, math.sin(a)) ** 0.7 * (1 + 0.13 * math.sin(4.5 * a * 2 + 0.9 * math.sin(t)) + 0.16 * noise.noise(Vector((math.cos(t) * 2, math.sin(t) * 2, a * 2))))
        row.append(low_front + Vector((1.55 * math.cos(a), -0.5 + 1.0 * r * math.cos(t), 0.2 + (1.35 + 0.35 * abs(math.cos(a))) * r * math.sin(t))))
    rows.append(row)
if TIED: strip("knot", rows, AT_NECK, 0.1, closed=True)


def cuff(A, k):
    """The turned-back cuff, its three rows of lace if he is an admiral, its buttons, and the shirt's frill below it."""
    F = (A.C - A.B).normalized()
    side = F.cross(Vector((0, 0, 1))).normalized(); top = side.cross(F)
    tree = BVHTree.FromPolygons([v.co.copy() for v in coat.data.vertices], [list(p.vertices) for p in coat.data.polygons])
    def tube(d0, d1, off, n=14, flare=0.0, frill=0.0, over=None):
        rows = []
        for i in range(n):
            h = i / (n - 1); c = A.C + F * (d0 + (d1 - d0) * h); row = []
            for j in range(64):
                t = 2 * math.pi * j / 64; d = side * math.cos(t) + top * math.sin(t)
                hit = tree.ray_cast(A.C + F * min(d0 + (d1 - d0) * h, -3.6) + d * 14, -d, 14)[0]
                r = (hit - (A.C + F * min(d0 + (d1 - d0) * h, -3.6))).length if hit is not None else 4.6
                r = min(r, 6.2) if not BEFORE else 4.7
                if over:                                            # the hand may rise out of the arm's line: the frill goes over it, and not in at the back of it
                    on = over.ray_cast(c + d * 8, -d, 8)[0]
                    if on is not None: r = max(r, (on - c).length - off + 0.25)
                row.append((c, d, r))
            rows.append(row)
        for _ in range(3): rows = [[(r[j][0], r[j][1], (2 * r[j][2] + r[j - 1][2] + r[(j + 1) % 64][2]) / 4) for j in range(64)] for r in rows]
        return [[c + d * (r + off + flare * i / (n - 1) + frill * (i / (n - 1)) * math.sin(j * 64 / 64 * 2 * math.pi / 64 * 11 + 0.6 * math.sin(j * 0.3))) for j, (c, d, r) in enumerate(row)] for i, row in enumerate(rows)]
    strip(f"cuff{k}", tube(-13.0, -2.2, 0.55, flare=0.10), BLUE, 0.45, closed=True)
    if CUT.get("lace"):
        for q in range(3): strip(f"lace{k}{q}", tube(-10.6 + 2.7 * q, -9.2 + 2.7 * q, 0.90, 4), GILT, 0.10, closed=True)
    strip(f"wrist{k}", [[p + (A.C - p).normalized() * (1.0 - i / 15) for p in r] for i, r in enumerate(tube(-4.0, 1.4, -0.45, 16, 0.25, 0.28, skin))], LINEN, 0.12, closed=True)


def turned_up(A, k):
    """The shirt's sleeve turned up on itself above the elbow: a thick soft roll."""
    d = (A.B - A.a).normalized(); c = A.a + d * (A.la - 6); e1 = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))).normalized(); e2 = d.cross(e1)
    strip(f"roll{k}", [[c + d * (2.6 * math.sin(q) + 0.35 * noise.noise(Vector((math.cos(t) * 2, math.sin(t) * 2, k)))) + (e1 * math.cos(t) + e2 * math.sin(t)) * (6.0 + 0.95 * math.cos(q) + 0.35 * noise.noise(Vector((math.cos(t) * 3 + q, math.sin(t) * 3, 5 + k)))) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)] for q in np.linspace(-math.pi, math.pi, 14)], LINEN, 0.12, closed=True)


for s, A in arms.items(): turned_up(A, s) if CUT.get("shirt") else cuff(A, s)
for k in range(0 if CUT.get("shirt") else 6):                       # the waistcoat's own buttons
    z = 140 - 5.6 * k
    p = front(vest_all, 0.5, z, 0.1)
    if p is not None: button(f"vest{k}", p, Vector((0, -1, 0.05)), 0.72)

# --- the garments given a thickness
for o, thick in ((coat, 0.4), (vest, 0.3), (shirt, 0.15)):
    apply(o, "SOLIDIFY", thickness=thick, offset=0)
    apply(o, "SUBSURF", levels=1, render_levels=1)

# --- one object for each cloth, with its pattern laid in centimetres from the side it faces
bpy.data.objects.remove(body)
SKIN = cloth("hand", (0.5, 0.3, 0.22), 0.5)
if arms and not (pose == "standing" and os.environ.get("HANDS") != "1"):         # his hands, for his own body is put out of sight; behind his back they are left out, for no picture is to show one
    keep = [f for f in fs if all(hands[i] for i in f)]
    used = sorted({i for f in keep for i in f}); at = {i: k for k, i in enumerate(used)}
    h = mesh("hands", [low[i] for i in used], [[at[i] for i in f] for f in keep], SKIN)
    b = bmesh.new(); b.from_mesh(h.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=0.004); b.to_mesh(h.data); b.free()
if pose == "writing":                                               # the pen: its point on the paper, its feather over the back of his hand
    A = arms[-1]
    grip = (A.at(J["thumb_03_r"]) + A.at(J["index_03_r"])) / 2 + Vector((0, -0.6, -0.4))
    lie = Vector((-0.42, 0.50, 0.76)).normalized()
    point = grip - lie * ((grip.z - BOARD) / lie.z)
    aside = lie.cross(Vector((0, 1, 0.2))).normalized()
    rows = []
    for i in range(60):
        h = i / 59; c = point + lie * 23 * h + Vector((-1.6, 0.6, -0.5)) * h * h
        rows.append([c + (aside * math.cos(q) + lie.cross(aside) * math.sin(q)) * (0.05 + 0.17 * ease(0, 0.12, h) - 0.14 * ease(0.35, 1, h)) for q in np.linspace(0, 2 * math.pi, 8, endpoint=False)])
    strip("pen", rows, LINEN, 0.02, closed=True)
    for q, wide in ((1, 1.25), (-1, 0.75)):
        strip(f"feather{q}", [[point + lie * 23 * h + Vector((-1.6, 0.6, -0.5)) * h * h + aside * q * wide * u * (ease(0.36, 0.5, h) * (1 - ease(0.86, 1.0, h) * 0.8)) + lie * 1.1 * u + lie.cross(aside) * 0.25 * u * u for u in np.linspace(0, 1, 6)] for h in np.linspace(0.36, 0.985, 50)], LINEN, 0.02)
def turned(n, c, up, line, mat, seg=48):
    """Something round, held at `c` and standing along `up`: `line` is its half-width at each height, from the foot."""
    e1 = up.cross(Vector((0, 1, 0.1))).normalized(); e2 = up.cross(e1); strip(n, [[c + up * h + (e1 * math.cos(q) + e2 * math.sin(q)) * w for q in np.linspace(0, 2 * math.pi, seg, endpoint=False)] for w, h in line], mat, 0.02, closed=True)


HELD = lambda k, *names: sum((arms[1 if k == "l" else -1].at(J[f"{n}_{k}"]) for n in names), Vector()) / len(names) if arms else None
if pose == "cup":                                                   # a tin cup between his two hands, its rim a finger's breadth above them
    c = (HELD("l", "middle_02", "thumb_03") + HELD("r", "middle_02", "thumb_03")) / 2; turned("tincup", Vector((c.x, c.y, BOARD + 0.5)), Vector((0, 0, 1)), [(0.1, 0.0), (3.7, 0.0), (3.9, 0.3), (3.9, 9.2), (4.1, 9.5), (3.9, 9.7), (3.7, 9.4), (3.7, 7.6), (0.1, 7.6)], STEEL)
if pose == "wiping":                                                # the knife in his right hand, its blade drawn through the napkin in his left
    a, b = HELD("r", "index_02", "thumb_03"), HELD("l", "index_02", "thumb_03"); d = (b - a).normalized(); up_ = d.cross(Vector((0, 1, 0))).normalized(); deep = d.cross(up_)
    for n, h0, h1, w, t, mat in (("haft", -7.5, 2.0, 0.85, 0.55, HORN), ("blade", 1.8, 13.5, 0.75, 0.10, STEEL)): strip(n, [[a + d * (h0 + (h1 - h0) * h) + up_ * math.cos(q) * w * (1 if n == "haft" or h < 0.7 else 1 - ((h - 0.7) / 0.31) ** 2) + deep * math.sin(q) * t for q in np.linspace(0, 2 * math.pi, 14, endpoint=False)] for h in np.linspace(0, 1, 24)], mat, 0.02, closed=True)
    strip("napkin", [[b + Vector(((u - 0.5) * 9 * (0.35 + 0.65 * h) + 1.6 * noise.noise(Vector((u * 3, h * 2, 1))), -1.5 + 2.6 * noise.noise(Vector((u * 5, h * 1.5, 7))), 2.2 - 15 * h)) for u in np.linspace(0, 1, 40)] for h in np.linspace(0, 1, 40)], LINEN, 0.05)
if pose == "crust":                                                 # the end of a loaf
    c = HELD("r", "index_03", "thumb_03") + Vector((0, -0.6, -0.4)); turned("crust", c - Vector((2.6, 0, 0)), Vector((0.94, -0.2, 0.28)).normalized(), [(0.1 if h in (0, 1) else (2.5 + 0.35 * noise.noise(Vector((h * 4, 2, 2)))) * math.sin(math.pi * (0.10 + 0.72 * h)) ** 0.6, 6.2 * h) for h in np.linspace(0, 1, 16)], HORN)
if pose == "measuring":                                             # a pair of brass dividers, by the joint between his finger and thumb, and their points on the chart
    A = arms[-1]; grip = (A.at(J["thumb_03_r"]) + A.at(J["index_03_r"])) / 2 + Vector((0, -0.8, 0.2)); top_ = grip + Vector((0.3, 0.6, 2.6))
    for q in (-1, 1):
        point = Vector((grip.x - 1.0 + 2.6 * q, grip.y - 3.4 - 0.6 * q, BOARD + 0.1))
        strip(f"divider{q}", [[top_.lerp(point, h) + Vector((math.cos(a), math.sin(a), 0)) * (0.34 - 0.27 * h) for a in np.linspace(0, 2 * math.pi, 10, endpoint=False)] for h in np.linspace(0, 1, 24)], GILT, 0.02, closed=True)
if pose in ("standing-sword", "standing-lays", "standing-kneels"):                                        # a plain sword at his left side, his hand on the hilt of it: black leather, a brass shell and pommel
    A = arms[1]; palm_ = (A.at(J["thumb_03_l"]) + A.at(J["middle_03_l"])) / 2; lie = Vector((0.10, 0.62, -0.78)).normalized() if not KNEELS else (lambda q: Vector((q[0], -q[1], q[2])).normalized())(leaned((0.50, -0.84, -0.20))); aside = lie.cross(Vector((1, 0, 0))).normalized(); over_ = lie.cross(aside)
    def staff(n, a, b, wide, mat, flat=1.0): strip(n, [[palm_ + lie * (a + (b - a) * h) + (aside * math.cos(q) + over_ * math.sin(q) * flat) * wide(h) for q in np.linspace(0, 2 * math.pi, 16, endpoint=False)] for h in np.linspace(0, 1, 30)], mat, 0.05, closed=True)
    staff("grip", -5.5, 5.0, lambda h: 1.25 + 0.25 * math.sin(math.pi * h), HORN); staff("scabbard", 5.4, 78, lambda h: 1.75 - 0.75 * h if h < 0.97 else 0.6, HORN, 0.5)
    staff("pommel", -8.6, -5.4, lambda h: 0.2 + 1.7 * math.sin(math.pi * (0.06 + 0.86 * h)), GILT); staff("shell", 4.6, 5.6, lambda h: 0.6 + 4.4 * math.sin(math.pi * (0.10 + 0.80 * h)), GILT)
    for a_, b_ in ((5.8, 12.0), (26.0, 29.0), (70.0, 78.4)): staff(f"mount{a_}", a_, b_, lambda h, a_=a_, b_=b_: 1.95 - 0.75 * (a_ - 5.4 + (b_ - a_) * h) / 72.6, GILT, 0.55)
    strip("bow", [[palm_ + lie * (-6.6 + 11.8 * h) - Vector((0, 1, 0)) * 4.6 * math.sin(math.pi * h) + (over_ * math.cos(q) + Vector((0, 1, 0)) * math.sin(q)) * 0.38 for q in np.linspace(0, 2 * math.pi, 10, endpoint=False)] for h in np.linspace(0, 1, 26)], GILT, 0.05, closed=True)
if pose == "standing-holds":                                        # the small leather bag that he will not put down
    c = sum((A.C for A in arms.values()), Vector()) / 2 + Vector((0, 3.0, 1.0)); pw = lambda x: math.copysign(abs(x) ** 0.45, x)
    strip("bag", [[c + Vector((13.0 * pw(math.cos(b_)) * pw(math.cos(a_)), 4.4 * pw(math.cos(b_)) * pw(math.sin(a_)), 9.5 * pw(math.sin(b_)))) + Vector((0, 0, 0.5 * noise.noise(Vector((a_, b_ * 2, 1))))) for a_ in np.linspace(0, 2 * math.pi, 48, endpoint=False)] for b_ in np.linspace(-1.56, 1.56, 24)], HORN, 0.1, closed=True)
if pose in ("standing-rail", "standing-news"):                                         # his round hat, held by the brim, the crown away from him
    A = arms[1]; palm_ = (A.at(J["thumb_03_l"]) + A.at(J["middle_03_l"])) / 2; out_ = Vector((-0.10, -0.80, 0.35)).normalized(); e1 = out_.cross(Vector((0, 0, 1))).normalized(); e2 = e1.cross(out_); c = palm_ + (Vector((-15.0, 0, -4.0)) - out_ * Vector((-15.0, 0, -4.0)).dot(out_))
    strip("hat", [[c + (e1 * math.cos(q) * 0.94 + e2 * math.sin(q) * 1.06) * r * 0.92 + out_ * (h + (1.6 * math.cos(q) ** 2 if r > 12 else 0)) for q in np.linspace(0, 2 * math.pi, 64, endpoint=False)] for r, h in ((0.2, 11.2), (6.0, 11.4), (8.2, 11.0), (8.9, 9.8), (8.7, 5.0), (8.9, 1.0), (9.6, 0.2), (12.5, 0.0), (16.6, 0.3))], CUT_HAT, 0.35, closed=True)
made = {}
# --- where he sits, his knees in breeches of the waistcoat's cloth, and stockings: seen past the table's end, if the captain looks down
def limb(n, line, mat):
    """A soft tube along a line of (point, half its width, half its depth), with the creases that cloth takes at a bend."""
    pts = [Vector(p) for p, *_ in line]; rows = []
    for i in range((len(line) - 1) * 6 + 1):
        k, u = min(i // 6, len(line) - 2), 0; u = i / 6 - k
        q = [pts[max(0, k - 1)], pts[k], pts[k + 1], pts[min(len(pts) - 1, k + 2)]]
        c = 0.5 * (2 * q[1] + (q[2] - q[0]) * u + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * u * u + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * u ** 3)
        d = ((q[2] - q[0]).normalized() * (1 - u) + (q[3] - q[1]).normalized() * u).normalized()
        w, h = (line[k][j] * (1 - u) + line[k + 1][j] * u for j in (1, 2))
        side = Vector((1, 0, 0)); up = side.cross(d).normalized()
        rows.append([c + side * math.cos(a) * w * f + up * math.sin(a) * h * f for a in [2 * math.pi * j / 24 for j in range(24)] for f in [1 + 0.022 * math.sin(i * 1.7 + 2 * math.cos(a)) * math.sin(3 * a + i * 0.4)]])
    if mat is None:                                                 # a solid, stopped at both ends, to be sewn to others (`sewn`)
        w = len(rows[0]); m = len(rows); vs_ = [p for r in rows for p in r] + [sum(rows[0], Vector()) / w, sum(rows[-1], Vector()) / w]
        fs_ = [[i * w + j, i * w + (j + 1) % w, (i + 1) * w + (j + 1) % w, (i + 1) * w + j] for i in range(m - 1) for j in range(w)] + [[(j + 1) % w, j, m * w] for j in range(w)] + [[(m - 1) * w + j, (m - 1) * w + (j + 1) % w, m * w + 1] for j in range(w)]
        return mesh(n, vs_, fs_, BREECHES)
    return strip(n, rows, mat, 0.3, closed=True)


def sewn(parts, rounds):
    """Solids made one, and the seams smoothed out of them."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); apply(parts[0], "REMESH", mode="VOXEL", voxel_size=0.7, use_smooth_shade=True); apply(parts[0], "SMOOTH", factor=0.5, iterations=rounds)


if arms:
    up = RISE - SEAT                                                # from the floor's height to his
    if STANDS:
        for s, A in arms.items():
            a, b_, c_ = A.a, A.B, A.C; F = (c_ - b_).normalized()
            top_ = lambda x: max((v.co.z for v in coat.data.vertices if abs(v.co.x * s - x) < 0.8), default=a.z + 6)      # as high as the coat's own shoulder there, and just over it past the seam
            q_, t_ = abs(a.x), top_(abs(a.x) - 1.0)                    # its head is a dome, for a limb's rings lie flat: it has to come down from the shoulder
            arm_ = limb(f"sleeve{s}", [(Vector((s * (q_ - 1.8), a.y, t_ + 0.35)), 1.2, 1.3), (Vector((s * (q_ - 1.4), a.y, t_ - 0.9)), 4.6, 5.0), (Vector((s * (q_ - 0.8), a.y, t_ - 3.6)), 6.9, 7.4), (Vector((s * (q_ + 0.4), a.y, t_ - 8.5)), 7.4, 8.0), (a.lerp(b_, 0.5), 6.6, 7.2), *([(b_ - (b_ - a).normalized() * 6, 6.3, 6.8)] if CUT.get("shirt") else [(b_ - (b_ - a).normalized() * 3, 6.0, 6.6), (b_ + F * 4, 5.8, 6.4), (b_.lerp(c_, 0.6), 5.2, 5.6), (c_ - F * 3.0, 4.7, 5.0)])], BLUE)
            # Under the arm, where the trunk was cut from the arm it hung in one skin with, a side is let in, just within the coat's own line: one saw the shirt or the lining through the hole.
            rows, mid_ = [], J["spine_05"].y - 1.0
            for i in range(44):
                low_ = 100 + max(0, RISE); z = low_ + (145 - low_) * i / 43; row = []
                for j in range(40):
                    fore_ = 60 - 66 * ease(118 + HIGHER, 114 + HIGHER, z) if MADE_FOOT else 60; q = math.radians(-66 + (fore_ + 66) * j / 39); d = Vector((s * math.cos(q), -math.sin(q), 0)); hit = coat_all.ray_cast(Vector((0, mid_, z)), d)[0]
                    r = min((hit - Vector((0, mid_, z))).length if hit is not None else 99, 17.3 / math.cos(q)) - 0.55; row.append(Vector((0, mid_, z)) + d * r)
                rows.append(row)
            for _ in range(4): rows = [[(rows[i][j] * 2 + rows[max(0, i - 1)][j] + rows[min(43, i + 1)][j] + rows[i][max(0, j - 1)] + rows[i][min(39, j + 1)]) / 6 for j in range(40)] for i in range(44)]
            strip(f"side{s}", rows, BLUE, 0.25)
            # Past the armhole the coat goes in under the sleeve, along a fair line: left as it was, the two lay all but in one surface and crossed each other in rags.
            over = BVHTree.FromObject(arm_, bpy.context.evaluated_depsgraph_get())
            for v in coat.data.vertices:
                p = v.co; w = ease(q_ - 4.4, q_ - 1.8, p.x * s)
                if w <= 0 or p.z < a.z - 26: continue
                hit, n, _, far = over.find_nearest(p)
                if hit is None or far > 9: continue
                axis = a.lerp(b_, max(0, min(1, (p - a).dot(b_ - a) / (b_ - a).length_squared))); n = (hit - axis).normalized(); high = (p - hit).dot(n)
                if high > -0.9: v.co = p - n * (high + 0.9) * w * ease(a.z - 15, a.z - 8, p.z) * ease(4.5, 2.5, high)      # not below the arm, nor what stands well before it
            coat.data.update()
        K = in_room
        if KNEELS:                                                  # his left shoe flat on the planks, and the right one on its toes behind him
            limb("shoe1", [(K(16, -55, 3.6), 1.0, 1.0), (K(16, -56, 3.8), 3.3, 3.8), (K(16, -62, 4.0), 3.9, 4.6), (K(16.6, -70, 3.2), 4.5, 3.2), (K(17.2, -78, 2.4), 4.4, 2.3), (K(17.5, -81.5, 2.0), 1.6, 1.0), (K(17.5, -81.9, 1.9), 0.02, 0.02)], HORN)
            limb("shoe-1", [(K(-11, 4.5, 17.5), 1.0, 1.0), (K(-11, 4.5, 16.5), 3.3, 3.8), (K(-11, 2.0, 11), 3.9, 4.4), (K(-11, -0.5, 6), 4.5, 3.2), (K(-11, -4, 3.0), 4.4, 2.3), (K(-11, -9, 2.0), 2.4, 1.4), (K(-11, -9.6, 1.9), 0.02, 0.02)], HORN)
        for s in () if KNEELS else (1, -1):                         # his shoes, square in the toe
            limb(f"shoe{s}", [((s * 12, 9.0, 3.6 + up), 1.0, 1.0), ((s * 12, 8.0, 3.8 + up), 3.3, 3.8), ((s * 12, 2, 4.0 + up), 3.9, 4.6), ((s * 12.6, -6, 3.2 + up), 4.5, 3.2), ((s * 13.2, -14, 2.4 + up), 4.4, 2.3), ((s * 13.5, -17.5, 2.0 + up), 1.6, 1.0), ((s * 13.5, -17.9, 1.9 + up), 0.02, 0.02)], HORN)
        if CUT.get("gown"):                                         # her skirts, gathered at the waist, to the ankle
            rows = []
            for i in range(60):
                h = i / 59; row = []
                for j in range(260):
                    a = 2 * math.pi * j / 260; deep = (0.25 + 2.6 * h) * (0.5 + 0.5 * math.sin(a * 17 + 2.2 * noise.noise(Vector((a * 1.4, h * 1.3, 2))))) ** 1.3 * (0.7 + 0.7 * noise.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, h))))
                    row.append(Vector((math.sin(a) * (15.6 + 8.0 * h ** 0.55 + 7 * h + deep), 0.6 + math.cos(a) * (12.0 + 9.5 * h ** 0.45 + 7 * h + deep), 100 - 92 * h + up)))
                rows.append(row)
            strip("petticoat", rows, BLUE, 0.4, closed=True)
        for s in () if CUT.get("gown") else (1, -1):
            if s > 0: limb("hips", [((0, 0.6 - 0.1 * up, 102 + up), 13.0, 9.0 + 0.1 * up), ((0, 0.6 - 0.1 * up, 98 + up), 14.6, 9.6 + 0.1 * up), ((0, 0.8 - 0.06 * up, 90 + up), 15.6, 9.8 + 0.06 * up), ((0, 1, 82 + up), 14.5, 9.2), ((0, 1, 77 + up), 11.0, 7.0)], None)      # and his breeches are one garment above the fork
            if KNEELS: limb(f"thigh{s}", [((s * 7.3, 1, 92 + up), 6.8, 8.2), (K(10.5, -38, 44), 8.8, 9.0), (K(13.5, -54, 48), 7.6, 7.8), (K(16, -67, 50), 6.4, 6.6), (K(16, -70, 46), 5.6, 5.6)] if s > 0 else [((s * 7.3, 1, 92 + up), 6.8, 8.2), (K(-9.5, -33, 31), 8.8, 9.0), (K(-10.5, -42, 17), 7.4, 7.6), (K(-11, -47, 8.5), 6.2, 6.6), (K(-11, -43, 7.0), 5.6, 5.8)], None)
            else: limb(f"thigh{s}", [((s * 7.3, 1, 92 + up), 6.8, 8.2), ((s * 9.5, 0, 74 + up), 8.6, 9.2), ((s * 10, -1, 58 + up), 7.0, 7.4), ((s * 10.5, -1, 48 + up), 6.0, 6.4)], None)
            if s < 0: sewn([bpy.data.objects[q] for q in ("hips", "thigh1", "thigh-1")], 40)
            if KNEELS: limb(f"shin{s}", [(K(16, -69, 47), 5.6, 6.0), (K(16, -66.5, 35), 5.6, 6.6), (K(16, -64, 20), 4.2, 4.8), (K(16, -62, 5), 3.6, 4.2)] if s > 0 else [(K(-11, -46, 7.5), 5.6, 6.0), (K(-11, -34, 8.5), 5.6, 6.4), (K(-11, -18, 9.0), 4.4, 4.8), (K(-11, 0, 11.5), 3.6, 4.2)], BREECHES)
            else: limb(f"shin{s}", [((s * 10.5, -1, 50 + up), 5.6, 6.0), ((s * 11, 1, 36 + up), 5.6, 6.6), ((s * 11.5, 2, 20 + up), 4.2, 4.8), ((s * 12, 2, 4 + up), 3.6, 4.2)], BREECHES)      # worsted, of the breeches' colour: linen burned in the light of a lantern on the deck
            if CUT.get("shirt"): continue                             # tucked in: nothing hangs
            # The skirts, from the waist to the knee, hanging in their pleats from the two buttons at his back, and open between them.
            rows = []
            for i in range(28):
                h = i / 27; z = 98 - 48 * h + up; row = []
                for j in range(40):
                    u = j / 39; a = math.radians(3 + 112 * u)      # from the middle of his back round to his side
                    pleat = (0.4 + 1.5 * h) * math.exp(-((a - 0.42) / 0.30) ** 2) * math.sin(a * 26)
                    r = 1 + (pleat + 0.6 * noise.noise(Vector((a * 2 * s, h * 2.4, s)))) / 18
                    row.append(Vector((s * math.sin(a) * (16.4 + 6.6 * h ** 0.7) * r, 1.0 + math.cos(a) * (12.2 + 6.8 * h ** 0.7) * r, z)))
                rows.append(row)
            strip(f"skirt{s}", rows, BLUE, 0.45)
            button(f"hip{s}", Vector((s * 5.5, 14.6, 95.5 + up)), Vector((s * 0.2, 1, 0)), 1.1)
    for s in () if STANDS or pose in ("stooping", "tying") else (1, -1):
        if LEGS or CUT.get("gown"): continue
        limb(f"thigh{s}", [((s * 8, 4, 57 + up), 9.5, 8.5), ((s * 9.5, -14, 58 + up), 9.2, 8.0), ((s * 11, -30, 57 + up), 8.0, 7.2), ((s * 12, -43, 54.5 + up), 6.8, 6.6), ((s * 12, -48.5, 47 + up), 6.0, 6.0), ((s * 12, -48, 40 + up), 5.4, 5.6)], WHITE)
        limb(f"shin{s}", [((s * 12, -48.2, 42 + up), 5.0, 5.2), ((s * 12, -46, 32 + up), 5.4, 6.0), ((s * 12, -45, 20 + up), 4.4, 4.8), ((s * 12, -45, 6 + up), 3.4, 3.9)], LINEN)

    for k, (knee, ankle, toe) in (LEGS or {}).items():              # seen whole, and no two of them sit alike
        s = 1 if k == "l" else -1; h_, k_, a_, t_ = (Vector((s * x, y * math.cos(TILT) + (z - 55) * math.sin(TILT), 55 - y * math.sin(TILT) + (z - 55) * math.cos(TILT) + up)) for x, y, z in ((8, 4, 57), knee, ankle, toe)); d, e = (k_ - h_).normalized(), (a_ - k_).normalized(); f = (t_ - a_).normalized()
        limb(f"thigh{s}", [(h_, 9.5, 8.5), (h_.lerp(k_, 0.36) + Vector((0, 0, 1)), 9.2, 8.0), (h_.lerp(k_, 0.72) + Vector((0, 0, 0.6)), 8.0, 7.2), (k_ - d * 3 + Vector((0, 0, 0.5)), 6.9, 6.7), (k_ + (d - e) * 1.2, 6.5, 6.5), (k_ + e * 5, 6.2, 6.3), (k_ + e * 10, 5.9, 6.0)], BREECHES)
        limb(f"shin{s}", [(k_ + e * 8, 5.1, 5.3), (k_.lerp(a_, 0.38), 5.5, 6.1), (k_.lerp(a_, 0.70), 4.4, 4.8), (a_, 3.5, 4.0), (a_ + e * 3, 3.4, 3.9)], LINEN)
        heel = a_ - f * 4.5 + (Vector((0, -math.sin(TILT), -math.cos(TILT))) * 3.6 if toe[2] < 6 else e * 3.4); limb(f"shoe{s}", [(heel - f * 1.6, 1.0, 1.0), (heel - f * 0.8, 3.3, 3.5), (heel + f * 5, 3.9, 4.4), (heel + f * 12, 4.5, 3.4), (heel + f * 19, 4.4, 2.5), (heel + f * 23.5, 2.6, 1.5), (heel + f * 24.2, 0.02, 0.02)], HORN)
    if CUT.get("gown") and not STANDS:                              # her skirts over her knees and down to the planks, in the folds of much stuff gathered at a waist
        rows = []; way = [(2, 70, 15, 8), (-6, 68, 18, 11), (-18, 67, 21.5, 13), (-32, 66.5, 24, 14), (-43, 64.5, 25.5, 15), (-50, 59, 26.5, 16), (-53, 50, 27.5, 18), (-54.5, 36, 29, 21), (-56, 20, 31, 24), (-58, 5, 33, 27), (-58.5, 2, 33.5, 27.5)]
        for i in range(81):
            q = i / 80 * (len(way) - 1); m = min(int(q), len(way) - 2); q -= m; q = q * q * (3 - 2 * q) * 0.35 + q * 0.65; y, z, w, deep = (way[m][j] * (1 - q) + way[m + 1][j] * q for j in range(4)); n = ease(0.35, 0.60, i / 80); row = []      # `n`: over her lap it falls away downward, and before her shins backward
            for j in range(97):
                u = j / 48 - 1; a = u * math.pi * 0.56; fold = (0.5 + 1.9 * (i / 80)) * (math.sin(u * 17 + 2.2 * noise.noise(Vector((u * 2, i * 0.03, 4)))) * 0.6 + 0.7 * noise.noise(Vector((u * 5, i * 0.05, 9)))); gap = -2.6 * math.exp(-(u / 0.20) ** 2) * (1 - 0.5 * n); far = deep * (1 - math.cos(a)) - fold - gap
                row.append(Vector((math.sin(a) * (w + fold * 0.5), y + far * n, max(z - far * (1 - n), 1.5) + up)))
            rows.append(row)
        strip("skirt", rows, BLUE, 0.4)
        for s in (1, -1): heel = Vector((s * 9, -54, 4 + up)); f = Vector((s * 0.18, -1, -0.10)).normalized(); limb(f"shoe{s}", [(heel - f, 2.6, 2.8), (heel + f * 6, 3.6, 3.2), (heel + f * 12, 3.4, 2.2), (heel + f * 15, 0.02, 0.02)], HORN)

if CUT.get("bullion"):                                              # two epaulettes: strap, crescent, bullion
    lies_on = coat_all
    if STANDS and arms:                                             # his sleeve's head stands over the coat's shoulder, and the strap lies on both
        pts, fcs = [], []
        for o in [q for q in bpy.data.objects if q.name.startswith("sleeve")] + [coat]:
            k = len(pts); pts += [v.co.copy() for v in o.data.vertices]; fcs += [[i + k for i in p.vertices] for p in o.data.polygons]
        lies_on = BVHTree.FromPolygons(pts, fcs)
    for s in (1, -1):
        a = J["upperarm_l" if s > 0 else "upperarm_r"]
        def on(x, y, off=0.3):
            p, n, _, _ = lies_on.ray_cast(Vector((s * x, y, 190)), Vector((0, 0, -1)))
            return p + (n if n.z > 0 else -n) * off if p is not None else Vector((s * x, y, a.z))
        strip(f"strap{s}", soft([[on(9.5 + 9.2 * i / 11, a.y + 0.3 + (j / 8 - 0.5) * (5.4 + 1.4 * ease(6, 11, i)), 0.55 + 0.25 * math.sin(math.pi * j / 8)) for j in range(9)] for i in range(12)]), GILT, 0.5)
        c = on(19.6, a.y + 0.3, 0.6)
        for ringn, r in enumerate((4.4, 3.8)):
            strip(f"crescent{s}{ringn}", [[c + Vector((s * (r + 0.55 * math.cos(q)) * math.cos(t) * 0.62, (r + 0.55 * math.cos(q)) * math.sin(t), 0.55 * math.sin(q) - 1.6 * math.cos(t) * 0.62 + 0.2 * ringn)) for q in np.linspace(0, 2 * math.pi, 10, endpoint=False)] for t in np.linspace(-1.75, 1.75, 40)], GILT, 0.05, closed=True)
        for k in range(34):
            t = -1.65 + 3.3 * k / 33
            top = c + Vector((s * 4.5 * math.cos(t) * 0.62, 4.5 * math.sin(t), -1.9 * math.cos(t) * 0.62))
            sway = Vector((s * (0.9 + 0.3 * math.sin(k * 2.3)) * math.cos(t), 0.9 * math.sin(t), -6.6))
            strip(f"bullion{s}{k}", [[top + sway * h + Vector((0.36 * math.cos(q) * (1 + 0.12 * math.sin(h * 60)), 0.36 * math.sin(q) * (1 + 0.12 * math.sin(h * 60)), 0)) for q in np.linspace(0, 2 * math.pi, 8, endpoint=False)] for h in np.linspace(0, 1, 26)], GILT, 0.02, closed=True, level=0)

if CLOAK:
    # Gathered into a band at the throat, over the shoulders, and down in deep folds, a little open before; its hood lies back about the neck.
    under = [o for o in bpy.data.objects if o.type == "MESH" and o not in (body, face) and o.name.split(".")[0] not in ("vest", "shirt", "collar", "collar-edge", "neckcloth")]
    pts, fcs = [], []
    for o in under:
        k = len(pts); pts += [o.matrix_world @ v.co for v in o.data.vertices]; fcs += [[i + k for i in p.vertices] for p in o.data.polygons]
    solid = BVHTree.FromPolygons(pts, fcs); mid = Vector((NECK.x, NECK.y + 0.6, 0)); low_z = (52.0 if CUT.get("gown") else 66.0) + RISE if STANDS else 96.0 if arms else 108.0; N_, M_ = 220, 72
    way = [Vector((math.sin(t), math.cos(t), 0)) for t in [math.radians(-178 + 356 * j / (N_ - 1)) for j in range(N_)]]
    rows = []                                                       # for each way round him: out along the top of the shoulder till it falls away, then straight down past the widest of him
    for d in way:
        line = []; z = None
        for k in range(24):
            r_ = 9.0 + k * 0.75; hit = solid.ray_cast(mid + d * r_ + Vector((0, 0, 175)), Vector((0, 0, -1)), 60)[0]
            here = hit.z if hit is not None else -1e3
            if z is not None and (z - here > 3.0 or here < 120): break
            z = max(here, 150.0) if z is None else min(z, here); line.append((r_, z))
        r_, z = line[-1] if line else (9.0, 156.0); line = line or [(r_, z)]
        for i in range(1, 60):
            y = z - (z - low_z) * i / 59; hit = solid.ray_cast(mid + Vector((0, 0, y)) + d * 60, -d, 60)[0]
            if hit is not None: r_ = max(r_, (hit - mid - Vector((0, 0, y))).length)
            line.append((r_, y))
        long = [0.0]
        for a_, b_ in zip(line, line[1:]): long.append(long[-1] + math.hypot(b_[0] - a_[0], b_[1] - a_[1]))
        rows.append([tuple(np.interp(long[-1] * i / (M_ - 1), long, [q[c] for q in line]) for c in (0, 1)) for i in range(M_)])
    rows = np.array(rows)                                           # way round, way down, (out, height)
    for _ in range(14):
        e = np.pad(rows, ((1, 1), (0, 0), (0, 0)), "edge"); rows = (e[:-2] + 2 * e[1:-1] + e[2:]) / 4
        e = np.pad(rows, ((0, 0), (1, 1), (0, 0)), "edge"); rows = (e[:, :-2] + 2 * e[:, 1:-1] + e[:, 2:]) / 4
    grid = []
    for i in range(M_):
        h = i / (M_ - 1); line = []
        for j, d in enumerate(way):
            q = j / (N_ - 1) * 24; q += 0.8 * noise.noise(Vector((q * 0.4, h * 1.5, 3)))
            fold = (0.25 + 2.4 * ease(0.12, 0.9, h)) * (0.5 + 0.5 * math.sin(2 * math.pi * q)) ** 1.4 * (0.65 + 0.6 * noise.noise(Vector((q * 0.9, h * 1.1, 8))))
            tilt = ease(0.10, 0.35, h); out_ = d * tilt + Vector((0, 0, 1 - tilt))      # its folds stand up off the shoulder, and out below it
            line.append(mid + d * rows[j][i][0] + Vector((0, 0, rows[j][i][1])) + out_ * (1.1 + fold + 0.35 * noise.noise(Vector((d.x * 3, d.y * 3, h * 6)))))
        grid.append(line)
    for _ in range(3):                                              # and what it lies on may not come through it
        for line, off in zip(grid, np.linspace(0.75, 1.0, M_)):
            for p, d in zip(line, way):
                hit = solid.ray_cast(Vector((p.x, p.y, 180)), Vector((0, 0, -1)), 80)[0]
                if hit is not None and -off < hit.z - p.z < 7: p.z = hit.z + off; continue
                c = Vector((mid.x, mid.y, p.z)); hit = solid.ray_cast(c + d * 60, -d, 60)[0]
                if hit is not None and (p - c).dot(d) < (hit - c).length + off and (hit - c).length - (p - c).dot(d) < 3: p += d * ((hit - c).length + off - (p - c).dot(d))
        grid = soft(grid, 1)
    for line in grid[:M_ // 2]:
        for p in line:
            hit = solid.ray_cast(Vector((p.x, p.y, 180)), Vector((0, 0, -1)), 80)[0]
            if hit is not None and -0.6 < hit.z - p.z < 7: p.z = hit.z + 0.6
    strip("cloak", grid, WOOL, 0.45)
    hides = BVHTree.FromPolygons([p for l in grid for p in l], [[i * N_ + j, i * N_ + j + 1, (i + 1) * N_ + j + 1, (i + 1) * N_ + j] for i in range(M_ - 1) for j in range(N_ - 1)])
    for o in under:                                                 # and what lies close under it is cut away, for it would come through at a fold
        o.data.transform(o.matrix_world); o.matrix_world = Matrix(); b = bmesh.new(); b.from_mesh(o.data)
        bmesh.ops.delete(b, geom=[f for f in b.faces if abs(f.calc_center_median().x) > 6.5 and hides.find_nearest(f.calc_center_median(), 3.2)[0] is not None], context="FACES")
        left = set(b.faces)                                         # and the scraps that are left hanging by themselves
        while left:
            isle, edge_ = [left.pop()], 0
            while edge_ < len(isle):
                for e_ in isle[edge_].edges:
                    for f in e_.link_faces:
                        if f in left: left.discard(f); isle.append(f)
                edge_ += 1
            if len(isle) < 60: bmesh.ops.delete(b, geom=isle, context="FACES")
        b.to_mesh(o.data); b.free()
    hood = []                                                       # the hood, thrown back: a thick soft roll round the neck, fallen lower behind
    for i in range(26):
        a = 2 * math.pi * i / 26; line = []
        for j in range(120):
            t = math.radians(-168 + 336 * j / 119); d = Vector((math.sin(t), math.cos(t), 0)); back = ease(-0.3, 1.0, math.cos(t))
            fat, tall = 1.9 + 3.6 * back, 1.7 + 2.2 * back
            wob = 1 + 0.22 * noise.noise(Vector((math.cos(a) * 1.3 + 4, math.sin(a) * 1.3, j * 0.085))) + 0.10 * math.sin(3 * a + j * 0.21)
            line.append(mid + d * (10.4 + fat * 0.75 + fat * wob * math.cos(a)) + Vector((0, 0, 158.6 - 1.6 * (1 - back) - 1.2 * back + tall * wob * math.sin(a) - 0.10 * fat * max(0, math.cos(a)) * 6 * back)))
        hood.append(line)
    hood = [[hood[i][j] for i in range(26)] for j in range(120)]
    strip("hood", hood, WOOL, 0.3, closed=True)
for m in dict.fromkeys((BREECHES, BLUE, WHITE, LINEN, GILT, STEEL, SKIN, HORN, CUT_HAT, VELVET, STOCK, KERCHIEF, WOOL)):
    parts = [o for o in bpy.data.objects if o.type == "MESH" and o is not face and o.data.materials and o.data.materials[0] == m]
    if not parts: continue
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = parts[0]; o.name = o.data.name = f"{name}-{m.name}"
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    uv = b.loops.layers.uv.new("cm") if not b.loops.layers.uv else b.loops.layers.uv[0]
    for f in b.faces:
        n = f.normal; k = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            p = l.vert.co
            l[uv].uv = ((p.y, p.z) if k == 0 else (p.x, p.z) if k == 1 else (p.x, p.y))
    bmesh.ops.triangulate(b, faces=b.faces)
    for v in b.verts: v.co.z -= RISE
    b.to_mesh(o.data); b.free()
    made[m.name] = o
    print("AYP cloth", o.name, len(o.data.polygons), "faces", flush=True)
for v in face.data.vertices: v.co.z -= RISE
bpy.ops.object.select_all(action="DESELECT")
for o in made.values(): o.select_set(True)
bpy.ops.export_scene.fbx(filepath=f"{WORK}/{made_for}-coat.fbx", use_selection=True, global_scale=0.01, apply_unit_scale=True, axis_forward="-Z", axis_up="Y", mesh_smooth_type="FACE", add_leaf_bones=False, bake_anim=False)

if arms:                                                            # and his whole shape, to shade the table he sits at (../../blender/shots/flagship.py)
    save = {"lift": SEAT}
    for part, objs in (("dark", [made[k] for k in ("blue", "cloak", "velvet", "stock", "breeches", "horn", "felt") if k in made]), ("light", [made[k] for k in ("white", "linen", "gilt", "steel") if k in made]), ("skin", [face] + [made[k] for k in ("hand",) if k in made])):
        v_, f_, n_ = [], [], 0
        for o in objs:
            v_ += [tuple(v.co) for v in o.data.vertices]
            for p in o.data.polygons:
                q = [i + n_ for i in p.vertices]
                f_ += [(q[0], q[i], q[i + 1]) for i in range(1, len(q) - 1)]
            n_ += len(o.data.vertices)
        save[part + "_v"], save[part + "_f"] = np.array(v_, np.float32), np.array(f_, np.int32)
    np.savez_compressed(f"{WORK}/{made_for}.npz", **save)
    json.dump({"drop": -SEAT}, open(f"{WORK}/{made_for}.json", "w"))
    print("AYP sits %.1f cm lower; wrists at" % -SEAT, [(round(A.C.x, 1), round(A.C.y, 1), round(A.C.z - RISE + SEAT, 1)) for A in arms.values()])

if look:
    sc = bpy.context.scene
    sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = "CYCLES", 40, True
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "OPTIX"; p.get_devices()
    for d in p.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"
    sc.render.resolution_x = sc.render.resolution_y = 900
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.06, 0.08, 1)
    sc.view_settings.view_transform = "AgX"
    for at, e, c in (((90, -120, 210), 260000, (0.75, 0.87, 1)), ((-130, -60, 130), 90000, (1, 0.62, 0.35))):
        l = bpy.data.lights.new("l", "AREA"); l.energy, l.size, l.color = e, 70, c
        lo = bpy.data.objects.new("l", l); sc.collection.objects.link(lo); lo.location = at
        lo.rotation_euler = (Vector((0, 0, 150)) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens, cam.data.clip_end = 70 if not arms else 62, 5000
    cam.location = (38, -165, 160) if not arms else ((-90, -330, 150) if CLOAK or os.environ.get("FRONT") else (70, 330, 150)) if STANDS else (45, -215, 165); cam.rotation_euler = (Vector((0, 0, 152 if not arms else 105 + RISE if STANDS else 136)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = look; bpy.ops.render.render(write_still=True)
print("AYP coat done", flush=True)
