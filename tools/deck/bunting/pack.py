"""Packs the blown flags for the page: each clip as its mean shape, the few shapes it is mostly made of, and how much of each there is in every picture.
  python3 pack.py <folder of .npy> <folder for bunting.bin and bunting.json>"""
import json, os, sys
import numpy as np
from blow import CLIPS, KINDS, RATE
src, out = sys.argv[1:3]
blob, clips, at = [], [], 0


def put(a, kind):
    global at
    d = a.astype(kind).tobytes()
    d += b"\0" * (-len(d) % 4)
    here, at = at, at + len(d)
    blob.append(d)
    return here


for name, (kind, wind, *_rest) in CLIPS.items():
    A = np.load(f"{src}/{name}.npy"); F, ny, nx, _ = A.shape
    X = A.reshape(F, -1); mean = X.mean(0); Y = X - mean
    U, S, V = np.linalg.svd(Y, full_matrices=False)
    # As many shapes as it takes to be right within two centimetres, as a rule.
    for n in range(4, len(S)):
        R = (U[:, :n] * S[:n]) @ V[:n]
        if np.sqrt(((Y - R) ** 2).reshape(F, -1, 3).sum(2).mean()) < 0.022: break
    top = np.abs(V[:n]).max(1, keepdims=True)
    C = U[:, :n] * S[:n] * top.T
    whole = np.abs(C).max()
    B, Q, m = np.round(V[:n] / top * 127), np.round(C / whole * 32767), np.abs(mean).max()
    M = np.round(mean / m * 32767)
    back = (Q / 32767 * whole) @ (B / 127) + M / 32767 * m
    worst = np.linalg.norm((back - X).reshape(F, -1, 3), axis=2)
    clips.append({"name": name, "kind": kind, "wind": wind, "frames": F, "rows": ny, "cols": nx, "shapes": n, "mean": put(M, "<i2"), "meanScale": round(float(m / 32767), 9),
                  "much": put(Q, "<i2"), "muchScale": round(float(whole / 32767), 9), "shape": put(B, "i1")})
    print(f"{name}: {n} shapes, off by {worst.mean() * 100:.1f} cm as a rule and {worst.max() * 100:.0f} cm at worst")
os.makedirs(out, exist_ok=True)
open(f"{out}/bunting.bin", "wb").write(b"".join(blob))
json.dump({"rate": RATE, "length": {k: v[0] for k, v in KINDS.items()}, "clips": clips}, open(f"{out}/bunting.json", "w"), indent=1)
print(f"{at / 1024:.0f} KB")
