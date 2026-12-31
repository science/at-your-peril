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
 * - **The spread** of a shot about its line and elevation (`shotSpread`, D6) is partly the gun's own,
 *   the ball loose in its bore and the powder varying (0.3 and 0.2 degrees), and partly his pointing,
 *   which drill narrows (0.4 and 0.22 degrees for an average crew, by the drill's pace): an average
 *   crew's whole spread is D5's 0.5 and 0.3; a crack crew's is less, a raw one's more (ESTIMATES).
 *   Close aboard, where his misjudged range hardly moves the shot, it is his pointing that counts.
 */
import * as Maths from "../core/maths.ts";
import { gunnersElevation, gunnersGraze } from "../ballistics/table.ts";
import type { GunKind, ShotKind } from "../ship/guns.ts";
import { drillPace } from "./gun-drill.ts";

/** Her hull at the waterline, her rigging, or her decks: laid level at her bulwarks, where her people are. */
export type Aim = "hull" | "rigging" | "decks";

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
/** How high above the water the point aimed at is (m): her rigging; her decks, or grape and canister at her hull, her upper works; else her waterline. */
export function aimHeight(aim: Aim, shot: ShotKind): number {
  return aim === "rigging" ? RIG_AIM_M : aim === "decks" || shot === "grape" || shot === "canister" ? DECK_AIM_M : 0;
}

/** The spread of a shot about its line and elevation (deg): the gun's own and his pointing, which drill narrows. */
export function shotSpread(skill: number): { line: number; elevation: number } {
  const pace = drillPace(skill);
  return { line: Maths.hypot(0.3, 0.4 * pace), elevation: Maths.hypot(0.2, 0.2236 * pace) };
}

/** The spread of the range he judges about the true `range` (m): `judgedRange` with a draw of one. */
export function judgingSpread(range: number, skill: number): number {
  return (0.05 + (0.1 * range) / 1000) * drillPace(skill) * range;
}

/**
 * The spread of a shot's fall along the line about where it was laid for (m), from its spread in
 * elevation: how far the graze moves for a degree, about the elevation for `range`. For the middle of
 * `n` shots' falls, less: the median's spread, 1.25 / sqrt(n) of one shot's.
 */
export function fallScatter(kind: GunKind, shot: ShotKind, range: number, height: number, skill: number, n = 1): number {
  const e = gunnersElevation(kind, shot, range, height);
  const perDegree = (gunnersGraze(kind, shot, e + 0.25, height) - gunnersGraze(kind, shot, e - 0.25, height)) / 0.5;
  return shotSpread(skill).elevation * Math.abs(perDegree) * (n > 1 ? 1.25 / Math.sqrt(n) : 1);
}

/**
 * How much of a miss he takes out of his estimate for the next round (fall-of-shot.md, F3; weighed by
 * the range in D6), having corrected from `seen` falls already. `judging` is the spread of his first
 * judgement of the range (m) and `scatter` the spread of a fall along the line from the shot's own
 * errors (m, less for the middle of a broadside's): he weighs one against the other, as a running
 * average weighs a reading by how much it can be trusted. Far off, where he may misjudge the range by
 * a hundred metres, he takes most of the first miss; close aboard, where one shot's own scatter is more
 * than his error, little. A crack crew weighs it rightly; a raw one takes 40% of that (ESTIMATE). Then
 * less with each fall, as a running average does, so as not to chase each shot's own errors; never less
 * than 0.15, or than he took at first, so that he follows a bearing that changes as she crosses.
 */
export function correctionShare(skill: number, seen: number, judging: number, scatter: number): number {
  const s = Math.min(1, Math.max(0, skill));
  const weight = (judging * judging) / Math.max(1e-9, judging * judging + scatter * scatter);
  const first = weight * (0.4 + 0.6 * s);
  return Math.max(Math.min(0.15, first), first / (1 + seen * first));
}

/**
 * How he judges a miss by eye (fall-of-shot.md, F3): along the line within 15% of the miss and 5 m,
 * across it within a tenth of a degree, both wider for a less drilled crew (ESTIMATES). `n1`, `n2` are
 * standard normal draws.
 */
export function judgedMiss(along: number, across: number, skill: number, n1: number, n2: number): { along: number; across: number } {
  const pace = drillPace(skill);
  return { along: along + pace * (0.15 * Math.abs(along) + 5) * n1, across: across + pace * 0.1 * n2 };
}

/** `above` is the height of the point aimed at, when it is not the aim's own (the canvas of a mark). */
export function lay(kind: GunKind, shot: ShotKind, range: number, tilt: number, height: number, aim: Aim, above = aimHeight(aim, shot)): Lay {
  const wanted = gunnersElevation(kind, shot, range, height) + (Maths.atan(above / range) * 180) / Math.PI;
  const raw = wanted - tilt;
  const carriage = Math.min(kind.elevation.up, Math.max(-kind.elevation.down, raw));
  return { wanted, carriage, elevation: carriage + tilt, laid: raw > kind.elevation.up ? "short" : raw < -kind.elevation.down ? "over" : null };
}

/** The range he judges for a true `range` (m), `normal` a standard normal draw. */
export function judgedRange(range: number, skill: number, normal: number): number {
  return Math.max(10, range + judgingSpread(range, skill) * normal);
}

/** The spread of his moment of firing about the one he meant (s). */
export function firingLag(skill: number): number {
  return 0.6 * drillPace(skill);
}
