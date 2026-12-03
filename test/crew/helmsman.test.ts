import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { angleDiff, toDeg } from "../../src/core/angles.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { createHelm, desiredHeading, steer, type HelmOrder } from "../../src/crew/helmsman.ts";
import { DT, env, frigate } from "../sailing/support.ts";
import type { Env } from "../../src/sailing/step.ts";
import type { ShipState } from "../../src/ship/types.ts";

/** Steer with the helmsman for `seconds`; returns per-step heading errors and rudder angles. */
function helmRun(ship: ShipState, e: Env | ((t: number) => Env), order: HelmOrder, seconds: number, seed = 1) {
  const helm = createHelm(order);
  const rng = new Rng(seed);
  const errors: number[] = [], rudders: number[] = [];
  for (let t = 0; t < seconds; t += DT) {
    const en = typeof e === "function" ? e(t) : e;
    steer(helm, ship, en, DT, rng);
    stepShip(ship, APOLLO, en, DT, rng);
    errors.push(angleDiff(desiredHeading(order, en, ship.heading), ship.heading));
    rudders.push(ship.rudder);
  }
  return { errors, rudders };
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)));
const tail = (xs: number[], seconds: number) => xs.slice(-Math.round(seconds / DT));

describe("helmsman", () => {
  it("brings her round to a new course and steadies her on it", () => {
    const ship = frigate("plain sail", 0, 8);
    const { errors } = helmRun(ship, env(180, 19), { kind: "course", heading: 45 }, 240);
    expect(Math.abs(mean(tail(errors, 60)))).toBeLessThan(2);
    expect(Math.abs(toDeg(ship.r))).toBeLessThan(0.3);
  });

  it("keeps her full and by: holds the true wind at the ordered angle as the wind shifts", () => {
    const ship = frigate("plain sail", 0, 7);
    const order: HelmOrder = { kind: "wind", twa: 67.5 };
    const wind = (t: number) => env(t < 300 ? 67.5 : 90, 19);
    helmRun(ship, wind, order, 700);
    expect(Math.abs(angleDiff(ship.heading, 22.5))).toBeLessThan(3);
  });

  it("carries a little weather helm close-hauled in a fresh breeze", () => {
    const ship = frigate("plain sail", 0, 7);
    const { rudders } = helmRun(ship, env(67.5, 19), { kind: "wind", twa: 67.5 }, 600);
    // Wind on the starboard side: weather helm means rudder to larboard (negative), a few degrees.
    const steady = mean(tail(rudders, 120));
    expect(steady).toBeLessThan(-1);
    expect(steady).toBeGreaterThan(-10);
  });

  it("puts the helm up and keeps her paying off at the ordered rate of turn", () => {
    const ship = frigate("plain sail", 0, 7);
    const rates: number[] = [];
    const helm = createHelm({ kind: "turn", rate: -2 });
    const rng = new Rng(1);
    for (let t = 0; t < 60; t += DT) {
      steer(helm, ship, env(67.5, 19), DT, rng);
      stepShip(ship, APOLLO, env(67.5, 19), DT, rng);
      rates.push(toDeg(ship.r));
    }
    expect(mean(tail(rates, 30))).toBeCloseTo(-2, 0);
  });

  it("shifts the helm when she gathers sternway", () => {
    const ship = frigate("bare poles", 0, 0);
    ship.u = -1;
    const helm = createHelm({ kind: "course", heading: 30 });
    steer(helm, ship, env(0, 10), DT, new Rng(1));
    expect(ship.rudderCmd).toBeLessThan(0); // to turn the bow to starboard going astern
  });

  it("steers less steadily in a heavy sea, and the same seed steers the same", () => {
    const wander = (waveHeight: number, seed = 3) => {
      const ship = frigate("double-reefed topsails", 0, 7);
      return sd(tail(helmRun(ship, env(90, 30, waveHeight), { kind: "course", heading: 0 }, 600, seed).errors, 300));
    };
    expect(wander(5)).toBeGreaterThan(wander(0.5) * 1.5);
    expect(wander(5)).toBe(wander(5));
  });

  it("a well-drilled quartermaster steers a straighter course", () => {
    const wander = (training: number) => {
      const ship = frigate("double-reefed topsails", 0, 7);
      ship.crew = { ...ship.crew, training };
      return sd(tail(helmRun(ship, env(90, 30, 4), { kind: "course", heading: 0 }, 600).errors, 300));
    };
    expect(wander(1)).toBeLessThan(wander(0));
  });
});
