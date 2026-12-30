/**
 * What the officers say of a boat's tide in the pilot's channel, and of the ship's (docs/design/the-pilots-channel.md, "The pickup in the same bay"): the
 * hours of her water, how she finds the way in, and why the ship is not taken in with her. By docs/references/period-language.md.
 */
import { compassWords, norm360 } from "../core/angles.ts";
import { aboutTimeWords, tillWords } from "../core/clock.ts";
import { countWords } from "../core/words.ts";
import { lastSending, onlyTooFar, tideTooLate } from "../orders/boat-tide.ts";
import { boatName, shoreBoat } from "../orders/boats.ts";
import { mayComeAgain } from "../orders/surf-counsel.ts";
import { ours, type World } from "../orders/world.ts";

/** Feet of water under the ship's keel, as a man says it who would not have her there. */
export function underKeelWords(m: number): string {
  const feet = m / 0.3048;
  return feet < 0.75 ? "not six inches" : feet < 1.25 ? "hardly a foot" : "a foot and a half";
}

const boatOf = (world: World): string => boatName(ours(world).cls, shoreBoat(world));

/** "There's water for the cutter over the bar from ... until ..., sir." Empty where the tide is no matter. */
export function boatWaterAnswer(world: World): string {
  const w = world.service?.water, boat = boatOf(world), place = world.shorePlaces?.[0];
  if (!w) return "";
  const last = lastSending(world), due = world.t < w.from ? `There'll be water for the ${boat} over the bar from ${aboutTimeWords(w.from)}` : world.t < w.until ? `There's water for the ${boat} over the bar now` : `There's no more water for the ${boat} over the bar tonight, sir: it was shut ${aboutTimeWords(w.until)}`;
  if (world.t >= w.until) return `${due}.`;
  const must = onlyTooFar(world) ? " We're too far off to send her from here: we must stand in first." : tideTooLate(world) ? " It's too late to send her in: she'd not be out over it again." : last !== null ? ` She should be away from us by ${aboutTimeWords(last)}, to be out over it again.` : "";
  return `${due}, sir, until ${tillWords(w.until)}.${must} She finds the channel by their light: so long as she keeps that light ${compassWords(norm360((place?.seaward ?? 0) + 180))} of her, she's in it.`;
}

/** Why the ship is to lie outside. */
export function shipOutsideWords(world: World): string {
  const w = world.service?.water;
  return `I'd not take her in, sir. At the very top of the tide she'd have ${underKeelWords(w?.ship ?? 0)} of water under her on the bar, and there's no seeing the marks to go in by in the dark. Your orders are to lie without the sands. The ${boatOf(world)} draws two feet, and can fetch them all in one trip. (make for the cove: I'll heave her to outside)`;
}

/** The boat ordered in when she could not come out again. */
export function tideShutWords(world: World): string {
  if (onlyTooFar(world)) return `It's too far to send her from here, sir. She'd be back at the bar after it had shut, and lie among the sands till day. There's time yet, if we stand in first. (make for ${world.shorePlaces!.find((p) => p.id === world.service!.place)!.name})`;
  return `It's too late in the tide, sir. There'd be no water for her on the bar by the time that she was ready to come out over it, and she'd lie among the sands till day.${mayComeAgain(world) ? " (come back tomorrow)" : ""}`;
}

/** The royalists aboard, who have no part in the night. */
export function royalistsBelowWords(world: World): string {
  const n = world.service?.royalists ?? 0;
  return n ? `${countWords(n).replace(/^./, (x) => x.toUpperCase())}, sir, and all of them between decks. They're not wanted on the beach tonight.` : "None, sir.";
}
