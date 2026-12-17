import { describe, expect, it } from "vitest";
import { createWorld } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { FOUL_CHANCE, FOUL_HOLD, holdingOf, letGo, swingRoom, tackleOf, weigh } from "../../src/orders/anchors.ts";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";
import { BANK, TEST_ORIGIN, testCoast } from "../coast/support.ts";
import { moved, rideFor, riding } from "./support.ts";

/** Her bearing from her anchor (deg). */
const lie = (v: { ship: { x: number; y: number } }, at: { x: number; y: number }): number =>
  ((Math.atan2(v.ship.x - at.x, v.ship.y - at.y) * 180) / Math.PI + 360) % 360;

describe("riding to the stream and swinging at the turn (anchoring.md, M5 and A3)", () => {
  it("in a calm she lies down-tide of her anchor, and swings round it when the stream turns", () => {
    const { w, v, a, from } = riding({ windKn: 1, scope: 7 });
    w.current = { east: 0.6, north: 0 };
    rideFor(w, 20);
    expect(Math.abs(lie(v, a.at!) - 90)).toBeLessThan(25);
    w.current = { east: -0.6, north: 0 };
    rideFor(w, 30);
    expect(Math.abs(lie(v, a.at!) - 270)).toBeLessThan(25);
    expect(moved(a, from)).toBeLessThan(15);
  });

  it("swinging over her anchor at slack water the cable seldom fouls it: the watch sheers her clear", () => {
    expect(FOUL_CHANCE).toBeLessThanOrEqual(0.02);
    let fouled = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { w, a } = riding({ windKn: 1, scope: 7, seed });
      w.current = { east: 0.6, north: 0 };
      rideFor(w, 15);
      w.current = { east: -0.6, north: 0 };
      rideFor(w, 25);
      if (a.foul) fouled++;
      expect(a.swings, `seed ${seed}`).toBe(1);
    }
    expect(fouled).toBeLessThanOrEqual(1);
  });

  it("a foul anchor holds poorly, and comes up foul when weighed, which takes longer", () => {
    const clear = riding({ windKn: 8, scope: 6 }), foul = riding({ windKn: 8, scope: 6 });
    foul.a.foul = true;
    expect(holdingOf(foul.w, foul.v, foul.a)).toBeCloseTo(FOUL_HOLD * holdingOf(clear.w, clear.v, clear.a), 6);
    rideFor(clear.w, 10);
    rideFor(foul.w, 10);
    const t0 = clear.w.t;
    weigh(clear.w, clear.v, "best-bower");
    weigh(foul.w, foul.v, "best-bower");
    const doneAt = (events: { t: number; type: string }[]) => (events.find((e) => e.type === "AnchorCatted")?.t ?? Infinity) - t0;
    const c = doneAt(rideFor(clear.w, 60)), f = rideFor(foul.w, 60);
    expect(f.some((e) => e.type === "AnchorFoul")).toBe(true);
    expect(doneAt(f) - c).toBeGreaterThan(5 * 60);
    expect(foul.a.foul ?? false).toBe(false);
  });
});

describe("the swinging circle against the lowest water (anchoring.md, M5)", () => {
  it("the master's figure: the least water anywhere she can swing, at the lowest of the coming tide", () => {
    const { w, v, a } = riding({ scope: 7 });
    const room = swingRoom(w, v, a);
    // On the even slope of the test anchorage, the shoalest of her circle is its southern edge.
    expect(room.radius).toBeGreaterThan(a.out * 0.9);
    expect(room.least).toBeLessThan(depthAt(w, a.at!));
    expect(room.least).toBeGreaterThan(v.cls.hull.draught);
  });

  it("let go too near the bank, her circle takes her over it: less water than she draws", () => {
    const w = createWorld({
      cls: ALBATROSS, name: "Pelican", preset: "bare poles", heading: 0, speedKn: 0,
      wind: { from: 0, kn: 6 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: testCoast(),
    });
    const v = w.ships[0]!;
    v.ship.x = BANK.x;
    v.ship.y = BANK.y + BANK.r + 70;
    setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
    const a = tackleOf(v)[0]!;
    a.bent = true;
    expect(letGo(w, v, "best-bower", 7 * depthAt(w, v.ship)).ok).toBe(true);
    const room = swingRoom(w, v, a);
    expect(room.least).toBeLessThan(v.cls.hull.draught);
    expect(Math.hypot(room.at.x - BANK.x, room.at.y - BANK.y)).toBeLessThan(BANK.r + 60);
  });
});
