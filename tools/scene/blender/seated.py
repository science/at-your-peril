"""A man in his chair (../unreal/coat/coat.py, with POSE): his shape in his coat, which is kept outside the repository, stood in a room so that he shades it and is seen in
its polish, and so that what stands before him can be found. The camera does not see him, unless he is asked for alone."""
import math, os, sys

import bpy

from kit import mesh, plain


def sit(who, pose, at, turn, seen, down=0.0):
    f = os.path.expanduser(f"~/.local/opt/unreal/work/{who}-{pose}.npz")
    if not os.path.exists(f):
        print("RENDERED without him: no", f); return
    import numpy as np
    d = np.load(f)
    c, s = math.cos(turn), math.sin(turn)
    for part, mat in (("dark", plain((0.012, 0.018, 0.045), 0.9)), ("light", plain((0.62, 0.59, 0.51), 0.9)), ("skin", plain((0.42, 0.25, 0.18), 0.6))):
        if part + "_v" not in d: continue
        v = d[part + "_v"] * 0.01 @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) + [at[0], at[1], float(d["lift"]) * 0.01 - down]
        mesh("him " + part, [tuple(p) for p in v], [tuple(int(i) for i in q) for q in d[part + "_f"]], mat, True).visible_camera = seen


def seat(state, floor=0.0):
    """Everybody the state names, as man:<who>:<pose>:<x>:<y>:<turn>[:<how many centimetres he stoops>], on a floor so high; with `only`, nothing but them is seen."""
    for q in (x.split(":") for x in state if x.startswith("man:")): sit(q[1], q[2], (float(q[3]), float(q[4])), float(q[5]), "only" in state, -floor + (float(q[6]) / 100 if len(q) > 6 else 0))
    if "only" in state: alone()


def alone():
    for o in bpy.data.objects:
        if o.type in ("MESH", "CURVE") and not o.name.startswith("him "): o.visible_camera = False
