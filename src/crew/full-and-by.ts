/**
 * Full and by with braces cut (T128, part 2; the user's UAT, 2026-12-19).
 *
 * "Full and by" is steered by the square sails: as close to the wind as she will lie with them full. A mast whose braces
 * are cut (`ship.fouled`, rulings.ts) cannot have its yards braced up: they hold as they were. Squared for a reach and
 * held 56° off the wind, they lie hard aback; the sails abaft them drive her up into the wind, the helm goes hard
 * a-weather, and she gripes up until she has lost her way (the brig did, from 59° to 32° off it, and went astern).
 *
 * So, while a mast's braces are cut, she lies no nearer the wind than where its yards still draw: where its sails give
 * at least DRAWS of the drive they would braced as the wind asks (`bestBrace`), at the apparent wind of that course and
 * her present way. Only the square yards are read: a fore-and-aft sail held by a cut sheet lifts rather than lies
 * aback, and the helmsman does not steer by it.
 */
import { norm180 } from "../core/angles.ts";
import { apparentWind } from "../sailing/apparent.ts";
import type { Env } from "../sailing/step.ts";
import { bestBrace, driveFactor, GROUP_KIND } from "../sailing/trim.ts";
import { isSet } from "../ship/ship.ts";
import { TRIM_GROUPS, type ShipClass, type ShipState, type TrimGroupId } from "../ship/types.ts";

/** The share of its best drive a mast's sails must give, at the yards' cut brace, for her to be full there (ESTIMATE). */
export const DRAWS = 0.5;
/** The furthest off the wind she is held for it (degrees): beyond, she runs, and full and by means nothing. */
const MOST_OFF = 150;

/** What holds her off the wind full and by: the closest she lies (true wind angle, degrees, unsigned) and the masts whose cut braces hold her there. */
export interface HeldOff {
  twa: number;
  groups: TrimGroupId[];
}

/**
 * How close she lies full and by on the tack `side` (+1 the wind on her starboard side) with every square yard full,
 * her cut braces holding their yards as they are; null when none of the cut yards keeps her further off than `close`.
 */
export function heldOff(cls: ShipClass, ship: ShipState, env: Env, side: 1 | -1, close: number): HeldOff | null {
  const groups = TRIM_GROUPS.filter((g) => ship.fouled?.[g] && GROUP_KIND[g] === "square"
    && cls.sails.some((s) => s.trim === g && isSet(ship.sails[s.id]!)));
  if (!groups.length) return null;
  const table = cls.rig.cnSquare;
  const motion = { ...ship, u: Math.max(0, ship.u), v: 0 };
  const full = (twa: number, g: TrimGroupId): boolean => {
    const awa = apparentWind({ ...motion, heading: env.wind.dir - side * twa }, env.wind, env.current).awa;
    const best = driveFactor(table, bestBrace(cls.rig, "square", awa, ship.trim[g].brace), awa);
    // Where no brace would make them draw (the apparent wind ahead, in a lull with way on her), they are not full.
    return best > 0 && driveFactor(table, ship.trim[g].brace, awa) >= DRAWS * best;
  };
  const from = Math.ceil(close);
  if (groups.every((g) => full(from, g))) return null;
  for (let twa = from + 1; twa <= MOST_OFF; twa++) {
    if (groups.every((g) => full(twa, g))) return { twa, groups: groups.filter((g) => !full(from, g)) };
  }
  return { twa: MOST_OFF, groups };
}

/** The tack she is on by a helm order's wind angle (+1 the wind on her starboard side). */
export const sideOf = (twa: number): 1 | -1 => (norm180(twa) >= 0 ? 1 : -1);
