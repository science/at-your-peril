/**
 * "Have the boats meet us outside" (docs/design/the-pilots-channel.md, "The smart way"; the user, 2026-12-28): the captain takes the ship out by the pilot's channel while
 * the boats fetch a last load, and they come out to her over the bar. The bar shuts on her long before it shuts on them. The thought is his: no officer puts it to him.
 *
 * Told of it, the first lieutenant no longer keeps a boat alongside for the ship's tide (`heldFor`, ferry.ts), and asks to weigh in time though a boat is at the beach
 * (`timeToWeigh`, channel-sand.ts). Weighing with the boats away does as much without the order; then he says who is left first.
 */
import { onTheLine } from "../coast/pilots-bay.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { OUT, outsideTheBar, pilotAway } from "./channel.ts";
import { shutIn } from "./channel-sand.ts";
import { soldiersGone, soldiersOf } from "./ferry.ts";
import { placeOf } from "./landing.ts";
import { ours, type World } from "./world.ts";

export type Meets = { ok: true; /** From the beach to where she will lie (nautical miles). */ nm: number; /** They are away already, and do not know of it. */ away: boolean; /** The jolly boat is at that work, and none has the light at the bar. */ dark: boolean }
  | { ok: false; why: "no bar" | "nobody" | "gone" | "outside" } | { ok: false; why: "shut"; opens: number };

export function meetOutside(world: World): Meets {
  const p = soldiersOf(world), f = p?.ferried;
  if (!world.channel) return { ok: false, why: "no bar" };
  if (!f || p.where !== "ashore" || !p.place) return { ok: false, why: "nobody" };
  if (outsideTheBar(world)) return { ok: false, why: "outside" };
  const shut = shutIn(world), at = placeOf(world, p.place)!, to = onTheLine(OUT);
  if (shut) return { ok: false, why: "shut", opens: shut.opens };
  if (soldiersGone(world)) return { ok: false, why: "gone" };
  f.outside = true;
  delete f.held;
  const jolly = f.jolly && !f.jolly.then;
  return { ok: true, nm: Math.hypot(at.x - to.x, at.y - to.y) / NAUTICAL_MILE, away: !!jolly || (!!f.boat && ours(world).boatRope?.vessel !== f.boat), dark: !!jolly && !pilotAway(world) };
}
