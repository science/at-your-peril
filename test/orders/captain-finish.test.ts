/**
 * A coded captain who is winning closes the range (ticket T67): she clearly the worse hurt, or the exchange going
 * his way, he goes in to grape range to finish her, within the plan he has, rather than keep the range he took it
 * at. At seed 16 of the coded matches the Apollo, finishing by the rules from 45 minutes, kept three cables for
 * half an hour while both ships hauled off to refit; the Circe was struck two hours later.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { lookOf, startPlan } from "../../src/orders/captain.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { CLOSE, TOO_CLOSE } from "../../src/orders/tactics.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { shamFight } from "./support.ts";

/** A careful Circe engaging the Apollo abeam three cables to windward, both standing east; after half a minute the Apollo has `hurt` of her people ruled out. The range over the next minutes. */
function engage(hurt: number): { least: number; last: number } {
  const { w, circe, captain } = shamFight({ x: 0, y: 3 * CABLE, heading: 90, speedKn: 6, captain: { temperament: "careful" } });
  const a = ours(w);
  issueOrder(w, { kind: "steer", heading: 90 });
  captain.strategy = "close";
  stepWorld(w);
  startPlan(lookOf(w, circe, captain)!, "engage-abeam");
  captain.pending = null;
  captain.nextReview = Infinity;
  for (const end = w.t + 30; w.t < end;) stepWorld(w);
  if (hurt) rulingsOf(a).out = { umpire: Math.round(hurt * a.cls.complement) };
  let least = Infinity, last = Infinity;
  for (const end = w.t + 480; w.t < end;) {
    stepWorld(w);
    last = Math.hypot(a.ship.x - circe.ship.x, a.ship.y - circe.ship.y);
    least = Math.min(least, last);
  }
  return { least, last };
}

describe("a captain who is winning closes the range (T67)", () => {
  it("she clearly the worse hurt, he goes in to grape range within the plan he has; he keeps clear of the half-cable limit", () => {
    const won = engage(0.15);
    expect(won.last).toBeLessThan(CLOSE);
    expect(won.least).toBeGreaterThan(TOO_CLOSE);
  });

  it("not hurt, she keeps the range she took the plan at", () => {
    expect(engage(0).least).toBeGreaterThan(2 * CABLE);
  });
});
