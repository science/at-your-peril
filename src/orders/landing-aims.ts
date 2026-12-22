/**
 * The landing's aims (tickets.md T93): what its orders ask at each moment, and the first lieutenant's reminder of
 * the next step. The user's UAT found no one said to wait for the friends' light from about eight.
 */
import { onErrand } from "./landing.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { bearingWords } from "./bearing-words.ts";
import { boatName, boatOfficerName, boatVessel, noBoatLeft, shoreBoat } from "./boats.ts";
import { counselUnanswered } from "./surf-counsel.ts";
import { answerReminder, lastSeenLantern } from "./lanterns.ts";
import { ours, type World } from "./world.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { orderedPlace, type LevelStep } from "./level-orders.ts";

const HOURS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];

/** A game time's hour in words, game time 0 being eight in the morning: "eight". */
const hourWords = (t: number) => HOURS[(Math.floor(t / 3600) + 8) % 12]!;

/** Within this of the cove (m), by the reckoning, she is lying off it, as the orders ask: two miles. */
const LYING_OFF = 2 * NAUTICAL_MILE;

/** Hove to short of the cove by the master's rule, she has drifted off it past this (m), by his reckoning: three cables. */
const HELD_DRIFT = 3 * CABLE;

/**
 * Darkened and within two miles of the cove by the reckoning: lying off it, as the landing's and pickup's orders ask. Or
 * hove to short of the cove by the master's rule (he would not lie closer in this wind) and not drifted from there.
 */
export function lyingOff(world: World, cove: { x: number; y: number }): boolean {
  const r = reckonedOf(world);
  if (ours(world).lights !== "darkened") return false;
  if (Math.hypot(cove.x - r.x, cove.y - r.y) <= LYING_OFF) return true;
  const h = world.levelOrders?.heldShort, place = h ? orderedPlace(world, h.place) : null;
  return !!h && !!place && Math.hypot(place.x - cove.x, place.y - cove.y) <= CABLE && Math.hypot(h.x - r.x, h.y - r.y) <= HELD_DRIFT;
}

export function landingStep(world: World): LevelStep | null {
  const cove = world.shorePlaces?.find((p) => p.id === "cove");
  if (!cove) return null;
  const me = ours(world), party = world.shoreParties?.find((p) => p.kind === "passengers");
  // Nothing of the boat's work is seen from the ship at night: until she is back alongside, she is away (finding 12).
  if (onErrand(world, "land")) return { aim: "Wait for the cutter to come back from the cove." };
  if (party?.where === "ashore") return { aim: "Done: the passengers are ashore. Stand out to sea before daylight." };
  if (party?.where === "boat") return { aim: "Wait for the cutter to come back from the cove." };
  if (world.service?.ended === "capsized") return { aim: "There is no landing now: the gold is lost. Stand out to sea before daylight." };
  if (noBoatLeft(world)) {
    return {
      aim: "No boat is left that will swim: there is no landing tonight. Come back tomorrow.",
      remind: "There's not a boat left that will swim, sir: there's no landing tonight. Shall we stand off, and come back tomorrow? (come back tomorrow)",
    };
  }
  // The surf too rough for the boat, and his officers have said so (T178 part 2): the answer first. No reminder while the
  // question is open, for it stands at the prompt.
  if (counselUnanswered(world)) {
    return {
      aim: "Tell the first lieutenant whether to risk the boat in the surf, or come back tomorrow.",
      ...(world.officers.inquiry?.kind === "surf-counsel" ? {} : { remind: "The surf's no better, sir: do we go in, or come back tomorrow? (land the passengers at the cove; or come back tomorrow)" }),
    };
  }
  const lantern = world.lanterns?.[0];
  if (lantern?.answered !== undefined) {
    const id = shoreBoat(world), boat = boatName(me.cls, id), officer = boatOfficerName(me.cls, id);
    if (!boatVessel(world, id)) return { aim: `Hoist out the ${boat} and land the passengers at the cove.`, remind: `Their light's answered, sir: shall we hoist out the ${boat} and send the passengers in? (hoist out the ${boat})` };
    return { aim: `Send the passengers in to the cove in the ${boat}.`, remind: `The ${boat}'s in the water, sir: shall ${officer} take the passengers in? (land the passengers at the cove)` };
  }
  if (lastSeenLantern(world)) return { aim: "Answer the friends' light, then land the passengers.", remind: answerReminder(world) };
  const where = bearingWords(world, reckonedOf(world), cove), when = lantern ? hourWords(lantern.from) : "eight";
  if (lantern && world.t >= lantern.from) {
    return { aim: "Lie off the cove, darkened, and watch for the friends' light.", remind: `No light yet from the shore, sir. The cove bears ${where}: we should lie within a mile or two of it, darkened, and keep a sharp lookout.` };
  }
  // Lying off already, darkened and within two miles by the reckoning: nothing to remind him of until the light is due.
  if (lyingOff(world, cove)) {
    return { aim: `Lie off the cove, darkened, until ${when} in the evening, and watch for the friends' light.` };
  }
  const dark = me.lights === "darkened" ? "" : " (darken ship)";
  return { aim: `Close the cove, darkened, by ${when} in the evening, when the friends' light should show.`, remind: `The cove bears ${where}, sir. We should be off it, darkened, by ${when} o'clock, when their light should show.${dark}` };
}
