/**
 * Many ships in one world (docs/design/working-up.md, C1; roadmap step 2.1): `world.ships[]`,
 * ours first, each with her own crew, orders and telemetry, all stepped together.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { addVessel, cloneWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

/** A second frigate, a mile north of ours, heading east under plain sail. */
const consort = (w: World) => addVessel(w, {
  id: "consort", cls: APOLLO, name: "Consort", preset: "plain sail", heading: 90, speedKn: 8,
  x: 0, y: 1852, weatherliness: F5_WEATHERLINESS,
});

describe("many ships in one world", () => {
  it("holds ours as the first and only ship of a new world", () => {
    const w = frigateAtSea();
    expect(w.ships).toHaveLength(1);
    expect(ours(w)).toBe(w.ships[0]);
    expect(ours(w).id).toBe("apollo");
    expect(ours(w).ship.name).toBe("Apollo");
  });

  it("adds a vessel with her own ship, crew and orders, where she was put", () => {
    const w = frigateAtSea();
    const v = consort(w);
    expect(w.ships).toHaveLength(2);
    expect(w.ships[1]).toBe(v);
    expect(v.ship.y).toBe(1852);
    expect(v.crew).not.toBe(ours(w).crew);
    expect(v.order).toBeNull();
    expect(() => consort(w)).toThrow(/consort/);
  });

  it("steps every ship: each sails on under her own way", () => {
    const w = frigateAtSea();
    const v = consort(w);
    sail(w, 60);
    expect(v.ship.x).toBeGreaterThan(150);
    expect(ours(w).ship.x).toBeGreaterThan(150);
    expect(v.tel).not.toBeNull();
  });

  it("obeys an order given to another ship, and only her", () => {
    const w = frigateAtSea();
    const v = consort(w);
    const order = issueOrder(w, { kind: "steer", heading: 135 }, v);
    expect(v.order).toBe(order);
    expect(ours(w).order).toBeNull();
    const events = sail(w, 600, () => order.status === "completed");
    expect(order.status).toBe("completed");
    expect(Math.abs(norm180(v.ship.heading - 135))).toBeLessThan(4);
    expect(Math.abs(norm180(ours(w).ship.heading - 90))).toBeLessThan(4);
    // Her reports are her own: the captain hears none of them.
    expect(events.some((e) => e.type === "OrderCompleted")).toBe(false);
    expect(v.events.some((e) => e.type === "OrderCompleted")).toBe(true);
  });

  it("does not change our ship's sailing by being there: she draws on a chance of her own", () => {
    const alone = frigateAtSea();
    const two = frigateAtSea();
    consort(two);
    issueOrder(two, { kind: "tack" }, two.ships[1]);
    sail(alone, 300);
    sail(two, 300);
    expect(ours(two).ship).toEqual(ours(alone).ship);
    expect(two.wind).toEqual(alone.wind);
  });

  it("clones every ship for the prediction ghost, each running on as the original would", () => {
    const w = frigateAtSea();
    consort(w);
    sail(w, 30);
    const c = cloneWorld(w);
    expect(c.ships).toHaveLength(2);
    expect(c.ships[1]!.ship).not.toBe(w.ships[1]!.ship);
    expect(c.ships[1]!.cls).toBe(w.ships[1]!.cls);
    for (let i = 0; i < 120; i++) { stepWorld(w); stepWorld(c); }
    expect(c.ships[1]!.ship).toEqual(w.ships[1]!.ship);
    expect(c.ships[0]!.ship).toEqual(w.ships[0]!.ship);
  });

  it("shows every ship in the god view's frame, ours first", () => {
    const w = frigateAtSea();
    consort(w);
    const f = snapshot(w);
    expect(f.ships.map((s) => s.id)).toEqual(["apollo", "consort"]);
    expect(f.ships[1]!.pose.y).toBe(1852);
  });
});
