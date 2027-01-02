"""
The ship of blender/hulldown.py farther off than she was photographed, without the camera: she is the same drawing, smaller by the distance, and sunk by what more of her the horizon hides (src/core/horizon.ts's rule).
  python3 hulldown-farther.py <ship.png> <miles it was made for> <out.png, a new name> <miles off> [eye, m]
Then hulldown-lay.py sets her on the painted sea as before.
"""
import math
import os
import sys

import numpy as np
from PIL import Image

src, was, out, now = sys.argv[1], float(sys.argv[2]), sys.argv[3], float(sys.argv[4]); eye = float(sys.argv[5]) if len(sys.argv) > 5 else 2.7
assert now >= was and not os.path.exists(out), "farther and not nearer, and under a new name"
TIMES, FIELD, ACROSS, HORIZON = 4, 7.5, 2040, 666          # as hulldown.py has them; her horizon in ship.png
hidden = lambda n: max(0.0, n / 2.08 - math.sqrt(eye)) ** 2
pixels = lambda n: math.degrees(1 / (n * 1852.0)) / FIELD * ACROSS
k = was / now; cut = HORIZON - (hidden(now) - hidden(was)) * pixels(was) * TIMES
a = np.asarray(Image.open(src).convert("RGBA")).astype(np.float32) / 255; a[..., :3] *= a[..., 3:]; H, W = a.shape[:2]
n = np.stack([np.asarray(Image.fromarray(a[..., c]).transform((W, H), Image.AFFINE, (1 / k, 0, W / 2 - W / 2 / k, 0, 1 / k, cut - HORIZON / k), Image.BICUBIC)) for c in range(4)], -1).clip(0, 1)
n[HORIZON:] = 0; n[..., :3] = np.where(n[..., 3:] > 1e-3, n[..., :3] / np.maximum(n[..., 3:], 1e-3), 0)
Image.fromarray((n.clip(0, 1) * 255 + 0.5).astype("uint8")).save(out); print(f"{now} miles off: the sea hides {hidden(now):.1f} m of her, and a metre of her is {pixels(now):.2f} pixels of {ACROSS}")
