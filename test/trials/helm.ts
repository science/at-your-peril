/**
 * A class's balance under her helmsman (the-first-command.md, the brig's balance): the calibration
 * holds her head, so it cannot see whether she carries weather or lee helm. Her table's ladders need
 * her to be held on a course with helm to spare.
 */
import { norm180 } from "../../src/core/angles.ts";
import { Rng } from "../../src/core/rng.ts";
import { knots } from "../../src/core/units.ts";
import { createHelm, steer } from "../../src/crew/helmsman.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipClass } from "../../src/ship/types.ts";

/**
 * Her helmsman holds her `twa` off the wind for five minutes in smooth water: the mean rudder angle
 * of the last two (negative is weather helm), the angle she held, and her speed.
 */
export function helmUnder(cls: ShipClass, preset: string, twa: number, windKn: number): { helm: number; twaHeld: number; speedKn: number } {
  const ship = createShip(cls, { name: "trial", preset, heading: 0, speed: knots(5) });
  const helm = createHelm({ kind: "wind", twa });
  const rng = new Rng(1);
  const env = { wind: { dir: twa, speed: knots(windKn) }, waveHeight: 0, current: { east: 0, north: 0 } };
  let rudder = 0, n = 0, speedKn = 0;
  for (let t = 0; t < 300; t += 0.5) {
    steer(helm, ship, env, 0.5, rng);
    speedKn = stepShip(ship, cls, env, 0.5, rng).speedKn;
    if (t >= 180) { rudder += ship.rudder; n++; }
  }
  return { helm: rudder / n, twaHeld: norm180(twa - ship.heading), speedKn };
}
