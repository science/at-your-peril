/**
 * "Have the boats meet us outside" (docs/design/the-pilots-channel.md, "The smart way"; the user, 2026-12-28): the captain takes the ship out by the pilot's channel while
 * the boats fetch a last load, and they come out to her over the bar. The bar shuts on her long before it shuts on them. The thought is his: no officer puts it to him.
 *
 * Told of it, the first lieutenant no longer keeps a boat alongside for the ship's tide (`heldFor`, ferry.ts), and asks to weigh in time though a boat is at the beach
 * (`timeToWeigh`, channel-sand.ts). Weighing with the boats away does as much without the order; then he says who is left first.
 */
import { ropesOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { onTheLine } from "../coast/pilots-bay.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { OUT, outsideTheBar, guideAway } from "./channel.ts";
import { shutIn } from "./channel-sand.ts";
import { boatName } from "./boats.ts";
import { boatsAway } from "./stern-lanterns.ts";
import { lightNow } from "./clarity.ts";
import { lightsShow } from "../weather/light.ts";
import { soldiersGone, soldiersOf } from "./ferry.ts";
import { placeOf } from "./landing.ts";
import { ours, type World } from "./world.ts";

export type Meets = { ok: true; /** From the beach to where she will lie (nautical miles). */ nm: number; /** The boats away already, who are to be told of it, and those alongside. */ away: string[]; near: string[]; /** It is dark, and a lantern shows. */ night: boolean; /** The four are aboard yet, and it was not said before. */ four?: true; /** The jolly boat is at that work, and none has the light at the bar. */ dark: boolean }
  | { ok: false; why: "no bar" | "nobody" | "in the wood" | "gone" | "outside" } | { ok: false; why: "shut"; opens: number };

export function meetOutside(world: World): Meets {
  const p = soldiersOf(world), f = p?.ferried;
  if (!world.channel) return { ok: false, why: "no bar" };
  if (f && p.where === "ashore" && !p.place && !soldiersGone(world)) return { ok: false, why: "in the wood" };
  if (!f || p.where !== "ashore" || !p.place) return { ok: false, why: "nobody" };
  if (outsideTheBar(world)) return { ok: false, why: "outside" };
  const shut = shutIn(world), at = placeOf(world, p.place)!, to = onTheLine(OUT);
  if (shut) return { ok: false, why: "shut", opens: shut.opens };
  if (soldiersGone(world)) return { ok: false, why: "gone" };
  f.outside = true;
  const four = !f.toldFour && !!world.shoreParties?.some((x) => x.kind === "passengers" && x.where === "ship");
  if (four) f.toldFour = true;
  delete f.held;
  const jolly = f.jolly && !f.jolly.then;
  const away = boatsAway(world), near = [...ropesOf(ours(world)).map((r) => boatName(ours(world).cls, r.vessel)), ...(guideAway(world) ? [] : ["jolly boat"]), ...(f.launch ? ["launch"] : [])].filter((n, i, all) => !away.includes(n) && all.indexOf(n) === i);
  return { ok: true, ...(four ? { four: true as const } : {}), nm: Maths.hypot(at.x - to.x, at.y - to.y) / NAUTICAL_MILE, away, near, night: lightsShow(lightNow(world)), dark: !!jolly && !guideAway(world) };
}
