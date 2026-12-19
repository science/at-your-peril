import { describe, expect, it } from "vitest";
import { BOTTOMS, bottomNotation, bottomsAt, chartBottoms, chartedDepth, chartSays, type Coast } from "../../src/coast/coast.ts";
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

describe("a chart's mixed bottom (the bottom on the chart: \"fs.sh\")", () => {
  // Blocks of 5 by 5 cells; a block whose cells are three parts fine sand and one part shell, or more, is "fs.sh".
  const mixed = (shellEvery: number) => {
    const coast = testCoast(), fine = BOTTOMS.indexOf("fine sand"), shell = BOTTOMS.indexOf("shell");
    const bottom = coast.bottom.map((_, k) => (k % shellEvery === 0 ? shell : fine));
    const sea = { ...coast, bottom: Uint8Array.from(bottom), dangers: [] };
    return { ...sea, chart: periodChart(sea, { block: 5, sheet: NONE }) };
  };
  const deep = { x: 0, y: 800 };

  it("writes the second kind after the main where it covers a quarter of the block or more", () => {
    const w = bay(mixed(3));
    expect(chartBottoms(w, deep)).toEqual(["fine sand", "shell"]);
    expect(bottomNotation(chartBottoms(w, deep))).toBe("fs.sh");
  });

  it("writes the main kind alone where the second is less", () => {
    expect(chartBottoms(bay(mixed(7)), deep)).toEqual(["fine sand"]);
  });

  it("the survey itself names one kind a cell", () => {
    const w = bay(mixed(3));
    expect(bottomsAt(w, deep)).toHaveLength(1);
  });
});

describe("the surveyor's bottoms from fewer casts (T103: the old chart misleads more)", () => {
  // The test bay with its sea in squares of 250 m, mud and sand by turns, so a block's bottom is its own square's.
  const checkered = () => {
    const coast = testCoast(), mud = BOTTOMS.indexOf("mud"), sand = BOTTOMS.indexOf("sand");
    const bottom = coast.bottom.map((b, k) => {
      const i = k % coast.cols, j = Math.floor(k / coast.cols);
      return coast.depth[k]! <= 0 ? b : (Math.floor(i / 5) + Math.floor(j / 5)) % 2 ? mud : sand;
    });
    return { ...coast, bottom: Uint8Array.from(bottom), dangers: [] };
  };
  const blocks = (c: Coast) => {
    const chart = c.chart!, out: { x: number; y: number; wet: boolean }[] = [];
    for (let J = 0; J < chart.rows; J++) for (let I = 0; I < chart.cols; I++) {
      out.push({ x: chart.x0 + (I + 0.5) * chart.cell, y: chart.y0 + (J + 0.5) * chart.cell, wet: chart.depth[J * chart.cols + I]! > 0 });
    }
    return out;
  };
  const wrong = (c: Coast) => blocks(c).filter((b) => b.wet && chartBottoms(bay(c), b)[0] !== bottomsAt(bay(c), b)[0]).length;

  it("arms the lead at every block where no spacing is given, so each block has its own bottom", () => {
    const sea = checkered();
    expect(wrong({ ...sea, chart: periodChart(sea, { block: 5, sheet: NONE }) })).toBe(0);
  });

  it("gives a block between the armed casts the bottom of the nearest, so a good part of them are wrong", () => {
    const sea = checkered(), c = { ...sea, chart: periodChart(sea, { block: 5, sheet: NONE, armed: 1000 }) };
    const wet = blocks(c).filter((b) => b.wet).length;
    expect(wrong(c)).toBeGreaterThan(wet / 4);
    // Where the lead was armed, the chart has it right.
    for (const a of c.chart!.armed!) expect(chartBottoms(bay(c), a)[0]).toBe(bottomsAt(bay(c), a)[0]);
  });

  it("is the same in every game", () => {
    const sea = checkered();
    const a = periodChart(sea, { block: 5, sheet: NONE, armed: 1000 }), b = periodChart(sea, { block: 5, sheet: NONE, armed: 1000 });
    expect(Array.from(a.bottom)).toEqual(Array.from(b.bottom));
  });

  it("keeps the bottom of ground that dries, seen at low water", () => {
    const sea = checkered(), sparse = { ...sea, chart: periodChart(sea, { block: 5, sheet: NONE, armed: 1000 }) };
    const every = { ...sea, chart: periodChart(sea, { block: 5, sheet: NONE }) };
    const dry = blocks(sparse).filter((b) => !b.wet);
    expect(dry.length).toBeGreaterThan(0);
    for (const b of dry) expect(chartBottoms(bay(sparse), b)).toEqual(chartBottoms(bay(every), b));
  });
});
