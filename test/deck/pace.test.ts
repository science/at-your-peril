/**
 * The deck's pace under time compression (tools/deck/src/pace.ts; the user's UAT, 2026-12-17): the
 * motion clock, her roll and pitch calmed at speed and back at ×1 within a second, and the dusk at
 * the picture's edges that says time is running fast.
 */
import { describe, expect, it } from "vitest";
import { calmed, calmTarget, duskOf, easeToward, motionStep, MOTION_CAP, steadySway, swaySize } from "../../tools/deck/src/pace.ts";

describe("the motion clock", () => {
  it("runs with the game at ×1 and below, so nothing changes there", () => {
    expect(motionStep(0.5, 1, false)).toBeCloseTo(0.5);
    expect(motionStep(0.5, 0.5, false)).toBeCloseTo(0.25);
  });

  it("is quickened at most a little however fast the game runs", () => {
    expect(motionStep(1, 20, false)).toBeCloseTo(MOTION_CAP);
    expect(motionStep(1, 100, false)).toBeCloseTo(MOTION_CAP);
    expect(MOTION_CAP).toBeLessThanOrEqual(2);
  });

  it("stops with the game", () => {
    expect(motionStep(1, 20, true)).toBe(0);
  });
});

describe("her roll and pitch calmed at speed", () => {
  it("are the game's own at ×1, all steady sway from ×4, part way between", () => {
    expect(calmTarget(1)).toBe(0);
    expect(calmTarget(MOTION_CAP)).toBe(0);
    expect(calmTarget(4)).toBe(1);
    expect(calmTarget(20)).toBe(1);
    expect(calmTarget(2)).toBeGreaterThan(0);
    expect(calmTarget(2)).toBeLessThan(1);
  });

  it("come back to the game's own within a second of returning to ×1, without a jump", () => {
    let calm = 1, last = calm, most = 0;
    for (let i = 0; i < 60; i++) {
      calm = easeToward(calm, calmTarget(1), 1 / 60);
      most = Math.max(most, last - calm);
      last = calm;
    }
    expect(calm).toBeLessThan(0.02);
    expect(most).toBeLessThan(0.1);
  });

  it("keep the size of her roll from the game's samples, forgetting it slowly", () => {
    let size = 0;
    for (const r of [2, -5, 3, -4]) size = swaySize(size, r, 2);
    expect(size).toBeGreaterThan(4.5);
    expect(size).toBeLessThanOrEqual(5);
    expect(swaySize(5, 0, 600)).toBeLessThan(0.01);
  });

  it("sway at the sea's period on the motion clock, no larger than she rolls", () => {
    expect(steadySway(5, 8, 0)).toBeCloseTo(0);
    expect(steadySway(5, 8, 2)).toBeCloseTo(4);
    expect(steadySway(5, 8, 6)).toBeCloseTo(-4);
    expect(steadySway(5, 8, 0, Math.PI / 2)).toBeCloseTo(4);
  });

  it("weigh the game's value and the sway by the calm", () => {
    expect(calmed(3, -1, 0)).toBe(3);
    expect(calmed(3, -1, 1)).toBe(-1);
    expect(calmed(3, -1, 0.5)).toBe(1);
    // At x1 the game's own, exactly, whatever the steady sway is (F8's steadied pitch must read 0, not NaN).
    expect(calmed(0, Number.NaN, 0)).toBe(0);
    expect(calmed(2, Number.POSITIVE_INFINITY, 0)).toBe(2);
  });
});

describe("the dusk at the picture's edges", () => {
  it("is none at ×1 or stopped, deepens with the rate, and stays light", () => {
    expect(duskOf(1, false)).toBe(0);
    expect(duskOf(20, true)).toBe(0);
    expect(duskOf(5, false)).toBeGreaterThan(duskOf(2, false));
    expect(duskOf(20, false)).toBeGreaterThan(duskOf(5, false));
    expect(duskOf(1000, false)).toBeLessThanOrEqual(0.55);
  });
});
