"""One person made, rigged by Epic's service, and measured for his clothes, in one start of Unreal. MAN, OUT=work"""
import os, sys, runpy
H = os.path.dirname(os.path.abspath(__file__)) + "/"; sys.path.insert(0, H)
import people
who = os.environ["MAN"]; os.environ["FACE"] = f"/Game/{who}/{who}"
people.build([who])
for f in ("rig.py", "shape.py"): exec(compile(open(H + f).read(), f, "exec"), {"__name__": "x", "__file__": H + f})
