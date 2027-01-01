/**
 * The answers to a captain's three questions in the pilot's channel (src/command/night-questions.ts; docs/review/mission-2-rehearsal.md). Each is made from what is known on
 * deck at the moment that it is asked: the hours of the bar, the light, the marks, the boats and the men counted. By docs/references/period-language.md. Invented.
 *
 * What the captain may think of for himself is his to think of (the user, 2026-12-29). The first lieutenant never says that there is nothing to be done where the boats might
 * yet meet the ship outside (channel-meet.ts), and he does not speak of that either: he says what his own way costs. The pilot gives his marks, and marks no chart.
 */
import { boatAlongside } from "../orders/boats.ts";
import { leaveStands } from "./kergoat-words.ts";
import { hurtAboard, hurtAshore } from "./wounded-words.ts";
import { compassWords } from "../core/angles.ts";
import { aboutTimeWords, tillWords } from "../core/clock.ts";
import { aboutWords, countWords, numberWords, theCount } from "../core/words.ts";
import { barLeft, barWater, channelStage, nearPool, knownInPool, marksSeen, marksUntil, outsideTheBar, guideAway, standsOut, tooEarly, toTheBar } from "../orders/channel.ts";
import { ENTRY, entryUnlaid, POOL, POOL_ANGLE, poolWrong } from "../orders/channel-entry.ts";
import { bringingUpOutside, meansToLieOut } from "../orders/channel-lie-outside.ts";
import { setToLeeward, tooFarForLight } from "../orders/channel-set.ts";
import { atFerry, ferryLeft, flatDries, inTheWood, LAUNCH, onBeach, soldiersGone, soldiersOf, tooShoalFor, tripTakes } from "../orders/ferry.ts";
import { onErrand } from "../orders/landing.ts";
import { orderedPlace } from "../orders/level-orders.ts";
import { backWithFour, sendThem, tripsFor, wouldSend } from "../orders/trips.ts";
import { ours, type World } from "../orders/world.ts";
import type { Speaker } from "./speaker.ts";
import { poolWords } from "./channel-words.ts";
import { partyAnswer } from "./service-answers.ts";

export interface Answered { who: Speaker; words: string }
const upperFirst = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const landed = (world: World): boolean => !!world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore");

// ---- "What's the plan if I get there before there's enough water?" ----

/** So near the hour (s), she is not early by any matter. */
const NO_MATTER = 300;

/** The hours of the bar, this tide's or the next: in the minute that it shuts, already the next. */
function tideOnBar(world: World): { from: number; until: number } | null {
  const bar = barWater(world);
  return bar && world.t >= bar.until ? barWater({ ...world, t: world.t + 120 } as World) : bar;
}

/** The pilot's to answer. */
export function tooEarlyAnswer(world: World): Answered {
  const who: Speaker = "pilot", sir = "Captain", me = ours(world), bar = tideOnBar(world);
  const say = (words: string): Answered => ({ who, words });
  if (!world.channel) return { who: "master", words: "There's no bar here that I know of, sir." };
  if (!bar) return say(`There'll be no water for her on the bar on this tide, ${sir}.`);
  const open = barLeft(world), from = aboutTimeWords(bar.from), until = tillWords(bar.until);
  if (me.ship.aground) return { who: "master", words: `She's on the ground now, sir, and must float here first. ${open ? `There's water for her on the bar for ${open} yet` : `There's none for her on the bar till ${from}`}. (when will she float?)` };
  if (landed(world)) {
    if (outsideTheBar(world)) return say(`She's outside the bar, ${sir}, and has no need of it again tonight.`);
    return say(open ? `There's water for her on the bar for ${open} yet, ${sir}, till ${until}. If she came down to it after that she'd not get over, and there'd be nothing for it but to lie in here till the morning tide. I'd have her there in good time.`
      : `There's no water for her on the bar now, ${sir}, nor will be till ${from}. She must lie where she is till then, and go out with the first of it.`);
  }
  // In over it already, by the marks or by the anchor she lies to.
  if (!outsideTheBar(world) && (marksSeen(world) || me.crew.moored)) return say(`We're in over the bar now, ${sir}, and that's the shoalest of it.`);
  if (meansToLieOut(world) || bringingUpOutside(world)) return say(`She's to lie outside, by your order, ${sir}, and wants no water on the bar for that. The boats go in over it with much less than she needs.`);
  if (!marksSeen(world)) return say(`It isn't the water now, ${sir}, but the light. The marks are gone, and I'd not take her in without them, early or late. I'd have her lie outside, and leave it to the boats.${me.crew.moored ? "" : " (anchor outside the sands)"}`);
  const light = marksUntil(world), lasts = light === Infinity ? "" : ` The marks can be made out till ${aboutTimeWords(light)}, and we must be in by them before that.`;
  if (tooFarForLight(world, true)) return say(`It isn't the water that I'm afraid of now, ${sir}, but the light. The marks will be gone at ${aboutTimeWords(light)}, and we can't be at the entry before that. I'd have her lie outside, and leave it to the boats. (anchor outside the sands)`);
  if (open) return say(`We can't be too early for it now, ${sir}: there's water for her on the bar, and there will be for ${open} yet.${lasts}`);
  if (light < bar.from) return say(`There's not the water for her till ${from}, ${sir}, and the marks will be gone before that. I'd have her lie outside, and leave it to the boats. (anchor outside the sands)`);
  if (me.crew.moored) return say(`Then she waits for it outside, ${sir}. She may lie at her anchor as she does now: there's not the water for her till ${from}, and I'll tell you when it's time to weigh.${lasts}`);
  return say(waitOutside(world, sir, bar.from, from, lasts));
}

/** Under way outside, by daylight, before there is water: how long she would have to wait, and how she is to do it. */
function waitOutside(world: World, sir: string, opens: number, from: string, lasts: string): string {
  const entry = orderedPlace(world, ENTRY), tack = standsOut(world), early = tooEarly(world), set = setToLeeward(world);
  // From where she is, standing straight in; no time is given for a place that is not on the chart yet.
  const there = entry && !entryUnlaid(world) && !early?.off ? world.t + toTheBar(world, entry) : null, wait = there === null || there === Infinity ? null : opens - there;
  if (wait !== null && wait < NO_MATTER) return `We'd hardly be before it, ${sir}. There's water for her from ${from}, and we'll be as long as that in getting to it. If we are, she stands off and on outside till I call her in.${lasts}`;
  const long = wait === null ? "" : ` If we stood straight in from here, we'd have ${aboutWords(Math.round(wait / 300) * 300)} to wait.`;
  const now = early?.off ? " She's doing right as she goes: I'll tell you when to turn back for the entry."
    : ` I'd have her stand off and on: out on the ${tack} tack, full and by, and back again, with the marks in sight. I'll tell you when to turn back for the entry.`;
  const lie = set ? ` She'll not keep her place lying to, as she is: she's going to leeward.` : early?.off ? "" : ` She may lie to for a little, but she'll go to leeward all the while, and I want her to windward of the line.`;
  return `Then we wait for it outside, ${sir}. There's not the water for her on the bar till ${from}.${long}${now}${lie}${lasts}${(early && !early.off) || set ? ` (full and by on the ${tack} tack)` : ""}`;
}

// ---- "Is there truly no way to get those poor devils off?" ----

const thereAre = (n: number, hurt = ""): string => `There ${n === 1 ? "is one" : `are ${countWords(n)}`} of them on the beach yet${hurt}`;

/** The first lieutenant's to answer: how it stands with the men on the beach, and what an ordinary order would still do for them. */
export function wayOffAnswer(world: World): string {
  const p = soldiersOf(world), f = p?.ferried;
  if (!p || !f) return partyAnswer(world);
  const have = f.aboard ? ` We have ${countWords(f.aboard)} aboard${hurtAboard(world)}.` : "", there = (n: number) => thereAre(n, hurtAshore(world, n));
  if (p.where !== "ashore") return `They're off, sir: all ${countWords(p.count)} of them are aboard, and there's nobody left on the beach.`;
  const leave = leaveStands(world);
  if (leave) return leave;
  if (soldiersGone(world) || (!p.place && !onErrand(world, "land") && flatDries(world) < world.t)) {
    const boats = ferryLeft(world);
    return `Not now, sir. There's too little water for a boat to come to them, and nothing but mud where it was, to a man's waist.${boats ? ` The last ${numberWords(boats)} that we could get are in our boats.` : ""}${have} The rest must shift for themselves, and I hope they may be let alone.`;
  }
  if (!p.place) return notDownYet(world, f.downAt !== undefined);
  const left = ferryLeft(world), beach = onBeach(world), wood = inTheWood(world);
  if (!left && wood) return `Not from out here, sir. All who came down to the beach are aboard, ${countWords(f.aboard)} of them. The other ${countWords(wood).replace(/^an? /, "")} are in the wood, and their officer won't put them on the open sand without a ship in the pool.${shipIn(world)}`;
  if (!beach) return `They're off the beach, sir: the last ${numberWords(left)} of them are in our boats now.${have}`;
  if (atFerry(f) || onErrand(world, "take-off")) return `We're at it now, sir. ${there(beach)}${f.outside && !outsideTheBar(world) ? ", and the boats are to come out to us over the bar, as you ordered" : ", and the boats are going to and fro for them"}.${have} (how many trips can we make?)`;
  return `${stillThere(world, beach)}${have}`;
}

/** None has come down yet: they wait for the four to be landed, and most of them for a ship in the pool. */
function notDownYet(world: World, coming: boolean): string {
  if (coming) return "They're not lost yet, sir: they're on their way down to the beach now, and the boats can go in for them as soon as they're there.";
  const yet = "They're not lost yet, sir. They come down to the beach when the four have been put ashore";
  if (!outsideTheBar(world)) return `${yet}, and with the ship in here the boats can go to and fro for them as long as the tide lets us.`;
  if (marksSeen(world) && !tooFarForLight(world)) {
    const bar = barWater(world);
    if (bar && bar.from < marksUntil(world)) return `${yet}, and all of them will come for a ship in the pool. If we're in by the light, the boats can go to and fro for them. From out here it would be one load and no more.`;
  }
  const n = backWithFour(world);
  return n ? `They're not lost yet, sir. ${upperFirst(numberWords(n))} of them will be waiting with the friends who meet the four, and can come back in the boats that land them, if we lose no time over it. The rest won't leave the wood without a ship in the pool.${shipIn(world)}`
    : `Not from out here, sir. They come down when the four have been put ashore, and by then there'd be no water for a boat to bring any of them off.${shipIn(world)}`;
}

/** Whether the ship herself could go in for them yet, from outside. */
function shipIn(world: World): string {
  const bar = tideOnBar(world), left = barLeft(world);
  if (marksSeen(world)) return "";
  if (left) return ` There's water on the bar for the ship for ${left} yet, but no light to see the marks by. She'd have to feel her way in by the compass and the lead, and I'd not answer for her.`;
  return bar && !left ? ` And the ship can't go in for them: there's no water on the bar for her till ${aboutTimeWords(bar.from)}.` : "";
}

/** Men on the beach, and no boat at the work. */
function stillThere(world: World, beach: number): string {
  const there = (n: number) => thereAre(n, hurtAshore(world, n));
  const p = soldiersOf(world)!, f = p.ferried!, me = ours(world), t = tripsFor(world), out = outsideTheBar(world), bar = barWater(world);
  const boats = (t?.boats ?? []).filter((b) => wouldSend(world, b.id)), able = boats.filter((b) => b.trips === undefined || b.trips > 0);
  if (!out && !boatAlongside(world) && !me.crew.moored && !me.ship.aground && !me.anchors?.some((a) => a.where === "down")) return `${there(beach)}, sir. But I can't put a boat in the water for them with way on the ship, and there's no lying to in the channel: she'd have to come to an anchor again first.`;
  if (!boats.length) return `${there(beach)}, sir, and we've no boat here to send for them.${guideAway(world) ? " (recall the jolly boat)" : ""}`;
  if (able.length) {
    const order = able.length > 1 ? (able.some((b) => b.id === LAUNCH) ? "send all the boats for the soldiers" : "send the cutter and the jolly boat for the soldiers") : `send the ${able[0]!.id === "jolly-boat" ? "jolly boat" : able[0]!.name} for the soldiers`;
    const counted = able.every((b) => b.trips !== undefined), room = able.reduce((n, b) => n + (b.trips ?? 0) * b.holds, 0);
    const some = counted && room < beach ? `There's time for some of them yet, sir, but not for all: ${countWords(room)}, at the most, of ${theCount(beach)} on the beach.` : `There's time for it yet, sir. ${there(beach)}.`;
    return `${some}${t!.shut ? " The bar has shut on us, and they needn't hurry back for the tide." : ""} (${order})`;
  }
  const first = boats[0]!;
  if (tooShoalFor(world, p, first.id)) return `${there(beach)}, sir. ${flatDries(world) < world.t ? "But there's too little water now" : `But by ${aboutTimeWords(flatDries(world))} there'll be too little water`} for a boat to come to them, and one sent now would be too late.`;
  // By the captain's own order they come out to the ship: her tide is no matter to them.
  if (f.outside && !out) return `There's time for it yet, sir, since they're to come out to us over the bar. ${there(beach)}. (${sendThem(world)})`;
  if (out || !bar) return `${there(beach)}, sir, and there's no time for a boat to be in and out again before the water leaves that beach.`;
  // Inside, and the tide is what ends it: what his own way costs. One boat more goes at the captain's word (ferry.ts, `heldFor`).
  const back = world.t + tripTakes(world, p, first.id), lost = back > bar.until;
  return `I've no way to offer you that doesn't put the ship in hazard, sir. ${there(beach)}. If the ${first.name} went in now she'd be alongside again about ${aboutTimeWords(back)}, and the bar shuts at ${tillWords(bar.until)}: ${lost ? "the ship would be shut in here till the morning tide" : "we might not get the ship out"}. It's for you to say whether she goes. (send the ${first.name} for the soldiers)`;
}

// ---- "Where would you put this pool? Mark it for me." ----

/** By his marks and the angle between them, and by nothing else: it is on no chart, and it is the captain who puts it on his. */
export function poolMarksAnswer(world: World): string {
  const c = world.channel;
  if (!c) return "I know of no pool here, sir.";
  const moored = !!ours(world).crew.moored, said = (words: string) => `Pilot: ${words}`, sir = "Captain";
  if (moored && channelStage(world) === "pool") return said(`She's lying in it, ${sir}.`);
  if (nearPool(world) || knownInPool(world)) return poolWords(world);
  const at = orderedPlace(world, POOL), wrong = at && poolWrong(at);
  const marked = !at ? " I've nothing but the marks to give you. Rule the one, lay the angle upon it, and where they meet is the pool. (how do I find the pool?)" : wrong ? " By those marks it isn't where you have it on your chart. (how do I find the pool?)" : " You have it so upon your chart now, and I'd put it nowhere else.";
  return said(`On the line in, ${sir}, ${compassWords(c.line)}, with the white rock and the mill in one, and at the place upon it where the ruined spire stands ${numberWords(POOL_ANGLE)} degrees from the mill. It's on no chart: yours has sand there.${marked}${marksSeen(world) ? "" : " But there's no light to see any of them by now."}`);
}
