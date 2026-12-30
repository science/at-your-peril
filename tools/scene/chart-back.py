"""Lays the photograph's own ink (coast, soundings, lettering) back over a painted chart, where the paint has made figures of its own: the paint's ink is taken out of its paper, and the photograph's put in.
The paper, the light, and everything lying on the chart stay the paint's. For a picture seen from above whose painting keeps the photograph's drawing to a pixel or two. It costs nothing, and paints over nothing: the third name is new.
  ~/.local/opt/blender-4.5.9/4.5/python/bin/python3.11 chart-back.py <photograph.png> <painting.png> <out.png> [mask.png]
What lies on the chart is told in LIES by the photograph's own name, for a machine cannot tell pewter from paper."""
import os, sys
import numpy as np
import OpenImageIO as oiio
photo, paint, out = sys.argv[1:4]
# In a picture 1900 wide: a plate is an ellipse (centre, half its width, half its height, its tilt in degrees), a ring of coffee the same with its breadth, anything else its corners.
LIES = {"breakfast-chart": ["o 505 416 129 104 -14", "o 420 871 156 146 -20", "o 1286 331 124 101 14", "838,205 950,205 952,250 968,330 970,424 838,424 838,380 795,370 745,328 750,306 800,316 838,336", "945,236 1026,216 1026,236 950,258",
                            "1006,222 1028,222 1028,290 1004,290", "960,310 1028,272 1028,292 962,330", "648,250 746,250 746,280 778,282 778,312 746,332 742,364 655,364", "1052,213 1146,213 1146,243 1170,243 1170,280 1142,290 1140,327 1058,327",
                            "1442,628 1470,602 1540,600 1568,628 1568,700 1550,727 1480,729 1446,712", "o 1147 491 50 44 0 9", "1008,388 1034,388 1030,556 1010,556 1012,440 960,558 942,556", "0,606 366,540 402,735 330,745 285,790 262,850 228,884 0,962"]}
assert not os.path.exists(out), out + " is there already"


def read(f, w=0, h=0):
    b = oiio.ImageBuf(f)
    if w and (b.spec().width, b.spec().height) != (w, h): b = oiio.ImageBufAlgo.resize(b, filtername="lanczos3", roi=oiio.ROI(0, w, 0, h, 0, 1, 0, 3))
    return np.clip(b.get_pixels(oiio.FLOAT)[..., :3], 0, 1)


def write(f, p):
    p = p if p.ndim == 3 else p[..., None]
    b = oiio.ImageBuf(oiio.ImageSpec(p.shape[1], p.shape[0], p.shape[2], oiio.UINT8)); b.set_pixels(oiio.ROI(), np.ascontiguousarray(np.clip(p, 0, 1), np.float32)); b.write(f)


def most(p, r, f=np.maximum):
    """The greatest (or the least) within r pixels, each way."""
    for axis in (0, 1):
        q, done = p, 0
        while done < r:
            step = min(done + 1, r - done) if done else 1; pad = [(0, 0)] * p.ndim; pad[axis] = (step, step); e = np.pad(q, pad, mode="edge"); n = p.shape[axis]
            q = f(q, f(np.take(e, range(0, n), axis), np.take(e, range(2 * step, n + 2 * step), axis))); done += step
        p = q
    return p


def soft(p, r):
    """Blurred: three boxes of r pixels each way."""
    for axis in (0, 1) * 3:
        pad = [(0, 0)] * p.ndim; pad[axis] = (r + 1, r); c = np.cumsum(np.pad(p, pad, mode="edge").astype(np.float64), axis); n = p.shape[axis]
        p = ((np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis) - np.take(c, range(0, n), axis)) / (2 * r + 1)).astype(np.float32)
    return p


def paper(p, r=12): return soft(most(most(p, r), r, np.minimum), 2)      # the sheet with no ink on it: thin dark things closed over


b = read(paint); h, w = b.shape[:2]; a = read(photo, w, h); pa, pb = paper(a), paper(b); r, g, bl = pa[..., 0], pa[..., 1], pa[..., 2]
sheet = ((r > .40) & (g > .40) & (bl < .93 * g) & (abs(r - g) < .045) & (bl > .60 * g)).astype(np.float32)      # the photograph's chart is a pale yellow, and nothing else in it is
sheet = most(most(sheet, 40), 40 + 14, np.minimum); sheet = most(sheet, 14)      # what is thickly written over is sheet too
y, x = np.mgrid[0:h, 0:w].astype(np.float32) * (1900 / w)
for thing in LIES.get(os.path.basename(photo)[:-4], []):
    if thing[0] == "o":
        cx, cy, rx, ry, tilt, *ring = [float(v) for v in thing[2:].split()]; t = np.radians(tilt); u, v = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), (y - cy) * np.cos(t) - (x - cx) * np.sin(t)
        inside = (u / rx) ** 2 + (v / ry) ** 2 < 1
        if ring: inside &= (u / (rx - ring[0])) ** 2 + (v / (ry - ring[0])) ** 2 > 1
    else:
        c = [tuple(float(v) for v in q.split(",")) for q in thing.split()]; inside = np.zeros((h, w), bool)
        for (x0, y0), (x1, y1) in zip(c, c[1:] + c[:1]):
            if y0 != y1: inside ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    sheet[inside] = 0
m = soft(sheet, 2)[..., None]
if len(sys.argv) > 4: write(sys.argv[4], m)
ink = np.clip(a.mean(-1) / np.maximum(pa.mean(-1), .05), 0, 1)[..., None]                     # 1 is bare paper
old = soft(most(np.clip((1 - b.mean(-1) / np.maximum(pb.mean(-1), .05) - .08) / .10, 0, 1), 2), 1)[..., None]      # where the paint has ink of its own
new = (b * (1 - old) + pb * old) * (np.array([.13, .11, .10]) * (1 - ink) + ink)
write(out, b * (1 - m) + new * m); print("the chart laid back over %d in a hundred of the picture" % round(100 * float(m.mean())))
