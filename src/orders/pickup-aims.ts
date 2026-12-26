/**
 * The pickup's aims (mission-2-joined.md, J5): what its orders ask at each moment, and the first lieutenant's reminder
 * of the next step, as the landing's (landing-aims.ts) with the party ashore to be taken off.
 */
import { onErrand, SURF_MOST } from "./landing.ts";
import { counselUnanswered, mayComeAgain } from "./surf-counsel.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { bearingWords } from "./bearing-words.ts";
import { boatName, boatOfficerName, boatVessel, noBoatLeft, shoreBoat } from "./boats.ts";
import { answerReminder, lastSeenLantern } from "./lanterns.ts";
import { boatAwayStep, closeItWords, dayStep, lateLight, lyingOff } from "./landing-aims.ts";
import type { LevelStep } from "./level-orders.ts";
import { ours, type World } from "./world.ts";

export function pickupStep(world: World): LevelStep | null {
  const cove = world.shorePlaces?.find((p) => p.id === "cove");
  if (!cove) return null;
  const me = ours(world), party = world.shoreParties?.find((p) => p.kind === "passengers");
  if (onErrand(world, "take-off")) return boatAwayStep(world, "with the passengers");
  const day = dayStep(world);
  if (day) return day;
  if (party?.where === "ship") return {
    aim: "Done: the passengers are aboard. Stand out to sea before daylight.",
    remind: "We have them all aboard, sir: there's nothing to keep us here. Shall we stand out to sea before daylight? (stand out to sea)",
  };
  if (party?.where === "boat") return { aim: "Wait for the cutter to come back with the passengers." };
  if (noBoatLeft(world)) {
    return {
      aim: "No boat is left that will swim: they cannot be taken off tonight. Stand off the land.",
      remind: "There's not a boat left that will swim, sir: we can't take them off tonight. We should stand off the land before daylight.",
    };
  }
  // Blowing too hard, and his officers have said so (T218): the answer first, as at the landing.
  if (counselUnanswered(world)) {
    const again = mayComeAgain(world);
    return {
      aim: again ? "Tell the first lieutenant whether to risk the boat, or come back tomorrow." : "Tell the first lieutenant whether to risk the boat: it is the last night.",
      ...(world.officers.inquiry?.kind === "surf-counsel" ? {} : { remind: `It's no easier for the boat yet, sir, and I'll tell you when it is. ${again ? "Shall we wait, or send her as it is, or come back tomorrow? (come back tomorrow; or take off the shore party)" : "There's no other night. Shall we wait, or send her as it is? (take off the shore party)"}` }),
    };
  }
  const lantern = world.lanterns?.[0];
  if (lantern?.answered !== undefined) {
    const id = shoreBoat(world), boat = boatName(me.cls, id);
    // The boat has been in and found too much surf (T218): no asking to send her again until it goes down.
    if (world.service?.tooRough && world.sea.waveHeight > SURF_MOST) {
      const again = mayComeAgain(world);
      return { aim: `Too much surf on the beach: lie off until it goes down${again ? ", or come back tomorrow" : ""}.`, remind: `There's still too much surf on that beach, sir. Shall we lie off till it goes down${again ? ", or come back tomorrow night? (come back tomorrow)" : "? This is the last night they'll wait."}` };
    }
    if (!boatVessel(world, id)) return { aim: `Hoist out the ${boat} and take the passengers off at the cove.`, remind: `Their light's answered, sir: shall we hoist out the ${boat} and send in for them? (hoist out the ${boat})` };
    const officer = boatOfficerName(me.cls, id);
    return { aim: `Send the ${boat} in to take the passengers off.`, remind: `The ${boat}'s in the water, sir: shall ${officer} go in for them? (take off the shore party)` };
  }
  if (lastSeenLantern(world)) return { aim: "Answer their light, then send in for them.", remind: answerReminder(world) };
  const where = bearingWords(world, reckonedOf(world), cove);
  if (lantern && world.t >= lantern.from) {
    const late = lateLight(world, lantern.from);
    return { aim: "Lie off the cove, darkened, and watch for their light.", remind: `No light yet from the shore, sir. The cove bears ${where}: ${late ?? `we should lie within a mile or two of it, darkened, and keep a sharp lookout.${closeItWords(world, cove)}`}`, ...(late ? { late: true as const } : {}) };
  }
  if (lyingOff(world, cove)) return { aim: "Lie off the cove, darkened, until eight in the evening, and watch for their light." };
  return { aim: "Close the cove, darkened, by eight in the evening, when their light should show.", remind: `The cove bears ${where}, sir. We should be off it, darkened, by eight o'clock, when their light should show.${closeItWords(world, cove)}` };
}
