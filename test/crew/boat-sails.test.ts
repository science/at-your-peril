import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { isSet } from "../../src/ship/ship.ts";
import type { ShipState } from "../../src/ship/types.ts";
import { createSailHandling, orderSailPlan, sailPlanDone, stepSailHandling, workInHand, type WorkInHand } from "../../src/crew/sail-handling.ts";
import { cutter, DT, frigate } from "../sailing/support.ts";

/** Work a boat's sails to a plan; `each` sees the work in hand and the boat every half second. */
function handle(boat: ShipState, preset: string, windKn = 12, each: (t: number, work: WorkInHand[]) => void = () => {}) {
  const h = createSailHandling();
  orderSailPlan(h, boat, CUTTER, preset, windKn);
  let t = 0;
  for (; t < 600 && !sailPlanDone(h); t += DT) {
    each(t, workInHand(h));
    stepSailHandling(h, boat, DT);
  }
  return t;
}

describe("a boat's lug sails, worked from the thwarts", () => {
  it("nothing is done aloft: every step of every job is done in the boat, and both lugs are worked at once", () => {
    const boat = cutter("bare poles");
    let both = false;
    handle(boat, "both lugs", 12, (_, work) => {
      for (const w of work) expect(w.where, `${w.kind} ${w.sail}`).toBe("deck");
      if (work.length === 2) both = true;
    });
    expect(both).toBe(true);
  });

  it("makes sail from bare poles in about half a minute", () => {
    const boat = cutter("bare poles");
    const t = handle(boat, "both lugs");
    expect(t).toBeGreaterThanOrEqual(15);
    expect(t).toBeLessThanOrEqual(45);
    expect(isSet(boat.sails["fore-lug"]!)).toBe(true);
    expect(isSet(boat.sails["main-lug"]!)).toBe(true);
  });

  it("takes a reef in the main lug in about a minute, the fore lug drawing throughout", () => {
    const boat = cutter("both lugs");
    const t = handle(boat, "reefed main lug", 19, () => expect(isSet(boat.sails["fore-lug"]!)).toBe(true));
    expect(t).toBeGreaterThanOrEqual(45);
    expect(t).toBeLessThanOrEqual(90);
    expect(boat.sails["main-lug"]).toMatchObject({ stage: "set", reef: 1 });
  });

  it("reefs both lugs together, in no longer than one", () => {
    const one = handle(cutter("both lugs"), "reefed main lug", 19);
    const boat = cutter("both lugs");
    const two = handle(boat, "reefed lugs", 19);
    expect(two).toBeCloseTo(one, 6);
    expect(boat.sails["fore-lug"]!.reef).toBe(1);
  });

  it("lowers her sails in a few seconds, and has them stowed within the minute", () => {
    const boat = cutter("both lugs");
    let drawingAt = 0;
    const t = handle(boat, "bare poles", 12, (now) => { if (isSet(boat.sails["main-lug"]!)) drawingAt = now; });
    expect(drawingAt).toBeLessThanOrEqual(5);
    expect(t).toBeLessThanOrEqual(60);
    expect(boat.sails["main-lug"]!.stage).toBe("furled");
  });

  it("leaves the frigate's work as it was: her topsails are still reefed aloft", () => {
    const ship = frigate("plain sail");
    const h = createSailHandling();
    orderSailPlan(h, ship, APOLLO, "reefed topsails and topgallants", 19);
    let aloft = false;
    for (let t = 0; t < 1200 && !sailPlanDone(h); t += DT) {
      if (workInHand(h).some((w) => w.kind === "reef" && w.where === "aloft")) aloft = true;
      stepSailHandling(h, ship, DT);
    }
    expect(aloft).toBe(true);
  });
});
