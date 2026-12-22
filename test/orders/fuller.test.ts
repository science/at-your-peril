/**
 * A brig under close-reefed topsails and the balance-reefed boom mainsail, no course set, in a gale (T136): the master
 * sails her half a point fuller than she can lie, says so once, warns of a closer course, and boxes her off taken aback.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { issueOrders } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { createWorld, envOf, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

const SIX_POINTS = 67.5, FULLER = 73.125;

function inAGale(o: { preset?: string; kn?: number; seed?: number; heading?: number } = {}): World {
  return createWorld({
    cls: ALBATROSS, name: "Pelican", preset: o.preset ?? "close-reefed topsails", heading: o.heading ?? 285, speedKn: 3,
    wind: { from: 0, kn: o.kn ?? 30 }, seed: o.seed ?? 1, weatherliness: { closeHauledTwa: SIX_POINTS, madeGoodTwa: 80 },
  });
}
const run = (w: World, s: number, each: () => void = () => {}): GameEvent[] => {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { out.push(...stepWorld(w)); each(); }
  return out;
};
const off = (w: World) => Math.abs(norm180(envOf(w).wind.dir - ours(w).ship.heading));
const helmTwa = (w: World) => { const h = ours(w).crew.helm.order; return h.kind === "wind" ? Math.abs(h.twa) : null; };

describe("full and by under close-reefed topsails in a gale", () => {
  it("he sails her half a point fuller, and says so once", () => {
    const w = inAGale();
    issueOrders(w, [{ kind: "full-and-by" }]);
    const said = run(w, 600).filter((e) => e.type === "KeptFuller");
    expect(helmTwa(w)).toBeCloseTo(FULLER, 3);
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/half a point/);
    issueOrders(w, [{ kind: "full-and-by" }]);
    expect(run(w, 60).filter((e) => e.type === "KeptFuller")).toEqual([]);
  });

  it.each([["with the courses set", { preset: "courses and close-reefed topsails" }], ["in a moderate breeze", { kn: 14 }]])("not %s", (_, o) => {
    const w = inAGale(o);
    issueOrders(w, [{ kind: "full-and-by" }]);
    expect(run(w, 120).filter((e) => e.type === "KeptFuller")).toEqual([]);
    expect(helmTwa(w)).toBe(SIX_POINTS);
  });

  it("back to six points when the sail is changed", () => {
    const w = inAGale();
    issueOrders(w, [{ kind: "full-and-by" }]);
    run(w, 60);
    ours(w).ship.sails["fore-course"]!.stage = "set";
    run(w, 5);
    expect(ours(w).crew.weatherliness).toEqual({ closeHauledTwa: SIX_POINTS, madeGoodTwa: 80 });
    expect(helmTwa(w)).toBe(SIX_POINTS);
  });
});

describe("a course closer than that", () => {
  it("is carried out, and he warns once that she may be taken aback", () => {
    const w = inAGale();
    run(w, 5);
    issueOrders(w, [{ kind: "steer", heading: 290 }]); // 70 degrees off
    const events = run(w, 300);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: 290 });
    const warned = events.filter((e) => e.type === "MayBeTakenAback");
    expect(warned).toHaveLength(1);
    expect(describeEvent(warned[0]!, w)).toMatch(/taken aback/);
    expect(ours(w).crew.manoeuvre).toBeNull();
  });

  it("nothing is said of a course she lies easily", () => {
    const w = inAGale({ heading: 270 });
    issueOrders(w, [{ kind: "steer", heading: 270 }]);
    expect(run(w, 120).filter((e) => e.type === "MayBeTakenAback")).toEqual([]);
  });
});

describe("taken aback under them", () => {
  const caught = (w: World) => { const s = ours(w).ship; s.heading = 350; s.u = -0.4; s.r = 0; };

  it("he boxes her off without waiting to be told, and takes up the captain's order again", () => {
    const w = inAGale();
    issueOrders(w, [{ kind: "full-and-by" }]);
    run(w, 30);
    caught(w);
    const events = run(w, 900);
    expect(events.filter((e) => e.type === "BoxingOff").length).toBeGreaterThan(0);
    expect(helmTwa(w)).toBeCloseTo(FULLER, 3);
    expect(off(w)).toBeGreaterThan(60);
    expect(ours(w).ship.u).toBeGreaterThan(0.5);
  });

  it("not when the captain has laid a yard aback", () => {
    const w = inAGale();
    setHelmOrder(ours(w).crew.helm, { kind: "course", heading: 285 });
    run(w, 5);
    ours(w).ship.trim.main.mode = "aback";
    caught(w);
    expect(run(w, 120).filter((e) => e.type === "BoxingOff")).toEqual([]);
  });
});
