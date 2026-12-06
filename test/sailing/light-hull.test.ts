import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { DT, env, knots, run } from "./support.ts";

/**
 * A boat-sized hull: the frigate's figures scaled to 6.9 m on the waterline and 1.6 tonnes, but
 * keeping the frigate's coefficient for added resistance in a seaway. That one figure is fitted
 * to a 41 m hull, and on a boat it multiplies her resistance some fifty times in a force 6 sea:
 * the case that returned NaN when a cutter was first tried in the model (the-boat-ahead.md).
 * The cutter's own class gets her own coefficient; the step must stay sound whatever it is given.
 */
const LIGHT: ShipClass = {
  ...APOLLO,
  hull: {
    ...APOLLO.hull, lwl: 6.9, beam: 1.85, draught: 0.45, displacement: 1600, gm: 0.8,
    resistanceCoeff: 74, lateralCoeff: 2800, crossflowCoeff: 3650, clrX: 0.8, yawGyration: 1.9,
  },
  rudder: { ...APOLLO.rudder, coeff: 320, yawDamping: 4800, yawDampingQuad: 38_000 },
  rig: { ...APOLLO.rig, windageArea: 3, windageHeight: 1.5 },
};
const MX = LIGHT.hull.displacement * (1 + LIGHT.hull.addedMassSurge);
const MY = LIGHT.hull.displacement * (1 + LIGHT.hull.addedMassSway);
const IZ = LIGHT.hull.displacement * LIGHT.hull.yawGyration ** 2;
/** Under bare poles: only the hull, the air and the sea act on her. */
const bare = (speed: number) => createShip(LIGHT, { name: "Light", heading: 0, speed });
/** A calm with a three-metre sea left running: no wind to push her, all the sea's resistance. */
const SWELL = env(0, 0, 3);
/** The air's drag on her own way, which is not the water's, may carry her this far past rest (m/s). */
const AIR = 0.01;

describe("a light hull in the step", () => {
  it("is brought to rest by the water's resistance, never driven astern by it", () => {
    const ship = bare(3);
    const tel = run(ship, SWELL, DT, { holdHeading: true, cls: LIGHT });
    expect(-tel.forces.resistance.x * DT).toBeLessThanOrEqual(MX * 3 + 1e-9);
    expect(ship.u).toBeGreaterThan(-AIR);
    expect(ship.u).toBeLessThan(3);
  });

  it("with sternway is brought to rest, never driven ahead", () => {
    const ship = bare(-3);
    const tel = run(ship, SWELL, DT, { holdHeading: true, cls: LIGHT });
    expect(tel.forces.resistance.x * DT).toBeLessThanOrEqual(MX * 3 + 1e-9);
    expect(ship.u).toBeLessThan(AIR);
    expect(ship.u).toBeGreaterThan(-3);
  });

  it("drifting broadside is brought to rest, never thrown back the other way", () => {
    const ship = bare(0);
    ship.v = 2;
    const tel = run(ship, env(0, 0), DT, { holdHeading: true, cls: LIGHT });
    expect(-tel.forces.crossflow.y * DT).toBeLessThanOrEqual(MY * 2 + 1e-9);
    expect(ship.v).toBeGreaterThan(-AIR);
    expect(ship.v).toBeLessThan(2);
  });

  it("turning fast, her yaw damping stops the turn at most, never reverses it", () => {
    const ship = bare(6);
    ship.r = 1;
    const tel = run(ship, env(0, 0), DT, { cls: LIGHT });
    expect(-tel.forces.yawDamping.n * DT).toBeLessThanOrEqual(IZ * 1 + 1e-9);
  });

  it("stays finite, and no faster than the wind, for ten minutes in a force 6 sea", () => {
    const ship = bare(knots(8));
    run(ship, env(180, 25, 3), 600, {
      cls: LIGHT,
      each: () => {
        for (const x of [ship.u, ship.v, ship.r, ship.x, ship.y, ship.heading, ship.heel]) expect(Number.isFinite(x)).toBe(true);
        expect(Math.hypot(ship.u, ship.v)).toBeLessThan(knots(25));
      },
    });
  });
});
