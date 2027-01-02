"""
The far ship of blender/hulldown.py set on the horizon of the sea as it was painted, at the size the camera gave her and no other (docs/design/night-pictures.md, `m3-frigate`): the paint is asked for an empty
sea, because it would make a ship of thirty pixels as large as it liked.
  python3 hulldown-lay.py <the painted field> <ship.png> <out, a new name> <how much of her comes through the air, 0 to 1> [lower by, pixels]
The circle of the glass is 2040 across with its middle 1350 from the left, as the layout has it. Her light and shade are kept, in the cool grey of distance; the far sea is lost a little in the haze.
"""
import os
import sys

import numpy as np
from PIL import Image

field, ship, out, k, low = *sys.argv[1:4], float(sys.argv[4]), float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
assert not os.path.exists(out), out + " is there already"
CX, HORIZON = 1350, 166.5                                # her middle; her horizon in ship.png at the picture's own size
a = np.asarray(Image.open(field).convert("RGB")).astype(float)


def edge(x):
    """Where the painted sky ends, about this column: the steepest fall of light near where the camera had it."""
    c = np.convolve(a[1140:1166, x - 20:x + 20].mean(axis=(1, 2)), np.ones(3) / 3, "same"); return 1144 + int(np.argmax((c[:-3] - c[3:])[2:-3]))


xs = np.arange(380, 2330, 30); ys = np.array([edge(x) for x in xs], float)
for _ in range(6):
    line = np.polyfit(xs, ys, 1); off = np.abs(np.polyval(line, xs) - ys); keep = off <= max(1.5, np.median(off) * 2); xs, ys = xs[keep], ys[keep]
line = np.polyval(line, np.arange(a.shape[1])); h = line[CX]
fade = 0.42 * np.exp(-np.arange(46) / 13.0)[:, None]
for x in range(340, 2380):
    y = int(round(line[x])); a[y - 1:y + 45, x] = a[y - 1:y + 45, x] * (1 - fade) + a[y - 12:y - 3, x - 6:x + 7].mean((0, 1)) * fade

n = np.asarray(Image.open(ship)).astype(float) / 255; n[..., :3] *= n[..., 3:]; top = h + low - HORIZON; y0 = int(np.floor(top)); n = np.roll(n, int(round((top - y0) * 4)), axis=0)
H, W = n.shape[0] // 4, n.shape[1] // 4; n = n.reshape(H, 4, W, 4, 4).mean((1, 3)); al = n[..., 3:]; col = n[..., :3] / np.maximum(al, 1e-3); x0 = CX - W // 2
al = al * np.clip(line[x0:x0 + W][None, :] + low / 2 - np.arange(y0, y0 + H)[:, None], 0, 1)[..., None]
tone = np.clip(np.array([88, 92, 104]) + (col - 0.50) * np.array([240, 205, 160]), 0, 255); a[y0:y0 + H, x0:x0 + W] = a[y0:y0 + H, x0:x0 + W] * (1 - al * k) + tone * al * k
r, c = (np.where(al[..., 0].max(i) > 0.15)[0] for i in (1, 0)); print(f"the horizon is at {h:.1f}; she is {r[-1] - r[0] + 1} high and {c[-1] - c[0] + 1} wide")
Image.fromarray(np.clip(a + 0.5, 0, 255).astype("uint8")).save(out)
