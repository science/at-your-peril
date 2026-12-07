/**
 * Laying a gun (docs/design/gunnery.md, model 3; D4).
 *
 * - **The range** is the one the gun's captain judges, with an error that grows with the range and
 *   shrinks with his crew's skill (ESTIMATES: about 15% at a thousand metres for an average crew).
 * - **The elevation** is the range table's for that range (what a gunner of the period had), and for
 *   her rigging a little more: the angle up to about 12 m above the water (ESTIMATE).
 * - **The heel** tilts the gun with the deck. The carriage makes it up, but only so far: about 9
 *   degrees up and 4 down (`GunKind.elevation`). The low side, heeled toward the water, cannot reach a
 *   far target ("short"); the high side, heeled up, cannot be depressed onto a close one ("over").
 * - **The moment** is chosen in the roll; he fires early or late by a fraction of a second (ESTIMATE:
 *   0.6 s for an average crew, by the drill's pace).
 */
import { gunnersElevation } from "../ballistics/table.ts";
import type { GunKind, ShotKind } from "../ship/guns.ts";
import { drillPace } from "./gun-drill.ts";

export type Aim = "hull" | "rigging";

/** The height above the water aimed at for her rigging (m, ESTIMATE). */
export const RIG_AIM_M = 12;
/**
 * The height aimed at with grape or canister for her hull (m, ESTIMATE): her upper works and the
 * men behind them. Round shot for the hull is laid between wind and water, at her waterline.
 */
export const DECK_AIM_M = 2.5;

export interface Lay {
  /** The elevation to the horizon he wants (deg). */
  wanted: number;
  /** The gun's elevation on its carriage, within its limits (deg). */
  carriage: number;
  /** Its elevation to the horizon with the deck as it lies, before the roll (deg). */
  elevation: number;
  /** The carriage could not give what he wanted: the shot falls short, or flies over. */
  laid: "short" | "over" | null;
}

/**
 * Lay a gun for a range: `tilt` is how far its side of the deck is raised by the heel (deg; minus for
 * the low side), `height` the gun's height above the water (m).
 */
export function lay(kind: GunKind, shot: ShotKind, range: number, tilt: number, height: number, aim: Aim): Lay {
  const above = aim === "rigging" ? RIG_AIM_M : shot === "grape" || shot === "canister" ? DECK_AIM_M : 0;
  const wanted = gunnersElevation(kind, shot, range, height) + (Math.atan(above / range) * 180) / Math.PI;
  const raw = wanted - tilt;
  const carriage = Math.min(kind.elevation.up, Math.max(-kind.elevation.down, raw));
  return { wanted, carriage, elevation: carriage + tilt, laid: raw > kind.elevation.up ? "short" : raw < -kind.elevation.down ? "over" : null };
}

/** The range he judges for a true `range` (m), `normal` a standard normal draw. */
export function judgedRange(range: number, skill: number, normal: number): number {
  const sigma = (0.05 + (0.1 * range) / 1000) * drillPace(skill);
  return Math.max(10, range * (1 + sigma * normal));
}

/** The spread of his moment of firing about the one he meant (s). */
export function firingLag(skill: number): number {
  return 0.6 * drillPace(skill);
}
