import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { resolvePreset } from "../../src/ship/ship.ts";
import {
  createSailHandling, orderSailPlan, planSailChange, sailPlanDone, stepSailHandling,
} from "../../src/crew/sail-handling.ts";
import { DT, frigate } from "../sailing/support.ts";
import type { ShipState } from "../../src/ship/types.ts";
import type { CrewEvent } from "../../src/crew/events.ts";

/** Run the sail handlers until the plan is done; returns seconds taken and the events. */
function handle(ship: ShipState, preset: string, windKn: number, limit = 3600) {
  const h = createSailHandling();
  orderSailPlan(h, ship, APOLLO, preset, windKn);
  const events: CrewEvent[] = [];
  let t = 0;
  for (; t < limit && !sailPlanDone(h); t += DT) events.push(...stepSailHandling(h, ship, DT));
  return { t, events };
}

const matches = (ship: ShipState, preset: string) => {
  const plan = resolvePreset(APOLLO, preset);
  return Object.entries(plan).every(([id, p]) => ship.sails[id]!.set === p.set && (!p.set || ship.sails[id]!.reef === p.reef));
};

describe("sail handling", () => {
  it("plans shortening sail aloft first: topgallants in before the topsails are reefed", () => {
    const ship = frigate("plain sail");
    const actions = planSailChange(ship, APOLLO, "double-reefed topsails", 19);
    const fore = actions.filter((a) => a.lane === "fore").map((a) => `${a.op} ${a.sail}`);
    expect(fore).toEqual(["furl fore-topgallant", "reef fore-topsail"]);
    expect(actions.find((a) => a.sail === "fore-topsail")!.reef).toBe(2);
  });

  it("plans making sail from the deck up: topsails before topgallants", () => {
    const ship = frigate("courses and close-reefed topsails");
    const fore = planSailChange(ship, APOLLO, "plain sail", 12).filter((a) => a.lane === "fore").map((a) => a.sail);
    expect(fore.indexOf("fore-topsail")).toBeLessThan(fore.indexOf("fore-topgallant"));
  });

  it("ends with the ordered sail plan set, and says so", () => {
    const ship = frigate("plain sail");
    const { events } = handle(ship, "double-reefed topsails", 19);
    expect(matches(ship, "double-reefed topsails")).toBe(true);
    expect(events.at(-1)).toEqual({ type: "SailPlanSet", preset: "double-reefed topsails" });
  });

  it("works the masts in parallel: quicker than doing every job in turn", () => {
    const ship = frigate("plain sail");
    const total = planSailChange(ship, APOLLO, "double-reefed topsails", 19).reduce((s, a) => s + a.duration, 0);
    const { t } = handle(ship, "double-reefed topsails", 19);
    expect(t).toBeLessThan(total * 0.6);
    // A topsail reef takes minutes, not seconds (average crew): two bands at least five minutes.
    expect(t).toBeGreaterThan(300);
  });

  it("a well-drilled crew is quicker aloft; a gale slows everyone", () => {
    const time = (training: number, windKn: number) => {
      const ship = frigate("plain sail");
      ship.crew = { ...ship.crew, training };
      return handle(ship, "double-reefed topsails", windKn).t;
    };
    expect(time(1, 19)).toBeLessThan(time(0.5, 19) * 0.8);
    expect(time(0.5, 35)).toBeGreaterThan(time(0.5, 19) * 1.2);
  });

  it("a sail stops drawing once clewed up, before it is furled", () => {
    const ship = frigate("plain sail");
    const h = createSailHandling();
    orderSailPlan(h, ship, APOLLO, "topsails", 19);
    const furl = h.lanes.fore!.find((a) => a.sail === "fore-topgallant")!;
    let t = 0;
    while (ship.sails["fore-topgallant"]!.set) { stepSailHandling(h, ship, DT); t += DT; }
    expect(t).toBeLessThan(furl.duration * 0.5);
    expect(h.lanes.fore![0]!.sail).toBe("fore-topgallant"); // still being stowed
  });

  it("does not try to set a sail that has been carried away", () => {
    const ship = frigate("double-reefed topsails");
    ship.sails["fore-topgallant"]!.lost = true;
    const actions = planSailChange(ship, APOLLO, "plain sail", 12);
    expect(actions.some((a) => a.sail === "fore-topgallant")).toBe(false);
  });
});

describe("studding sails", () => {
  it("are set after the plain sail on their mast, and none go on the mizzen", () => {
    const ship = frigate("all plain sail");
    const actions = planSailChange(ship, APOLLO, "all sail", 13);
    expect(actions.filter((a) => a.lane === "fore").map((a) => a.sail)).toEqual([
      "fore-lower-studding", "fore-topmast-studding", "fore-topgallant-studding",
    ]);
    expect(actions.filter((a) => a.lane === "main").map((a) => a.sail)).toEqual(["main-topmast-studding", "main-topgallant-studding"]);
    expect(actions.some((a) => a.lane === "mizzen")).toBe(false);
  });
  it("take a few minutes for each, booms and all, and come in faster than they go up", () => {
    const ship = frigate("all plain sail");
    const set = planSailChange(ship, APOLLO, "all sail", 13).find((a) => a.sail === "fore-topmast-studding")!;
    expect(set.duration).toBeGreaterThanOrEqual(90);
    expect(set.duration).toBeLessThanOrEqual(240);
    const full = frigate("all sail");
    const furl = planSailChange(full, APOLLO, "all plain sail", 13).find((a) => a.sail === "fore-topmast-studding")!;
    expect(furl.duration).toBeLessThan(set.duration);
  });
});
