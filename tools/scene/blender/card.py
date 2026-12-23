"""The near roofs, painted on green, made into the card that stands at the inn's window (src/harbour/near.ts): the green taken out, and none of its colour
left on the edges, and the lamps of the windows named in a file laid out in a second picture.

    blender-python -I card.py <painted.png> <out folder> [windows.json]

windows.json: [[left, top, right, bottom, when, (x, y)], ...], the glass of each window lit, in the picture's own points; `when` is how far on the dusk is as
it is lit, 0.05 to 0.95; to the right of x and below y something stands before it. The lamplight is had from the picture: the bars are the palest
thing in a window and stay dark, the curtains come next and take the light, and the glass between shows the room, brightest low down.
"""
import json, os, subprocess, sys
import numpy as np
import OpenImageIO as oiio

src, out = sys.argv[1:3]
b = oiio.ImageBuf(src); a = b.get_pixels(oiio.FLOAT)[:, :, :3]; H, W = a.shape[:2]
r, g, bl = a[..., 0], a[..., 1], a[..., 2]
over = g - np.maximum(r, bl)                       # how much greener than anything a roof is
alpha = 1.0 - np.clip((over - 0.10) / 0.62, 0, 1)
soft = alpha.copy()
# What is not joined to the sky is no hole: moss may be as green as it likes.
sky = over > 0.45; reach = np.zeros_like(sky); reach[0] = sky[0]
for _ in range(4000):
    n = reach.copy(); n[1:] |= reach[:-1]; n[:-1] |= reach[1:]; n[:, 1:] |= reach[:, :-1]; n[:, :-1] |= reach[:, 1:]; n &= sky
    if (n == reach).all(): break
    reach = n
near = reach.copy()
for _ in range(3): n = near.copy(); n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]; near = n
alpha = np.where(near, soft, 1.0)
rgb = a.copy(); lim = np.maximum(r, bl) * 1.02
rgb[..., 1] = np.where(near, np.minimum(g, lim), g)
# Beneath the clear part goes the colour of the nearest roof below, so that no edge is ringed when it is drawn small.
solid = alpha > 0.9; first = np.where(solid.any(0), solid.argmax(0), H - 1)
rows = np.arange(H)[:, None]; fill = rgb[np.minimum(first + 3, H - 1), np.arange(W)]
rgb = np.where((rows < first[None, :])[..., None] & (alpha < 0.9)[..., None], fill[None], rgb)
lamps = np.zeros((H, W, 3), np.float32)
if len(sys.argv) > 3:
    for x0, y0, x1, y1, when, *before in json.load(open(sys.argv[3])):
        p = a[y0:y1, x0:x1].mean(2); v, u = np.mgrid[0:1:(y1 - y0) * 1j, 0:1:(x1 - x0) * 1j]
        bar = np.clip((p - 0.33) / 0.10, 0, 1); room = 0.16 + 0.84 * np.exp(-(((u - 0.45) / 0.55) ** 2 + ((v - 0.78) / 0.50) ** 2))
        k = (1 - bar) * room * (0.55 + 1.6 * p)
        if before: k[max(0, before[1] - y0):, max(0, before[0] - x0):] = 0
        lamps[y0:y1, x0:x1, 0] = when; lamps[y0:y1, x0:x1, 1] = np.clip(k, 0, 1)
os.makedirs(out, exist_ok=True)
def put(name, px, n, how=("-quality", "92")):
    s = oiio.ImageSpec(W, H, n, oiio.UINT8); i = oiio.ImageBuf(s); i.set_pixels(oiio.ROI(), px.astype(np.float32)); t = f"{out}/{name}.png"; i.write(t)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", t, "-c:v", "libwebp", *how, "-compression_level", "6", f"{out}/{name}.webp"], check=True); os.remove(t)
put("inn-roofs", np.dstack([rgb, alpha]), 4)
put("inn-roofs-lamps", lamps, 3, ("-lossless", "1"))
print("clear", round(float((alpha < 0.5).mean()), 3))
