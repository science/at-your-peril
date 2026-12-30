/**
 * The pilot's channel worked out on the chart before she sails (docs/design/the-pilots-channel.md, "Begun at the chart", B2; the user, 2026-12-27: "There
 * should be a planning phase with the chart before the mission starts"): what is to be marked, what the master says of it, and that nothing waits for it.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { graticuleOf } from "../../src/coast/period-chart.ts";
import { onTheLine, PILOTS_LINE, PILOTS_POOL } from "../../src/coast/pilots-bay.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { chartOf } from "../../src/orders/chart.ts";
import { orderedPlace } from "../../src/orders/level-orders.ts";
import { stepWaypoints } from "../../src/orders/waypoints.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { pause } from "../../src/time/controller.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { positionWords } from "../../tools/deck/src/chart.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");
const session = (w: World = start()): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const clicked = (w: World, p: { x: number; y: number }) => positionWords(toLatLon(w.origin, p), graticuleOf(w.coast!));
const plan = (s: Session) => chartFrame(s.clock.world).plan;
const done = (s: Session) => plan(s)!.steps.filter((x) => x.done).map((x) => x.id);

describe("the way in worked out on the chart", () => {
  it("begins with three things to mark, the clock standing, and says how each is found from the pilot's directions", () => {
    const s = session(), p = plan(s)!;
    expect(p.waiting).toBe(true);
    expect(p.steps.map((x) => x.id)).toEqual(["entry", "line", "pool"]);
    expect(done(s)).toEqual([]);
    expect(p.steps[0]!.how).toMatch(/ruined spire bears southeast half south.*lone tree southwest.*84 degrees.*Rule, two points/s);
    expect(p.steps[1]!.how).toMatch(/mill.*white rock/s);
    expect(p.steps[2]!.how).toMatch(/spire.*64 degrees.*mill/s);
    expect(chartFrame(s.clock.world).toMark).toEqual(["the entry", "the pool"]);
    // Where she lies is pencilled, for a captain planning his way from there.
    const lies = chartOf(s.clock.world).marks.find((m) => m.kind === "position")!, me = ours(s.clock.world).ship;
    expect(lies.kind === "position" && Math.hypot(lies.x - me.x, lies.y - me.y)).toBeLessThan(200);
  });

  it("begins with the land in sight, as his orders say, and nobody sings out that it is made", () => {
    const s = session();
    expect(say(s, "resume") + say(s, "wait 2")).not.toMatch(/Land in sight/);
    expect(s.clock.world.t).toBeGreaterThan(start().t + 100);
  });

  it("is ticked as he marks each, by the chart or by a word to the master, and what is marked is offered no more", () => {
    const s = session();
    say(s, "lay off the entry for me"); expect(done(s)).toEqual(["entry"]);
    expect(chartFrame(s.clock.world).toMark).toEqual(["the pool"]);
    expect(say(s, "lay off the line for me")).toMatch(/line.*from the mill/s); expect(done(s)).toEqual(["entry", "line"]);
    expect(chartOf(s.clock.world).marks.some((m) => m.kind === "bearing" && m.name === "mill" && Math.abs(m.bearing - (PILOTS_LINE + 180)) < 1)).toBe(true);
    expect(say(s, "lay off the pool for me")).toMatch(/64 degrees/); expect(done(s)).toEqual(["entry", "line", "pool"]);
    const all = session(); say(all, "lay off the channel for me"); expect(done(all)).toEqual(["entry", "line", "pool"]);
  });

  it("the pool he marks is looked over by the master, who says what is wrong with it and does not move it", () => {
    const s = session();
    say(s, `mark a waypoint at ${clicked(s.clock.world, PILOTS_POOL)}`);
    expect(say(s, "call waypoint P the pool")).toMatch(/I make it the same/);
    const place = orderedPlace(s.clock.world, "pool")!;
    expect(Math.hypot(place.x - PILOTS_POOL.x, place.y - PILOTS_POOL.y)).toBeLessThan(30);
    expect(s.clock.world.waypoints).toBeUndefined();
    const bar = say(s, `mark a waypoint at ${clicked(s.clock.world, onTheLine(-1475))} called the pool`);
    expect(bar).toMatch(/don't make it the same.*3[45] degrees.*pilot gives 64/s);
    expect(s.clock.world.levelOrders!.places!.filter((p) => p.id === "pool")).toHaveLength(1);
    expect(say(s, `mark the pool at ${clicked(s.clock.world, onTheLine(0, 400))}`)).toMatch(/off the line/);
    expect(say(s, "erase the pool")).toMatch(/[Rr]ubbed/);
    expect(orderedPlace(s.clock.world, "pool")).toBeNull();
  });

  it("is asked of the master a step at a time", () => {
    const s = session();
    expect(say(s, "ask the master for help")).toMatch(/entry/);
    say(s, "lay off the entry for me");
    expect(say(s, "ask the master for help")).toMatch(/mill.*white rock.*64 degrees/s);
    expect(say(s, "how do I find the pool?")).toMatch(/Station pointer.*64/s);
  });

  it("the clock stands while he works at the chart, and runs at his first order to the ship", () => {
    const s = session();
    pause(s.clock);
    for (const l of ["lay off the entry for me", `mark a waypoint at ${clicked(s.clock.world, onTheLine(-500))}`, "how do I find the pool?", "what does the spire bear?", "ask the master for help"]) { say(s, l); expect(s.clock.paused, l).toBe(true); }
    expect(plan(s)!.waiting).toBe(true);
    say(s, "steer north"); expect(s.clock.paused).toBe(false);
  });

  it("stops nobody: she sails when he says, with nothing marked, and then no more is asked", () => {
    const s = session();
    say(s, "wait 1");
    expect(plan(s)).toMatchObject({ waiting: false });
    Object.assign(ours(s.clock.world).ship, onTheLine(-1000));
    expect(plan(s)).toBeUndefined();
  });

  it("the master does not call the pool when he believes her there, going in; standing out he does", () => {
    const s = session(), w = s.clock.world;
    say(s, "lay off the pool for me");
    let out = 0;
    const at = (y: number) => { Object.assign(w.reckoned!, onTheLine(y)); Object.assign(ours(w).ship, { heading: PILOTS_LINE + out }); w.reckoned!.log.kn = 4; return stepWaypoints(w); };
    at(-300);
    const said = [...at(-8), ...at(5)];
    expect(said.find((e) => e.type === "WaypointPassed")).toBeUndefined();
    out = 180; at(1500); at(300);
    expect([...at(8), ...at(-5)].find((e) => e.type === "WaypointPassed")?.data).toMatchObject({ name: "the pool" });
  });
});
