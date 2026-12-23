"""
Lays a patch rendered by --crop into plates that are already made, where only a small thing in them has changed:
  <blender's python> patch.py <developed patch> <its layout.json> <x0,y0> <plate> [<plate> ...] [--drop letter]
The patch's edges are blended into the plate over 24 points. Its lights are brought to the plate's own scale; depth and ids are set in whole.
"""
import json
import os
import subprocess
import sys

import numpy as np

args = sys.argv[1:]
drop = args.pop(args.index("--drop") + 1).split(",") if "--drop" in args else []
args = [a for a in args if a != "--drop"]
src, layout, at, plates = args[0], json.load(open(args[1])), tuple(int(v) for v in args[2].split(",")), args[3:]


def read(f, fmt="rgb24"):
    w, h = map(int, subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip().split(","))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", fmt, "-"], capture_output=True, check=True).stdout
    n = 1 if fmt == "gray" else 3
    return np.frombuffer(raw, np.uint8).reshape(h, w, n).copy()


def write(f, a, *how):
    fmt = "gray" if a.shape[2] == 1 else "rgb24"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", fmt, "-s", f"{a.shape[1]}x{a.shape[0]}", "-i", "-", *how, f], input=a.tobytes(), check=True)


pm = json.load(open(os.path.join(src, "meta.json")))
for plate in plates:
    m = json.load(open(os.path.join(plate, "meta.json")))
    k = m["size"][0]
    for g in pm["scale"]:
        was, new = read(os.path.join(plate, g + ".webp")), read(os.path.join(src, g + ".png"))
        s, (h, w) = was.shape[1] / k, new.shape[:2]
        assert s == 1, "a plate at half size is not patched"
        x, y = at
        old = (was[y:y + h, x:x + w] / 255.0) ** 2.2 * m["scale"][g]
        lit = (new / 255.0) ** 2.2 * pm["scale"][g]
        yy, xx = np.mgrid[0:h, 0:w]
        f = np.clip(np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / 24.0, 0, 1)[..., None]
        f = f * f * (3 - 2 * f)
        rim = f[..., 0] < 0.5
        print(os.path.basename(plate), g, "light at the rim, patch over plate:", (lit[rim].mean() / old[rim].mean()).round(3))
        was[y:y + h, x:x + w] = np.clip(np.round((np.maximum(0, old * (1 - f) + lit * f) / m["scale"][g]) ** (1 / 2.2) * 255), 0, 255)
        write(os.path.join(plate, g + ".webp"), was, "-c:v", "libwebp", "-quality", "93", "-compression_level", "6")
    for n in ("depth", "ids"):
        was, new = read(os.path.join(plate, n + ".png")), read(os.path.join(src, n + ".png"))
        d = round(k / was.shape[1])
        assert at[0] % d == 0 and at[1] % d == 0
        x, y = at[0] // d, at[1] // d
        was[y:y + new.shape[0], x:x + new.shape[1]] = new
        write(os.path.join(plate, n + ".png"), was[..., :1] if n == "ids" else was)
    L = json.load(open(os.path.join(plate, "layout.json")))
    for d in drop:
        L["papers"].pop(d, None)
    # A number means what it meant in the plate: those of the patch are its own, and must be the same.
    L["papers"].update({a: p for a, p in layout["papers"].items() if a not in L["papers"]})
    clash = {a: n for a, n in layout["ids"].items() if n in L["ids"].values() and L["ids"].get(a) != n and not any(L["ids"].get(d) == n for d in drop)}
    print(os.path.basename(plate), "ids that differ:", clash)
    for d in drop:
        L["ids"].pop(d, None)
    L["ids"].update({a: n for a, n in layout["ids"].items() if n not in L["ids"].values()})
    json.dump(L, open(os.path.join(plate, "layout.json"), "w"))
