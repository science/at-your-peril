"""Flags blown in earnest, for the deck view: bunting as a net of threads (extended position-based dynamics, small steps), pushed by the air's
pressure on each patch of it and dragged along by its friction, in a wind with eddies in it that travel down the flag.

The wind of each clip comes round again after its period, and so, once it has forgotten how it was hung, does the cloth: the last period of the
run is the loop, and what is left of the difference at the join is spread over the whole of it.

  python3 blow.py <out folder> <clip> [...]      or `all`, each in a process of its own
Metres, seconds; the staff at x = 0, the fly toward +x with the wind, z up from the head of the hoist, y across. Kept as <clip>.npy
(frames, rows down the hoist, columns along the fly, 3)."""
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np

RATE = 15                                                           # pictures a second kept
# kind; the wind in m/s; how far gusts take it (share); the eddies' strength (share); the period in seconds
CLIPS = {
    "ensign-calm": ("ensign", 0.5, 0.9, 0.9, 16), "ensign-light": ("ensign", 2.9, 0.45, 0.40, 16), "ensign-gusts": ("ensign", 5.2, 0.55, 0.32, 20),
    "ensign-breeze": ("ensign", 8.5, 0.16, 0.24, 12), "ensign-strong": ("ensign", 15.0, 0.14, 0.20, 10),
    "pennant-calm": ("pennant", 0.6, 0.9, 0.9, 16), "pennant-light": ("pennant", 2.9, 0.45, 0.40, 16), "pennant-gusts": ("pennant", 5.2, 0.55, 0.32, 20),
    "pennant-breeze": ("pennant", 8.5, 0.16, 0.24, 12), "pennant-strong": ("pennant", 15.0, 0.14, 0.20, 10),
}
KINDS = {  # length, hoist, squares along, squares down, how much narrower the fly is
    "ensign": (4.0, 2.0, 40, 20, 0.0), "pennant": (9.0, 0.42, 90, 3, 0.8)}
WEIGHT, AIR, G = 0.17, 1.22, 9.81                                   # wool bunting, sewn (kg/m2, ESTIMATE); air (kg/m3)


class Eddies:
    """The wind at a place and time: a mean that rises and falls, and waves of cross-wind of many lengths going down it, all periodic."""
    def __init__(self, v, gust, rough, period, seed):
        r = np.random.default_rng(seed)
        self.v, self.w = v, 2 * np.pi / period
        k = np.arange(1, 7)
        self.gk, self.ga, self.gp = k, gust * r.uniform(0.5, 1, 6) / k ** 0.8, r.uniform(0, 6.3, 6)
        self.ga *= gust / max(1e-9, np.abs(self.ga).sum())
        self.sa, self.sp = 0.16 * r.uniform(0.4, 1, 6) / k, r.uniform(0, 6.3, 6)       # the wind's own veering (radians)
        n = 26
        lam = np.geomspace(0.55, 7.0, n)                            # eddies from half a metre to seven
        self.kx, self.kz = 2 * np.pi / lam, r.normal(0, 0.55, n) * 2 * np.pi / lam
        speed = 0.72 * max(v, 0.7)                                  # an eddy goes a little slower than the wind that carries it
        self.wt = np.maximum(1, np.round(self.kx * speed / self.w)) * self.w
        a = lam ** 0.5; a /= np.sqrt((a ** 2).sum() / 2)
        self.a, self.p, self.pz = rough * max(v, 0.7) * a, r.uniform(0, 6.3, n), r.uniform(0, 6.3, n)

    def at(self, p, t):
        s = self.v * (1 + (self.ga * np.sin(self.gk * self.w * t + self.gp)).sum())
        turn = (self.sa * np.sin(self.gk * self.w * t + self.sp)).sum()
        ph = p[:, :1] * self.kx - self.wt * t + p[:, 2:3] * self.kz
        across = np.sin(ph + self.p) @ self.a
        up = np.sin(ph + self.pz) @ self.a * 0.45
        return np.stack([np.full(len(p), s * np.cos(turn)), s * np.sin(turn) + across, up], 1)


def run(clip):
    kind, v, gust, rough, period = CLIPS[clip]
    L, H, nx, ny, taper = KINDS[kind]
    flow = Eddies(v, gust, rough, period, list(CLIPS).index(clip) + 1796)
    u, d = np.meshgrid(np.linspace(0, 1, nx + 1), np.linspace(0, 1, ny + 1))
    wide = 1 - taper * u
    rest = np.stack([u * L, 0 * u, -H * (0.5 + (d - 0.5) * wide)], -1).reshape(-1, 3)
    N, idx = len(rest), np.arange((nx + 1) * (ny + 1)).reshape(ny + 1, nx + 1)
    # The threads: along, down, slantwise, and over two squares at once (which is what makes cloth stiff to a fold). In sets that share no knot.
    sets = []
    def add(a, b, soft):
        a, b = a.ravel(), b.ravel()
        sets.append((a, b, np.linalg.norm(rest[a] - rest[b], axis=1), soft))
    for s in (0, 1):
        add(idx[:, s:-1:2], idx[:, s + 1::2], 1e-7); add(idx[s:-1:2, :], idx[s + 1::2, :], 1e-7)
        add(idx[s:-1:2, :-1], idx[s + 1::2, 1:], 1.5e-3); add(idx[s:-1:2, 1:], idx[s + 1::2, :-1], 1.5e-3)
    for s in range(4):
        add(*(lambda c: (idx[:, c], idx[:, c + 2]))(np.array([c for c in range(nx - 1) if (c % 4) == s])), 2.0e-2)
        if ny > 3: add(*(lambda c: (idx[c, :], idx[c + 2, :]))(np.array([c for c in range(ny - 1) if (c % 4) == s])), 2.0e-2)
    tight = [s for s in sets if s[3] < 1e-6]                        # the threads themselves are gone over twice
    area = np.zeros(N)
    quad = L / nx * H / ny
    for a in (idx[:-1, :-1], idx[1:, :-1], idx[:-1, 1:], idx[1:, 1:]): np.add.at(area, a.ravel(), (quad * wide[:-1, :-1]).ravel() / 4)
    mass = area * WEIGHT
    mass[idx[:, -1]] *= 1.25                                        # the fly's hem
    inv = 1 / mass
    held = idx[:, 0]
    inv[held] = 0
    x = rest.copy()
    x[:, 1] += 0.05 * np.sin(x[:, 0] * 2.0)
    pins = rest[held].copy()
    pins[:, 0] += 0.035 * H * np.sin(np.linspace(0, np.pi, ny + 1)) if kind == "ensign" else 0      # it bellies a little from its rope
    x[held] = pins
    vel = np.zeros_like(x)
    sub = 28 if v < 7 else 44
    # No point can be further from the staff than the cloth between them is long: a tether to each end of the hoist and to its own row's.
    ties = [(np.repeat(held[k:k + 1], N) if k is not None else np.repeat(held, nx + 1)) for k in (0, ny, None)]
    ties = [(h, np.linalg.norm(rest - rest[h], axis=1) * 1.012) for h in ties]
    dt = 1 / RATE / sub
    turns = max(2, int(np.ceil(24 / period)))                       # so many periods to forget the hanging
    keep = []
    frames = period * RATE
    g = np.array([0, 0, -G])
    more = 1 if kind == "ensign" else 4
    for f in range(frames * (turns + more) + 1):
        if f >= frames * turns: keep.append(x.copy())
        if f == frames * (turns + more): break
        for k in range(sub):
            t = (f + k / sub) / RATE
            if k % 3 == 0:
                q = x.reshape(ny + 1, nx + 1, 3)
                n = np.cross(np.gradient(q, axis=1), np.gradient(q, axis=0)).reshape(-1, 3)
                n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
                w = flow.at(x, t)
            rel = w - vel
            speed = np.linalg.norm(rel, axis=1, keepdims=True)
            into = (rel * n).sum(1, keepdims=True)
            push = 0.5 * AIR * area[:, None] * speed * (1.55 * into * n + 0.045 * (rel - into * n))
            # The air that must move with the cloth weighs on it as much as the cloth does (added mass, simplified).
            vel += dt * (g + push * inv[:, None] / 1.6)
            vel[held] = 0
            old = x.copy()
            x = x + dt * vel
            for a, b, r, soft in sets + tight:
                e = x[a] - x[b]
                l = np.sqrt((e * e).sum(1)) + 1e-12
                wa, wb = inv[a], inv[b]
                s = (-(l - r) / (l * (wa + wb + soft / (dt * dt)) + 1e-12))[:, None] * e
                x[a] += wa[:, None] * s
                x[b] -= wb[:, None] * s
            for h, far in ties:
                e = x - x[h]
                l = np.sqrt((e * e).sum(1)) + 1e-12
                x = np.where((l > far)[:, None], x[h] + e * (far / l)[:, None], x)
            if v < 4:                                               # hanging, it lies against its staff and not through it
                out = np.hypot(x[:, 0], x[:, 1])
                into_staff = (out < 0.05) & (inv > 0)
                x[into_staff, :2] *= (0.05 / (out[into_staff] + 1e-9))[:, None]
            x[held] = pins
            vel = (x - old) / dt
            vel *= 0.9996
    a = np.stack(keep)
    miss = float(np.linalg.norm(a[frames] - a[0], axis=1).mean())
    first, last = 0, frames
    if miss > 0.03 * L / 4:                                         # too lively to come round again: the two moments most alike, in place and in motion
        way, best = np.gradient(a, axis=0) * 3, 9e9
        for i in range(0, len(a) - 8 * RATE):
            j = np.arange(i + 8 * RATE, min(len(a), i + 22 * RATE))
            far = np.linalg.norm(a[j] - a[i], axis=2).mean(1) + np.linalg.norm(way[j] - way[i], axis=2).mean(1)
            if far.min() < best: best, first, last = far.min(), i, int(j[far.argmin()])
        miss = float(np.linalg.norm(a[last] - a[first], axis=1).mean())
    n = last - first
    r = np.clip((np.arange(n) / n - 0.7) / 0.3, 0, 1)               # what is left at the join is spread over the last third, easing in
    loop = a[first:last] - (r * r * (3 - 2 * r))[:, None, None] * (a[last] - a[first])[None]
    return clip, loop.reshape(n, ny + 1, nx + 1, 3).astype(np.float32), miss


def job(c):
    clip, loop, miss = run(c)
    return clip, loop, miss


if __name__ == "__main__":
    out, want = sys.argv[1], sys.argv[2:]
    if want == ["all"]: want = list(CLIPS)
    with ProcessPoolExecutor(min(10, len(want))) as pool:
        for clip, loop, miss in pool.map(job, want):
            np.save(f"{out}/{clip}.npy", loop)
            q = loop[:, :, -1]
            print(f"{clip}: {len(loop)} pictures, {miss * 100:.1f} cm off at the join; the fly's end {q[..., 0].mean():.2f} m out, {q[..., 2].mean():.2f} m up, swinging {q[..., 1].std():.2f} m", flush=True)
