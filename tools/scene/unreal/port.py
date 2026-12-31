"""One studio picture (portrait.py) developed at its full size, to be painted from.
  blender -b --factory-startup -P port.py -- <in.exr> <out.png> [gain]        the person is told from the file's name, <who>-<look>-..., for his complexion"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + "/../blender"]
dev = {"__name__": "develop", "__file__": HERE + "/../blender/develop.py"}
exec(compile(open(dev["__file__"]).read().rsplit("\nmain()", 1)[0], "develop.py", "exec"), dev)
import complexion
f, out, *g = sys.argv[sys.argv.index("--") + 1:]
i = dev["oiio"].ImageInput.open(f); s = i.spec(); a = i.read_image(0, 0, 0, s.nchannels, dev["oiio"].FLOAT)[..., :3]; i.close()
h, w = a.shape[:2]; mid = a[h // 3:h * 2 // 3, w // 3:w * 2 // 3].mean(); a = complexion.put_right(a, os.path.basename(f).split("-")[0])
dev["write"](out, dev["u8"](dev["to_srgb"](dev["film"](a * float(g[0] if g else 1) * .18 / max(mid, 1e-6)))))
