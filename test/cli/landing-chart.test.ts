/**
 * The landing's chart (the coordinator's item 1, the landing at the chart; 21's ChartSpec.soundings): the captain's
 * chart of the bay is a period chart, sounded thickly over the cove's approaches where ships went in and thinly in
 * the offing, so the casts can be laid against it.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { chartCoast } from "../../src/present/chart-coast.ts";
import { fromLatLon } from "../../src/core/geo.ts";

/** The chart's soundings within `r` of a point, in the plane. */
function soundingsNear(w: ReturnType<typeof landingLevel>, at: { x: number; y: number }, r: number): number {
  const c = chartCoast(w)!;
  return c.soundings.filter((s) => {
    const p = fromLatLon(w.coast!.origin, { lat: s.lat, lon: s.lon });
    return Math.hypot(p.x - at.x, p.y - at.y) <= r;
  }).length;
}

describe("the landing's chart of the bay", () => {
  it("is a period chart, on the landing and the pickup, and not on the anchorage's bay", () => {
    expect(landingLevel(3).coast!.chart).toBeDefined();
    expect(pickupLevel(3).coast!.chart).toBeDefined();
    expect(anchorageLevel(3).coast!.chart).toBeUndefined();
  });

  it("is sounded about twice as close over the cove's approaches as in the offing", () => {
    const w = landingLevel(3);
    const near = soundingsNear(w, { x: -1000, y: 1500 }, 900), far = soundingsNear(w, { x: 0, y: 5500 }, 900);
    expect(far).toBeGreaterThan(0);
    expect(near).toBeGreaterThanOrEqual(3 * far);
  });
});
