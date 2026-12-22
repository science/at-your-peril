/**
 * The trim searches made quicker (T16) give the same brace, to the last bit, as the long way they
 * replaced: every grid point of the stops scored, the first best kept. The game must not change at
 * all, so these compare with `toBe`, never `toBeCloseTo`.
 */
import { describe, expect, it } from "vitest";
import { abackBrace, bestBrace, braceRange, driveFactor, liftBrace } from "../../src/sailing/trim.ts";
import { cn } from "../../src/sailing/trim.ts";
import { norm180 } from "../../src/core/angles.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import type { CnTable, RigSpec, SailKind } from "../../src/ship/types.ts";

/** liftBrace as it was: every half degree between the stops scored. */
function liftBraceLongWay(rig: RigSpec, kind: SailKind, awa: number, from: number): number {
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

/** The drive search as it was: a closure scored every 2 degrees, then every quarter degree about the best. */
function searchLongWay(rig: RigSpec, kind: SailKind, score: (b: number) => number, ranges = braceRange(rig, kind)): number {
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

/** Wind angles: a fine sweep round the compass at an awkward step, and the edges. */
const AWAS = [...Array.from({ length: 1000 }, (_, i) => -180 + i * 0.3607), -180, 180, 0, 90, -90, 179.999, -0.001, 1e-9, 360.25, -400.1];

/** Rigs to try: every class's, with the yard's stop shifted as a poor crew's is, and tables of odd shapes. */
function rigs(): { name: string; rig: RigSpec }[] {
  const out: { name: string; rig: RigSpec }[] = [];
  for (const cls of SHIP_CLASSES) {
    out.push({ name: cls.id, rig: cls.rig });
    out.push({ name: `${cls.id}, stops shifted`, rig: { ...cls.rig, squareLimit: cls.rig.squareLimit + 3.3, foreAftLimit: cls.rig.foreAftLimit + 0.7 } });
  }
  const odd = (cnSquare: CnTable, cnForeAft: CnTable) => ({ ...SHIP_CLASSES[0]!.rig, cnSquare, cnForeAft });
  out.push({ name: "a table that dips again", rig: odd([[0, 0], [10, 0.8], [30, 0.02], [60, 0.5], [90, 0.01]], [[0, 0], [5, 0.001], [40, 0.6], [90, 0]]) });
  out.push({ name: "a table that does not start at nothing", rig: odd([[2, 0.1], [20, 0.6], [90, 1]], [[1, -0.2], [30, 1], [90, 1.2]]) });
  out.push({ name: "a flat table", rig: odd([[0, 0], [90, 0]], [[0, 0], [45, 0], [90, 0]]) });
  return out;
}

describe("liftBrace made quick", () => {
  it("finds the same lifting brace as every half degree scored, for every rig, sail, wind and starting brace", () => {
    let compared = 0;
    for (const { name, rig } of rigs()) {
      for (const kind of ["square", "fore-aft"] as const) {
        for (const awa of AWAS) {
          for (const from of [0, 30, 60, 90, 145.5, -45, -88.3, 12.25]) {
            const want = liftBraceLongWay(rig, kind, awa, from), got = liftBrace(rig, kind, awa, from);
            if (got !== want) expect({ name, kind, awa, from, got }).toEqual({ name, kind, awa, from, got: want });
            compared++;
          }
        }
      }
    }
    expect(compared).toBeGreaterThan(100_000);
  });
});

describe("the drive searches made quick", () => {
  it("bestBrace and abackBrace find the same brace as the closure scored the long way, for every rig, sail and wind", () => {
    let compared = 0;
    for (const { name, rig } of rigs()) {
      for (const kind of ["square", "fore-aft"] as const) {
        const table = kind === "square" ? rig.cnSquare : rig.cnForeAft;
        for (const awa of AWAS) {
          const aback = abackBrace(rig, kind, awa), wantAback = searchLongWay(rig, kind, (b) => -driveFactor(table, b, awa));
          if (aback !== wantAback) expect({ name, kind, awa, aback }).toEqual({ name, kind, awa, aback: wantAback });
          for (const from of [undefined, 30, -30, 0]) {
            const lee = kind === "fore-aft" && rig.leeSheets;
            const a = norm180(awa); // as leeRange reads it
            const ranges = lee ? (from !== undefined && from !== 0 && Math.abs(a) > 165 ? from > 0 : a >= 0) ? [[rig.foreAftLimit, 90]] as [number, number][] : [[-90, -rig.foreAftLimit]] as [number, number][] : braceRange(rig, kind);
            const want = searchLongWay(rig, kind, (b) => driveFactor(table, b, awa), ranges), got = bestBrace(rig, kind, awa, from);
            if (got !== want) expect({ name, kind, awa, from, got }).toEqual({ name, kind, awa, from, got: want });
            compared++;
          }
        }
      }
    }
    expect(compared).toBeGreaterThan(50_000);
  });
});

describe("the drive searches passing over braces that cannot be best (T173 part 5)", () => {
  // The search keeps, for each whole degree of wind, the braces that can be best within half a degree of it. So the
  // winds to try are those at the edges of each whole degree's reach, where a kept brace is furthest from its bound,
  // and a fine sweep between.
  const EDGES = Array.from({ length: 361 }, (_, i) => -180 + i).flatMap((d) => [d, d + 0.5, d - 0.5, d + 0.4999999, d - 0.4999999, d + 0.25, d + 1e-7]);
  const SWEEP = Array.from({ length: 7200 }, (_, i) => -180 + i * 0.05 + 0.0137);

  it("finds the same brace as every brace scored, at the edges of every whole degree of wind and between", () => {
    let compared = 0;
    for (const { name, rig } of rigs()) {
      for (const kind of ["square", "fore-aft"] as const) {
        const table = kind === "square" ? rig.cnSquare : rig.cnForeAft;
        for (const awa of [...EDGES, ...SWEEP]) {
          const aback = abackBrace(rig, kind, awa), wantAback = searchLongWay(rig, kind, (b) => -driveFactor(table, b, awa));
          if (aback !== wantAback) expect({ name, kind, awa, aback }).toEqual({ name, kind, awa, aback: wantAback });
          // Both ranges of a fore-and-aft sail at once (a rig without lee sheets), and each side alone.
          const free = { ...rig, leeSheets: false };
          const got = bestBrace(free, kind, awa), want = searchLongWay(free, kind, (b) => driveFactor(table, b, awa));
          if (got !== want) expect({ name, kind, awa, got }).toEqual({ name, kind, awa, got: want });
          compared += 2;
        }
      }
    }
    expect(compared).toBeGreaterThan(500_000);
  }, 120_000);
});

