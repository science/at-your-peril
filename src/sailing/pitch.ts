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
import * as Maths from "../core/maths.ts";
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
  const endOn = Math.abs(Maths.cos(toRad(norm180(heading - seaFrom))));
  return Math.min(MAX_PITCH, slope * cut * (ABEAM + (1 - ABEAM) * endOn));
}

/** The encounter period is held to at most this many times the sea's own: riding nearly with a following wave. */
const MOST_ENCOUNTER = 4;

/**
 * The period she meets the waves at (s) (the user, 2026-12-11): ω_e = |ω + ω²·V·cos μ / g|, with ω the sea's own
 * frequency, V her speed through the water ahead, and μ the angle from where the sea comes to her heading (0 head
 * to it). Head to the sea she meets them faster; running before it, slower, at most four times the sea's period.
 */
export function encounterPeriod(seaPeriod: number, speed: number, heading: number, seaFrom: number): number {
  const w = (2 * Math.PI) / seaPeriod;
  const we = Math.abs(w + (w * w * speed * Maths.cos(toRad(norm180(heading - seaFrom)))) / G);
  return Math.min(MOST_ENCOUNTER * seaPeriod, (2 * Math.PI) / Math.max(we, 1e-9));
}

/**
 * Where her pitch stands now, kept from step to step (`ShipState.pitchClock`): its phase at `t` and the frequency
 * she meets the waves at. Her way changes the frequency; the phase goes on from where it was, so the pitch never
 * jumps. Called once a step by the world, with the world's time.
 */
export function advancePitch(t: number, cls: ShipClass, ship: ShipState, env: Env, id: string): void {
  const w = (2 * Math.PI) / encounterPeriod(seaYawSpectrum(env.waveHeight).period, ship.u, ship.heading, env.wind.dir);
  const c = ship.pitchClock;
  const phase = c ? c.phase + c.w * (t - c.t) : w * t + phases(`${id}/pitch`)[0];
  ship.pitchClock = { t, phase: phase % (2 * Math.PI), w };
  void cls;
}

/** Her pitch at time `t` (s). `id` fixes where in her pitch she is, so each ship pitches in her own time. */
export function pitchAt(t: number, cls: ShipClass, ship: ShipState, env: Env, id: string): Pitch {
  const sea = seaYawSpectrum(env.waveHeight).period;
  const a0 = pitchAmplitude(env.waveHeight, ship.heading, env.wind.dir, cls);
  const [p1, p2] = phases(`${id}/pitch`);
  // At the encounter period, from the phase kept on her (or, before it is kept, as a ship lying still).
  const c = ship.pitchClock;
  const w = c ? c.w : (2 * Math.PI) / sea, phase = c ? c.phase + c.w * (t - c.t) : w * t + p1;
  const period = (2 * Math.PI) / w;
  if (a0 === 0) return { angle: 0, rate: 0, amplitude: 0, period };
  const wm = (2 * Math.PI) / sea / WANDER_PITCHES;
  const env1 = 1 - WANDER + WANDER * Maths.sin(wm * t + p2);
  const dEnv = WANDER * wm * Maths.cos(wm * t + p2);
  const s = Maths.sin(phase), co = Maths.cos(phase);
  return { angle: a0 * env1 * s, rate: a0 * (dEnv * s + env1 * w * co), amplitude: a0 * env1, period };
}

/** Pitching in a head sea costs this share of her sails' drive for each degree she pitches either way, at most the most (ESTIMATES). */
const DRIVE_PER_DEGREE = 0.015;
const MOST_DRIVE_LOST = 0.08;

/**
 * The share of her sails' drive pitching shakes out of them (the user, 2026-12-11): head to the sea, as her masts
 * swing fore and aft; nothing with the sea abeam or abaft.
 */
export function pitchDriveLoss(cls: ShipClass, ship: ShipState, env: Env): number {
  const head = Maths.cos(toRad(norm180(ship.heading - env.wind.dir)));
  if (head <= 1e-9 || env.waveHeight <= 0) return 0;
  return Math.min(MOST_DRIVE_LOST, DRIVE_PER_DEGREE * pitchAmplitude(env.waveHeight, ship.heading, env.wind.dir, cls) * head);
}
