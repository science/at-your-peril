"""What is seen through the captain's night glass (T286): a finished square painting becomes the round view of an old telescope upon black, the round to the left of the middle and the words' place dark at the right.
  ~/.local/opt/blender-4.5.9/4.5/python/bin/python3.11 nightglass.py <folder> <the square painting> <the new name> [x,y,wide of the part looked at, in parts of the whole: 0.5,0.5,1] [how much lighter: 1]
One treatment, the same for every picture, laid on here and never asked of the paint. Only a touch of each fault of an old glass: lines bent a little toward the rim, softer there, a thin fringe of colour at bright edges near it, the light
falling off, a faint ghost of any lamp on the other side of the middle, and the brass of the tube catching a little light at the edge. A real night glass of the time had no lens to turn the picture upright again, and showed everything upside down: that is
left out on purpose, for nobody could read it."""
import importlib.util, os, sys
import numpy as np
import OpenImageIO as oiio

spec = importlib.util.spec_from_file_location("fit", os.path.dirname(os.path.abspath(__file__)) + "/chart-fit.py"); fit = importlib.util.module_from_spec(spec); spec.loader.exec_module(fit)
W, H, CX, CY, R = 3840, 2160, 1330, 1080, 985
BENT, FRINGE, SOFT, FALL, GHOST = 0.055, 0.0055, 2.6, 0.62, 0.10


def blur(p, r):
    for _ in range(3): p = fit.box(p, r)
    return p


def ramp(a, b, x): q = np.clip((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)


def at(p, x, y):
    """The picture at places between its points."""
    h, w = p.shape; x, y = np.clip(x, 0, w - 1.001), np.clip(y, 0, h - 1.001); i, j = x.astype(int), y.astype(int); u, v = x - i, y - j
    return (p[j, i] * (1 - u) + p[j, i + 1] * u) * (1 - v) + (p[j + 1, i] * (1 - u) + p[j + 1, i + 1] * u) * v


def through(p):
    n = p.shape[0]; half = n / 2; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); X, Y = (X - CX) / R, (Y - CY) / R; q = np.hypot(X, Y); inside = q < 1.02
    soft = blur(p, max(1, round(SOFT * n / 2048))); out = np.zeros((H, W, 3), np.float32); k = np.clip(q, 0, 1.02)
    bend = (1 - BENT * k ** 2) / (1 - BENT)                                                   # magnified a little more in the middle than at the rim
    for c, f in enumerate((-FRINGE, 0.0, FRINGE)):
        s = bend * (1 + f * k ** 3) * half * 0.985; x, y = half + X * s, half + Y * s; a = ramp(0.35, 1.0, k); out[..., c] = at(p[..., c], x, y) * (1 - a) + at(soft[..., c], x, y) * a
    lum = p.max(-1); hot = blur(p * ramp(0.62, 0.95, lum)[..., None], max(2, n // 90)); s = -bend * half * 1.7          # the ghost: whatever is brightest, small, dim and across the middle
    g = np.stack([at(hot[..., c], np.clip(half + X * s, 0, n - 1), np.clip(half + Y * s, 0, n - 1)) for c in range(3)], -1) * (q < 0.58)[..., None]; out += g * np.array([0.55, 0.95, 0.75]) * GHOST * 2.2
    out *= (1 - FALL * k ** 3.2)[..., None]; edge = 1 - ramp(0.955, 1.0, q); out *= edge[..., None]
    rim = np.exp(-((q - 0.992) / 0.006) ** 2) * (0.35 + 0.65 * np.clip(-(X * 0.6 + Y * 0.8), 0, 1)) * 0.075; out += rim[..., None] * np.array([1.0, 0.72, 0.42])
    return np.where(inside[..., None], out, 0) + np.array([0.012, 0.012, 0.014])


if __name__ == "__main__":
    d, old, new = sys.argv[1:4]; assert not os.path.exists(f"{d}/{new}.png"), new + " is there already"; p = fit.read(f"{d}/{old}.png")[..., :3]; assert p.shape[0] == p.shape[1], "a square painting"
    x, y, w = map(float, (sys.argv[4] if len(sys.argv) > 4 else "0.5,0.5,1").split(",")); n = p.shape[0]; k = int(n * w); i, j = (int(min(n - k, max(0, n * c - k / 2))) for c in (x, y)); p = np.clip((p[j:j + k, i:i + k] - 0.032) / 0.968, 0, 1) ** (1 / float(sys.argv[5] if len(sys.argv) > 5 else 1))
    b = oiio.ImageBuf(oiio.ImageSpec(W, H, 3, oiio.UINT8)); b.set_pixels(oiio.ROI(), np.ascontiguousarray(np.clip(through(np.asarray(p, np.float32)), 0, 1), np.float32)); b.write(f"{d}/{new}.png"); print(new)
