import { describe, expect, it } from "vitest";
import { hours } from "../../src/core/units.ts";
import { createSea, seaDescription, stepSea } from "../../src/weather/sea-state.ts";

describe("sea state", () => {
  it("builds up behind the wind over hours", () => {
    const sea = createSea(0);
    const windKn = 24.5; // force 6, ~3 m probable waves
    for (let t = 0; t < hours(1); t += 10) stepSea(sea, windKn, 10);
    expect(sea.waveHeight).toBeGreaterThan(0.3);
    expect(sea.waveHeight).toBeLessThan(2);
    for (let t = 0; t < hours(15); t += 10) stepSea(sea, windKn, 10);
    expect(sea.waveHeight).toBeCloseTo(3, 0);
  });
  it("goes down more slowly than it gets up", () => {
    const up = createSea(0), down = createSea(3);
    for (let t = 0; t < hours(2); t += 10) {
      stepSea(up, 24.5, 10);
      stepSea(down, 0, 10);
    }
    expect(3 - down.waveHeight).toBeLessThan(up.waveHeight);
  });
  it("describes the sea", () => {
    expect(seaDescription(0.3)).toBe("smooth");
    expect(seaDescription(3)).toBe("rough");
  });
});
