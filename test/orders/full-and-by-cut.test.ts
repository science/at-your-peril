/**
 * T128, part 2 (the user's UAT, 2026-12-19): stalled under "full and by". The brig's fore braces had been cut while her
 * fore yards were squared for a reach, and they held as they were. Full and by she was held 56° off the wind, where
 * yards squared so lie hard aback: the main and the boom mainsail drove her up, the helm went hard a-weather, and she
 * griped up to 32° off the wind, lost her way and went astern. Nobody said a word.
 *
 * Full and by is steered by the square sails: as close as she will lie with them full. With a mast's braces cut its
 * yards cannot be braced up, so she lies no nearer the wind than where they still draw. The master holds her there and
 * tells the captain why, once; knotted, she comes up to full and by again, and he says so.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { brigBracesCut } from "./support.ts";

const SEEDS = [1, 2, 3, 4];
const twaOf = (w: World) => norm180(200 - ours(w).ship.heading);

/** Sail on, noting the events, the nearest she came to the wind and her least way after the first `settle` seconds. */
function watch(w: World, seconds: number, settle = 120) {
  const events: GameEvent[] = [];
  let nearest = Infinity, leastKn = Infinity;
  for (const start = w.t, end = w.t + seconds; w.t < end - 1e-9;) {
    events.push(...stepWorld(w));
    if (w.t - start < settle) continue;
    nearest = Math.min(nearest, Math.abs(twaOf(w)));
    leastKn = Math.min(leastKn, ours(w).ship.u / KNOT);
  }
  return { events, nearest, leastKn };
}

describe("full and by with the fore braces cut (T128)", () => {
  it("the fore yards squared: she is kept where they draw, never griped up inside the closest she lies, never without way", () => {
    for (const seed of SEEDS) {
      const w = brigBracesCut({ seed, foreBrace: 104 });
      const close = ours(w).crew.weatherliness.closeHauledTwa;
      issueOrder(w, { kind: "full-and-by" });
      const r = watch(w, 900);
      expect(r.nearest, `seed ${seed}: came to ${r.nearest.toFixed(0)}° off the wind`).toBeGreaterThan(close);
      expect(r.leastKn, `seed ${seed}: down to ${r.leastKn.toFixed(1)} kn`).toBeGreaterThan(1);
      expect(twaOf(w), `seed ${seed}: on the larboard tack still`).toBeLessThan(0);
    }
  }, 120_000);

  it("the master tells the captain once why she lies further off, by her course", () => {
    const w = brigBracesCut({ foreBrace: 104 });
    issueOrder(w, { kind: "full-and-by" });
    const told = watch(w, 600).events.filter((e) => e.type === "FullAndByHeldOff");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toMatch(/The fore braces are cut, sir: the fore yards won't brace up, and she'll lie no nearer the wind than [NSEW][^,.]* full and by till they're knotted\./);
  });

  it("knotted, she comes up to full and by again, and he says so", () => {
    const w = brigBracesCut({ foreBrace: 104 });
    const close = ours(w).crew.weatherliness.closeHauledTwa;
    issueOrder(w, { kind: "full-and-by" });
    watch(w, 300);
    delete ours(w).ship.fouled;
    const r = watch(w, 300, 180);
    const again = r.events.filter((e) => e.type === "FullAndByAgain");
    expect(again).toHaveLength(1);
    expect(describeEvent(again[0]!, w)).toMatch(/fore braces are knotted, sir: she's full and by again/);
    expect(Math.abs(twaOf(w))).toBeLessThan(close + 10);
  }, 60_000);

  it("her fore yards cut sharp up for this tack: full and by as before, and nothing said", () => {
    const w = brigBracesCut({ foreBrace: 146 });
    const close = ours(w).crew.weatherliness.closeHauledTwa;
    issueOrder(w, { kind: "full-and-by" });
    const r = watch(w, 600, 300);
    expect(r.events.some((e) => e.type === "FullAndByHeldOff")).toBe(false);
    expect(Math.abs(twaOf(w))).toBeLessThan(close + 10);
  }, 60_000);
});
