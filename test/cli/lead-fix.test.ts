/**
 * Finding her place along the landing's shore by the lead alone (J6's agent UAT of mission 2, 2026-12-18): the same
 * casts matched the chart either side of the cove, and the fix came out 2.5 miles along the coast. A run of casts, a
 * cable apart, standing in, is matched against the chart the captain is given (COVE_CHART, its soundings printed by
 * chartCoast): every sounding that agrees with a cast, within a fathom and by its bottom's letter, lies on her side.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { bottomAt, BOTTOM_LETTERS, chartedDepth } from "../../src/coast/coast.ts";
import { fromLatLon } from "../../src/core/geo.ts";
import { CABLE } from "../../src/core/units.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";
import { chartCoast } from "../../src/present/chart-coast.ts";
import type { World } from "../../src/orders/world.ts";

/** West of the west point, the cove's line, east of the east point (m east of the cove). */
const SIDES = { west: -2500, cove: 0, east: 2500 } as const;
const sideOf = (x: number) => (x < -1300 ? "west" : x > 1300 ? "east" : x > -900 && x < 900 ? "cove" : "between");

/** The sides of the bay whose printed soundings agree with a run of five casts standing in from `y` at easting `x`. */
function matches(world: World, x: number, y: number): Set<string> {
  const printed = chartCoast(world)!.soundings.map((s) => ({ ...fromLatLon(world.origin, s), fathoms: s.fathoms, bottom: s.bottom }));
  const sides = new Set<string>();
  // The casts as the lead finds them at low water: the true depth, the true bottom.
  const casts = [0, 1, 2, 3, 4].map((k) => ({ x, y: y - k * CABLE })).map((p) => ({ fathoms: chartedDepth({ ...world, coast: { ...world.coast!, chart: undefined } }, p) / FATHOM, bottom: BOTTOM_LETTERS[bottomAt({ ...world, coast: { ...world.coast!, chart: undefined } }, p)] }));
  // Each printed sounding that could be the first cast, with soundings agreeing with the rest along the same run.
  for (const s of printed) {
    const agree = (c: (typeof casts)[number], p: { fathoms: number; bottom?: string }) => Math.abs(p.fathoms - c.fathoms) <= 2 && p.bottom === c.bottom;
    if (!agree(casts[0]!, s)) continue;
    // The casts that fall near a printed sounding are compared with it; those that fall between soundings are not.
    const near = casts.map((c, k) => ({ c, by: printed.filter((p) => Math.hypot(p.x - s.x, p.y - (s.y - k * CABLE)) < 1.5 * CABLE) })).filter((n) => n.by.length);
    const along = near.length >= 3 && near.every((n) => n.by.some((p) => agree(n.c, p)));
    if (along) sides.add(sideOf(s.x));
  }
  return sides;
}

describe("her place along the shore by the lead alone (J6's UAT)", () => {
  for (const [level, make] of [["the landing", landingLevel], ["the pickup", pickupLevel]] as const) {
    it(`${level}: a run of casts standing in agrees with the chart on her own side of the cove only`, () => {
      const w = make(1);
      for (const [side, x] of Object.entries(SIDES)) for (const y of [2200, 2800]) {
        const found = matches(w, x, y);
        expect(found.has(side), `${side}, ${y} m out`).toBe(true);
        expect([...found].filter((s) => s !== side && s !== "between"), `${side}, ${y} m out`).toEqual([]);
      }
    });
  }
});
