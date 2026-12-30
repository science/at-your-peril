"""Finds how the printed sheet lies in a photograph of it on a table: where any latitude and longitude falls in the picture, and the engraved rose laid in the place of the plain one.   T286, item 12
  PY=~/.local/opt/blender-4.5.9/4.5/python/bin/python3.11
  $PY chart-fit.py <photograph.png> <the sheet that was photographed.png> [out.png <the sheet with the engraved rose.png>]
  $PY chart-fit.py <photograph.png> <the sheet that was photographed.png> ink <out.png> <the sheet with the engraved rose.png>        the sheet alone as it lies there, ink on white: for INK= of chart-back.py, where the photograph's own ink is drowned by the sun
Prints where the pilot's pool lies (src/coast/pilots-bay.ts: PILOTS_ORIGIN and PILOTS_POOL) in a picture 3840 wide. With `out`, writes the photograph with the new rose in it: give that to chart-back.py in the photograph's place.
The first guess is four places read by eye off the photograph (START); from there every patch of soundings and coast is matched against the sheet, so the answer is good to a fifth of a pixel or so, which it prints.
The sheets are chartsheet.ts's (1180 by 1000 of its own units, whatever their size): raw/jersey/chart/bay-2.png is the one in the photographs of 2026-12-28."""
import os, sys
import numpy as np
import OpenImageIO as oiio

UNITS = (1180, 1000)
# In the sheet's units, and in a picture 1900 wide: the neat line's corners (top right, top left, bottom right), and the beginning of the title.
START = {"breakfast-chart": ([(1158, 23.4), (22, 23.4), (1158, 976.6), (68, 906.6)], [(1364, 147), (352, 219), (1646, 1034), (290, 1066)]),
         # A ring of rock off Brehat, the coast's westernmost corner below it, an island south of that, the end of the coast at the right, Cape Frehel, and a crossing of the graticule on the top line.
         "dauvergne-chart": ([(148.9, 192), (201.4, 497.3), (384.9, 619.7), (1136.4, 651.7), (1040, 568), (995, 23.4)], [(258.6, 758), (212.1, 958.5), (366.1, 1048.8), (1168.6, 1030), (1058, 968), (962, 637)])}
BAY = {"south": 48.49, "north": 48.955, "west": -3.075, "east": -2.235}       # chartsheet.ts's BAY, and its pad
PAD = 22
POOL = (48.599 + 550 / 1852 / 60, -2.53)      # PILOTS_ORIGIN, and PILOTS_POOL 550 m north of it
PAPER = np.array([0xEF, 0xE4, 0xC4]) / 255
OLD, NEW = (1068, 886.6, 52, 20), (1082, 913.6, 54, 19)      # the roses: the middle, the outermost ring, and what stands above it


def read(f, w=0, h=0):
    b = oiio.ImageBuf(f)
    if w: b = oiio.ImageBufAlgo.resize(b, filtername="lanczos3", roi=oiio.ROI(0, w, 0, h, 0, 1, 0, 3))
    return np.clip(b.get_pixels(oiio.FLOAT)[..., :3], 0, 1)


def onsheet(lat, lon):
    """A place in the sheet's units: tools/deck/src/chart.ts, local(), fit() and toScreen()."""
    w, h = UNITS; la, lo = (BAY["south"] + BAY["north"]) / 2, (BAY["west"] + BAY["east"]) / 2; c = np.cos(np.radians(la))
    ppm = min((w - 2 * PAD) / (2 * (BAY["east"] - lo) * 60 * c), (h - 2 * PAD) / (2 * (BAY["north"] - la) * 60))
    return w / 2 + (lon - lo) * 60 * c * ppm, h / 2 - (lat - la) * 60 * ppm, ppm


def solve(a, b):
    r = []
    for (x, y), (u, v) in zip(a, b): r += [[x, y, 1, 0, 0, 0, -u * x, -u * y, -u], [0, 0, 0, x, y, 1, -v * x, -v * y, -v]]
    m = np.linalg.svd(np.array(r, float))[2][-1].reshape(3, 3); return m / m[2, 2]


def through(m, p): q = np.c_[p, np.ones(len(p))] @ m.T; return q[:, :2] / q[:, 2:]


def between(im, x, y):
    """The picture's value at points that fall between its own."""
    x0 = np.clip(np.floor(x).astype(int), 0, im.shape[1] - 2); y0 = np.clip(np.floor(y).astype(int), 0, im.shape[0] - 2); fx, fy = np.clip(x - x0, 0, 1), np.clip(y - y0, 0, 1)
    if im.ndim == 3: fx, fy = fx[..., None], fy[..., None]
    return (im[y0, x0] * (1 - fx) + im[y0, x0 + 1] * fx) * (1 - fy) + (im[y0 + 1, x0] * (1 - fx) + im[y0 + 1, x0 + 1] * fx) * fy


def box(p, r):
    for ax in (0, 1):
        pad = [(0, 0)] * p.ndim; pad[ax] = (r + 1, r); c = np.cumsum(np.pad(p, pad, mode="edge"), ax); n = p.shape[ax]
        p = (np.take(c, range(2 * r + 1, 2 * r + 1 + n), ax) - np.take(c, range(n), ax)) / (2 * r + 1)
    return p


def fit(photo, sheet, start):
    """From the sheet's units to a picture 1900 wide; and what is left over at each patch, for the paper is not quite flat."""
    W, H = 1900, 1069; ink = lambda p: np.clip(1 - p / np.maximum(box(p, 8), .05), 0, .5); s = 2048 / UNITS[0]
    pi, sh = ink(read(photo, W, H).mean(-1)), read(sheet, 2048, round(UNITS[1] * s)).mean(-1); m = solve(*start); y, x = np.mgrid[0:H, 0:W]; n = 48
    for turn in range(5):
        q = through(np.linalg.inv(m), np.c_[x.ravel(), y.ravel()]) * s; ok = ((q > 2) & (q < np.array(sh.shape[::-1]) - 3)).all(1); wi = ink(np.where(ok, between(sh, q[:, 0], q[:, 1]), .9).reshape(H, W)); ok = ok.reshape(H, W); a, b, r = [], [], 16 if turn < 2 else 7
        for cy in range(n + r, H - n - r, 50):
            for cx in range(n + r, W - n - r, 50):
                t = wi[cy - n:cy + n, cx - n:cx + n]
                if (t > .15).sum() < 60 or not ok[cy - n:cy + n, cx - n:cx + n].all(): continue
                sc = np.zeros((2 * r + 1, 2 * r + 1)); tz = t - t.mean()
                for dy in range(-r, r + 1):
                    for dx in range(-r, r + 1):
                        u = pi[cy - n + dy:cy + n + dy, cx - n + dx:cx + n + dx]; uz = u - u.mean(); sc[dy + r, dx + r] = (tz * uz).sum() / np.sqrt((tz ** 2).sum() * (uz ** 2).sum() + 1e-9)
                j, i = np.unravel_index(sc.argmax(), sc.shape)
                if sc[j, i] < .45 or j in (0, 2 * r) or i in (0, 2 * r): continue
                top = lambda l, c, g: (l - g) / (2 * (l - 2 * c + g)) if l - 2 * c + g else 0
                a.append((cx, cy)); b.append((cx + i - r + top(sc[j, i - 1], sc[j, i], sc[j, i + 1]), cy + j - r + top(sc[j - 1, i], sc[j, i], sc[j + 1, i])))
        assert len(a) > 20, "the first guess is too far off: only %d patches matched" % len(a)
        src, b = through(np.linalg.inv(m), np.array(a, float)), np.array(b); keep = np.ones(len(src), bool)
        for _ in range(6): m = solve(src[keep], b[keep]); e = np.hypot(*(through(m, src) - b).T); keep = e < max(1.5, 2.5 * np.median(e))
    print("fitted by %d patches; half of them within %.2f and nine in ten within %.2f of a point, in a picture 1900 wide" % (len(e), *np.percentile(e, [50, 90])))
    return m, src[keep], (b - through(m, src))[keep]


def where(m, src, left, x, y):
    """A place of the sheet's units in the picture 1900 wide, with what the six nearest patches say the paper does there."""
    near = np.hypot(*(src - (x, y)).T).argsort()[:6]; return through(m, np.array([(x, y)], float))[0] + left[near].mean(0)


if __name__ == "__main__":
    photo, sheet = sys.argv[1:3]; m, src, left = fit(photo, sheet, START[os.path.basename(photo).split(".")[0]]); x, y, ppm = onsheet(*POOL)
    p, e = where(m, src, left, x, y) * 3840 / 1900, where(m, src, left, x + ppm, y) * 3840 / 1900; print("the pool: %.1f, %.1f in a picture 3840 wide, where a mile is %.0f points and the pool itself %.0f across" % (*p, np.hypot(*(e - p)), np.hypot(*(e - p)) * 240 / 1852))
    if len(sys.argv) > 5:
        out, rose = sys.argv[4:6]; assert not os.path.exists(out), out + " is there already"
        w, h = 2048, 1152; yy, xx = np.mgrid[0:h, 0:w] * 1900 / w; at = through(m, src); far = np.zeros((h, w, 2)); weight = np.full((h, w, 1), 1e-3)
        for (px, py), d in zip(at, left): g = np.exp(-((xx - px) ** 2 + (yy - py) ** 2) / (2 * 45 ** 2))[..., None]; far += g * d; weight += g       # what the paper does near each patch
        p = np.stack([xx, yy], -1) - far / weight; q = through(np.linalg.inv(m), p.reshape(-1, 2)); big = read(rose); k = big.shape[1] / UNITS[0]; big = box(big, 2)
        on = ((q > 0) & (q < UNITS)).all(1).reshape(h, w); i = np.where(on[..., None], between(big, q[:, 0].reshape(h, w) * k, q[:, 1].reshape(h, w) * k) / PAPER, 1)
        b = oiio.ImageBuf(oiio.ImageSpec(w, h, 3, oiio.UINT8)); b.set_pixels(oiio.ROI(), np.ascontiguousarray(np.clip(i, 0, 1), np.float32)); b.write(out); print(out)
    elif len(sys.argv) > 4:
        out, rose = sys.argv[3:5]; assert not os.path.exists(out), out + " is there already"
        a = read(photo, 3840, 2160); h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]; q = through(np.linalg.inv(m), np.c_[xx.ravel(), yy.ravel()] * 1900 / 3840); u, v = q[:, 0].reshape(h, w), q[:, 1].reshape(h, w)
        mask = np.zeros((h, w))
        for cx, cy, r, up in (OLD, NEW): mask = np.maximum(mask, np.maximum((np.hypot(u - cx, v - cy) < r + 4), (abs(u - cx) < 14) & (v < cy) & (v > cy - r - up)))
        mask = np.clip(box(mask.astype(float), 3), 0, 1)[..., None]; big = read(rose); k = big.shape[1] / UNITS[0]; big = box(big, 1); new = between(big, u * k, v * k) / PAPER
        def most(p, r, f):
            for ax in (0, 1):
                for _ in range(r):
                    e = np.pad(p, [(1, 1) if i == ax else (0, 0) for i in range(3)], mode="edge"); n = p.shape[ax]; p = f(p, f(np.take(e, range(n), ax), np.take(e, range(2, n + 2), ax)))
            return p
        y0, y1, x0, x1 = [int(t) for t in (np.where(mask.any((1, 2)))[0][0] - 60, np.where(mask.any((1, 2)))[0][-1] + 60, np.where(mask.any((0, 2)))[0][0] - 60, np.where(mask.any((0, 2)))[0][-1] + 60)]
        cut = a[y0:y1, x0:x1]; bare = box(most(most(cut, 16, np.maximum), 16, np.minimum), 4)       # the paper with the old rose taken out: thin dark things closed over
        a[y0:y1, x0:x1] = cut * (1 - mask[y0:y1, x0:x1]) + bare * np.clip(new[y0:y1, x0:x1], 0, 1) * mask[y0:y1, x0:x1]
        b = oiio.ImageBuf(oiio.ImageSpec(w, h, 3, oiio.UINT8)); b.set_pixels(oiio.ROI(), np.ascontiguousarray(np.clip(a, 0, 1), np.float32)); b.write(out); print(out)
