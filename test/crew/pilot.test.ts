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

const P = (x: number, y: number) => ({ x, y });

/** Run until the route is done or `minutes` pass; returns events and her closest approach to (mx, my). */
function run(w: World, minutes: number, mark?: { x: number; y: number }) {
  const events: GameEvent[] = [];
  let closest = Infinity;
  for (let i = 0; i < minutes * 6 && w.crew.route; i++) {
    events.push(...sail(w, 10));
    if (mark) closest = Math.min(closest, Math.hypot(w.ship.x - mark.x, w.ship.y - mark.y));
  }
  return { events, closest, done: w.crew.route === null };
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
    followRoute(w.crew, legs);
    const r = run(w, 60, mark);
    expect(r.done).toBe(true);
    expect(r.events.filter((e) => e.type === "RouteLegDone")).toHaveLength(2);
    expect(contacts(r.events)).toEqual([]);
    expect(r.closest).toBeGreaterThan(50);
  });

  it("rounds a mark on a reach to starboard, wearing round it", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 7 });
    const mark = P(1500, 0);
    w.objects.push(createObject("can", { id: "1", name: "No. 1", ...mark }));
    followRoute(w.crew, [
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
    w.ship.x = 300; w.ship.y = 200; // just over the top of the mark, having crossed west to east: the wrong way
    w.objects.push(createObject("can", { id: "1", name: "No. 1", ...mark }));
    followRoute(w.crew, [{ kind: "round", mark, side: "larboard", ray: 0, clearance: 150 }]);
    w.crew.route!.net = -1;
    const r = run(w, 45, mark);
    expect(r.done).toBe(true);
    expect(contacts(r.events)).toEqual([]);
  });

  it("crosses a line between its ends, the right way", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    followRoute(w.crew, [{ kind: "line", a: P(-200, 500), b: P(200, 500), toward: 1 }]);
    const r = run(w, 20);
    expect(r.done).toBe(true);
    expect(w.ship.y).toBeGreaterThan(500);
  });

  it("works up to a point and heaves to there", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    const point = P(0, 900);
    followRoute(w.crew, [{ kind: "heave-to", point, within: 250 }]);
    run(w, 30);
    sail(w, 240);
    expect(w.crew.manoeuvre?.kind).toBe("heave-to");
    expect(Math.hypot(w.ship.x - point.x, w.ship.y - point.y)).toBeLessThan(2 * 185.2);
    expect(Math.abs(w.ship.u)).toBeLessThan(1);
  });

  it("close aboard a mark with the wind against her, goes round it the way ordered, tacking about it", () => {
    // West-south-west of the mark, close-hauled on the larboard tack and pointing straight at
    // it, wind from the north: to leave it to starboard she must tack and work round its
    // windward side, never stand on into it or cut across under its lee.
    const w = frigateAtSea({ heading: 62, speedKn: 5 });
    const mark = P(0, 0);
    w.ship.x = 300 * Math.sin((242 * Math.PI) / 180); w.ship.y = 300 * Math.cos((242 * Math.PI) / 180);
    w.objects.push(createObject("can", { id: "1", name: "No. 1", ...mark }));
    followRoute(w.crew, [{ kind: "round", mark, side: "starboard", ray: roundingRay(mark, w.ship, P(-w.ship.x, -w.ship.y), "starboard"), clearance: 150 }]);
    let underLee = false, closest = Infinity;
    const events: GameEvent[] = [];
    for (let i = 0; i < 25 * 60 && w.crew.route; i++) {
      events.push(...sail(w, 1));
      const b = ((Math.atan2(w.ship.x, w.ship.y) * 180) / Math.PI + 360) % 360;
      if (b > 120 && b < 215) underLee = true;
      closest = Math.min(closest, Math.hypot(w.ship.x, w.ship.y));
    }
    expect(w.crew.route).toBeNull();
    expect(underLee).toBe(false);
    expect(contacts(events)).toEqual([]);
    expect(closest).toBeGreaterThan(40);
  });

  it("goes through a narrow gate near its middle, clear of both buoys, even coming down outside one end of it", () => {
    // Running down the wind from the north toward a gate 120 m wide, from 70 m outside its west end.
    const w = frigateAtSea({ heading: 180, speedKn: 6 });
    w.ship.x = -130; w.ship.y = 500;
    const a = P(-60, -900), b = P(60, -900);
    w.objects.push(createObject("nun", { id: "g1", name: "the left gate buoy", ...a }), createObject("nun", { id: "g2", name: "the right gate buoy", ...b }));
    followRoute(w.crew, [{ kind: "line", a, b, toward: -1 }]);
    const ra = run(w, 20, a);
    expect(ra.done).toBe(true);
    expect(contacts(ra.events)).toEqual([]);
    expect(ra.closest).toBeGreaterThan(25); // well clear of the buoy she came down outside
  });
});
