/**
 * The voices of the new view's sound (docs/design/the-naval-view.md, "The sound"), each worked out as a run of samples from what makes the
 * noise: a gun's blast, wood creaking as it slips and sticks, a crest breaking, canvas cracking, a bell. Nothing is recorded. Pure, with
 * the chance handed in (test/deck/fine-voices.test.ts); the browser's part is sound.ts.
 */
export type Chance = () => number;
const TAU = Math.PI * 2;

/** A small seeded chance: the same sounds each time the page is opened. */
export function chanceFrom(seed: number): Chance { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * White noise made pink, a sample at a time: as much in each octave as in the next, which is 3 dB less at each pitch for every octave up, and so a strength that falls as 1/√f. Worked out by us from that.
 *
 * A filter of one pole lets through what is below its corner `c` and holds back what is above: 1 / (1 + jf/c). Add up such filters with corners at every pitch, each as strong as 1/√c, and the sum
 * is ∫ c^(-1/2) / (1 + jf/c) dc/c. Put c = f·u, and f comes out of the integral as f^(-1/2), with only a number left behind: 1/√f, as is wanted. A few filters two octaves apart come near enough to that
 * integral, with a ripple of half a decibel. Two octaves down the corner is a fourth and 1/√c is twice: so each has twice the gain of the one before. The first corner is an eighth of the samples' rate; the sixth,
 * at an 8192nd of it, is 6 Hz at 48,000 and below hearing. The filters that would stand above the first pass everything alike, so that they come to a share of the noise itself: together 1 by the sum of
 * 1/2 + 1/4 + ..., and half of that here, for a filter worked sample by sample holds back less at the top than one in a wire does. Checked by its slope in test/deck/fine-voices.test.ts.
 */
export function pinkened(): (white: number) => number {
  const keep = Array.from({ length: 6 }, (_, i) => Math.exp(-TAU / (8 * 4 ** i))), held = keep.map(() => 0);
  return (white) => { let sum = 0.5 * white; for (let i = 0; i < 6; i++) sum += 2 ** i * (held[i] = keep[i]! * held[i]! + (1 - keep[i]!) * white); return sum; };
}

/** Noise with as much in each octave (`pink`), or falling away above the lowest (`brown`): what wind and water are made of. Its end runs into its beginning.
 */
export function noise(n: number, r: Chance, kind: "white" | "pink" | "brown"): Float32Array {
  const join = Math.min(4800, n >> 2), all = new Float32Array(n + join); const pink = pinkened(); let l = 0;
  for (let i = 0; i < all.length; i++) {
    const w = r() * 2 - 1;
    if (kind === "white") all[i] = w * 0.5;
    else if (kind === "pink") all[i] = pink(w) * 0.157;
    else { l = (l + 0.02 * w) / 1.02; all[i] = l * 3; }
  }
  const out = all.slice(0, n); for (let i = 0; i < join; i++) { const k = i / join; out[i] = all[i]! * Math.sqrt(k) + all[n + i]! * Math.sqrt(1 - k); }
  return out;
}

/** Take off what is above (`low`) or below (`high`) a pitch, in place: 6 dB an octave for each turn. */
export function low(x: Float32Array, hz: number, rate: number, turns = 1): Float32Array { const k = 1 - Math.exp((-TAU * hz) / rate); for (let t = 0; t < turns; t++) { let y = 0; for (let i = 0; i < x.length; i++) x[i] = y += k * (x[i]! - y); } return x; }
export function high(x: Float32Array, hz: number, rate: number, turns = 1): Float32Array { const k = 1 - Math.exp((-TAU * hz) / rate); for (let t = 0; t < turns; t++) { let y = 0; for (let i = 0; i < x.length; i++) { y += k * (x[i]! - y); x[i] = x[i]! - y; } } return x; }
/** Bring its loudest point to `to`, and its last hundredth of a second to nothing. */
export function level(x: Float32Array, to: number, rate: number): Float32Array { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); const e = Math.min(x.length, rate * 0.01); for (let i = 0; i < x.length; i++) x[i] = (x[i]! * to / m) * Math.min(1, (x.length - 1 - i) / e); return x; }
export function burst(n: number, r: Chance, at: (t: number) => number, rate: number): Float32Array { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = (r() * 2 - 1) * at(i / rate); return x; }
export function add(to: Float32Array, x: Float32Array, at = 0, k = 1): void { for (let i = Math.max(0, -at); i < x.length && i + at < to.length; i++) to[i + at] = to[i + at]! + x[i]! * k; }

/** What the air leaves of a sound: the pitch (Hz) above which it is lost, by how far it has come (m). */
export function airOf(distance: number): number { return Math.max(170, 15000 / (1 + Math.max(0, distance) / 130)); }
/** How loud it is still (0 to 1): by the distance, but pressed together as the ear does, so that a gun a mile off is still a gun. */
export function carry(distance: number): number { return Math.min(1, (28 / Math.max(28, distance)) ** 0.55); }

/**
 * A gun `distance` m off. Near, the blast itself (a pressure that leaps up and falls below nothing within a few thousandths of a second)
 * with the roar of the gas after it; far, only the low part, come by many ways over the sea and run together into a roll.
 */
export function gunshot(rate: number, distance: number, r: Chance): Float32Array {
  const roll = Math.min(1, distance / 1800), dry = new Float32Array(Math.round(rate * 0.9)), T = 0.0055 * (0.9 + 0.3 * r()), near = 1 / (1 + distance / 220);
  for (let i = 0; i < rate * 0.04; i++) { const t = i / rate / T; dry[i] = 2.4 * near * (1 - t) * Math.exp(-1.3 * t); }
  add(dry, burst(dry.length, r, (t) => 0.9 * Math.exp(-t / 0.035), rate), 0, near);
  add(dry, low(burst(dry.length, r, (t) => 7 * (1 - Math.exp(-t / 0.003)) * Math.exp(-t / 0.16), rate), 420, rate, 2));
  add(dry, low(burst(dry.length, r, (t) => 17 * (1 - Math.exp(-t / 0.012)) * Math.exp(-t / 0.30), rate), 135, rate, 2));
  // What comes back off the sea and the sails: low, quiet, and longer than the gun.
  const back = low(burst(Math.round(rate * 2), r, (t) => 3.4 * (1 - Math.exp(-t / 0.08)) * Math.exp(-t / 0.42), rate), 170, rate, 2);
  const out = new Float32Array(Math.round(rate * (2.2 + 3.2 * roll))), ways = Math.round(5 + 22 * roll), spread = 0.10 + 0.75 * roll;
  add(out, dry, 0, 1 - 0.5 * roll); add(out, back);
  for (let k = 0; k < ways; k++) { const late = -Math.log(1 - 0.97 * r()) * spread, g = (0.32 + 0.25 * roll) * Math.exp(-late / (spread * 1.5)) * (0.6 + 0.6 * r()); add(out, dry, Math.round(late * rate), g * (r() < 0.5 ? -1 : 1)); }
  high(out, 42, rate); return level(low(out, airOf(distance), rate, 2), 0.95, rate);
}

/** Things struck or rubbed ring at pitches of their own, soon gone: so many (Hz), each dying in so long (s). */
export function ring(n: number, rate: number, modes: readonly (readonly [number, number, number])[]): Float32Array { const x = new Float32Array(n); for (const [f, d, a] of modes) { const w = (TAU * f) / rate, k = Math.exp(-1 / (d * rate)); let e = a; for (let i = 0; i < n; i++) { x[i] = x[i]! + Math.sin(w * i) * e; e *= k; } } return x; }

/** Timber working: two pieces pressed together stick, and slip, thirty times in a second, faster and slower as she leans on them; each slip knocks the wood. */
export function creak(rate: number, r: Chance): Float32Array {
  const long = 0.45 + 0.9 * r(), out = new Float32Array(Math.round(rate * (long + 0.12))), f = 210 + 230 * r(), modes = [1, 1.63, 2.41, 3.37, 5.2].map((m, i) => [f * m * (0.95 + 0.1 * r()), 0.020 / (1 + 0.5 * i), 1 / (1 + 0.7 * i)] as const), knock = ring(Math.round(rate * 0.07), rate, modes), base = 16 + 22 * r(), swing = 14 + 26 * r(), peak = 0.3 + 0.4 * r();
  for (let t = 0; t < long; ) { const u = t / long, e = Math.sin(Math.PI * Math.min(1, u)) ** 1.4; add(out, knock, Math.round(t * rate), e * (0.55 + 0.65 * r())); t += (1 / (base + swing * Math.exp(-(((u - peak) / 0.28) ** 2)))) * (0.86 + 0.28 * r()); }
  return level(high(out, 120, rate), 0.8, rate);
}

/** A block knocking on a spar, or a rope's end on the deck. */
export function knock(rate: number, r: Chance): Float32Array { const f = 420 + 500 * r(), x = ring(Math.round(rate * 0.16), rate, [[f, 0.022, 1], [f * 1.9, 0.012, 0.6], [f * 3.3, 0.006, 0.35]]); add(x, burst(Math.round(rate * 0.006), r, (t) => Math.exp(-t / 0.0015), rate), 0, 0.5); return level(x, 0.8, rate); }

/** Water breaking: a crest that topples (`deep` 0) or the bow going into a sea (`deep` 1), the fall of it and then the hiss of its foam. */
export function breaking(rate: number, deep: number, r: Chance): Float32Array {
  const n = Math.round(rate * (2.4 + deep)), rise = 0.32 - 0.20 * deep, body = high(low(burst(n, r, (t) => (1 - Math.exp(-t / rise)) * Math.exp(-t / (0.55 + 0.25 * deep)), rate), 1500 + 600 * r(), rate, 2), 160, rate), foam = low(high(burst(n, r, (t) => (1 - Math.exp(-t / (rise * 1.6))) * Math.exp(-t / 0.95), rate), 1500, rate, 2), 2400, rate, 3);
  // The water is lumps, not a steady rush.
  let g = 1, to = 1; for (let i = 0; i < n; i++) { if (i % 900 === 0) to = 0.45 + 1.1 * r(); g += (to - g) * 0.0022; body[i] = body[i]! * g; }
  add(body, foam, 0, 0.30); if (deep > 0) add(body, low(burst(n, r, (t) => (1 - Math.exp(-t / 0.03)) * Math.exp(-t / 0.20), rate), 95, rate, 2), 0, 9 * deep);
  // Bubbles closing, each a short rising note.
  for (let k = 0; k < 46; k++) { const at = Math.floor(rate * (0.1 + 1.7 * r() ** 1.5)), f = 500 + 2600 * r() ** 2, d = 0.004 + 0.010 * r(), a = 0.05 + 0.07 * r(); for (let i = 0; i < rate * d * 5 && at + i < n; i++) { const t = i / rate; body[at + i] = body[at + i]! + a * Math.sin(TAU * f * t * (1 + 3 * t)) * Math.exp(-t / d); } }
  return level(body, 0.85, rate);
}

/** One clap of slack canvas: the belly of it fetching up, then the leech cracking. */
export function clap(rate: number, r: Chance): Float32Array { const n = Math.round(rate * 0.34), x = low(burst(n, r, (t) => 5 * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / 0.055), rate), 190, rate, 2); add(x, high(low(burst(n, r, (t) => Math.exp(-t / 0.010), rate), 4200, rate), 700, rate), Math.round(rate * (0.004 + 0.012 * r())), 0.30 + 0.35 * r()); return level(x, 0.85, rate); }

/** A ball going by: air torn, swelling as it comes and dying as it goes, and its note falling as it passes, for it goes nearly as fast as sound. */
export function passing(rate: number, r: Chance): Float32Array {
  const n = Math.round(rate * 0.60), x = new Float32Array(n); let a = 0, b = 0, hum = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate - 0.30, by = t / Math.sqrt(t * t + 0.0016), note = 1.15 - 0.72 * by, k = 1 - Math.exp((-TAU * 1500 * note) / rate), l = 1 - Math.exp((-TAU * 420 * note) / rate), loud = 1 / (1 + (t / 0.050) ** 2);
    const w = r() * 2 - 1; a += k * (w - a); b += l * (a - b); hum += (TAU * 330 * note) / rate; x[i] = loud * ((a - b) * 2 + 0.16 * Math.sin(hum) * (1 + 0.5 * Math.sin(hum * 0.13)));
  }
  return level(x, 0.9, rate);
}

/** A ball coming aboard: the blow, the plank going, and the splinters coming down. */
export function crash(rate: number, r: Chance): Float32Array {
  const n = Math.round(rate * 1.3), x = low(burst(n, r, (t) => 9 * Math.exp(-t / 0.05), rate), 170, rate, 2); add(x, burst(Math.round(rate * 0.2), r, (t) => Math.exp(-t / 0.018), rate), 0, 0.8);
  for (let k = 0; k < 9; k++) add(x, ring(Math.round(rate * 0.09), rate, [[280 + 700 * r(), 0.012, 1], [900 + 1500 * r(), 0.007, 0.7]]), Math.round(rate * 0.09 * r() ** 2), 0.30 * r());
  for (let k = 0; k < 14; k++) add(x, ring(Math.round(rate * 0.05), rate, [[700 + 1500 * r(), 0.010, 1]]), Math.round(rate * (0.25 + 0.8 * r())), 0.10 * r());
  return level(x, 0.95, rate);
}

/** The ship's bell, a small one: its notes are not in tune with one another, and each beats slowly with its twin. */
export function bell(rate: number): Float32Array { const f = 1180, x = ring(Math.round(rate * 3), rate, ([[0.5, 1.5, 0.30], [1, 1.1, 0.55], [1.19, 0.85, 0.35], [1.51, 0.6, 0.2], [2, 0.65, 0.6], [2.66, 0.32, 0.25], [3.01, 0.25, 0.22], [4.17, 0.13, 0.15]] as const).flatMap(([m, d, a]) => [[f * m, d, a], [f * m * 1.0016, d, a * 0.7]] as [number, number, number][])); const e = rate * 0.002; for (let i = 0; i < e; i++) x[i] = x[i]! * (i / e); return level(x, 0.7, rate); }

/** The pitch (Hz) at which wind sings past a rope: a fifth of its speed (m/s) for each breadth of the rope (m) (Strouhal). */
export function sings(wind: number, thick: number): number { return (0.2 * wind) / thick; }
/** How loud each thing is, by the wind over the deck (m/s), her speed (m/s) and the waves (m): the rush of air, the hum of the rigging, the water along her side. */
export function layers(wind: number, speed: number, waves: number): { air: number; hum: number; side: number; hiss: number } {
  return { air: Math.min(1, (Math.max(0, wind) / 20) ** 1.7), hum: Math.min(1, (Math.max(0, wind - 4) / 15) ** 1.6), side: Math.min(1, 0.05 + 0.10 * waves + (Math.max(0, speed) / 7) ** 1.4 * 0.8), hiss: Math.min(1, (Math.max(0, speed - 0.6) / 6) ** 1.5) };
}
/** How many crests break near enough to be heard in a second, by the wind's force. */
export function crests(force: number): number { return force < 3 ? 0 : Math.min(1.1, 0.05 * (force - 2) ** 1.6); }
