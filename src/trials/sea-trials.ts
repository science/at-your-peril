/**
 * Sea trials: measure the running simulation the way a ship's performance was measured at sea.
 * Used by calibration, by tests, and by the sailing master (polars for choosing tacking angles).
 */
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
    const vmg = r.speedKn * Math.cos(toRad(made));
    if (vmg > best.vmgKn) best = { twa: Math.abs(r.twa), madeGoodAngle: made, vmgKn: vmg, speedKn: r.speedKn };
  }
  return best;
}

export { toKnots };
