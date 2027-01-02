"""A man in his chair (../unreal/coat/coat.py, with POSE): his shape in his coat, which is kept outside the repository, stood in a room so that he shades it and is seen in
its polish, and so that what stands before him can be found. The camera does not see him, unless he is asked for alone, or SHOWN=1 (to try where people sit, before Unreal is begun)."""
import math, os, sys

import bpy

from kit import mesh, plain


HIP = 0.55                                                          # how high his hips are when he sits as he was cut, metres: he bends forward at them


def sit(who, pose, at, turn, seen, down=0.0, bend=0.0, lean=0.0):
    f = f"{os.environ.get('WORK') or os.path.expanduser('~/.local/opt/unreal/work')}/{who}-{pose}.npz"
    if not os.path.exists(f):
        print("RENDERED without him: no", f); return
    import numpy as np
    d = np.load(f)
    c, s = math.cos(turn), math.sin(turn)
    for part, mat in (("dark", plain((0.012, 0.018, 0.045), 0.9)), ("light", plain((0.62, 0.59, 0.51), 0.9)), ("skin", plain((0.42, 0.25, 0.18), 0.6))):
        if part + "_v" not in d or not len(d[part + "_v"]): continue      # a man in his shirt has nothing dark on
        v = d[part + "_v"] * 0.01 + [0, 0, float(d["lift"]) * 0.01 - HIP]; k, b = math.cos(bend), math.sin(bend); m, l = math.cos(lean), math.sin(lean)
        v = v @ np.array([[m, 0, -l], [0, 1, 0], [l, 0, m]])      # over to his left (`lean`), and then forward
        v = v @ np.array([[1, 0, 0], [0, k, b], [0, -b, k]]) + [0, 0, HIP]
        v = v @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) + [at[0], at[1], -down]
        mesh("him " + part, [tuple(p) for p in v], [tuple(int(i) for i in q) for q in d[part + "_f"]], mat, True).visible_camera = seen


def seat(state, floor=0.0):
    """Everybody the state names, as man:<who>:<pose>:<x>:<y>:<turn>[:<how many centimetres he stoops>[:<how many degrees he bends forward>[:<and how many he leans to his left>]]], on a floor so high; with `only`, nothing but them is seen."""
    for q in (x.split(":") for x in state if x.startswith("man:")): sit(q[1], q[2], (float(q[3]), float(q[4])), float(q[5]), "only" in state or bool(os.environ.get("SHOWN")), -floor + (float(q[6]) / 100 if len(q) > 6 else 0), math.radians(float(q[7])) if len(q) > 7 else 0, math.radians(float(q[8])) if len(q) > 8 else 0)
    if "only" in state: alone()


def alone():
    for o in bpy.data.objects:
        if o.type in ("MESH", "CURVE") and not o.name.startswith("him "): o.visible_camera = False
