import { describe, expect, it } from "vitest";
import { Rng } from "../../../src/core/rng.ts";
import { BREAKER_INDEX } from "../../../src/coast/beach.ts";
import { breakLine, depthOff, drawSeas, SEA_STATES, startSeas, stepSeas, surfaceAt, type Seas } from "../../../src/exercise/cutter/seas.ts";

const run = (s: Seas, seconds: number, each?: () => void): void => { for (let t = 0; t < seconds; t += 0.05) { stepSeas(s, 0.05); each?.(); } };

describe("the seas off the beach", () => {
  it("come in sets of heavy ones with a lull of small ones between", () => {
    const seas = drawSeas(new Rng(3), SEA_STATES.heavy, 60);
    const sets: number[] = [], lulls: number[] = [];
    for (let i = 0, j = 0; i < seas.length; i = j) {
      while (j < seas.length && seas[j]!.heavy === seas[i]!.heavy) j++;
      (seas[i]!.heavy ? sets : lulls).push(j - i);
    }
    expect(Math.min(...sets.slice(1, -1))).toBeGreaterThanOrEqual(1); // one alone, now and then, in the middle of a lull
    expect(Math.max(...sets)).toBeLessThanOrEqual(5);
    expect(Math.max(...lulls)).toBeGreaterThanOrEqual(5);
    const mean = (h: boolean): number => { const of = seas.filter((s) => s.heavy === h); return of.reduce((a, s) => a + s.height, 0) / of.length; };
    expect(mean(true)).toBeGreaterThan(1.7 * mean(false));
  });
  it("are the same for the same seed", () => {
    expect(drawSeas(new Rng(5), SEA_STATES.moderate, 40)).toEqual(drawSeas(new Rng(5), SEA_STATES.moderate, 40));
  });
  it("slow and grow as the water shoals, break by the depth, and are spent at the beach", () => {
    const s = startSeas([{ at: 0, height: 1, angle: 0, heavy: true }]);
    let broke = 0, before = 0, most = 0, fast = 0, slow = 0;
    run(s, 80, () => {
      const c = s.crests[0];
      if (!c) return;
      if (!c.broken && broke === 0) { most = Math.max(most, c.height); before = c.height; }
      if (c.broken && broke === 0) broke = c.x;
      if (c.x > 250) fast = c.speed;
      if (c.x > 40 && c.x < 45) slow = c.speed;
    });
    expect(most).toBeGreaterThan(1.2);
    expect(before / depthOff(broke)).toBeCloseTo(BREAKER_INDEX, 1);
    expect(slow).toBeLessThan(0.7 * fast);
    expect(s.crests).toHaveLength(0);
  });
  it("break further out the higher they are", () => {
    expect(breakLine(SEA_STATES.heavy.set)).toBeGreaterThan(breakLine(SEA_STATES.moderate.set) + 10);
    expect(breakLine(SEA_STATES.moderate.set)).toBeGreaterThan(breakLine(SEA_STATES.easy.set) + 10);
  });
  it("lift the water at the crest and carry it toward the beach, nearly as fast as the crest itself once broken", () => {
    const s = startSeas([{ at: 0, height: 1, angle: 0, heavy: true }]);
    while (!s.crests[0]?.broken) stepSeas(s, 0.05);
    const c = s.crests[0]!, at = surfaceAt(s, c.x, 0), ahead = surfaceAt(s, c.x - 25, 0);
    expect(at.up).toBeGreaterThan(0.9);
    expect(-at.vx).toBeGreaterThan(0.5 * c.speed);
    expect(-at.vx).toBeLessThanOrEqual(c.speed);
    expect(Math.abs(ahead.up)).toBeLessThan(0.1);
    expect(surfaceAt(s, c.x - 1.5, 0).slopeX).toBeGreaterThan(0.1); // the face: higher to seaward
  });
});
