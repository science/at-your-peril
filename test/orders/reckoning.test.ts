/**
 * The officers' reckoning (docs/design/first-lieutenant.md, "The reckoning"): a forecast run on a
 * copy of the world with its own random stream, so the officer knows his ship and the mean wind but
 * not the real gusts; and dead reckoning, a straight-line closest approach to each object.
 */
import { describe, expect, it } from "vitest";
import { createObject } from "../../src/objects/objects.ts";
import { underWay } from "../../src/objects/motion.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { closestApproaches, forecastCopy, reckon, runAhead } from "../../src/orders/reckoning.ts";
import { addVessel, cloneWorld, stepWorld } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { reckonedPlace } from "../../src/crew/watch.ts";
import { bookOf, knownOf } from "../../src/orders/known.ts";
import { KNOT } from "../../src/core/units.ts";
import { frigateAtSea, sail } from "./support.ts";
import { ours } from "../../src/orders/world.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";

/** A buoy `ahead` metres along her heading and `abeam` to starboard of it. */
function buoyOff(w: ReturnType<typeof frigateAtSea>, ahead: number, abeam = 0) {
  const h = (ours(w).ship.heading * Math.PI) / 180;
  return createObject("can", {
    id: "1", name: "No. 1",
    x: ours(w).ship.x + ahead * Math.sin(h) + abeam * Math.cos(h),
    y: ours(w).ship.y + ahead * Math.cos(h) - abeam * Math.sin(h),
  });
}

/** The hoy `ahead` metres along her heading and `abeam` to starboard of it, under way on `course` at `speed` (m/s). */
function hoyOff(w: ReturnType<typeof frigateAtSea>, ahead: number, abeam: number, course: number, speed: number) {
  const b = buoyOff(w, ahead, abeam);
  const o = createObject("hoy", { id: "hoy", name: "the hoy", x: b.x, y: b.y, heading: course });
  underWay(o, course, speed);
  return o;
}

describe("the officers' reckoning", () => {
  it("never changes the world it forecasts", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 30);
    const before = structuredClone({ ...w, cls: null, rng: null });
    const rng = w.rng.getState();
    reckon(w, 120);
    expect(structuredClone({ ...w, cls: null, rng: null })).toEqual(before);
    expect(w.rng.getState()).toEqual(rng);
  });

  it("is the same for the same world at the same moment: replays stay exact", () => {
    const w = frigateAtSea({ heading: 90 });
    sail(w, 30);
    expect(reckon(w, 120)).toEqual(reckon(w, 120));
  });

  it("does not know the real gusts: it parts from the true future, which the ghost shows", () => {
    const w = frigateAtSea({ heading: 90, windKn: 19 });
    sail(w, 30);
    const truth = runAhead(w, 300, { stream: "world" }).track.at(-1)!;
    const his = reckon(w, 300).track.at(-1)!;
    expect(his.t).toBe(truth.t);
    expect(Math.hypot(his.x - truth.x, his.y - truth.y)).toBeGreaterThan(0.5);
    // ...but not by much: he knows his ship and the mean wind.
    expect(Math.hypot(his.x - truth.x, his.y - truth.y)).toBeLessThan(150);
  });

  it("raises no inquiries of its own: the officers are off in the copy", () => {
    const w = frigateAtSea({ preset: "all sail", heading: 90, windKn: 13 }); // studding sails on a reach
    const r = reckon(w, 600);
    expect(r.events.some((e) => e.type === "Inquiry")).toBe(false);
  });

  it("finds how close she will pass each object, and when: a buoy dead ahead, very close aboard", () => {
    const w = frigateAtSea({ heading: 180, speedKn: 8 }); // running: no leeway to set her off it
    issueOrder(w, { kind: "steer", heading: 180 });
    w.objects.push(buoyOff(w, 500));
    const [c] = reckon(w, 180).closest;
    expect(c!.object).toBe("1");
    expect(c!.distance).toBeLessThan(15); // her yaw in his guessed gusts may carry her a few metres either side
    expect(c!.t).toBeGreaterThan(105); // midships passes it: 500 m at about 4.4 m/s, after the first 20 s at 4.2
    expect(c!.t).toBeLessThan(140);
  });

  it("collects what would happen: in the true future she touches that buoy, and when", () => {
    const w = frigateAtSea({ heading: 180, speedKn: 8 });
    issueOrder(w, { kind: "steer", heading: 180 });
    w.objects.push(buoyOff(w, 500));
    const r = runAhead(w, 180, { stream: "world" });
    const touch = r.events.find((e) => e.type === "ContactStarted");
    expect(touch?.data?.object).toBe("1");
    expect(touch!.t).toBeGreaterThan(95); // 480 m (500 less half her length) at about 4.4 m/s
    expect(touch!.t).toBeLessThan(125);
  });

  it("measures a vessel under way where she will be, not where she is: steering at a hoy crossing ahead passes astern of her", () => {
    const w = frigateAtSea({ heading: 180, speedKn: 8 });
    issueOrder(w, { kind: "steer", heading: 180 });
    w.objects.push(hoyOff(w, 500, 0, 90, 2)); // crossing from starboard to port at about four knots
    const c = reckon(w, 180).closest.find((x) => x.object === "hoy")!;
    expect(c.distance).toBeGreaterThan(150); // she is a long way east of her old berth by the time the ship gets there
  });

  it("finds a stern chase that will touch her, and when, as she draws ahead", () => {
    const w = frigateAtSea({ heading: 180, speedKn: 8 });
    issueOrder(w, { kind: "steer", heading: 180 });
    w.objects.push(hoyOff(w, 300, 0, 180, 1)); // two knots, dead ahead on the same course
    const c = reckon(w, 180).closest.find((x) => x.object === "hoy")!;
    expect(c.distance).toBe(0);
    // The time is the first touch. Overtaking at about 3 m/s, the 290 m to the hoy's reach closes in 90 to 110 s; were she anchored, in about 66 s.
    expect(c.t - w.t).toBeGreaterThan(76);
    expect(c.t - w.t).toBeLessThan(115);
  });
});

describe("dead reckoning", () => {
  it("finds the closest approach to a buoy dead ahead, and the time to it", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 8 });
    w.objects.push(buoyOff(w, 500));
    const [a] = closestApproaches(w);
    expect(a!.object).toBe("1");
    expect(a!.distance).toBeLessThan(1);
    expect(a!.inSeconds).toBeGreaterThan(110); // 500 m at about 4 m/s
    expect(a!.inSeconds).toBeLessThan(130);
    expect(a!.touches).toBe(true);
  });

  it("a buoy two cables on the bow passes clear; one already astern is no danger", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 8 });
    w.objects.push(buoyOff(w, 500, 60));
    const [a] = closestApproaches(w);
    expect(a!.distance).toBeGreaterThan(55);
    expect(a!.touches).toBe(false);
    w.objects[0] = buoyOff(w, -300);
    expect(closestApproaches(w)).toEqual([]);
  });

  it("projects a vessel under way along her own course: a hoy crossing ahead is no danger", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 8 });
    w.objects.push(hoyOff(w, 500, 0, 0, 2));
    const a = closestApproaches(w).find((x) => x.object === "hoy");
    expect(a?.touches ?? false).toBe(false);
  });

  it("finds her overtaking a hoy ahead on the same course, by how fast they close", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 8 });
    w.objects.push(hoyOff(w, 300, 0, 90, 2));
    const a = closestApproaches(w).find((x) => x.object === "hoy")!;
    expect(a.touches).toBe(true);
    expect(a.inSeconds).toBeGreaterThan(130); // 300 m at a closing speed of about 2 m/s; about 75 s were she anchored
  });
});

describe("the officers' reckoning in action (decisions.md, 2026-12-17)", () => {
  /** The sham fight at seed 1, played as its demo plays it until her guns have fired a broadside. */
  function firing() {
    const s = createSession(SCENARIOS["sham-fight"]!.create(1, { par: false }), { autoPause: "off" });
    const w = s.clock.world, ex = w.exercise!;
    execute(s, "beat to quarters");
    for (let i = 0; i < 20 && !ex.progress.started; i++) execute(s, "next 1");
    execute(s, "keep station on her beam, two cables off");
    execute(s, "wait 6");
    execute(s, "run out your guns");
    execute(s, "fire as they bear");
    let fired = false;
    s.observers.push((_w, events) => { if (events.some((e) => e.type === "ShotsFired")) fired = true; });
    for (let i = 0; i < 60 && !fired; i++) execute(s, "wait 1");
    expect(fired).toBe(true);
    return s.clock.world;
  }

  // He reckons where she will go, not how the fight will go: the guns are not worked in his copy. The god view's
  // ghost, the true future, still fights it.
  it("sails her ahead with no gun worked; the god view's ghost still fights", () => {
    const w = firing();
    const shots = (events: { type: string }[]) => events.filter((e) => e.type === "ShotsFired").length;
    expect(shots(runAhead(w, 180, { stream: "world" }).events)).toBeGreaterThan(0);
    expect(shots(reckon(w, 180).events)).toBe(0);
  }, 300_000);
});

describe("other vessels in his reckoning, by what our watch knows (first-lieutenant.md, \"By what the watch knows\")", () => {
  /** Our frigate on east at 8 knots and a brig a mile to the north on west at about 3.5, sailed until the watch has her figure. */
  function brigInSight() {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 90 });
    const me = ours(w);
    const brig = addVessel(w, { id: "brig", cls: ALBATROSS, name: "Furet", preset: "all plain sail", heading: 270, speedKn: 3.5, x: me.ship.x + 400, y: me.ship.y + 1852, weatherliness: me.crew.weatherliness });
    issueOrder(w, { kind: "steer", heading: 270 }, brig);
    sail(w, 120);
    return { w, brig };
  }

  it("a vessel the watch has a figure for stands on at it, from where he reckons she is, whatever her own orders", () => {
    const { w, brig } = brigInSight();
    const r = ours(w).crew.watch.on["brig"]!;
    expect(r.est.ready).toBe(true);
    const from = reckonedPlace(r, ours(w).crew.watch.t), east = r.est.east!, north = r.est.north!;
    issueOrder(w, { kind: "steer", heading: 0 }, brig); // she hauls up: our watch cannot know it yet
    const c = forecastCopy(w, { stream: "own" }), her = c.ships.find((v) => v.id === "brig")!;
    for (let i = 0; i < 240; i++) stepWorld(c);
    expect(Math.hypot(her.ship.x - (from.x + east * 120), her.ship.y - (from.y + north * 120))).toBeLessThan(1);
    // The truth: she hauls up and stands to the north.
    const truth = cloneWorld(w), real = truth.ships.find((v) => v.id === "brig")!;
    for (let i = 0; i < 240; i++) stepWorld(truth);
    expect(Math.hypot(real.ship.x - her.ship.x, real.ship.y - her.ship.y)).toBeGreaterThan(50);
  });

  it("a vessel lost to sight drifts on from where she was last seen by the watch's last figure for her", () => {
    const { w } = brigInSight();
    const k = knownOf(ours(w), "brig")!;
    delete ours(w).crew.watch.on["brig"];
    Object.assign(k, { deck: false, masthead: false, lostAt: w.t - 60, last: { ...k.last, t: w.t - 60, x: 1000, y: 2000 }, figure: { course: 90, speedKn: 4, t: w.t - 60 } });
    const c = forecastCopy(w, { stream: "own" }), her = c.ships.find((v) => v.id === "brig")!;
    expect(her.ship.x).toBeCloseTo(1000 + 4 * KNOT * 60, 0);
    expect(her.ship.y).toBeCloseTo(2000, 0);
    for (let i = 0; i < 20; i++) stepWorld(c);
    expect(her.ship.x).toBeCloseTo(1000 + 4 * KNOT * 70, 0);
  });

  it("a vessel our people have never seen is not in it", () => {
    const { w } = brigInSight();
    delete ours(w).crew.watch.on["brig"];
    delete bookOf(ours(w)).list["brig"];
    const c = forecastCopy(w, { stream: "own" }), her = c.ships.find((v) => v.id === "brig")!;
    expect(Math.hypot(her.ship.x - ours(c).ship.x, her.ship.y - ours(c).ship.y)).toBeGreaterThan(1e6);
  });

  it("the god view's ghost is the truth still: she sails under her own orders", () => {
    const { w, brig } = brigInSight();
    issueOrder(w, { kind: "steer", heading: 0 }, brig);
    const truth = cloneWorld(w), real = truth.ships.find((v) => v.id === "brig")!;
    const ghost = forecastCopy(w, { stream: "world" }), hers = ghost.ships.find((v) => v.id === "brig")!;
    for (let i = 0; i < 240; i++) { stepWorld(truth); stepWorld(ghost); }
    expect(hers.ship.x).toBe(real.ship.x);
    expect(hers.ship.y).toBe(real.ship.y);
  });

  it("another ship's order does not make him reckon again; ours does", () => {
    const { w, brig } = brigInSight();
    w.objects.push(createObject("can", { id: "7", name: "the Mewstone buoy", x: ours(w).ship.x + 3000, y: ours(w).ship.y }));
    sail(w, 1);
    const first = w.officers.lieutenant.reckoning!;
    expect(first).not.toBeNull();
    issueOrder(w, { kind: "steer", heading: 0 }, brig);
    sail(w, 1);
    expect(w.officers.lieutenant.reckoning!.at).toBe(first.at);
    issueOrder(w, { kind: "steer", heading: 95 });
    sail(w, 1);
    expect(w.officers.lieutenant.reckoning!.at).toBeGreaterThan(first.at);
  });
});
