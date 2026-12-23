"""look.py -- <plate folder> <out prefix> <day|dusk|night,...> <yaw:pitch:fov,...>: what the page would show of a plate."""
import bpy, numpy as np, json, sys, os
a = sys.argv[sys.argv.index("--") + 1:]
D, out = a[0], a[1]
LOOKS = {"day": ({"sky": (1.7, (.90, .96, 1)), "sun": (4.0, (1, .86, .64)), "fire": (.25, (1, .50, .20))}, (.80, .84, .90)),
         "dusk": ({"sky": (.38, (.62, .78, 1)), "candle": (5, (1, .525, .21)), "fire": (.45, (1, .42, .14))}, (.16, .19, .27)),
         "night": ({"sky": (.02, (.55, .75, 1)), "candle": (6, (1, .525, .21)), "fire": (.50, (1, .42, .14))}, (.006, .008, .014))}
meta, lay = json.load(open(D + "/meta.json")), json.load(open(D + "/layout.json"))
def img(n):
    p = f"{D}/{n}.webp"
    i = bpy.data.images.load(p); i.colorspace_settings.name = "Non-Color"; w, h = i.size
    x = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(x); bpy.data.images.remove(i); return x.reshape(h, w, 4)[::-1, :, :3]
film = lambda x: np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
P = lay["camera"].get("pano"); W, H = 1600, 900
al = img("alpha")[..., 0]; L = {g: img(g) for g in meta["scale"]}
def sample(x, u, v):
    h, w = x.shape[:2]; X = np.clip(u * w - .5, 0, w - 1.001); Y = np.clip(v * h - .5, 0, h - 1.001); i, j = X.astype(int), Y.astype(int); f, g = X - i, Y - j
    if x.ndim == 3: f, g = f[..., None], g[..., None]
    return x[j, i] * (1 - f) * (1 - g) + x[j, i + 1] * f * (1 - g) + x[j + 1, i] * (1 - f) * g + x[j + 1, i + 1] * f * g
for vw in a[3].split(","):
    yaw, pitch, fov = map(float, vw.split(":")); 
    if P:
        t = np.tan(np.radians(fov / 2)); xs = (np.arange(W) + .5) / W * 2 - 1; ys = 1 - (np.arange(H) + .5) / H * 2
        X, Y = np.meshgrid(xs * t * W / H, ys * t); p, y = np.radians(pitch), np.radians(yaw)
        F = np.cos(p) - Y * np.sin(p); Z = np.sin(p) + Y * np.cos(p); lon = np.arctan2(X, F) + y; lat = np.arctan2(Z, np.hypot(X, F))
        lo = np.radians(P); u, v = (lon - lo[0]) / (lo[1] - lo[0]), (lo[3] - lat) / (lo[3] - lo[2])
    else: u, v = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H)
    A = sample(al, u, v)[..., None]; S = {g: sample(x, u, v) ** 2.2 * meta["scale"][g] for g, x in L.items()}
    for n in a[2].split(","):
        k, back = LOOKS[n]; c = (1 - A) * np.array(back)
        for g, (s, tint) in k.items(): c = c + S[g] * s * np.array(tint)
        o = np.ones((H, W, 4), np.float32); o[..., :3] = srgb(film(c))[..., :]; o = o[::-1]
        i = bpy.data.images.new("o", W, H); i.colorspace_settings.name = "Non-Color"; i.pixels.foreach_set(o.astype(np.float32).ravel()); i.file_format = "PNG"; i.filepath_raw = f"{out}-{n}-{yaw:g}_{pitch:g}.png"; i.save(); print("wrote", i.filepath_raw)
