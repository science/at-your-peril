import { describe, expect, it } from "vitest";
import { lineCrossing, rayCrossing, roundingRay } from "../../src/core/marks.ts";

const P = (x: number, y: number) => ({ x, y });

describe("rounding a mark: the rounding ray", () => {
  it("points away from the course, through the middle of the arc she must sweep round the mark", () => {
    const mark = P(0, 1000);
    expect(roundingRay(mark, P(0, 0), P(0, 0), "larboard")).toBeCloseTo(0); // a windward mark: the ray points upwind
    expect(roundingRay(mark, P(0, 0), P(-1000, 1000), "larboard")).toBeCloseTo(45); // a turn to larboard: the ray points NE
    expect(roundingRay(mark, P(0, 0), P(0, 2000), "larboard")).toBeCloseTo(90); // passed straight by, left to larboard: ray to the east
    expect(roundingRay(mark, P(0, 0), P(0, 2000), "starboard")).toBeCloseTo(270);
  });

  it("crossing the ray the right way round counts +1, the wrong way −1, elsewhere 0", () => {
    const mark = P(0, 1000);
    // Larboard rounding is anticlockwise: across the north ray from east to west.
    expect(rayCrossing(mark, 0, "larboard", P(50, 1100), P(-50, 1100))).toBe(1);
    expect(rayCrossing(mark, 0, "larboard", P(-50, 1100), P(50, 1100))).toBe(-1);
    expect(rayCrossing(mark, 0, "starboard", P(-50, 1100), P(50, 1100))).toBe(1);
    expect(rayCrossing(mark, 0, "larboard", P(50, 900), P(-50, 900))).toBe(0); // south of the mark: not the ray
  });
});

describe("crossing a line", () => {
  it("returns the side she ends on (+1 left of a→b, −1 right) if she crossed it, else 0", () => {
    const a = P(-100, 0), b = P(100, 0); // pointing east: north is to the left
    expect(lineCrossing(a, b, P(0, -10), P(0, 10))).toBe(1);
    expect(lineCrossing(a, b, P(0, 10), P(0, -10))).toBe(-1);
    expect(lineCrossing(a, b, P(200, -10), P(200, 10))).toBe(0); // outside the ends
  });
});
