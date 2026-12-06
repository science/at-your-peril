import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { isSet } from "../../src/ship/ship.ts";
import {
  createSailHandling, orderSailPlan, orderSailWork, presetTarget, sailPlanDone, sailsInHand, stepSailHandling,
  type SailHandling, type SailTarget,
} from "../../src/crew/sail-handling.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import type { ShipState } from "../../src/ship/types.ts";
import { DT, frigate } from "../sailing/support.ts";

/**
 * Sails worked by name rather than by plan (docs/design/working-the-sails.md, R5): the target is
 * sail by sail, and an order for some sails leaves the work on the others going.
 */

/** The target with the named sails changed. */
const withSails = (h: SailHandling, ship: ShipState, ids: string[], aim: (now: SailTarget[string]) => SailTarget[string]): SailTarget => {
  const t = sailsInHand(h, ship, APOLLO);
  for (const id of ids) t[id] = aim(t[id]!);
  return t;
};

/** Step until `done` (or the limit); seconds taken and the events. */
function stepUntil(h: SailHandling, ship: ShipState, done: () => boolean, limit = 1800) {
  const events: CrewEvent[] = [];
  let t = 0;
  for (; t < limit && !done(); t += DT) events.push(...stepSailHandling(h, ship, DT));
  return { t, events };
}

const COURSES = ["fore-course", "main-course"];
const TOPGALLANTS = ["fore-topgallant", "main-topgallant", "mizzen-topgallant"];

describe("the sails as they stand, or as the hands are making them", () => {
  it("with no work in hand, each sail as it stands; a sail let fly counts as going into its gear", () => {
    const ship = frigate("topsails");
    ship.sails["fore-course"]!.stage = "gear";
    ship.sails["jib"]!.stage = "flying";
    const t = sailsInHand(createSailHandling(), ship, APOLLO);
    expect(t["fore-topsail"]).toEqual({ stage: "set", reef: 0 });
    expect(t["fore-course"]).toEqual({ stage: "gear", reef: 0 });
    expect(t["jib"]!.stage).toBe("gear");
    expect(t["fore-royal"]!.stage).toBe("furled");
  });

  it("with a plan in hand, the plan", () => {
    const ship = frigate("plain sail");
    const h = createSailHandling();
    orderSailPlan(h, ship, APOLLO, "topsails", 14);
    expect(sailsInHand(h, ship, APOLLO)).toEqual(presetTarget(APOLLO, "topsails"));
  });
});

describe("working sails by name", () => {
  it("clew up the courses: spilled in 15 s, hauled up within a minute, left in their gear; nothing else touched", () => {
    const ship = frigate("plain sail");
    const h = createSailHandling();
    orderSailWork(h, ship, APOLLO, withSails(h, ship, COURSES, (a) => ({ ...a, stage: "gear" })), 14);
    stepUntil(h, ship, () => false, 15);
    expect(COURSES.every((id) => !isSet(ship.sails[id]!))).toBe(true);
    const { t, events } = stepUntil(h, ship, () => sailPlanDone(h));
    expect(t).toBeLessThan(60);
    expect(COURSES.every((id) => ship.sails[id]!.stage === "gear")).toBe(true);
    expect(isSet(ship.sails["fore-topsail"]!)).toBe(true);
    expect(events.at(-1)).toEqual({ type: "SailPlanSet", preset: null });
    expect(events.filter((e) => e.type === "SailHandled").map((e) => (e as { op: string }).op)).toEqual(["clew", "clew"]);
  });

  it("set the courses from their gear: drawing within a minute, nobody aloft", () => {
    const ship = frigate("topsails");
    for (const id of COURSES) ship.sails[id]!.stage = "gear";
    const h = createSailHandling();
    orderSailWork(h, ship, APOLLO, withSails(h, ship, COURSES, (a) => ({ ...a, stage: "set" })), 14);
    const { t } = stepUntil(h, ship, () => COURSES.every((id) => isSet(ship.sails[id]!)));
    expect(t).toBeLessThan(60);
  });

  it("furl the topgallants from their gear: the topmen stow them, mast by mast", () => {
    const ship = frigate("topsails");
    for (const id of TOPGALLANTS) ship.sails[id]!.stage = "gear";
    const h = createSailHandling();
    orderSailWork(h, ship, APOLLO, withSails(h, ship, TOPGALLANTS, (a) => ({ ...a, stage: "furled" })), 14);
    const { t } = stepUntil(h, ship, () => sailPlanDone(h));
    expect(TOPGALLANTS.every((id) => ship.sails[id]!.stage === "furled")).toBe(true);
    expect(t).toBeGreaterThan(90);
  });

  it("let fly the topgallants: they stop drawing within 5 s, flogging let fly, and the crew clews them up next", () => {
    const ship = frigate("plain sail");
    const h = createSailHandling();
    orderSailWork(h, ship, APOLLO, withSails(h, ship, TOPGALLANTS, (a) => ({ ...a, stage: "gear", letFly: true })), 14);
    stepUntil(h, ship, () => false, 5.5);
    for (const id of TOPGALLANTS) {
      expect(ship.sails[id]!.stage).toBe("flying");
      expect(ship.sails[id]!.letFly).toBe(true);
    }
    stepUntil(h, ship, () => sailPlanDone(h));
    for (const id of TOPGALLANTS) {
      expect(ship.sails[id]!.stage).toBe("gear");
      expect(ship.sails[id]!.letFly).toBeFalsy();
    }
  });

  it("reef the fore topsail: one reef in it, while the other topsails draw throughout", () => {
    const ship = frigate("topsails");
    const h = createSailHandling();
    orderSailWork(h, ship, APOLLO, withSails(h, ship, ["fore-topsail"], (a) => ({ ...a, reef: a.reef + 1 })), 14);
    let othersDrew = true;
    stepUntil(h, ship, () => {
      othersDrew &&= isSet(ship.sails["main-topsail"]!) && isSet(ship.sails["mizzen-topsail"]!);
      return sailPlanDone(h);
    });
    expect(ship.sails["fore-topsail"]!.reef).toBe(1);
    expect(isSet(ship.sails["fore-topsail"]!)).toBe(true);
    expect(othersDrew).toBe(true);
  });

  it("an order for some sails leaves the change in hand going for the rest", () => {
    const ship = frigate("plain sail");
    const h = createSailHandling();
    orderSailPlan(h, ship, APOLLO, "storm staysails", 14);
    stepUntil(h, ship, () => false, 20);
    orderSailWork(h, ship, APOLLO, withSails(h, ship, COURSES, (a) => ({ ...a, stage: "gear" })), 14);
    stepUntil(h, ship, () => sailPlanDone(h), 3600);
    expect(COURSES.every((id) => ship.sails[id]!.stage === "gear")).toBe(true);
    expect(["fore-topsail", "main-topsail", "fore-topgallant", "jib"].every((id) => ship.sails[id]!.stage === "furled")).toBe(true);
    expect(isSet(ship.sails["main-staysail"]!)).toBe(true);
  });
});
