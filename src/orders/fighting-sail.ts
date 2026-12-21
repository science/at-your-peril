/**
 * Fighting sail (T125, the user, 2026-12-19; docs/references/fighting-sail.md): for action a square-rigged ship hauls up
 * her courses and takes in her topgallants, fighting under topsails, jib and spanker. The courses, lowest, catch fire
 * from the guns' flash and burning wads, hide the view and want men; Falconer's "the avoiding of fire which might light
 * in them". A brig, whose boom mainsail is her main lower sail, hauls up only her fore course; a lugger keeps her lugs.
 */
import type { ShipClass } from "../ship/types.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";

/** Within this of an armed enemy, closing, the courses come up ("as they near gun range"; ESTIMATE, a mile). */
export const FIGHTING_SAIL_RANGE = NAUTICAL_MILE;

/**
 * Asked to haul up the courses and given no answer (T137, Q6, the user's interview, 2026-12-20): after this long (s),
 * with the enemy closing inside HALF_MILE, the master does it himself and says so.
 */
export const FIGHTING_SAIL_WAIT = 120;
export const HALF_MILE = NAUTICAL_MILE / 2;
/** Within this she is "close aboard" in the master's words, not "within a mile" (T147; ESTIMATE, two cables). */
export const CLOSE_ABOARD = 2 * CABLE;

/** Light airs (Beaufort force 1, kn): the courses are kept set, for she wants all the way she can get (Rivoli, 1812). */
export const LIGHT_AIRS_KN = 3;

/** The courses she hauls up for action: a ship's two, a brig's fore course; none for a vessel with no courses. */
export function fightingCourses(cls: ShipClass): string[] {
  const brig = cls.sails.some((s) => s.id === "spanker" && s.mast === "main");
  return (brig ? ["fore-course"] : ["fore-course", "main-course"]).filter((id) => cls.sails.some((s) => s.id === id));
}
