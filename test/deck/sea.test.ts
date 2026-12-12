/**
 * The sea kept out of a hull (sea.ts, T29): a brig's deck stands a metre above her waterline, and the
 * waves rose through it in the waist. The sea's shader leaves out the water inside each hull near the
 * eye, by a table of her half-breadths; `dryHull` makes the table and `dryAt` is the shader's test.
 */
import { describe, expect, it } from "vitest";
import { shapeOf } from "../../src/ship/shape.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { halfBreadthAt } from "../../src/core/shapes.ts";
import { dryAt, dryHull, DRY_SAMPLES } from "../../tools/deck/src/sea.ts";

describe("the sea kept out of a hull (T29)", () => {
  for (const cls of [ALBATROSS, APOLLO]) {
    const shape = shapeOf(cls), outline = shape.hull.outline;
    const hull = dryHull(shape.hull.outline);

    it(`spans ${cls.name}'s length, a half-breadth for each of ${DRY_SAMPLES} stations, a little inside her side`, () => {
      expect(hull.half).toHaveLength(DRY_SAMPLES);
      const xs = outline.map((p) => p[0]);
      expect(hull.aft).toBeCloseTo(Math.min(...xs), 6);
      expect(hull.fore).toBeCloseTo(Math.max(...xs), 6);
      hull.half.forEach((h, i) => {
        const x = hull.aft + ((hull.fore - hull.aft) * i) / (DRY_SAMPLES - 1);
        expect(h).toBeLessThanOrEqual(halfBreadthAt(outline, x) + 1e-9);
        expect(h).toBeGreaterThanOrEqual(0.9 * halfBreadthAt(outline, x) - 1e-9);
      });
    });

    it(`is dry in ${cls.name}'s waist and wet a metre outside her side, ahead of her stem and astern of her stern`, () => {
      const half = halfBreadthAt(outline, 0);
      expect(dryAt(hull, 0, 0)).toBe(true);
      expect(dryAt(hull, 0, 0.8 * half)).toBe(true);
      expect(dryAt(hull, 0, -0.8 * half)).toBe(true);
      expect(dryAt(hull, 0, half + 1)).toBe(false);
      expect(dryAt(hull, hull.fore + 1, 0)).toBe(false);
      expect(dryAt(hull, hull.aft - 1, 0)).toBe(false);
    });
  }
});
