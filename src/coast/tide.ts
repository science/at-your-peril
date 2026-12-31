/**
 * The tide's height by harmonic constituents (docs/design/the-coast.md, model 2; CS3).
 *
 * A tide is a sum of regular waves ("constituents"), each with a speed set by the moon and the sun and an
 * amplitude and phase that belong to the port. The height above chart datum at a time is
 *   Z0 + Σ f·H·cos(V + u − g)
 * where V is the constituent's astronomical argument at that moment (from the mean longitudes of the
 * moon, the sun and the moon's perigee and node), f and u its nodal corrections for the 18.6-year
 * wobble of the moon's orbit, and H and g the port's amplitude (m) and phase lag (degrees) for it.
 * The same arguments serve the fit (scripts/coast/fit-tide.ts) and the prediction, so their
 * conventions need only agree with each other.
 */

import * as Maths from "../core/maths.ts";

const RAD = Math.PI / 180;
const norm = (deg: number): number => ((deg % 360) + 360) % 360;

/** The mean longitudes (degrees) at a moment: the moon s, the sun h, the lunar perigee p, the node N, the solar perigee p1. */
export interface Astro { T: number; s: number; h: number; p: number; N: number; p1: number }

/** Milliseconds of the Unix epoch at J2000.0 (2000-01-01 12:00 UT; TT's minute is below a tide's notice). */
const J2000 = Date.UTC(2000, 0, 1, 12);

/** The astronomical arguments at a moment given as Unix milliseconds (Meeus, mean elements). */
export function astro(ms: number): Astro {
  const c = (ms - J2000) / (36525 * 86_400_000);
  const hours = ((ms % 86_400_000) + 86_400_000) % 86_400_000 / 3_600_000;
  return {
    T: norm(180 + 15 * hours),
    s: norm(218.3164477 + 481267.88123421 * c),
    h: norm(280.46646 + 36000.76983 * c),
    p: norm(83.3532465 + 4069.0137287 * c),
    N: norm(125.04452 - 1934.136261 * c),
    p1: norm(282.93735 + 1.71946 * c),
  };
}

interface Constituent { name: string; doodson: readonly [number, number, number, number, number]; phase: number; nodal: (N: number) => { f: number; u: number } }

const m2Nodal = (N: number) => ({ f: 1.0004 - 0.0373 * Maths.cos(N * RAD) + 0.0002 * Maths.cos(2 * N * RAD), u: -2.14 * Maths.sin(N * RAD) });
const m2Power = (N: number, k: number) => { const m = m2Nodal(N); return { f: Maths.pow(m.f, k), u: k * m.u }; };
const o1Nodal = (N: number) => ({
  f: 1.0089 + 0.1871 * Maths.cos(N * RAD) - 0.0147 * Maths.cos(2 * N * RAD) + 0.0014 * Maths.cos(3 * N * RAD),
  u: 10.8 * Maths.sin(N * RAD) - 1.34 * Maths.sin(2 * N * RAD) + 0.19 * Maths.sin(3 * N * RAD) });

/** The constituents: the eight main ones, then the long-period, the lesser and the shallow-water waves this macrotidal coast needs (eight leave 0.33 m of error over a year at Saint-Quay, these 0.19). Doodson's multiples of (τ, s, h, p, p1), the τ being the mean moon's hour angle. */
export const CONSTITUENTS: readonly Constituent[] = [
  { name: "M2", doodson: [2, 0, 0, 0, 0], phase: 0, nodal: m2Nodal },
  { name: "S2", doodson: [2, 2, -2, 0, 0], phase: 0, nodal: () => ({ f: 1, u: 0 }) },
  { name: "N2", doodson: [2, -1, 0, 1, 0], phase: 0, nodal: m2Nodal },
  { name: "K2", doodson: [2, 2, 0, 0, 0], phase: 0, nodal: (N) => ({
    f: 1.0241 + 0.2863 * Maths.cos(N * RAD) + 0.0083 * Maths.cos(2 * N * RAD) - 0.0015 * Maths.cos(3 * N * RAD),
    u: -17.74 * Maths.sin(N * RAD) + 0.68 * Maths.sin(2 * N * RAD) - 0.04 * Maths.sin(3 * N * RAD) }) },
  { name: "K1", doodson: [1, 1, 0, 0, 0], phase: 90, nodal: (N) => ({
    f: 1.006 + 0.115 * Maths.cos(N * RAD) - 0.0088 * Maths.cos(2 * N * RAD) + 0.0006 * Maths.cos(3 * N * RAD),
    u: -8.86 * Maths.sin(N * RAD) + 0.68 * Maths.sin(2 * N * RAD) - 0.07 * Maths.sin(3 * N * RAD) }) },
  { name: "O1", doodson: [1, -1, 0, 0, 0], phase: -90, nodal: (N) => ({
    f: 1.0089 + 0.1871 * Maths.cos(N * RAD) - 0.0147 * Maths.cos(2 * N * RAD) + 0.0014 * Maths.cos(3 * N * RAD),
    u: 10.8 * Maths.sin(N * RAD) - 1.34 * Maths.sin(2 * N * RAD) + 0.19 * Maths.sin(3 * N * RAD) }) },
  { name: "M4", doodson: [4, 0, 0, 0, 0], phase: 0, nodal: (N) => m2Power(N, 2) },
  { name: "MS4", doodson: [4, 2, -2, 0, 0], phase: 0, nodal: m2Nodal },
  { name: "Sa", doodson: [0, 0, 1, 0, 0], phase: 0, nodal: () => ({ f: 1, u: 0 }) },
  { name: "Ssa", doodson: [0, 0, 2, 0, 0], phase: 0, nodal: () => ({ f: 1, u: 0 }) },
  { name: "MSf", doodson: [0, 2, -2, 0, 0], phase: 0, nodal: (N) => { const m = m2Nodal(N); return { f: m.f, u: -m.u }; } },
  { name: "Q1", doodson: [1, -2, 0, 1, 0], phase: -90, nodal: (N) => o1Nodal(N) },
  { name: "P1", doodson: [1, 1, -2, 0, 0], phase: -90, nodal: () => ({ f: 1, u: 0 }) },
  { name: "2N2", doodson: [2, -2, 0, 2, 0], phase: 0, nodal: m2Nodal },
  { name: "MU2", doodson: [2, -2, 2, 0, 0], phase: 0, nodal: m2Nodal },
  { name: "NU2", doodson: [2, -1, 2, -1, 0], phase: 0, nodal: m2Nodal },
  { name: "L2", doodson: [2, 1, 0, -1, 0], phase: 180, nodal: m2Nodal },
  { name: "T2", doodson: [2, 2, -3, 0, 1], phase: 0, nodal: () => ({ f: 1, u: 0 }) },
  { name: "M3", doodson: [3, 0, 0, 0, 0], phase: 180, nodal: (N) => m2Power(N, 1.5) },
  { name: "MN4", doodson: [4, -1, 0, 1, 0], phase: 0, nodal: (N) => m2Power(N, 2) },
  { name: "MK4", doodson: [4, 2, 0, 0, 0], phase: 0, nodal: m2Nodal },
  { name: "M6", doodson: [6, 0, 0, 0, 0], phase: 0, nodal: (N) => m2Power(N, 3) },
  { name: "2MS6", doodson: [6, 2, -2, 0, 0], phase: 0, nodal: (N) => m2Power(N, 2) },
  { name: "2MN6", doodson: [6, -1, 0, 1, 0], phase: 0, nodal: (N) => m2Power(N, 3) },
  { name: "M8", doodson: [8, 0, 0, 0, 0], phase: 0, nodal: (N) => m2Power(N, 4) },
];

/** A constituent's argument V + u (degrees) and factor f at a moment. */
export function argument(c: Constituent, a: Astro): { arg: number; f: number } {
  const tau = a.T - a.s + a.h;
  const [d1, d2, d3, d4, d6] = c.doodson;
  const { f, u } = c.nodal(a.N);
  return { arg: norm(d1 * tau + d2 * a.s + d3 * a.h + d4 * a.p + d6 * a.p1 + c.phase + u), f };
}

/** A port's harmonic constants: the mean level above datum and each constituent's amplitude (m) and phase lag (degrees). */
export interface TideConstants { z0: number; terms: Record<string, { H: number; g: number }> }

/**
 * Heights already worked out, by a port's constants and the moment: the master's search for a way among the shoals
 * asks the tide at the same moment for every square (one height over the whole bay), thousands of times a search,
 * and a boat finding her way home searched each step (mission 2's agent UAT, 2026-12-18: six minutes for half an
 * hour's game). Kept by the constants object, as a memo of a pure function must be; some thousands of moments at most:
 * the master looks an hour ahead at five-minute steps every five seconds (losingWater, orders/pilotage.ts), and asks
 * for each of those moments again five minutes later.
 */
const HEIGHTS = new WeakMap<TideConstants, Map<number, number>>();
const HEIGHTS_KEPT = 4096;

/** The height above datum (m) at a moment given as Unix milliseconds. */
export function harmonicHeight(k: TideConstants, ms: number): number {
  let kept = HEIGHTS.get(k);
  if (!kept) HEIGHTS.set(k, (kept = new Map()));
  const known = kept.get(ms);
  if (known !== undefined) return known;
  const z = heightNow(k, ms);
  if (kept.size >= HEIGHTS_KEPT) kept.clear();
  kept.set(ms, z);
  return z;
}

const LOWEST = new WeakMap<TideConstants, number>();

/**
 * A height (m above datum) no moment's tide is under: the mean level less every wave's whole height at once, each at
 * the greatest its nodal factor comes to round the 18.6 years (with a hundredth over, since the node is tried by degrees).
 */
export function lowestHeight(k: TideConstants): number {
  let low = LOWEST.get(k);
  if (low === undefined) {
    low = k.z0;
    for (const c of CONSTITUENTS) {
      const term = k.terms[c.name];
      if (!term) continue;
      let most = 0;
      for (let N = 0; N < 360; N++) most = Math.max(most, Math.abs(c.nodal(N).f));
      low -= 1.01 * most * Math.abs(term.H);
    }
    LOWEST.set(k, low);
  }
  return low;
}

function heightNow(k: TideConstants, ms: number): number {
  const a = astro(ms);
  let z = k.z0;
  for (const c of CONSTITUENTS) {
    const term = k.terms[c.name];
    if (!term) continue;
    const { arg, f } = argument(c, a);
    z += f * term.H * Maths.cos((arg - term.g) * RAD);
  }
  return z;
}

/**
 * Fits a port's constants to observed heights above datum (Unix milliseconds and metres), by least
 * squares with the nodal corrections applied at each moment. A year of hourly heights separates
 * every constituent here from its neighbours (S2 from K2 needs half a year).
 */
export function fitTide(obs: readonly { ms: number; z: number }[]): TideConstants {
  const n = 1 + 2 * CONSTITUENTS.length;
  const ata = Array.from({ length: n }, () => new Float64Array(n));
  const atb = new Float64Array(n);
  const row = new Float64Array(n);
  for (const { ms, z } of obs) {
    const a = astro(ms);
    row[0] = 1;
    CONSTITUENTS.forEach((c, i) => {
      const { arg, f } = argument(c, a);
      row[1 + 2 * i] = f * Maths.cos(arg * RAD);
      row[2 + 2 * i] = f * Maths.sin(arg * RAD);
    });
    for (let r = 0; r < n; r++) {
      atb[r]! += row[r]! * z;
      for (let k = 0; k < n; k++) ata[r]![k]! += row[r]! * row[k]!;
    }
  }
  const x = solve(ata, atb);
  const terms: TideConstants["terms"] = {};
  CONSTITUENTS.forEach((c, i) => {
    const cos = x[1 + 2 * i]!, sin = x[2 + 2 * i]!;
    terms[c.name] = { H: Maths.hypot(cos, sin), g: norm(Maths.atan2(sin, cos) / RAD) };
  });
  return { z0: x[0]!, terms };
}

/** Gaussian elimination with partial pivoting; the matrix and vector are consumed. */
function solve(m: Float64Array[], v: Float64Array): Float64Array {
  const n = v.length;
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r]![col]!) > Math.abs(m[piv]![col]!)) piv = r;
    [m[col], m[piv]] = [m[piv]!, m[col]!];
    [v[col], v[piv]] = [v[piv]!, v[col]!];
    for (let r = col + 1; r < n; r++) {
      const k = m[r]![col]! / m[col]![col]!;
      for (let c = col; c < n; c++) m[r]![c]! -= k * m[col]![c]!;
      v[r]! -= k * v[col]!;
    }
  }
  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) {
    let s = v[r]!;
    for (let c = r + 1; c < n; c++) s -= m[r]![c]! * x[c]!;
    x[r] = s / m[r]![r]!;
  }
  return x;
}

const SEMIDIURNAL = ["M2", "S2", "N2", "K2"];

/**
 * The tide's coefficient at a moment, as SHOM reckons it (20 to 120; about 45 at mean neaps, 95 at
 * mean springs, 100 a mean spring at Brest). Here from the port's own twice-daily waves: their summed
 * amplitude at the moment, scaled so that M2 and S2 together (a mean spring) give 95.
 */
export function coefficient(k: TideConstants, ms: number): number {
  const a = astro(ms);
  let re = 0, im = 0;
  for (const c of CONSTITUENTS) {
    const term = k.terms[c.name];
    if (!term || !SEMIDIURNAL.includes(c.name)) continue;
    const { arg, f } = argument(c, a);
    re += f * term.H * Maths.cos((arg - term.g) * RAD);
    im += f * term.H * Maths.sin((arg - term.g) * RAD);
  }
  const springs = (k.terms.M2?.H ?? 0) + (k.terms.S2?.H ?? 0);
  return springs > 0 ? (95 * Maths.hypot(re, im)) / springs : 0;
}
