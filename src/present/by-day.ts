/**
 * "What becomes of us if we're still here at daybreak?", and "is there light enough for it yet?" (docs/review/mission-2-rehearsal.md): what the orders, the tide and the
 * almanac say of the morning, and how long the marks will show. By docs/references/period-language.md. Invented.
 */
import { aboutTimeWords, tillWords } from "../core/clock.ts";
import { barWater, channelStage, marksSeen, marksUntil, outsideTheBar } from "../orders/channel.ts";
import { tooFarForLight } from "../orders/channel-set.ts";
import { nextDark } from "../orders/raid-council.ts";
import { oneNight } from "../orders/surf-counsel.ts";
import type { World } from "../orders/world.ts";
import { dayAnswer, dayBreaks } from "./sky-answers.ts";

/** So long before day (s) she must have her water, to be out of sight of the shore by it. ESTIMATE. */
const IN_HAND = 3600;

/** Lying here at daybreak: what comes of it, by what the ship knows. */
export function caughtByDayAnswer(world: World): string {
  const day = dayBreaks(world), sv = world.service;
  if (day === null) return "It's day now, sir, and anybody ashore may look at us.";
  const at = `Day breaks about ${aboutTimeWords(day)}, sir`;
  if (!sv) return world.coast ? `${at}. After that we may be seen from the shore for as far as she shows above the water.` : `${at}. I know of nothing here that daylight would change.`;
  const waiting = !sv.ended, men = oneNight(world) && world.shoreParties?.some((p) => p.ferried && p.where === "ashore");
  const lost = men ? " And those men can't lie in that wood for another day, with the French hunting for them. I doubt there would be anybody left there to bring off." : waiting ? ` And there's no ${sv.how === "take-off" ? "fetching them off" : "landing them"} by day.` : "";
  const seen = `${at}, and she'd lie in plain sight of the shore. They'd have the news of us in every battery along it before noon.${lost}`;
  const bar = barWater(world), inside = world.channel && channelStage(world) !== "offing" && !outsideTheBar(world);
  // Shut in, she may be out in the dark yet on the morning tide.
  if (inside && bar && bar.from > world.t) return bar.from < day - IN_HAND ? `We needn't be, sir, if all goes well with her: there's water on the bar again about ${aboutTimeWords(bar.from)}. ${seen}` : `${seen} There's no water on the bar till about ${aboutTimeWords(bar.from)}, and we go out with the first of it, seen or not.`;
  if (inside && bar) return `${seen} The bar shuts at ${tillWords(bar.until)}, and if we're here then we're here till the morning tide. I'd have her out before it.`;
  return `${seen} We should be well out to sea before then.${waiting ? "" : " (stand out to sea)"}`;
}

/** Whether there is light enough yet for what is to be done by it: the way in by the marks, in the pilot's channel; anywhere else, daylight. */
export function lightEnough(world: World): boolean {
  if (world.channel && channelStage(world) === "offing" && !world.service?.ended) return marksSeen(world) && !tooFarForLight(world, true);
  const dark = nextDark(world);
  return dark === null || dark > world.t;
}

export function lightLeftAnswer(world: World): string {
  if (!world.channel || channelStage(world) !== "offing" || world.service?.ended) return dayAnswer(world);
  if (!marksSeen(world)) return "No, sir. The light's gone, and the marks with it.";
  const until = marksUntil(world);
  if (tooFarForLight(world, true)) return `No, sir. The marks will be gone at ${aboutTimeWords(until)}, and we can't be at the entry before that.`;
  return until === Infinity ? "Yes, sir. The marks will show for two hours yet, and more." : `Yes, sir. The marks will show till ${aboutTimeWords(until)}.`;
}
