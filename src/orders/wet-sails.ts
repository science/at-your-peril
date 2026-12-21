/**
 * The sails wetted for action (T137, Q8; the user's interview, 2026-12-20: "it would be done at quarters, and presumably
 * on a well-run ship the sails would be re-wetted").
 *
 * Clearing for action, the sail trimmers hoist buckets to the tops and wet the sails, so that the guns' flash and their
 * burning wads are less likely to set a course alight (fire.ts, COURSE_FIRE_PER_GUN). The canvas dries; while she stays at
 * quarters they wet it again about every half hour, and the second lieutenant says so (the officer of the watch's voice
 * at quarters; the game does not yet know which ships carry a second lieutenant). The French do the same by their
 * routines. The captain may order it at any time: "wet the sails".
 *
 * Roadmap, not built: on a poorly run ship (low morale or skill) the wetting again slips unless the captain orders it
 * (docs/design/roadmap.md).
 */
import { clearedForAction } from "./quarters.ts";
import type { GameEvent, Vessel, World } from "./world.ts";

/** Wet, a course is this share as likely to take fire from a gun fired close by. ESTIMATE (the coordinator's default). */
export const WET_FIRE_FACTOR = 0.25;
/** Wetted, the canvas is dry again after this long (s). ESTIMATE: forty minutes in a working breeze. */
export const DRY_S = 2400;
/** At quarters, wetted again this long after the last (s): about every half hour (the user). */
export const REWET_S = 1800;

/** The sails wetted now: by the clearing for action, the routine at quarters, or the captain's order. */
export function wetSails(world: World, v: Vessel): void {
  v.sailsWetAt = world.t;
}

/** Whether her sails are wet still. */
export function sailsWet(world: World, v: Vessel): boolean {
  return v.sailsWetAt !== undefined && world.t - v.sailsWetAt < DRY_S;
}

/**
 * One step of the routine at quarters: cleared for action, the sails wetted REWET_S ago or more, they are wetted again.
 * Each ship's is told to her own (world.ts): ours to the captain.
 */
export function stepWetting(world: World, v: Vessel): GameEvent[] {
  if (!clearedForAction(world, v) || v.sailsWetAt === undefined || world.t - v.sailsWetAt < REWET_S) return [];
  wetSails(world, v);
  return [{ t: world.t, type: "SailsWetted", significance: 1, data: { again: true } }];
}
