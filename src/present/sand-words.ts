/**
 * What is said on the sands of the pilot's channel, and what is heard of the men who waited there (channel-sand.ts; the-pilots-channel.md, PC8). Speech by
 * docs/references/period-language.md, the scene by narrator-style-guide.md. Invented.
 */
import { aboutTimeWords } from "../core/clock.ts";
import { aboutWords, countWords, numberWords } from "../core/words.ts";
import { yardsSaid } from "./channel-words.ts";
import type { RunForBar } from "../orders/channel-sand.ts";

type Facts = Record<string, string>;
/** "a quarter past twelve", the part of the day being plain from what is told. */
export const hour = (t: number): string => aboutTimeWords(t).replace(/ in the (?:morning|afternoon|evening)$| at night$/, "");

/** The pilot, she being on the sand: what the tide will do for her. He does not say that anything will serve which will not. */
export function onSandWords(f: Facts): string {
  const top = f.at ? hour(Number(f.at)) : "";
  // As much water wanted as the tide has yet to give: he says that he can't tell, and not one thing and then the other.
  if (f.near) return `It'll be a near thing, Captain. She wants about as much water as the tide has yet to give her: she may lift at the top of it, at about ${top}, and if she doesn't then, she's here ${f.morning ? "for good" : "till the morning"}.${f.moored ? "" : f.lee ? ` An anchor out to the ${f.toward}ward would help her, with the hands heaving on it at the top of the tide.` : " Have your helm ready."}`;
  if (!f.at && f.heave) return "She's swung her stern on to the bank, Captain, and the tide's past making. She's only just on: heave in on the cable this minute, and she may come off to her anchor. In ten minutes it won't serve. (heave in to a short stay)";
  if (!f.at && f.was && !f.morning) return `${f.was === "near" ? "She hasn't lifted, Captain, and she'll not do it now" : "I was out in it, Captain. She's gone too high up the sand, and this tide won't lift her"}: she's here till the morning. She'll take no harm in it: it's soft.`;
  if (!f.at && f.was) return `${f.was === "near" ? "She hasn't lifted, Captain, and she'll not do it now" : "I was out in it, Captain. She's gone too high up the sand, and this tide won't lift her either"}. And there's no other tide for her, with the whole of that shore awake.`;
  if (!f.at && f.morning) return "She'll not come off this tide either, Captain, by anything that I know: there's not the rise left to lift her. And there's no other tide for her, with the whole of that shore awake.";
  if (!f.at) return "She's on for the night, Captain. There's not the rise left to lift her, and she'll not come off this tide by anything that I know. She'll take no harm in it: it's soft.";
  const lifts = `The tide's making, Captain, and she'll lift at about ${hour(Number(f.at))}.`;
  if (f.moored) return `${lifts} She'll swing to her anchor when she does.`;
  return f.lee ? `${lifts} But the wind holds her on this side, and she'll only go higher as it rises. I'd have an anchor out to the ${f.toward}ward before then, and heave on it as she lifts.`
    : `${lifts} The wind's off the bank here, and will take her clear of it. Have your helm ready.`;
}

const FEET = ["no water at all", "a foot", "two feet", "three feet", "four feet", "five feet", "six feet", "seven feet", "eight feet"];
/** The master, her head turned out: her stern will be on the bank before she is away, and what would serve (shift-berth.ts). The hour is the earliest it may be, to the five minutes before. */
export function sternBankWords(f: Facts, now: number): string {
  const feet = Math.max(0, Math.floor(Number(f.under) / 0.3048)), soon = Number(f.at) - now < 300, at = hour(Math.floor(Number(f.at) / 300) * 300);
  const lies = `Now her head's round, sir, her stern lies up toward the bank. There's ${feet < FEET.length ? FEET[feet] : `${numberWords(feet)} feet`} under it by the lead, and the ebb will take that: she may be on the sand ${soon ? "at any minute" : `by ${at}`}. Heave in, and I think the anchor would come home.`;
  return f.yards ? `${lies} I'd weigh, pull her ${yardsSaid(Number(f.yards))} down the channel with the sweeps, and let go again there. It's a quarter of an hour's work, and the boats would have that much farther to pull. Shall I?`
    : `${lies} There's no better berth for her in here: I'd weigh, and take her out while we may. Shall I?`;
}

/** The first lieutenant: it is time to weigh, and why, once (the user, 2026-12-29); and in the morning, when the water comes back to the bar. */
export function timeToWeighWords(f: Facts): string {
  const until = aboutTimeWords(Number(f.until));
  if (f.morning) return `${f.from ? `There'll be water on the bar from ${hour(Number(f.from))}, sir, and it will be that before we're down to it` : `There's water on the bar, sir, till ${hour(Number(f.until))}`}.${f.gun ? " I'd not give that gun another round at us." : ""} Shall we weigh?`;
  if (f.late) return `There's water on the bar till ${until}, sir, and we'd not be down to it by then if we weighed this minute. She'll have to lie here for the morning tide.`;
  const why = f.dry ? ` If it shuts on us she'll be sitting on dry sand by ${hour(Number(f.dry))}, and she can't turn her broadside to anything. They've only to bring one field-piece down to that beach, ${f.beach}, and we could do nothing but sit and be fired into.` : "";
  return `It's time we were away, sir: there's water on the bar till ${until}, and none after it.${why} Shall we weigh?`;
}

const knots = (kn: number): string => { const n = Math.max(0, Math.round(kn)); return n < 1 ? "less than a knot" : `${numberWords(n)} ${n === 1 ? "knot" : "knots"}`; };
/** The first lieutenant, asked what to do on the way out: whether she will be over the bar in time as she goes, and what would help. */
export function runForBarWords(r: RunForBar): string {
  const makes = `At ${knots(r.kn)}${r.kn < 1 ? ", as she goes now," : ""}`, want = `She wants about ${knots(Math.ceil(r.wants))} to be over it in time`;
  if (r.how === "in time") return `${makes} she'll be down to the bar in ${aboutWords(r.secs)}, and that's in time.`;
  if (r.how === "just") return `${makes} she'll be down to the bar a little after that, sir, with barely the water to float her over.${r.sails && r.best > r.kn + 1 ? " More sail would mend it. (set more sail)" : ""}`;
  if (r.wants > r.best) return `${makes} she'll not be there before it shuts, sir. ${want}, and nothing we can set will give her that. ${r.pool ? "I'd let go the anchor here, and lie for the morning tide. (let go the anchor)" : "I'd have her back in the pool while there's water to take her there, and lie for the morning tide. (anchor in the pool)"}`;
  return `${makes} she'll not be there before it shuts, sir. ${want}: ${r.sails ? "more sail might do it. (set more sail)" : "she'd have to have sail on her. (set the topsails)"}`;
}

/** The first lieutenant, the tide being lost. */
export function tideLostWords(f: Facts): string {
  if (f.yet) return `The bar's shut, sir, and she'll not get out before the morning tide. ${f.dry ? "The water has left that beach too: there's no landing the four now, nor bringing any of the soldiers off." : f.late ? "The water's leaving that beach too, and a boat sent now would be turned back by the mud: there's no landing the four, nor bringing any of the soldiers off." : "If the four are to be landed they must go at once, for the water's leaving that beach, and there'll be no water to bring any of the soldiers off."}`;
  return f.sand ? "We've lost this tide, sir. At low water I can get both bowers carried out over the sand on men's shoulders, and we'll heave her off with the morning tide. Shall I see to it?"
    : f.sits ? "She's on the sand, sir, and there's not the rise left in this tide to lift her. Shall I make her ready to sit down here, and we'll take her out on the morning tide?"
    : "The bar's shut, sir, and she'll sit down here when the water leaves her. Shall I make her ready for it, and we'll take her out on the morning tide?";
}

/** The one night missed (the user, 2026-12-28: "means destruction of the 120 man military unit and failure of the mission"): what became of the men who were waiting, as it is heard afterwards. */
export const woodBeaten = (all: string, found?: { count: number; hurt: number }): string => `You keep the sea off that coast for news of them, and on the third day you stop a fishing boat from Erquy, whose master has it from the priest there. The wood was beaten at daybreak on the 29th, with a battalion on either side of it and another drawn up along the sand. ${found ? `There were ${countWords(found.count)} of them, and ${countWords(found.hurt)} were hurt or sick, for other bands had carried their hurt to that beach to wait for you. Some thirty` : `Of ${all} who had come down to meet your boats, some thirty`} were killed in the wood, and the rest were taken to Saint-Brieuc and shot there, M. de Kergoat the last of them, because he had asked leave to call his list over first.`;
/** The same, of those who were left when others had been brought off, their officer with them. */
export const restBeaten = (left: string): string => `You keep the sea off that coast for news of the men whom you had to leave, and on the third day you stop a fishing boat from Erquy, whose master has it from the priest there. The wood was beaten at daybreak on the 29th, with a battalion on either side of it and another drawn up along the sand. Of ${left} who had gone back into it some were killed there, and the rest were taken to Saint-Brieuc and shot. M. de Kergoat has the list of them, and asks you to let him tell his men of it himself.`;
/** The same, heard from the ship herself, fast on the sand at daylight. */
export const woodHeard = (all: string): string => `Soon after it is light there is musketry in the wood above the cove, where ${all} had come down to meet your boats, and it goes on for a quarter of an hour. When it stops a battalion comes out upon the sand with some of them in the midst of it, marching two and two, and takes them away by the road to Saint-Brieuc.`;
