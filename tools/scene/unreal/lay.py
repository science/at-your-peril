"""Lays a man (sat.py) in a room of ../blender/shots by the room's own lights, and cuts out of him what stands before him.
  blender -b --factory-startup -P lay.py -- <his folder> <pose-look> <room .exr> <its view> <room depth .exr> <his depth .exr> <out.png> <lights as develop.py's --preview> [behind r,g,b]
  blender -b --factory-startup -P lay.py -- --before <his folder> <pose> <room depth .exr> <his depth .exr> <how far off everything is that is not before him>
The second only finds what stands before him. The depths are of the view `him`, of the room without him and of him alone. It writes <pose>.before.npy beside his pictures: 1 where he can be seen."""
import json, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE + "/../blender")
src = open(HERE + "/../blender/develop.py").read().rsplit("\nmain()", 1)[0]
dev = {"__name__": "develop", "__file__": HERE + "/../blender/develop.py"}
exec(compile(src, "develop.py", "exec"), dev)
args = sys.argv[sys.argv.index("--") + 1:]
only = args[0] == "--before"
if only: him, name, zroom, zman, behind_him = args[1:6]
else: him, name, room, view, zroom, zman, out, lights = args[:8]; behind_him = 1.55
behind = (args[8:] or [None])[0]
GAIN = dict(sky=1, lamp=1, sun=1)
GAIN.update({k: float(v) for k, v in (p.split("=") for p in os.environ.get("GAIN", "").split(",") if p)})


def exr(f):
    d = os.path.dirname(f) + "/one-" + os.path.basename(f)[:-4]; os.makedirs(d, exist_ok=True)
    if not os.path.exists(d + "/1.exr"): os.symlink(os.path.abspath(f), d + "/1.exr")
    return dev["read"](d)


zr, zm = exr(zroom)["depth"], exr(zman)["depth"]
there = zm < 50
seen = np.where(there, zr > zm - 0.012, zr > float(behind_him)).astype(np.float32)
for _ in range(1): seen = (seen + np.roll(seen, 1, 0) + np.roll(seen, 1, 1) + np.roll(np.roll(seen, 1, 0), 1, 1)) / 4
np.save(f"{him}/{name.split('-')[0]}.before.npy", seen.astype(np.float16))
if only: print("AYP seen %.0f%% of him" % (100 * seen[there].mean())); sys.exit()

r = exr(room)
o = dev["Oidn"]()
lay = json.load(open(room[:-4] + ".json"))
H, W = r["alpha"].shape
clean = {}
for g, c in r["groups"].items(): clean[g] = o.run(c, r["albedo"], r["normal"])
want = {p.split("=")[0]: (float(p.split("=")[1].split(":")[0]), [float(x) for x in p.split(":")[1].split(",")]) for p in lights.split(";")}
pic = sum(clean[g] * k * np.array(c, np.float32) for g, (k, c) in want.items())
if behind: pic += (1 - r["alpha"][..., None]) * np.array([float(x) for x in behind.split(",")], np.float32)

# Each point of the room's picture found in his, both being seen from the one place.
def frame(at, look):
    f = np.array(look, float) - np.array(at, float); f /= np.linalg.norm(f)
    x = np.cross(f, (0, 0, 1)); x /= np.linalg.norm(x)
    return x, np.cross(x, f), f
E = (0, 0, 1.20); a, b = math.radians(1.5), math.radians(-5.5)
X, Y, F = frame(E, (math.sin(a) * math.cos(b), math.cos(a) * math.cos(b), 1.20 + math.sin(b)))
hx, hy, hf = frame(E, (0.06, 2.03, 1.03))
t = math.tan(math.radians(22)); j, i = np.mgrid[0:H, 0:W]
way = F + ((i + 0.5) / W * 2 - 1)[..., None] * t * W / H * X + (1 - (j + 0.5) / H * 2)[..., None] * t * Y
q = way @ hf; th = math.tan(math.radians(18.5)); wide = 1368 / 1440
u, v = (way @ hx) / q / th / wide, (way @ hy) / q / th
A = np.load(f"{him}/{name}.alpha.npy").astype(np.float32); h, w = A.shape
U, V_ = (u + 1) / 2 * w - 0.5, (1 - v) / 2 * h - 0.5
ok = (U > 1) & (U < w - 2) & (V_ > 1) & (V_ < h - 2)
def sample(im):
    U0, V0 = np.where(ok, U, 1), np.where(ok, V_, 1); x0, y0 = U0.astype(int), V0.astype(int); fx, fy = U0 - x0, V0 - y0
    if im.ndim == 3: fx, fy = fx[..., None], fy[..., None]
    s = (im[y0, x0] * (1 - fx) + im[y0, x0 + 1] * fx) * (1 - fy) + (im[y0 + 1, x0] * (1 - fx) + im[y0 + 1, x0 + 1] * fx) * fy
    return s * (ok if im.ndim == 2 else ok[..., None])
al = sample(A) * sample(seen)
man = sum(sample(np.load(f"{him}/{name}.{g}.npy").astype(np.float32)) * GAIN[g] * k * np.array(c, np.float32) for g, (k, c) in want.items() if g in GAIN)
near = al[..., None]
pic = pic * (1 - near) + man * sample(seen)[..., None]                 # his pictures are on black: already as thin as he is at his edges
dev["write"](out, dev["u8"](dev["to_srgb"](dev["film"](pic * float(os.environ.get("EXPOSURE", "1"))))))
print("AYP laid", name, "seen %.0f%%" % (100 * seen[there].mean()))
