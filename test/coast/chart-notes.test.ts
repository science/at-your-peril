import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { castLead, FATHOM, stopLead } from "../../src/orders/lead.ts";
import { BOTTOMS, chartBottom, chartSays, chartedDepth, coastPoint, type Coast } from "../../src/coast/coast.ts";
import { NOTE_DOUBT, NOTE_RADIUS } from "../../src/orders/chart-notes.ts";
import { knownPoint } from "../../src/orders/dead-reckoning.ts";
import type { PeriodChart } from "../../src/coast/period-chart.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { TEST_ORIGIN, testCoast } from "./support.ts";

/** The test bay with a chart that gives five metres more water everywhere than there is, and gravel for sand. */
function wrongChart(): Coast {
  const coast = testCoast();
  const chart: PeriodChart = { ...coast, name: "test bay, the period chart", depth: coast.depth.map((d) => d + 50), bottom: coast.bottom.map(() => BOTTOMS.indexOf("gravel")), sheet: { dx: 0, dy: 0, rot: 0 }, rocks: [] };
  return { ...coast, chart };
}

/** The sloop lying still at (x, y) on the test bay under the wrong chart, the master's doubt `doubt` m. */
function sloopAt(x: number, y: number, doubt: number): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 90, speedKn: 0,
    wind: { from: 0, kn: 3 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: wrongChart(),
  });
  Object.assign(w.ships[0]!.ship, { x, y });
  knownPoint(w, doubt, { kind: "fix" });
  w.reckoned!.x = x; w.reckoned!.y = y;
  return w;
}

/** One cast of the lead, the master's own lead kept out of it. */
function oneCast(w: World): void {
  const v = ours(w);
  stopLead(w, v);
  castLead(w, v);
  sail(w, 60);
}

describe("the captain's chart learns from his own casts (T103)", () => {
  it("writes a cast onto the chart, reduced to low water, while the master is sure of her place", () => {
    const w = sloopAt(0, 200, 100);
    const at = { x: 0, y: 200 };
    expect(chartSays(w, at)).toBeCloseTo(chartedDepth(w, at) + 5, 0); // the old chart: five metres too deep
    oneCast(w);
    expect(w.chartNotes).toHaveLength(1);
    // The truth is about 6.7 m at datum; the lead reads within half a fathom.
    expect(Math.abs(chartSays(w, at) - chartedDepth(w, at))).toBeLessThan(FATHOM);
    expect(chartBottom(w, at)).toBe("sand");
  });

  it("does not write a cast while the master is in doubt of her place by more than two cables", () => {
    const w = sloopAt(0, 200, NOTE_DOUBT + 50);
    oneCast(w);
    expect(w.chartNotes ?? []).toHaveLength(0);
    expect(chartSays(w, { x: 0, y: 200 })).toBeCloseTo(chartedDepth(w, { x: 0, y: 200 }) + 5, 0);
  });

  it("is written where the master reckons her, and stands for the water about it", () => {
    const w = sloopAt(0, 200, 100);
    w.reckoned!.x = 60; // he has her 60 m east of where she is
    oneCast(w);
    const note = w.chartNotes![0]!;
    expect(note.x).toBeCloseTo(coastPoint(w, { x: 60, y: 200 }).x, 0);
    const near = { x: 60, y: 200 + NOTE_RADIUS - 10 }, far = { x: 60, y: 200 + NOTE_RADIUS + 60 };
    expect(chartSays(w, near)).toBeCloseTo(note.depth, 5);
    expect(chartSays(w, far)).toBeCloseTo(chartedDepth(w, far) + 5, 0);
  });

  it("writes one note for a spot, not one for every cast there", () => {
    const w = sloopAt(0, 200, 100);
    oneCast(w);
    oneCast(w);
    expect(w.chartNotes).toHaveLength(1);
  });

  it("writes no bottom as at least the line's depth, keeping the chart's where it gives more", () => {
    const w = sloopAt(0, 900, 100); // eighteen metres and more: deeper than the chart can be wrong by here
    w.chartNotes = [{ t: 0, x: coastPoint(w, { x: 0, y: 200 }).x, y: coastPoint(w, { x: 0, y: 200 }).y, depth: 40, deeper: true }];
    expect(chartSays(w, { x: 0, y: 200 })).toBe(40);
    w.chartNotes = [{ t: 0, x: coastPoint(w, { x: 0, y: 200 }).x, y: coastPoint(w, { x: 0, y: 200 }).y, depth: 2, deeper: true }];
    expect(chartSays(w, { x: 0, y: 200 })).toBeCloseTo(chartedDepth(w, { x: 0, y: 200 }) + 5, 0);
  });
});
