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
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";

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
    expect(out(6, (seed) => pickupLevel(seed)).dir).not.toBe(out(6).dir);
  });

  it("gives the orders and the first lieutenant the cove's bearing by the reckoning, not the truth", () => {
    const { w } = out(6);
    const reckoned = bearingWords(w, reckonedOf(w), COVE);
    expect(w.levelOrders!.lines.join(" ")).toContain(reckoned);
    expect(landingStep(w)!.remind).toContain(reckoned);
  });
});

describe("taking a departure in the landing (the terminal)", () => {
  const start = () => {
    const r = startLevel("landing", { seed: 6, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    return r.session;
  };

  it("sets the master's reckoning from the captain's fix, and he says how far it moved her", () => {
    const session = start(), w = session.clock.world, me = ours(w).ship;
    const said = execute(session, "take a departure: the cove bears south, three miles").join("\n");
    expect(said).toMatch(/(?:Master|Mr Penhallow \(Master\)): Very good, sir: I take my departure from the cove south\. That puts her/);
    expect(Math.hypot(reckonedOf(w).x - me.x, reckonedOf(w).y - (COVE.y + 3 * NAUTICAL_MILE))).toBeLessThan(1);
  });

  it("answers where the two points lie, by his reckoning", () => {
    const session = start();
    expect(execute(session, "where is the west point?").join("\n")).toMatch(/The west point bears [a-z -]+, [\d.]+ miles, by account, sir\./);
  });
});
