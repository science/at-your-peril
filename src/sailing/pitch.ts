/**
 * The pitch (docs/design/pitch.md): the ship's bow rising and falling as she meets the sea, which a
 * chase gun, pointing along her, must be laid on as a broadside gun is laid on the roll.
 *
 * - **Her period is the sea's:** a ship pitches at the period she meets the waves, her pitch heavily
 *   damped, unlike her roll. The game's one sea period is the one that knocks her head about
 *   (`seaYawSpectrum`). How fast she runs into or away from the waves is left out.
 * - **How far she pitches** is the waves' steepest slope, π·H/λ with λ = g·T²/2π the deep-water
 *   wave length, cut down by min(1, λ / (1.5·L)) for a ship longer than the wave (L her waterline
 *   length): a boat rides the slope, a frigate spans crest and trough. Most head or stern to the sea,
 *   a third of it with the sea on the beam; never more than 12° either way (ESTIMATES).
 * - **It wanders,** growing and dying away over some seven pitches, as the roll does.
 *
 * A pure function of the time, the ship and the sea, with a phase fixed by her id (and none shared
 * with her roll). It keeps no state and draws on no chance; the sailing forces do not feel it (the
 * hull's added resistance in a head sea stands for what pitching costs her).
 */
import { norm180, toRad } from "../core/angles.ts";
import { G } from "../core/units.ts";
import { seaYawSpectrum } from "../sea/effects.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { phases } from "./roll.ts";
import type { Env } from "./step.ts";

/** The most she pitches either way (deg): ESTIMATE. */
export const MAX_PITCH = 12;
/** The part of the head-sea pitch she still has with the sea on the beam (ESTIMATE). */
const ABEAM = 1 / 3;
/** A ship longer than this share of the wave's length pitches less than its slope (ESTIMATE). */
const SPAN = 1.5;
/** The swing's growing and dying away: its period in pitches, and how much of it comes and goes. */
const WANDER_PITCHES = 7.1;
const WANDER = 0.25;

export interface Pitch {
  /** Her pitch (deg, + bow up): 0 in a smooth sea. */
  angle: number;
  /** How fast it is changing (deg/s, + bow rising). */
  rate: number;
  /** How far she is pitching either way just now (deg), and the period (s). */
  amplitude: number;
  period: number;
}

/** How far she pitches either way in this sea, on this heading, before its wandering (deg). */
export function pitchAmplitude(waveHeight: number, heading: number, seaFrom: number, cls: ShipClass): number {
  if (waveHeight <= 0) return 0;
  const T = seaYawSpectrum(waveHeight).period;
  const length = (G * T * T) / (2 * Math.PI);
  const slope = (Math.PI * waveHeight / length) * (180 / Math.PI);
  const cut = Math.min(1, length / (SPAN * cls.hull.lwl));
  const endOn = Math.abs(Math.cos(toRad(norm180(heading - seaFrom))));
  return Math.min(MAX_PITCH, slope * cut * (ABEAM + (1 - ABEAM) * endOn));
}

/** Her pitch at time `t` (s). `id` fixes where in her pitch she is, so each ship pitches in her own time. */
export function pitchAt(t: number, cls: ShipClass, ship: ShipState, env: Env, id: string): Pitch {
  const period = seaYawSpectrum(env.waveHeight).period;
  const a0 = pitchAmplitude(env.waveHeight, ship.heading, env.wind.dir, cls);
  if (a0 === 0) return { angle: 0, rate: 0, amplitude: 0, period };
  const [p1, p2] = phases(`${id}/pitch`);
  const w = (2 * Math.PI) / period, wm = w / WANDER_PITCHES;
  const env1 = 1 - WANDER + WANDER * Math.sin(wm * t + p2);
  const dEnv = WANDER * wm * Math.cos(wm * t + p2);
  const s = Math.sin(w * t + p1), c = Math.cos(w * t + p1);
  return { angle: a0 * env1 * s, rate: a0 * (dEnv * s + env1 * w * c), amplitude: a0 * env1, period };
}
