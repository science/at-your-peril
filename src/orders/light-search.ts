/**
 * Their light late, and the master already as near the land as he will lie (T224): the ship may be along the shore from
 * where he reckons her, for on a coast whose streams he had to find out for himself that is the way he is most in doubt.
 * The first lieutenant offers to stand along it and look: first against the stream as the master found it setting, which
 * was carrying her before he knew of it, then the other way, then farther each way, as far as his doubt goes.
 * Found in play: anchored two miles east of where he had her, she was told all night to stand in closer, and could not.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { offWords } from "./bearing-words.ts";
import { doubtOf, reckonedOf } from "./dead-reckoning.ts";
import { servicePlace, standInPoint } from "./level-orders.ts";
import { lastSeenLantern } from "./lanterns.ts";
import { setTowards } from "./tide-set.ts";
import type { World } from "./world.ts";
import type { Pt } from "../core/relative.ts";

/** Farther than this (m) from the place, "take us in" is to the place itself; nearer, half the distance left. */
export const STAND_IN_WHOLE = 2 * NAUTICAL_MILE;

/** Set off his place by the stream less than this (m), she gains nothing by standing in to it again: what the master lets her be set before he works her back (keep-off.ts), and a cable. */
const SET_BACK = 4 * CABLE;

/** Where he would lie, asked to stand in: at the place from beyond `STAND_IN_WHOLE`, half as near again from within it; null if that is no nearer than she is. */
export function nearerPoint(world: World, place: Pt): Pt | null {
  const at = reckonedOf(world), d = Maths.hypot(at.x - place.x, at.y - place.y), whole = d > STAND_IN_WHOLE, p = standInPoint(world, place, whole ? 0 : d / 2);
  return d - Maths.hypot(p.x - place.x, p.y - place.y) < (whole ? SET_BACK : CABLE) ? null : p;
}

/** Where he would look for it: points off the line out to sea from the cove (deg, to either side) and miles from it. From each the light shows two miles along the shore. */
const LOOKS = [{ deg: 45, nm: 2 }, { deg: 67.5, nm: 3.5 }] as const;
/** She has looked there, once by his reckoning she has been within this of it along the shore (m). */
const NEAR_ENOUGH = 0.3 * NAUTICAL_MILE;

/** How far along the shore from the place she lies by his reckoning (m), + to the right hand looking out to sea. */
function along(world: World, place: Pt, seaward: number): number {
  const at = reckonedOf(world), a = ((seaward + 90) * Math.PI) / 180;
  return (at.x - place.x) * Maths.sin(a) + (at.y - place.y) * Maths.cos(a);
}
const seawardOf = (world: World, id: string): number | undefined => world.shorePlaces?.find((p) => p.id === id)?.seaward;

/** How often he thinks again where to look (s): the chart searched for room to leeward is slow work, and the reminder is asked for every step. */
const THINKS_EVERY = 60;

/** Each step in the dark with their light due and not seen: how far along the shore she has been by his reckoning, and now and then where he would look next. */
export function markSearched(world: World): void {
  const w = world.tideSet, light = world.lanterns?.[0], place = servicePlace(world);
  if (!w || !light || !place || world.t < light.from || lastSeenLantern(world)) return;
  const seaward = seawardOf(world, place.id);
  if (seaward === undefined) return;
  const a = along(world, place, seaward), was = w.searched ?? { lo: a, hi: a };
  w.searched = { lo: Math.min(was.lo, a), hi: Math.max(was.hi, a) };
  if (w.along && world.t - w.along.t < THINKS_EVERY) return;
  w.along = { t: world.t, say: searchAlong(world) };
}

/** Their light late, and she can stand no nearer in: the first lieutenant's offer to look along the shore, with the order in brackets. Null with nowhere left to look, or room to stand closer. */
function searchAlong(world: World): string | null {
  const place = servicePlace(world), w = world.tideSet;
  const seaward = place ? seawardOf(world, place.id) : undefined;
  if (!place || !w?.searched || seaward === undefined) return null;
  const at = reckonedOf(world);
  if (Maths.hypot(at.x - place.x, at.y - place.y) > STAND_IN_WHOLE + SET_BACK || nearerPoint(world, place)) return null;
  const set = w.first === undefined ? 0 : Maths.sin(((w.first - seaward) * Math.PI) / 180);
  const side = set ? -Math.sign(set) : along(world, place, seaward) > 0 ? -1 : 1;
  for (const look of LOOKS) for (const s of [side, -side]) {
    const far = look.nm * NAUTICAL_MILE * Maths.sin((look.deg * Math.PI) / 180);
    if (far - doubtOf(world) > NAUTICAL_MILE || (s > 0 ? w.searched.hi >= far - NEAR_ENOUGH : w.searched.lo <= -far + NEAR_ENOUGH)) continue;
    const why = set && s === side ? ` The stream was setting us ${setTowards(w.first!)} before we knew of it, and we may be past the place.` : "";
    return `we should have seen it by now if we lay where we think.${why} Shall we stand along the shore ${setTowards(norm360(seaward + s * 90))}, and look for it there? (make for ${offWords({ bearing: norm360(seaward + norm180(s * look.deg)), nm: look.nm })} of ${place.name})`;
  }
  return null;
}
