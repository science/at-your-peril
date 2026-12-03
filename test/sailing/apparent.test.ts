import { describe, expect, it } from "vitest";
import { apparentWind, groundVelocity } from "../../src/sailing/apparent.ts";

describe("apparent wind", () => {
  it("equals the true wind for a ship at rest", () => {
    const a = apparentWind({ heading: 0, u: 0, v: 0 }, { dir: 0, speed: 10 }, { east: 0, north: 0 });
    expect(a.awa).toBeCloseTo(0, 9);
    expect(a.aws).toBeCloseTo(10, 9);
    expect(a.twa).toBeCloseTo(0, 9);
  });
  it("draws forward as the ship gathers way", () => {
    // Heading north at 5 m/s, wind from the east at 5 m/s: apparent wind from 45° on the starboard bow.
    const a = apparentWind({ heading: 0, u: 5, v: 0 }, { dir: 90, speed: 5 }, { east: 0, north: 0 });
    expect(a.awa).toBeCloseTo(45, 6);
    expect(a.aws).toBeCloseTo(Math.SQRT2 * 5, 6);
    expect(a.twa).toBeCloseTo(90, 6);
  });
  it("uses + for wind on the starboard side and − for larboard", () => {
    const a = apparentWind({ heading: 90, u: 0, v: 0 }, { dir: 45, speed: 5 }, { east: 0, north: 0 });
    expect(a.awa).toBeCloseTo(-45, 6);
  });
  it("adds the current to the ship's motion over the ground", () => {
    const g = groundVelocity({ heading: 0, u: 2, v: 1 }, { east: 0.5, north: 0 });
    expect(g.north).toBeCloseTo(2, 9);
    expect(g.east).toBeCloseTo(1.5, 9);
  });
});
