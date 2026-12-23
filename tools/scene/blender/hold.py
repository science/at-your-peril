"""
Puts Mr Ashby's glass into his hands (T208, the trial of a figure): in the finished picture of him, cut out by key.py, the bowl of the glass that
stands on the finished table is opened, so that it is seen before his coat and his cuff, and behind the thumb and the hand that hold it.
    <blender's python> hold.py <ashby.webp>
The shapes are drawn by hand over that one picture (2560x1440).
"""
import subprocess
import sys

import numpy as np

f = sys.argv[1]
W, H = 2560, 1440
at = lambda ps: [(1120 + x / 3, 1000 + y / 3) for x, y in ps]  # noqa: E731  drawn on a crop three times enlarged
BOWL = at([(209, 160), (225, 146), (270, 138), (322, 136), (375, 139), (418, 146), (434, 160), (441, 205), (443, 262), (436, 310), (420, 365), (398, 415), (376, 452), (374, 470), (292, 470), (290, 452), (262, 410), (236, 355), (216, 295), (206, 230)])
# The far hand's thumb and wrist, and the near hand: these are before the glass.
HANDS = [at([(80, 200), (262, 203), (276, 240), (288, 300), (284, 335), (266, 392), (258, 424), (225, 424), (225, 600), (60, 600)]), at([(250, 600), (262, 520), (274, 478), (300, 449), (345, 420), (392, 396), (440, 376), (478, 352), (600, 340), (600, 720), (250, 720)])]


def inside(poly, x, y):
    hit = np.zeros(x.shape, bool)
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        hit ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0 + 1e-12) + x0)
    return hit


a = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgba", "-"]), np.uint8).reshape(H, W, 4).copy()
x0, y0, w, h, n = 1100, 1020, 220, 200, 4
ys, xs = np.mgrid[0:h * n, 0:w * n]
xs, ys = x0 + (xs + 0.5) / n, y0 + (ys + 0.5) / n
m = inside(BOWL, xs, ys) & ~inside(HANDS[0], xs, ys) & ~inside(HANDS[1], xs, ys)
m = m.reshape(h, n, w, n).mean((1, 3))
k = np.pad(m, 1, mode="edge")
m = (k[:-2, 1:-1] + k[2:, 1:-1] + k[1:-1, :-2] + k[1:-1, 2:] + 2 * m) / 6
part = a[y0:y0 + h, x0:x0 + w, 3]
a[y0:y0 + h, x0:x0 + w, 3] = np.round(part * (1 - m)).astype(np.uint8)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-i", "-", "-c:v", "libwebp", "-quality", "92", "-pix_fmt", "yuva420p", f], input=a.tobytes(), check=True)
