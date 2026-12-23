"""
Gives one finished picture some of another's lights, where both are the same view of the same room:
  python3 lend.py <from> <to> <light>...
The costly room was pictured with its stove out. The same room with nobody boarded has the stove's light, and it serves both.
"""
import json
import os
import shutil
import sys

plates = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "plates")
src, dst = (os.path.join(plates, n) for n in sys.argv[1:3])
a, b = (json.load(open(os.path.join(p, "meta.json"))) for p in (src, dst))
for g in sys.argv[3:]:
    shutil.copy(os.path.join(src, g + ".webp"), dst)
    b["scale"][g] = a["scale"][g]
    if g in a["half"] and g not in b["half"]:
        b["half"].append(g)
with open(os.path.join(dst, "meta.json"), "w") as f:
    json.dump(b, f)
