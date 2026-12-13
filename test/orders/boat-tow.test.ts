/**
 * T36: the cutter towed astern, hauled up, manned and sent. Boats were hoisted out before an action and towed
 * astern, out of the way of shot (ships-boats.md, section 5). From tow she is hauled up alongside on her boat
 * rope, her crew and the prize crew go down the side, and she casts off: a minute and a half to two minutes
 * against the eight of hoisting her out from the booms.
 */
import { describe, expect, it } from "vitest";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { awayBoat, officerOf, possess, recallBoat } from "../../src/orders/boat-officer.ts";
import { boatToSend, boatVessel, hoistOutToTow } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

/** Step up to `s` seconds, until `done` says so: the events. */
function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    all.push(...stepWorld(w));
    if (done(all)) break;
  }
  return all;
}
const has = (type: string, id?: string) => (es: GameEvent[]) => es.some((e) => e.type === type && (!id || e.data?.vessel === id || e.data?.boat === id));

/** Struck: her colours down and lying to under bare poles, where (`along`, `out`) in our body axes puts her (m). */
function struckAt(w: World, id: string, along: number, out: number): void {
  const v = ship(w, id), us = ours(w).ship, at = bodyToWorld(us, along, out);
  Object.assign(v.ship, { x: at.x, y: at.y, u: 0 });
  cv(w, id).state = "struck";
  cv(w, id).believes = "enemy";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
}

/** Our colours up, the sloop lying to under bare poles, the convoy far off: the cutter on the booms. */
function lyingTo(): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  return w;
}

/** The cutter hoisted out and veered astern: the events of it. */
function towed(w: World): GameEvent[] {
  if (!hoistOutToTow(w, "first-cutter").ok) throw new Error("the cutter would not hoist out");
  return run(w, 1200, has("BoatVeered"));
}

describe("the cutter towed astern (T36)", () => {
  it("hoisted out to tow: once in the water and rigged she is veered astern on her painter, nobody in her, without a second order", () => {
    const w = lyingTo();
    const out = towed(w);
    expect(out.some((e) => e.type === "BoatHoistedOut")).toBe(false);
    const o = officerOf(w)!;
    expect(o.duty).toBe("in-tow");
    expect(o.towedBy).toBe(ours(w).id);
    expect(ours(w).boatRope).toBeNull();
    expect(ours(w).boats.boats["first-cutter"]!.stage).toBe("afloat");
    const b = boatVessel(w)!.ship, me = ours(w).ship;
    expect(Math.hypot(b.x - me.x, b.y - me.y)).toBeGreaterThan(20);
  });

  it("the boat to send to a prize: the cutter in tow astern of us is free, not left out", () => {
    const w = lyingTo();
    towed(w);
    expect(boatToSend(w)?.boat).toBe("first-cutter");
  });

  it("sent from tow to take possession: hauled up alongside, manned and away within two minutes; then she takes her", () => {
    const w = lyingTo();
    towed(w);
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    const t0 = w.t;
    expect(possess(w, "marie-jeanne")).toEqual({ ok: true, how: "from-tow" });
    const out = run(w, 600, () => officerOf(w)?.duty === "possessing");
    expect(out.some((e) => e.type === "BoatAlongside")).toBe(true);
    const took = w.t - t0;
    expect(took).toBeGreaterThan(75);
    expect(took).toBeLessThan(130);
    run(w, 1800, has("PrizeTaken", "marie-jeanne"));
    expect(cv(w, "marie-jeanne").state).toBe("taken");
  });

  it("hauled up, she lies alongside on her boat rope a while as her people go down into her, and makes no sail until then", () => {
    const w = lyingTo();
    towed(w);
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    possess(w, "marie-jeanne");
    run(w, 300, has("BoatAlongside"));
    expect(ours(w).boatRope?.vessel).toBe("first-cutter");
    const boat = boatVessel(w)!;
    expect(Object.values(boat.ship.sails).some((s) => s.stage !== "furled")).toBe(false);
    run(w, 10);
    expect(officerOf(w)?.duty).toBe("making-sail");
    expect(Object.values(boat.ship.sails).some((s) => s.stage !== "furled")).toBe(false);
  });

  it("away from tow without a prize: hauled up and manned, she makes sail and stands away", () => {
    const w = lyingTo();
    w.convoy = undefined;
    towed(w);
    expect(awayBoat(w, "first-cutter", [{ x: ours(w).ship.x + 1000, y: ours(w).ship.y + 1000 }])).toEqual({ ok: true, fromTow: true });
    run(w, 600, () => officerOf(w)?.duty === "leading");
    expect(officerOf(w)?.duty).toBe("leading");
  });

  it("with more than two knots of way on, she is not hauled up until it is off the ship; then she is", () => {
    const w = lyingTo();
    towed(w);
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    ours(w).ship.u = 4 * KNOT;
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    expect(possess(w, "marie-jeanne")).toEqual({ ok: true, how: "from-tow" });
    run(w, 60);
    expect(officerOf(w)?.duty).toBe("in-tow");
    expect(ours(w).boatRope).toBeNull();
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    ours(w).ship.u = 0.5 * KNOT;
    run(w, 300, has("BoatAlongside"));
    expect(ours(w).boatRope?.vessel).toBe("first-cutter");
  });

  it("recalled from tow, or told to haul up alongside, she is hauled up her lee side on the boat rope and lies there", () => {
    const w = lyingTo();
    towed(w);
    expect(recallBoat(w, "first-cutter").ok).toBe(true);
    const out = run(w, 300, has("BoatAlongside"));
    expect(out.some((e) => e.type === "BoatAlongside")).toBe(true);
    expect(officerOf(w)).toBeNull();
    expect(ours(w).boatRope?.vessel).toBe("first-cutter");
  });
});
