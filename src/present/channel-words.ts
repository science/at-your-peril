/** What is said of the jolly boat in the pilot's channel, and of the two lights (channel-lead.ts; the-pilots-channel.md, PC7). By docs/references/period-language.md. Invented. */
import { nobodyUp } from "../orders/kergoat-leave.ts";
import { leaveStands } from "./kergoat-words.ts";
import * as Maths from "../core/maths.ts";
import { tripsFor } from "../orders/trips.ts";
import { countWords, numberWords, listWords } from "../core/words.ts";
import { compassWords, norm360, POINT } from "../core/angles.ts";
import { aboutTimeWords, tillWords } from "../core/clock.ts";
import { byTheLine } from "../coast/pilots-bay.ts";
import { marksAsSeen } from "../orders/channel-sight.ts";
import { barLeft, barWater, channelStage, nearPool, knownInPool, marksUntil, outsideTheBar, guideAway, marksSeen, sailsSet, sweepsServe } from "../orders/channel.ts";
import { entryUnlaid, POOL, POOL_ANGLE } from "../orders/channel-entry.ts";
import { orderedPlace } from "../orders/level-orders.ts";
import { wayIn } from "../orders/channel-way.ts";
import { beatAnswer } from "./beat-words.ts";
import { barWithin, planHelp } from "./entry-words.ts";
import type { RockAnswer } from "../orders/rock-light.ts";
import { lightsLie, outCourse, wayOpens, yardsOff, type GuideAnswer, type LightsLie } from "../orders/channel-lead.ts";
import { NEARER, tooFarForBoats, type LiesOut } from "../orders/channel-lie-outside.ts";
import type { Meets } from "../orders/channel-meet.ts";
import { darkStep, outOrders, toDo, sailServes } from "../orders/channel-aims.ts";
import { aimAbout } from "../orders/kept.ts";
import { hisLine, LINE, lineFirst, overFirst, sailForOut } from "../orders/to-the-line.ts";
import { boatName } from "../orders/boats.ts";
import { flatDries, GETTING_OUT, onBeach, shuttles, soldiersOf } from "../orders/ferry.ts";
import { rangeWords } from "../core/distance.ts";
import { errandBoat } from "../orders/landing.ts";
import { levelStep } from "../orders/level-orders.ts";
import { ours, type World } from "../orders/world.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { orderedDistanceWords } from "../orders/bearing-words.ts";
import { rateWords, setTowards } from "../orders/tide-set.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";

/** The pilot answers for the channel. */
const asked = (words: string): string => `Pilot: ${words}`;

/** "Is there water on the bar?" */
export function barWords(world: World): string {
  const bar = barWater(world), left = barLeft(world), far = barFar(world);
  if (!world.channel) return "There's no bar here that I know of, sir.";
  if (!bar) return asked("Not on this tide, Captain.");
  if (left) return asked(`There's water on the bar for her now, Captain, and there will be for ${left} yet.${lightToo(world)}${far}`);
  const from = aboutTimeWords(bar.from), until = tillWords(bar.until);
  return asked(`Not yet, Captain. She'll have enough from ${from} until ${until}.${lightThen(world)}${far}`);
}

/**
 * "Where is the bar?" The pilot tells it by where the entry is, and by when there is water to pass over it (T280; the user, 2026-12-29: "you can enter the channel only from the west,
 * where the sandbar is lower, and by 415pm today you should have enough water to pass over"). It is drawn for nobody who has not asked. Once she is over it, how far off and which way.
 */
export function barPlaceWords(world: World): string {
  const c = world.channel;
  if (!c) return "There's no bar here that I know of, sir.";
  const sir = "Captain", at = byTheLine(reckonedOf(world)).along, say = (words: string) => asked(words);
  if (at > c.bar.along - CABLE) {
    const off = Math.abs(at - c.bar.along);
    return say(off < CABLE ? `We're upon it now, ${sir}.` : `The bar's ${orderedDistanceWords(off / NAUTICAL_MILE)} from us, ${compassWords(norm360(c.line + 180))}, on the line of the rock and the mill. ${waterThere(world)}`);
  }
  return say(`It lies across the mouth of the channel, ${sir}, ${barWithin(world)} within the entry. The sands dry higher on both sides of it, and there's no other place where she can pass over them. Come to the entry from the westward, for the flood will set her to the east. ${waterThere(world)} (${entryUnlaid(world) ? "how do I find the entry?" : "make for the entry"}; draw the bar)`);
}

/** "When must we weigh?", "how long can we stay here?": the hour, by what it takes to get her out, and when the bar shuts. Outside the bar there is nothing to be got out of, and the water on it is told. */
export function weighByWords(world: World): string {
  const bar = barWater(world), sir = "Captain";
  if (!world.channel || !bar || outsideTheBar(world)) return barWords(world);
  const say = (words: string) => asked(words), until = tillWords(bar.until), by = bar.until - GETTING_OUT;
  if (world.t < bar.from) return say(`The bar's shut on us, ${sir}, till about ${aboutTimeWords(bar.from).replace(/^about /, "")}. We must be under way to go out with the first of it.`);
  const takes = `It takes about ${minutesOf(GETTING_OUT)} to weigh her and work her out, ${sir}, and the bar shuts at ${until}.`;
  return say(world.t < by ? `${takes} We should weigh by ${tillWords(by)}, and sooner is safer.` : `${takes} We should be weighing now.`);
}
const minutesOf = (s: number): string => `${numberWords(Math.round(s / 60))} minutes`;

/** "Can we anchor outside the sands?": what is gained and given up by it, and nothing done. */
export function lieOutQuestion(world: World): string {
  if (!world.channel) return "I know of no sands here for her to lie outside of, sir.";
  if (!outsideTheBar(world)) return "We're inside the sands now, sir: she'd have to go out over the bar first.";
  return "We can, sir, and the ship would be in no danger. But the boats would have a long pull of it: they could land the four, and bring a load of the soldiers back with them, and there would be water at the beach for that trip and no other. The rest would be left. (anchor outside the sands)";
}

/** When there is water on the bar for her, in a sentence. */
function waterThere(world: World): string {
  const bar = barWater(world), left = barLeft(world);
  return !bar ? "There won't be water enough for her to pass over it on this tide." : left ? `There's water enough for her to pass over it, and there will be for ${left} yet.` : `There'll be water enough for her to pass over it from ${aboutTimeWords(bar.from)} until ${tillWords(bar.until)}.`;
}

/** Short of the bar, how long the marks will be seen, which is as much to a ship going in as the water is. */
function lightToo(world: World): string {
  if (channelStage(world) !== "offing" || world.service?.ended) return "";
  if (!marksSeen(world)) return " But there's no light for the marks, and I would not take her in without them.";
  const s = marksUntil(world) - world.t;
  return s < 2 * 3600 ? ` There's light enough for the marks for about ${numberWords(Math.max(5, Math.round(s / 300) * 5))} minutes.` : "";
}

/** The same before there is water: till when, if it is to be to-day. */
function lightThen(world: World): string {
  const until = marksUntil(world);
  return channelStage(world) !== "offing" || world.service?.ended || !marksSeen(world) || until === Infinity ? "" : ` There'll be light enough for the marks until ${aboutTimeWords(until)}.`;
}

/** How far it is along the line, by his reckoning; empty when she is as good as on it. */
function barFar(world: World): string {
  const off = world.channel ? Math.abs(world.channel.bar.along - byTheLine(reckonedOf(world)).along) : 0;
  return off < CABLE ? "" : ` The bar's ${orderedDistanceWords(off / NAUTICAL_MILE)} from us.`;
}

/** "How far is the pool?", "make for the pool": there is no course to be laid to it by a chart that shows sand there. */
export function poolWords(world: World): string {
  const c = world.channel;
  if (!c) return "I know of no pool here, sir.";
  if (nearPool(world)) {
    const words = (sir: string) => `It's close by, ${sir}, and I can't put it nearer than that by eye. The sextant will: ${POOL_ANGLE} degrees from the spire to the mill, with the rock and the mill in one.`;
    return asked(words("Captain"));
  }
  if (ours(world).crew.moored && channelStage(world) === "pool") return "We're lying in the pool now, sir.";
  if (channelStage(world) === "pool" && knownInPool(world)) return "By the log we should be in the pool now, sir. (let go the anchor)";
  // By the spire's angle, or by his reckoning with the light gone.
  const on = marksAsSeen(world)?.on ?? byTheLine(reckonedOf(world)).along, cables = Math.max(1, Math.round(-on / CABLE)), far = `${numberWords(cables)} cable${cables === 1 ? "" : "s"}`;
  return asked(`The pool's ${far} up from us, Captain, and your chart shows it as sand. There's no course to it but the line: ${compassWords(c.line)}, with the rock and the mill in one. (how do the marks stand?)`);
}

/** "Where is the jolly boat?" */
export const jollyWhere = (world: World): string => jollyOut(world) ?? "The jolly boat's aboard, sir.";

/** Called back with the sands dry between: " She'll come back to us when there's water over the sand, at about two in the morning." */
function backWithWater(world: World): string {
  if (!world.channel?.guide?.home) return "";
  const t = wayOpens(world);
  return ` She'll come back to us when there's water over the sand${t === null ? "" : `, at ${aboutTimeWords(t)}`}.`;
}

/** Where she is, away with her light or for the soldiers: a place on the water then, and no vessel of the world's; null when she is not away so. */
export function jollyOut(world: World): string | null {
  const g = world.channel?.guide;
  switch (g?.stage) {
    case "lowering": return "They're lowering the jolly boat now, sir.";
    case "going": return `The jolly boat's pulling down ${g.want === "lie" ? "to the bar" : "to her place ahead of us"}, sir, and she'll show her light when she's there.`;
    case "lying": return `The jolly boat's lying at the bar, sir, and showing us her light.${backWithWater(world)}`;
    case "leading": return `The jolly boat's ahead of us, sir, and showing us her light.${backWithWater(world)}`;
    case "coming": return "The jolly boat's on her way back to us, sir.";
    default: return jollyFetching(world);
  }
}

/** Where she is on her trips for the soldiers (ferry.ts); null when she is not on them. */
function jollyFetching(world: World): string | null {
  const b = soldiersOf(world)?.ferried?.jolly;
  if (b?.back === "going") return `The jolly boat's ${b.stage === "loading" ? "at the beach, sir, putting M. de Kergoat's men ashore" : "pulling in to the beach, sir, to put M. de Kergoat's men ashore"}.`;
  switch (b?.stage) {
    case undefined: return null;
    case "lowering": return "They're lowering the jolly boat now, sir, to go in for the soldiers.";
    case "in": return soldiersOf(world)!.place ? "The jolly boat's pulling in to the beach for the soldiers, sir." : "The jolly boat's gone in with the cutter, sir, to bring back what she holds of the soldiers.";
    case "loading": return "The jolly boat's at the beach, sir, taking the soldiers in.";
    case "out": return `The jolly boat's coming off to us, sir${b!.load ? `, with ${numberWords(b!.load)} of them` : ""}.`;
    case "emptying": return nobodyUp(soldiersOf(world)!.ferried!) ? `The jolly boat's alongside, sir, with ${numberWords(b!.load ?? 0)} of them sitting in her.` : "The jolly boat's alongside, sir, and her people coming up the side.";
  }
}

/** The jolly boat ordered in when she is away from the ship: where she is, and the order that has her back. Null when she is aboard. */
export const jollyAway = (world: World): string | null => guideAway(world) || jollyFetching(world) ? `${jollyWhere(world)} (recall the jolly boat)` : null;

/** What it costs to have the jolly boat at the beach when the ship goes out in the dark. */
export const NO_LIGHT = "But she can't be in two places: with her at the beach there's no light at the bar for us to go out by.";

/** "Can the boats meet us outside?": that it can be done, and nothing ordered. */
export function meetOutQuestion(world: World): string {
  if (!world.channel) return "There's no bar here to meet them outside of, sir.";
  if (outsideTheBar(world)) return "We're outside the bar now, sir, and they'll come to us here.";
  // The bar serves a boat for an hour after the ship; it is the beach that has no water for her (ferry.ts, `flatDries`; T277).
  const dry = flatDries(world);
  if (dry <= world.t) return "They could come out to us over the bar, sir, but there's no water left for them to come to the beach by, and nobody to be had from it.";
  return `They can, sir: there's water on the bar for the boats after it has shut on the ship. But there'll be none for them to come to the beach by after ${tillWords(dry)}, and they must have their men in them and be off it before that. It's a long pull for them in the dark, with the boats full. (have the boats meet us outside)`;
}

/** "The cutter, the jolly boat and the launch". */

/** How the boats are told of it: those alongside by word of mouth, those away by two lanterns, which they find her by after (the user, 2026-12-29). */
function toldOf(r: Meets & { ok: true }): string {
  const both = (n: string[]) => listWords(n.map((x) => `the ${x}`)), own = r.away.length > 1 ? "their officers" : "her officer", they = r.away.length > 1 ? "they" : "she";
  const near = r.near.length ? `I'll tell ${both(r.near)}${r.away.length ? "" : `, and ${r.near.length > 1 ? "they'll" : "she'll"} come out to us over the bar`}.` : "";
  if (!r.away.length) return `${near} ${r.night ? "While they're away" : "After dark"} I'll have two lanterns over the stern, hooded to seaward, for them to find us by.`.trim();
  if (r.night) return `${near} I'll show ${both(r.away)} two lanterns over the stern, hooded to seaward: I settled it with ${own} that two lights would mean we're going out, and ${they}'d come after us over the bar. They'll stay up for ${r.away.length > 1 ? "them" : "her"} to find us by.`.trim();
  return `${near} I'll tell ${both(r.away)} as ${r.away.length > 1 ? "they come" : "she comes"} alongside. After dark I'll show two lanterns over the stern as well, hooded to seaward: ${own} will take it that we're going out, and find us by them.`.trim();
}

/** "Have the boats meet us outside" (channel-meet.ts): done, and what there is against it. */
export function meetOutsideWords(world: World, r: Meets): string {
  if (r.ok) return `Aye aye, sir. ${toldOf(r)} It's a pull of ${rangeWords(r.nm)} in the dark with the boats full, and we'll have no news of them till they're alongside.${r.dark ? ` ${NO_LIGHT.replace("But she", "And the jolly boat")}` : ""}${r.four ? " We've the four aboard yet, sir." : ""}`;
  switch (r.why) {
    case "no bar": return "There's no bar here to meet them outside of, sir.";
    case "nobody": return "There's nobody on the beach for the boats to fetch, sir.";
    case "in the wood": return "The soldiers aren't down on the beach yet, sir: till they are, there's nobody for the boats to bring out to us.";
    case "gone": return leaveStands(world) ?? "There's no water left for a boat to come to them, sir: they must be left.";
    case "outside": return "We're outside the bar now, sir, and they'll come to us here.";
    case "shut": return `The bar's shut on her till ${aboutTimeWords(r.opens)}, sir: the boats could get out over it, and we can't.`;
  }
}

/** "cutter's", "cutter and the launch are": of the boats that are away, after "The". */
export const theyAre = (boats: readonly string[]): string => `${listWords(boats.map((n, i) => (i ? `the ${n}` : n)))}${boats.length > 1 ? " are" : "'s"}`;

/** Who would be left by going now: a boat of ours away, or the men on the beach that the tide still serves for. Null when it is nobody. The jolly boat gone ahead with her light is left by nobody: she leads. `boatsTold`: the boats have been spoken of already, and only the men are to be. */
export function leftBehind(world: World, boatsTold = false): string | null {
  if (soldiersOf(world)?.ferried?.outside) return null; // they are to come out after her, by his order
  const p = soldiersOf(world), boat = errandBoat(world), away = boatsTold ? [] : [...(boat ? [boatName(ours(world).cls, boat.id)] : []), ...shuttles(p?.ferried).map((id) => boatName(ours(world).cls, id))];
  const men = p?.where === "ashore" && p.place && p.ferried!.held !== "told" && p.ferried!.toldLeft !== onBeach(world) && !tripsFor(world)?.boats.every((t) => t.trips === 0) ? onBeach(world) : 0; // none could be off in time: he has been told that
  if (!away.length && !men) return null;
  const boats = away.length ? `The ${theyAre(away)} not back yet, sir` : "", there = men ? `there are ${countWords(men)} of the soldiers on the beach yet` : "";
  return boats && there ? `${boats}, and ${there}.` : boats ? `${boats}.` : `There are ${there.slice("there are ".length)}, sir.`;
}

/** "Anchor outside the sands": what the master does of it, and then, once, what the first lieutenant says that he gives up by it (the user, 2026-12-28: the safe way "isn't terrible"). */
export function lieOutsideWords(world: World, r: LiesOut, told: boolean): { master: string; lieutenant?: string } {
  const bar = barWater(world), light = marksUntil(world), still = marksSeen(world) && !!bar && bar.from < light;
  const gives = told ? undefined : `The boats will do it from there, then, sir, when their friends show the light: the four in the cutter, and the jolly boat in with her, and one load of the soldiers back in the two of them, for there'll be water for one trip and no more. The rest are left.${still ? ` If you think better of it, the marks can be seen till ${light < Infinity ? aboutTimeWords(light) : "the light goes"}. (make for the entry)` : ""}`;
  const more = gives ? { lieutenant: gives } : {};
  switch (r.how) {
    case "none": return { master: "I know of no sands here for her to lie outside of, sir. Give me a depth, and I'll anchor her in it. (anchor in ten fathoms)" };
    case "aground": return { master: "She's fast on the sand, sir: she must be got off before she'll lie anywhere. (what would you advise?)" };
    case "inside": return { master: `We're inside the sands now, sir: she'd have to go out over the bar first.${toDo(outOrders(world, sweepsServe(world)))}` };
    case "there": return { master: "Aye aye, sir. She lies outside the sands now, and shall stay there.", ...more };
    case "far": return { master: `She's outside them now, sir, but too far off for the boats, and to see their friends' light. I'd weigh, and anchor her off the entry: from there they can land the four, and bring off one load of the soldiers. (${NEARER})` };
    case "dries": return { master: `Aye aye, sir. But she'll sit down where she lies now, at ${aboutTimeWords(r.at)}: I'd shift her farther out. (weigh anchor; then anchor outside the sands)`, ...more };
    case "here": return { master: `Aye aye, sir. I'll bring her to an anchor here, outside the sands, in ${numberWords(r.fathoms)} fathoms or thereabouts.`, ...more };
    case "bound": return { master: `Aye aye, sir. I'll take her down ${tooFarForBoats(world) ? "toward" : "to"} the entry, and anchor her outside the sands in ${numberWords(r.fathoms)} fathoms or thereabouts, where she'll float at low water.`, ...more };
  }
}

/** The landing left for the night from inside the bar: she is to be got out first, and by what orders. */
export function outFirstWords(world: World): string {
  if (ours(world).ship.aground) return "She's fast on the sand, sir: she must be got off it, and out over the bar, before we can give it up and go. (what now?)";
  return `We must get her out over the bar first, sir.${toDo(outOrders(world, sweepsServe(world))) || " (what now?)"}`;
}

/** "Stand out to sea", from inside the bar: it is by the channel, and not at a word. Null outside it. */
export function standOutAnswer(world: World): string | null {
  const stage = channelStage(world);
  if (!world.channel || !stage || stage === "offing" || ours(world).ship.aground) return null;
  return `The way out from here is by the channel, sir, ${compassWords(world.channel.line + 180)}.${toDo(outOrders(world, sweepsServe(world)))}`;
}

/** What he would advise on the way in by daylight: the boards or the course to the entry, and from there the line. Null once he is making for it. */
function adviceIn(world: World): string | null {
  const way = wayIn(world), o = ours(world).order;
  if (!way) return null;
  if ("words" in way) return way.words;
  return o?.status === "active" && o.spec.kind === "make-for" ? null : `I'd make for the entry while we've the light for the marks, sir. ${beatAnswer(world, way.go).replace(", sir", "")}`;
}

/** "What would you advise?", going out: which way she wants to go and how she is to be got there. Null where he has nothing of the channel to say. */
export function channelAdvice(world: World): string | null {
  const c = world.channel, v = ours(world);
  if (c && !v.ship.aground && channelStage(world) === "offing" && (entryUnlaid(world) || (c.planning && !orderedPlace(world, POOL))) && marksSeen(world) && !world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore")) return planHelp(world);
  const inward = adviceIn(world);
  if (inward) return inward;
  // The light gone before she was in the pool: of the channel still, and not of the cove, which is over the sands from here (the second newcomer: sent in to it).
  const dark = v.crew.moored || v.ship.aground || !world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ship") ? null : darkStep(world);
  if (dark) return dark.remind ?? dark.aim;
  if (!c || v.ship.aground || (channelStage(world) ?? "offing") === "offing" || !world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore")) return null;
  if (v.crew.moored) return levelStep(world)?.remind ?? null;
  const out = c.line + 180, l = lightsLie(world), under = sweepsServe(world) && sailsSet(v);
  const off = l && Math.abs(l.off) >= l.near ? l : null, up = off && Maths.sin(((world.wind.meanDir - out) * Math.PI) / 180) * (off.toward === "west" ? -1 : 1) > 0;
  const steer = compassWords(outCourse(world));
  if (off && under && up) return `She wants to go to the ${off.toward}, sir, and she'll lie no higher under sail. I'd have the sail off her, and bring her up to it with the sweeps. (take in all sail; out sweeps; steer ${steer})`;
  const over = aimAbout(world, LINE) ? null : overFirst(world), sailsFor = sailForOut(world) === "topsails" ? "the topsails" : "all plain sail";
  if (over) return `She lies too far to the ${over} to go out from here, sir: she'd have the bank on that side ahead of her. I'd have her over to the line under the sweeps first${sailServes(world) ? `, and set ${sailsFor} there. (pull her over to the line; set ${sailsFor})` : ". (pull her over to the line)"}`;
  if (aimAbout(world, LINE)) return `I'm pulling her up to the line now, sir, under the sweeps. I'd have no sail on her till she's there.`;
  if (sailServes(world) && (hisLine(world) || lineFirst(world))) return `I'd have her up to the line under the sweeps first, sir, and set ${sailForOut(world) === "topsails" ? "the topsails" : "all plain sail"} there: she's no way on her, and where she lies she'd fall off on to the sand as they filled. (pull her up to the line; set ${sailForOut(world) === "topsails" ? "the topsails" : "all plain sail"})`;
  if (sailServes(world) && sailForOut(world) !== "topsails") return `I'd set all plain sail, sir: with the wind so far ahead her head would fall off under the topsails alone. (set all plain sail; steer ${steer})`;
  if (sailServes(world)) return `I'd set the topsails, sir: she'll lie the channel under them, and make twice what she does under the sweeps. (set the topsails; steer ${steer})`;
  if (off) return `She wants to go to the ${off.toward}, sir. I'd steer ${steer} ${off.by === "both" ? "till the lights come opposite" : `till ${off.by === "boat" ? "her light bears" : "the light on the rock bears"} ${lightBears(world, off.by)}`}.`;
  return `I'd steer ${steer}, sir${l ? `, and keep ${l.by === "both" ? "the two lights opposite" : `${l.by === "boat" ? "her light" : "the light on the rock"} bearing ${lightBears(world, l.by)}`}` : ""}${under ? ". She'd be safer under the sweeps: with sail on her she'll lie no higher than this if she's set to leeward" : ""}.`;
}


/** The master, lying off the entry with the stream setting her past it (channel-set.ts). */
export function setWords(f: Record<string, string>): string {
  const mins = (n: number) => n <= 1 ? "a minute" : `${numberWords(n)} minutes`, where = `${setTowards(Number(f.toward))}, ${rateWords(Number(f.kn))}`;
  if (f.how === "late") return `She's been set too far to leeward, sir: ${f.back ? `it would be ${mins(Number(f.back))} and more in beating up to the entry` : "she'd not work up to the entry against this stream"}, and there'd not be light enough left to take her in by the marks. The boats can do it from outside. Shall we anchor outside the sands, and leave it to them?`;
  if (f.how === "gone") return `She's set to leeward of the entry now, sir, and must beat up to it: about ${mins(Number(f.back))}, and longer the longer she lies here. If she's to be in the pool by the light, we must be about it ${Number(f.within) <= 1 ? "now" : `within ${mins(Number(f.within))}`}. Shall we fill, and make for the entry?`;
  return `She'll not keep her place lying here, sir. The tide and the wind are setting her ${where}, and in about ${mins(Number(f.fetches))} she'll not fetch the entry without beating up to it. Shall we fill, and ${f.tack ? `stand off on the ${f.tack} tack, to keep to windward till the pilot calls us in` : "make for the entry"}?`;
}

/** An event of hers, told. */
export function jollyWords(what: string): string {
  switch (what) {
    case "lying": return "The jolly boat's light, sir, right down the channel: she's lying at the bar. (how do the lights stand?)";
    case "leading": return "The jolly boat's in her place, sir, two hundred yards ahead, and showing us her light. (how do the lights stand?)";
    case "rock": return "There's a light on the white rock, sir, low down and steady: they've set the lantern there. (how do the lights stand?)";
    case "close": return "We're coming up on the jolly boat, sir: she can't pull so fast as this. Have some way off her.";
    case "water": return "There's water over the sand for the jolly boat, sir, and she's coming back to us.";
    case "way-on": return "The jolly boat can't take our line, sir, with this way on us. Shall we heave to for her? (heave to)";
    default: return "The jolly boat's alongside, sir, and her light's out.";
  }
}

/** The answer to the order that sends her. */
export function guideWords(want: "lie" | "lead", r: GuideAnswer): string {
  if (!r.ok) {
    switch (r.why) {
      case "no channel": return "There's no channel here to send her down, sir.";
      case "not in it": return "We're not in the channel, sir: she'd be no use to us out here.";
      case "way on": return "We've too much way on to lower her, sir. Bring us down to two knots, and she can go. (make two knots)";
      case "at it": return want === "lie" ? "She's at it now, sir, or on her way there." : "She's leading us now, sir, or getting to her place.";
    }
  }
  if (r.stays) return "A light to the jolly boat, aye aye, sir: she's to stay where she is, and not come back to us yet.";
  const takes = `${numberWords(r.minutes)} minute${r.minutes === 1 ? "" : "s"}`, go = "The jolly boat, aye aye, sir, with one of my mates in her, a pole and a dark lantern.";
  if (r.after) return `The jolly boat, aye aye, sir, as soon as she has put her soldiers aboard. One of my mates will go down into her then with a pole and a dark lantern, and she'll want about ${takes} more to ${want === "lie" ? "get down to the bar" : "be in her place ahead of us"}.`;
  return want === "lie" ? `${go} She'll want about ${takes} to get down to the bar, sounding as she goes, and she'll show her light to us and to nobody else.${r.late !== undefined ? ` But the bar shuts at ${aboutTimeWords(r.late)}, sir, and she'll not be there before it.` : ""}`
    : `${go} She'll be in her place in about ${takes}, and keep two hundred yards ahead of us. She pulls two knots and a half, sir, and no better: we mustn't go faster.`;
}

/** Yards, as he says them: "fifty yards", "a hundred and fifty yards". */
export const yardsSaid = (y: number): string => `${y < 100 ? numberWords(y) : `${y < 200 ? "a" : numberWords(Math.floor(y / 100))} hundred${y % 100 ? ` and ${numberWords(y % 100)}` : ""}`} yards`;

/** "Ask the soldiers to put a lantern on the white rock" (rock-light.ts): it is the captain's own thought, and the first lieutenant has it done. */
export function rockWords(r: RockAnswer, mill = false): string {
  if (mill && r !== "none") return "There's a road by the mill, sir, and it's half an hour's walk from the beach: a light there would be seen by others before it was seen by us.";
  if (typeof r === "object") return `Aye aye, sir. ${r.goes === "boat" ? "I'll put a dark lantern into the next boat that goes in" : "I'll put a dark lantern into the first boat that goes in"}, with a line to M. de Kergoat to go with it. Two of his men can carry it round by the sand, and set it in the lee of the rock, dark to the land. They'll want a quarter of an hour for it from when the boat's at the beach.${r.goes === "boat" ? "" : " (send the jolly boat for the soldiers)"}`;
  switch (r) {
    case "none": return "There's no such rock here that I know of, sir.";
    case "nobody": return "There's nobody ashore now to set it for us, sir.";
    case "no-water": return "There's no water left for a boat to take it in to them, sir.";
    case "asked": return "It's in hand, sir. They'll show it when they've carried it round.";
    case "burning": return "It's burning now, sir. (how do the lights stand?)";
  }
}

/** On the line, by whichever lights there are. */
export const lightsOn = (f: { by?: string }): string => (f.by === "boat" ? "The jolly boat's light bears as it should" : f.by === "rock" ? "The light on the white rock bears as it should" : "The two lights are opposite");
/** What one light bears from the line: the way out to the boat's, and the way in to the rock's. */
const lightBears = (world: World, by: "boat" | "rock" | "both"): string => compassWords(norm360(world.channel!.line + (by === "rock" ? 0 : 180)));

/** "How do the lights stand?" */
export function lightsWords(world: World, l: LightsLie): string {
  const on = Math.abs(l.off) < l.near, off = `I judge us ${yardsSaid(yardsOff(l.off))} off the line. She wants to go to the ${l.toward}.`;
  if (l.by === "both") return on ? "The two lights are opposite each other, sir: she's on the line." : `They both lie to ${l.hand}, sir: ${off}`;
  const it = l.by === "boat" ? "The jolly boat's light" : "The light on the white rock", bears = lightBears(world, l.by);
  return on ? `${it} bears ${bears}, sir: she's on the line, as near as the compass can tell it.` : `${it} should bear ${bears}, sir, and lies to the ${l.toward} of that: ${off}`;
}

