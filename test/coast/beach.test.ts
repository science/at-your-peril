/**
 * The beach and the surf (docs/design/night-and-boats.md, NB6), on the fixture bay: where the sea breaks and how
 * high, which ground is beach, and the water's edge moving out on the ebb and back on the flood.
 */
import { describe, expect, it } from "vitest";
import { depthAt, tideHeight } from "../../src/coast/coast.ts";
import { breakerHeight, isBeach, surfLine, waterEdge } from "../../src/coast/beach.ts";
import { FIXTURE_BEACH, FIXTURE_ORIGIN, FIXTURE_POINTS, fixtureBay } from "./support.ts";

const EPOCH = Date.UTC(1796, 10, 29, 8, 10);
const bay = (t = 0) => ({ origin: FIXTURE_ORIGIN, coast: fixtureBay(), t, epoch: EPOCH });
const OFFSHORE = { x: 0, y: 1500 };
const INLAND = { x: 0, y: -900 };

/** The first high and low water after game time 0, to ten minutes (s). */
function turns(w: ReturnType<typeof bay>): { high: number; low: number } {
  const z = (t: number) => tideHeight(w, t, FIXTURE_BEACH);
  let high = NaN, low = NaN;
  for (let t = 600; t < 2 * 86400 && (isNaN(high) || isNaN(low)); t += 600) {
    if (isNaN(high) && z(t) >= z(t - 600) && z(t) >= z(t + 600)) high = t;
    if (isNaN(low) && z(t) <= z(t - 600) && z(t) <= z(t + 600)) low = t;
  }
  return { high, low };
}

describe("the surf", () => {
  it("is none in deep water, and the sea's height where it first breaks", () => {
    const w = bay();
    expect(breakerHeight(w, OFFSHORE, 1)).toBe(0);
    const line = surfLine(w, OFFSHORE, INLAND, 1)!;
    expect(depthAt(w, line)).toBeCloseTo(1 / 0.78, 1);
    expect(breakerHeight(w, { x: line.x, y: line.y - 1 }, 1)).toBeCloseTo(1, 1);
  });

  it("lessens as the water shoals inside the surf line, and is none on dry sand", () => {
    const w = bay();
    const line = surfLine(w, OFFSHORE, INLAND, 1)!;
    const edge = waterEdge(w, OFFSHORE, INLAND)!;
    const between = { x: 0, y: (line.y + edge.y) / 2 };
    expect(breakerHeight(w, between, 1)).toBeLessThan(0.9);
    expect(breakerHeight(w, between, 1)).toBeGreaterThan(0);
    expect(breakerHeight(w, { x: 0, y: edge.y - 20 }, 1)).toBe(0);
  });

  it("a bigger sea breaks further out", () => {
    const w = bay();
    expect(surfLine(w, OFFSHORE, INLAND, 2)!.y).toBeGreaterThan(surfLine(w, OFFSHORE, INLAND, 0.5)!.y);
  });

  it("no sea, no surf", () => {
    expect(surfLine(bay(), OFFSHORE, INLAND, 0)).toBeNull();
  });
});

describe("the beach", () => {
  it("is the cove's sand that dries; not the points' rock, nor the deep water, nor the land above the tide", () => {
    const w = bay();
    expect(isBeach(w, { x: 0, y: -100 })).toBe(true);
    expect(isBeach(w, { x: FIXTURE_POINTS.west.x, y: -100 })).toBe(false);
    expect(isBeach(w, OFFSHORE)).toBe(false);
    expect(isBeach(w, { x: 0, y: -900 })).toBe(false);
  });
});

describe("the water's edge", () => {
  it("moves out down the beach on the ebb and back up it on the flood", () => {
    const w = bay();
    const { high, low } = turns(w);
    const atHigh = waterEdge(w, OFFSHORE, INLAND, high)!;
    const atLow = waterEdge(w, OFFSHORE, INLAND, low)!;
    expect(atHigh.y).toBeLessThan(atLow.y - 200);
    // The beach slopes 1 in 50: the edge stands where the charted height is the tide's.
    expect(-depthAt(w, atHigh, high)).toBeCloseTo(0, 1);
    const mid = (high + low) / 2;
    const between = waterEdge(w, OFFSHORE, INLAND, mid)!;
    expect(between.y).toBeGreaterThan(atHigh.y);
    expect(between.y).toBeLessThan(atLow.y);
  });

  it("is none from a dry start, nor along a line afloat all the way", () => {
    const w = bay();
    expect(waterEdge(w, INLAND, OFFSHORE)).toBeNull();
    expect(waterEdge(w, OFFSHORE, { x: 0, y: 2500 })).toBeNull();
  });
});
