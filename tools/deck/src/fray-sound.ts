/**
 * The noise of a fight on deck (docs/design/boarding-while-fighting.md, B9): steel, muskets and pistols, the shout as they go, men's voices in the press, a man
 * going down. Worked out as runs of samples in the manner of fine/voices.ts, nothing recorded, and used by both views' sound. Pure, with the chance handed in
 * (test/deck/fray-sound.test.ts). There is no sound for the quiet after: when nobody strikes, nothing is given out.
 */
import { add, airOf, burst, carry, high, level, low, ring, type Chance } from "./fine/voices.ts";
import { soundDelay } from "./sound.ts";

export type FrayKind = "musket" | "pistol" | "steel" | "shout" | "cries" | "fall";

/** A musket (`size` 1) or a pistol (about 0.6) near by: a crack, a little body under it, and what the sails send back. */
export function smallArm(rate: number, size: number, r: Chance): Float32Array {
  const n = Math.round(rate * 0.55), x = new Float32Array(n), T = 0.0011 * (0.7 + 0.5 * size);
  for (let i = 0; i < rate * 0.01; i++) { const t = i / rate / T; x[i] = 2 * (1 - t) * Math.exp(-1.2 * t); }
  add(x, burst(n, r, (t) => 1.1 * Math.exp(-t / (0.012 + 0.008 * size)), rate)); add(x, low(burst(n, r, (t) => 5 * Math.exp(-t / (0.03 + 0.03 * size)), rate), 700 - 200 * size, rate, 2));
  add(x, low(burst(n, r, (t) => 0.9 * (1 - Math.exp(-t / 0.03)) * Math.exp(-t / 0.09), rate), 900, rate));
  return level(high(x, 110, rate), 0.9, rate);
}

/** Two blades meeting: the blow, then both ringing at pitches of their own, not in tune, and scraping as they part. */
export function steel(rate: number, r: Chance): Float32Array {
  const n = Math.round(rate * 0.42), x = new Float32Array(n);
  for (let b = 0; b < 2; b++) { const f = 1650 + 1300 * r(); add(x, ring(n, rate, [[f, 0.10, 0.5], [f * 1.52, 0.065, 0.5], [f * 2.31, 0.04, 0.4], [Math.min(rate * 0.42, f * 3.17), 0.02, 0.3]]), Math.round(rate * 0.004 * b)); }
  add(x, burst(Math.round(rate * 0.012), r, (t) => Math.exp(-t / 0.002), rate), 0, 1.1);
  add(x, high(low(burst(n, r, (t) => (t < 0.03 ? 0 : 0.35 * Math.exp(-(((t - 0.09) / 0.04) ** 2)))  , rate), 6000, rate), 2200, rate, 2), 0, 0.8);
  return level(high(x, 900, rate), 0.8, rate);
}

/** One man's voice: a throat's beat (Hz, by the time) through a mouth held open, for `long` s, as hoarse as `rough`. */
function voice(rate: number, long: number, f0: number, mouth: number, rough: number, r: Chance): Float32Array {
  const n = Math.round(rate * long), src = new Float32Array(n), out = new Float32Array(n), wob = 3 + 4 * r(), off = 6.28 * r(); let p = r(), jig = 1;
  for (let i = 0; i < n; i++) {
    const u = i / n, f = f0 * (0.86 + 0.22 * Math.sin(Math.PI * Math.min(1, u * 1.25)) - 0.12 * u) * (1 + 0.015 * Math.sin(6.28 * wob * i / rate + off)) * jig; p += f / rate;
    if (p >= 1) { p -= 1; jig = 1 + (r() - 0.5) * 0.09 * rough; } src[i] = (1 - p) ** 3 - 0.25 + (r() - 0.5) * 0.35 * rough * (1 - p);
  }
  for (const [hz, wide, g] of [[640 * mouth, 90, 1], [1080 * mouth, 120, 0.7], [2450 * mouth, 190, 0.35]] as const) { const R = Math.exp((-Math.PI * wide) / rate), a = 2 * R * Math.cos((6.2832 * hz) / rate), b = -R * R, k = (1 - R) * 2; let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = k * src[i]! + a * y1 + b * y2; y2 = y1; y1 = y; out[i] = out[i]! + y * g; } }
  for (let i = 0; i < n; i++) { const u = i / n; out[i] = out[i]! * Math.min(1, u / 0.16) * Math.min(1, (1 - u) / 0.4); } return out;
}
/** Thirty men and more going over a rail together: not a word, and not together. */
export function shout(rate: number, r: Chance): Float32Array {
  const x = new Float32Array(Math.round(rate * 2.5)); for (let k = 0; k < 20; k++) add(x, voice(rate, 1.0 + 0.9 * r(), 135 + 130 * r(), 0.9 + 0.22 * r(), 0.7 + 0.8 * r(), r), Math.round(rate * 0.45 * r()), 0.5 + 0.6 * r());
  return level(low(x, 3200, rate), 0.85, rate);
}
/** Voices in the press: a few men, short and each at his own time. */
export function cries(rate: number, r: Chance): Float32Array { const x = new Float32Array(Math.round(rate * 1.5)); for (let k = 0; k < 5; k++) add(x, voice(rate, 0.18 + 0.4 * r(), 140 + 120 * r(), 0.85 + 0.3 * r(), 1 + 0.6 * r(), r), Math.round(rate * 0.85 * r()), 0.35 + 0.7 * r()); return level(low(x, 2800, rate), 0.7, rate); }
/** A man going down on a deck: dull, and nothing more. */
export function thud(rate: number, r: Chance): Float32Array { const x = low(burst(Math.round(rate * 0.3), r, (t) => 6 * (1 - Math.exp(-t / 0.003)) * Math.exp(-t / 0.045), rate), 190, rate, 2); add(x, low(burst(Math.round(rate * 0.2), r, (t) => 2.5 * Math.exp(-t / 0.03), rate), 260, rate, 2), Math.round(rate * 0.085)); return level(x, 0.8, rate); }

export const fraySounds: Record<FrayKind, (rate: number, r: Chance) => Float32Array> = { musket: (h, r) => smallArm(h, 1, r), pistol: (h, r) => smallArm(h, 0.55, r), steel, shout, cries, fall: thud };
/** How loud each is beside a gun. ESTIMATES, judged by nobody yet. */
const LOUD: Record<FrayKind, number> = { musket: 0.5, pistol: 0.36, steel: 0.15, shout: 0.42, cries: 0.17, fall: 0.16 };
/** The most of each given out in a second: more than these an ear does not part, and a machine should not be asked for. */
export const MOST_A_SECOND: Record<FrayKind, number> = { musket: 7, pistol: 5, steel: 5, shout: 1, cries: 0.8, fall: 2 };

/** A sound so far off (m), the clock at `rate`: how long it takes to come (s), how loud it is and what the air leaves of its top (Hz). */
export function heardOf(kind: FrayKind, distance: number, rate: number): { late: number; loud: number; hz: number } { return { late: soundDelay(distance) / Math.max(1, rate), loud: LOUD[kind] * carry(distance), hz: airOf(distance) }; }

/** Lets through no more of each kind than `MOST_A_SECOND`. */
export class Sparing { private readonly next = new Map<FrayKind, number>(); may(kind: FrayKind, now: number): boolean { if (now < (this.next.get(kind) ?? 0)) return false; this.next.set(kind, now + 1 / MOST_A_SECOND[kind]); return true; } }
