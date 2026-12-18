/**
 * Taking a departure (night-and-boats.md, E2 item 5): the captain gives the master a point he knows, and the
 * reckoning runs on from it: a place's bearing and distance, two places' bearings crossed, or a position.
 */
import { describe, expect, it } from "vitest";
import { COVE, landingLevel } from "../../src/cli/landing-level.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { crossBearings, takeDeparture } from "../../src/orders/departure.ts";
import { ours } from "../../src/orders/world.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { graticuleOf, periodChart } from "../../src/coast/period-chart.ts";
import { chartOf } from "../../src/orders/chart.ts";

const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe("taking a departure", () => {
  it("from a place's bearing and distance: she is that far back along the bearing from it", () => {
    const w = landingLevel(6);
    const said = takeDeparture(w, { kind: "bearing", place: "cove", bearing: 180, nm: 2 });
    expect(near(reckonedOf(w), { x: COVE.x, y: COVE.y + 2 * NAUTICAL_MILE })).toBeLessThan(1);
    expect(w.reckoned!.departure).toMatchObject({ t: w.t });
    expect(said).toMatch(/^Very good, sir: I take my departure from the cove south\. That puts her .* of where I had her\. Within half a mile, by that\.$/);
  });

  it("from two bearings crossed, where the lines drawn back from the two places meet", () => {
    const w = landingLevel(6), me = ours(w).ship;
    const west = w.levelOrders!.places!.find((p) => p.id === "west-point")!, east = w.levelOrders!.places!.find((p) => p.id === "east-point")!;
    const b = (p: { x: number; y: number }) => (Math.atan2(p.x - me.x, p.y - me.y) * 180) / Math.PI;
    const fix = crossBearings(west, b(west), east, b(east));
    // At three miles the two points subtend too narrow an angle to cross well.
    expect(fix).toBeNull();
    me.y = 1500;
    const said = takeDeparture(w, { kind: "cross", a: { place: "west-point", bearing: b(west) }, b: { place: "east-point", bearing: b(east) } });
    expect(said).toMatch(/departure from the west point and the east point/);
    expect(near(reckonedOf(w), me)).toBeLessThan(1);
  });

  it("from a latitude and longitude, read off the chart's printed lines", () => {
    const w = landingLevel(6), me = ours(w).ship, at = toLatLon(w.origin, me), g = graticuleOf(w.coast!);
    takeDeparture(w, { kind: "position", lat: at.lat + g.dLat, lon: at.lon + g.dLon });
    expect(near(reckonedOf(w), me)).toBeLessThan(1);
  });

  it("asks from what when given nothing, and says so when a place is not on his chart", () => {
    const w = landingLevel(6), was = { ...reckonedOf(w) };
    expect(takeDeparture(w, null)).toMatch(/^From what, sir\?/);
    expect(takeDeparture(w, { kind: "bearing", place: "harbour", bearing: 0, nm: 1 })).toMatch(/don't have/);
    expect(reckonedOf(w)).toEqual(was);
  });

  it("says when the fix agrees with his reckoning", () => {
    const w = landingLevel(6), r = reckonedOf(w), at = toLatLon(w.origin, r);
    expect(takeDeparture(w, { kind: "position", lat: at.lat, lon: at.lon })).toMatch(/agrees with my reckoning/);
  });
});

describe("a departure on the chart (J6's UAT, 2026-12-18)", () => {
  it("is pencilled as a fix; one that moves her more than a cable keeps where the reckoning had her, for the track's end", () => {
    const w = landingLevel(6), was = reckonedOf(w);
    takeDeparture(w, { kind: "bearing", place: "cove", bearing: 180, nm: 2 });
    const fix = chartOf(w).marks.filter((m) => m.kind === "position").at(-1)!;
    expect(fix).toMatchObject({ by: "departure", fixed: true, t: w.t });
    expect(near(fix as { x: number; y: number }, { x: COVE.x, y: COVE.y + 2 * NAUTICAL_MILE })).toBeLessThan(1);
    if (fix.kind !== "position") throw new Error("a position");
    expect(near(fix.from!, was)).toBeLessThan(1);
    takeDeparture(w, { kind: "bearing", place: "cove", bearing: 180, nm: 2 });
    const again = chartOf(w).marks.filter((m) => m.kind === "position").at(-1)!;
    expect(again.kind === "position" && again.from).toBeFalsy();
  });

  it("a latitude and longitude read off the chart's printed lines is plotted by them: the sheet's error taken back off", () => {
    const w = landingLevel(6), me = ours(w).ship;
    w.coast = { ...w.coast!, chart: periodChart(w.coast!, { block: 4, sheet: { dx: 400, dy: -300, rot: 0 } }) };
    const read = toLatLon(w.origin, { x: me.x + 400, y: me.y - 300 });
    takeDeparture(w, { kind: "position", lat: read.lat, lon: read.lon });
    expect(near(reckonedOf(w), me)).toBeLessThan(1);
  });
});
