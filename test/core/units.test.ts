import { describe, expect, it } from "vitest";
import { CABLE, feet, knots, NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";

describe("units (SI internally)", () => {
  it("converts knots and m/s", () => {
    expect(knots(1)).toBeCloseTo(0.514444, 5);
    expect(toKnots(knots(7.5))).toBeCloseTo(7.5, 10);
  });
  it("has naval distances", () => {
    expect(NAUTICAL_MILE).toBe(1852);
    expect(CABLE).toBeCloseTo(185.2, 6);
    expect(feet(145)).toBeCloseTo(44.196, 3);
  });
});
