import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { isSet, resolvePreset } from "../../src/ship/ship.ts";
import {
  createSailHandling, orderSailPlan, planSailChange, sailPlanDone, stepSailHandling, workInHand, type SailHandling,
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

const jobOn = (h: SailHandling, sail: string) => Object.values(h.lanes).flat().find((a) => a.sail === sail);

const matches = (ship: ShipState, preset: string) => {
  const plan = resolvePreset(APOLLO, preset);
  return Object.entries(plan).every(([id, p]) => isSet(ship.sails[id]!) === p.set && (!p.set || ship.sails[id]!.reef === p.reef));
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
    while (ship.sails["fore-topgallant"]!.stage === "set") { stepSailHandling(h, ship, DT); t += DT; }
    expect(t).toBeLessThan(furl.duration * 0.5);
    expect(h.lanes.fore![0]!.sail).toBe("fore-topgallant"); // still being stowed
  });

  describe("a new order keeps the work already done (working-the-sails.md, R1)", () => {
    const step = (h: ReturnType<typeof createSailHandling>, ship: ShipState, seconds: number) => {
      for (let t = 0; t < seconds; t += DT) stepSailHandling(h, ship, DT);
    };

    it("a job the new plan still needs keeps its time: the UAT sequence, 18 s and 50 s apart", () => {
      const ship = frigate("all plain sail");
      const h = createSailHandling();
      orderSailPlan(h, ship, APOLLO, "topsails", 14);
      step(h, ship, 18);
      const left = (sail: string) => { const a = jobOn(h, sail)!; return a.duration - a.elapsed; };
      const royal = jobOn(h, "fore-royal")!;
      expect(royal.elapsed).toBeCloseTo(18, 5);
      const royalLeft = left("fore-royal");
      orderSailPlan(h, ship, APOLLO, "double-reefed topsails", 14);
      expect(h.lanes.fore![0]!.sail).toBe("fore-royal");
      expect(left("fore-royal")).toBeCloseTo(royalLeft, 5);
      step(h, ship, 50);
      const before = Object.fromEntries(Object.values(h.lanes).flat().filter((a) => a.elapsed > 0).map((a) => [a.sail, { op: a.op, left: a.duration - a.elapsed }]));
      orderSailPlan(h, ship, APOLLO, "storm staysails", 14);
      for (const [sail, was] of Object.entries(before)) {
        const now = jobOn(h, sail);
        if (now && now.op === was.op) expect(now.duration - now.elapsed).toBeCloseTo(was.left, 5);
      }
      // The fore royal was clewed up in the first order's time and is still being stowed.
      expect(h.lanes.fore![0]!.sail).toBe("fore-royal");
      expect(left("fore-royal")).toBeCloseTo(royalLeft - 50, 5);
    });

    it("the same order given twice takes no longer than once", () => {
      const once = frigate("plain sail");
      const t1 = handle(once, "topsails", 19).t;
      const twice = frigate("plain sail");
      const h = createSailHandling();
      orderSailPlan(h, twice, APOLLO, "topsails", 19);
      step(h, twice, 60);
      orderSailPlan(h, twice, APOLLO, "topsails", 19);
      let t = 60;
      for (; t < 3600 && !sailPlanDone(h); t += DT) stepSailHandling(h, twice, DT);
      expect(t).toBeCloseTo(t1, 0);
      expect(matches(twice, "topsails")).toBe(true);
    });

    it("a sail clewed up for a furl is still furled when the new plan also wants it in", () => {
      const ship = frigate("plain sail");
      const h = createSailHandling();
      orderSailPlan(h, ship, APOLLO, "topsails", 19);
      step(h, ship, 60);
      expect(ship.sails["fore-topgallant"]!.stage).toBe("gear"); // clewed up, not yet stowed
      const was = jobOn(h, "fore-topgallant")!;
      const left = was.duration - was.elapsed;
      orderSailPlan(h, ship, APOLLO, "storm staysails", 19);
      expect(h.lanes.fore![0]).toMatchObject({ sail: "fore-topgallant", op: "furl" });
      expect(h.lanes.fore![0]!.duration - h.lanes.fore![0]!.elapsed).toBeCloseTo(left, 5);
    });

    it("a job the new plan does not need is dropped, and the sail is left as it is", () => {
      const ship = frigate("plain sail");
      const h = createSailHandling();
      orderSailPlan(h, ship, APOLLO, "topsails", 19);
      step(h, ship, 10); // the topgallants are being clewed up, still drawing
      orderSailPlan(h, ship, APOLLO, "plain sail", 19);
      expect(sailPlanDone(h)).toBe(true);
      expect(matches(ship, "plain sail")).toBe(true);
    });
  });

  describe("the stages a sail passes through (working-the-sails.md, R2)", () => {
    it("a furl clews the sail up into its gear first, then stows it", () => {
      const ship = frigate("plain sail");
      const h = createSailHandling();
      orderSailPlan(h, ship, APOLLO, "topsails", 19);
      const seen = new Set<string>();
      for (let t = 0; t < 3600 && !sailPlanDone(h); t += DT) {
        stepSailHandling(h, ship, DT);
        seen.add(ship.sails["fore-topgallant"]!.stage);
      }
      expect([...seen]).toEqual(["set", "flying", "gear", "furled"]) // spilled, clewed up, stowed (R3);
    });

    it("making sail ends with the sail set", () => {
      const ship = frigate("topsails");
      handle(ship, "plain sail", 12);
      expect(ship.sails["fore-course"]!.stage).toBe("set");
    });

    it("a sail in its gear the plan does not want is furled: only the stowing is left to do", () => {
      const fromSet = planSailChange(frigate("plain sail"), APOLLO, "topsails", 12).find((a) => a.sail === "fore-course")!;
      const ship = frigate("plain sail");
      ship.sails["fore-course"]!.stage = "gear"; // hauled up, as when hove to
      const fromGear = planSailChange(ship, APOLLO, "topsails", 12).find((a) => a.sail === "fore-course")!;
      expect(fromGear.op).toBe("furl");
      expect(fromGear.steps.map((x) => x.kind)).toEqual(["furl"]);
      expect(fromSet.steps.map((x) => x.kind)).toEqual(["clew", "furl"]);
      expect(fromGear.duration).toBeLessThan(fromSet.duration);
    });

    it("a split sail is never set again, but its rags are furled", () => {
      const ship = frigate("plain sail");
      ship.sails["fore-topgallant"]!.split = true;
      const acts = planSailChange(ship, APOLLO, "topsails", 12);
      expect(acts.find((a) => a.sail === "fore-topgallant")?.op).toBe("furl");
      const furled = frigate("topsails");
      furled.sails["fore-topgallant"]!.split = true;
      expect(planSailChange(furled, APOLLO, "plain sail", 12).some((a) => a.sail === "fore-topgallant")).toBe(false);
    });
  });

  describe("deck and aloft (working-the-sails.md, R3)", () => {
    const run = (ship: ShipState, preset: string, windKn: number, watch: (t: number, h: SailHandling) => void = () => {}) => {
      const h = createSailHandling();
      orderSailPlan(h, ship, APOLLO, preset, windKn);
      let t = 0;
      for (; t < 3600 && !sailPlanDone(h); t += DT) { stepSailHandling(h, ship, DT); watch(t + DT, h); }
      return t;
    };
    const dropped = (from: string, to: string) => {
      const a = resolvePreset(APOLLO, from), b = resolvePreset(APOLLO, to);
      return Object.keys(a).filter((id) => a[id]!.set && !b[id]!.set);
    };

    it("storm staysails from all plain sail: every sail spilled within 20 s, all clewed up within 90 s, stowed in 8 to 12 minutes", () => {
      const ship = frigate("all plain sail");
      const going = dropped("all plain sail", "storm staysails");
      let spilledBy = Infinity, clewedBy = Infinity;
      const t = run(ship, "storm staysails", 14, (now) => {
        if (spilledBy === Infinity && going.every((id) => ship.sails[id]!.stage !== "set")) spilledBy = now;
        if (clewedBy === Infinity && going.every((id) => ship.sails[id]!.stage === "gear" || ship.sails[id]!.stage === "furled")) clewedBy = now;
      });
      expect(spilledBy).toBeLessThanOrEqual(20);
      expect(clewedBy).toBeLessThanOrEqual(90);
      expect(t).toBeGreaterThanOrEqual(480);
      expect(t).toBeLessThanOrEqual(720);
      expect(matches(ship, "storm staysails")).toBe(true);
    });

    it("a crack crew does it in about half the time", () => {
      const avg = run(frigate("all plain sail"), "storm staysails", 14);
      const crack = frigate("all plain sail");
      crack.crew = { ...crack.crew, training: 1 };
      expect(run(crack, "storm staysails", 14)).toBeLessThan(avg * 0.75);
    });

    it("a sail set from its gear draws within a minute; one set from furled must be loosed aloft first", () => {
      const fromGear = frigate("topsails");
      fromGear.sails["fore-course"]!.stage = "gear";
      fromGear.sails["main-course"]!.stage = "gear";
      let gearAt = Infinity;
      run(fromGear, "plain sail", 12, (now) => { if (gearAt === Infinity && fromGear.sails["fore-course"]!.stage === "set") gearAt = now; });
      expect(gearAt).toBeLessThanOrEqual(60);

      const fromFurled = frigate("double-reefed topsails"); // the topgallants furled
      const seen: string[] = [];
      let setAt = Infinity;
      run(fromFurled, "double-reefed topsails and topgallants", 12, (now) => {
        const st = fromFurled.sails["main-topgallant"]!.stage;
        if (seen.at(-1) !== st) seen.push(st);
        if (setAt === Infinity && st === "set") setAt = now;
      });
      expect(seen).toEqual(["furled", "gear", "set"]); // loosed aloft, then sheeted home and hoisted
      expect(setAt).toBeGreaterThan(gearAt);
    });

    it("a topsail set from furled takes about two minutes", () => {
      const ship = frigate("bare poles");
      let setAt = Infinity;
      run(ship, "topsails", 12, (now) => { if (setAt === Infinity && ship.sails["main-topsail"]!.stage === "set") setAt = now; });
      expect(setAt).toBeGreaterThanOrEqual(100);
      expect(setAt).toBeLessThanOrEqual(150);
    });

    it("reefing spills the topsail for as long as the reef takes, then hoists it again", () => {
      const ship = frigate("reefed topsails");
      let out = 0;
      const stages: string[] = [];
      run(ship, "double-reefed topsails", 14, () => {
        const st = ship.sails["fore-topsail"]!.stage;
        if (st !== "set") out += DT;
        if (stages.at(-1) !== st) stages.push(st);
      });
      expect(stages).toEqual(["set", "flying", "gear", "set"]);
      expect(out).toBeGreaterThanOrEqual(240); // a reef band, average crew
      expect(ship.sails["fore-topsail"]!.reef).toBe(2);
    });

    it("the deck clews up on every mast at once, and the topmen furl from the top down", () => {
      const ship = frigate("plain sail");
      const h = createSailHandling();
      orderSailPlan(h, ship, APOLLO, "storm staysails", 14);
      for (let t = 0; t < 10; t += DT) stepSailHandling(h, ship, DT);
      const deck = workInHand(h).filter((w) => w.where === "deck").map((w) => w.sail);
      for (const id of dropped("plain sail", "storm staysails")) expect(deck).toContain(id);
      const order: string[] = [];
      for (let t = 10; t < 3600 && !sailPlanDone(h); t += DT) {
        stepSailHandling(h, ship, DT);
        for (const w of workInHand(h)) if (w.where === "aloft" && w.lane === "fore" && order.at(-1) !== w.sail) order.push(w.sail);
      }
      expect(order).toEqual(["fore-topgallant", "fore-topsail", "fore-course"]);
    });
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
