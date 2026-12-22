/**
 * Ticket T41, part 2: the master gives way to a boat of ours that cannot keep clear of the ship. Keeping station,
 * chasing or holding a course, with his course bringing her within close quarters of a boat lying to, pulling or in
 * irons (or with the ship the one closing), he bears up or luffs to pass her, says so, and then goes on.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { CABLE, KNOT } from "../../src/core/units.ts";
import { worldToBody } from "../../src/ship/outline.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { giveWay } from "../../src/orders/give-way.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { cutterLyingBy, hoyUnderWay } from "./support.ts";

/** How near the boat comes to our hull (m): her centre from the box of our waterline and beam. */
function clearOfHull(w: World): number {
  const me = ours(w), b = boatVessel(w)!.ship, at = worldToBody(me.ship, b);
  return Math.hypot(Math.max(0, Math.abs(at.x) - me.cls.hull.lwl / 2), Math.max(0, Math.abs(at.y) - me.cls.hull.beam / 2));
}

function run(w: World, seconds: number): { events: GameEvent[]; least: number } {
  const events: GameEvent[] = [];
  let least = Infinity;
  for (let i = 0; i < seconds * 2; i++) { events.push(...stepWorld(w)); least = Math.min(least, clearOfHull(w)); }
  return { events, least };
}

/**
 * The frigate under topsails, about east at three knots, keeping station two cables astern of a hoy; once she is
 * settled on it, her cutter lying to 200 m ahead of her on her heading and `out` m to starboard. With nothing
 * done, 5 or 15 m out the frigate runs her down (the officer of the watch cries out, and they touch).
 */
function keepingStation(out: number): World {
  const w = cutterLyingBy(0, 600);
  w.officers.enabled = false;
  const me = ours(w).ship;
  hoyUnderWay(w, { x: me.x + 250 + 3 * CABLE, y: me.y, course: 90, kn: 4 });
  issueOrder(w, { kind: "make-sail", preset: "topsails" });
  me.u = 4 * KNOT;
  issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "station", at: { astern: 2 * CABLE } });
  for (let i = 0; i < 120; i++) stepWorld(w);
  const b = boatVessel(w)!.ship, h = (me.heading * Math.PI) / 180;
  b.x = me.x + 200 * Math.sin(h) + out * Math.cos(h);
  b.y = me.y + 200 * Math.cos(h) - out * Math.sin(h);
  return w;
}

describe("the ship gives way to her own boat (T41)", () => {
  for (const out of [5, 15]) it(`keeping station, with the cutter lying to ahead on her way (${out} m to starboard), the master turns to pass her clear and says so`, () => {
    const w = keepingStation(out);
    const { events, least } = run(w, 240);
    const said = events.filter((e) => e.type === "GivingWay").map((e) => describeEvent(e, w));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^Master: (Bearing up|Luffing) to clear the cutter, sir\.$/);
    expect(events.some((e) => e.type === "CloseQuarters" || e.type === "ContactStarted")).toBe(false);
    expect(least).toBeGreaterThanOrEqual(20);
    // Past her, he goes back to his station.
    expect(ours(w).crew.giveWay).toBeUndefined();
    expect(ours(w).crew.station?.vessel).toBe("hoy");
  });

  it("a boat well off his track is no matter: he holds on and says nothing", () => {
    const w = keepingStation(120);
    const { events } = run(w, 240);
    expect(events.some((e) => e.type === "GivingWay")).toBe(false);
  });
});

describe("a boat abaft his beam (T186)", () => {
  // Ordered to close the brig as the cutter came off from the prize, he said "Bearing up to clear the cutter" thirty-two
  // times in a minute: she was in his way at one step for closing him, and past him at the next for lying abaft his beam.
  it("coming up on him, is not in his way: he neither bears up nor says so", () => {
    const w = keepingStation(120), me = ours(w).ship, b = boatVessel(w)!.ship, at = ((me.heading + 130) * Math.PI) / 180;
    me.u = 0.2;
    b.x = me.x + 60 * Math.sin(at);
    b.y = me.y + 60 * Math.cos(at);
    b.heading = (me.heading + 310) % 360; // straight for us
    b.u = 1.2;
    const said = [giveWay(w, ours(w)), giveWay(w, ours(w)), giveWay(w, ours(w))].flat();
    expect(said).toEqual([]);
    expect(ours(w).crew.giveWay).toBeUndefined();
  });
});

describe("back on the captain's course after giving way (T52)", () => {
  it("on course 045 he gives way to the cutter lying to across the bows; past her he steers 045 again, and says so", () => {
    const w = cutterLyingBy(0, 600);
    w.officers.enabled = false;
    const me = ours(w).ship;
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    me.u = 4 * KNOT;
    issueOrder(w, { kind: "steer", heading: 45 });
    for (let i = 0; i < 240; i++) stepWorld(w);
    const b = boatVessel(w)!.ship, h = (me.heading * Math.PI) / 180;
    b.x = me.x + 250 * Math.sin(h) + 5 * Math.cos(h);
    b.y = me.y + 250 * Math.cos(h) - 5 * Math.sin(h);
    const events: GameEvent[] = [];
    let passed: number | null = null;
    for (let i = 0; i < 600 * 2 && passed === null; i++) {
      events.push(...stepWorld(w));
      if (events.some((e) => e.type === "GivingWay") && !ours(w).crew.giveWay) passed = w.t;
    }
    expect(events.filter((e) => e.type === "GivingWay")).toHaveLength(1);
    expect(passed).not.toBeNull();
    // Within a minute of passing her he is steering 045 again. At two knots, the way she lost in turning, a frigate
    // hard over turns about a quarter of a degree a second, so she is steady on it within three minutes.
    const off = () => Math.abs(norm180(ours(w).ship.heading - 45));
    const atPass = off(), back: GameEvent[] = [];
    for (let i = 0; i < 60 * 2; i++) back.push(...stepWorld(w));
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: 45 });
    expect(off()).toBeLessThan(atPass - 10);
    for (let i = 0; i < 120 * 2; i++) back.push(...stepWorld(w));
    expect(off()).toBeLessThan(5);
    expect([...events, ...back].filter((e) => e.type === "BackOnCourse").map((e) => describeEvent(e, w))).toEqual(["Master: Back on northeast, sir."]);
  });
});
