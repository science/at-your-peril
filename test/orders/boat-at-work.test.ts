/**
 * The jolly boat at her work is a vessel (docs/design/our-boats.md, T288; the user, 2026-12-30: "we need to develop the system for seeing the jolly boat as an object in the
 * world"): in the water at the ship's side while she is manned, pulled in to the beach and off again, held bow-on at the sand, and seen all the way from the deck and in the god view.
 */
import { describe, expect, it } from "vitest";
import { byTheLine, onTheLine } from "../../src/coast/pilots-bay.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import type { Session } from "../../src/cli/session.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { worldToBody } from "../../src/ship/outline.ts";
import { at, bothOut, four, inPool, jolly, say, leave } from "../support/pool.ts";

const HALF_BEAM = ALBATROSS.hull.beam / 2;
const shuttle = (w: World) => soldiersOf(w)!.ferried?.jolly;

/** The four landed and met, and the soldiers on the beach: the jolly boat may go in at once. */
function menDown(w: World): void {
  Object.assign(four(w), { where: "ashore", place: "cove", met: true });
  soldiersOf(w)!.place = "cove";
}

/** Runs on in steps of a few seconds until `done`, looking at every one. */
function watch(s: Session, w: World, minutes: number, done: () => boolean, look: (v: Vessel | null) => void): void {
  for (let i = 0; i < minutes * 12 && !done(); i++) { say(s, "wait 0.0834"); leave(s); look(jolly(w)); }
  if (!done()) throw new Error(`not reached in ${minutes} minutes: ${JSON.stringify(shuttle(w))}`);
}

describe("the jolly boat sent for the soldiers", () => {
  it("is in the water at the ship's side while she is manned, and is never out of the world till her trips are done", () => {
    const { s, w } = inPool(at(17, 25)); menDown(w);
    say(s, "send the jolly boat for the soldiers");
    watch(s, w, 6, () => shuttle(w)?.stage === "in", (v) => {
      if (!v) return;
      const b = worldToBody(ours(w).ship, v.ship);
      expect(Math.hypot(b.x, b.y)).toBeLessThan(ALBATROSS.hull.lwl);
    });
    let gone = 0, furthest = 0, leap = 0, was = jolly(w)!.ship;
    was = { ...was };
    watch(s, w, 60, () => soldiersOf(w)!.ferried!.aboard >= 6, (v) => {
      if (!v) { gone++; return; }
      leap = Math.max(leap, Math.hypot(v.ship.x - was.x, v.ship.y - was.y)); was = { ...v.ship };
      furthest = Math.max(furthest, Math.hypot(v.ship.x - ours(w).ship.x, v.ship.y - ours(w).ship.y));
    });
    expect(gone).toBe(0);
    expect(furthest).toBeGreaterThan(300);
    expect(leap).toBeLessThan(15); // five seconds at three knots is under eight metres
  }, 120_000);

  it("is held with her bow to the sand while they get in, and has water under her on the way", () => {
    const { s, w } = inPool(at(17, 25)); menDown(w);
    say(s, "send the jolly boat for the soldiers");
    let least = 9; const heads: number[] = [];
    watch(s, w, 60, () => shuttle(w)?.stage === "emptying", (v) => {
      const b = shuttle(w); if (!v || !b) return;
      if (b.stage === "in" || b.stage === "out") least = Math.min(least, depthAt(w, v.ship));
      if (b.stage === "loading") heads.push(v.ship.heading);
    });
    expect(least).toBeGreaterThan(0.45);
    expect(heads.length).toBeGreaterThan(3);
    for (const h of heads.slice(3)) expect(Math.abs(h - 180)).toBeLessThan(5); // the cove opens to the north
  }, 120_000);

  it("lies at the other side of the ship from the cutter, and neither lies in the other or in the ship", () => {
    const { s, w } = bothOut(at(17, 25)); menDown(w);
    say(s, "send the jolly boat for the soldiers");
    watch(s, w, 60, () => shuttle(w)?.stage === "emptying", () => undefined);
    say(s, "wait 0.5");
    const me = ours(w), rope = me.boatRope;
    if (rope) expect(rope.vessel).toBe("first-cutter");
    const mine = worldToBody(me.ship, jolly(w)!.ship);
    expect(Math.abs(mine.y)).toBeGreaterThan(HALF_BEAM);
    expect(Math.abs(mine.y)).toBeLessThan(HALF_BEAM + 4);
    if (rope) expect(Math.sign(mine.y)).toBe(-Math.sign(rope.y));
  }, 120_000);

  it("is seen from the deck and in the god view, pulling her four oars", () => {
    const { s, w } = inPool(at(17, 0)); menDown(w);
    say(s, "send the jolly boat for the soldiers");
    watch(s, w, 12, () => shuttle(w)?.stage === "in" && Math.hypot(jolly(w)!.ship.x - ours(w).ship.x, jolly(w)!.ship.y - ours(w).ship.y) > 80, () => undefined);
    const seen = captainFrame(w).things.find((t) => t.id === "jolly-boat");
    expect(seen).toBeDefined();
    expect(seen!.boat).toMatchObject({ going: "oars", oars: 4 });
    expect(snapshot(w).ships.some((v) => v.id === "jolly-boat")).toBe(true);
  }, 60_000);
});

describe("asked where the boats are", () => {
  it("our people name her once, by what she is about, and say nothing of a boat standing on a course", () => {
    const { s, w } = inPool(at(17, 0)); menDown(w);
    say(s, "send the jolly boat for the soldiers"); say(s, "wait 6");
    const said = say(s, "where are the boats?");
    expect(said).toMatch(/jolly boat's pulling in to the beach/); expect(said).not.toMatch(/standing on her course/); expect(said.match(/jolly boat/g)).toHaveLength(1);
  }, 60_000);
});

describe("the jolly boat with the light at the bar", () => {
  it("lies there on her oars, and the light is where she is", () => {
    const { s, w } = inPool(at(18, 10));
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore" });
    say(s, "send the jolly boat to the bar with a lantern");
    const g = () => w.channel!.guide!;
    watch(s, w, 50, () => g().stage === "lying", () => undefined);
    say(s, "wait 5");
    const v = jolly(w)!;
    expect(boatOfficerOf(v)?.duty).toBe("at-work");
    expect(Math.hypot(v.ship.x - g().x, v.ship.y - g().y)).toBeLessThan(1);
    const to = onTheLine(-2020);
    expect(Math.hypot(v.ship.x - to.x, v.ship.y - to.y)).toBeLessThan(20);
    expect(byTheLine(v.ship).along).toBeLessThan(-1990);
  }, 120_000);
});
