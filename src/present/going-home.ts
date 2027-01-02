/** What the first lieutenant says of going home (orders/going-home.ts): what is left undone, for his question; and where he may not go, what stands in the way or what ends it. */
import { CABLE } from "../core/units.ts";
import { countWords } from "../core/words.ts";
import { escortsNotStruck, isInSight } from "../orders/convoy.ts";
import { knownOf } from "../orders/known.ts";
import { ours, type World } from "../orders/world.ts";
import { homeAnswer } from "./prize-answer.ts";
import { cablesWords } from "./view.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "this hour and a half", "these two hours": half-hours counted. */
function halfHours(n: number): string {
  const h = Math.floor(n / 2), half = n % 2 ? " and a half" : "";
  return h === 1 ? `this hour${half}` : `these ${countWords(h)} hours${half}`;
}

/** What is left undone, from his question's facts: a sentence for each thing, and only the first says "sir". */
export function leftWords(f: Record<string, string>): string {
  if (f.day) return f.exercise ? `${f.exercise} is not finished, sir, and will go down as not accomplished.` : "";
  const many = (n?: string) => Number(n) > 1, out: string[] = [], sir = () => (out.length ? "" : ", sir");
  if (f.since) out.push(`Nothing has been seen of the convoy ${halfHours(Number(f.since))}, sir.`);
  else if (f.lost) out.push("There's none of them in sight now, sir.");
  if (f.left) out.push(`The ${f.left} lies ${f.lee === "yes" ? "under our lee" : `${cablesWords(Number(f.cables) * CABLE)} off`}${sir()}, struck and not boarded.`);
  if (f.struckN) out.push(`${f.struck ? cap(f.struck) : cap(countWords(Number(f.struckN)))} ${many(f.struckN) ? "have" : "has"} struck${sir()}, and nobody of ours is in ${many(f.struckN) ? "them" : "her"}.`);
  if (f.unbeatenN) out.push(`${f.unbeaten ? cap(f.unbeaten) : many(f.unbeatenN) ? "The convoy's warships" : "One of the convoy's warships"} ${many(f.unbeatenN) ? "have" : "has"} not struck${sir()}.`);
  if (f.seen) out.push(`There ${many(f.seen) ? "are" : "is"} ${countWords(Number(f.seen))} of the convoy in sight yet${sir()}.`);
  if (f.nothing) out.push(`We should have nothing to show the Admiral for the day${f.time ? ", and there's time yet to look for them" : ""}.`);
  return out.length ? out.join(" ") : "There's nothing left to do here that I know of, sir.";
}

/** And what he asks. */
export const homeAsk = (f: Record<string, string>): string =>
  f.day ? (f.exercise ? "Shall we make an end of the day all the same?" : "Shall we make an end of the day's exercises, sir?")
  : f.lost ? "Shall we give up the search, and make for the rendezvous?"
  : f.left || f.struckN || f.unbeatenN || f.seen ? "Shall we make for the rendezvous all the same?" : "Shall we make for the rendezvous?";

/** Why he may not go home now, or what ends the level, where no word of his does. */
export function whyNotHome(world: World): string {
  const c = world.convoy, hand = world.handToHand;
  if (world.picket && !world.picket.watch?.over) return homeAnswer(world);
  if (c?.stranger) return c.ended ? "The day is done, sir." : !c.blow?.gale ? "There's a gale looked for, sir, and we're to lie here till it has blown itself out." : c.blow.easedSince === null ? "It has not blown itself out yet, sir, and we're to lie here till it has."
    : c.vessels.some((x) => x.state !== "taken" && x.state !== "escaped") ? "The wind's down, sir, but there's the chasse-marée to settle with yet." : "The wind's down, sir, but I'd give it an hour before I trusted it.";
  if (c && !world.sortie) return c.ended ? "The day is done, sir." : notStruckWords(world);
  if (world.nightFleet && !world.nightFleet.ended) return "Not while there's dark left to lead them astray in, sir. We can be gone when the moon rises.";
  if (hand && !hand.ended) return hand.guns === undefined ? "We're fast to her, sir, and there's no going home till one of us is cut loose." : "She has to be beaten first, sir. She'd not let us go.";
  if (world.road) return "We'll lay it off on the chart, sir. (chart)";
  if (world.exercise) return world.exercise.result ? "The trial's done, sir. (quit leaves it)" : `We've ${world.exercise.title.replace(/^The /, "the ")} in hand, sir, and it's not done. (quit gives it up)`;
  return "There's no business here to be ended, sir: she's yours for as long as you like. (quit leaves her)";
}

/** The warships not beaten (T132): by their names where he has them, and whether they are in sight. */
function notStruckWords(world: World): string {
  const left = escortsNotStruck(world), away = (id: string) => !!knownOf(ours(world), id) && !isInSight(world, id);
  // Not made out, they have no names to be told by.
  if (left.some((x) => !x.name)) return "The convoy's warships have not struck, sir.";
  const names = left.map((x) => `the ${x.name}`), many = names.length > 1, who = many ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] ?? "the escort";
  // All of them lost, and he may not go for the sake of what is in sight yet.
  const lost = left.every((x) => away(x.id)), seen = lost ? world.convoy!.vessels.filter((x) => x.state !== "taken" && isInSight(world, x.id)).length : 0;
  return `${cap(who)} ${many ? "have" : "has"} not struck, sir${lost ? `, and we've lost sight of ${many ? "them" : "her"}` : ""}.${seen ? ` But there ${seen > 1 ? "are" : "is"} ${countWords(seen)} of the convoy in sight yet.` : ""}`;
}
