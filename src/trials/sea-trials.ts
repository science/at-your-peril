/**
 * Sea trials: measure the running simulation the way a ship's performance was measured at sea.
 * Used by calibration, by tests, and by the sailing master (polars for choosing tacking angles).
 */
import * as Maths from "../core/maths.ts";
import { toRad } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { knots, toKnots } from "../core/units.ts";
import { stepShip } from "../sailing/step.ts";
import { createShip } from "../ship/ship.ts";
import type { CrewSkill, ShipClass } from "../ship/types.ts";
import { probableWaveHeight } from "../weather/beaufort.ts";

export interface SteadyTrial {
  preset: string;
  /** True wind angle (deg); positive = wind on the starboard side. */
  twa: number;
  windKn: number;
  /** Wave height (m); defaults to the Beaufort table's probable height for the wind. */
  waveHeight?: number;
  seconds?: number;
  initialKn?: number;
  crew?: CrewSkill;
}

export interface SteadyResult {
  twa: number;
  speedKn: number;
  leewayDeg: number;
  heelDeg: number;
  awa: number;
  maxStress: number;
  /** Peak stress ratio per spar section over the averaging window. */
  sectionStress: Record<string, number>;
}

const DT = 0.5;

/** Hold a heading (no yaw) with the yards trimmed for best drive, and average once steady. */
export function measureSteady(cls: ShipClass, trial: SteadyTrial): SteadyResult {
  const ship = createShip(cls, { name: "trial", preset: trial.preset, speed: knots(trial.initialKn ?? 6), ...(trial.crew ? { crew: trial.crew } : {}) });
  const env = {
    wind: { dir: trial.twa, speed: knots(trial.windKn) },
    waveHeight: trial.waveHeight ?? probableWaveHeight(trial.windKn),
    current: { east: 0, north: 0 },
  };
  const rng = new Rng(1);
  const seconds = trial.seconds ?? 900;
  const avgFrom = seconds - 120;
  let n = 0, speed = 0, lee = 0, heel = 0, awa = 0, stress = 0;
  const sections: Record<string, number> = {};
  for (let t = 0; t < seconds; t += DT) {
    const tel = stepShip(ship, cls, env, DT, rng);
    ship.heading = 0;
    ship.r = 0;
    ship.seaYawAmp = 0;
    if (t >= avgFrom) {
      n++;
      speed += tel.speedKn;
      lee += tel.leewayDeg;
      heel += Math.abs(tel.heelDeg);
      awa += Math.abs(tel.awa);
      for (const [id, s] of Object.entries(tel.sectionStress)) {
        sections[id] = Math.max(sections[id] ?? 0, s);
        stress = Math.max(stress, s);
      }
    }
  }
  return { twa: trial.twa, speedKn: speed / n, leewayDeg: lee / n, heelDeg: heel / n, awa: awa / n, maxStress: stress, sectionStress: sections };
}

/** Her speed has stopped changing when a step changes it by less than this (m/s), ahead and sideways, ten steps running. */
const STILL = 1e-6;
/** The most a step's change of speed is multiplied by while she settles. */
const MOST_FACTOR = 64;
/** The most steps she may take to come still, where the caller names no other: five minutes of sailing. */
const MOST_STEPS = 600;
/** Once still, her speed and strain are read over this many steps in true time. */
const READ_STEPS = 40;

/**
 * A plan's steady speed and strain on one point of sail, found by fast-forward (T173 part 3; measured in
 * docs/review/performance-survey.md, "The prototypes"). In light airs a ship comes to her steady speed so slowly that
 * `measureSteady` must sail her for two hours. This trial instead multiplies each step's change of her speed, ahead
 * and sideways, by a factor: it grows by half every eight steps while the changes keep their sign, and halves when
 * one reverses (she has overshot). So she arrives where the slow trial would in a twentieth of the steps or fewer.
 * When a step no longer changes her speed she is still, and she is then read in true time, with no factor.
 *
 * Null when she has not come still in `mostSteps` (her braces hunting between two settings, or her speed swinging
 * about nothing): the caller measures her the slow way. Where a ship has two steady speeds (running nearly dead
 * before the wind, her yards may settle either goose-winged or not), this trial and the slow one can each find a
 * different one; both are true of her.
 */
export function measureSettled(cls: ShipClass, trial: { preset: string; twa: number; windKn: number; initialKn: number; mostSteps?: number }): { speedKn: number; maxStress: number; steps: number } | null {
  const ship = createShip(cls, { name: "trial", preset: trial.preset, speed: knots(trial.initialKn) });
  const env = { wind: { dir: trial.twa, speed: knots(trial.windKn) }, waveHeight: probableWaveHeight(trial.windKn), current: { east: 0, north: 0 } };
  const rng = new Rng(1), most = trial.mostSteps ?? MOST_STEPS;
  let steps = 0, factor = 4, lastDu = 0, lastDv = 0;
  const step = () => {
    const tel = stepShip(ship, cls, env, DT, rng);
    ship.heading = 0;
    ship.r = 0;
    ship.seaYawAmp = 0;
    steps++;
    return tel;
  };
  for (let round = 0; round < 4; round++) {
    let still = 0;
    while (steps < most && still < 10) {
      const u0 = ship.u, v0 = ship.v;
      step();
      const du = ship.u - u0, dv = ship.v - v0;
      if (Math.abs(du) < STILL && Math.abs(dv) < STILL) { still++; continue; }
      still = 0;
      if (du * lastDu < 0 || dv * lastDv < 0) factor = Math.max(1, factor / 2);
      else if (steps % 8 === 0) factor = Math.min(MOST_FACTOR, factor * 1.5);
      ship.u = u0 + factor * du;
      ship.v = v0 + factor * dv;
      lastDu = du;
      lastDv = dv;
    }
    // Read in true time. If she drifted while she was read, she was not settled: settle again, with no factor.
    const before = ship.u;
    let speed = 0, stress = 0;
    for (let i = 0; i < READ_STEPS; i++) {
      const tel = step();
      speed += tel.speedKn;
      for (const x of Object.values(tel.sectionStress)) stress = Math.max(stress, x);
    }
    if (still >= 10 && Math.abs(toKnots(ship.u - before)) < 0.001) return { speedKn: speed / READ_STEPS, maxStress: stress, steps };
    if (steps >= most) break;
    factor = 1;
  }
  return null;
}

export function measurePolar(
  cls: ShipClass,
  opts: { windKn: number; preset: string; twas: number[]; waveHeight?: number; crew?: CrewSkill },
): SteadyResult[] {
  return opts.twas.map((twa) =>
    measureSteady(cls, {
      preset: opts.preset, twa, windKn: opts.windKn,
      ...(opts.waveHeight === undefined ? {} : { waveHeight: opts.waveHeight }),
      ...(opts.crew ? { crew: opts.crew } : {}),
    }),
  );
}

/** Best course for making ground to windward: maximises speed·cos(twa + leeway). */
export function bestUpwind(rows: SteadyResult[]): { twa: number; madeGoodAngle: number; vmgKn: number; speedKn: number } {
  let best = { twa: 0, madeGoodAngle: 0, vmgKn: -Infinity, speedKn: 0 };
  for (const r of rows) {
    const made = Math.abs(r.twa) + r.leewayDeg;
    const vmg = r.speedKn * Maths.cos(toRad(made));
    if (vmg > best.vmgKn) best = { twa: Math.abs(r.twa), madeGoodAngle: made, vmgKn: vmg, speedKn: r.speedKn };
  }
  return best;
}

export { toKnots };
