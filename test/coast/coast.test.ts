import { describe, expect, it } from "vitest";
import { fromLatLon, toLatLon } from "../../src/core/geo.ts";
import { bottomAt, chartedDepth, depthAt } from "../../src/coast/coast.ts";
import { BANK, PINNACLE, ROCK_CELL, TEST_ORIGIN, shoreDepth, testCoast } from "./support.ts";

const sea = { origin: TEST_ORIGIN, coast: testCoast(), t: 0 };

describe("the sea floor's lookups (the-coast.md, CS1)", () => {
  it("gives deep water offshore, drying ground at the shore and land inland", () => {
    expect(chartedDepth(sea, { x: 0, y: 900 })).toBeCloseTo(shoreDepth(900), 0);
    expect(chartedDepth(sea, { x: 0, y: -300 })).toBeLessThan(0);
    expect(chartedDepth(sea, { x: 0, y: -300 })).toBeGreaterThan(-3);
    expect(chartedDepth(sea, { x: 0, y: -950 })).toBeLessThan(-8);
  });

  it("varies smoothly between cell centres on sand", () => {
    const a = chartedDepth(sea, { x: 10, y: 500 }), b = chartedDepth(sea, { x: 10, y: 520 });
    expect(b).toBeGreaterThan(a);
    expect(b - a).toBeCloseTo((20 * 20) / 1200, 1);
  });

  it("finds the bank and says it is sand", () => {
    expect(chartedDepth(sea, { x: BANK.x, y: BANK.y })).toBeCloseTo(BANK.depth, 1);
    expect(bottomAt(sea, { x: BANK.x, y: BANK.y })).toBe("sand");
  });

  it("keeps a rock's least depth over the whole of its cell, not blended with its neighbours", () => {
    for (const [dx, dy] of [[0, 0], [24, 24], [-24, 20], [20, -24]]) {
      expect(chartedDepth(sea, { x: ROCK_CELL.x + dx!, y: ROCK_CELL.y + dy! })).toBeCloseTo(ROCK_CELL.depth, 5);
    }
    expect(bottomAt(sea, { x: ROCK_CELL.x, y: ROCK_CELL.y })).toBe("rock");
  });

  it("finds a pinnacle smaller than a cell, between the cells, and only close to it", () => {
    expect(chartedDepth(sea, PINNACLE)).toBeCloseTo(PINNACLE.least, 5);
    expect(chartedDepth(sea, { x: PINNACLE.x + 5, y: PINNACLE.y })).toBeCloseTo(PINNACLE.least, 5);
    expect(bottomAt(sea, PINNACLE)).toBe("rock");
    expect(chartedDepth(sea, { x: PINNACLE.x + 30, y: PINNACLE.y })).toBeGreaterThan(10);
    expect(bottomAt(sea, { x: PINNACLE.x + 30, y: PINNACLE.y })).toBe("sand");
  });

  it("holds the edge's depth beyond the grid", () => {
    expect(chartedDepth(sea, { x: 0, y: 5000 })).toBeCloseTo(chartedDepth(sea, { x: 0, y: 975 }), 5);
  });

  it("finds the same place in a world about another origin", () => {
    const origin = { lat: 50.01, lon: -4.3 };
    const world = { origin, coast: testCoast(), t: 0 };
    const p = fromLatLon(origin, toLatLon(TEST_ORIGIN, { x: BANK.x, y: BANK.y }));
    expect(chartedDepth(world, p)).toBeCloseTo(BANK.depth, 1);
  });

  it("is bottomless with no coast", () => {
    const open = { origin: TEST_ORIGIN, t: 0 };
    expect(chartedDepth(open, { x: 0, y: 0 })).toBe(Infinity);
    expect(depthAt(open, { x: 0, y: 0 })).toBe(Infinity);
    expect(bottomAt(open, { x: 0, y: 0 })).toBe("unknown");
  });

  it("the water at a point is the charted depth with no tide yet", () => {
    expect(depthAt(sea, { x: 0, y: 900 })).toBe(chartedDepth(sea, { x: 0, y: 900 }));
  });
});
