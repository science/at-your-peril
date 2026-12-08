/**
 * Steering a vessel's course (docs/design/alongside-by-hand.md, A5): the master makes out her
 * course from his sightings and keeps the frigate's helm on it, following her when she alters.
 * Here the vessel is moved by the test, as the world moves the hoy.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { Rng } from "../../src/core/rng.ts";
import { KNOT, knots } from "../../src/core/units.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { createCrew, orderHelm, stepCrew, type CrewState } from "../../src/crew/master.ts";
import { matchCourse } from "../../src/crew/match-course.ts";
import { keepStation } from "../../src/crew/station.ts";
import { stepShip, type Env } from "../../src/sailing/step.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipState } from "../../src/ship/types.ts";

const DT = 0.5;
const env: Env = { wind: { dir: 0, speed: knots(14) }, waveHeight: 0, current: { east: 0, north: 0 } };
const rad = (d: number) => (d * Math.PI) / 180;
const LIMITS = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4 };

interface Her { x: number; y: number; heading: number; kn: number }
interface Run { ship: ShipState; crew: CrewState; her: Her; events: { t: number; e: CrewEvent }[]; t: number }

/** The frigate heading east under topsails, the vessel 150 m on her starboard beam on her own course; then the order. */
function setup(her: Partial<Her>, order = true): Run {
  const ship = createShip(APOLLO, { name: "Test", preset: "topsails", heading: 90, speed: knots(5) });
  const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading: 90 });
  const r: Run = { ship, crew, her: { x: 0, y: -150, heading: 90, kn: 4, ...her }, events: [], t: 0 };
  if (order) matchCourse(crew, "hoy", target(r));
  return r;
}
const target = (r: Run) => ({ id: "hoy", x: r.her.x, y: r.her.y, heading: r.her.heading, east: Math.sin(rad(r.her.heading)) * r.her.kn * KNOT, north: Math.cos(rad(r.her.heading)) * r.her.kn * KNOT, halfBeam: 3 });
const rng = new Rng(1);
function run(r: Run, seconds: number, turn?: (t: number, her: Her) => void) {
  for (let s = 0; s < seconds; s += DT) {
    turn?.(r.t, r.her);
    r.her.x += Math.sin(rad(r.her.heading)) * r.her.kn * KNOT * DT;
    r.her.y += Math.cos(rad(r.her.heading)) * r.her.kn * KNOT * DT;
    if (r.crew.herCourse) r.crew.herCourse.target = target(r);
    if (r.crew.station) { r.crew.station.target = target(r); r.crew.station.limits = LIMITS; }
    for (const e of stepCrew(r.crew, r.ship, env, DT, rng, APOLLO)) r.events.push({ t: r.t, e });
    stepShip(r.ship, APOLLO, env, DT, rng);
    r.t += DT;
  }
}
const said = (r: Run, type: string) => r.events.filter((x) => x.e.type === type).map((x) => x.e as Extract<CrewEvent, { type: "CourseMatched" | "CourseBeyond" }>);
const helm = (r: Run) => (r.crew.helm.order.kind === "course" ? r.crew.helm.order.heading : NaN);

describe("steering a vessel's course", () => {
  it("he holds the helm as it is until he has her figure, then steers her course and says so once", () => {
    const r = setup({ heading: 110 });
    run(r, 30);
    expect(helm(r)).toBe(90);
    expect(said(r, "CourseMatched")).toHaveLength(0);
    run(r, 150);
    expect(Math.abs(norm180(helm(r) - 110))).toBeLessThanOrEqual(2);
    expect(Math.abs(norm180(r.ship.heading - 110))).toBeLessThan(5);
    const reports = said(r, "CourseMatched");
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({ first: true });
    expect(Math.abs(norm180(reports[0]!.course - 110))).toBeLessThanOrEqual(2);
  });

  it("she bears away: he follows her round and reports her new course once she is steady on it", () => {
    const r = setup({ heading: 110 });
    run(r, 900, (t, her) => { if (t >= 300) her.heading = 140; });
    expect(Math.abs(norm180(helm(r) - 140))).toBeLessThanOrEqual(2);
    const reports = said(r, "CourseMatched");
    expect(reports).toHaveLength(2);
    expect(reports[1]).toMatchObject({ first: false, change: "away" }); // the wind is north: 140 is further off it than 110
    expect(Math.abs(norm180(reports[1]!.course - 140))).toBeLessThanOrEqual(3);
  });

  it("she hauls her wind: the report says so", () => {
    const r = setup({ heading: 140 });
    run(r, 900, (t, her) => { if (t >= 300) her.heading = 110; });
    expect(said(r, "CourseMatched")[1]).toMatchObject({ first: false, change: "up" });
  });

  it("a wobble of a few degrees in her course is followed without a word", () => {
    const r = setup({ heading: 110 });
    run(r, 900, (t, her) => { her.heading = 110 + 4 * Math.sin(t / 60); });
    expect(said(r, "CourseMatched")).toHaveLength(1);
  });

  it("her course lies closer to the wind than the frigate will: full and by on that side, said once", () => {
    const r = setup({ heading: 30 }); // the wind is north; she will lie no closer than 62 degrees
    run(r, 400);
    expect(r.crew.helm.order).toEqual({ kind: "wind", twa: -62 }); // the wind on her larboard side, as it would be on the vessel's course
    expect(Math.abs(norm180(r.ship.heading - 62))).toBeLessThan(4);
    expect(said(r, "CourseBeyond")).toHaveLength(1);
    expect(said(r, "CourseBeyond")[0]).toMatchObject({ steering: 62 });
    expect(said(r, "CourseMatched")).toHaveLength(0);
  });

  it("when she bears away again to a course the frigate can lie, he steers it, and names it", () => {
    const r = setup({ heading: 30 });
    run(r, 900, (t, her) => { if (t >= 300) her.heading = 100; });
    expect(Math.abs(norm180(helm(r) - 100))).toBeLessThanOrEqual(2);
    expect(said(r, "CourseBeyond")).toHaveLength(1);
    expect(said(r, "CourseMatched").at(-1)).toMatchObject({ first: false, change: "away" });
  });

  it("a vessel lying still has no course to steer: the helm stays as it was", () => {
    const r = setup({ heading: 200, kn: 0 });
    run(r, 300);
    expect(helm(r)).toBe(90);
    expect(said(r, "CourseMatched")).toHaveLength(0);
  });

  it("matching her speed as well, both read the watch's one reckoning of her", () => {
    const r = setup({ heading: 110 }, false);
    keepStation(r.crew, { mode: "match", vessel: "hoy" }, target(r), LIMITS);
    run(r, 100); // the station has her figure already
    matchCourse(r.crew, "hoy", target(r));
    run(r, 5);
    expect(Object.keys(r.crew.watch.on)).toEqual(["hoy"]);
    expect(Math.abs(norm180(helm(r) - 110))).toBeLessThanOrEqual(2); // no second minute's wait
  });

  it("any helm order ends it", () => {
    const r = setup({ heading: 110 });
    run(r, 200);
    orderHelm(r.crew, { kind: "course", heading: 45 });
    expect(r.crew.herCourse).toBeNull();
    run(r, 100);
    expect(helm(r)).toBe(45);
  });
});
