"""The free half of the nine pictures that the user sent back on 2026-12-30 (T286): what is mended without paint, and what the paint is given to finish.
  ~/.local/opt/blender-4.5.9/4.5/python/bin/python3.11 nine-mends.py <the main checkout's tools/scene/raw/jersey/painted> <which> <the new name> [a photograph]
Which:
  council-chart   the printed block at the foot of the chart is taken off: the paper is mended under each letter with the paper beside it, and hachures are drawn where the block stood
  battery-lantern the pole and its two lamps are taken out of the sky, and two lanterns stand side by side on the wall
  cutting-away    the two boats beyond are taken off the water, and one small one put far off, her oars at another point of the stroke (for the paint to finish)
  ashby-evening   his kind face of the breakfast table (breakfast-ashby-amused.b), turned level and laid over the other (for the paint to finish)
  mem-master      the sail and the sky mended where the old arm was, and the new body of the photograph laid over the old one (for the paint to finish)
Each writes a new name and paints over nothing."""
import importlib.util, math, os, sys
import numpy as np
import OpenImageIO as oiio

spec = importlib.util.spec_from_file_location("fit", os.path.dirname(os.path.abspath(__file__)) + "/chart-fit.py"); fit = importlib.util.module_from_spec(spec); spec.loader.exec_module(fit)
D, WHICH, NEW = sys.argv[1] + "/", sys.argv[2], sys.argv[3]; read = lambda n: fit.read(D + n + ".png")[..., :3]


def write(p):
    assert not os.path.exists(D + NEW + ".png"), NEW + " is there already"
    b = oiio.ImageBuf(oiio.ImageSpec(p.shape[1], p.shape[0], 3, oiio.UINT8)); b.set_pixels(oiio.ROI(), np.ascontiguousarray(np.clip(p, 0, 1), np.float32)); b.write(D + NEW + ".png"); print(NEW)


def blur(p, r):
    for _ in range(3): p = fit.box(p, r)
    return p


def within(p, m, r):
    """What the light is under a mask, by what lies about it."""
    k = (1 - m)[..., None]; return blur(p * k, r) / np.maximum(blur(np.repeat(k, 3, 2), r), 1e-4)


def poly(c, X, Y):
    m = np.zeros(X.shape, bool)
    for (x0, y0), (x1, y1) in zip(c, c[1:] + c[:1]):
        if y0 != y1: m ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
    return m.astype(float)


def grow(m, r): return np.clip(blur(m, max(1, r // 2)) * 6, 0, 1)


def healed(p, m, shift, r, own_grain=None):
    """The place under a mask filled with the light about it and the brushwork from so far to one side."""
    low = within(p, np.clip(m * 1.0, 0, 1), r); own = blur(p, max(4, r // 3)); grain = own_grain if own_grain is not None else np.roll(p / np.maximum(own, 1e-3), shift, (0, 1)); w = np.clip(blur(m, 5) * 1.0, 0, 1)[..., None]; return p * (1 - w) + low * np.clip(grain, .6, 1.6) * w


if WHICH == "council-chart":
    p = read("council-chart.b"); h, w = p.shape[:2]; Y, X = np.mgrid[0:h, 0:w].astype(float); rng = np.random.default_rng(1796)
    x1, y0, y1 = 474, 884, 1108; q = p[y0:y1, :x1].copy(); near = blur(q, 12); ink = ((near - q).mean(-1) > .035).astype(float); ink = np.clip(fit.box(ink, 2) * 9, 0, 1); ink[:, 455:] = 0
    clean = within(q, ink, 9); bare = p[902:1046, 392:462]; bare = bare / blur(bare, 9); t = np.concatenate([bare, bare[::-1]], 0); t = np.concatenate([t, t[:, ::-1]], 1); t = np.tile(t, (2, 4, 1))[:y1 - y0, :x1]; k = np.clip(fit.box(ink, 1) * 1.2, 0, 1)[..., None]; p[y0:y1, :x1] = q * (1 - k) + clean * t * k
    # The hills go on under where it stood: two spurs that run down to the foot of the sheet, the strokes straight down their sides.
    high = lambda x, y: 1.0 * np.exp(-((x - 214 - .10 * (y - 960)) / 74) ** 2) + .8 * np.exp(-((x - 20) / 60) ** 2 - ((y - 1080) / 120) ** 2) + .7 * np.exp(-((x - 400 + .16 * (y - 960)) / 52) ** 2) + .25 * np.sin(x * .021 + y * .034)
    S = 4; lay = np.zeros((290 * S, 500 * S)); top = 850
    for gy in np.arange(top, 1136, 13.6):
        for gx in np.arange(2, 484, 13.6):
            x, y = gx + rng.uniform(-5, 5), gy + rng.uniform(-5, 5); taken = p[int(min(h - 1, max(0, y))) - 7:int(y) + 8, max(0, int(x) - 7):int(x) + 8]
            if y > 1128 or x < 4 or taken.size == 0 or (blur(taken, 4).mean() - taken.mean(-1).min()) > .13: continue      # a stroke of the old ones is there already
            dx, dy = (high(x + 1, y) - high(x - 1, y)), (high(x, y + 1) - high(x, y - 1)) - .0035; n = math.hypot(dx, dy) + 1e-9; steep = min(1, n * 42)
            for _ in range(2 if steep > .85 and rng.random() < .30 else 1):
                a = math.atan2(dy, dx) + rng.normal(0, .13); l = rng.uniform(3.4, 5.4) * (.8 + .4 * steep); cx, cy = x + rng.uniform(-3, 3), y + rng.uniform(-3, 3)
                for u in np.linspace(-l, l, int(l * S * 2)): i, j = int((cy + u * math.sin(a) - top) * S), int((cx + u * math.cos(a)) * S); lay[max(0, i - 1):max(0, i + 2), max(0, j - 1):max(0, j + 3)] = 1
    lay = lay.reshape(290, S, 500, S).mean((1, 3)); a = (np.clip(lay, 0, 1) * .84)[..., None]; q = p[top:top + 290, :500]; p[top:top + 290, :500] = q * (1 - a) + q * np.array([.27, .25, .24]) * a; write(p)

if WHICH == "battery-lantern":
    p = read("battery-lantern.b.tone"); x0, y0 = 1050, 400; q = p[y0:y0 + 420, x0:x0 + 760].copy(); Y, X = np.mgrid[0:420, 0:760].astype(float); lamp = q[216:253, 341:375].copy()
    pole = grow(np.maximum(poly([(327, 70), (382, 70), (382, 257), (327, 257)], X, Y), 0), 6) * (Y < 259); glow = np.clip(1.25 - np.hypot((X - 352) / 118, (Y - 165) / 128), 0, 1) * np.clip((258 - Y) / 5, 0, 1); m = np.maximum(pole, np.clip(glow * 2, 0, 1))
    t = q[24:204, 450:740]; t = t / np.maximum(blur(t, 14), 1e-3); t = np.concatenate([t, t[:, ::-1]], 1); t = np.concatenate([t, t[::-1]], 0); t = np.tile(t, (2, 2, 1))[:420, 90:850]                # clean sky for the brushwork, and the light of the sky alone: the lit wall below must not shine up into it
    low = within(q, np.maximum(np.clip(m * 1.5, 0, 1), (Y > 246)), 60); k = np.clip(blur(m, 5), 0, 1)[..., None] * (Y < 259)[..., None]; q = q * (1 - k) + low * np.clip(t, .6, 1.6) * k; top = 262; wall = (Y > top - 2).astype(float); lit = np.zeros((420, 760, 1)); TALL, WIDE, AT = 14.5, 8.8, (344, 374)      # a third of what they first were (the user, 2026-12-30: "much too big")
    for cx in AT:
        d = np.hypot(X - cx, (Y - top + 6) * 1.05); air = .26 * np.exp(-(d / 7) ** 2) + .075 * np.exp(-(d / 24) ** 2); stone = (.20 * np.exp(-(((X - cx) / 26) ** 2 + ((Y - top) / 13) ** 2))) * wall; lit += (air * (1 - wall) + stone)[..., None]
    q = q + lit * np.array([1.0, .60, .22]) * (.55 + .45 * np.clip(q / np.maximum(blur(q, 12), 1e-3), .5, 1.8)); N = 6; sy, sx = np.mgrid[0:420 * N, 0:760 * N].astype(np.float32); sx, sy = (sx + .5) / N - .5, (sy + .5) / N - .5
    fine = lambda z: z.astype(np.float32).reshape(420, N, 760, N).mean((1, 3))[..., None]                                                   # drawn six times as fine, and brought down
    for cx in AT:
        u, v = (sx - cx) / (WIDE / 2), (top - 1 - sy) / TALL; dark = fine(((abs(u) < 1) & (v > 0) & (v < .66)) | ((v >= .66) & (v < .92) & (abs(u) < 1.18 * (1 - (v - .66) / .30))) | ((v >= .90) & (v < 1.0) & (abs(u) < .22)))
        pane = fine((abs(u) < .72) & (v > .10) & (v < .60)); q = q * (1 - dark) + np.array([.055, .040, .028]) * dark; f = fine(np.exp(-((u / .45) ** 2 + ((v - .32) / .18) ** 2))); q = q * (1 - pane) + np.clip(np.array([.93, .60, .22]) + f * np.array([.12, .30, .40]), 0, 1) * pane
    p[y0:y0 + 420, x0:x0 + 760] = q; write(p)

if WHICH == "cutting-away":
    p = read("cutting-away.b.tone"); H, W = p.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(float); far = p[525:830, 2030:2430].copy()
    left = poly([(0, 640), (1640, 640), (1640, 940), (1300, 1040), (560, 1270), (0, 1270)], X, Y); right = poly([(1560, 500), (2920, 500), (2920, 850), (1560, 850)], X, Y) * (1 - poly([(1560, 850), (1690, 870), (1700, 830), (2110, 850), (2110, 900), (1560, 900)], X, Y)); keep = 1 - poly([(560, 1290), (1600, 985), (1700, 850), (2100, 835), (2230, 1010), (3000, 1190), (3840, 1700), (3840, 2160), (0, 2160), (0, 1900)], X, Y)
    t = p[480:1150, 2960:3810]; t = t / np.maximum(blur(t, 40), 1e-3); t = np.concatenate([t, t[:, ::-1]], 1); t = np.concatenate([t, t[::-1]], 0); grain = np.tile(t, (2, 3, 1))[:H, 500:500 + W]      # open water, laid side by side with its own reflection
    q = healed(p, np.clip(blur(np.maximum(left, right), 12), 0, 1) * keep, None, 120, grain)
    k = .40; h, w = far.shape[:2]; x0, y0 = 2640, 330; Yb, Xb = np.mgrid[0:int(h * k), 0:int(w * k)].astype(float); small = fit.between(blur(far, 1), Xb / k, Yb / k); u, v = Xb / k, Yb / k; hull = poly([(48, 60), (90, 20), (130, 12), (180, 10), (240, 40), (300, 70), (330, 90), (345, 180), (330, 270), (300, 292), (90, 285), (50, 200), (36, 130)], u, v)
    a = np.clip(blur(hull, 2), 0, 1)[..., None]; s = q[y0:y0 + int(h * k), x0:x0 + int(w * k)]; q[y0:y0 + int(h * k), x0:x0 + int(w * k)] = s * (1 - a) + small * .62 * a
    for s_ in (-1, 1):                                                             # her oars out of the water, forward for the next stroke
        for i in range(3):
            a0 = np.array([x0 + 78 + s_ * 50, y0 + 44 + i * 13.0]); a1 = a0 + np.array([s_ * (150 - i * 6), -26 + i * 5.0]); d = (a1 - a0) / np.linalg.norm(a1 - a0); t = (X - a0[0]) * d[0] + (Y - a0[1]) * d[1]; off = abs(-(X - a0[0]) * d[1] + (Y - a0[1]) * d[0]); L = np.linalg.norm(a1 - a0); o = (np.clip(2.4 - off, 0, 1) * (t > 0) * (t < L) + np.clip(4.6 - off, 0, 1) * (t > L - 26) * (t < L)).clip(0, 1)[..., None]; q = q * (1 - .8 * o) + np.array([.13, .10, .075]) * .8 * o
    write(q)

if WHICH == "ashby-evening":
    p, g = read("ashby-evening.b"), read("breakfast-ashby-amused.b"); H, W = p.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(float); e = lambda x, y: np.array([x, y], float)
    a0, a1 = e(350 + 273 / 1.1667, 334 / 1.1667), e(350 + 466 / 1.1667, 316 / 1.1667); to = e(716, 338); k = 137 / np.linalg.norm(a1 - a0); turn = math.atan2(*(a1 - a0)[::-1]); mid = (a0 + a1) / 2; c, s = math.cos(turn), math.sin(turn); dx, dy = (X - to[0]) / k, (Y - to[1]) / k; sx, sy = mid[0] + c * dx - s * dy, mid[1] + s * dx + c * dy
    head = fit.between(g, sx, sy); u, v = X - to[0], Y - to[1]; m = poly([(-100, -205), (-40, -240), (40, -243), (110, -205), (158, -120), (172, -20), (168, 60), (140, 120), (100, 190), (60, 236), (-50, 236), (-100, 195), (-142, 110), (-172, 60), (-180, -10), (-165, -110)], u, v); m = np.clip(blur(m, 4), 0, 1)[..., None]
    body = blur(p, 26); k_ = np.array([.86, .80, .74]); shade = (1 - .50 * np.clip((u + 10) / 170, 0, 1))[..., None]; write(p * (1 - m) + head * k_ * shade * m)

if WHICH == "mem-master":
    p = read("mem-master.b"); H, W = p.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(float); f = fit.read(sys.argv[4]); k, x0, y0 = [float(v) for v in os.environ.get("PUT", "1.8,-130,-434").split(",")]
    old = poly([(1130, 40), (1300, 0), (1460, 60), (1450, 300), (1340, 450), (1250, 640), (1130, 830), (900, 700), (940, 440), (1090, 300)], X, Y); old = np.maximum(old, poly([(520, 200), (780, 190), (980, 330), (980, 640), (540, 640)], X, Y)); q = healed(p, np.clip(blur(old, 10), 0, 1), None, 70, np.ones_like(p))
    v = fit.between(f, (X - x0) / k, (Y - y0) / k); out = ((X - x0) / k < 0) | ((Y - y0) / k < 0) | ((X - x0) / k > f.shape[1] - 2) | ((Y - y0) / k > f.shape[0] - 2); a = np.where(out, 0, np.clip(blur((v.max(-1) > .012).astype(float), 1) * 1.6 - .5, 0, 1))[..., None]; q = q * (1 - a) + v[..., :3] * .75 * a; foot = np.clip((Y - 1235) / 160, 0, 1)[..., None]; write(q * (1 - foot * .85) + p * foot * .85)

if WHICH == "cutting-away-oars":      # the paint bent her oars and lost one: they and the water they lie on are as they were; the man in the bow, the far boat and the open water are the paint's
    p, o = read("cutting-away.c"), read("cutting-away.one"); H, W = p.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(float); s = 2.4
    m = np.maximum(poly([(s * x, s * y) for x, y in [(722, 424), (640, 415), (300, 478), (60, 600), (60, 800), (440, 800), (700, 720), (1060, 720), (1600, 780), (1600, 640), (1300, 470), (950, 412), (890, 424), (880, 470), (740, 470)]], X, Y), 0); m = np.clip(blur(m, 14), 0, 1)[..., None]; near = blur(p, 90) / np.maximum(blur(o, 90), 1e-3); write(p * (1 - m) + o * np.clip(near, .8, 1.25) * m)

if WHICH == "battery-away-tackle":      # the near gun without its two side tackles, seen end on (part.py's `battery-away.b.tackle`); the ring-bolts of the breeching went with them, and are laid back
    p, t = read("battery-away.b"), read("battery-away.b.tackle"); x0, y0, w, h = 0, 1136, 1536, 1024; Y, X = np.mgrid[0:h, 0:w].astype(float); q = p[y0:y0 + h, x0:x0 + w]
    m = np.clip((Y - 24) / 30, 0, 1) * np.clip((w - 24 - X) / 30, 0, 1)
    for cx, cy, rx, ry, dx, dy in ((325, 362, 38, 38, 0, 0), (1287, 199, 25, 32, -8, 28)):      # the further one is set down on to the end of its rope
        k = np.clip(blur((((X - cx - dx) / rx) ** 2 + ((Y - cy - dy) / ry) ** 2 < 1).astype(float), 2), 0, 1)[..., None]; t[:h, :w] = t[:h, :w] * (1 - k) + np.roll(q, (dy, dx), (0, 1)) * k
    p[y0:y0 + h, x0:x0 + w] = q * (1 - m[..., None]) + t[:h, :w] * m[..., None]; write(p)

if WHICH == "cutting-shore":                                                       # the inside of the one lit window: the man a plain shadow, and the lantern behind him in the room (the user: "less distinct and visible as he is part of a much bigger scene")
    p = read("cutting-shore.f"); x0, y0, w, h, N = 900, 862, 100, 130, 6; q = p[y0:y0 + h, x0:x0 + w].copy(); Y, X = np.mgrid[0:h * N, 0:w * N]; X, Y = (X + .5) / N + x0, (Y + .5) / N + y0; fine = lambda z: z.reshape(h, N, w, N).mean((1, 3))[..., None]
    lx, ly = 961, 940; d = np.hypot((X - lx) / 1.0, (Y - ly) / 1.15); glow = .07 + .34 * np.exp(-(d / 13) ** 2) + .44 * np.exp(-(d / 36) ** 2); room = np.concatenate([fine(np.clip(glow, 0, 1) ** e * k) for e, k in ((1, .86), (1.25, .54), (1.7, .22))], 2)
    lamp = fine((abs(X - lx) < 4.2) & (abs(Y - ly) < 5.5)); room = room * (1 - lamp) + np.array([.92, .62, .26]) * lamp; cap = fine((abs(X - lx) < 5.4 * np.clip((Y - ly + 12) / 6, 0, 1)) & (Y < ly - 5) & (Y > ly - 11.5)); foot = fine((abs(X - lx) < 5) & (abs(Y - ly - 6.5) < 1.2)); room = room * (1 - np.maximum(cap, foot)) + .10 * np.array([1, .6, .3]) * np.maximum(cap, foot); room = blur(room, 1)
    u, v = X - 935 - .10 * (930 - Y), Y - 915; head = (np.hypot(u / 7.6, (v - 1) / 10.2) < 1) | (np.hypot((u + .8) / 8.6, (v + 3.0) / 8.2) < 1); neck = (abs(u + 1) < 4.6) & (v > 3) & (v < 18)      # he leans a little to the light, one shoulder lower
    u = X - 933; low = v - .11 * u; side = np.clip((abs(u) - 4) / 15, 0, 1); body = (abs(u) < 18.5 + np.clip(v - 24, 0, 30) * .10) & (low > 13.0 + 6.0 * side ** 1.3 + 7 * np.clip(side - .75, 0, 1) / .25)
    man = np.clip(blur(np.repeat(fine((head | neck | body).astype(float)), 3, 2), 1), 0, 1); edge = np.clip(man - np.roll(man, -2, 1), 0, 1); room = room * (1 - man) + np.array([.060, .038, .024]) * man + edge * np.array([.30, .16, .05])
    bars = fine(((abs(X - 948.2) < 1.3) | (abs(Y - 904.6) < 1.2)).astype(float)); room = room * (1 - .82 * bars) + np.array([.10, .065, .04]) * .82 * bars; g = p[y0 + 150:y0 + 150 + h, x0:x0 + w]; room = room * np.clip(g / np.maximum(blur(g, 6), 1e-3), .7, 1.35) ** .5
    m = fine(((X > 908.6) & (X < 990.6) & (Y > 871.5) & (Y < 982)).astype(float)); p[y0:y0 + h, x0:x0 + w] = q * (1 - m) + room * m; write(p)

if WHICH == "cutting-far":                                                         # the same window far up in the town: the casement open, a dim wall lit by a lamp out of sight at the right, and the man a shadow against it
    p = read("cutting-shore.k"); x0, y0, w, h, N = 986, 756, 74, 90, 8; q = p[y0:y0 + h, x0:x0 + w].copy(); Y, X = np.mgrid[0:h * N, 0:w * N]; X, Y = (X + .5) / N + x0, (Y + .5) / N + y0; fine = lambda z: z.reshape(h, N, w, N).mean((1, 3))[..., None]
    glow = .20 + .36 * np.exp(-(np.hypot(X - 1056, (Y - 808) / 1.2) / 34) ** 2); roof = 781 - .10 * (X - 996); glow = glow * np.where(Y < roof, .62, 1.0) * np.where(abs(Y - roof + 5) < 1.6, .55, 1.0)      # the ceiling and a beam in it
    room = blur(np.concatenate([fine(np.clip(glow, 0, 1) ** e * k) for e, k in ((1, .90), (1.18, .60), (1.5, .30))], 2), 1); u, v = X - 1010.5 - .16 * (800 - Y), Y - 796; head = (np.hypot(u / 4.1, (v - .6) / 6.0) < 1) | (np.hypot((u + .4) / 4.7, (v + 1.6) / 4.9) < 1); neck = (abs(u + .5) < 2.5) & (v > 2) & (v < 11)
    u = X - 1008.6; low = v - .20 * u; side = np.clip((abs(u) - 2) / 9.5, 0, 1); body = (abs(u) < 11.6 + np.clip(v - 14, 0, 30) * .06) & (low > 7.6 + 3.4 * side ** 1.3 + 4.5 * np.clip(side - .75, 0, 1) / .25); stroke = lambda c, d, t0, t1: (lambda t: np.hypot(X - c[0] - (d[0] - c[0]) * t, Y - c[1] - (d[1] - c[1]) * t) < t0 + (t1 - t0) * t)(np.clip(((X - c[0]) * (d[0] - c[0]) + (Y - c[1]) * (d[1] - c[1])) / ((d[0] - c[0]) ** 2 + (d[1] - c[1]) ** 2), 0, 1)); arm = stroke((1017.5, 808), (1026.5, 820), 3.0, 2.4) | stroke((1026.5, 820), (1028.5, 836), 2.4, 2.0)      # he leans on the sill with one arm
    man = blur(np.repeat(fine((head | neck | body | arm).astype(float)), 3, 2), 1); room = room * (1 - man) + np.array([.055, .036, .024]) * man
    m = fine(((X > 997) & (X < 1048) & (Y > 766.5) & (Y < 836)).astype(float)); p[y0:y0 + h, x0:x0 + w] = q * (1 - m) + room * m; write(p)
