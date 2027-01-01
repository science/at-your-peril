/**
 * The officers' answers about a night's service (T218), from what the ship knows: what is asked of us now, the friends'
 * light, the passengers, whether we are seen from the shore, how near the master will take her, and how long she will be.
 */
import { boardingAdvice } from "./boarding-words.ts";
import * as Maths from "../core/maths.ts";
import { trialAdvice } from "./trial-advice.ts";
import { compassWords, norm180 } from "../core/angles.ts";
import { pilotsWord } from "../orders/pilots-word.ts";
import { aboutTimeWords, eveningHour } from "../core/clock.ts";
import { channelStage, inPoolTillDark, marksSeen } from "../orders/channel.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { countWords, numberWords, theCount, upperFirst } from "../core/words.ts";
import { bearingWords } from "../orders/bearing-words.ts";
import { boatName, boatOfficerName, fourBoat, shoreBoat } from "../orders/boats.ts";
import { boatOfficerOf } from "../orders/boat-officer.ts";
import { friendsKnown } from "../orders/before-light.ts";
import { seatedIn } from "../orders/seats.ts";
import { seatedWords } from "./boat-now.ts";
import { leaveStands } from "./kergoat-words.ts";
import { momentOf } from "../orders/clarity.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { mayComeAgain, oneNight } from "../orders/surf-counsel.ts";
import { answerReminder, friendsGone, GROUP_EVERY, lastSeenLantern } from "../orders/lanterns.ts";
import { LANTERN_RANGE } from "../orders/clarity.ts";
import { offThem, toldTomorrow } from "../orders/night-signal.ts";
import { rangeWords } from "../core/distance.ts";
import { onErrand, PULL_RECKONED, type ShoreParty } from "../orders/landing.ts";
import { nearestLand } from "../orders/land-watch.ts";
import { levelStep, servicePlace, standInPoint } from "../orders/level-orders.ts";
import { nearWhy } from "../orders/compile.ts";
import { madeForPoint } from "../orders/orders.ts";
import { ferryLeft, inTheWood, onBeach, soldiersGone, soldiersOf } from "../orders/ferry.ts";
import { ours, type World } from "../orders/world.ts";
import { DAYLIGHT_LUX, luxAt } from "../weather/light.ts";
import { timeWords } from "../exercise/orders.ts";
import { nightFacts } from "../orders/patrol-counsel.ts";
import { luggerSees } from "./patrol-words.ts";
import { runForBar } from "../orders/channel-sand.ts";
import { runForBarWords } from "./sand-words.ts";
import { shifting } from "../orders/shift-berth.ts";
import { groundAdvice } from "./advice.ts";
import { floatsAt } from "../orders/master-asks.ts";
import { prizeAnswer } from "./prize-answer.ts";
import { plainStep } from "./plain-step.ts";
import { andHurt, hurtAboard, hurtCount, hurtOf, inTheLaunch } from "./wounded-words.ts";
import { hurtLeft } from "../orders/hurt-first.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** An aim or a duty in the middle of what an officer says: no capital, and "we" for the captain's "you". */
const low = (s: string) => asOurs(s.charAt(0).toLowerCase() + s.slice(1));
const about = (s: number) => timeWords(Math.max(300, Math.round(s / 300) * 300)).replace(/\d+/g, (n) => numberWords(Number(n)));

/** "What are my orders?", "what now?": the aim of the moment and the order that serves it. Null in a level with none written. `told`: he has had the whole of them lately, and wants the step. */
export function taskAnswer(world: World, told = false): string | null {
  // The first command and thick weather: a plain step, and that the orders may be read (T262).
  // An open-sea fight, boarding and all: what he would order now, for the aim is before the captain on his orders (laying-on.ts).
  if (world.handToHand?.open && !world.handToHand.ended) return boardingAdvice(world, true);
  const prize = prizeAnswer(world);
  if (prize) return prize;
  const plain = plainStep(world);
  if (plain) return plain;
  // In the channel, the pilot's course before anything: it will not wait (a captain on the page, 2026-12-28).
  const his = pilotsWord(world);
  if (his.now === "order" && his.heading !== undefined && marksSeen(world) && !ours(world).ship.aground) return `Renouf would have her ${his.by ? `kept ${his.order}` : his.order}, sir, to bring the marks in one. (${his.order})`;
  const step = levelStep(world), aims = world.aims;
  // Fast aground on the pickup: how she is to be got off, and then what is to be done for the four, which does not wait for it.
  const fast = world.service?.how === "take-off" ? groundAdvice(world) : null;
  if (fast) return `${fast} (${floatsAt(world, ours(world)) === null ? "carry out the kedge" : "wait until she floats; or carry out the kedge"})${step?.task && step.remind ? ` ${step.remind}` : ""}`;
  const ashore = !!world.channel && !!step && !!world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore"); // the landing done, it is no longer said that they are to land them
  const lost = oneNight(world) && friendsGone(world); // nor when they can no longer be landed at all
  // In the pool, or in the channel with the light gone, she is not to be taken in by the marks any more (an independent player's nights, 2027-01-01).
  const at = channelStage(world), isIn = at === "pool" || (!!at && at !== "offing" && !marksSeen(world)), toDo = aims?.filter((x) => !(isIn && /pilot's marks/.test(x)));
  const whole = toDo?.length && !(told && step) && !ashore && !(lost && step) ? `We're to ${toDo.map(low).join(", and to ")}, sir.` : "";
  // The next step is an order he can give: that and no more.
  if (step?.remind && (/^Done:/.test(step.aim) || (world.lanterns?.[0]?.watch?.reported !== undefined && /\)$/.test(step.remind)))) return step.remind;
  if (step && /^Done:/.test(step.aim)) return asDuty(step.aim);
  // The officers wait for his word: said so, and not as an order to himself ("We're to tell the first lieutenant", a playtest).
  const word = step && /^Tell the first lieutenant (whether to .+)\.$/.exec(step.aim)?.[1];
  if (word) return `We're waiting for your word, sir: ${word.replace(": it is", ", and it's")}.`;
  // On the way out: whether she will be there in time, and what would help (T284). With his own question of what to do next, that is the help.
  const run = step && !whole && !shifting(world) ? runForBar(world) : null, bar = run ? runForBarWords(run) : "";
  if (/\((?:let go the anchor|anchor in the pool)\)$/.test(bar)) return bar; // there is no getting her out, and he does not ask whether to
  if (step && bar) return step.remind ? `${bar.replace(/ \([^()]*\)$/, "")} ${step.remind}` : `${asDuty(step.aim)} ${bar}${/\)$/.test(bar) ? "" : " (orders: the whole of them)"}`;
  if (step) return `${whole ? `${whole} ` : ""}${step.remind ?? asDuty(step.aim)} (orders: the whole of them)`;
  return whole ? `${whole} ${trialAdvice(world) ?? "(orders: the whole of them)"}` : null;
}

/** An aim is written to the captain, and said by one of his officers: "take what you can master" is "what we can master", and "your people" are "our people". His leave and his word are his own. */
export const asOurs = (s: string): string => s.replace(/\byour(?! (?:leave|word|orders?|eye)\b)/g, "our").replace(/\byourself\b/g, "ourselves")
  .replace(/\b(shows?|gives?|tells?|sees?|lets?|board|follow|after|to|for|with|of|on|at|from|by|behind|before) you\b(?! (?:are|have|can|will|were|had|may|must|know)\b)/g, "$1 us").replace(/\byou\b/g, "we");
/** The status line's aim, said: "Lie off the cove, darkened, ..." as "We're to lie off the cove, darkened, ..., sir." */
function asDuty(told: string): string {
  // Said by himself, he is not "the first lieutenant" (T284).
  const aim = told.replace(/\bThe first lieutenant will\b/g, "I'll").replace(/\bThe first lieutenant has\b/g, "I have");
  const done = /^Done: (.+?)\.(?: (.+))?$/.exec(aim);
  if (done) return `${cap(done[1]!)}, sir.${done[2] ? ` We're to ${low(done[2]).replace(/\.$/, "")}.` : ""}`;
  if (/^(?:No|There|They|The|It|She|I)\b/.test(aim)) return aim.replace(/\.$/, ", sir.").replace(/^(.*?)\. (.*), sir\.$/, "$1, sir. $2.");
  return `We're to ${low(aim).replace(/\.$/, "")}, sir.`;
}

/** "What am I looking for?", in the pilot's channel by day and not in the pool yet: the marks, and not a light that is hours off (a landsman's play, 2026-12-30). Null when it is the light. */
export function marksSought(world: World): string | null {
  const l = world.lanterns?.[0], stage = channelStage(world);
  if (!stage || stage === "pool" || !marksSeen(world) || !l || world.t >= l.from) return null;
  const from = eveningHour(l.from), later = ` Our friends' light isn't due till ${from.hour} ${from.part}.`;
  return stage === "line" ? `The white rock and the mill behind it, sir: they're to be kept in one, all the way in.${later}`
    : `The pilot's four marks, sir: the ruined spire and the lone tree, which give us the entry, and the white rock and the mill behind it, which come in one there and lead us in.${later}`;
}

/** The friends' light. */
export function lightAnswer(world: World): string {
  const l = lastSeenLantern(world) ?? world.lanterns?.[0], sv = world.service;
  if (!l || !sv) return "I know of no light to look for, sir.";
  if (l.met !== undefined && !sv.ended && onBeach(world)) return `They've no need of a light now, sir: they know us, and there are ${countWords(onBeach(world))} of ${soldiersOf(world)!.name} on the beach yet.`;
  if (sv.ended || l.met !== undefined) return "There'll be no more light tonight, sir: our friends have gone up from the beach.";
  if (l.dry) return "They'll look for no boat now, sir: there's no water left for one to come to them.";
  if (friendsGone(world)) return `They've gone ${oneNight(world) ? "up from the beach" : "home"}, sir: they had no light from us ${oneNight(world) ? "while there was water for a boat to come to them" : "by nine"}.${mayComeAgain(world) ? " They'll come down again tomorrow night. (come back tomorrow)" : ""}`;
  if (toldTomorrow(world)) return "They've had our two lights, sir, and gone home till tomorrow night. (come back tomorrow)";
  if (l.answered !== undefined) return "They showed it, sir, and they've seen our answer: they know we're here.";
  const flashes = `${numberWords(l.flashes)} flashes`, seen = l.watch?.reported !== undefined;
  if (seen) {
    if (l.unseen || l.watch?.lost) return answerReminder(world);
    return `We've seen it, sir: ${flashes}, bearing ${compassWords(l.watch!.bearing!)} at ${aboutTimeWords(l.watch!.at!)}. We've not answered it yet. (answer with one light)`;
  }
  const place = servicePlace(world), from = eveningHour(l.from), due = world.t >= l.from;
  const at = place ? place.name : "the shore";
  const what = `${cap(flashes)} from ${at}, sir, every ${numberWords(GROUP_EVERY / 60)} minutes ${inPoolTillDark(world) ? "as soon as the sun's down" : `${due ? "since" : "from"} ${from.hour} ${from.part}`}; and we answer with one if the boat's to come${oneNight(world) ? "" : ", two for tomorrow night"}.${l.until === undefined ? "" : oneNight(world) ? ` With nothing from us by ${eveningHour(l.until).hour}, when the water leaves that beach, they go up from it.` : " With nothing from us by nine they go home."}`;
  const where = place ? ` It should show ${bearingWords(world, reckonedOf(world), place)} from us.` : "";
  const far = offThem(world) > LANTERN_RANGE ? ` It carries two miles and a half at most, and by the master's reckoning we're ${rangeWords(offThem(world) / NAUTICAL_MILE)} off: we must be nearer.` : "";
  return `${due ? "Nothing yet, sir. " : ""}${due ? what.replace(", sir,", "") : what}${where}${far} The lookouts have their orders: you'll be called when it shows. (wait for the light)`;
}

function partyInHand(world: World): ShoreParty | undefined {
  return world.shoreParties?.find((p) => p.id === world.service?.party) ?? world.shoreParties?.[0];
}


/** Where the soldiers are, and how many are off: "sixteen aboard", "in the wood yet". */
export function soldiersAnswer(world: World): string {
  const men = soldiersOf(world), f = men?.ferried;
  if (!men || !f) return partyAnswer(world);
  if (men.where === "ship") return allOff(world, men);
  const leave = leaveStands(world);
  if (leave) return leave;
  const all = `all ${countWords(men.count).replace(/^an? /, "")} of them`, have = f.aboard ? `${countWords(f.aboard)} aboard${hurtAboard(world)}` : "none aboard", left = ferryLeft(world);
  if (!men.place) return f.downAt !== undefined ? `They're on their way down to the beach, sir, ${all}.` : `They're in the wood yet, sir, ${all}. They come down to the beach when the passengers have been put ashore.`;
  if (inTheWood(world) && !left) return `Of ${men.name} we have ${have}, sir, and the rest are in the wood: they won't come down without a ship in the pool.`;
  if (soldiersGone(world) && !left) return `Of ${men.name} we have ${have}, sir, and the rest must be left: there's no water now for a boat to come to them.`;
  return `There are ${countWords(left)} of ${men.name} to come yet, sir${andHurt(world, left, Math.min(left, hurtLeft(world)))}, with ${have}.`;
}
const allOff = (world: World, men: ShoreParty): string => `${upperFirst(countWords(men.count))} of ${men.name}, sir, and all of them aboard${men.ferried?.hurt ? `, ${countWords(men.ferried.hurt)} of them hurt` : ""}${inTheLaunch(world)}.`;

/** Our people for the shore. */
export function partyAnswer(world: World): string {
  const men = soldiersOf(world), four = world.shoreParties?.find((x) => x.kind === "passengers");
  // The passengers not gone in yet, it is of them that he is asked, though a boat may be taking in the men already (before-light.ts).
  if (men?.where === "ship") return allOff(world, men);
  if (men?.place && (!four || four.where === "ashore")) return `The passengers are ashore, sir. ${soldiersAnswer(world).replace(", sir", "")}`;
  const p = partyInHand(world), sv = world.service, me = ours(world);
  if (!p) return "We've nobody aboard for the shore, sir.";
  const who = p.names?.length ? `${p.names.slice(0, -1).join(", ")} and ${p.names.at(-1)}` : `${numberWords(p.count)} of them`;
  const how = sv?.how === "take-off" ? "take-off" : "land";
  if (onErrand(world, how) || p.where === "boat") {
    const boat = world.ships.find((v) => boatOfficerOf(v)?.landing), id = boat?.id ?? shoreBoat(world), due = boatOfficerOf(boat)?.due;
    const back = due !== undefined ? ` He looks to be back by ${aboutTimeWords(due)}.` : "";
    if (how === "land" && p.where === "ship") return `They're getting down into the ${boatName(me.cls, id)}, sir, with ${boatOfficerName(me.cls, id)}.${back} (next)`;
    return how === "land" ? `They're away in the ${boatName(me.cls, id)} with ${boatOfficerName(me.cls, id)}, sir.${back} We'll know how they've fared when she's alongside. (next)`
      : `${boatOfficerName(me.cls, id)} is away in the ${boatName(me.cls, id)} to fetch them, sir.${back} (next)`;
  }
  const sits = seatedIn(world);
  if (sits?.party.id === p.id) return `They're ${!sits.going ? "in" : sits.going > 0 ? "going down into" : "coming up out of"} the ${boatName(me.cls, sits.boat)}, sir. ${seatedWords(world, sits)}`;
  const place = world.shorePlaces?.find((s) => s.id === (p.place ?? sv?.place));
  const id = how === "land" ? fourBoat(world) : shoreBoat(world), boat = boatName(me.cls, id), officer = boatOfficerName(me.cls, id);
  if (p.where === "ashore") {
    if (how === "take-off") return `They're ashore yet, sir: ${who}. ${officer} will bring them off in the ${boat} when their light's answered. (take off the passengers)`;
    const met = p.met === true ? " Their friends were on the beach to meet them." : p.met === false ? " There was no one on the beach to meet them." : "";
    return `They're ashore${place ? ` at ${place.name}` : ""}, sir, all ${numberWords(p.count)} of them.${met}`;
  }
  if (how === "take-off") return `They're safe aboard, sir: ${who}.`;
  if (sv?.goldLost) return `They're below, sir, wet through: ${who}. The gold's at the bottom, and there's nothing now to land them for.`;
  if (friendsGone(world) && oneNight(world)) return `They're aboard yet, sir: ${who}${p.kind === "passengers" ? ", and their gold" : ""}. There's no water left to land them by, and no other night for it.`;
  const at = reckonedOf(world);
  const pull = place ? `, about ${about(Maths.hypot(place.x - at.x, place.y - at.y) / PULL_RECKONED)}' pull from here` : "";
  const order = place ? ` (land ${p.name} at ${place.name})` : "";
  const gold = p.kind === "passengers" ? " and their gold" : "";
  const lead = `They're aboard yet, sir, and ready to go: ${who}${gold ? `,${gold}` : ""}. ${officer} will take them in, in the ${boat}${pull}`;
  return world.channel && !friendsKnown(world) ? `${lead}, when their friends' light shows and you give the word.` : `${lead}. They want only your word.${order}`;
}

/** How long (s) until it is dark by the sky, or null within a day. */
function untilDark(world: World): number | null {
  const ms = momentOf(world);
  for (let s = 0; s < 86_400; s += 300) if (luxAt(world.origin, ms + s * 1000) < DAYLIGHT_LUX) return s;
  return null;
}

/** Whether they can see us from the shore. */
export function hiddenAnswer(world: World): string {
  const dark = world.sky ? world.sky.dark : luxAt(world.origin, momentOf(world)) < DAYLIGHT_LUX, me = ours(world);
  if (!dark) {
    const left = untilDark(world);
    return `It's daylight, sir: anyone on the cliffs with a glass can see a ship here, and nothing we do will hide her.${left ? ` It will be dark in about ${about(left)}.` : ""}`;
  }
  if (me.lights !== "darkened") return "We're showing our lights, sir: they can be seen for miles. (darken ship)";
  const land = world.coast ? nearestLand(world, reckonedOf(world)) : null;
  const far = land ? `${cap(bearingWords(world, { x: 0, y: 0 }, { x: Maths.sin((land.deg * Math.PI) / 180) * land.m, y: Maths.cos((land.deg * Math.PI) / 180) * land.m }))} is the nearest land. ` : "";
  if (world.sky?.moonUp) return `We're darkened, sir, but the moon's up. ${far}A sharp eye ashore might make out our sails within a mile or two.`;
  if (land && land.m < 4 * CABLE) return `We're darkened, sir, and there's no moon. ${far}They'll hardly see us, but we're near enough to be heard.`;
  const lugger = world.patrol && !world.service?.ended ? luggerSees(nightFacts(world)) : "";
  return `We're darkened, sir, and there's no moon: nobody on the shore will make us out. ${far}${lugger}`.trim();
}

/** How near the place in the orders the master will lie. */
export function howCloseAnswer(world: World): string {
  const place = servicePlace(world);
  if (!place) return "As near as the lead allows, sir: give me a course, and I'll sing out when there's no more than a fathom to spare under her.";
  const at = reckonedOf(world), p = standInPoint(world, place, 0), d = Maths.hypot(p.x - place.x, p.y - place.y);
  const now = `We're ${bearingWords(world, place, at).replace(/^(.*), about (.*)$/, "about $2 $1")} of it now.`;
  const near = d < CABLE ? `I can lay her within a cable of ${place.name}, sir, as the wind is.` : `With the wind here I'd lie no nearer ${place.name} than about ${numberWords(Math.round(d / CABLE))} cables, sir: ${nearWhy(world)}.`;
  const us = Maths.hypot(at.x - place.x, at.y - place.y);
  if (us < d - CABLE) return `${near} ${now} We're closer than I like. (stand off the land)`;
  return us <= d + CABLE ? `${near} ${now} We're near enough, sir.` : `${near} ${now} (take us in closer)`;
}

/** Slower than this (kn) she is getting nowhere. */
const NO_WAY = 0.5;

/** How long until she is where she is going. */
export function arrivalAnswer(world: World): string {
  const me = ours(world), o = me.order, making = o?.status === "active" && (o.spec.kind === "make-for" || o.spec.kind === "bring-to") ? o.spec : null;
  const place = servicePlace(world), kn = toKnots(Math.abs(me.ship.u));
  if (making) {
    const to = making.kind === "make-for" ? madeForPoint(world, making) : madeForPoint(world, { target: making.target });
    const d = Maths.hypot(to.x - me.ship.x, to.y - me.ship.y), name = making.name;
    if (kn < NO_WAY) return `She's hardly moving yet, sir: I'll tell you when she has way on her. ${cap(name)} is ${bearingWords(world, me.ship, to).replace(/^.*, about /, "about ")} off.`;
    const brg = (Maths.atan2(to.x - me.ship.x, to.y - me.ship.y) * 180) / Math.PI;
    const beat = Math.abs(norm180(world.wind.meanDir - brg)) < 60;
    const t = d / Math.abs(me.ship.u);
    return beat ? `An hour or more to ${name}, sir, by my guess: it lies to windward, and we must beat up to it.`.replace("An hour or more", cap(about(t * 1.7)))
      : `About ${about(t)} to ${name}, sir, at ${numberWords(Math.max(1, Math.round(kn)))} ${Math.round(kn) <= 1 ? "knot" : "knots"}, if the wind holds.`;
  }
  if (!place) return "We're not making for any place, sir: she holds her course until you alter it.";
  const at = reckonedOf(world), nm = Maths.hypot(place.x - at.x, place.y - at.y) / NAUTICAL_MILE;
  // To windward it is a beat, reckoned as it is for one she is making: "an hour and a half to beat up there", and "45 minutes" the next minute (played on the page, 2026-12-29).
  const upwind = Math.abs(norm180(world.wind.meanDir - (Maths.atan2(place.x - at.x, place.y - at.y) * 180) / Math.PI)) < 60, time = (nm / 4) * 3600;
  return `We're not making for ${place.name} yet, sir: it bears ${bearingWords(world, at, place)}.${nm > 0.3 ? upwind ? ` It lies to windward: ${about(time * 1.7)} to beat up to it, by my guess.` : ` At four knots it's ${about(time)}.` : ""} (make for ${place.name})`;
}

/** The count of the men brought off by loads, as each boatload is up the side (ferry.ts). */
export function ferryWords(d: Record<string, unknown>): string {
  const load = Number(d.load), left = Number(d.left), upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1), boat = String(d.name), hurt = d.hurt as { load: number; aboard: number; left: number; shore?: number } | undefined;
  // Of so many, how many are hurt; and the same of those upon the beach. Nothing of a party that has none.
  const of = (n: number, h: number) => (hurt && n > 0 ? `, ${hurtOf(n, Math.min(n, h))}` : ""), ours = of(Number(d.aboard), hurt?.aboard ?? 0), theirs = (n: number) => of(n, hurt?.shore ?? hurt?.left ?? 0);
  const others = (n: number) => countWords(n).replace(/^an? /, ""), him = d.comes ? " M. de Kergoat came up the side after them." : "";
  if (d.how === "gone") return `There's too little water by now for a boat to come in to that beach, sir, and where the tide has left it there's nothing but mud, to a man's waist. ${Number(d.aboard) ? `We have ${countWords(Number(d.aboard))} aboard${ours}, and the other ${others(Number(d.shore))} must be left${theirs(Number(d.shore))}.` : `We have none of them aboard, and all ${theCount(Number(d.shore))} must be left${theirs(Number(d.shore))}.`}`;
  // The report of her officer, once in the night (the user, 2026-12-29).
  const by = upper(String(d.by ?? "Her officer")), mud = "there's too little water now to bring a boat in, and what the tide has left there is mud that takes a man to the waist. They'd be drowned in it before they came to her";
  if (d.how === "kept") return `${by} can't go in for them again, sir: ${mud}. I've kept the ${boat} alongside.${left ? ` There ${left === 1 ? "is one" : `are ${countWords(left)}`} on the beach yet${theirs(left)}, and we'll have to leave them.` : ""}`;
  // Those who are left behind are said (a newcomer's play, 2026-12-28: "nobody left on the beach", with twenty-two not brought off).
  const behind = Number(d.behind ?? 0);
  if (d.over) return load ? `${upper(countWords(load))} of them up the side, sir. That's ${countWords(Number(d.aboard))} aboard${ours}${behind ? `, and ${countWords(behind)} left behind${theirs(behind)}: there's no water now for a boat to go back for them` : ", and nobody left on the beach to go back for"}.${him}` : `The ${boat} has brought nobody, sir: she couldn't come to them for the mud.`;
  if (d.how === "wood") return `${upper(countWords(load))} of them up the side, sir: that's ${countWords(Number(d.aboard))} aboard${ours}, and all who came down to the beach. M. de Kergoat has left the other ${others(Number(d.wood))} in the wood${theirs(Number(d.wood))}: he won't put them on the open sand without a ship in the pool, and they've his orders to disperse and hide at midnight, for the French walk the sands at low water.${d.mud ? ` Nor could we go in again: ${String(d.by ?? "her officer")} says that ${mud}.` : ""}`;
  if (d.how === "up") return `${upper(countWords(load))} of ${d.sound ? "the sound men" : "them"} ${load === 1 ? "is" : "are"} up out of the ${boat}, sir.`;
  if (d.how === "towed") {
    const n = Number(d.aboard), sound = n - (hurt?.aboard ?? 0), sum = hurt?.aboard ? `${countWords(hurt.aboard)} hurt brought off, and ${countWords(sound)} sound` : `${countWords(n)} brought off`;
    return `The ${boat} is up with us, sir, with ${countWords(load)} of ${hurt ? "the sound men" : "them"} in her. I've dropped her astern with ${load === 1 ? "him" : "them"} and her crew in her, and she'll tow so to Jersey. That's ${sum}${d.all ? ", and nobody left on the beach" : d.coming ? `, with ${countWords(left)} to come in the boats yet` : ""}.${d.comes ? " M. de Kergoat is come up the side from her." : ""}`;
  }
  if (d.how === "light") return `The ${boat} turned back before she was in to the beach, sir, and brought nobody. She's away ${d.want === "lead" ? "ahead of us" : "to the bar"} with the lantern.`;
  if (d.how === "home") return `The ${boat}'s back, sir, with nobody in her but her crew.`;
  if (d.how === "all") return `That's the last of them, sir: ${countWords(Number(d.aboard))} aboard${ours}, and nobody left on the beach.${hurt ? " M. de Kergoat came up the side after them." : ""}`;
  const count = load && hurt ? hurtCount(d, hurt) : load ? `${upper(countWords(load))} of them up the side, sir, and ${countWords(left)} ${d.coming ? "to come in the boats" : "on the beach"} yet.` : `She has brought nobody, sir, and there are ${countWords(left)} to come yet.`;
  // Said once, with the first of them: how long it takes; and where the doctor and the sisters are gone.
  const slow = hurt && d.begins && hurt.load ? " It's slow work: those who can't climb have to be hoisted in, in a chair from the main yard." : "", his = hurt && d.begins ? ", and the doctor and the three sisters have gone below to the surgeon" : "";
  if (d.how === "mud") return load ? `${count} ${by} says that he can't fetch them: ${mud}. We'll have to leave them, sir.${hurt ? "" : ` That's ${countWords(Number(d.aboard))} aboard.`}${him}`
    : `The ${boat}'s back with nobody, sir, and there ${left === 1 ? "is one" : `are ${countWords(left)}`} on the beach yet${theirs(left)}. ${by} couldn't come to them: ${mud}. He put a man over the side to try it, and was a long while getting him back. We'll have to leave them, sir.`;
  if (d.how === "four") return `${count}${slow} The four are going in with the ${boat} this time${d.with ? ", and M. de Kergoat with them" : ""}${his}.`;
  if (d.how === "again") return `${count}${slow} The ${boat}'s away again${d.with ? ", with M. de Kergoat in her" : ""}${d.follows === undefined ? "" : `, and must follow us out: she'd be up with us at about ${aboutTimeWords(Number(d.follows))} as we go now`}${his}.`;
  // "Bring off the soldiers" is for the cutter.
  const sendsAgain = (b: string) => `(${b === "cutter" ? "bring off the soldiers" : `send the ${b} for the soldiers`} sends her again)`;
  if (d.how === "late" && d.lost) return `${count}${slow} If the ${boat} goes in again she'll not be back till ${aboutTimeWords(Number(d.back))}, and the bar shuts at ${aboutTimeWords(Number(d.shuts))}: there'd be no getting the ship out before the morning tide. I've kept her alongside. M. de Kergoat ${hurt && !d.leader ? "has sent word" : "says"} that he won't ask it of you. ${sendsAgain(boat)}`;
  if (d.how === "late") return `${count}${slow} If the ${boat} goes in again she'll not be back till ${aboutTimeWords(Number(d.back))}, and the bar shuts at ${aboutTimeWords(Number(d.shuts))}: we might not get the ship out. I've kept her alongside. M. de Kergoat ${hurt && !d.leader ? "has sent to ask" : "asks"} you for one boat more. ${sendsAgain(boat)}`;
  return count + slow + (his && " The doctor and the three sisters have gone below to the surgeon.") + him;
}
