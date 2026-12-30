"""Lays the game's own sheet over a painted chart that did NOT keep the photograph's drawing, where chart-back.py cannot help: how the sheet lies is told by places read off the painting itself.   T286, part C
The paint's ink is taken out of its paper; the paper, the sun and shadow upon it, and everything lying on the sheet stay the paint's. It costs nothing, and paints over nothing.
  ~/.local/opt/blender-4.5.9/4.5/python/bin/python3.11 chart-lay.py <painting.png> <sheet.png> <out.png> [show]        show: the outlines and the places drawn on it, to look at before believing them
It knows breakfast-after only: another painting needs its own PLACES, LIES and THICK. council-chart did not need it, for the paint kept the drawing of pilotsheet.ts to the line."""
import importlib.util, os, sys
import numpy as np
import OpenImageIO as oiio

spec = importlib.util.spec_from_file_location("fit", os.path.dirname(os.path.abspath(__file__)) + "/chart-fit.py"); fit = importlib.util.module_from_spec(spec); spec.loader.exec_module(fit)
painting, sheet, out = sys.argv[1:4]; show = len(sys.argv) > 4; name = os.path.basename(painting).split(".")[0]; assert not os.path.exists(out), out + " is there already"
# (a place on the sheet, in its units of 1180 by 1000) -> (where it is in the painting, 3840 wide); then what lies on the sheet, by its corners or as an ellipse (middle, half width, half height, tilt); then broad black of the paint's that is no fine line.
PLACES = {"breakfast-after": [((22, 976.6), (641, 1754)), ((1158, 976.6), (2499, 1867)), ((22, 23.4), (1266, 1247)), ((1158, 23.4), (2385, 1285)), ((1068, 886.6), (2331, 1783)), ((1120, 886.6), (2420, 1783)), ((1016, 886.6), (2242, 1783)), ((1068, 938.6), (2337, 1835)),
                              ((997, 740), (2212, 1654)), ((68, 931), (766, 1722)), ((720, 740), (1811, 1622)), ((815, 660), (1962, 1579)), ((590, 976.6), (1530, 1812))]}
LIES = {"breakfast-after": ["o 1346 1331 147 53 2", "o 2228 1370 173 71 4", "o 1076 1570 205 92 -4", "1520,1224 1624,1224 1624,1254 1652,1254 1652,1312 1620,1316 1620,1334 1530,1334", "1960,1236 2062,1236 2062,1264 2090,1264 2090,1316 2056,1320 2050,1340 1966,1340",
                            "1630,1200 1650,1200 1690,1262 1700,1200 1920,1200 1920,1282 1848,1318 1850,1388 1690,1388 1690,1326 1656,1296", "1764,1454 1880,1378 1895,1366 1918,1370 1920,1396 1850,1486 1826,1486 1868,1412 1790,1466", "2296,1480 2320,1466 2444,1466 2456,1492 2520,1510 2500,1590 2452,1596 2446,1630 2310,1632",
                            "880,1640 1200,1430 1260,1490 1000,1650 930,1690 895,1684", "500,1500 1150,1380 1168,1396 1120,1480 890,1548 500,1580"]}
THICK = {"breakfast-after": ["2300,1720 2366,1720 2366,1820 2300,1820", "745,1660 1200,1700 1200,1790 745,1745"]}
b = fit.read(painting); H, W = b.shape[:2]; k = 3840 / W; Y, X = np.mgrid[0:H, 0:W] * k


def inside(told):
    if told[0] == "o":
        cx, cy, rx, ry, tilt = [float(v) for v in told[2:].split()]; t = np.radians(tilt); return (((X - cx) * np.cos(t) + (Y - cy) * np.sin(t)) / rx) ** 2 + (((Y - cy) * np.cos(t) - (X - cx) * np.sin(t)) / ry) ** 2 < 1
    c = [tuple(float(v) for v in q.split(",")) for q in told.split()]; m = np.zeros((H, W), bool)
    for (x0, y0), (x1, y1) in zip(c, c[1:] + c[:1]):
        if y0 != y1: m ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
    return m


def most(p, r, f):
    for ax in (0, 1):
        for _ in range(r): e = np.pad(p, [(1, 1) if i == ax else (0, 0) for i in range(p.ndim)], mode="edge"); n = p.shape[ax]; p = f(p, f(np.take(e, range(n), ax), np.take(e, range(2, n + 2), ax)))
    return p


def bare(p, r): return fit.box(most(most(p, r, np.maximum), r, np.minimum), 3)      # thin dark things closed over


units, seen = (np.array([p[i] for p in PLACES[name]], float) for i in (0, 1)); m = fit.solve(units, seen); left = seen - fit.through(m, units); print("left over at each place:", np.round(np.hypot(*left.T), 1))
q = np.stack([X, Y], -1); at = fit.through(m, units); far, weight = np.zeros((H, W, 2)), np.full((H, W, 1), .15)
for (px, py), d in zip(at, left): g = np.exp(-((X - px) ** 2 + (Y - py) ** 2) / (2 * 190 ** 2))[..., None]; far += g * d; weight += g      # the paper is not flat, nor the paint's drawing true: near each place it is moved to it
u = fit.through(np.linalg.inv(m), (q - far / weight).reshape(-1, 2)); u, v = u[:, 0].reshape(H, W), u[:, 1].reshape(H, W); on = (u > 8) & (u < 1172) & (v > 8) & (v < 994)
for told in LIES[name]: on &= ~inside(told)
on = np.clip(fit.box(on.astype(float), 2) * 1.6 - .5, 0, 1)[..., None]
if show: b[..., 0] = np.maximum(b[..., 0], on[..., 0] * .9)
else:
    paper = bare(b, 4); thick = np.zeros((H, W))
    for told in THICK.get(name, []): thick = np.maximum(thick, inside(told))
    thick = fit.box(thick.astype(float), 3)[..., None]; paper = paper * (1 - thick) + bare(b, 12) * thick
    old = np.clip((1 - b.mean(-1) / np.maximum(paper.mean(-1), .05) - .035) / .07, 0, 1); old = np.clip(fit.box(most(old, 1, np.maximum), 1) + thick[..., 0], 0, 1)[..., None]; paper = b * (1 - old) + paper * old      # only where the paint had ink: the brushwork of the bare paper stays
    big = fit.read(sheet); s = big.shape[1] / fit.UNITS[0]; near = 2 if s > 2.6 else 1; ink = np.clip(fit.between(fit.box(big, near), u * s, v * s).mean(-1) / fit.PAPER.mean(), 0, 1)[..., None]; ink = np.clip(1 - (1 - ink) * 1.35, 0, 1)
    b = b * (1 - on) + paper * (np.array([.24, .18, .13]) * (1 - ink) + ink) * on
o = oiio.ImageBuf(oiio.ImageSpec(W, H, 3, oiio.UINT8)); o.set_pixels(oiio.ROI(), np.ascontiguousarray(np.clip(b, 0, 1), np.float32)); o.write(out); print(out)
