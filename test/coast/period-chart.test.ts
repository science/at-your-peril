import { describe, expect, it } from "vitest";
import { chartedDepth, chartSays, type Coast } from "../../src/coast/coast.ts";
import { periodChart, type ChartSpec } from "../../src/coast/period-chart.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";
import { PINNACLE, TEST_ORIGIN, testCoast } from "./support.ts";

const NONE = { dx: 0, dy: 0, rot: 0 };
const charted = (spec: Partial<ChartSpec> = {}): Coast => {
  const coast = testCoast();
  return { ...coast, chart: periodChart(coast, { block: 5, sheet: NONE, ...spec }) };
};
const bay = (coast: Coast) => ({ origin: TEST_ORIGIN, coast, t: 0 });
const MOVED = { x: PINNACLE.x + 300, y: PINNACLE.y };

describe("the period chart (the-coast.md, section 6; CS9)", () => {
  it("is the same in every game", () => {
    const a = charted().chart!, b = charted().chart!;
    expect(Array.from(a.depth)).toEqual(Array.from(b.depth));
    expect(a.rocks).toEqual(b.rocks);
  });

  it("gives the water in whole fathoms at datum, from blocks of the survey", () => {
    const chart = charted().chart!;
    expect(chart.cell).toBe(250);
    for (const d of chart.depth) if (d > 0) expect(Math.abs(d / 10 / FATHOM - Math.round(d / 10 / FATHOM))).toBeLessThan(0.03);
  });

  it("puts a rock where its errors put it, and the survey's place is open water on it", () => {
    const w = bay(charted({ fates: [{ x: PINNACLE.x, y: PINNACLE.y, fate: "moved", to: MOVED }] }));
    expect(chartSays(w, MOVED)).toBeCloseTo(PINNACLE.least, 1);
    expect(chartSays(w, PINNACLE)).toBeGreaterThan(5);
    expect(chartedDepth(w, PINNACLE)).toBeCloseTo(PINNACLE.least, 1); // the truth is where it was
  });

  it("leaves a rock off, or draws it twice", () => {
    const off = bay(charted({ fates: [{ x: PINNACLE.x, y: PINNACLE.y, fate: "left-off" }] }));
    expect(chartSays(off, PINNACLE)).toBeGreaterThan(5);
    const twice = bay(charted({ fates: [{ x: PINNACLE.x, y: PINNACLE.y, fate: "doubled", to: MOVED }] }));
    expect(chartSays(twice, PINNACLE)).toBeCloseTo(PINNACLE.least, 1);
    expect(chartSays(twice, MOVED)).toBeCloseTo(PINNACLE.least, 1);
  });

  it("is the survey's own where the coast has no period chart", () => {
    const w = bay(testCoast());
    expect(chartSays(w, PINNACLE)).toBe(chartedDepth(w, PINNACLE));
  });
});
