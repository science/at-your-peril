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
import { describeEvent } from "../../src/present/text.ts";
import { hullPolygon } from "../../src/ship/outline.ts";
import { capsuleToPolygon } from "../../src/core/shapes.ts";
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

/**
 * A second frigate lying stopped across our course `ahead` metres off, heading north, her
 * crew's helm held so she stays where she is put.
 */
const lyingAcross = (w: World, ahead: number) => addVessel(w, {
  id: "consort", cls: APOLLO, name: "Consort", preset: "bare poles", heading: 0, speedKn: 0,
  x: ours(w).ship.x + ahead, y: ours(w).ship.y, weatherliness: F5_WEATHERLINESS,
});

describe("ships touching ships", () => {
  it("cries out at close quarters when our course will touch another ship, naming her", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    lyingAcross(w, 260);
    const events = sail(w, 120, (t) => t.includes("CloseQuarters"));
    const cry = events.find((e) => e.type === "CloseQuarters");
    expect(cry?.data!.object).toBe("consort");
    expect(describeEvent(cry!, w)).toMatch(/^Officer of the watch: Consort close aboard/);
  });

  it("does not cry out for a ship she will pass well clear of", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    addVessel(w, { id: "consort", cls: APOLLO, name: "Consort", preset: "bare poles", heading: 0, speedKn: 0, x: 260, y: 300, weatherliness: F5_WEATHERLINESS });
    const events = sail(w, 120);
    expect(events.some((e) => e.type === "CloseQuarters")).toBe(false);
  });

  it("allows for the other ship's own way: one crossing ahead to pass clear is no danger", () => {
    // She is just north of our course line, running south before the wind across our bow: well
    // clear of it, and going away, by the time we arrive. Taken as lying still, she would be in our way.
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    addVessel(w, { id: "consort", cls: APOLLO, name: "Consort", preset: "plain sail", heading: 180, speedKn: 9, x: 400, y: 20, weatherliness: F5_WEATHERLINESS });
    const events = sail(w, 90);
    expect(events.some((e) => e.type === "CloseQuarters")).toBe(false);
  });

  it("records running into another ship as a contact, graded by the closing speed", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    lyingAcross(w, 200);
    const events = sail(w, 120, (t) => t.includes("ContactStarted"));
    const hit = events.find((e) => e.type === "ContactStarted");
    expect(hit?.data!.object).toBe("consort");
    expect(["stem", "bow"]).toContain(hit?.data!.part);
    expect(Number(hit!.data!.closingKn)).toBeGreaterThan(2);
  });

  it("pushes the other ship clear, never through: the hulls never overlap", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    const v = lyingAcross(w, 200);
    const hull = APOLLO.hull;
    for (let i = 0; i < 240; i++) {
      stepWorld(w);
      const me = hullPolygon(hull.lwl, hull.beam, ours(w).ship);
      // her hull as a capsule along her centre line, as the contact test sees her
      const h = (v.ship.heading * Math.PI) / 180, half = (hull.lwl - hull.beam) / 2;
      const a = { x: v.ship.x - half * Math.sin(h), y: v.ship.y - half * Math.cos(h) }, b = { x: v.ship.x + half * Math.sin(h), y: v.ship.y + half * Math.cos(h) };
      expect(capsuleToPolygon(a, b, me)).toBeGreaterThan(hull.beam / 2 - 0.1);
    }
  });
});
