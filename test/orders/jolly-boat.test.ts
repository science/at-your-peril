/**
 * The jolly boat (the-convoy-orders.md, 5): a brig-sloop carried a cutter and a jolly boat. The jolly boat
 * is a second, smaller boat: a coxswain and four oars, carrying one prize crew of three. She sails as the
 * cutter's class until a smaller boat is built.
 */
import { describe, expect, it } from "vitest";
import { CABLE, knots, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { officerOf, possess } from "../../src/orders/boat-officer.ts";
import { boatShapeId, boatVessel, crewToPut, hoistOut, prizeCrewFor, prizeMenOf } from "../../src/orders/boats.ts";
import { scaledShape, shapeOf } from "../../src/ship/shape.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { colours, showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER, JOLLY_DRAG } from "../../src/ship/classes/cutter.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { createShip } from "../../src/ship/ship.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { Rng } from "../../src/core/rng.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    all.push(...stepWorld(w));
    if (done(all)) break;
  }
  return all;
}
/** The cutter's class steady on a point of sail in a moderate breeze, with the jolly boat's drag or without. */
function steady(twa: number, jolly: boolean): { kn: number; leeway: number } {
  const ship = createShip(CUTTER, { name: "t", preset: CUTTER.sailLadder[0]!, speed: knots(4) });
  if (jolly) ship.dragging = [{ id: "small-boat", x: 0, y: 0, cdA: JOLLY_DRAG, keel: true }];
  const env = { wind: { dir: twa, speed: knots(10) }, waveHeight: 0.3, current: { east: 0, north: 0 } };
  const rng = new Rng(1);
  let kn = 0, leeway = 0, n = 0;
  for (let t = 0; t < 600; t += 0.5) {
    const tel = stepShip(ship, CUTTER, env, 0.5, rng);
    ship.heading = 0; ship.r = 0; ship.seaYawAmp = 0;
    if (t > 480) { kn += tel.speedKn; leeway += tel.leewayDeg; n++; }
  }
  return { kn: kn / n, leeway: leeway / n };
}

const has = (type: string) => (es: GameEvent[]) => es.some((e) => e.type === type);

describe("the jolly boat", () => {
  it("is in use in the brig-sloop and the frigate: a coxswain and four oars, one prize crew of three; the cutter ten men and two of five", () => {
    for (const cls of [ALBATROSS, APOLLO]) {
      const jolly = cls.boats!.find((b) => b.id === "jolly-boat")!;
      expect(jolly.vessel, cls.id).toBe("cutter");
      expect(jolly).toMatchObject({ crew: 5, prizeCrews: 1, prizeCrew: 3 });
      expect(cls.boats!.find((b) => b.id === "first-cutter")).toMatchObject({ vessel: "cutter", crew: 10, prizeCrews: 2, prizeCrew: 5 });
    }
    expect(prizeMenOf(ALBATROSS, "jolly-boat")).toBe(3);
    expect(prizeMenOf(ALBATROSS, "first-cutter")).toBe(10);
  });

  it("a prize crew by the prize's class (T174): three for a small merchant, five for a prize of war; four kept to pull", () => {
    expect(prizeCrewFor(CHASSE_MAREE)).toBe(3);
    expect(prizeCrewFor(GUN_BRIG)).toBe(5);
    expect(prizeCrewFor(LUGGER)).toBe(5);
    // The cutter's ten: two small merchants and four left to pull home; a third takes the last four, and the boat in tow.
    expect(crewToPut(10, 3)).toEqual({ men: 3, last: false });
    expect(crewToPut(7, 3)).toEqual({ men: 3, last: false });
    expect(crewToPut(4, 3)).toEqual({ men: 4, last: true });
    // A gun-brig then a merchant: five, then the last five.
    expect(crewToPut(10, 5)).toEqual({ men: 5, last: false });
    expect(crewToPut(5, 3)).toEqual({ men: 5, last: true });
    // The jolly boat's three to a gun-brig: all she has.
    expect(crewToPut(3, 5)).toEqual({ men: 3, last: true });
  });

  it("sent to a struck merchant she puts her three men aboard and is taken in tow astern of the prize, her one crew gone", () => {
    const w = createFirstCommand(1);
    showColours(ours(w), "own");
    for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    ours(w).ship.u = 0;
    w.officers.enabled = false;
    expect(hoistOut(w, "jolly-boat").ok).toBe(true);
    run(w, 1200, has("BoatHoistedOut"));
    expect(boatVessel(w, "jolly-boat")?.ship.name).toBe("jolly boat");
    const v = ship(w, "marie-jeanne"), at = bodyToWorld(ours(w).ship, 0, 3 * CABLE);
    Object.assign(v.ship, { x: at.x, y: at.y, u: 0 });
    cv(w, "marie-jeanne").state = "struck";
    cv(w, "marie-jeanne").believes = "enemy";
    showColours(v, "none");
    issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
    expect(possess(w, "marie-jeanne", "jolly-boat")).toEqual({ ok: true, how: "away" });
    const out = run(w, 1800, has("PrizeTaken"));
    const taken = out.find((e) => e.type === "PrizeTaken")!;
    expect(cv(w, "marie-jeanne").state).toBe("taken");
    expect(colours(v)).toBe("british");
    expect(officerOf(w, "jolly-boat")?.duty).toBe("in-tow");
    expect(describeEvent(taken, w)).toContain("The master's mate has gone aboard her with the last three men, and taken the jolly boat in tow astern");
  });

  it("her drag slows her on every point of sail to 80-90 percent of the cutter's speed; her leeway is the cutter's within a few degrees", () => {
    for (const twa of [55, 90, 150]) {
      const plain = steady(twa, false), jolly = steady(twa, true);
      expect(jolly.kn / plain.kn, `twa ${twa}`).toBeGreaterThan(0.75);
      expect(jolly.kn / plain.kn, `twa ${twa}`).toBeLessThan(0.92);
      expect(jolly.leeway - plain.leeway, `twa ${twa}`).toBeLessThan(6);
    }
  });

  it("is drawn at her own size: the god view's frame and the deck's shape, 16 ft of the cutter's 25", () => {
    const w = createFirstCommand(1);
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    ours(w).ship.u = 0;
    w.officers.enabled = false;
    hoistOut(w, "jolly-boat");
    run(w, 1200, has("BoatHoistedOut"));
    const frame = snapshot(w).ships.find((x) => x.id === "jolly-boat")!;
    expect(frame.dims.lwl).toBeCloseTo(CUTTER.hull.lwl * 16 / 25, 6);
    const jolly = boatVessel(w, "jolly-boat")!;
    expect(jolly.shape).toBe(boatShapeId("cutter", 16 / 25));
    const big = shapeOf(CUTTER), small = scaledShape(big, 0.64, "x");
    expect(small.hull.lwl).toBeCloseTo(big.hull.lwl * 0.64, 6);
    expect(small.masts[0]!.rake).toBe(big.masts[0]!.rake);
    expect(small.sails[0]!.area).toBeCloseTo(big.sails[0]!.area * 0.64 * 0.64, 6);
  });

  it("only one boat at a time lies on the boat rope: the jolly boat is not hoisted out while the cutter lies there", () => {
    const w = createFirstCommand(1);
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    ours(w).ship.u = 0;
    w.officers.enabled = false;
    expect(hoistOut(w).ok).toBe(true);
    run(w, 1200, has("BoatHoistedOut"));
    expect(hoistOut(w, "jolly-boat")).toEqual({ ok: false, why: "rope taken" });
  });
});
