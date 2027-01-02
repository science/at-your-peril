"""
The faults of the captain's spyglass by day, laid over a finished picture whose round is painted already (docs/design/night-pictures.md, "A ship in the glass, at her true size"). They are the kinds the night glass
has (night-glass/glass.frag), made right for daylight; every picture seen by day gets the same ones, for it is the same glass, and only the trembling of the air is its own.
  python3 day-glass.py <picture.png> <out, a new name> [seed of the air]
- soft toward the rim, and sharp in the middle, where the thing looked at is held;
- a little colour toward the rim: the red of a thing falls farther out than its blue;
- the light falling off unevenly, more at the lower right, as when the eye is not quite in its place;
- a thin veil, for bright things light the inside of the tube;
- a little dust on the glass, out of focus, none of it near the middle or on the line of the sea;
- the air unsteady low over the sea: what stands on the horizon trembles by a pixel or so.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter



def soft(v, s):
    """Softened by a bell of so many pixels; the edges go round to the other side, where there is only the dark."""
    for axis, w in enumerate(s if isinstance(s, tuple) else (s, s)):
        n = int(3 * w + 1); g = np.exp(-0.5 * (np.arange(-n, n + 1) / w) ** 2); g /= g.sum(); v = sum(np.roll(v, i - n, axis) * np.float32(h) for i, h in enumerate(g))
    return v


def at(v, y, x):
    """The picture between its points."""
    y, x = np.clip(y, 0, v.shape[0] - 1.001), np.clip(x, 0, v.shape[1] - 1.001); i, j = y.astype(int), x.astype(int); t, u = y - i, x - j
    return (v[i, j] * (1 - u) + v[i, j + 1] * u) * (1 - t) + (v[i + 1, j] * (1 - u) + v[i + 1, j + 1] * u) * t


src, out = sys.argv[1:3]; seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
assert not os.path.exists(out), out + " is there already"
CX, CY, R, HORIZON = 1336, 1079, 1026, 1154                # the round as it is painted, and the line of the sea
a = (np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255) ** 2.2
H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); px, py = (x - CX) / R, (y - CY) / R; q = np.hypot(px, py); k = np.minimum(q, 1.06)

# the air: small slow waves of the picture, strongest at the horizon, and a fine tremble right on it
r = np.random.default_rng(seed); wob = lambda s: (lambda n: n / n.std())(soft(r.standard_normal((H // 4, W // 4)).astype(np.float32), s))
up = lambda n: np.asarray(Image.fromarray(n).resize((W, H), Image.BICUBIC))
low = np.exp(-((y - HORIZON) / 60) ** 2); dx = up(wob((3, 5))) * (0.35 + 0.55 * low); dy = up(wob((6, 5))) * (0.30 + 0.45 * low)

# the colour and the softness, each growing toward the rim
f = 0.0062 * k ** 1.8
chan = [at(a[..., c], CY + (y - CY) * (1 - s * f) + dy, CX + (x - CX) * (1 - s * f) + dx) for c, s in ((0, 1.0), (1, 0.0), (2, -1.2))]
b = np.stack(chan, -1); sig = (0.75, 2.0, 4.0, 7.5); lay = [soft(b, s) for s in sig]; want = np.clip(0.75 + 6.2 * k ** 2.6, sig[0], sig[-1]); c = lay[0].copy()
for i in range(3):
    t = np.clip((want - sig[i]) / (sig[i + 1] - sig[i]), 0, 1)[..., None]; c = np.where((want >= sig[i])[..., None], lay[i] * (1 - t) + lay[i + 1] * t, c)
inside = np.clip((1.03 - q) / 0.05, 0, 1)[..., None]
veil = soft(a[::8, ::8], 16); veil = np.stack([up(veil[..., n]) for n in range(3)], -1); c = c * (1 - 0.10 * inside) + veil * 0.13 * inside

# dust: none of it on the line of the sea, where it would be taken for a sail; and no scratch, which looked like something in the sky
d = Image.new("L", (W, H), 0); g = ImageDraw.Draw(d); m = np.random.default_rng(1796)
for (u, v, w, h) in ((-0.46, -0.52, 15, 120), (0.33, -0.61, 9, 105), (0.58, -0.17, 20, 75), (-0.70, 0.27, 10, 90), (0.17, 0.55, 13, 95), (-0.30, 0.63, 22, 60), (0.66, 0.40, 8, 110), (-0.15, -0.79, 7, 120)):
    e = m.uniform(0.75, 1.25); g.ellipse((CX + u * R - w * e, CY + v * R - w / e, CX + u * R + w * e, CY + v * R + w / e), fill=h)
d = np.asarray(d.filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
c = c * (1 - 0.55 * d[..., None] * inside)

# the light falling off, and the shadow of an eye not quite in its place
s = lambda lo, hi, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - lo) / (hi - lo), 0, 1))
e = (1 - 0.50 * s(0.55, 1.04, q)) * (1 - 0.50 * s(0.86, 1.36, np.hypot(px + 0.26, py + 0.20))); c = c * (1 - inside * (1 - e[..., None]))
c = np.clip(c, 0, 1) ** (1 / 2.2) + (r.standard_normal((H, W, 1)).astype(np.float32) * 0.004) * inside
whole = np.clip((1.065 - q) / 0.03, 0, 1)[..., None]        # outside the round nothing is changed
Image.fromarray((np.clip(c * whole + (a ** (1 / 2.2)) * (1 - whole), 0, 1) * 255 + 0.5).astype("uint8")).save(out)
