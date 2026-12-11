/**
 * The rigging in the deck view (docs/design/the-deck-drawn.md, model 5): worked out from the ship's
 * shape, so every class is rigged without a hand-made model.
 */
import { describe, expect, it } from "vitest";
import { shapeOf } from "../../src/ship/shape.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { braceLead, levelsOf, sideAt, standingRigging, yardRigging, RATLINE_STEP } from "../../tools/deck/src/rigging.ts";

describe("the rigging", () => {
  for (const cls of SHIP_CLASSES) {
    it(`rigs the ${cls.id} with every line inside her length and above the water`, () => {
      const shape = shapeOf(cls), r = standingRigging(shape);
      expect(r.lines.length % 2).toBe(0);
      expect(r.ratlines.length % 2).toBe(0);
      const fore = Math.max(shape.hull.lwl / 2, shape.bowsprit?.to[0] ?? 0) + 0.5;
      for (const p of [...r.lines, ...r.ratlines]) {
        expect(p.every(Number.isFinite)).toBe(true);
        expect(p[0]).toBeLessThanOrEqual(fore);
        expect(p[0]).toBeGreaterThanOrEqual(-shape.hull.lwl / 2 - 1);
        expect(p[2]).toBeGreaterThan(0);
        expect(Math.abs(p[1])).toBeLessThan(shape.hull.beam);
      }
    });
  }

  it("leaves an open boat unrigged", () => {
    const r = standingRigging(shapeOf(CUTTER));
    expect(r.lines).toHaveLength(0);
  });

  it("stands the frigate's tops above her lower yards and her crosstrees above her topsail yards' slings, the main top the broadest", () => {
    const shape = shapeOf(APOLLO);
    for (const m of shape.masts) {
      const L = levelsOf(shape, m);
      const yards = shape.sails.filter((s) => s.mast === m.id && s.yard).map((s) => s.yard!.z).sort((a, b) => a - b);
      // The mizzen carries no course, so its lowest yard is its topsail yard, above the top.
      if (m.id !== "mizzen") expect(L.top!).toBeGreaterThan(yards[0]!);
      else expect(L.crosstrees!).toBeGreaterThan(yards[0]!);
      expect(L.top!).toBeLessThan(m.tops[0]!);
      expect(L.crosstrees!).toBeGreaterThan(L.top!);
      expect(L.crosstrees!).toBeLessThan(m.tops[1]!);
      expect(L.head).toBeLessThan(m.tops[2]!);
    }
    const main = levelsOf(shape, shape.masts.find((m) => m.id === "main")!);
    const fore = levelsOf(shape, shape.masts.find((m) => m.id === "fore")!);
    expect(main.topHalf).toBeGreaterThan(fore.topHalf);
  });

  it("sets up the lower shrouds from her side to the masthead, with ratlines about fifteen inches apart", () => {
    const shape = shapeOf(APOLLO), r = standingRigging(shape);
    const main = shape.masts.find((m) => m.id === "main")!, top = levelsOf(shape, main).top!;
    const shrouds = [];
    for (let i = 0; i < r.lines.length; i += 2) {
      const [a, b] = [r.lines[i]!, r.lines[i + 1]!];
      if (Math.abs(b[2] - (top - 0.4)) < 1e-9 && Math.abs(a[0] - main.x) < 6) shrouds.push(a);
    }
    expect(shrouds.length).toBeGreaterThanOrEqual(12);
    for (const a of shrouds) expect(Math.abs(a[1])).toBeCloseTo(sideAt(shape, a[0]), 6);
    // Ratlines a step apart in height.
    const zs = [...new Set(r.ratlines.map((p) => p[2].toFixed(3)))].map(Number).sort((a, b) => a - b);
    expect(zs[1]! - zs[0]!).toBeCloseTo(RATLINE_STEP, 6);
  });

  it("leads the fore braces aft to the main, the main braces to the quarter, the crossjack's forward", () => {
    const shape = shapeOf(APOLLO);
    const fore = shape.masts.find((m) => m.id === "fore")!, main = shape.masts.find((m) => m.id === "main")!, mizzen = shape.masts.find((m) => m.id === "mizzen")!;
    const foreLead = braceLead(shape, "fore", 14, 1);
    expect(foreLead[0]).toBeLessThan(fore.x);
    expect(foreLead[0]).toBeGreaterThan(mizzen.x);
    const mainLead = braceLead(shape, "main", 14, -1);
    expect(mainLead[0]).toBeLessThan(mizzen.x);
    expect(mainLead[1]).toBeLessThan(0);
    const xjack = braceLead(shape, "mizzen", 14, 1);
    expect(xjack[0]).toBeGreaterThan(mizzen.x);
    expect(xjack[0]).toBeLessThan(main.x + 3);
  });

  it("hangs a yard's braces, lifts and footropes from its arms", () => {
    const shape = shapeOf(APOLLO);
    const lines = yardRigging(shape, "main", [-1, 0, 15], [[-1, -10, 15], [-1, 10, 15]], [-1, 0, 18]);
    expect(lines).toHaveLength(2 * (2 + 2 + 4));
    // The footropes hang below the yard.
    expect(Math.min(...lines.map((p) => p[2]))).toBeLessThan(15 - 0.8);
  });
});
