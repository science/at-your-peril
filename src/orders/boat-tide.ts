/**
 * The tide a boat has on a night's errand (docs/design/the-pilots-channel.md, "The pickup in the same bay"): over the bar at the mouth of the pilot's
 * channel there is water for the cutter for some hours either side of the top of the tide, and at neaps never enough on the sands about it. The hours are
 * the tide's for the night, and the officers go by them. A level that says nothing of it (`Service.water`) has none, and is as it was.
 */
import * as Maths from "../core/maths.ts";
import { tideHeight } from "../coast/coast.ts";
import type { ShorePlace } from "../coast/beach.ts";
import { PER_HEAD, PULL_RECKONED, type Service } from "./landing.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { passageNow } from "./stand-in-offer.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import type { World } from "./world.ts";

/** What a boat wants under her on the bar (m): the cutter laden draws 0.6, and in the trough of what swell there is she must not strike. ESTIMATE. */
export const BOAT_WANTS = 1;

/** The hours a bar that dries so much has water for the boat, on the first tide to make after `from` (what is left of an ebb is not counted) (game time, s); null if none does within a day. */
export function boatWater(world: World, bar: { x: number; y: number; dries: number; off: number }, from: number): NonNullable<Service["water"]> | null {
  const on = (t: number) => tideHeight(world, t, bar) >= bar.dries + BOAT_WANTS;
  let t = from;
  const end = from + 24 * 3600;
  while (on(t) && t < end) t += 60;
  for (; !on(t); t += 60) if (t > end) return null;
  let until = t;
  while (on(until + 60)) until += 60;
  return { from: t, until, off: bar.off };
}

/** The longest a boat sent for the party now would be, from the ship's side till she is out over the bar again (s): her pull in, the party into her, and out so far. */
function roundTo(world: World, place: ShorePlace, off: number): number {
  const s = reckonedOf(world), party = world.shoreParties?.find((p) => p.id === world.service?.party);
  return (Maths.hypot(place.x - s.x, place.y - s.y) + off) / PULL_RECKONED + (party ? party.count * PER_HEAD[party.kind] : 0);
}

/** A boat sent now would find no water on the bar as she came out: it is too late for tonight. False wherever the tide is no matter. */
export function tideTooLate(world: World): boolean {
  const w = world.service?.water, place = w && world.shorePlaces?.find((p) => p.id === world.service!.place);
  return !!w && !!place && world.t + roundTo(world, place, w.off) > w.until;
}

/** She lies so far off when a boat is sent from off the place (m), and the boat is so long in getting out (s). ESTIMATES. */
const SENT_FROM = 2 * NAUTICAL_MILE, HOISTED = 600;
/**
 * Too late only from where the ship is: stood in to the place first, she could send the boat yet, and have her out over the bar in time. (Eight miles off
 * at half past eight, with water on the bar till a quarter to two, the first lieutenant said that it was too late in the tide, and a night was lost by
 * believing him: played on the page, 2026-12-30.)
 */
export function onlyTooFar(world: World): boolean {
  if (!tideTooLate(world)) return false;
  const w = world.service!.water!, place = world.shorePlaces!.find((p) => p.id === world.service!.place)!, s = reckonedOf(world), far = Maths.hypot(place.x - s.x, place.y - s.y);
  if (far <= SENT_FROM) return false;
  return world.t + passageNow(world, place) + HOISTED + roundTo(world, place, w.off) - (far - SENT_FROM) / PULL_RECKONED <= w.until;
}

/** The last she can be sent from where the ship lies (game time, s); null where the tide is no matter. */
export function lastSending(world: World): number | null {
  const w = world.service?.water, place = w && world.shorePlaces?.find((p) => p.id === world.service!.place);
  return w && place ? w.until - roundTo(world, place, w.off) : null;
}
