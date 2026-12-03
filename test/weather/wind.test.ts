import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { knots } from "../../src/core/units.ts";
import { createWind, currentWind, scheduleWindChange, stepWind, windVelocity } from "../../src/weather/wind.ts";

const run = (seed: number, seconds: number, dt = 1) => {
  const rng = new Rng(seed);
  const wind = createWind({ dirFrom: 45, speed: knots(15) });
  const samples: { dir: number; speed: number }[] = [];
  for (let t = 0; t < seconds; t += dt) {
    stepWind(wind, t, dt, rng);
    samples.push(currentWind(wind));
  }
  return { wind, samples };
};

describe("wind", () => {
  it("is deterministic for a seed", () => {
    expect(run(5, 600).samples).toEqual(run(5, 600).samples);
  });

  it("gusts revert to the mean speed", () => {
    const { samples } = run(11, 4 * 3600);
    const speeds = samples.map((s) => s.speed);
    const mean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
    expect(mean).toBeGreaterThan(knots(14));
    expect(mean).toBeLessThan(knots(16));
    const sd = Math.sqrt(speeds.reduce((a, b) => a + (b - mean) ** 2, 0) / speeds.length);
    expect(sd).toBeGreaterThan(knots(0.8));
    expect(sd).toBeLessThan(knots(3.5));
  });

  it("veers and backs around the mean direction, within reason", () => {
    const { samples } = run(13, 4 * 3600);
    for (const s of samples) {
      const off = ((s.dir - 45 + 540) % 360) - 180;
      expect(Math.abs(off)).toBeLessThan(30);
    }
  });

  it("can be scripted to change over a period", () => {
    const rng = new Rng(1);
    const wind = createWind({ dirFrom: 45, speed: knots(12) }, { gustFraction: 0, veerSd: 0 });
    scheduleWindChange(wind, { at: 60, over: 600, toSpeed: knots(30), toDir: 90 });
    for (let t = 0; t < 1200; t++) stepWind(wind, t, 1, rng);
    const w = currentWind(wind);
    expect(w.speed).toBeCloseTo(knots(30), 6);
    expect(w.dir).toBeCloseTo(90, 6);
  });

  it("converts to an air-velocity vector (wind from the north blows south)", () => {
    const v = windVelocity(0, 10);
    expect(v.north).toBeCloseTo(-10, 9);
    expect(v.east).toBeCloseTo(0, 9);
  });
});
