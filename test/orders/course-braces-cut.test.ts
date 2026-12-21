/**
 * T128, part 4 (the coordinator's default, 2026-12-19): a plain course ordered with a mast's braces cut. Its yards hold
 * where they were; squared, they lie aback on a course near the wind, and she cannot hold it: the after sails drive
 * her up and she stalls, as she did under full and by (part 2). The master says once that she will not hold the
 * course and names the best she will lie, steers that, and gives the ordered course back, saying so, when the braces
 * are knotted.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { perceive } from "../../src/present/view.ts";
import { brigBracesCut } from "./support.ts";

const twaOf = (w: World) => norm180(200 - ours(w).ship.heading);
const POINT_NAME = "[NSEW][NSEW by]*";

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

describe("a course ordered with the fore braces cut (T128, part 4)", () => {
  it("W by S, which the squared fore yards will not lie: she is kept off where they draw, with way on her, never griped up", () => {
    for (const seed of [1, 2, 3, 4]) {
      const w = brigBracesCut({ seed, foreBrace: 104 });
      issueOrder(w, { kind: "steer", heading: 259 });
      const r = watch(w, 900);
      expect(r.nearest, `seed ${seed}: came to ${r.nearest.toFixed(0)}° off the wind`).toBeGreaterThan(90);
      expect(r.leastKn, `seed ${seed}: down to ${r.leastKn.toFixed(1)} kn`).toBeGreaterThan(1);
    }
  }, 120_000);

  it("the master says once that she'll not hold it and the best she'll lie; knotted, he gives it back and says so", () => {
    const w = brigBracesCut({ foreBrace: 104 });
    issueOrder(w, { kind: "steer", heading: 259 });
    const held = watch(w, 600).events.filter((e) => e.type === "CourseHeldOff");
    expect(held).toHaveLength(1);
    expect(describeEvent(held[0]!, w)).toMatch(new RegExp(`Master: She'll not hold W by S with the fore braces cut, sir: the best she'll lie is ${POINT_NAME} till they're knotted\\.$`));
    delete ours(w).ship.fouled;
    const back = watch(w, 400, 300);
    const told = back.events.filter((e) => e.type === "CourseRestored");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toMatch(/Master: The fore braces are knotted, sir: she'll hold W by S now\.$/);
    expect(Math.abs(norm180(ours(w).ship.heading - 259))).toBeLessThan(10);
  }, 60_000);

  // T147, 15 (the agent's UAT of 2026-12-20, game b, 09:48): held off so, the status read "Orders: none".
  it("held off, the captain's view names the course ordered and the one she is held to", () => {
    const w = brigBracesCut({ foreBrace: 104 });
    issueOrder(w, { kind: "steer", heading: 259 });
    watch(w, 600);
    expect(perceive(w).order).toMatch(new RegExp(`^steer W by S \\(held to ${POINT_NAME} till the fore braces are knotted\\)$`));
    delete ours(w).ship.fouled;
    watch(w, 400, 300);
    expect(perceive(w).order ?? "").not.toMatch(/held/);
  }, 60_000);

  it("a course well off the wind, where the yards draw as they are: steered as ordered, and nothing said", () => {
    const w = brigBracesCut({ foreBrace: 104 });
    issueOrder(w, { kind: "steer", heading: 337 });
    const r = watch(w, 600, 300);
    expect(r.events.some((e) => e.type === "CourseHeldOff")).toBe(false);
    expect(Math.abs(norm180(ours(w).ship.heading - 337))).toBeLessThan(10);
  }, 60_000);
});
