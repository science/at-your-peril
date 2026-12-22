/**
 * The sea as sailors' tables and oceanographers have it (docs/design/the-naval-view.md): JONSWAP's spectrum for a wind sea of the
 * height and period the game gives, spread about the way it runs. Pure: the card does the great sum of it (ocean.ts); here are its
 * strength, how rough it is at each fineness, and its few greatest waves for whatever floats on it.
 */
const G = 9.81, TAU = 2 * Math.PI;

export interface SeaState { height: number; period: number; from: number }

/** JONSWAP's shape against angular frequency, not yet scaled to a height. */
export function shape(w: number, wp: number): number {
  if (w <= 0) return 0;
  // The law is for waves; the smallest are kept down by the water's own skin, and as rough as Cox and Munk found them.
  const small = 1 / (1 + (w * w) / G / 30);
  const s = w <= wp ? 0.07 : 0.09, r = Math.exp(-((w - wp) ** 2) / (2 * s * s * wp * wp));
  return small * (G * G) / w ** 5 * Math.exp(-1.25 * (wp / w) ** 4) * 3.3 ** r;
}

/** What to multiply the shape by, so that the sea is as high as it is said to be (four times the root of the spectrum's area). */
export function strength(s: SeaState): number {
  const wp = TAU / Math.max(1.5, s.period);
  let m0 = 0;
  for (let i = 0, d = wp / 60; i < 1200; i++) m0 += shape((i + 0.5) * d, wp) * d;
  return (Math.max(0, s.height) / 4) ** 2 / m0;
}

/** The spread of the waves about the way the sea runs: narrow at the peak, wide in the small stuff. `a` radians off it; whole over the circle. */
export function spread(a: number, w: number, wp: number): number {
  const r = w / wp, n = Math.max(1.0, r < 1 ? 9.0 * r ** 5 : 9.0 * r ** -1.6);
  // cos^2n(a/2), and its area by Stirling's rule for the gamma function.
  const area = 2 * Math.sqrt(Math.PI) * Math.exp(lgamma(n + 0.5) - lgamma(n + 1));
  return Math.abs(Math.cos(a / 2)) ** (2 * n) / area;
}

export function lgamma(x: number): number {
  if (x < 7) return lgamma(x + 1) - Math.log(x);
  return (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(TAU) + 1 / (12 * x) - 1 / (360 * x ** 3);
}

/** How rough the sea is (mean square slope) in waves of wave number `k0` to `k1` (rad/m). */
export function slopes(s: SeaState, k0: number, k1: number): number {
  const wp = TAU / Math.max(1.5, s.period), A = strength(s);
  let sum = 0;
  const n = 48, l0 = Math.log(k0), dl = (Math.log(k1) - l0) / n;
  for (let i = 0; i < n; i++) { const k = Math.exp(l0 + (i + 0.5) * dl), w = Math.sqrt(G * k); sum += k * k * A * shape(w, wp) * 0.5 * Math.sqrt(G / k) * k * dl; }
  return sum;
}

/** The four patches: how wide each is (m), and which wave numbers it has. */
export const N = 256;
export function patches(s: SeaState): { size: number; from: number; to: number }[] {
  const peak = (G * Math.max(1.5, s.period) ** 2) / TAU;
  // The widest holds ten or so of the greatest waves; stepped, so that it does not creep as the wind does.
  const wide = 2 ** Math.round(Math.log2(Math.max(200, Math.min(1600, peak * 9)))) * 1.13;
  const sizes = [wide, wide / 4.37, wide / 21.7, wide / 103.0];
  const cut = sizes.map((L, i) => (i === 0 ? 1e-4 : (6.5 * TAU) / L));
  return sizes.map((size, i) => ({ size, from: cut[i]!, to: i < 3 ? cut[i + 1]! : (Math.PI * N) / size }));
}

/** The same scatter of random numbers for ever: two bell-curve numbers for each wave of each patch. */
export function scatter(seed: number, count: number): Float32Array {
  const out = new Float32Array(count);
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < count; i += 2) { const q = Math.sqrt(-2 * Math.log(1 - r())), b = TAU * r(); out[i] = q * Math.cos(b); if (i + 1 < count) out[i + 1] = q * Math.sin(b); }
  return out;
}

/** The sea comes round again after so long (s): every wave's frequency is a whole number of turns in it, so that the card's sums stay exact. */
export const ROUND = 1200;
export const whole = (w: number) => Math.max(1, Math.round((w * ROUND) / TAU)) * (TAU / ROUND);

export interface BigWave { kx: number; kz: number; k: number; w: number; re: number; im: number }

/** The greatest waves of the widest patch, for what floats: `noise` is the first patch's scatter, N by N by 2. */
export function biggest(s: SeaState, noise: Float32Array, count = 520): BigWave[] {
  const p = patches(s)[0]!, wp = TAU / Math.max(1.5, s.period), A = strength(s), dk = TAU / p.size, run = ((s.from + 180) * Math.PI) / 180;
  const all: (BigWave & { e: number })[] = [], reach = Math.min(N / 2 - 1, Math.ceil(((3.2 * wp) ** 2 / G) / dk));
  for (let n = -reach; n <= reach; n++) for (let m = -reach; m <= reach; m++) {
    const kx = m * dk, kz = n * dk, k = Math.hypot(kx, kz);
    if (k < p.from || k >= p.to) continue;
    const w = Math.sqrt(G * k), dir = Math.atan2(kx, -kz);
    const a = 0.5 * Math.sqrt((A * shape(w, wp) * spread(Math.atan2(Math.sin(dir - run), Math.cos(dir - run)), w, wp) * 0.5 * Math.sqrt(G / k)) / k) * dk;
    const i = (((n + N) % N) * N + ((m + N) % N)) * 2, re = noise[i]! * a, im = noise[i + 1]! * a;
    all.push({ kx, kz, k, w: whole(w), re, im, e: re * re + im * im });
  }
  return all.sort((x, y) => y.e - x.e).slice(0, count);
}

/** The sea's height and how far its water is carried, at a place at rest (m east, m south of where the patches begin), at a time. */
export function surface(waves: readonly BigWave[], x: number, z: number, t: number, chop: number): { x: number; y: number; z: number } {
  let y = 0, dx = 0, dz = 0;
  for (const v of waves) {
    const a = v.kx * x + v.kz * z - v.w * t, c = Math.cos(a), s = Math.sin(a);
    // Twice the real part: each wave and its mirror.
    y += 2 * (v.re * c - v.im * s);
    const q = -2 * (v.re * s + v.im * c) * chop;
    dx += (v.kx / v.k) * q; dz += (v.kz / v.k) * q;
  }
  return { x: x + dx, y, z: z + dz };
}
