/** The aims of the evening in the pilot's channel (docs/design/the-pilots-channel.md, PC2): the way in, the landing's own while she lies in the pool, and the way out before the bar shuts. */
import { mayHeaveOff, onSand, sandCloseAboard, shutIn, TO_THE_BAR, tooLateToWeigh, type OnSand } from "./channel-sand.ts";
import { fieldPiece, gunsBearing, gunServed } from "./field-gun.ts";
import { aboutTimeWords, tillWords } from "../core/clock.ts";
import { compassWords, halfPointWords, norm180, norm360 } from "../core/angles.ts";
import { ENTRY_BEARINGS, byTheLine } from "../coast/pilots-bay.ts";
import { BAR_FROM, OUT, WELL_OUT, barLeft, barWater, beforeItsTime, channelStage, isThroughPool, nearPool, entryOrdered, gainsRoom, headOrderedOut, knownInPool, lightsOut, marksSeen, mustGoRound, outsideTheBar, guideAway, pilotConsIn, sailsSet, sweepsServe, tooEarly, weighsNow } from "./channel.ts";
import { anchorOutside } from "./channel-outside.ts";
import { setToLeeward, setWhileLying, tooFarForLight } from "./channel-set.ts";
import { BOTH_IN, lyingOutside, meansToLieOut, ONE_TRIP, sitsDownAt } from "./channel-lie-outside.ts";
import { sweepsOut } from "./sweeps.ts";
import { windOnBank } from "./on-the-ground.ts";
import { ENTRY_ANGLE, entryUnlaid, POOL_ANGLE } from "./channel-entry.ts";
import { aboutWords, countWords } from "../core/words.ts";
import { outCourse } from "./channel-lead.ts";
import { aimAbout, ANCHORS } from "./kept.ts";
import { hisLine, LINE, lineFirst, overFirst, sailForOut } from "./to-the-line.ts";
import { boatName } from "./boats.ts";
import { tackleOf } from "./anchors.ts";
import { atFerry, ferryLeft, JOLLY, LAUNCH, shuttles, soldiersGone, soldiersOf, tooShoalFor } from "./ferry.ts";
import { backWithFour, sendThem, tripsFor } from "./trips.ts";
import { landingStep } from "./landing-aims.ts";
import type { LevelStep } from "./level-orders.ts";
import { setTowards } from "./tide-set.ts";
import { onErrand } from "./landing.ts";
import { friendsGone, lastSeenLantern } from "./lanterns.ts";
import { counselUnanswered } from "./surf-counsel.ts";
import { leaveWanted } from "./kergoat-leave.ts";
import { ours, type World } from "./world.ts";

/** What a trip takes the first of the boats, to five minutes: a load of the hurt is slower in and out of her (hurt-first.ts). */
const tripWords = (world: World): string => aboutWords(Math.ceil((tripsFor(world)?.boats[0]?.takes ?? 1200) / 300) * 300);

/**
 * Her anchor up, bound out under the sweeps, and the wind such that she can lie the channel: sail is to be set (scripted evenings, 2026-12-28: told only the course,
 * the captain went out at a knot and a half, and with her anchor up twenty-nine minutes before the bar shut she was shut in). Where she lies must be known: the
 * master pulls her to the line first, if she is to leeward of it (to-the-line.ts).
 */
export function sailServes(world: World, sweeps = sweepsServe(world)): boolean {
  const me = ours(world), helm = me.crew.helm.order, head = helm.kind === "course" ? helm.heading : me.ship.heading;
  return !sweeps && !me.crew.moored && !me.ship.aground && !sailsSet(me) && me.sailOrder?.status !== "active" && sweepsOut(me) && Math.abs(norm180(head - outCourse(world))) < 60
    && (channelStage(world) === "pool" || marksSeen(world) || lightsOut(world));
}

/** What the captain is to order, to have her out of the pool, each as the parser reads it: nothing that is done already. */
export function outOrders(world: World, sweeps: boolean): string[] {
  const me = ours(world), by = sweeps && !sweepsOut(me), helm = me.crew.helm.order, out = outCourse(world), weighing = me.anchors?.some((a) => a.work?.kind === "heave" && a.work.weigh);
  return [...(sweeps && sailsSet(me) ? ["take in all sail"] : []), ...(by ? ["out sweeps"] : []), ...(me.crew.moored && !weighing ? ["weigh anchor"] : []),
    ...((weighing && headOrderedOut(world)) || (!me.crew.moored && helm.kind === "course" && Math.abs(norm180(helm.heading - out)) < STEERS_SO) || me.afterWeigh?.some((x) => x.kind === "steer" && Math.abs(norm180(x.heading - out)) < STEERS_SO) ? [] : [`steer ${compassWords(out)}`])];
}
/**
 * Shut in, and the morning's water to come. The first lieutenant asked to weigh, for there would be water by the time that she was down to it, and to "what now?" said in the same minute
 * that she was to lie in the pool; and with the field-piece firing into her he had no other word than that (T284). What the gun may do and which guns of hers bear is told; what to do of it is the captain's.
 */
function shutAim(world: World, opens: number, out: string): string {
  const me = ours(world), shut = `The bar is shut till ${aboutTimeWords(opens)}`, goes = world.t >= opens - TO_THE_BAR, gun = gunServed(world) ? fieldPiece(world)! : null, bear = gun ? gunsBearing(world, gun) : 0;
  const fire = gun ? ` That field-piece will fire into her till she is out of its reach, and ${bear ? `${countWords(bear)} of our guns ${bear === 1 ? "bears" : "bear"} on it` : "none of our guns bears on it"} as she lies.` : "";
  // Hours before it opens, and no anchor holding her yet: there will be none for a long while.
  if (!me.crew.moored && !goes && !gun) return `${shut}: ${me.anchors?.some((a) => a.where === "down") ? "lie" : "anchor"} in the pool, and go out on the morning tide.`;
  if (!me.crew.moored) return `${shut}, and there will be water by the time that she is down to it: stand ${out}, with the lead going.${fire}`;
  if (goes) return `${shut}, and there will be water by the time that she is down to it: weigh, and stand ${out}.${fire}`;
  return gun ? `${shut}. From about ${aboutTimeWords(opens - TO_THE_BAR)} she may weigh, and find water on it when she is down to it.${fire}` : `${shut}: lie in the pool, and go out on the morning tide.`;
}
/** Steering within this (deg) of a course, she steers it. */
const STEERS_SO = 3;
/** Going out by his own eye, the captain has her a little to this side of it and a little to that: within this (deg), with way on her (m/s), she is standing out, and he is not asked to have her do it. */
const HIS_OWN_WAY = 35, GOING = 0.5;
const standsOut = (world: World): boolean => { const me = ours(world), helm = me.crew.helm.order; return !me.crew.moored && !me.ship.aground && me.ship.u >= GOING && Math.abs(norm180((helm.kind === "course" ? helm.heading : me.ship.heading) - outCourse(world))) < HIS_OWN_WAY; };
/** "(weigh anchor; steer north by west)", or whatever of it is left to do; nothing, with all of it in hand. */
export const toDo = (orders: string[]): string => orders.length ? ` (${orders.join("; ")})` : "";

/**
 * Their light showing, and she outside the sands with the marks gone (a newcomer's evening, 2026-12-28: he was told to answer the light and land them, as if
 * she lay in the pool, and then nothing for three hours). The four may go in from the offing by the cutter; the sixty want the ship.
 */
function outsideStep(world: World): LevelStep | null {
  const l = lastSeenLantern(world), stage = channelStage(world);
  if (stage === "pool" || stage === "line" || marksSeen(world) || !l || l.answered !== undefined || friendsGone(world) || world.service?.ended) return null;
  return fromOutside(world);
}

/** Their light showing, and she outside with no other night for it: the boats, for the four and for as many of the soldiers as there is time for. */
function fromOutside(world: World): LevelStep | null {
  const men = backWithFour(world), entry = entryUnlaid(world) ? "lay off the entry for me" : "make for the entry";
  // While there is water on the bar she may still be taken in for all of them, blind, if he will risk her.
  const feel = barLeft(world) ? "; or feel the way in for all of them, by the compass and the lead" : "", or = barLeft(world) ? `; or ${entry}, and feel the way in by the lead` : "";
  return withTide(world, men ? {
    aim: `Their light is showing. Send the four in from here in the cutter, and the jolly boat with her: the boats bring back a load of the soldiers, and there will be water for that trip and no other${feel}.`,
    remind: `Their light's showing, sir, and we've no marks to go in by. It's a long pull from here, but the boats can do it. ${ONE_TRIP} Shall we send them both? (${BOTH_IN}${or})`, yes: BOTH_IN, task: true,
  } : {
    aim: `Their light is showing. Send the four in from here in the cutter: there will be no water by then to bring the soldiers off${feel}.`,
    remind: `Their light's showing, sir, and we've no marks to go in by. The cutter can take the four in from here, but the water will have left that beach before she could bring any of the soldiers off it. Shall we send them in? (answer with one light, and land the passengers${or})`, task: true,
  });
}

/** Which boats are at the ferrying, and which lies idle that might be. "The boats are" was said with the cutter empty alongside (T284). */
function atTheWork(world: World): string {
  const f = soldiersOf(world)!.ferried!, cls = ours(world).cls;
  if ((f.boat ? 1 : 0) + shuttles(f).length > 1) return "The boats are";
  // Of the launch on the booms he speaks at one moment (launch-offer.ts), and not here.
  const at = f.boat ?? shuttles(f)[0] ?? JOLLY, idle = tripsFor(world)?.boats.find((b) => b.id !== at && b.id !== LAUNCH && (b.trips ?? 1) > 0);
  return idle ? `The ${idle.name} lies idle, and could be sent for the soldiers too. The ${boatName(cls, at)} is` : `The ${boatName(cls, at)} is`;
}

/** The aim with what is left of the tide after it, which everything in the pool is done against (PC6). */
function withTide(world: World, step: LevelStep | null): LevelStep | null {
  const left = barLeft(world);
  return step && left && !meansToLieOut(world) ? { ...step, same: step.same ?? step.aim, aim: `${step.aim} There is water on the bar for ${left} yet.` } : step;
}

/** The night's low water gone by: it is the morning tide that is making, or done. */
const inMorning = (world: World): boolean => { const n = world.channel?.night; return !!n && world.t > n.low; };
/** She is on the sand, and this tide will not lift her. */
const staysOn = (world: World): string => inMorning(world) ? "She is on the sand, and this tide will not lift her" : "She is on the sand till the morning tide";
/** She is on the sand and the tide will lift her: in how long, once it can be told. */
const lifting = (world: World, sand: OnSand): string => sand.near ? `She is on the sand, and may lift at the top of the tide, at about ${aboutTimeWords(sand.at!)}, or not ${inMorning(world) ? "at all" : "till the morning"}` : sand.at === undefined ? "She is on the sand, with the tide making" : `She is on the sand, and should lift in about ${aboutWords(sand.at - world.t).replace(/^about /, "")}`;

/** On her way in, or outside yet, with the marks gone with the light; null while they are seen, and in the pool. */
export function darkStep(world: World): LevelStep | null {
  const c = world.channel, me = ours(world), stage = channelStage(world);
  if (!c || marksSeen(world) || knownInPool(world)) return null;
  // Not yet in the pool, as far as anybody can tell: by the compass and the lead.
  if (stage !== "offing") {
    // The pilot's course by the compass, where he has given one, and no other: his own was half a point from it, and put her on the bank (evening 123).
    const steer = compassWords(c.dark ?? c.line), helm = me.crew.helm.order;
    if (c.dark !== undefined && helm.kind === "course" && Math.abs(norm180(helm.heading - c.dark)) < 2) return {
      aim: `The marks are gone with the light. Hold her ${steer}, as the pilot has her, with the lead going, and anchor in the pool.`,
    };
    return {
      aim: `The marks are gone with the light. Go on by the compass, ${steer}, with the lead going, and anchor in the pool.`,
      remind: `The marks are gone with the light, sir. She may go on by the compass, with a man in the chains: the deeper water is the channel. Shall we feel our way in? (steer ${steer}; let go the anchor in the pool)`,
    };
  }
  // The water gone from the beach, there is nobody to go in for, on this night or any other.
  if (friendsGone(world) && !world.service?.ended) return {
    aim: "There is no water left for a boat to come to the beach, and there is no other night for it. Stand out to sea.",
    remind: "There's no water left for a boat to come to that beach, sir, and there's no other night for it. Shall we stand out to sea? (stand out to sea)",
  };
  // Outside yet, neither the entry nor the line can be found by eye.
  return { aim: "The light is gone, and the marks with it. Lie outside the sands, and send the boats in when the friends' light shows." };
}

/** The order that has her stand off the entry: full and by on the tack that takes her off the land, so that she holds her place to windward and comes back with the wind free; else the course out. */
export function standOff(world: World): string {
  const { closeHauledTwa } = ours(world).crew.weatherliness, wind = world.wind.meanDir, out = norm360(world.channel!.line + 180);
  const off = (h: number) => Math.abs(norm180(h - out)), tack = off(wind - closeHauledTwa) < off(wind + closeHauledTwa) ? "starboard" : "larboard";
  return off(tack === "starboard" ? wind - closeHauledTwa : wind + closeHauledTwa) < 60 ? `full and by on the ${tack} tack` : `steer ${compassWords(out)}`;
}

/** The order he would put to the captain is in hand: she is on that tack full and by, or steering that course. */
export function standingOff(world: World, order: string): boolean {
  const { spec, status } = ours(world).order ?? {}, h = ours(world).crew.helm.order, side = /on the (starboard|larboard) tack/.exec(order)?.[1];
  if (!side) return h.kind === "course" && order === `steer ${compassWords(h.heading)}`;
  return (spec?.kind === "full-and-by" && status === "active" && spec.tack === side) || (h.kind === "wind" && !!h.full && (h.twa > 0 ? "starboard" : "larboard") === side);
}

/** Under way in the channel with water on the bar: pulled up to the line, and the topsails set there. Null when the sweeps alone are to take her out. */
function sailOut(world: World, sweeps: ReturnType<typeof sweepsServe>, out: string, shuts: string): LevelStep | null {
  const plain = sailForOut(world) !== "topsails", sails = plain ? "all plain sail" : "the topsails", set = `set ${sails}`;
  if (aimAbout(world, LINE)?.then?.length) return { aim: `The master is pulling her up to the line, and will make sail there: then ${out}, before the bar shuts at ${shuts}.` };
  // Pulling her up by the captain's order, no sail waiting: he was asked for that again, and then for the topsails there and then. They are for the line, as the master has it; and they must be
  // spoken of now, for in the dark nobody can say where she lies once she has left the pool, and under the sweeps alone the ebb has her on the sand (measured, T277).
  if (aimAbout(world, LINE)) return {
    aim: `The master is pulling her up to the line. Have ${sails} set when she is there: then ${out}, before the bar shuts at ${shuts}.`,
    remind: `The master's pulling her up to the line, sir, and she'll want ${plain ? sails : "her topsails"} there: she's slow under the sweeps, and the tide won't wait. Shall he set ${plain ? "it" : "them"} as soon as she's up to it? (${set})`,
  };
  const over = overFirst(world);
  if (over && sailServes(world, sweeps)) return {
    aim: `Have the master bring her over to the line under the sweeps, and ${sails} set there: then ${out}, before the bar shuts${barLeft(world) ? `, ${barLeft(world)} from now` : ` at ${shuts}`}.`,
    remind: `She lies too far to the ${over} to go out from here, sir: the master would have her brought over to the line with the sweeps, and ${sails} set there. There's water on the bar till ${shuts}, and none after it. Shall he? (pull her over to the line; ${set})`,
  };
  // One counsel, and it is the master's: he would have her up to the line first, and the first lieutenant asked for the topsails there and then (a newcomer's play, 2026-12-28).
  if (sailServes(world, sweeps) && (hisLine(world) || lineFirst(world))) return {
    aim: `Have the master pull her up to the line under the sweeps, and ${sails} set there: then ${out}, before the bar shuts${barLeft(world) ? `, ${barLeft(world)} from now` : ` at ${shuts}`}.`,
    remind: `There's no room for her to pay off in where she lies, sir: the master would have her pulled up to the line with the sweeps, and ${sails} set there. There's water on the bar till ${shuts}, and none after it. Shall he? (pull her up to the line; ${set})`,
  };
  if (sailServes(world, sweeps)) return {
    aim: `Set ${sails}, and take her out by the channel, ${out}, before the bar shuts${barLeft(world) ? `, ${barLeft(world)} from now` : ` at ${shuts}`}.`,
    remind: `She's slow under the sweeps, sir, and ${plain ? "with the wind so far ahead she wants all plain sail on her to hold her head up" : "she'll lie the channel under her topsails"}: there's water on the bar till ${shuts}, and none after it. Shall I set ${plain ? "it" : "them"}?${toDo([set, ...outOrders(world, sweeps)])}`,
  };
  return null;
}

export function channelStep(world: World): LevelStep | null {
  const c = world.channel;
  if (!c) return null;
  // The aim was still to pick up the jolly boat (the whole mission played, 2026-12-28).
  if (c.over) return { aim: "The night is over." };
  // M. de Kergoat at the gangway: nothing that is to be done for his men can be done before he has his answer (kergoat-leave.ts).
  if (leaveWanted(world)) return { aim: "M. de Kergoat waits at the gangway for your leave to bring his men aboard. Answer him." };
  const me = ours(world), stage = channelStage(world), sweeps = sweepsServe(world), bar = barWater(world), out = compassWords(c.line + 180), shuts = bar ? tillWords(bar.until) : "", sand = onSand(world), shut = shutIn(world);
  // Ordered to the way out already, and the sweeps at it: he is not told to have it done, though the cable holds it short (moor.ts).
  const turning = !!me.crew.moored && headOrderedOut(world);
  const landed = world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore") && !onErrand(world, "land");
  // Her berth being shifted by the master (shift-berth.ts), nobody is to have her taken out, or the anchor let go where she is.
  if (aimAbout(world, ANCHORS)?.want === "shift" && !sand) return { aim: "The master is shifting her berth, farther from the bank. The boats go on with their work meanwhile, and will find her there." };
  // The anchor gone, and she is not yet riding to it: "pull her up to the line" was asked of the captain then, and put by at once.
  if (landed && aimAbout(world, ANCHORS)?.want === "moor" && !me.crew.moored && !sand && tackleOf(me).some((a) => a.where === "down" && !a.lead)) return { aim: `The master is bringing her up to her anchor, with her head ${out}.` };
  if (landed) {
    // Abreast of a bank to seaward of the bar: "we're clear of the sands", said with four feet under her (played on the page, 2026-12-29).
    if (byTheLine(me.ship).along <= OUT && !sand && !me.crew.moored && sandCloseAboard(world)) return { aim: "The sand is close aboard: stand off it into deep water, before anything else.", remind: "There's sand close aboard, sir: she must be got off it before anything else. (stand off the sand)" };
    if (byTheLine(me.ship).along <= OUT && guideAway(world)) return byTheLine(me.ship).along > WELL_OUT && me.crew.manoeuvre?.kind !== "heave-to" ? { aim: `She is over the bar. Hold on ${out} till she is well clear of the sands, and lie to there for the jolly boat.` }
      : me.crew.manoeuvre?.kind === "heave-to" ? { aim: "She is over the bar: lie to for the jolly boat, which is pulling after her." }
      : { aim: "She is over the bar: take the way off her, and pick up the jolly boat.", remind: "The jolly boat's pulling after us, sir. Shall we heave to for her? (heave to)" };
    // Outside the sands with some of them to be had yet (the user's safe way, 2026-12-28).
    const men = soldiersOf(world), f = men?.ferried, left = ferryLeft(world), time = tripsFor(world)?.boats.filter((b) => b.trips) ?? [];
    const lies = channelStage(world) === "offing" || (outsideTheBar(world) && !!me.crew.moored);
    // Out by the channel with a boat in yet for them: she is not to sail away from it.
    const atIt = men?.where === "ashore" && left > 0 && !!(atFerry(f) || onErrand(world, "take-off"));
    if (atIt && lies && !sand && !me.crew.moored && me.crew.manoeuvre?.kind !== "heave-to" && !me.stopping && me.ship.u >= 0.5) return byTheLine(me.ship).along > WELL_OUT ? { aim: `She is over the bar. Hold on ${out} till she is clear of the sands, and lie to there for the boats.` }
      : { aim: "She is over the bar, and clear of the sands: take the way off her, and lie to for the boats.", remind: "We're clear of the sands, sir, and the boats are coming out after us. Shall we heave to for them? (heave to)" };
    if (lies && !sand && men?.where === "ashore" && left && soldiersGone(world)) return { aim: `The boats are out yet with the last of ${men.name}. Wait for them, and then stand out to sea.` };
    if (lies && !sand && men?.where === "ashore" && left && atFerry(f)) return { aim: `The boats are bringing off a load of ${men.name}. There will be no water for another after it: then stand out to sea.` };
    if (lies && !sand && men?.where === "ashore" && time.length && me.ship.u < 0.5) return {
      aim: `Bring off a load of ${men.name} from here, while there is water for a boat to come to them. Then stand out to sea.`,
      remind: `The soldiers are on the beach, sir, and there's water yet for the boats to bring some of them off from here. It's ${aboutWords(time[0]!.takes)} there and back. Shall we send for them? (${sendThem(world)}; or stand out to sea)`,
      yes: sendThem(world), task: true,
    };
    // Those yet on the beach are not passed over (T277).
    const lost = men?.where === "ashore" && !f!.left && left > 0 ? " There's no time from here for a boat to come to the soldiers who are left before the water goes from that beach." : "";
    if (byTheLine(me.ship).along <= OUT) return { aim: "Done: the passengers are ashore, and she is clear of the sands. Stand out to sea before daylight.", remind: `The four are ashore, sir, and she's clear of the sands.${lost} There's nothing to keep us here. Shall we stand out to sea before daylight? (stand out to sea)` };
    // Her stern only just swung on to the bank: what the pilot says must be done this minute is what there is to do, and nothing else is spoken of till it is done or too late (played as told, 2026-12-31).
    if (sand && !sand.lifts && mayHeaveOff(world)) return { aim: "She has swung her stern on to the bank, and is only just on. Heave in on the cable at once, before the tide leaves her there.", remind: "She's only just on the bank, sir, and she may come off to her anchor if we heave in this minute. It won't serve in ten. (heave in to a short stay)", yes: "heave in to a short stay" };
    if (sand && !sand.lifts && me.crew.moored && !shut && me.anchors?.some((a) => a.where === "down" && a.work?.kind === "heave" && !a.work.weigh)) return { aim: "The hands are heaving her off the bank to her anchor. We shall know in a few minutes whether she comes." };
    // On the sand with men yet on the beach: the boats float where she does not, and nobody said so (played on the page, 2026-12-29).
    if (sand && !sand.lifts && men?.where === "ashore" && left && !f!.held && !atFerry(f) && tripsFor(world)?.boats.some((b) => !tooShoalFor(world, men, b.id))) return {
      aim: `She is on the sand till the morning tide. Bring off ${men.name} meanwhile, ${countWords(left)} of them: the boats float where she does not.`,
      remind: `${men.name.replace(/^./, (x) => x.toUpperCase())} are on the beach, sir, ${countWords(left)} of them, and the boats can go in from where she lies, sand or no sand. Shall we send for them? (${sendThem(world)})`, task: true,
    };
    if (sand) return { aim: sand.lifts ? `${lifting(world, sand)}: get her off, and out before the bar shuts.` : `${staysOn(world)}${windOnBank(world, me) === "off" ? ", unless the master can press her off with sail" : ""}.${inMorning(world) ? "" : world.channel?.night?.readied ? " The first lieutenant has it in hand to heave her off then." : " The first lieutenant will see to her for it at your word."}` };
    // Once the captain has been told of the tide, nobody urges the boats on him: one that is at it brings what she has, and then the ship is to go.
    const weighing = me.anchors?.some((a) => a.work?.kind === "heave" && a.work.weigh), leaves = atIt && (f!.outside || weighing);
    // Not one of them could be there and back before the bar shuts: the ship is to be got out, and he is pressed for no answer about boats (an independent player's nights, 2027-01-01).
    const none = !!bar && !shut && !atFerry(f) && Math.min(...(tripsFor(world)?.boats.map((b) => b.takes) ?? [])) > bar.until - world.t;
    if (men?.where === "ashore" && left && (!f!.held || f!.held === "go" && atFerry(f)) && me.crew.moored && !shut && !leaves && !none) {
      // The launch sent in while the cutter had the four, and the other two back or never sent: he asks for them as he would have, had she not been at it.
      const alone = !f!.boat && !f!.held && !onErrand(world, "take-off") && shuttles(f).join() === LAUNCH, idle = alone ? (tripsFor(world)?.boats ?? []).filter((b) => b.id !== LAUNCH && (b.trips ?? 1) > 0) : [];
      if (idle.length > 1) return withTide(world, {
        aim: `Bring off ${men.name} from the beach, ${countWords(left)} of them, in as many trips as the tide allows. The launch is at it.`, task: true,
        remind: `The launch is bringing off ${men.name}, sir, ${countWords(left)} to come yet, and the ${idle[0]!.name} and the ${idle[1]!.name} lie idle. Shall we send them in with her? (send the cutter and the jolly boat for the soldiers)`, yes: "send the cutter and the jolly boat for the soldiers",
      });
      if (atFerry(f)) return withTide(world, { aim: `${atTheWork(world)} bringing off ${men.name}, ${countWords(left)} to come. ${turning ? `Keep the sweeps to her head meanwhile${guideAway(world) ? "" : ", and have the jolly boat back in time to go down to the bar with a light"}` : `Have her head turned to ${out} meanwhile${guideAway(world) ? "" : ", and the jolly boat back in time to go down to the bar with a light"}`}.` });
      // One trip more and no other: another matter than when there was time for several, and he is told of it once, whatever he said to that.
      const trips = Math.max(0, ...(tripsFor(world)?.boats.map((b) => b.trips ?? Infinity) ?? [])), last = trips === 1, aim = `Bring off ${men.name} from the beach, ${countWords(left)} of them, ${last ? "as many as one trip will hold" : "in as many trips as the tide allows"}.`;
      return withTide(world, {
        aim, task: true, ...(last ? { atOnce: true as const } : {}),
        remind: `${men.name.replace(/^./, (x) => x.toUpperCase())} are to be brought off, sir, ${countWords(left)} of them, and ${last ? "there's time for one trip more, and no other, before the bar shuts" : `every trip is ${tripWords(world)}`}. Shall we send the boats? (bring off the soldiers; send the jolly boat for the soldiers)`,
        ...(guideAway(world) ? {} : { yes: sendThem(world) }),
      });
    }
    // Over the bar already, though not yet in the clear.
    if (byTheLine(me.ship).along < BAR_FROM && me.crew.moored) {
      const orders = outOrders(world, sweeps);
      return {
        aim: `She lies at anchor outside the bar, and there's nothing to keep her: weigh, and stand ${out} till she is clear of the sands.`,
        ...(orders.length ? { remind: `She's outside the bar already, sir, and may go when you like. Shall we weigh, and stand out?${toDo(orders)}` } : {}),
      };
    }
    if (byTheLine(me.ship).along < BAR_FROM) return { aim: `She is over the bar. Hold on ${out} till she is clear of the sands.` };
    // Weighed with the bar shut: he was told that there was water on it "till half past seven in the morning", which was the morning's (a newcomer's play, 2026-12-30). Weighed for the morning's, she is on her way.
    if (shut && !me.crew.moored && !sand && shut.opens - world.t > 3600) return {
      aim: `The bar is shut till ${aboutTimeWords(shut.opens)}: let go the anchor in the pool, and go out on the morning tide.`,
      remind: `There's no water on the bar now, sir, till ${aboutTimeWords(shut.opens)}, and the water's leaving us here. Shall we let go the anchor, and lie for the morning tide? (let go the anchor)`,
    };
    const sail = sailOut(world, sweeps, out, shuts);
    if (sail) return sail;
    // The hour gone by with her coming down to it: there is water enough yet, and none to turn back in (channel-sand.ts, `clearsYet`).
    if (!shut && bar && bar.from > world.t) return {
      aim: `She is going out over the bar on the last of the water: hold on ${out}, and touch nothing, till she is over it.`,
      ...(Math.abs(norm180((me.crew.helm.order.kind === "course" ? me.crew.helm.order.heading : me.ship.heading) - outCourse(world))) < 12 ? {} : { remind: `There's water on the bar for her yet, sir, but not for long. Shall we hold on, and have her over it? (steer ${compassWords(outCourse(world))})` }),
    };
    const soon = !!bar && !!barLeft(world) && bar.until - world.t < 3600;
    if (shut) return { aim: shutAim(world, shut.opens, out) };
    if (tooLateToWeigh(world)) return { aim: `The bar shuts at ${shuts}, and she'd not be down to it by then: lie in the pool, and go out on the morning tide.` };
    // The master at it already (turn-first.ts): "weigh anchor" said again weighed her before her head was round, and she went on the bank (the browser's night, 2027-01-01).
    const turned = aimAbout(world, ANCHORS);
    if (turned?.want === "weigh" && me.crew.moored && !sand) return { aim: `The master is turning her head to ${compassWords(turned.heading!)}, and will weigh as soon as she's round. There's water on the bar till ${shuts}, and none after it.` };
    const orders = outOrders(world, sweeps);
    return {
      aim: `Take her out by the channel${sweeps ? " under the sweeps" : ""}, ${out}, before the bar shuts${soon ? `, ${barLeft(world)} from now` : ` at ${shuts}`}.`,
      // All of it in hand, he asks for none of it again (the whole mission played, 2026-12-28: "steer north by west", and she was steering it).
      ...(orders.length && !(sailsSet(me) && standsOut(world)) ? { remind: `${f?.outside && atIt ? "The boats are to look for us outside, sir" : "The passengers are ashore, sir, and the tide won't wait"}: there's water on the bar till ${shuts}, and none after it. Shall we get her out?${toDo(orders)}` } : {}),
    };
  }
  if (sand && !me.crew.moored && !onErrand(world, "land")) {
    const l = lastSeenLantern(world);
    if (friendsGone(world)) return { aim: `The friends have gone up from the beach, and there is no landing them now. ${sand.lifts ? `${lifting(world, sand)}: get her off, and out before the bar shuts.` : `${staysOn(world)}${inMorning(world) ? "." : ": get her off on it, and out."}`}` };
    // Their light showed for three hours and a half with her on the sand, and he spoke of it only when he was asked (a newcomer's play, 2026-12-28).
    if (l && l.answered === undefined && !world.service?.ended) return {
      aim: "Their light is showing. Answer it, and land the passengers from where she lies: the boats float where she does not.",
      remind: "Their light's showing, sir, and the boats can go in from where she lies, sand or no sand. Shall we send the four in? (answer with one light, and land the passengers)", task: true,
    };
  }
  if (sand && !me.crew.moored) return { aim: sand.lifts ? `${lifting(world, sand)}: get her off, and go on up the channel.` : onErrand(world, "land") ? "She is on the sand till the morning tide. The passengers are on their way in to the beach." : "She is on the sand till the morning tide: when the friends' light shows, land the passengers from where she lies." };
  // The captain means to do it with the boats, or nothing else is left tonight: she lies outside for them.
  const lies = lyingOutside(world);
  if (lies) return lies;
  // Shut in with the four aboard, and no water left for a boat: there is no landing, nor any standing out to sea till the morning (T277).
  // The rest is as it is with them landed: with the gun firing and "shall we weigh?" at the prompt, he was told to lie in the pool (2026-12-30).
  if (shut && friendsGone(world) && !onErrand(world, "land")) return { aim: `There is no water left for a boat to come to the beach. ${shutAim(world, shut.opens, out)}` };
  // In the channel yet, with water on the bar: "Shall we stand out to sea?", and to a yes the master could only say that the way out was by the channel (2026-12-30).
  if (friendsGone(world) && !onErrand(world, "land") && !sand && bar && stage !== "offing" && byTheLine(me.ship).along >= BAR_FROM) {
    // The counsel for her sails is the same, whoever has been landed: told to set the topsails where she lay, to leeward of the line, she was on the bank in a minute.
    const sail = me.crew.moored ? null : sailOut(world, sweeps, out, shuts);
    if (sail) return sail;
    const orders = outOrders(world, sweeps);
    return {
      aim: `There is no water left for a boat to come to the beach. Take her out by the channel${sweeps ? " under the sweeps" : ""}, ${out}, before the bar shuts at ${shuts}.`,
      ...(orders.length && !(sailsSet(me) && standsOut(world)) ? { remind: `There's no water left for a boat to come to that beach, sir, and there's no other night for it. There's water on the bar till ${shuts}, and none after it. Shall we get her out?${toDo(orders)}` } : {}),
    };
  }
  // At anchor in the channel and not in the pool: the landing goes on from there, but she has little room to turn there, and the tide leaves her some twenty minutes sooner than in the pool (measured, 2026-12-30).
  const sits = me.crew.moored && stage === "line" && !outsideTheBar(world) && !landed ? sitsDownAt(world) : null;
  if (sits !== null) {
    // What the landing asks is asked from here too: with no reminder, "next" ran the night by with the cutter manned alongside (the whole mission played, 2026-12-28).
    const on = landingStep(world);
    return { ...on, same: on?.aim ?? "short", aim: `She lies in the channel, short of the pool, with little room to turn her head out: she will sit down there at ${aboutTimeWords(sits)}. ${on?.aim ?? ""}`.trim() };
  }
  // At anchor in the pool with her lights showing: the landing's own aim would send her in to the cove, and she lies off it.
  const light = world.lanterns?.[0];
  // Theirs seen already, it is to be answered, darkened or not: with nothing to remind him of, it showed for two hours and a half and "next" ran the night's work by (2026-12-30).
  if (me.crew.moored && stage === "pool" && me.lights !== "darkened" && light && light.answered === undefined && !lastSeenLantern(world)) {
    return withTide(world, { aim: `Darken ship${turning ? "" : `, have her head turned to ${out}`}, and watch for the friends' light: they show it when they see her at anchor.` });
  }
  // Darkened there, they show it as soon as the sun is down and they see her: not at the hour agreed for a ship that lies off (the whole mission played, 2026-12-28).
  if (me.crew.moored && stage === "pool" && light && light.answered === undefined && !lastSeenLantern(world) && !friendsGone(world) && !counselUnanswered(world) && !world.service?.ended && !world.service?.tellTomorrow) return withTide(world, { aim: `Lie at anchor, darkened,${turning ? "" : ` her head turned to ${out},`} and watch for the friends' light: they show it as soon as the sun is down, when they see her here.` });
  const outside = outsideStep(world) ?? anchorOutside(world);
  if (outside) return outside;
  // At anchor outside, with the marks in sight: the way in is to be made yet, and there is an hour for it.
  if (me.crew.moored && (stage === "offing" || outsideTheBar(world)) && marksSeen(world) && bar && world.t < bar.until) return {
    aim: `She lies at anchor outside. Weigh in time to be at the entry when there is water on the bar, at ${aboutTimeWords(bar.from)}: the pilot will say when.`,
    ...(weighsNow(world) ? { remind: "It's time we were under way, sir, if she's to be at the entry with the water and the light. Shall we weigh? (weigh anchor)" } : {}),
  };
  if (me.crew.moored || world.t >= (world.lanterns?.[0]?.from ?? Infinity)) return withTide(world, landingStep(world));
  // Going down already (played as told, 2026-12-28).
  if (stage === "pool" && (me.anchors ?? []).some((a) => a.where === "down")) return { aim: "The anchor is down in the pool: let her bring up to it." };
  // Nobody tells him that she is in it (the user, 2026-12-29): only that there is no more time to look, when there is none.
  if (nearPool(world)) return { aim: `Find the pool: the spire is ${POOL_ANGLE} degrees from the mill there, with the rock and the mill in one. Let go the anchor at that place, and turn her head out before the friends' light.`, ...(isThroughPool(world) ? { remind: "She's through the middle of the pool, sir. Shall we let go the anchor? (let go the anchor)" } : {}) };
  if (stage === "pool" && knownInPool(world)) return { aim: "Anchor in the pool, and turn her head out, before the friends' light.", remind: "She should be in the pool, sir, by the log. Shall we let go the anchor? (let go the anchor)" };
  const dark = darkStep(world);
  if (stage !== "offing" && dark) return dark;
  const marks: LevelStep = { aim: `Keep the white rock and the mill in one, ${compassWords(c.line)}, or the rock just open to the left of it, till she is in the pool, with the spire ${POOL_ANGLE} degrees from the mill.` };
  if (mustGoRound(world) && !me.crew.moored) return {
    aim: "Put her about and stand out: she cannot win back to the line before the sand. Then come at the entry again, from the westward.",
    remind: `She'll not win back to the line this time, sir, and there's sand ahead. Shall we put her about, and come at it again? (${standOff(world)})`,
  };
  if (stage === "line") return marks;
  if (dark) return dark;
  const bearings = `the ruined spire bears ${halfPointWords(ENTRY_BEARINGS.spire)} and the lone tree ${halfPointWords(ENTRY_BEARINGS.tree)}`;
  if (entryUnlaid(world)) return {
    aim: `Lay off the entry on the chart: from it ${bearings}. Then bring her to it, once there is water on the bar.`,
    remind: c.shown ? "The entry's not laid off yet, sir, and we've the light till about a quarter to five. Rule the two lines as he showed you; or shall the master lay it off? (lay off the entry for me)"
      : "The entry's on no chart, sir. It must be laid off from the spire and the tree, and we've the light till about a quarter to five. Shall the master show how it's done? (ask the master for help; or lay off the entry for me)",
  };
  // Lying to, she is set past the entry: the master has said so, and the first lieutenant has the same order for it (T267).
  const set = setToLeeward(world);
  if (set?.how === "late") return {
    aim: "She is set too far to leeward to be at the entry with light enough to go in by. Anchor her outside the sands, and send the boats in when the friends' light shows.",
    remind: "She's too far to leeward to be at the entry by the light, sir. The boats can do it from outside. Shall we anchor her there? (anchor outside the sands)",
  };
  if (set) {
    const off = set.proposal.kind === "full-and-by" ? set.proposal.tack : undefined;
    return {
      aim: `She is set ${setTowards(set.toward)} while she lies, and will not fetch the entry for long. Fill, and ${off ? "stand off to windward till the pilot calls her in" : "stand in for it"}.`, same: "set to leeward",
      remind: `She's set ${setTowards(set.toward)} while she lies here, sir, and away from the entry. Shall we fill, and ${off ? `stand off till the pilot calls us in? (full and by on the ${off} tack)` : "make for it? (make for the entry)"}`,
    };
  }
  // The pilot has him lie off till there is water, and the first lieutenant says the same (channel-early.test.ts).
  const early = tooEarly(world), off = early && !early.off ? standOff(world) : "", headsOut = Math.abs(norm180(me.ship.heading - c.line)) > 90;
  if (early?.off && headsOut) return { aim: `Stand on as she goes, off the land, till there is water on the bar at ${aboutTimeWords(early.from)}. The pilot will say when it is time to turn back for the entry.` };
  if (early) return {
    aim: `Stand off the entry till there is water on the bar, at ${aboutTimeWords(early.from)}.${early.off ? " The pilot will say when it is time to turn back for it." : ""}`,
    // What she is doing already he does not ask for (evenings as told, 2026-12-28).
    ...(early.off || standingOff(world, off) ? {} : { remind: `There isn't the water on the bar for her before ${aboutTimeWords(early.from)}, sir. Shall we stand off till then? (${off})` }),
  };
  if (gainsRoom(world) && !entryOrdered(me)) return { aim: `Stand on till she is well to windward of the line, and then stand in for the entry again: the pilot will say when. The light serves till about a quarter to five.` };
  // Nobody tells him that he has come to it (the user, 2026-12-29): how it is found, and what is to be done from there.
  if (!early && pilotConsIn(world)) return { ...marks, aim: `Find the entry: the spire and the tree are ${ENTRY_ANGLE} degrees apart there, and the rock and the mill in one. ${marks.aim}` };
  // Ordered to it at twenty past four, two miles to windward: she beat on for it an hour, half of it in the dark, and nobody said that it was too late (played on the page, 2026-12-29).
  const making = entryOrdered(me);
  if (making && !tooFarForLight(world, true)) return { aim: `She is standing in for the entry, where ${bearings}: the marks will come in one as she comes up to it${bar && bar.from > world.t ? `, and there is water on the bar from ${aboutTimeWords(bar.from)}` : ""}.` };
  if (making || tooFarForLight(world)) return {
    ...(making ? { atOnce: true as const, same: "bound for it too late" } : {}),
    aim: "She is too far off to be at the entry with light enough to go in by. Stand back, anchor her outside the sands, and send the boats in when the friends' light shows.",
    remind: "She's too far off to be at the entry by the light, sir. The boats can do it from outside. Shall we stand back, and anchor her there? (anchor outside the sands)",
  };
  // She would be there before the hour he was told: the pilot calls her in, and the first lieutenant does not ask before him (the user's play, 2026-12-29).
  if (bar && beforeItsTime(world)) return { aim: `Bring her to the entry, where the ruined spire bears ${halfPointWords(ENTRY_BEARINGS.spire)} and the lone tree ${halfPointWords(ENTRY_BEARINGS.tree)}, once there is water on the bar, at ${aboutTimeWords(bar.from)}. She would be there before it now: the pilot will say when it is time to stand in.` };
  // Asked at half past three from the offing, he said nothing of the water (a captain playing from the page, 2026-12-28).
  const lie = setWhileLying(world), drifts = lie ? `She's set ${setTowards(lie.toward)} while she lies here, sir. ` : "";
  const wait = bar && bar.from > world.t ? `There's no water on the bar for her before ${aboutTimeWords(bar.from)}, but we may be off the entry in good time for it. ` : "";
  return {
    aim: `Bring her to the entry, where the ruined spire bears ${halfPointWords(ENTRY_BEARINGS.spire)} and the lone tree ${halfPointWords(ENTRY_BEARINGS.tree)}, once there is water on the bar.`,
    remind: `${drifts}${wait}The entry's where the spire bears ${halfPointWords(ENTRY_BEARINGS.spire)}, sir, and the tree ${halfPointWords(ENTRY_BEARINGS.tree)}, and we've the light till about a quarter to five. Shall we stand in for it? (make for the entry)`,
  };
}
