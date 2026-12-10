/**
 * Following the cutter (docs/design/the-boat-ahead.md, C5c): the master keeps station astern of her
 * on keeping station's engine, from hove to and through her turns; when she lowers her sails he
 * heaves to astern of her; and "follow her motions" gives the helm to the officer of the watch,
 * who is a little late with it.
 */
import { describe, expect, it } from "vitest";
import { CABLE, toKnots } from "../../src/core/units.ts";
import { awayBoat, officerOf, recallBoat } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatVessel, FIRST_CUTTER, hoistIn, hoistOut } from "../../src/orders/boats.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { trackedVessel } from "../../src/orders/tracked.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { meantVessels, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { describeOrder } from "../../src/present/view.ts";
import { frigateAtSea, sail } from "./support.ts";

/** A frigate hove to under topsails in a moderate breeze, her cutter away and just cast off. */
function cutterAway(seed = 1, windKn = 12): World {
  const w = frigateAtSea({ preset: "topsails", speedKn: 3, windKn, heading: 60, seed });
  issueOrder(w, { kind: "heave-to" });
  sail(w, 300);
  expect(hoistOut(w).ok).toBe(true);
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  expect(awayBoat(w).ok).toBe(true);
  sail(w, 60, (t) => t.includes("BoatAway"));
  return w;
}
const astern = (cables: number, extra: Partial<Extract<OrderSpec, { kind: "keep-station" }>> = {}): OrderSpec =>
  ({ kind: "keep-station", target: FIRST_CUTTER, name: "the cutter", mode: "station", at: { astern: cables * CABLE }, ...extra });
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type);
const range = (w: World) => Math.hypot(boatVessel(w)!.ship.x - ours(w).ship.x, boatVessel(w)!.ship.y - ours(w).ship.y);

/** Sail on until `until`, keeping the cutter's track; returns the events and how far the frigate strayed from that track at each step. */
function follow(w: World, seconds: number, until: (e: GameEvent) => boolean, wake: { x: number; y: number }[] = []) {
  const events: GameEvent[] = [], off: number[] = [], ranges: number[] = [];
  const end = w.t + seconds;
  let done = false;
  while (w.t < end && !done) {
    const boat = boatVessel(w)!;
    wake.push({ x: boat.ship.x, y: boat.ship.y });
    for (const e of stepWorld(w)) { events.push(e); done ||= until(e); }
    const me = ours(w).ship;
    let least = Infinity;
    for (let i = 0; i < wake.length; i += 4) least = Math.min(least, Math.hypot(wake[i]!.x - me.x, wake[i]!.y - me.y));
    off.push(least);
    ranges.push(range(w));
  }
  return { events, off, ranges, wake };
}

describe("the cutter as a vessel to keep station on", () => {
  it("she is spoken of as the cutter, and with her sails lowered she is seen to lie to", () => {
    const w = cutterAway();
    expect(trackedVessel(w, FIRST_CUTTER)).toMatchObject({ id: FIRST_CUTTER, name: "the cutter" });
    expect(trackedVessel(w, FIRST_CUTTER)!.lyingTo).toBeUndefined();
    recallBoat(w);
    sail(w, 1800, (t) => t.includes("BoatAlongside"));
    // Just cast off, she is close under the lee and takes a line at once (recalling-the-boat.md, R5): her lugs come down as she is hauled in.
    sail(w, 60);
    expect(trackedVessel(w, FIRST_CUTTER)!.lyingTo).toBe(true);
  });

  it("the order compiled names her, and the master says her name in his reports", () => {
    const w = cutterAway();
    expect(compileDirective(w, { intent: { kind: "keep-station", target: FIRST_CUTTER, mode: "station", position: { part: "astern", range: 2 * CABLE } } }))
      .toEqual({ specs: [astern(2)] });
    issueOrder(w, astern(2));
    const judged = of(sail(w, 120, (t) => t.includes("VesselJudged")), "VesselJudged");
    expect(describeEvent(judged[0]!, w)).toMatch(/^Master: I make the cutter .* knots, sir, steering /);
  });
});

describe("keep station two cables astern of the cutter", () => {
  it("given while hove to, the yards are trimmed again and she gathers way after her", () => {
    const w = cutterAway();
    expect(ours(w).crew.manoeuvre?.kind).toBe("heave-to");
    issueOrder(w, astern(2));
    expect(ours(w).crew.manoeuvre).toBeNull();
    expect(Object.values(ours(w).ship.trim).every((g) => g.mode === "auto")).toBe(true);
    expect(meantVessels(w).has(FIRST_CUTTER)).toBe(true);
    sail(w, 240);
    expect(toKnots(ours(w).ship.u)).toBeGreaterThan(2.5);
  });

  it("the master keeps her wake through every turn of her course, two cables astern", () => {
    const w = cutterAway();
    issueOrder(w, astern(2));
    const a = follow(w, 1200, (e) => e.type === "OnStation");
    expect(of(a.events, "OnStation")).toHaveLength(1);
    expect(describeEvent(of(a.events, "OnStation")[0]!, w)).toBe("Master: On station, sir: two cables astern of the cutter.");
    const legThen = officerOf(w)!.leg;
    const b = follow(w, 3600, (e) => e.type === "BoatLyingTo", a.wake);
    expect(of(b.events, "BoatLyingTo")).toHaveLength(1);
    expect(legThen).toBeLessThan(3); // on station with turns still to come
    expect(Math.max(...b.off)).toBeLessThan(75); // never far out of her wake, the turns included
    expect(Math.min(...b.ranges)).toBeGreaterThan(1.5 * CABLE);
    expect(Math.max(...b.ranges)).toBeLessThan(3 * CABLE);
    expect(of([...a.events, ...b.events], "ContactStarted")).toEqual([]);
    expect(of([...a.events, ...b.events], "CloseQuarters")).toEqual([]);
  });

  it("when she lowers her sails he heaves to astern of her and says so; they lie clear of each other until she is recalled and hoisted in", () => {
    const w = cutterAway();
    issueOrder(w, astern(2));
    const order = ours(w).order!;
    follow(w, 3600, (e) => e.type === "BoatLyingTo");
    const events = sail(w, 15 * 60);
    const said = of(events, "OnStation");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toBe("Master: The cutter lies to, sir: I'll heave to here, astern of her.");
    expect(ours(w).crew.manoeuvre).toMatchObject({ kind: "heave-to", done: true });
    expect(events.some((e) => e.type === "ManoeuvreCompleted" && e.data?.kind === "heave-to")).toBe(true);
    expect(of(events, "ContactStarted")).toEqual([]);
    expect(range(w)).toBeGreaterThan(40);
    expect(range(w)).toBeLessThan(2.5 * CABLE);
    expect(order.status).toBe("active");
    // Recalled, she comes alongside the ship lying to; hoisted in, the master's station is at an end.
    expect(recallBoat(w)).toMatchObject({ ok: true }); // within a cable she is hailed (recalling-the-boat.md, R4)
    const back = sail(w, 1900, (t) => t.includes("BoatAlongside"));
    expect(boatInPlace(w)).toBe(FIRST_CUTTER);
    for (const e of of(back, "ContactStarted")) expect(Number(e.data!.closingKn ?? 0)).toBeLessThan(1);
    expect(ours(w).crew.manoeuvre?.kind).toBe("heave-to");
    expect(hoistIn(w).ok).toBe(true);
    sail(w, 2400, (t) => t.includes("BoatStowed"));
    expect(ours(w).crew.station).toBeNull();
    expect(order.status).toBe("completed");
  });
});

describe("follow her motions", () => {
  it("compiled with no distance given, it is the distance she is at now, to the quarter cable, no nearer than a cable", () => {
    const w = cutterAway();
    sail(w, 150); // she stands away; the frigate lies hove to
    const cables = Math.max(1, Math.round((range(w) / CABLE) * 4) / 4);
    expect(cables).toBeGreaterThan(1);
    expect(compileDirective(w, { intent: { kind: "keep-station", target: FIRST_CUTTER, mode: "station", follow: true } })).toEqual({ specs: [astern(cables, { follow: true })] });
    const near = cutterAway();
    expect(compileDirective(near, { intent: { kind: "keep-station", target: FIRST_CUTTER, mode: "station", follow: true } })).toEqual({ specs: [astern(1, { follow: true })] });
  });

  it("given while the master keeps station astern of her, it keeps his distance; a distance named is the distance", () => {
    const w = cutterAway();
    issueOrder(w, astern(2));
    sail(w, 30);
    expect(compileDirective(w, { intent: { kind: "keep-station", target: FIRST_CUTTER, mode: "station", follow: true } })).toEqual({ specs: [astern(2, { follow: true })] });
    expect(compileDirective(w, { intent: { kind: "keep-station", target: FIRST_CUTTER, mode: "station", follow: true, position: { part: "astern", range: 3 * CABLE } } }))
      .toEqual({ specs: [astern(3, { follow: true })] });
  });

  it("the officer of the watch has the helm, thirty seconds late; the master still holds her speed", () => {
    const w = cutterAway();
    const o = issueOrder(w, astern(2, { follow: true }));
    expect(describeOrder(o.spec)).toBe("follow the cutter's motions, 2 cables astern of her");
    expect(ours(w).crew.station).toMatchObject({ mode: "station", vessel: FIRST_CUTTER, at: { astern: 2 * CABLE }, late: 30, conned: true });
    issueOrder(w, astern(2));
    expect(ours(w).crew.station!.late).toBeUndefined(); // the master has her again
  });

  it("he follows her round her course, wider of her wake at the turns than the master, and never foul of her", () => {
    const stray = (followed: boolean) => {
      const w = cutterAway();
      issueOrder(w, astern(2, followed ? { follow: true } : {}));
      const a = follow(w, 1200, (e) => e.type === "OnStation");
      const b = follow(w, 3600, (e) => e.type === "BoatLyingTo", a.wake);
      expect(of([...a.events, ...b.events], "ContactStarted"), String(followed)).toEqual([]);
      expect(Math.min(...b.ranges), String(followed)).toBeGreaterThan(1.3 * CABLE);
      const mean = b.off.reduce((x, y) => x + y, 0) / b.off.length;
      return { most: Math.max(...b.off), mean };
    };
    const master = stray(false), watch = stray(true);
    expect(watch.mean).toBeGreaterThan(master.mean);
    expect(watch.most).toBeLessThan(150);
  });
});
