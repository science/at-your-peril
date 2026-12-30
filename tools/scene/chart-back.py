"""Lays the photograph's own ink (coast, soundings, lettering) back over a painted chart, where the paint has made figures of its own: the paint's ink is taken out of its paper, and the photograph's put in.
The paper, the light, and everything lying on the chart stay the paint's. For a picture seen from above whose painting keeps the photograph's drawing to a pixel or two. It costs nothing, and paints over nothing: the third name is new.
  ~/.local/opt/blender-4.5.9/4.5/python/bin/python3.11 chart-back.py <photograph.png> <painting.png> <out.png> [mask.png]        OVER=<mask.png>: what lies over the chart in the painting alone, white (a hand).   INK=<ink.png>: the sheet as chart-fit.py lays it, used in the place of the photograph's own ink
NEAR=<pixels>, with INK: how far from the true ink the paint's own is looked for (7), and more where the painting has slipped.
What lies on the chart is told in LIES by the photograph's own name, for a machine cannot tell pewter from paper."""
import os, sys
import numpy as np
import OpenImageIO as oiio
photo, paint, out = sys.argv[1:4]
# In a picture 1900 wide: a plate is an ellipse (centre, half its width, half its height, its tilt in degrees), a ring of coffee the same with its breadth, anything else its corners.
LIES = {"breakfast-chart": ["o 505 416 129 104 -14", "o 420 871 156 146 -20", "o 1286 331 124 101 14", "838,205 950,205 952,250 968,330 970,424 838,424 838,380 795,370 745,328 750,306 800,316 838,336", "945,236 1026,216 1026,236 950,258",
                            "1006,222 1028,222 1028,290 1004,290", "960,310 1028,272 1028,292 962,330", "648,250 746,250 746,280 778,282 778,312 746,332 742,364 655,364", "1052,213 1146,213 1146,243 1170,243 1170,280 1142,290 1140,327 1058,327",
                            "1442,628 1470,602 1540,600 1568,628 1568,700 1550,727 1480,729 1446,712", "o 1147 491 50 44 0 9", "1008,388 1034,388 1030,556 1010,556 1012,440 960,558 942,556", "0,606 366,540 402,735 330,745 285,790 262,850 228,884 0,962"]}
LIES["dauvergne-chart"] = ["0,885 165,832 290,788 330,790 340,835 205,892 0,978", "848,778 868,784 870,830 842,924 826,922 846,836 780,924 766,918", "768,924 796,881 840,863 858,821 889,846 872,881 835,924 829,914 846,877 815,887",
                           "170,620 262,650 258,676 222,672 188,712 160,712", "1062,600 1112,580 1118,668 1094,664 1086,634 1062,640"]      # and the two curled corners, where the sheet stands up and the paint's own lines are right
LIES["battery-chart"] = ["o 416 353 65 45 0", "418,335 416,296 453,117 472,117 469,190 438,324"]      # the inkwell on its corner, and the quill
LIES["cutting-chart"] = ["o 655 971 80 86 0"]      # the lead weight
# Where the chart itself is, when it lies in sun and in shadow and cannot be told by its colour.
SHEET = {"cutting-chart": "588,-6 1906,-6 1906,1003 1565,1030 1341,1053 1207,1073 570,1073 577,782 580,447",
         "battery-chart": "349,319 626,284 782,243 1006,187 1185,143 1238,116 1274,156 1419,248 1587,376 1744,477 1844,515 1884,521 1855,562 1788,607 1676,665 1565,715 1341,814 1118,911 1006,959 894,1000 782,1034 693,1048 610,1049 586,1003 637,961 434,617 386,436",
         "dauvergne-chart": "180,630 215,652 265,660 500,652 800,637 1000,630 1060,612 1096,590 1108,680 1163,870 1220,1070 0,1070 0,900 66,870 158,712"}
SHEET["council-both"] = "212,938 580,934 815,942 1000,934 1200,930 1290,914 1374,1069 32,1069"
LIES["council-both"] = ["60,960 120,890 215,890 222,960 205,985 165,1002 60,1002", "590,860 720,870 770,900 782,962 771,1012 755,1012 744,985 734,1010 722,1010 722,994 690,1014 655,1014 610,962", "1040,980 1066,900 1100,860 1190,870 1192,990 1160,1026 1090,1026"]
SHEET["council-table"] = "364,696 520,704 700,702 900,702 1100,692 1216,686 1294,836 1398,1010 1408,1030 1392,1047 1300,1055 1150,1062 1000,1069 110,1069 78,1060 172,952 300,790"
LIES["council-table"] = ["505,690 660,690 660,752 646,762 634,762 626,744 616,760 604,760 598,752 566,762 520,722", "836,690 960,690 960,770 850,772 838,748", "0,780 345,815 345,942 180,950 0,975"]
# Where the compass rose is, in the photograph and in the paint (an ellipse, as above): its black is broader than any figure's, and its paper is looked for further off.
ROSE = {"breakfast-chart": "1510 948 92 88 0", "council-table": "1297 1006 66 36 0"}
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


def ellipse(told):
    cx, cy, rx, ry, tilt, *ring = [float(v) for v in told.split()]; t = np.radians(tilt); u, v = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), (y - cy) * np.cos(t) - (x - cx) * np.sin(t)
    inside = (u / rx) ** 2 + (v / ry) ** 2 < 1
    return inside & ((u / (rx - ring[0])) ** 2 + (v / (ry - ring[0])) ** 2 > 1) if ring else inside


def corners(told):
    c = [tuple(float(v) for v in q.split(",")) for q in told.split()]; inside = np.zeros((h, w), bool)
    for (x0, y0), (x1, y1) in zip(c, c[1:] + c[:1]):
        if y0 != y1: inside ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return inside


b = read(paint); h, w = b.shape[:2]; a = read(photo, w, h); y, x = np.mgrid[0:h, 0:w].astype(np.float32) * (1900 / w); of = os.path.basename(photo).split(".")[0]; pa, pb = paper(a), paper(b)
over = read(os.environ["OVER"], w, h)[..., 0] if os.environ.get("OVER") else None


def far(p, r=34):
    """The paper under broad black: looked for further off, and then brought down to what the bare places between are, for the brightest point within reach is brighter than the paper."""
    q = paper(p, r); bare = (p.mean(-1) > .86 * q.mean(-1)).astype(np.float32)[..., None]; return q * soft(p * bare + 1e-4 * q, 24) / soft(q * bare + 1e-4 * q, 24)


if over is not None: near = soft(most(over, 110), 30)[..., None]; pb = pb * (1 - near) + paper(b, 4) * near      # close by a hand its shadow is no ink
if of in ROSE: near = soft(ellipse(ROSE[of]).astype(np.float32), 4)[..., None]; pa, pb = pa * (1 - near) + far(a) * near, pb * (1 - near) + far(b) * near
r, g, bl = pa[..., 0], pa[..., 1], pa[..., 2]
sheet = ((r > .40) & (g > .40) & (bl < .93 * g) & (abs(r - g) < .045) & (bl > .60 * g)).astype(np.float32)      # the photograph's chart is a pale yellow, and nothing else in it is
sheet = most(most(sheet, 40), 40 + 14, np.minimum); sheet = most(sheet, 14)      # what is thickly written over is sheet too
if of in SHEET: sheet = corners(SHEET[of]).astype(np.float32)
for thing in LIES.get(of, []):
    inside = ellipse(thing[2:]) if thing[0] == "o" else corners(thing)
    sheet[inside] = 0
if over is not None: sheet *= 1 - over
m = soft(sheet, 2)[..., None]
if len(sys.argv) > 4: write(sys.argv[4], m)
ink = np.clip(a.mean(-1) / np.maximum(pa.mean(-1), .05), 0, 1)[..., None]                     # 1 is bare paper
if os.environ.get("INK"): ink = .15 + .85 * read(os.environ["INK"], w, h).mean(-1)[..., None]; pb = paper(b, 5)      # the paint's bars of shadow are narrow: its paper is looked for close by, and its ink only near the true ink, so that shadow and brushwork stay
old = soft(most(np.clip((1 - b.mean(-1) / np.maximum(pb.mean(-1), .05) - .08) / .10, 0, 1), 2), 1)[..., None]      # where the paint has ink of its own
if os.environ.get("INK"): old = old * soft(most((ink[..., 0] < .8).astype(np.float32), int(os.environ.get("NEAR", 7))), 2)[..., None]
new = (b * (1 - old) + pb * old) * (np.array([.13, .11, .10]) * (1 - ink) + ink)
write(out, b * (1 - m) + new * m); print("the chart laid back over %d in a hundred of the picture" % round(100 * float(m.mean())))
