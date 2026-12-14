/**
 * Ticket T35: the Albatross's cutters hang at the quarter davits and her jolly boat at a stern davit, so they
 * are lowered, not hoisted out from the booms: about three minutes to the boat manned, not eight.
 */
import { describe, expect, it } from "vitest";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { boatsReport, hoistOut } from "../../src/orders/boats.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const words = (s: number) => `${Math.round(s / 60)} min`;

function hove(): World {
  const w = createFirstCommand(1);
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  return w;
}

function until(w: World, type: string, seconds: number): GameEvent | null {
  for (let i = 0; i < seconds * 2; i++) {
    const e = stepWorld(w).find((x) => x.type === type);
    if (e) return e;
  }
  return null;
}

describe("the sloop's boats at davits (T35)", () => {
  it("the first cutter is lowered and manned in about three minutes, and status names the davit stages", () => {
    const w = hove(), t0 = w.t;
    expect(hoistOut(w, "first-cutter")).toMatchObject({ ok: true });
    stepWorld(w);
    expect(boatsReport(w, words)).toMatch(/^Lowering the cutter: lowering, \d+ min more$/);
    expect(until(w, "BoatHoistedOut", 600)).not.toBeNull();
    expect(w.t - t0).toBeGreaterThan(150);
    expect(w.t - t0).toBeLessThan(260);
  });

  it("the launch, on the booms, is still hoisted out by the long sequence", () => {
    const w = hove();
    ours(w).boats.boats.launch!.vessel = "cutter"; // put in use for the test
    expect(hoistOut(w, "launch")).toMatchObject({ ok: true });
    stepWorld(w);
    expect(boatsReport(w, words)).toMatch(/^Hoisting out the launch: clearing away/);
  });
});

describe("the god view of a boat cleared away (T37)", () => {
  it("shows her while she is being cleared away, and once cleared away", async () => {
    const { snapshot } = await import("../../src/inspect/frame.ts");
    const { clearAway } = await import("../../src/orders/boats.ts");
    const w = hove();
    expect(clearAway(w, "first-cutter")).toMatchObject({ ok: true });
    stepWorld(w);
    expect(snapshot(w).ships[0]!.boats).toEqual([expect.objectContaining({ id: "first-cutter", stage: "stowed", work: expect.objectContaining({ kind: "clear-away", stage: "clear away" }) })]);
    until(w, "BoatClearedAway", 120);
    expect(snapshot(w).ships[0]!.boats).toEqual([expect.objectContaining({ id: "first-cutter", stage: "cleared away" })]);
  });
});

describe("the exercise's clock and a boat cleared away (T37, changed by T43)", () => {
  it("clearing her away is not the hoisting out begun, as the judges see it: the clock waits for the order to hoist her out", async () => {
    const { boatSeen } = await import("../../src/orders/boat-seen.ts");
    const w = hove();
    const e: GameEvent = { t: w.t, type: "BoatStage", significance: 0, data: { boat: "first-cutter", kind: "clear-away", stage: "clear away", begins: true } };
    expect(boatSeen(w, [e], "first-cutter").happened).toEqual([]);
  });
});
