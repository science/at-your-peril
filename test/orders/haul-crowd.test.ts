/**
 * Crowding sail to open the range (docs/review/vigilante-fight-analysis.md, item 4): in the user's fight the
 * Vigilante hauled off for half an hour under her fighting canvas, the sloop at her own speed on her quarter, and never
 * opened the range. Once a haul-off has failed, he crowds sail to open it, as in a chase.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { lookOf, startPlan } from "../../src/orders/captain.ts";
import { chaseSail, fightingSail, runRoutine } from "../../src/orders/routines.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { shamFight } from "./support.ts";

/** The Circe two cables off the Apollo, hauling off. */
function hauling() {
  const { w, circe, captain } = shamFight({ x: 0, y: 2 * CABLE, heading: 90, speedKn: 5 });
  stepWorld(w);
  const look = () => lookOf(w, circe, captain)!;
  startPlan(look(), "haul-off");
  captain.pending = null;
  return { w, captain, look };
}

describe("hauling off without opening the range", () => {
  it("under his fighting canvas at first", () => {
    const { captain, look } = hauling();
    runRoutine(look());
    expect(captain.plan!.sail).toBe(fightingSail(look()));
  });

  it("five minutes on and no further off, the haul-off fails; hauling off again, he crowds sail", () => {
    const { w, captain, look } = hauling();
    const plan = captain.plan!;
    plan.since = w.t - 301;
    plan.range0 = look().f.range + CABLE;
    expect(runRoutine(look())).toBe("failed");
    expect(captain.crowdToOpen).toBe(true);
    startPlan(look(), "haul-off");
    runRoutine(look());
    expect(captain.plan!.sail).toBe(chaseSail(look()));
  });
});
