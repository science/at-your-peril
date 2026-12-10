/**
 * Shared scenario fixtures for crew tests: a frigate sailing steadily close-hauled, and a loop
 * that runs wind, helmsman, manoeuvre and ship together.
 */
import { Rng } from "../../src/core/rng.ts";
import { knots } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipClass, ShipState } from "../../src/ship/types.ts";
import { stepShip, type Env, type Telemetry } from "../../src/sailing/step.ts";
import { createWind, currentWind, stepWind, type WindState } from "../../src/weather/wind.ts";
import { probableWaveHeight } from "../../src/weather/beaufort.ts";
import { createHelm, steer, type HelmState } from "../../src/crew/helmsman.ts";
import { stepManoeuvre, type ManoeuvreState } from "../../src/crew/manoeuvres.ts";
import type { CrewEvent } from "../../src/crew/events.ts";

export const DT = 0.5;
/** Apollo's best course to windward in force 5 (from the polar, see npm run trials). */
export const CLOSE_HAULED = 61.875;

/** The cutter's close-hauled course: five and a half points off the wind (ships-boats.md). */
export const BOAT_CLOSE_HAULED = 62;

export interface Scenario {
  /** Her class; left out, the Apollo. */
  cls?: ShipClass;
  ship: ShipState;
  helm: HelmState;
  wind: WindState;
  waveHeight: number;
  rng: Rng;
  t: number;
}

/**
 * A frigate close-hauled on the starboard tack (wind from 067½°, heading north), settled for
 * three minutes under the helmsman. Gusts and veering on unless `steadyWind`. Another class if `cls`.
 */
export function closeHauled(opts: { preset: string; windKn: number; waveHeight?: number; seed?: number; steadyWind?: boolean; training?: number; cls?: ShipClass }): Scenario {
  const ship = createShip(opts.cls ?? APOLLO, { name: "Test", preset: opts.preset, heading: 0, speed: knots(5) });
  if (opts.training !== undefined) ship.crew = { ...ship.crew, training: opts.training };
  const wind = createWind({ dirFrom: CLOSE_HAULED, speed: knots(opts.windKn) },
    opts.steadyWind ? { gustFraction: 0, gustTau: 25, veerSd: 0, veerTau: 900 } : undefined);
  const s: Scenario = {
    ...(opts.cls ? { cls: opts.cls } : {}), ship, wind, helm: createHelm({ kind: "wind", twa: CLOSE_HAULED }),
    waveHeight: opts.waveHeight ?? probableWaveHeight(opts.windKn), rng: new Rng(opts.seed ?? 1), t: 0,
  };
  runScenario(s, 180);
  return s;
}

/**
 * The milestone 1 demo's state after the gale (docs/design/out-of-irons.md): a frigate close-hauled
 * under topsails with her fore topsail and jib split, in a light air and the swell the gale left,
 * settled for four minutes more. She has under a knot of way, and a tack misses stays.
 */
export function crippled(opts: { seed?: number } = {}): Scenario {
  const s = closeHauled({ preset: "topsails", windKn: 7, waveHeight: 2.6, seed: opts.seed });
  for (const id of ["fore-topsail", "jib"]) {
    s.ship.sails[id]!.split = true;
    s.ship.sails[id]!.stage = "furled";
  }
  runScenario(s, 240);
  return s;
}

/**
 * A cutter close-hauled on the starboard tack (wind from 062°, heading north) under a sail plan,
 * settled for a minute under her coxswain. Steady wind unless `gusts`.
 */
export function boatCloseHauled(opts: { preset?: string; windKn: number; waveHeight?: number; seed?: number; gusts?: boolean; training?: number }): Scenario {
  const ship = createShip(CUTTER, { name: "Cutter", preset: opts.preset ?? "both lugs", heading: 0, speed: knots(3) });
  if (opts.training !== undefined) ship.crew = { ...ship.crew, training: opts.training };
  const wind = createWind({ dirFrom: BOAT_CLOSE_HAULED, speed: knots(opts.windKn) },
    opts.gusts ? undefined : { gustFraction: 0, gustTau: 25, veerSd: 0, veerTau: 900 });
  const s: Scenario = {
    cls: CUTTER, ship, wind, helm: createHelm({ kind: "wind", twa: BOAT_CLOSE_HAULED }),
    waveHeight: opts.waveHeight ?? probableWaveHeight(opts.windKn), rng: new Rng(opts.seed ?? 1), t: 0,
  };
  runScenario(s, 60);
  return s;
}

export function envOf(s: Scenario): Env {
  return { wind: currentWind(s.wind), waveHeight: s.waveHeight, current: { east: 0, north: 0 } };
}

/** Advance the scenario; stops early when `until` returns true. Returns events and last telemetry. */
export function runScenario(
  s: Scenario, seconds: number,
  opts: { manoeuvre?: ManoeuvreState; until?: (events: CrewEvent[]) => boolean } = {},
): { events: CrewEvent[]; tel: Telemetry; elapsed: number } {
  const events: CrewEvent[] = [];
  let tel!: Telemetry;
  const start = s.t;
  for (const end = s.t + seconds; s.t < end; s.t += DT) {
    stepWind(s.wind, s.t, DT, s.rng);
    const e = envOf(s);
    if (opts.manoeuvre) events.push(...stepManoeuvre(opts.manoeuvre, s.ship, s.helm, e, DT, s.cls ?? APOLLO));
    steer(s.helm, s.ship, e, DT, s.rng);
    tel = stepShip(s.ship, s.cls ?? APOLLO, e, DT, s.rng);
    if (opts.until?.(events)) { s.t += DT; break; }
  }
  return { events, tel, elapsed: s.t - start };
}
