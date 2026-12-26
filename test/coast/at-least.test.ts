import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { chartedAtLeast, chartedDepth, chartSays, chartSaysAtLeast, tideAtLeast, tideHeight, type Coast, type Coastal } from "../../src/coast/coast.ts";
import { loadCoast } from "../../src/cli/coast-file.ts";
import { fixtureBay, testCoast } from "./support.ts";

/** A search along a line passes over water by these floors: none may ever lie above what the lookup itself gives. */
const COASTS: [string, Coast][] = [["the test bay", testCoast()], ["the fixture bay", fixtureBay()], ["the bay of Saint-Brieuc", loadCoast()]];
const HOUR = 3600, YEAR = 365.25 * 24 * HOUR;

describe.each(COASTS)("the floors under the depth and the tide: %s", (_name, coast) => {
  const sea: Coastal = { origin: coast.origin, coast, t: 0 };
  const chart = coast.chart ?? coast, rng = new Rng(7);
  const wide = coast.cols * coast.cell, high = coast.rows * coast.cell;
  // Anywhere on the grid and a kilometre off its edges, and close about its rocks.
  const points = Array.from({ length: 20_000 }, () => ({ x: coast.x0 - 1000 + rng.next() * (wide + 2000), y: coast.y0 - 1000 + rng.next() * (high + 2000) }));
  const rocks = [...coast.dangers, ...chart.dangers];
  const close = rocks.length ? Array.from({ length: 5000 }, () => { const d = rocks[Math.floor(rng.next() * rocks.length)]!; return { x: d.x + (rng.next() - 0.5) * 60, y: d.y + (rng.next() - 0.5) * 60 }; }) : [];

  it("is nowhere above the charted depth or what the chart says, and mostly within a few metres of it", () => {
    let near = 0;
    for (const p of [...points, ...close]) {
      const depth = chartedDepth(sea, p), least = chartedAtLeast(sea, p);
      if (least > depth || chartSaysAtLeast(sea, p) > chartSays(sea, p)) throw new Error(`${JSON.stringify(p)}: ${least} over ${depth}`);
      if (depth - least < 5) near++;
    }
    expect(near).toBeGreaterThan(points.length / 2);
  });

  it("says nothing of water a cast of his is noted on", () => {
    const p = { x: coast.x0 + wide / 2, y: coast.y0 + high / 2 };
    expect(chartSaysAtLeast({ ...sea, chartNotes: [{ t: 0, x: p.x + 50, y: p.y, depth: 1 }] }, p)).toBe(-Infinity);
  });

  it("finds every rock a point lies on", () => {
    for (const p of close) {
      const on = coast.dangers.filter((d) => Math.hypot(p.x - d.x, p.y - d.y) <= d.radius);
      if (on.length) expect(chartedDepth(sea, p)).toBeLessThanOrEqual(Math.min(...on.map((d) => d.least)));
    }
  });

  it("is never above the tide, over nineteen years", () => {
    const low = tideAtLeast(sea);
    let least = Infinity;
    for (let i = 0; i < 20_000; i++) least = Math.min(least, tideHeight(sea, rng.next() * 19 * YEAR, { x: 0, y: 0 }));
    expect(low).toBeLessThanOrEqual(least);
  });
});
