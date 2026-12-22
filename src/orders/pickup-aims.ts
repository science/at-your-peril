/**
 * The pickup's aims (mission-2-joined.md, J5): what its orders ask at each moment, and the first lieutenant's reminder
 * of the next step, as the landing's (landing-aims.ts) with the party ashore to be taken off.
 */
import { onErrand } from "./landing.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { bearingWords } from "./bearing-words.ts";
import { boatName, boatOfficerName, boatVessel, noBoatLeft, shoreBoat } from "./boats.ts";
import { answerReminder, lastSeenLantern } from "./lanterns.ts";
import { lyingOff } from "./landing-aims.ts";
import type { LevelStep } from "./level-orders.ts";
import { ours, type World } from "./world.ts";

export function pickupStep(world: World): LevelStep | null {
  const cove = world.shorePlaces?.find((p) => p.id === "cove");
  if (!cove) return null;
  const me = ours(world), party = world.shoreParties?.find((p) => p.kind === "passengers");
  if (onErrand(world, "take-off")) return { aim: "Wait for the cutter to come back with the passengers." };
  if (party?.where === "ship") return { aim: "Done: the passengers are aboard. Stand off the land before daylight." };
  if (party?.where === "boat") return { aim: "Wait for the cutter to come back with the passengers." };
  if (noBoatLeft(world)) {
    return {
      aim: "No boat is left that will swim: they cannot be taken off tonight. Stand off the land.",
      remind: "There's not a boat left that will swim, sir: we can't take them off tonight. We should stand off the land before daylight.",
    };
  }
  const lantern = world.lanterns?.[0];
  if (lantern?.answered !== undefined) {
    const id = shoreBoat(world), boat = boatName(me.cls, id);
    if (!boatVessel(world, id)) return { aim: `Hoist out the ${boat} and take the passengers off at the cove.`, remind: `Their light's answered, sir: shall we hoist out the ${boat} and send in for them? (hoist out the ${boat})` };
    const officer = boatOfficerName(me.cls, id);
    return { aim: `Send the ${boat} in to take the passengers off.`, remind: `The ${boat}'s in the water, sir: shall ${officer} go in for them? (take off the shore party)` };
  }
  if (lastSeenLantern(world)) return { aim: "Answer their light, then send in for them.", remind: answerReminder(world) };
  const where = bearingWords(world, reckonedOf(world), cove);
  if (lantern && world.t >= lantern.from) {
    return { aim: "Lie off the cove, darkened, and watch for their light.", remind: `No light yet from the shore, sir. The cove bears ${where}: we should lie within a mile or two of it, darkened, and keep a sharp lookout.` };
  }
  if (lyingOff(world, cove)) return { aim: "Lie off the cove, darkened, until eight in the evening, and watch for their light." };
  const dark = me.lights === "darkened" ? "" : " (darken ship)";
  return { aim: "Close the cove, darkened, by eight in the evening, when their light should show.", remind: `The cove bears ${where}, sir. We should be off it, darkened, by eight o'clock, when their light should show.${dark}` };
}
