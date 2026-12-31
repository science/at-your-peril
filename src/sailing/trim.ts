/**
 * Sail trim. Each sail is modelled as a surface whose chord makes angle `brace` with the
 * centreline; the wind produces a force normal to the chord, Cn(α), α = awa − brace.
 *
 * Square yards: brace is the yard line angle, 0..180 (90 = square; the yard can't come closer
 * than `squareLimit` to the centreline on either side). Bracing from one tack to the other passes
 * through square, as on a real ship.
 * Fore-and-aft sails: brace is signed, −90..90, + = sheeted to larboard; |brace| ≥ foreAftLimit.
 */
import * as Maths from "../core/maths.ts";
import { norm180, toRad } from "../core/angles.ts";
import type { CnTable, RigSpec, SailKind, ShipClass, ShipState, TrimGroupId } from "../ship/types.ts";
import { TRIM_GROUPS } from "../ship/types.ts";

/** Which kind of sail each trim group holds. */
export const GROUP_KIND: Record<TrimGroupId, SailKind> = {
  fore: "square", main: "square", mizzen: "square", head: "fore-aft", stay: "fore-aft", spanker: "fore-aft",
};

/** Normal-force coefficient for angle of attack α (deg): odd, mirrored about ±90°. */
export function cn(table: CnTable, alpha: number): number {
  const a = norm180(alpha);
  let m = Math.abs(a);
  if (m > 90) m = 180 - m;
  let value = table[table.length - 1]![1];
  for (let i = 1; i < table.length; i++) {
    const hi = table[i]!;
    if (m <= hi[0]) {
      const lo = table[i - 1]!;
      value = lo[1] + ((m - lo[0]) / (hi[0] - lo[0])) * (hi[1] - lo[1]);
      break;
    }
  }
  return a < 0 ? -value : value;
}

/** Unit normal of a sail with the given brace, in body axes (x forward, y starboard). */
export function sailNormal(brace: number): { x: number; y: number } {
  const b = toRad(brace);
  return { x: Maths.sin(b), y: -Maths.cos(b) };
}

/** Forward drive per unit (q·A) for a brace and apparent wind angle. */
export function driveFactor(table: CnTable, brace: number, awa: number): number {
  return cn(table, awa - brace) * Maths.sin(toRad(brace));
}

export function braceRange(rig: RigSpec, kind: SailKind): [number, number][] {
  return kind === "square"
    ? [[rig.squareLimit, 180 - rig.squareLimit]]
    : [[-90, -rig.foreAftLimit], [rig.foreAftLimit, 90]];
}

export const clampBrace = (rig: RigSpec, kind: SailKind, brace: number): number => {
  const ranges = braceRange(rig, kind);
  let best = brace, bestDist = Infinity;
  for (const [lo, hi] of ranges) {
    const c = Math.min(hi, Math.max(lo, brace));
    if (Math.abs(c - brace) < bestDist) { best = c; bestDist = Math.abs(c - brace); }
  }
  return best;
};

/**
 * The brace with the most drive (`sign` 1) or the most aback (`sign` -1): every 2 degrees between
 * the stops, then every quarter degree within 2 of the best of those; the first best kept.
 *
 * Not every brace is scored (T173 part 5). A brace's score moves with the wind no faster than the table is steep,
 * so its score at the nearest whole degree of wind bounds its score now, and most braces are bounded below the best
 * (`nearBest`): they could only lose, and are passed over. Those left are scored exactly as before and in the same
 * order, so the brace found is the same to the last bit (test/sailing/trim-quick.test.ts).
 */
function driveSearch(table: CnTable, awa: number, sign: 1 | -1, ranges: [number, number][]): number {
  let best = 0, bestScore = -Infinity, bestGrid: Grid | null = null, bestRange = -1, bestAt = -1;
  // The whole degree of wind nearest, 0 to 359; -1 for a wind that is no angle, which is scored the long way.
  const at = Math.abs(awa) < 1e6 ? ((Math.round(awa) % 360) + 360) % 360 : -1;
  for (let r = 0; r < ranges.length; r++) {
    const g = coarseGrid(table, ranges[r]![0], ranges[r]![1]), bs = g.b, sin = g.sin;
    if (at >= 0 && g.steep < Infinity) {
      const near = (sign === 1 ? g.nearMost : g.nearLeast)[at] ??= nearBest(table, g, sign, at);
      for (let i = 0; i < near.length; i++) {
        const k = near[i]!, d = cn(table, awa - bs[k]!) * sin[k]!, s = sign === 1 ? d : -d;
        if (s > bestScore) { bestScore = s; best = bs[k]!; bestGrid = g; bestRange = r; bestAt = k; }
      }
    } else {
      for (let k = 0; k < bs.length; k++) {
        const d = cn(table, awa - bs[k]!) * sin[k]!, s = sign === 1 ? d : -d;
        if (s > bestScore) { bestScore = s; best = bs[k]!; bestGrid = g; bestRange = r; bestAt = k; }
      }
    }
  }
  const within = ranges.findIndex(([l, h]) => best >= l && best <= h);
  if (bestGrid && within === bestRange) {
    // The quarter degrees about a brace of the grid are the same every time: kept, with their sines.
    const f = bestGrid.fine[bestAt] ??= fineGrid(ranges[within]![0], ranges[within]![1], best), bs = f.b, sin = f.sin;
    for (let k = 0; k < bs.length; k++) {
      const d = cn(table, awa - bs[k]!) * sin[k]!, s = sign === 1 ? d : -d;
      if (s > bestScore) { bestScore = s; best = bs[k]!; }
    }
    return best;
  }
  const [lo, hi] = ranges[within]!;
  for (let b = Math.max(lo, best - 2); b <= Math.min(hi, best + 2) + 1e-9; b += 0.25) {
    const d = driveFactor(table, b, awa), s = sign === 1 ? d : -d;
    if (s > bestScore) { bestScore = s; best = b; }
  }
  return best;
}

/**
 * The braces of a grid, as the steps reach them, with the sine of each: the same each step, so kept (T16). With
 * them, how steep the table is, and for each whole degree of wind the braces that can be best there (`nearBest`),
 * for the most drive and for the most aback; and the quarter degrees about each brace (`fineGrid`).
 */
interface Grid {
  b: Float64Array; sin: Float64Array;
  steep: number;
  nearMost: (Uint16Array | undefined)[]; nearLeast: (Uint16Array | undefined)[];
  fine: ({ b: Float64Array; sin: Float64Array } | undefined)[];
}
const grids = new WeakMap<CnTable, Map<number, Map<number, Grid>>>();
function coarseGrid(table: CnTable, lo: number, hi: number): Grid {
  let byLo = grids.get(table);
  if (!byLo) grids.set(table, byLo = new Map());
  let byHi = byLo.get(lo);
  if (!byHi) byLo.set(lo, byHi = new Map());
  let g = byHi.get(hi);
  if (!g) {
    const bs: number[] = [];
    for (let b = lo; b <= hi + 1e-9; b += 2) bs.push(b);
    g = { b: Float64Array.from(bs), sin: Float64Array.from(bs, (b) => Maths.sin(toRad(b))), steep: steepest(table), nearMost: [], nearLeast: [], fine: [] };
    byHi.set(hi, g);
  }
  return g;
}

/** The quarter degrees within 2 of a brace, between the stops, as driveSearch's second pass steps through them. */
function fineGrid(lo: number, hi: number, about: number): { b: Float64Array; sin: Float64Array } {
  const bs: number[] = [];
  for (let b = Math.max(lo, about - 2); b <= Math.min(hi, about + 2) + 1e-9; b += 0.25) bs.push(b);
  return { b: Float64Array.from(bs), sin: Float64Array.from(bs, (b) => Maths.sin(toRad(b))) };
}

/**
 * The steepest a table climbs or falls, in Cn for each degree of the angle of attack: Cn moves no faster than this
 * as the wind moves. Infinity where nothing bounds it: a table that does not start at nothing at 0 degrees (Cn is
 * odd, so it would jump as the wind crosses the chord) or whose corners do not climb in angle.
 */
function steepest(table: CnTable): number {
  if (table.length === 0 || table[0]![0] !== 0 || table[0]![1] !== 0) return Infinity;
  let steep = 0;
  for (let i = 1; i < table.length; i++) {
    const run = table[i]![0] - table[i - 1]![0];
    if (!(run > 0)) return Infinity;
    steep = Math.max(steep, Math.abs(table[i]![1] - table[i - 1]![1]) / run);
  }
  return Number.isFinite(steep) ? steep : Infinity;
}

/**
 * The braces of a grid that can be the best with the wind within half a degree of a whole degree `at`, in the
 * grid's order. Each brace's score there, give or take how far half a degree of wind can move it (the table's
 * steepness by the brace's sine, and a little for rounding), bounds its score now. A brace whose most is under
 * another's least cannot be the best, nor tie with it.
 */
function nearBest(table: CnTable, g: Grid, sign: 1 | -1, at: number): Uint16Array {
  const n = g.b.length, most = new Float64Array(n);
  let floor = -Infinity;
  for (let k = 0; k < n; k++) {
    const d = cn(table, at - g.b[k]!) * g.sin[k]!, s = sign === 1 ? d : -d;
    const give = g.steep * Math.abs(g.sin[k]!) * 0.5 + NEAR_SLACK;
    most[k] = s + give;
    floor = Math.max(floor, s - give);
  }
  const out: number[] = [];
  for (let k = 0; k < n; k++) if (most[k]! >= floor) out.push(k);
  return Uint16Array.from(out);
}
/** Allowed for rounding in `nearBest`'s bounds: scores are of the order of 1 and exact to about 1e-15. */
const NEAR_SLACK = 1e-9;

/**
 * The brace that gives the most forward drive for an apparent wind angle.
 *
 * For a fore-and-aft sail, square off on one side and square off on the other are one position
 * and draw alike, so drive alone cannot choose between them. The choice then turns on which is
 * found first, and the sheet is hauled across the centreline, the sail aback on the way, as the
 * wind draws past eleven points on the quarter. A rig with `leeSheets` is looked for on the lee
 * side only (and `from`, the sail's brace now, keeps it from gybing at every yaw when the wind
 * is dead aft). Both classes have it (decisions.md, 2026-12-06): without it the cutter's lugs
 * hunted from side to side on a broad reach, and the frigate's jib, staysails and spanker swung
 * across and lay aback as the wind drew onto her quarter.
 */
export function bestBrace(rig: RigSpec, kind: SailKind, awa: number, from?: number): number {
  const table = kind === "square" ? rig.cnSquare : rig.cnForeAft;
  const ranges = kind === "fore-aft" && rig.leeSheets ? leeRange(rig, awa, from) : braceRange(rig, kind);
  return driveSearch(table, awa, 1, ranges);
}

/** A fore-and-aft sail is carried by the lee until the wind is this far round the stern (degrees off the bow). */
const BY_THE_LEE = 165;

/**
 * What, beside the apparent wind, the best brace of a sail of this kind turns on: nothing (0) for a
 * square sail or a rig without `leeSheets`; for a fore-and-aft sail kept to leeward, the side it is
 * sheeted to (+1 larboard, -1 starboard). Two sails with the same answer have the same best brace.
 */
export function braceSide(rig: RigSpec, kind: SailKind, awa: number, from?: number): -1 | 0 | 1 {
  if (kind !== "fore-aft" || !rig.leeSheets) return 0;
  return leeRange(rig, awa, from)[0]![0] > 0 ? 1 : -1;
}

/**
 * Where a fore-and-aft sail can be sheeted to leeward: + (to larboard) with the wind on the
 * starboard side. Nearly dead aft, the wind's side changes with every yaw, so the sail stays on
 * the side it is on (`from`, its brace now) until the wind is well round: then she gybes.
 */
function leeRange(rig: RigSpec, awa: number, from?: number): [number, number][] {
  const a = norm180(awa);
  const toLarboard = from !== undefined && from !== 0 && Math.abs(a) > BY_THE_LEE ? from > 0 : a >= 0;
  return toLarboard ? [[rig.foreAftLimit, 90]] : [[-90, -rig.foreAftLimit]];
}

/** Goose-winged once the wind is this far round the stern (degrees off the bow), and back to leeward inside the second. */
export const WING_OUT = BY_THE_LEE, WING_IN = 150;
/** Turning faster than this (degrees a second), as in wearing, she is not goose-winged: the sails go across together. */
export const WING_TURN = 3;

/**
 * The brace of a sail set out on the side away from another sail (`other`, that sail's brace), one each side
 * before the wind (goose-winged; tickets.md, T51), or null when she is not running and it is trimmed as any other.
 * It goes out when the wind is `WING_OUT` round the stern, and stays out (`from`, its brace now, on that side)
 * until the wind draws forward of `WING_IN`, so that it does not cross with every yaw.
 */
export function wingBrace(rig: RigSpec, awa: number, from: number, other: number): number | null {
  if (other === 0) return null;
  const a = Math.abs(norm180(awa)), out = -Math.sign(other);
  const winged = from !== 0 && Math.sign(from) === out;
  if (a < WING_IN || (a < WING_OUT && !winged)) return null;
  return driveSearch(rig.cnForeAft, awa, 1, out > 0 ? [[rig.foreAftLimit, 90]] : [[-90, -rig.foreAftLimit]]);
}

/** The brace that puts the sail most aback (most sternward force), e.g. to heave to. */
export function abackBrace(rig: RigSpec, kind: SailKind, awa: number): number {
  const table = kind === "square" ? rig.cnSquare : rig.cnForeAft;
  return driveSearch(table, awa, -1, braceRange(rig, kind));
}

/**
 * The brace that lifts the sail, to shiver it: its yard (or sheet) brought to the wind until it
 * draws nothing (angle of attack nearest zero), the nearest such brace to where it is now. Where
 * the stops keep the yard from the wind (running free), as near as it will come.
 */
export function liftBrace(rig: RigSpec, kind: SailKind, awa: number, from: number): number {
  const table = kind === "square" ? rig.cnSquare : rig.cnForeAft;
  const ranges = braceRange(rig, kind);
  // Every half degree between the stops is a candidate, and the first with the least score wins. Only
  // those near where the wind is along the chord can win: the score at the candidates nearest those
  // places, and at the stops, bounds the winner's; from it, how far off the chord a candidate may lie
  // and still tie (`liftWithin`). The candidates further off are passed over: they could only lose.
  const bound = liftBound(table);
  if (bound && ranges.every(([lo]) => Number.isInteger(2 * lo) && Math.abs(lo) < 1e6)) return liftOnGrid(ranges, table, awa, bound, from);
  let near = Infinity;
  if (bound) {
    for (const [lo, hi] of ranges) {
      let last = lo;
      for (let b = lo; b <= hi + 1e-9; b += 0.5) {
        if (b === lo || offChord(awa - b) <= 0.25 + 1e-9) near = Math.min(near, liftScore(table, awa, from, b));
        last = b;
      }
      near = Math.min(near, liftScore(table, awa, from, last));
    }
  }
  const within = bound ? liftWithin(bound, near) : 90;
  let best = from, bestScore = Infinity;
  for (const [lo, hi] of ranges) {
    for (let b = lo; b <= hi + 1e-9; b += 0.5) {
      if (within < 90 && offChord(awa - b) > within) continue;
      const s = liftScore(table, awa, from, b);
      if (s < bestScore) { bestScore = s; best = b; }
    }
  }
  return best;
}

/**
 * The brace of a sail eased (T222): `share` of the way from `drawing`, where it draws best, to where it lifts. The
 * yard is checked in, or the sheet eased off to leeward, toward the wind until less of it fills the sail; where the
 * stops keep it from the wind (running free), as near as it will come. A sheet is never hauled across to weather.
 */
export function easedBrace(rig: RigSpec, kind: SailKind, awa: number, drawing: number, share: number): number {
  let lifts: number;
  if (kind === "square") lifts = clampBrace(rig, kind, ((norm180(awa) % 180) + 180) % 180);
  else lifts = (Math.sign(drawing) || 1) * Math.max(rig.foreAftLimit, Math.min(90, Math.abs(norm180(awa))));
  return drawing + share * (lifts - drawing);
}

/**
 * liftBrace where each stop is a whole number of half degrees: the candidates `lo + k / 2` are then
 * exactly those the half-degree steps reach, so the ones near the chord are found by their number.
 */
function liftOnGrid(ranges: [number, number][], table: CnTable, awa: number, bound: LiftBound, from: number): number {
  // The last step of each range, as `b <= hi + 1e-9` stops the steps.
  const last = ranges.map(([lo, hi]) => {
    let k = Math.max(0, Math.floor(2 * (hi - lo)));
    while (lo + 0.5 * (k + 1) <= hi + 1e-9) k++;
    while (k > 0 && lo + 0.5 * k > hi + 1e-9) k--;
    return k;
  });
  let near = Infinity;
  ranges.forEach(([lo, hi], r) => {
    near = Math.min(near, liftScore(table, awa, from, lo), liftScore(table, awa, from, lo + 0.5 * last[r]!));
    for (const c of chords(awa, lo, hi, 1)) {
      const k = Math.round(2 * (c - lo));
      for (const j of [k - 1, k, k + 1]) if (j >= 0 && j <= last[r]!) near = Math.min(near, liftScore(table, awa, from, lo + 0.5 * j));
    }
  });
  const within = liftWithin(bound, near);
  let best = from, bestScore = Infinity;
  ranges.forEach(([lo, hi], r) => {
    if (within >= 90) {
      for (let k = 0; k <= last[r]!; k++) {
        const b = lo + 0.5 * k, s = liftScore(table, awa, from, b);
        if (s < bestScore) { bestScore = s; best = b; }
      }
      return;
    }
    let next = 0; // in order, each candidate once, however near two places lie
    for (const c of chords(awa, lo, hi, within + 1)) {
      const start = Math.max(next, Math.ceil(2 * (c - within - lo)) - 1), end = Math.min(last[r]!, Math.floor(2 * (c + within - lo)) + 1);
      next = Math.max(next, end + 1);
      for (let k = start; k <= end; k++) {
        const b = lo + 0.5 * k;
        if (offChord(awa - b) > within) continue;
        const s = liftScore(table, awa, from, b);
        if (s < bestScore) { bestScore = s; best = b; }
      }
    }
  });
  return best;
}

/** A candidate's score in liftBrace: how much the sail draws, and a little for how far the yard must go. */
function liftScore(table: CnTable, awa: number, from: number, b: number): number {
  return Math.abs(cn(table, awa - b)) + 1e-4 * Math.abs(b - from);
}

/** Where the wind lies along the chord (either face) within `reach` of the range from `lo` to `hi`, lowest first. */
function chords(awa: number, lo: number, hi: number, reach: number): number[] {
  const out: number[] = [];
  for (let n = Math.ceil((awa - hi - reach) / 180); awa - 180 * n >= lo - reach; n++) out.unshift(awa - 180 * n);
  return out;
}

/** How far an angle of attack lies from the chord, either face (degrees, 0 to 90): what `cn` reads its table at. */
function offChord(alpha: number): number {
  return Math.abs(alpha - 180 * Math.round(alpha / 180));
}

/** A table's corners, and the least Cn from each corner to 90 degrees: what bounds |Cn| below past an angle. */
interface LiftBound { m: number[]; v: number[]; least: number[] }
const liftBounds = new WeakMap<CnTable, LiftBound | null>();

/** The bound for a table, or null where it does not start at nothing or goes below it (then every candidate is scored). */
function liftBound(table: CnTable): LiftBound | null {
  let b = liftBounds.get(table);
  if (b !== undefined) return b;
  const m = table.map((p) => p[0]), v = table.map((p) => p[1]);
  const ok = m[0] === 0 && v[0] === 0 && v.every((x) => x >= 0) && m.every((x, i) => i === 0 || x > m[i - 1]!);
  if (ok) {
    const least = [...v];
    for (let i = least.length - 2; i >= 0; i--) least[i] = Math.min(least[i]!, least[i + 1]!);
    b = { m, v, least };
  }
  else b = null;
  liftBounds.set(table, b);
  return b;
}

/**
 * The furthest off the chord (degrees) |Cn| can be as little as `score`: past it every candidate's
 * score is greater, with a margin for rounding. 90 where nothing can be ruled out.
 */
function liftWithin(bound: LiftBound, score: number): number {
  const { m, v, least } = bound, s = score + 1e-9, n = m.length - 1;
  if (!(s < least[n]!)) return 90; // the table's tail is held past its last corner
  let j = 0;
  while (least[j + 1]! <= s) j++;
  // From corner j to j + 1 the table rises from v[j] (no more than s) past s, and stays past it.
  return m[j]! + ((s - v[j]!) / (v[j + 1]! - v[j]!)) * (m[j + 1]! - m[j]!) + 1e-6;
}

/** Within this many degrees of its lifting brace, a sail ordered to shiver has lifted and flogs. */
export const LIFTED_DEG = 3;

/** Trim every group to its best brace for this apparent wind (scenario setup). */
export function trimToWind(ship: ShipState, cls: ShipClass, awa: number): void {
  for (const g of TRIM_GROUPS) ship.trim[g].brace = bestBrace(cls.rig, GROUP_KIND[g], awa);
}
