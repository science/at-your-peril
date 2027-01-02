/**
 * The landing's aims (tickets.md T93): what its orders ask at each moment, and the first lieutenant's reminder of
 * the next step. The user's UAT found no one said to wait for the friends' light from about eight.
 */
import { landsAfter } from "../crew/boats.ts";
import * as Maths from "../core/maths.ts";
import { feelsIn, LATE } from "./feel-in.ts";
import { errandBoat, offPlace, onErrand } from "./landing.ts";
import { rangeWords } from "../core/distance.ts";
import { boatOfficerOf, TOO_MUCH_WAY, whereSeen } from "./boat-officer.ts";
import { tackleOf } from "./anchors.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { bearingWords } from "./bearing-words.ts";
import { boatName, boatOfficerName, boatVessel, noBoatLeft, fourBoat } from "./boats.ts";
import { barLeft, channelStage, outsideTheBar } from "./channel.ts";
import { getsAway, warnsOutside } from "./beach-water.ts";
import { lastForFour, shuttleOf, shuttles, soldiersOf, tooLateForFour } from "./ferry.ts";
import { numberWords } from "../core/words.ts";
import { fourRefused, seatedIn } from "./seats.ts";
import { counselUnanswered, mayComeAgain, oneNight } from "./surf-counsel.ts";
import { answerReminder, friendsGone, lastSeenLantern } from "./lanterns.ts";
import { ours, type Vessel, type World } from "./world.ts";
import { LANTERN_RANGE } from "./clarity.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { eveningHour } from "../core/clock.ts";
import { LONG_OVERDUE } from "./leaving-boat.ts";
import { makingFor, orderedPlace, type LevelStep } from "./level-orders.ts";
import { LATE_BY, passageNow } from "./stand-in-offer.ts";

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
  if (Maths.hypot(cove.x - r.x, cove.y - r.y) <= LYING_OFF) return true;
  const h = world.levelOrders?.heldShort, place = h ? orderedPlace(world, h.place) : null;
  return !!h && !!place && Maths.hypot(place.x - cove.x, place.y - cove.y) <= CABLE && Maths.hypot(h.x - r.x, h.y - r.y) <= HELD_DRIFT;
}

/**
 * What to say to be off the cove as the orders ask: darken her, and make for it (T218: carried off it, the lieutenant said
 * where she ought to be and not the order that takes her there). Nothing while the master makes for a place already, or
 * is bringing her to an anchor by order: told yes to that, the captain was told the next minute to make for the cove, and so round again.
 */
export function closeItWords(world: World, cove: { x: number; y: number; name: string }): string {
  const me = ours(world), r = reckonedOf(world), going = (me.order?.spec.kind === "make-for" && me.order.status === "active") || !!me.comingTo || !!me.anchorThere;
  const off = !going && Maths.hypot(cove.x - r.x, cove.y - r.y) > LYING_OFF && !lyingOff(world, cove);
  const say = [...(me.lights === "darkened" ? [] : ["darken ship"]), ...(off ? [`make for ${cove.name}`] : [])];
  return say.length ? ` (${say.join("; then ")})` : "";
}

/** What the first lieutenant makes of a light that is late (T218: anchored where it could not be seen, she waited for it all night). Null before that. */
export function lateLight(world: World, from: number): string | null {
  if (world.t < from + LATE || makingFor(world)) return null;
  if (world.tideSet?.along?.say) return world.tideSet.along.say;
  // Beyond the reach of any light by his own reckoning, whatever he may be out by.
  const cove = world.shorePlaces?.find((p) => p.id === "cove"), at = reckonedOf(world);
  if (cove && Maths.hypot(cove.x - at.x, cove.y - at.y) > 2 * LANTERN_RANGE) return `we're too far off to see it. Shall we make for ${cove.name}? (make for ${cove.name})`;
  // No bottom so near in, by his reckoning: she may well be farther off, and the lead will tell them before she is too near (feel-in.ts).
  const lead = feelsIn(world) ? " There's no bottom with the hand line, so we may be farther off than we think, and it will find us bottom before we're too near." : "";
  return `we should have seen it by now if we lay where we think.${lead} Shall we stand in closer? (take us closer to the land)`;
}

/** Lying to she has gone so much farther off the place since the boat left her (m), and it is spoken of. ESTIMATE: a mile. */
const DRIFTED = NAUTICAL_MILE;

/** Lying to with the boat in, and drifted (running from her is `leavingBoat`'s, leaving-boat.ts): she went from a mile off the cove to six in two hours and a half, and nobody spoke (played on the page, 2026-12-29). */
function drifted(world: World, boat: Vessel | null, name: string, aim: string): LevelStep | null {
  const me = ours(world), was = boatOfficerOf(boat)?.leftAt, l = boatOfficerOf(boat)?.landing?.place ?? world.service?.place, at = world.shorePlaces?.find((p) => p.id === l); // coming back, her errand is done with, and it is the same place
  if (was === undefined || !at || me.crew.moored || me.ship.aground || Math.abs(toKnots(me.ship.u)) > TOO_MUCH_WAY || makingFor(world) || whereSeen(world, boat!).where !== "unseen") return null;
  const now = offPlace(world, at.id);
  if (now - was < DRIFTED) return null;
  // Run off by order, and spoken of then (leaving-boat.ts), she has not drifted.
  const ran = Object.keys(world.officers.memory).some((k) => k.startsWith("leaving-boat|"));
  const words = `${ran ? "We've run a long way off" : "We've drifted"}, sir: ${at.name} was ${rangeWords(was / NAUTICAL_MILE)} off when the ${name} left us, and it's ${rangeWords(now / NAUTICAL_MILE)} now, and she has to find us in the dark.`;
  return { aim: `${aim.slice(0, -1)}: we have ${ran ? "run a long way off" : "drifted"}, and might stand in again.`, remind: `${words} Shall we stand in again, and wait for her there? (make for ${at.name})` };
}

/** The boat away on the errand: wait for her; long overdue, or the night over, what the first lieutenant would do. */
export function boatAwayStep(world: World, from: string): LevelStep {
  const boat = errandBoat(world), o = boatOfficerOf(boat), name = boatName(ours(world).cls, boat?.id ?? "first-cutter"), aim = `Wait for the ${name} to come back ${from}.`;
  if (o?.due === undefined || world.t < (o.overdueAt ?? o.due) + LONG_OVERDUE) return drifted(world, boat, name, aim) ?? { aim };
  if (world.service?.ended) return { aim: `It is day, and the ${name} is not back: leave her, or wait.`, remind: `It's day, sir, and the ${name}'s not back. Shall we stand out to sea before we're seen? (stand out to sea)` };
  // In sight, there is a sign of her, and it is for her to come to us; standing in already, or weighing to do it, he does not ask for it again.
  if (boat && whereSeen(world, boat).where !== "unseen") return { aim: `${aim.slice(0, -1)}: she is in sight.` };
  if (makingFor(world)) return { aim };
  return { aim, remind: `The ${name}'s long overdue, sir, and no sign of her. Shall we stand in closer, and look for her? (take us closer to the land)` };
}

/** The night's work not done, and nothing more to be done of it, and what ends it: at daybreak (T218), or in the night with the coast up. */
export function dayStep(world: World): LevelStep | null {
  const how = world.service?.ended;
  if (how !== "left-ashore" && how !== "not-landed") return null;
  const at = tackleOf(ours(world)).some((a) => a.where === "down") ? "weigh, and stand" : "stand";
  // The coast up in the middle of the night (the-cliff-path.md) is not daybreak.
  if (world.sky?.dark) return {
    aim: "There is no more to be done of it tonight. Stand out to sea before daylight.",
    remind: `${how === "left-ashore" ? "We can't take them off tonight" : "There's no landing them tonight"}, sir. Shall we ${at} out to sea before daylight? (stand out to sea)`,
  };
  return {
    aim: "It is day, and there is no more to be done of it tonight. Stand out to sea.",
    remind: `It's day, sir, and ${how === "left-ashore" ? "we can't take them off now" : "there's no landing them now"}. Shall we ${at} out to sea before we're seen? (stand out to sea)`,
  };
}

/** The four were in the boat before the light was answered, as he had said that they might be: his word is asked for at once, and not twenty minutes after. */
const satBefore = (world: World): boolean => { const s = ours(world).boats.seats, l = world.lanterns?.[0]; return !!s && !s.going && l?.answered !== undefined && s.at <= l.answered; };

/** In the pilot's channel, their friends known to be there and the four aboard yet: by where the boat is, and where they are. Null where she lies ready for them, or is to be hoisted out. */
function channelStep(world: World, id: string, boat: string): LevelStep | null {
  const b = ours(world).boats, f = soldiersOf(world)?.ferried, sits = seatedIn(world), four = world.shoreParties?.find((p) => p.kind === "passengers");
  if (!world.channel || !f || !four) return null;
  const away = f.boat === id || !!f.sides?.[id] || onErrand(world, "take-off") || boatOfficerOf(boatVessel(world, id))?.duty === "returning";
  // From outside it is a long pull, and the boat is to be got away first: with none ordered in yet, that time is counted too (beach-water.ts).
  const getting = sits ? sits.left : outsideTheBar(world) && !away && !landsAfter(b) && !b.seatAfter ? getsAway(world) : 0;
  if (tooLateForFour(world, id, four.count, getting)) return {
    aim: "There isn't the water left on that beach to land the passengers, and there is no other night for it.",
    ...(away || shuttles(f).length || !(channelStage(world) === "offing" || barLeft(world)) ? {} : { remind: "There isn't the water left on that beach to land the passengers, sir, and there's no other night for it. Shall we stand out to sea? (stand out to sea)" }),
  };
  if (landsAfter(b)) return { aim: `Wait for the ${boat}: the passengers go in with her as soon as she's ready.` };
  const aim = `Send the passengers in to the cove in the ${boat}.`, asked = world.officers.inquiry?.kind === "four-next";
  if (b.seatAfter || (sits && sits.going)) return { aim };
  if (sits) return { aim, remind: `The passengers are in the ${boat}, sir: are they to go in? (land the passengers at the cove)`, task: true, ...(satBefore(world) ? { atOnce: true as const, same: "seated" } : {}) };
  const last = lastWord(world, four.count, away);
  if (last) return last;
  const no = fourRefused(world, id);
  if (away) return { aim: `Send the passengers in to the cove with the ${boat}'s next trip.`, ...(asked || no === "any" ? {} : { remind: `The passengers are aboard yet, sir: are they to go in with the ${boat} on her next trip? (land the passengers at the cove)` }) };
  return asked || no ? { aim } : null;
}

/** So long before it is too late to send the four (s), he warns of it; sooner from outside the sands, where it is longer before she is away (`warnsOutside`). ESTIMATE: the boat manned and the four down into her, and the captain given a few minutes to think. */
const WARNS = 900;
/** What the warning is known by. */
const LAST_WORD = "four-last";
/**
 * The four aboard yet, whatever the captain has answered of them, and time for one trip to land them and not much more: one plain warning, and no second (docs/player/landing.md promises it; after one "no" nobody spoke
 * of them for an hour and three quarters, and then it was to say that there was no landing them: an independent player's nights, 2027-01-01).
 */
function lastWord(world: World, count: number, away: boolean): LevelStep | null {
  const me = ours(world), f = soldiersOf(world)?.ferried, lo = world.levelOrders;
  // The boat that he has settled for it; or, that one being away, another that lies here with nothing to do.
  const first = fourBoat(world), idle = (x: string) => { const v = boatVessel(world, x), o = boatOfficerOf(v); return !!v && (!o || o.duty === "in-tow") && !shuttleOf(f, x) && f?.boat !== x; };
  const id = away ? Object.keys(me.boats.boats).find((x) => x !== first && idle(x)) ?? first : first, boat = boatName(me.cls, id), { by, bar } = lastForFour(world, count, id);
  // Told once, it stands till he has answered, or it is too late; and after a no nothing more is said.
  if (!(lo?.same === LAST_WORD && lo.reminded) && (world.t < by - Math.max(WARNS, warnsOutside(world) ?? 0) || world.t > by)) return null;
  const aim = `Send the passengers in to the cove in the ${boat}, or there is no landing them tonight.`;
  const mins = Math.max(1, Math.round((by - world.t) / 60)), within = mins === 1 ? "a minute" : mins === 15 ? "a quarter of an hour" : `${numberWords(mins)} minutes`;
  const why = bar ? "she'd not be back in time for us to get out over the bar" : "there'll not be the water left on that beach to land them";
  const order = !boatVessel(world, id) ? `hoist out the ${boat}` : id === first ? "land the passengers at the cove" : `send the passengers in the ${boat}`;
  return {
    aim, same: LAST_WORD, atOnce: true, once: true, task: true, water: "told",
    remind: `The four are aboard yet, sir, and there's time to land them but no time to lose: if the boat's not away with them in ${within}, ${why}. We've no other night for it. Are they to go in with the ${boat}${away && id === first ? " as soon as she's back" : ""}? (${order})`,
  };
}

export function landingStep(world: World): LevelStep | null {
  const cove = world.shorePlaces?.find((p) => p.id === "cove");
  if (!cove) return null;
  const me = ours(world), party = world.shoreParties?.find((p) => p.kind === "passengers");
  // Nothing of the boat's work is seen from the ship at night: until she is back alongside, she is away (finding 12).
  if (onErrand(world, "land")) return boatAwayStep(world, "from the cove");
  const day = dayStep(world);
  if (day) return day;
  if (party?.where === "ashore") return {
    aim: "Done: the passengers are ashore. Stand out to sea before daylight.",
    remind: "The passengers are ashore, sir, and the boat's back: there's nothing to keep us here. Shall we stand out to sea before daylight? (stand out to sea)",
  };
  if (party?.where === "boat") return { aim: "Wait for the cutter to come back from the cove." };
  if (world.service?.ended === "capsized") return { aim: "There is no landing now: the gold is lost. Stand out to sea before daylight." };
  if (noBoatLeft(world)) {
    if (!mayComeAgain(world)) return { aim: "No boat is left that will swim, and there is no other night: there is no landing now. Stand out to sea.", remind: "There's not a boat left that will swim, sir, and there's no other night for it. Shall we stand out to sea? (stand out to sea)" };
    return {
      aim: "No boat is left that will swim: there is no landing tonight. Come back tomorrow.",
      remind: "There's not a boat left that will swim, sir: there's no landing tonight. Shall we stand off, and come back tomorrow? (come back tomorrow)",
    };
  }
  if (friendsGone(world)) return mayComeAgain(world)
    ? { aim: "Their friends have gone home for the night. Stand out, and come back tomorrow.", remind: "They've gone home, sir, with no light from us. Shall we stand out, and come back tomorrow? (come back tomorrow)" }
    // In the pilot's channel they were soldiers with a wood to go to, and no home (a newcomer's play, 2026-12-28).
    : oneNight(world) ? { aim: "There is no water left for a boat to come to the beach, and there is no other night for it. Stand out to sea.", remind: "There's no water left for a boat to come to that beach, sir, and there's no other night for it. Shall we stand out to sea? (stand out to sea)" }
    : { aim: "Their friends have gone home, and it was the last night. Stand out to sea.", remind: "They've gone home, sir, and they'll not come down again. Shall we stand out to sea? (stand out to sea)" };
  // Two lights to be shown for tomorrow night, and theirs overdue: the surf is no matter now, and she may be lying where it cannot be seen (T224).
  const owed = world.service?.tellTomorrow && !lastSeenLantern(world) ? world.lanterns?.[0] : undefined, unseen = owed && lateLight(world, owed.looked ?? owed.from);
  if (unseen) return { aim: "Watch for the friends' light, and show them two, for tomorrow night.", remind: `No light yet from the shore, sir. The cove bears ${bearingWords(world, reckonedOf(world), cove)}: ${unseen}`, late: true };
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
    const id = fourBoat(world), boat = boatName(me.cls, id), officer = boatOfficerName(me.cls, id);
    // Hoisting out by order: he does not ask for it again; and swayed out ready, she wants only the way off the ship.
    const work = me.boats.work;
    if (work?.kind === "hoist-out" && work.boat === id) return work.held
      ? { aim: `Heave to, so that the ${boat} can be lowered, and land the passengers at the cove.`, remind: `The ${boat}'s swayed out, sir, and there's too much way on the ship to lower her. Shall we heave to? (heave to)` }
      : { aim: `Wait for the ${boat} to be hoisted out, and land the passengers at the cove.` };
    const there = channelStep(world, id, boat);
    if (there) return there;
    if (!boatVessel(world, id)) return { aim: `Hoist out the ${boat} and land the passengers at the cove.`, remind: `Their light's answered, sir: shall we hoist out the ${boat} and send the passengers in? (hoist out the ${boat})`, task: true };
    return { aim: `Send the passengers in to the cove in the ${boat}.`, remind: `The ${boat}'s in the water, sir: shall ${officer} take the passengers in? (land the passengers at the cove)`, task: true };
  }
  if (lastSeenLantern(world)) return { aim: "Answer the friends' light, then land the passengers.", remind: answerReminder(world), task: true };
  const where = bearingWords(world, reckonedOf(world), cove), light = eveningHour(lantern?.from ?? 12 * 3600), when = `${light.hour} ${light.part}`;
  if (lantern && world.t >= lantern.from) {
    const late = lateLight(world, lantern.looked ?? lantern.from);
    return { aim: "Lie off the cove, darkened, and watch for the friends' light.", remind: `${lantern.expecting ? "No light from the shore yet, sir, since they had ours at eight." : "No light yet from the shore, sir."} The cove bears ${where}: ${late ?? `we should lie within a mile or two of it, darkened, and keep a sharp lookout.${closeItWords(world, cove)}`}`, ...(late ? { late: true as const } : {}) };
  }
  // Lying off already, darkened and within two miles by the reckoning: nothing to remind him of until the light is due.
  if (lyingOff(world, cove)) {
    return { aim: `Lie off the cove, darkened, until ${when}, and watch for the friends' light${world.service?.tellTomorrow ? ", to show them two" : ""}.` };
  }
  // As the master makes it, the wind being where it is, she'll not be there by then: he does not ask for what the master has just said is two hours off (2026-12-30).
  if (lantern && world.t + passageNow(world, cove) > lantern.from + LATE_BY) return { aim: `Close the cove, darkened: the friends' light should show at ${when}.`, remind: `The cove bears ${where}, sir. We'll not be off it by ${light.hour}, when their light should show, with the wind as it is, and the sooner we begin the better.${closeItWords(world, cove)}` };
  return { aim: `Close the cove, darkened, by ${when}, when the friends' light should show.`, remind: `The cove bears ${where}, sir. We should be off it, darkened, by ${light.hour}, when their light should show.${closeItWords(world, cove)}` };
}
