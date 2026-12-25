import { describe, expect, it } from "vitest";
import { hours } from "../../src/core/units.ts";
import { createSea, seaDescription, stepSea, waveOverFetch, windSea } from "../../src/weather/sea-state.ts";
import { probableWaveHeight } from "../../src/weather/beaufort.ts";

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

describe("the open water the wind blows over", () => {
  it("a force 6 off the land raises little; over sixteen miles, some five feet; from the open sea, the table's", () => {
    expect(waveOverFetch(24.5, 3)).toBeLessThan(0.9);
    expect(waveOverFetch(24.5, 16)).toBeGreaterThan(1);
    expect(waveOverFetch(24.5, 16)).toBeLessThan(1.7);
    expect(windSea(24.5, 0, [{ from: 120, to: 292, nm: 3 }])).toBe(probableWaveHeight(24.5));
    expect(windSea(24.5, 200, [{ from: 120, to: 292, nm: 3 }])).toBe(waveOverFetch(24.5, 3));
  });
  it("never more than the table's, however wide", () => {
    for (const kn of [5, 10, 20, 30]) expect(waveOverFetch(kn, 2000)).toBeLessThanOrEqual(probableWaveHeight(kn));
  });
});
