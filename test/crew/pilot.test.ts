/**
 * The sailing master following a route: rounding marks on the required side (with clearance and
 * no contact), crossing lines between their ends, unwinding a mark passed on the wrong side, and
 * heaving to at a point. Wind from the north, force 5, plain sail (the orders fixture).
 */
import { describe, expect, it } from "vitest";
import { roundingRay } from "../../src/core/marks.ts";
import { followRoute, type RouteLeg } from "../../src/crew/pilot.ts";
import { createObject } from "../../src/objects/objects.ts";
import type { GameEvent, World } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "../orders/support.ts";
import { ours } from "../../src/orders/world.ts";

const P = (x: number, y: number) => ({ x, y });

/** Run until the route is done or `minutes` pass; returns events and her closest approach to (mx, my). */
function run(w: World, minutes: number, mark?: { x: number; y: number }) {
  const events: GameEvent[] = [];
  let closest = Infinity;
  for (let i = 0; i < minutes * 6 && ours(w).crew.route; i++) {
    events.push(...sail(w, 10));
    if (mark) closest = Math.min(closest, Math.hypot(ours(w).ship.x - mark.x, ours(w).ship.y - mark.y));
  }
  return { events, closest, done: ours(w).crew.route === null };
}

const contacts = (ev: GameEvent[]) => ev.filter((e) => e.type === "ContactStarted");

describe("the sailing master follows a route", () => {
  it("beats up to a windward mark and rounds it to larboard, clear of it", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    const mark = P(0, 1500);
    w.objects.push(createObject("can", { id: "1", name: "No. 1", ...mark }));
    const legs: RouteLeg[] = [
      { kind: "round", mark, side: "larboard", ray: roundingRay(mark, P(0, 0), P(0, 0), "larboard"), clearance: 150 },
      { kind: "reach", point: P(0, 0), arrival: 200 },
    ];
    followRoute(ours(w).crew, legs);
    // T50: eighty minutes, from sixty. Pitching in the force 5 head sea costs her drive, and the tacks near the lay
    // line are a matter of the wind's shifts: over seeds 1 to 6 the beat takes 37 to 76 minutes on main (past sixty at
    // seed 2) and 39 to 72 since the pitch's cost (66 at this seed).
    const r = run(w, 80, mark);
    expect(r.done).toBe(true);
    expect(r.events.filter((e) => e.type === "RouteLegDone")).toHaveLength(2);
    expect(contacts(r.events)).toEqual([]);
    expect(r.closest).toBeGreaterThan(50);
  });

  it("rounds a mark on a reach to starboard, wearing round it", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 7 });
    const mark = P(1500, 0);
    w.objects.push(createObject("can", { id: "1", name: "No. 1", ...mark }));
    followRoute(ours(w).crew, [
      { kind: "round", mark, side: "starboard", ray: roundingRay(mark, P(0, 0), P(0, 0), "starboard"), clearance: 150 },
      { kind: "reach", point: P(0, 0), arrival: 250 },
    ]);
    const r = run(w, 30, mark);
    expect(r.done).toBe(true);
    expect(contacts(r.events)).toEqual([]);
  });

  it("unwinds a mark passed on the wrong side, then rounds it properly", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    const mark = P(0, 0);
    ours(w).ship.x = 300; ours(w).ship.y = 200; // just over the top of the mark, having crossed west to east: the wrong way
    w.objects.push(createObject("can", { id: "1", name: "No. 1", ...mark }));
    followRoute(ours(w).crew, [{ kind: "round", mark, side: "larboard", ray: 0, clearance: 150 }]);
    ours(w).crew.route!.net = -1;
    const r = run(w, 45, mark);
    expect(r.done).toBe(true);
    expect(contacts(r.events)).toEqual([]);
  });

  it("crosses a line between its ends, the right way", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    followRoute(ours(w).crew, [{ kind: "line", a: P(-200, 500), b: P(200, 500), toward: 1 }]);
    const r = run(w, 20);
    expect(r.done).toBe(true);
    expect(ours(w).ship.y).toBeGreaterThan(500);
  });

  it("works up to a point and heaves to there", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    const point = P(0, 900);
    followRoute(ours(w).crew, [{ kind: "heave-to", point, within: 250 }]);
    run(w, 30);
    sail(w, 240);
    expect(ours(w).crew.manoeuvre?.kind).toBe("heave-to");
    expect(Math.hypot(ours(w).ship.x - point.x, ours(w).ship.y - point.y)).toBeLessThan(2 * 185.2);
    expect(Math.abs(ours(w).ship.u)).toBeLessThan(1);
  });

  it("close aboard a mark with the wind against her, goes round it the way ordered, tacking about it", () => {
    // West-south-west of the mark, close-hauled on the larboard tack and pointing straight at
    // it, wind from the north: to leave it to starboard she must tack and work round its
    // windward side, never stand on into it or cut across under its lee.
    const w = frigateAtSea({ heading: 62, speedKn: 5 });
    const mark = P(0, 0);
    ours(w).ship.x = 300 * Math.sin((242 * Math.PI) / 180); ours(w).ship.y = 300 * Math.cos((242 * Math.PI) / 180);
    w.objects.push(createObject("can", { id: "1", name: "No. 1", ...mark }));
    followRoute(ours(w).crew, [{ kind: "round", mark, side: "starboard", ray: roundingRay(mark, ours(w).ship, P(-ours(w).ship.x, -ours(w).ship.y), "starboard"), clearance: 150 }]);
    let underLee = false, closest = Infinity;
    const events: GameEvent[] = [];
    for (let i = 0; i < 25 * 60 && ours(w).crew.route; i++) {
      events.push(...sail(w, 1));
      const b = ((Math.atan2(ours(w).ship.x, ours(w).ship.y) * 180) / Math.PI + 360) % 360;
      if (b > 120 && b < 215) underLee = true;
      closest = Math.min(closest, Math.hypot(ours(w).ship.x, ours(w).ship.y));
    }
    expect(ours(w).crew.route).toBeNull();
    expect(underLee).toBe(false);
    expect(contacts(events)).toEqual([]);
    expect(closest).toBeGreaterThan(40);
  });

  it("unwinding a windward mark close aboard, judges the turn by where it leaves her, and stands clear of the mark (T56)", () => {
    // The windward-leeward trial at seed 3, turned so the wind is from the north: having passed No. 1 the wrong way,
    // she is running large on the larboard tack 208 m from it, north-east of it. Going about for the other tack, she
    // wore round, came to heading straight at the mark 44 m off with two knots on, then wore again and struck it.
    const w = frigateAtSea({ heading: 151, speedKn: 6.8, windKn: 13 });
    const mark = P(0, 0);
    ours(w).ship.x = 208 * Math.sin((40 * Math.PI) / 180); ours(w).ship.y = 208 * Math.cos((40 * Math.PI) / 180);
    w.objects.push(createObject("can", { id: "1", name: "No. 1", ...mark }));
    followRoute(ours(w).crew, [{ kind: "round", mark, side: "larboard", ray: 0, clearance: 150, net: -1 }]);
    let closest = Infinity;
    const events: GameEvent[] = [];
    for (let i = 0; i < 40 * 60 && ours(w).crew.route; i++) {
      events.push(...sail(w, 1));
      closest = Math.min(closest, Math.hypot(ours(w).ship.x, ours(w).ship.y));
    }
    expect(ours(w).crew.route).toBeNull();
    expect(contacts(events)).toEqual([]);
    expect(closest).toBeGreaterThan(50);
  });

  it("goes through a narrow gate near its middle, clear of both buoys, even coming down outside one end of it", () => {
    // Running down the wind from the north toward a gate 120 m wide, from 70 m outside its west end.
    const w = frigateAtSea({ heading: 180, speedKn: 6 });
    ours(w).ship.x = -130; ours(w).ship.y = 500;
    const a = P(-60, -900), b = P(60, -900);
    w.objects.push(createObject("nun", { id: "g1", name: "the left gate buoy", ...a }), createObject("nun", { id: "g2", name: "the right gate buoy", ...b }));
    followRoute(ours(w).crew, [{ kind: "line", a, b, toward: -1 }]);
    const ra = run(w, 20, a);
    expect(ra.done).toBe(true);
    expect(contacts(ra.events)).toEqual([]);
    expect(ra.closest).toBeGreaterThan(25); // well clear of the buoy she came down outside
  });

  it("set outside the channel's edge by a stream, she makes a board back into it, and is not put about again and again on the spot", () => {
    // Found in play (the landing, seeds 5 and 7): the channel's rule put her about from the board leading out of it, and on the board leading in the open
    // water's lane put her about at once, the point being far across the wind. Three hours of it, in stays and out, and the flood took her two miles off.
    const w = frigateAtSea({ heading: 292, speedKn: 5, windKn: 9 }), to = 296 * Math.PI / 180, far = 4800;
    const from = P(0, 0), point = P(far * Math.sin(to), far * Math.cos(to)), left = P(-Math.cos(to), Math.sin(to));
    const across = () => ours(w).ship.x * left.x + ours(w).ship.y * left.y;
    ours(w).ship.x = 500 * left.x; ours(w).ship.y = 500 * left.y;
    followRoute(ours(w).crew, [{ kind: "reach", point, arrival: 60, from, channel: 400 }]);
    let turns = 0, was: unknown = null, least = Infinity;
    for (let i = 0; i < 25 * 60; i++) {
      sail(w, 1);
      const m = ours(w).crew.manoeuvre;
      if (m && m !== was) turns++;
      was = m;
      least = Math.min(least, across());
    }
    expect(turns).toBeLessThanOrEqual(3);
    expect(least, "well back inside the channel, whence she fetches the point").toBeLessThan(300);
  });
});
