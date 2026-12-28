/**
 * The anchorage's aims (tickets.md T93, item 1): what its written orders ask at each moment, for the status line, and
 * the first lieutenant's reminder of the next step when the captain has given no order for a while (level-orders.ts
 * gives it). The user's UAT found the goals unclear: they let go, then made sail with the anchor down. Pure: reads the
 * world, changes nothing.
 */
import { reckonedOf } from "./dead-reckoning.ts";
import { depthAt } from "../coast/coast.ts";
import { toKnots } from "../core/units.ts";
import { LONG_SCOPE, tackleOf } from "./anchors.ts";
import { bearingWords } from "./bearing-words.ts";
import { knownOf, spokenName } from "./known.ts";
import type { LevelStep } from "./level-orders.ts";
import { ours, type World } from "./world.ts";

/** Wind this strong (kn, a gale) and she riding to one anchor short of the long service: the next step is to veer. */
const BLOWING = 28;

const upperFirst = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export function anchorageStep(world: World): LevelStep | null {
  const me = ours(world), place = world.levelOrders?.places?.[0];
  if (!place) return null;
  const tackle = tackleOf(me), down = tackle.filter((a) => a.where === "down");
  const cv = world.convoy?.stranger ? world.convoy.vessels[0] : undefined;
  const name = (cv && spokenName(world, cv.id)) || "the chasse-marée";
  if (cv?.state === "taken") return { aim: `Done: ${name} is taken. Ride out the day at your anchors.` };
  if (cv?.state === "escaped") return { aim: `${upperFirst(name)} has got away. Ride out the day at your anchors.` };
  const seen = cv && cv.state !== "struck" ? knownOf(me, cv.id) : undefined, inSight = !!seen && (seen.deck || seen.masthead);
  if (!down.length) {
    // Slipped to go out to her: told to anchor again, he was asked again to slip, by turns for an hour (scripts/yes-man.ts, 2026-12-28).
    const her = inSight && tackle.some((a) => a.where === "slipped") ? world.ships.find((v) => v.id === cv!.id) : undefined;
    if (her) return { aim: `Take ${name}, or let her go and come back to your anchorage.`, remind: `We've slipped, sir, and ${name} bears ${bearingWords(world, reckonedOf(world), her.ship)}. (make for ${name}; or anchor in nine fathoms)` };
    const where = bearingWords(world, reckonedOf(world), place);
    if (!tackle.some((a) => (a.id === "best-bower" || a.id === "small-bower") && (a.bent || a.work?.kind === "bend"))) {
      return { aim: "Have the cables bent, and stand in to the anchorage in the cove.", remind: `The anchorage bears ${where}, sir, and the cables are not bent. (have the cables bent)` };
    }
    return { aim: "Bring her to an anchor in the cove, in about nine fathoms.", remind: `The anchorage bears ${where}, sir: we might come to in nine fathoms there. (anchor in nine fathoms)` };
  }
  if (cv?.state === "struck") return { aim: `${upperFirst(name)} has struck: take possession of her by boat when the sea allows.` };
  // Half a scope short of the long service counts as at it: the master veers to about that.
  const long = down.some((a) => a.at && a.out >= (LONG_SCOPE - 0.5) * Math.max(1, depthAt(world, a.at)));
  if (toKnots(world.wind.meanSpeed) >= BLOWING && down.length === 1 && !long) {
    return { aim: "Ride out the gale: veer to the long service, and let go a second anchor.", remind: "It's coming on to blow hard, sir, and we ride to one anchor at a short scope. (veer to the long service)" };
  }
  if (inSight) {
    return { aim: `Ride out the gale at your anchors. ${upperFirst(name)} is in sight: take her, or let her be.` };
  }
  return { aim: "Ride out the gale at your anchors, and keep her off the rocks." };
}
