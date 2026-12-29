"""Lays linear pictures (.exr) side by side, developed alike, with a piece of each at its full size below, to be judged by eye.
  blender -b --factory-startup -P beside.py -- <out.png> <crop x,y of the middle, 0 to 1> <a.exr> <b.exr> ...      GAIN=1"""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + "/../blender"]
dev = {"__name__": "develop", "__file__": HERE + "/../blender/develop.py"}
exec(compile(open(dev["__file__"]).read().rsplit("\nmain()", 1)[0], "develop.py", "exec"), dev)
out, mid, *files = sys.argv[sys.argv.index("--") + 1:]
import complexion
cx, cy = map(float, mid.split(",")); W = 640; top, low = [], []
for f in files:
    i = dev["oiio"].ImageInput.open(f); s = i.spec(); a = i.read_image(0, 0, 0, s.nchannels, dev["oiio"].FLOAT)[..., :3]; i.close(); h, w = a.shape[:2]
    middle = a[h // 3:h * 2 // 3, w // 3:w * 2 // 3].mean()
    print("AYP %s %dx%d mean %.4f, of the middle %.4f" % (os.path.basename(f), w, h, a.mean(), middle))
    a = complexion.put_right(a, os.path.basename(f).split("-")[0])
    a = dev["to_srgb"](dev["film"](a * float(os.environ.get("GAIN", "1")) * .18 / max(middle, 1e-6)))      # each as bright as the rest, so that the skin is compared and not the lamps
    k = max(1, h // W); n = h // k; top.append(a[:n * k, :n * k].reshape(n, k, n, k, 3).mean((1, 3)))
    y, x = (int(np.clip(c * h - n // 2, 0, h - n)) for c in (cy, cx)); low.append(a[y:y + n, x:x + n])
dev["write"](out, dev["u8"](np.concatenate([np.concatenate(top, 1), np.concatenate(low, 1)], 0)))
