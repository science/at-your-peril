import { Rng } from "../../src/core/rng.ts";
import { knots, toKnots } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipClass, ShipState } from "../../src/ship/types.ts";
import { stepShip, type Env, type Telemetry } from "../../src/sailing/step.ts";

export const DT = 0.5;

export function env(windFromDeg: number, windKn: number, waveHeight = 0): Env {
  return { wind: { dir: windFromDeg, speed: knots(windKn) }, waveHeight, current: { east: 0, north: 0 } };
}

/** Run a ship for `seconds`, optionally holding its heading fixed (no yaw) to isolate surge/sway. */
export function run(
  ship: ShipState, e: Env, seconds: number,
  opts: { holdHeading?: boolean; each?: (t: number, tel: Telemetry) => void; seed?: number; cls?: ShipClass } = {},
): Telemetry {
  const rng = new Rng(opts.seed ?? 1);
  let tel!: Telemetry;
  const heading = ship.heading;
  for (let t = 0; t < seconds; t += DT) {
    tel = stepShip(ship, opts.cls ?? APOLLO, e, DT, rng);
    if (opts.holdHeading) { ship.heading = heading; ship.r = 0; }
    opts.each?.(t, tel);
  }
  return tel;
}

export const frigate = (preset: string, heading = 0, speedKn = 0): ShipState =>
  createShip(APOLLO, { name: "Test", heading, preset, speed: knots(speedKn) });

/** A 25 ft cutter under a sail plan ("both lugs", "bare poles"), for tests of a boat. */
export const cutter = (preset: string, heading = 0, speedKn = 0): ShipState =>
  createShip(CUTTER, { name: "Cutter", heading, preset, speed: knots(speedKn) });

export { toKnots, knots };
