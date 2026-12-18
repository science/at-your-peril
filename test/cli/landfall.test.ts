/**
 * The landfall error (the user's E2, 2026-12-17; night-and-boats.md, "The user's decisions on the landing", 2): she
 * has made the coast after a passage from Jersey, so the master's reckoning starts a mile or two out, at a bearing
 * the seed draws, and the cove is the captain's to find at the chart. Nothing told the captain gives the truth away.
 */
import { describe, expect, it } from "vitest";
import { COVE, landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { bearingWords } from "../../src/orders/level-orders.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { ours } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const out = (seed: number, make = landingLevel) => {
  const w = make(seed), me = ours(w).ship, r = reckonedOf(w);
  return { w, nm: Math.hypot(r.x - me.x, r.y - me.y) / NAUTICAL_MILE, dir: Math.atan2(r.x - me.x, r.y - me.y) };
};

describe("the landfall error", () => {
  it("puts the master's reckoning a mile or two from where she is, at a bearing of the seed's", () => {
    const dirs = new Set<number>();
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { nm, dir } = out(seed);
      expect(nm, `seed ${seed}`).toBeGreaterThanOrEqual(1);
      expect(nm, `seed ${seed}`).toBeLessThanOrEqual(2);
      dirs.add(Math.round(dir * 4));
    }
    expect(dirs.size).toBeGreaterThan(2);
  });

  it("is the same for the same seed, and the pickup's is its own", () => {
    expect(out(6).nm).toBe(out(6).nm);
    expect(out(6, pickupLevel).dir).not.toBe(out(6).dir);
  });

  it("gives the orders and the first lieutenant the cove's bearing by the reckoning, not the truth", () => {
    const { w } = out(6);
    const reckoned = bearingWords(w, reckonedOf(w), COVE);
    expect(w.levelOrders!.lines.join(" ")).toContain(reckoned);
    expect(landingStep(w)!.remind).toContain(reckoned);
  });
});
