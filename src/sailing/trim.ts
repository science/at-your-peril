/**
 * Sail trim. Each sail is modelled as a surface whose chord makes angle `brace` with the
 * centreline; the wind produces a force normal to the chord, Cn(α), α = awa − brace.
 *
 * Square yards: brace is the yard line angle, 0..180 (90 = square; the yard can't come closer
 * than `squareLimit` to the centreline on either side). Bracing from one tack to the other passes
 * through square, as on a real ship.
 * Fore-and-aft sails: brace is signed, −90..90, + = sheeted to larboard; |brace| ≥ foreAftLimit.
 */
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
  return { x: Math.sin(b), y: -Math.cos(b) };
}

/** Forward drive per unit (q·A) for a brace and apparent wind angle. */
export function driveFactor(table: CnTable, brace: number, awa: number): number {
  return cn(table, awa - brace) * Math.sin(toRad(brace));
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

function search(rig: RigSpec, kind: SailKind, score: (b: number) => number, ranges = braceRange(rig, kind)): number {
  let best = 0, bestScore = -Infinity;
  for (const [lo, hi] of ranges) {
    for (let b = lo; b <= hi + 1e-9; b += 2) {
      const s = score(b);
      if (s > bestScore) { bestScore = s; best = b; }
    }
  }
  const [lo, hi] = ranges.find(([l, h]) => best >= l && best <= h)!;
  for (let b = Math.max(lo, best - 2); b <= Math.min(hi, best + 2) + 1e-9; b += 0.25) {
    const s = score(b);
    if (s > bestScore) { bestScore = s; best = b; }
  }
  return best;
}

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
  return search(rig, kind, (b) => driveFactor(table, b, awa), ranges);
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

/** The brace that puts the sail most aback (most sternward force), e.g. to heave to. */
export function abackBrace(rig: RigSpec, kind: SailKind, awa: number): number {
  const table = kind === "square" ? rig.cnSquare : rig.cnForeAft;
  return search(rig, kind, (b) => -driveFactor(table, b, awa));
}

/**
 * The brace that lifts the sail, to shiver it: its yard (or sheet) brought to the wind until it
 * draws nothing (angle of attack nearest zero), the nearest such brace to where it is now. Where
 * the stops keep the yard from the wind (running free), as near as it will come.
 */
export function liftBrace(rig: RigSpec, kind: SailKind, awa: number, from: number): number {
  const table = kind === "square" ? rig.cnSquare : rig.cnForeAft;
  let best = from, bestScore = Infinity;
  for (const [lo, hi] of braceRange(rig, kind)) {
    for (let b = lo; b <= hi + 1e-9; b += 0.5) {
      const s = Math.abs(cn(table, awa - b)) + 1e-4 * Math.abs(b - from);
      if (s < bestScore) { bestScore = s; best = b; }
    }
  }
  return best;
}

/** Within this many degrees of its lifting brace, a sail ordered to shiver has lifted and flogs. */
export const LIFTED_DEG = 3;

/** Trim every group to its best brace for this apparent wind (scenario setup). */
export function trimToWind(ship: ShipState, cls: ShipClass, awa: number): void {
  for (const g of TRIM_GROUPS) ship.trim[g].brace = bestBrace(cls.rig, GROUP_KIND[g], awa);
}
