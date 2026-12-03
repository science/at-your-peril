import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { resolvePreset } from "../../src/ship/ship.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { knots } from "../../src/core/units.ts";
import { belay, estimateWeatherliness, issueOrder } from "../../src/orders/orders.ts";
import { frigateAtSea, sail } from "./support.ts";
import type { GameEvent } from "../../src/orders/types.ts";

const completedOrders = (events: GameEvent[]) => events.filter((e) => e.type === "OrderCompleted");

describe("orders", () => {
  it("steer: comes round to the course and reports when steady on it", () => {
    const w = frigateAtSea({ heading: 90 });
    const order = issueOrder(w, { kind: "steer", heading: 135 });
    const events = sail(w, 600, (t) => t.includes("OrderCompleted"));
    expect(completedOrders(events)).toHaveLength(1);
    expect(order.status).toBe("completed");
    expect(Math.abs(norm180(w.ship.heading - 135))).toBeLessThan(4);
  });

  it("make sail: the crew sets the plan while the ship keeps her course", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 90 });
    issueOrder(w, { kind: "make-sail", preset: "double-reefed topsails" });
    const events = sail(w, 1800, (t) => t.includes("OrderCompleted") && w.sailOrder === null);
    expect(events.some((e) => e.type === "OrderCompleted" && e.data?.kind === "make-sail")).toBe(true);
    const plan = resolvePreset(APOLLO, "double-reefed topsails");
    expect(Object.entries(plan).every(([id, p]) => w.ship.sails[id]!.set === p.set)).toBe(true);
    expect(w.crew.helm.order).toEqual({ kind: "course", heading: 90 }); // the sail order did not replace the helm order
  });

  it("tack: comes about and reports the order complete", () => {
    const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6 });
    issueOrder(w, { kind: "full-and-by" });
    sail(w, 120);
    issueOrder(w, { kind: "tack" });
    const events = sail(w, 600, (t) => t.includes("OrderCompleted"));
    expect(completedOrders(events)[0]?.data?.kind).toBe("tack");
    expect(norm180(0 - w.ship.heading)).toBeLessThan(0); // wind now on the larboard side
  });

  it("belay: stops a manoeuvre and steadies her on her present heading", () => {
    const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6 });
    issueOrder(w, { kind: "full-and-by" });
    sail(w, 60);
    const tack = issueOrder(w, { kind: "wear" });
    sail(w, 30);
    belay(w);
    expect(tack.status).toBe("belayed");
    expect(w.crew.manoeuvre).toBeNull();
    expect(w.crew.helm.order.kind).toBe("course");
    expect(Object.values(w.ship.trim).every((g) => g.mode === "auto")).toBe(true);
  });

  it("beat to: works up to windward and reports the mark reached", () => {
    const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6 });
    issueOrder(w, { kind: "beat-to", bearing: 0, distanceNm: 3 });
    const events = sail(w, 4 * 3600, (t) => t.includes("OrderCompleted"));
    expect(completedOrders(events)[0]?.data?.kind).toBe("beat-to");
    expect(w.ship.y).toBeGreaterThan(3 * NAUTICAL_MILE - 400);
  });

  it("estimates how close she can lie from her polar", () => {
    const w = estimateWeatherliness(APOLLO, "plain sail", 19);
    expect(w.closeHauledTwa).toBeGreaterThanOrEqual(56);
    expect(w.closeHauledTwa).toBeLessThanOrEqual(73);
    expect(w.madeGoodTwa).toBeGreaterThan(w.closeHauledTwa);
  });
});

describe("events", () => {
  it("reports the wind rising by a Beaufort force", () => {
    const w = frigateAtSea({ windKn: 19 });
    issueOrder(w, { kind: "steer", heading: 90 });
    scheduleWindChange(w.wind, { at: 60, over: 120, toSpeed: knots(26) });
    const events = sail(w, 400);
    const rising = events.find((e) => e.type === "WindRising");
    expect(rising?.significance).toBeGreaterThanOrEqual(2);
  });

  it("reports a shift of wind of a point or more", () => {
    const w = frigateAtSea({ windKn: 19 });
    issueOrder(w, { kind: "steer", heading: 90 });
    scheduleWindChange(w.wind, { at: 60, over: 60, toDir: 20 });
    const events = sail(w, 300);
    expect(events.some((e) => e.type === "WindShift")).toBe(true);
  });

  it("an overpressed ship carries away a spar, sooner or later, and says so", () => {
    const w = frigateAtSea({ preset: "all plain sail", windKn: 30, heading: 61.875 + 0, windFrom: 0 });
    issueOrder(w, { kind: "full-and-by" });
    const events = sail(w, 1800, (t) => t.includes("SparCarriedAway"));
    expect(events.some((e) => e.type === "Overpressed")).toBe(true);
    const lost = events.find((e) => e.type === "SparCarriedAway");
    expect(lost?.significance).toBe(3);
    expect(Object.values(w.ship.sectionsLost).some(Boolean)).toBe(true);
  });

  it("the same seed gives the same history", () => {
    const run = () => {
      const w = frigateAtSea({ seed: 9 });
      issueOrder(w, { kind: "steer", heading: 120 });
      const events = sail(w, 300);
      return JSON.stringify({ ship: w.ship, events });
    };
    expect(run()).toBe(run());
  });
});
