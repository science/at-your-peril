import { describe, expect, it } from "vitest";
import { beaufortForce, beaufortName, forceToKnots, probableWaveHeight } from "../../src/weather/beaufort.ts";

describe("Beaufort scale (NOAA WPC table)", () => {
  it("classifies wind speed in knots", () => {
    expect(beaufortForce(0.5)).toBe(0);
    expect(beaufortForce(3)).toBe(1);
    expect(beaufortForce(16)).toBe(4);
    expect(beaufortForce(17)).toBe(5);
    expect(beaufortForce(21)).toBe(5);
    expect(beaufortForce(22)).toBe(6);
    expect(beaufortForce(30)).toBe(7);
    expect(beaufortForce(70)).toBe(12);
  });
  it("names forces", () => {
    expect(beaufortName(5)).toBe("fresh breeze");
    expect(beaufortName(8)).toBe("gale");
  });
  it("gives a representative speed for a force", () => {
    expect(forceToKnots(5)).toBe(19);
    expect(beaufortForce(forceToKnots(7))).toBe(7);
  });
  it("gives probable wave heights, interpolated between forces", () => {
    expect(probableWaveHeight(19)).toBeCloseTo(2, 1);
    expect(probableWaveHeight(24.5)).toBeCloseTo(3, 1);
    const between = probableWaveHeight(22);
    expect(between).toBeGreaterThan(2);
    expect(between).toBeLessThan(3);
  });
});
