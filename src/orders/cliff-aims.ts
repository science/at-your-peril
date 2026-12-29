/** The aims of the night of the cliff path (docs/design/the-cliff-path.md): the landing's, and the lookout's while the boat is in. */
import { landingStep } from "./landing-aims.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { missedAt, errandBoat, onErrand } from "./landing.ts";
import { nextDay } from "./raid-council.ts";
import type { LevelStep } from "./level-orders.ts";
import { answerReminder, GROUP_EVERY, lastSeenLantern } from "./lanterns.ts";
import { pickupStep } from "./pickup-aims.ts";
import type { World } from "./world.ts";

/** Their light not shown again so long after she came off (s), they are not there, or cannot show it. ESTIMATE. */
const NOT_SHOWN = 4500;
/** Lanterns gone to the beach so long, and no light since (s): longer than the friends keep theirs covered for a round that looks in. ESTIMATE. */
const NOBODY_THERE = 2400;

export function cliffStep(world: World): LevelStep | null {
  const n = world.cliff, how = world.service?.ended;
  if (!n) return landingStep(world);
  if (n.pickup) return pickupWatched(world);
  if (how === "part-landed") return { aim: "The boat's back, and there is no more to be done of it tonight. Stand out to sea before daylight.", remind: "We can't land the rest of them tonight, sir. Shall we stand out to sea before daylight? (stand out to sea)" };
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

/** With their light seen, that day will break before the boat could be alongside again, if it will: he says so before she is sent. Null while there is time. */
function tooLate(world: World): string | null {
  const party = world.shoreParties?.find((p) => p.id === world.service?.party), place = world.shorePlaces?.find((p) => p.id === world.service?.place);
  const back = party && place ? missedAt(world, "take-off", party, place, false) : undefined;
  if (back === undefined) return null;
  const day = nextDay(world, back); // asked at every step of the night while their light is in sight: no further ahead than it matters
  if (day === null || back <= day) return null;
  return `That's their light, sir, but it's late. She couldn't be back before ${aboutTimeWords(back)}, and it will be day by ${aboutTimeWords(day)}. Every man on that cliff would see her on the sand. I'd show them two lights, and come back tomorrow. (show two lights; or answer with one light)`;
}

/** So many showings of their light missed, he says what he makes of it. */
const MISSED = 2;
/** The pickup on a roused coast: their light, or the want of it, is what the captain has to judge by; and the first lieutenant knows no more than the deck. */
function pickupWatched(world: World): LevelStep | null {
  const n = world.cliff!, k = n.pickup!, how = world.service?.ended, light = world.lanterns?.[0], more = k.people.saved.length > 0;
  if (how === "boat-taken") return { aim: "The boat is taken. Get the ship clear of the land before daylight." };
  if (how) return pickupStep(world);
  if (errandBoat(world)) return { aim: n.roused ? "Get the boat back, and get clear." : n.sand?.off !== undefined ? "Get the boat back alongside." : "Keep a lookout on the cliff while the boat is in, and call her off if she must come." };
  if (!light || world.t < light.from) return { aim: "Lie at your anchor, dark, and watch for their light at eight in the evening." };
  if (light.answered !== undefined) return pickupStep(world);
  if (lastSeenLantern(world) && !light.watch?.lost) return { aim: "Send for them, or wait for a better moment.", remind: tooLate(world) ?? answerReminder(world) };
  if (k.told?.fire && !k.told.fireOut) return { aim: "Watch for their light, and for that fire to go out.", remind: "There are men at that fire, sir, whoever they are, and nobody will show us a light from beside them. I'd wait until it's out, and give them time after that to be sure of it." };
  const since = world.t - Math.max(light.from, light.looked ?? 0, n.watch?.beach ?? 0);
  if (since < MISSED * GROUP_EVERY) return { aim: "Watch for their light." };
  return { aim: "Watch for their light, or give it up for tonight.", remind: `${more ? "We've seen no light from the rest of them" : "We've seen no light from them"}, sir, and we lie where we should see it. ${n.watch?.beach !== undefined ? "There have been lanterns down on that beach." : "They may have somebody near them that we can't see."} I'd wait, and send nobody in until they show it. (next; or come back tomorrow)` };
}
