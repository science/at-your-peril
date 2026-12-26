/** The aims of the night of the cliff path (docs/design/the-cliff-path.md): the landing's, and the lookout's while the boat is in. */
import { landingStep } from "./landing-aims.ts";
import { errandBoat, onErrand } from "./landing.ts";
import type { LevelStep } from "./level-orders.ts";
import type { World } from "./world.ts";

/** Their light not shown again so long after she came off (s), they are not there, or cannot show it. ESTIMATE. */
const NOT_SHOWN = 4500;
/** Lanterns gone to the beach so long, and no light since (s): longer than the friends keep theirs covered for a round that looks in. ESTIMATE. */
const NOBODY_THERE = 2400;

export function cliffStep(world: World): LevelStep | null {
  const n = world.cliff, how = world.service?.ended;
  if (!n) return landingStep(world);
  if (how === "part-landed") return { aim: "The boat's back, and there is no more to be done of it tonight. Stand out to sea before daylight." };
  if (how === "boat-taken") return { aim: "The boat is taken. Get the ship clear of the land before daylight." };
  if (how) return landingStep(world);
  if (onErrand(world, "land") || errandBoat(world)) return { aim: n.roused ? "Get the boat back, and get clear." : n.sand?.off !== undefined ? "Get the boat back alongside." : "Keep a lookout on the cliff while the boat is in, and call her off if she must come." };
  const light = world.lanterns?.[0];
  // Lanterns gone down to the beach, or gone out by it, and no light from the friends since: the first lieutenant draws the conclusion.
  const beach = n.watch?.beach;
  if (light && beach !== undefined && light.answered === undefined && (light.watch?.at ?? 0) < beach) {
    const long = world.t - beach > NOBODY_THERE;
    return { aim: long ? "Watch for the friends' light, or give it up for tonight." : "Watch for the friends' light again before you send the boat.", remind: long ? "We've seen no light from them since those lanterns went to the beach, sir. I think they've been driven off, and there'll be no landing tonight. I'd give it up. (come back tomorrow)"
      : world.t < beach ? "If those lanterns are coming on in the dark they're not on the beach yet, sir. I'd not send the boat till the friends have shown their light again after that."
      : "We've seen no light from the shore since those lanterns were due on the beach, sir. I'd not send the boat until we do." };
  }
  // She has been in and come off with nobody landed: their light again before she goes back (cut, cliff-boat.ts).
  const again = n.sand?.off !== undefined && light?.answered === undefined;
  if (again && light?.watch?.reported === undefined) {
    const long = world.t - (light?.looked ?? world.t) > NOT_SHOWN;
    return {
      aim: "Watch for the friends' light again, and send the boat in when they show it.",
      remind: long ? "They've not shown their light again, sir, and there may be soldiers on that beach still. I'd give it up for tonight. (come back tomorrow)" : "No light yet from the shore, sir. I'd not send her in again until they show it.",
    };
  }
  return landingStep(world);
}
