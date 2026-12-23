import { describe, expect, it } from "vitest";
import { Walk } from "../../tools/slides/src/walk.ts";

const run = (seed: number, seconds: number, dt = 1 / 60) => { const w = new Walk(seed), out: number[] = []; for (let t = 0; t < seconds; t += dt) out.push(w.step(dt)); return out; };

describe("the candle's light", () => {
  it("keeps about its own strength, and never goes out or flares", () => {
    const xs = run(1, 600), mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(mean).toBeGreaterThan(-0.15); expect(mean).toBeLessThan(0.15);
    expect(Math.max(...xs)).toBeLessThanOrEqual(1); expect(Math.min(...xs)).toBeGreaterThanOrEqual(-1);
    // It does move.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.7);
  });
  it("breathes and does not flash: no jump that the eye would call a blink", () => {
    const xs = run(2, 300);
    for (let i = 6; i < xs.length; i++) expect(Math.abs(xs[i]! - xs[i - 6]!)).toBeLessThan(0.45);
  });
  it("has no beat to it: it is not like itself a little later, at any lag", () => {
    const xs = run(3, 600, 0.1), n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n, v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / n;
    for (let lag = 60; lag < 400; lag += 5) {
      let c = 0;
      for (let i = 0; i + lag < n; i++) c += (xs[i]! - m) * (xs[i + lag]! - m);
      expect(Math.abs(c / (n - lag) / v)).toBeLessThan(0.35);
    }
  });
  it("is the same for the same seed, and another for another", () => {
    expect(run(4, 5)).toEqual(run(4, 5));
    expect(run(4, 5)).not.toEqual(run(5, 5));
  });
  it("comes to no harm when the page has been asleep", () => { const w = new Walk(6); w.step(600); expect(Math.abs(w.step(1 / 60))).toBeLessThanOrEqual(1); });
});
