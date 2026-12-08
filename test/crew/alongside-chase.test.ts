/**
 * The chase before laying a vessel aboard is a stern chase (docs/design/the-con.md, P1; the user,
 * 2026-12-07): far off, the master steers straight for her quarter as it is now, and comes up
 * with her from astern. It is the simple, sure way, and it is what par is measured by. A captain
 * who steers to cut her off (the course to where she will be) gets there sooner and beats par.
 */
import { describe, expect, it } from "vitest";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { knots } from "../../src/core/units.ts";
import { layAboard, stepAlongside, type AlongsideTask } from "../../src/crew/alongside.ts";
import { createCrew } from "../../src/crew/master.ts";
import type { Env } from "../../src/sailing/step.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip } from "../../src/ship/ship.ts";

const DT = 0.5;
/** A frigate heading north at six knots with the wind on her larboard beam, and a hoy `east` and `north` of her (m) steering `course` at four knots. */
function chase(east: number, north: number, course: number) {
  const env: Env = { wind: { dir: 270, speed: knots(14) }, waveHeight: 0, current: { east: 0, north: 0 } };
  const ship = createShip(APOLLO, { name: "Test", preset: "topsails", heading: 0, speed: knots(6) });
  const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading: 0 });
  layAboard(crew, "hoy", { x: east, y: north, heading: course, speed: knots(4), halfBeam: 3 }, "starboard", APOLLO.hull.beam / 2);
  const task = crew.task as AlongsideTask;
  stepAlongside(crew, task, ship, env, DT, APOLLO);
  const helm = crew.helm.order;
  if (helm.kind !== "course") throw new Error("he steers no course");
  return { task, steered: helm.heading, bearing: norm360((Math.atan2(east, north) * 180) / Math.PI) };
}

describe("far off, he steers for her as she is: a stern chase", () => {
  it("a hoy a mile off on the bow, crossing: his course is her bearing, not the course to cut her off", () => {
    // She bears north-east and steers south-east at four knots: to cut her off he would steer well to the right of her.
    const c = chase(1300, 1300, 135);
    expect(c.task.phase).toBe("chasing");
    expect(Math.abs(norm180(c.steered - c.bearing))).toBeLessThan(5); // her quarter is 80 m astern of her and 40 m out: three or four degrees at a mile
  });

  it("the same with her crossing the other way", () => {
    const c = chase(1300, 1300, 315);
    expect(Math.abs(norm180(c.steered - c.bearing))).toBeLessThan(5);
  });

  it("a hoy dead ahead and running from him: straight after her, as before", () => {
    const c = chase(0, 1500, 0);
    expect(Math.abs(norm180(c.steered - c.bearing))).toBeLessThan(5);
  });
});
