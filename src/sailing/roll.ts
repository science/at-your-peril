/**
 * The roll (docs/design/gunnery.md, model 3): the ship swinging about her heel in a seaway, which
 * the gunners must wait for and time their fire by.
 *
 * - **Her period** is her own, from her beam and her metacentric height: T = 2π·k / √(g·GM), with the
 *   radius of gyration in roll k taken as 0.35 of the beam. The Apollo comes to about 8 s, as Douglas's
 *   ship "rolling eight degrees, performing each roll in about four seconds" (docs/references/
 *   gunnery.md, addendum section 5). In an irregular sea a ship rolls mostly at her own period.
 * - **How far she rolls** grows with the waves' height, most with the sea on the beam and least head
 *   or stern to it. The sea runs from the wind's direction, as the hull's added resistance takes it.
 *   About 2½ degrees either way for each metre of sea on the beam, never more than 20: a frigate's
 *   few degrees in a moderate sea, Douglas's eight in action (estimates; no period table of roll by
 *   sea was found).
 * - **It wanders:** the swing grows and dies away over some ten rolls, as a real sea's does.
 *
 * It is a pure function of the time, the ship and the sea, with a phase fixed by her id. It keeps no
 * state and draws on no chance, so it changes nothing that was before it: the sailing forces do not
 * feel it (decision log, 2026-12-06).
 */
import * as Maths from "../core/maths.ts";
import { norm180, toRad } from "../core/angles.ts";
import { G } from "../core/units.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import type { Env } from "./step.ts";

/** Radius of gyration in roll, as a fraction of the beam (a modern rule of thumb, 0.35 to 0.40). */
const ROLL_GYRATION = 0.35;
/** Degrees of roll either way for each metre of sea, with it on the beam (estimate). */
const ROLL_PER_METRE = 2.5;
/** The most she rolls either way (deg). */
const MAX_ROLL = 20;
/** The part of the beam-sea roll she still has head or stern to the sea. */
const END_ON = 0.3;
/** The swing's growing and dying away: its period in rolls, and how much of it comes and goes. */
const WANDER_ROLLS = 9.3;
const WANDER = 0.25;

export interface Roll {
  /** Her roll about her heel (deg, + to starboard): 0 in a smooth sea. */
  angle: number;
  /** How fast it is changing (deg/s, + rolling to starboard). */
  rate: number;
  /** Heel and roll together: how far her deck lies from level now (deg, + to starboard). */
  list: number;
  /** How far she is rolling either way just now (deg), and her period (s). */
  amplitude: number;
  period: number;
}

/** Her own period of roll (s). */
export function rollPeriod(cls: ShipClass): number {
  const k = ROLL_GYRATION * cls.hull.beam;
  return (2 * Math.PI * k) / Math.sqrt(G * cls.hull.gm);
}

/** How far she rolls either way in this sea, on this heading, before its wandering (deg). */
export function rollAmplitude(waveHeight: number, heading: number, seaFrom: number): number {
  if (waveHeight <= 0) return 0;
  const across = Math.abs(Maths.sin(toRad(norm180(heading - seaFrom))));
  return Math.min(MAX_ROLL, ROLL_PER_METRE * waveHeight * (END_ON + (1 - END_ON) * across));
}

/** Her roll at time `t` (s). `id` fixes where in her swing she is, so each ship rolls in her own time. */
export function rollAt(t: number, cls: ShipClass, ship: ShipState, env: Env, id: string): Roll {
  const period = rollPeriod(cls);
  const a0 = rollAmplitude(env.waveHeight, ship.heading, env.wind.dir);
  if (a0 === 0) return { angle: 0, rate: 0, list: ship.heel, amplitude: 0, period };
  const [p1, p2] = phases(id);
  const w = (2 * Math.PI) / period, wm = w / WANDER_ROLLS;
  const env1 = 1 - WANDER + WANDER * Maths.sin(wm * t + p2);
  const dEnv = WANDER * wm * Maths.cos(wm * t + p2);
  const s = Maths.sin(w * t + p1), c = Maths.cos(w * t + p1);
  const angle = a0 * env1 * s;
  const rate = a0 * (dEnv * s + env1 * w * c);
  return { angle, rate, list: ship.heel + angle, amplitude: a0 * env1, period };
}

/** Two phases (rad) from a ship's id, so that no two ships roll together (and, salted, pitch together). */
export function phases(id: string): [number, number] {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  const a = (h >>> 0) / 4294967296;
  const b = (Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296;
  return [2 * Math.PI * a, 2 * Math.PI * b];
}
