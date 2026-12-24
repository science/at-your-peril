"""Makes the page's pictures of a man from those of sitting.py: one webp for each light, cut out, and `look.png`, all of them tried over a room's own picture.
  blender -b --factory-startup -P sat.py -- <folder of .exr> <folder for the arrays>
  blender -b --factory-startup -P sat.py -- --page <folder of the arrays> <the page's folder> <eye x,y,z> <looked at x,y,z> <angle> <how far off>
The first makes arrays of them, which lay.py tries in a room and whose edges it cuts by what stands before him; the second makes of those what the page shows
(../src/flagship/man.ts): a webp for each light and one for his outline, and sheet.json. WHO=Carrow puts his complexion right (complexion.py; COLLAR=0.23, how far down his collar is)."""
import glob, json, os, subprocess, sys
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import complexion

args = sys.argv[sys.argv.index("--") + 1:]


def write(a, f):      # a picture of these bytes, and by way of a png a webp of it
    size = int(os.environ.get("HIGH", "1440"))
    im = bpy.data.images.new("w", a.shape[1], a.shape[0]); im.colorspace_settings.name = "Non-Color"; im.file_format = "PNG"
    im.pixels.foreach_set(np.concatenate([a, np.ones((*a.shape[:2], 1))], -1)[::-1].astype(np.float32).ravel()); im.filepath_raw = f + ".png"; im.save(); bpy.data.images.remove(im)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f + ".png", "-vf", f"scale=-2:{size}:flags=area", "-c:v", "libwebp", "-quality", os.environ.get("Q", "90"), "-compression_level", "5", f + ".webp"], check=True); os.remove(f + ".png")


def lights_of(d, look, kind): return [k for k in ("sky", "sun", "lamp", "candle", "fire") if os.path.exists(f"{d}/{look}.{k}.{kind}")]


if args[0] == "--page":
    src, dst, eye, at, fov, far = args[1:7]; os.makedirs(dst, exist_ok=True)
    looks = sorted(os.path.basename(f)[:-len(".alpha.npy")] for f in glob.glob(src + "/*.alpha.npy"))
    if os.environ.get("ONLY"): looks = [l for l in looks if l in os.environ["ONLY"].split(",")]
    scale = {}
    for k in lights_of(src, looks[0], "npy"): scale[k] = float(max(np.percentile(np.load(f"{src}/{l}.{k}.npy").astype(np.float32), 99.95) for l in looks))
    for l in looks:
        alpha = np.load(f"{src}/{l}.alpha.npy").astype(np.float32); seen = np.load(f"{src}/{l.split('-')[0]}.before.npy").astype(np.float32)
        if seen.shape != alpha.shape:
            j, i = (np.arange(n) * m // n for n, m in zip(alpha.shape, seen.shape)); seen = seen[j][:, i]
        write(np.repeat((alpha * seen)[..., None], 3, -1), f"{dst}/{l}.alpha")
        for k in scale: write(np.clip(complexion.put_right(np.load(f"{src}/{l}.{k}.npy").astype(np.float32), os.environ.get("WHO"), float(os.environ.get("COLLAR", "0"))) * seen[..., None] / scale[k], 0, 1) ** (1 / 2.2), f"{dst}/{l}.{k}")
    for k, v in (x.split(":") for x in os.environ.get("LIFT", "").split(",") if x): scale[k] *= float(v)      # LIFT=lamp:2.6 has the page show that light so much stronger on him
    n = lambda s: [float(x) for x in s.split(",")]
    high = int(os.environ.get("HIGH", "1440"))
    json.dump(dict(size=[alpha.shape[1] * high // alpha.shape[0], high], scale=scale, eye=n(eye), at=n(at), fov=float(fov), far=float(far), looks=looks), open(dst + "/sheet.json", "w"))
    print("AYP", len(looks), "looks", scale); sys.exit()

src, dst = args[:2]
os.makedirs(dst, exist_ok=True)


def read(f):
    im = bpy.data.images.load(f); im.colorspace_settings.name = "Non-Color"
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy(); bpy.data.images.remove(im)
    return a


for f in sorted(glob.glob(src + "/*.away.exr")):
    name = os.path.basename(f)[:-len(".away.exr")]
    away = read(f)[..., :3].mean(-1)
    alpha = np.clip(1 - away / np.percentile(away, 99), 0, 1)
    print("AYP", name, away.shape, "away", away.min(), np.percentile(away, 99), "he is %.0f%% of it" % (100 * alpha.mean()))
    for k in lights_of(src, name, "exr"):
        c = read(f"{src}/{name}.{k}.exr")[..., :3]
        print("AYP  ", k, "mean where he is %.4f, brightest %.3f" % (c[alpha > 0.5].mean(), np.percentile(c, 99.8)))
        np.save(f"{dst}/{name}.{k}.npy", c.astype(np.float16))
    np.save(f"{dst}/{name}.alpha.npy", alpha.astype(np.float16))
