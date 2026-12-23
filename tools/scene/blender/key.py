"""
Takes the flat green out of a finished picture of the inn, so that the live harbour can stand in its panes:
    <blender's python> key.py <picture.png> <out.webp>
The mask comes from the picture's own green, so that the worn edges of the bars are kept; what green has run into the edge
pixels is taken out of them, and the colour of the wood is run a little way into the panes, so that no green is left for a
small copy of the picture to find. A picture with no green in it only becomes a webp. With --sea it is the grey-blue of the sea
seen through a hole, the only blue among lit wood, that is taken out.
"""
import subprocess, sys
import numpy as np

src, out = sys.argv[1:3]
w, h = map(int, subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", src]).decode().strip().split("x"))
p = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]), np.uint8).reshape(h, w, 3).astype(np.float32)
if "--sea" in sys.argv:
    # Bluer than any wood in candlelight: made flat green, and then taken out as green is. Only the largest patch, in the middle.
    blue = np.clip((p[..., 2] - p[..., 0] + 14) / 16, 0, 1) * (p[..., 2] > 34)
    y, x = np.mgrid[0:h, 0:w]; blue *= (((x / w - 0.505) / 0.14) ** 2 + ((y / h - 0.52) / 0.21) ** 2 < 1)
    # Specks and gaps are closed by the middle value of each small neighbourhood.
    for _ in range(3): blue = np.median(np.stack([np.roll(blue, d, (0, 1)) for d in ((0, 0), (0, 2), (0, -2), (2, 0), (-2, 0))]), 0)
    p = p * (1 - blue[..., None]) + np.array([5, 249, 3], np.float32) * blue[..., None]
green = p[..., 1] - np.maximum(p[..., 0], p[..., 2])
pure = np.median(p[green > 180], axis=0) if (green > 180).sum() > 1000 else None
if pure is None:
    alpha = np.ones((h, w), np.float32); rgb = p
else:
    # An open pane is all green; an edge is part green, part wood. The last few parts in a hundred each way are noise.
    a = 1 - np.clip(green / (pure[1] - max(pure[0], pure[2])), 0, 1)
    alpha = np.clip((a - 0.06) / 0.88, 0, 1)
    rgb = np.where(alpha[..., None] > 0.02, (p - (1 - alpha[..., None]) * pure) / np.maximum(alpha[..., None], 0.02), 0)
    rgb[..., 1] = np.where(alpha < 1, np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])), rgb[..., 1])
    # What shone on the wood beside a pane, for some points in from it: no greener than wood is (0.80 of its red), or, on white paint, than grey.
    near = alpha < 0.99
    for _ in range(5): near = near | np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
    rgb[..., 1] = np.where(near, np.minimum(rgb[..., 1], np.maximum(0.80 * rgb[..., 0], 0.5 * (rgb[..., 0] + rgb[..., 2]))), rgb[..., 1])
    rgb = np.clip(rgb, 0, 255)
    # The wood's colour, run into the panes from their edges.
    know = (alpha > 0.6).astype(np.float32); c = rgb * know[..., None]; k = know.copy()
    for step in (1, 2, 4, 8, 16, 32, 64, 128):
        cs, ks = c.copy(), k.copy()
        for dy, dx in ((0, step), (0, -step), (step, 0), (-step, 0)): cs += np.roll(c, (dy, dx), (0, 1)); ks += np.roll(k, (dy, dx), (0, 1))
        new = (k == 0) & (ks > 0)
        c[new] = cs[new] / ks[new][:, None]; k[new] = 1
    rgb = np.where(alpha[..., None] > 0.6, rgb, c)
    print(f"green {tuple(int(v) for v in pure)}; panes {100 * (alpha < 0.5).mean():.1f}% of the picture, edges {100 * ((alpha > 0) & (alpha < 1)).mean():.2f}%")
data = np.dstack([rgb, alpha * 255]).round().clip(0, 255).astype(np.uint8).tobytes()
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}", "-i", "-", "-c:v", "libwebp", "-quality", "93", "-compression_level", "5", out], input=data, check=True)
