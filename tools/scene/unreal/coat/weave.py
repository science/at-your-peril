"""Draws the cloths' own surfaces for the studio, each a tile that meets itself: superfine wool (nap over a hidden weave), linen (threads), and
gilt a little scratched. Height becomes a normal map (Unreal's way up); shade is a grey that varies the colour. blender -b -P weave.py -- <folder>"""
import sys
import bpy
import numpy as np

out, N = sys.argv[sys.argv.index("--") + 1], 1024
rng = np.random.default_rng(1796)
f = np.fft.fftfreq(N) * N
fx, fy = np.meshgrid(f, f)


def noise(lo, hi, way=None, tight=1.0):
    """Noise with its grain between lo and hi waves to the tile; `way` (radians) lays it along a line."""
    r = np.hypot(fx, fy)
    keep = np.exp(-((r - (lo + hi) / 2) / ((hi - lo) / 2 + 1)) ** 2)
    if way is not None: keep = keep * np.exp(-((fx * np.cos(way) + fy * np.sin(way)) / (tight * (hi - lo) / 6)) ** 2)
    a = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * keep).real
    return a / a.std()


def save(name, rgb):
    im = bpy.data.images.new(name, N, N, alpha=False)
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.dstack([rgb, np.ones((N, N))]).astype(np.float32).ravel())
    im.filepath_raw, im.file_format = f"{out}/{name}.png", "PNG"
    im.save()


def cloth(name, height, shade, deep):
    dx, dy = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * deep, (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * deep
    n = np.dstack([-dx, dy, np.ones((N, N))]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    save(f"T_{name}_N", n * 0.5 + 0.5)
    save(f"T_{name}_S", np.repeat(np.clip(shade, 0, 1)[..., None], 3, axis=2))


y, x = np.mgrid[0:N, 0:N] / N * 2 * np.pi
nap = sum(noise(60, 260, w, 1.2) for w in np.linspace(0.2, 1.1, 5)) / 2.2
twill = np.sin(96 * (x + y)) * 0.25
cloth("wool", nap * 0.8 + twill + noise(2, 9) * 0.25, 0.60 + 0.05 * nap + 0.012 * noise(2, 7) + 0.03 * noise(200, 420), 0.22)
cloth("kersey", nap * 0.8 + twill + noise(2, 9) * 0.02, 0.60 + 0.05 * nap + 0.03 * noise(200, 420), 0.22)     # fine and even: the other has lumps, near to
T = 120                                                             # threads to the tile
thick = 1 + 0.25 * noise(1, 30, 0.0, 0.5)
warp, weft = np.abs(np.sin(T * x / 2 + 0.25 * noise(2, 20))), np.abs(np.sin(T * y / 2 + 0.25 * noise(2, 20)))
over = np.sin(T * x / 2) * np.sin(T * y / 2) > 0
linen = np.where(over, warp * thick, weft * thick.T)
cloth("linen", linen + noise(3, 12) * 0.35, 0.66 + 0.10 * (linen - 0.6) + 0.03 * noise(3, 14), 0.45)
cloth("gilt", noise(3, 14) * 0.5 + noise(80, 300, 0.7, 0.5) * 0.10, 0.62 + 0.10 * noise(4, 20) + 0.05 * noise(80, 300), 0.30)
print("AYP woven", flush=True)
