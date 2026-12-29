"""The light at one place in a room, all round (render.py with a view named probe-...), as pictures Unreal can light a man by: one .hdr for each of the room's lights.
  blender -b --factory-startup -P probe.py -- <probe.exr> <out folder>          It writes <name>.<light>.hdr, and says how strong each is on a grey face turned each way."""
import math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
dev = {"__name__": "develop", "__file__": HERE + "/develop.py"}
exec(compile(open(dev["__file__"]).read().rsplit("\nmain()", 1)[0], "develop.py", "exec"), dev)
src, out = sys.argv[sys.argv.index("--") + 1:][:2]
name = os.path.basename(src)[:-4]; one = src[:-4] + ".one"; os.makedirs(one, exist_ok=True); os.makedirs(out, exist_ok=True)
if not os.path.lexists(one + "/1.exr"): os.symlink(os.path.abspath(src), one + "/1.exr")
oiio = dev["oiio"]
for g, a in dev["read"](one)["groups"].items():
    a = np.maximum(np.nan_to_num(a), 0).astype(np.float32); h, w = a.shape[:2]
    f = f"{out}/{name}.{g}.hdr"; o = oiio.ImageOutput.create(f); o.open(f, oiio.ImageSpec(w, h, 3, oiio.FLOAT)); o.write_image(a); o.close()
    lat = (0.5 - (np.arange(h) + .5) / h) * math.pi; lon = ((np.arange(w) + .5) / w - .5) * 2 * math.pi; la, lo = np.meshgrid(lat, lon, indexing="ij")
    d = np.stack([np.sin(lo) * np.cos(la), np.cos(lo) * np.cos(la), np.sin(la)], -1); da = np.cos(la) * (math.pi / h) * (2 * math.pi / w); lum = a.mean(-1)
    say = {k: float((np.maximum(d @ np.array(v, float), 0) * lum * da).sum()) / math.pi for k, v in dict(left=(-1, 0, 0), right=(1, 0, 0), away=(0, 1, 0), here=(0, -1, 0), up=(0, 0, 1), down=(0, 0, -1)).items()}
    print("PROBE", name, g, " ".join("%s %.4f" % q for q in say.items()), flush=True)
