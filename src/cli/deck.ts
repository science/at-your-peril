/**
 * The answers to the orders on deck (docs/design/the-hoy.md, quarters.md, the-boat-ahead.md,
 * gunnery.md): "shiver the main topsail", "grapple her", "beat to quarters", "hoist out the cutter",
 * "run out the guns", "fire as they bear", "what do you make of the hoy?". They run alongside the
 * order in force. The order parser reads them (src/command/deck-lexicon.ts and the tiers above, as
 * every order is: every-order-understood.md, O3); this file carries them out and answers.
 */
import { keptOnDeck } from "../orders/captain-aloft.ts";
import { goTo } from "../orders/cabin.ts";
import { staysOnDeck } from "../present/aloft-words.ts";
import { refusedAll, wordNotSent } from "../orders/kergoat-leave.ts";
import { takeHisMenWords, wontCome } from "../present/kergoat-words.ts";
import * as Maths from "../core/maths.ts";
import { deckFightAnswer } from "./boarding-deck.ts";
import { boatGunAnswer } from "./boat-gun-deck.ts";
import { hurtAshore, soundFirst } from "../present/wounded-words.ts";
import { herHand, surgeonTold } from "../present/word-passed-words.ts";
import { patrolVessel } from "../orders/patrol.ts";
import { broughtBack, onErrand, errandBoat, PER_HEAD } from "../orders/landing.ts";
import { hailAnswer, nightSignalAnswer } from "./night-signal-answers.ts";
import { answerHail, answerInLights, LIE_CLOSE, warnBoat } from "../orders/patrol-boat.ts";
import { lightsLie, recallGuide, sendGuide, wayOpens, yardsOff } from "../orders/channel-lead.ts";
import { poolMarksAnswer } from "../present/night-answers.ts";
import { lieOutsideWords, outFirstWords, barPlaceWords, barWords, lieOutQuestion, meetOutQuestion, weighByWords, guideWords, meetOutsideWords, rockWords, NO_LIGHT, jollyWhere, lightsWords, poolWords, yardsSaid } from "../present/channel-words.ts";
import { hailBack, lightToShore, NOISY, pullTo, sendDecoy } from "../orders/cliff-boat.ts";
import { sideOfLanterns } from "../orders/cliff-watch.ts";
import { callDown, sendAloft } from "../orders/aloft.ts";
import { coloursExcused, summon } from "../orders/convoy.ts";
import { takeDeparture } from "../orders/departure.ts";
import { orderSweeps, sweepsOut, underSweeps } from "../orders/sweeps.ts";
import { moveBySweeps } from "../orders/sweeps-moves.ts";
import { resolveCourse } from "../orders/compile.ts";
import { movedAnswer, rowedAnswer } from "../present/sweeps-words.ts";
import type { GameEvent, OrderSpec } from "../orders/types.ts";
import { asksToBring, farUp, pullToTheLine, whyNotPulled, type NotPulled } from "../orders/to-the-line.ts";
import { orderedPlace, saidOrders } from "../orders/level-orders.ts";
import { eraseWaypoint, markWaypoint, nameTaken, waypointName, waypointOf } from "../orders/waypoints.ts";
import { ENTRY, ENTRY_NOWHERE, entryAt, entryMarks, entryUnlaid, layOffBar, layOffEntry, layOffLine, layOffPool, markEntry, markPool } from "../orders/channel-entry.ts";
import { entryHelp, entryLaidWords, entryMarkedWords, NO_ENTRY, partLaidWords, poolHelp, poolMarkedWords } from "../present/entry-words.ts";
import { whereAnswer } from "../orders/land-watch.ts";
import { forceWords } from "../orders/force.ts";
import { shotAimWords } from "../present/aim-words.ts";
import { stormAnswer, withdrawAnswer } from "./raid-deck.ts";
import { countWords as headCount, numberWords, possessive } from "../core/words.ts";
import { bearingTo, relativeBearing } from "../core/relative.ts";
import { orderRepair, repairAnswer, repairWords } from "../orders/repairs.ts";
import { recallToGuns } from "../orders/recall.ts";
import { sectionName } from "../ship/ship.ts";
import { orderWreck } from "../orders/wreck.ts";
import { yaw } from "../orders/yaw.ts";
import { herHarm } from "../orders/seen.ts";
import { tackleOf } from "../orders/anchors.ts";
import { yawToFire } from "../orders/yaw-fire.ts";
import { wetSails } from "../orders/wet-sails.ts";
import { landingToMake, lastPickupGone, mayComeAgain, oneNight, offerSurfCounsel, offerToLeaveNight, asksBeforeLight, offerToWaitForLight, whyNotAnotherNight } from "../orders/surf-counsel.ts";
import { lightNow, showsLights } from "../orders/clarity.ts";
import { lightsShow } from "../weather/light.ts";
import { leadOrder } from "../orders/lead.ts";
import { deepSeaLead } from "../orders/deep-sea.ts";
import { lyingFast } from "../orders/anchor-watch.ts";
import { NOT_TONIGHT, offerToSignal, toldTomorrow } from "../orders/night-signal.ts";
import { friendsGone, shoreAwaitsAnswer, showLight, unseenWords } from "../orders/lanterns.ts";
import { fetchesMore, haveThemUp, inLaunch } from "../orders/launch-full.ts";
import { atWork, boatMark, type BoatWant, type GivenUp, giveUp, jollyAt, restorer, seatsWords, workAt, workDoing } from "../orders/boat-errand.ts";
import { askBeforeSending, askedOfAnother, fourStay, fourUnspoken, keepBack, leaveSeats, madeReady, mayAskFour, noteCalled, seatedIn, takeSeats } from "../orders/seats.ts";
import { hasWork, inHerPlace, manyBerths, peopleIn, roomFor, ropeOf, ropesOf, sideOf } from "../orders/berths.ts";
import { fourRefuse, friendsKnown, hasFour } from "../orders/before-light.ts";
import { crewOut, grounded, keepTillAfloat, mannedUnderFire, notByWord, sitInHer, wantsWater } from "../orders/dry-boat.ts";
import { satInWords, tillAfloatWords } from "../present/dry-boat-words.ts";
import { backWords, boatNow, seatedWords, whoInHer } from "../present/boat-now.ts";
import { partyFor, placeFor, sendToLand, SURF_MOST, SURF_RUN, type ShoreParty } from "../orders/landing.ts";
import { askRockLight } from "../orders/rock-light.ts";
import { meetOutside } from "../orders/channel-meet.ts";
import { followsUs } from "../orders/leaving-boat.ts";
import { sternLanterns } from "../orders/stern-lanterns.ts";
import { readyBoats } from "../orders/boats-ready.ts";
import { backUnderWay, byHerself, endFerry, ferryLeft, flatDries, carriesOff, fourEmbark, goesWithFour, inTheWood, JOLLY, LAUNCH, onBeach, onLanding, sendShuttle, shuttleOf, shuttles, soldiersGone, soldiersOf, tooLateFor, tellToGo, toldToGo, tooLateForFour, tooShoalFor } from "../orders/ferry.ts";
import type { ShorePlace } from "../coast/beach.ts";
import { courseWords, norm360, POINT } from "../core/angles.ts";
import { formatLat, formatLon, toLatLon } from "../core/geo.ts";
import { COURSE_MILES, DEFAULT_PORT, hailPrize, KEEP_MILES, signalPrizes, type PrizeStep } from "../orders/prizes.ts";
import { enforce } from "../orders/rulings.ts";
import { GUN_CREWS, gunsLeftWords, partyOf } from "../orders/parties.ts";
import { RAID_HANDS } from "../orders/raid-hands.ts";
import { tideTooLate } from "../orders/boat-tide.ts";
import { boatWaterAnswer, tideShutWords } from "../present/boat-tide-words.ts";
import { manPumps, pumpsWords, stopPumps, stopPumpsWords } from "../orders/water.ts";
import { reckonedOf, doubtWords, pointName } from "../orders/dead-reckoning.ts";
import { colours, NATION_NAMES, nationOf, showColours, type ColoursOrder, type Nation } from "../orders/colours.ts";
import { abackNeeds, back, fillAll, SHIVER_GROUPS, shiver, spill, stop, type BackGroup, type ShiverGroup } from "../orders/deck.ts";
import { noTimeToShorten } from "../orders/reckoning.ts";
import { boardersAway, castOff, grapple, GRAPPLE, type DeckAnswer } from "../orders/grapnels.ts";
import { cutClear, holdsOf, lash, throwGrapnels } from "../orders/holds.ts";
import { gapBetween, solid } from "../orders/solids.ts";
import type { World } from "../orders/world.ts";
import { isSet, isSpilled, presetSet, spankerName } from "../ship/ship.ts";
import type { DeckIntent } from "../orders/directive.ts";
import { atQuarters, beatRetreat, beatToQuarters, clearedForAction, clearingLeft, enemyInSight, type QuartersAnswer } from "../orders/quarters.ts";
import { askAback, askHookOn, closeInquiry, askStrikeSpares, offerCloseToHail, offerColoursToSummon, offerColoursToTakeHer, offerDraw, offerHerBoat, offerOwnColours, offerMenFromGuns, offerRecall, offerRoundTo, offerQuarters, offerQuartersToFire, offerRunOut, wayAtLowering, wayAtRecall, askNow, noNearer } from "../orders/officers.ts";
import { OWN_BOAT } from "../orders/compile.ts";
import { dropAim, keepAim } from "../orders/kept.ts";
import { comingBackNow, gunOfHimself, gunServes, unansweredTo } from "../orders/seeing-done.ts";
import { signalChecks } from "../orders/midshipman.ts";
import { boatAlongside, boatInPlace, boatMeant, boatName, boatOfficerName, boatToSend, boatVessel, clearAway, clearAwayNext, FIRST_CUTTER, musterBoatCrew, shoreBoat, hoistIn, isOurBoat, landingErrand, hoistOut, hoistWhenIn, hoistOutForErrand, hoistOutInTurn, hoistOutNext, hoistOutToTow, menLeft, noBoatLeft, secureCleared, tacklesBusy, type HoistAnswer, type Mustered } from "../orders/boats.ts";
import { signalledWords, awayBoat, boatDistanceWords, boatOfficerOf, fromTowSeconds, officerOf, placeFor as placeAtRope, possess, recallBoat, sendToLieBy, signalBoat, veerAstern, waitingToHaulUp, whereSeen, mayHaulUp } from "../orders/boat-officer.ts";
import { gainTime, type Ruse } from "../orders/private-signal.ts";
import { fireSignalGun, type GunTo } from "../orders/signal-gun.ts";
import { answerOrder, askRepeat, haulDown } from "../orders/signals.ts";
import { castLoose, chasersReadyIn, crewlessGuns, drawAndLoad, ensureGuns, gunsOf, manSide, heldOtherThan, loadWhenCleared, loadWith, manGunsFrom, type GunHandsFrom, reloadFresh, runIn, runOut, secureGuns, type GunsAnswer } from "../orders/guns.ts";
import { struckLead } from "../orders/struck-known.ts";
import { herFireWords } from "../present/her-fire.ts";
import { aimAt, ceaseFiring, fireAsTheyBear, fireBroadside, fireByBroadside, holdForWord, fireChasers, fireWarningShot, gunTarget, setGunTarget, type FireAnswer } from "../orders/firing.ts";
import type { Aim } from "../crew/laying.ts";
import { SHOT_NAMES, type GunSide, type ShotKind } from "../ship/guns.ts";
import { cablesWords, countWords } from "../present/view.ts";
import { chaseBears, chasersFor, shiftChasers } from "../orders/chasers.ts";
import { castOffTow, passTow } from "../orders/tow.ts";
import { GUN_KINDS } from "../ship/guns.ts";
import { aboard, boatWorkInHand, dropLandAfter, landAfterOf, landsAfter, laterOf, SAFE_WAY, setLandAfter, setLater, stoveChance, waiting, waitsFor } from "../crew/boats.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { compassName, compassWords, describeRelative, norm180 } from "../core/angles.ts";
import { byEye, rangeWords } from "../core/distance.ts";
import { knownOf, nameOf, spokenName } from "../orders/known.ts";
import { canMakeOut } from "../orders/stages.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { harmWords, bendWords, clockTime, sparesDownWords, sparesUpWords, stormWords, figureWords, describeEvent, inquiryWords, knotsWords, NOTHING_ABACK, ROLE_NAMES } from "../present/text.ts";
import { nameOfSails, sailsNamed } from "../ship/groups.ts";
import { spoken, spokenAll, type Speaker } from "../present/speaker.ts";
import { askToGoHome } from "../orders/going-home.ts";
import { whyNotHome } from "../present/going-home.ts";
import { agoWords, minutesWords, perceive, sailsSet, secondsWords } from "../present/view.ts";
import { trackedVessel, vesselNames, watchFigure } from "../orders/tracked.ts";
import { TRIM_GROUPS, type TrimGroupId } from "../ship/types.ts";
import { issueOrder, stopAlongside, stopStation } from "../orders/orders.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { specOf } from "../orders/findings.ts";
import { isOurs, ours, type Vessel } from "../orders/world.ts";
import { normalise } from "../command/normalise.ts";
import { hailHerBoat, herBoatFacts, withinHail } from "../orders/her-boat.ts";
import { oneSlip } from "../command/slips.ts";
import { reachOf } from "../orders/tactics.ts";
import { enemyOf } from "../orders/gun-reports.ts";
import { anchorAnswer } from "./anchor-deck.ts";
import { giveDiscretion } from "../orders/wounded.ts";
import { orderRally } from "../orders/remedies.ts";
import { asksToTurn } from "../orders/turn-first.ts";
import { asksFartherOut, lieOutside } from "../orders/channel-lie-outside.ts";
import { anchorsAnyway } from "../orders/doubtful-berth.ts";
import { outsideTheBar, asksShortOfPool, channelStage, marksSeen, guideAway } from "../orders/channel.ts";
import { tripsFor } from "../orders/trips.ts";
import { gunsOverboard, riseOf, startWater, waterAboard } from "../orders/lighten.ts";
import { markOf, marksStand, measureAngle, takeBearing, waitForAngle, waitForBearing, waitForOne } from "../orders/marks.ts";
import { orderDisguise, peopleBelow, speaker } from "../orders/disguise.ts";

/** Whether our ship has a mizzen mast (a brig has not). */
const hasMizzen = (world: World): boolean => ours(world).cls.sails.some((x) => x.mast === "mizzen");
const SAIL_NAME: Record<ShiverGroup, string> = { fore: "the fore topsail", main: "the main topsail", mizzen: "the mizzen topsail", spanker: "the spanker" };
/** A sail the captain may shiver, by her own name for it: a brig's boom mainsail for the spanker (S6 step 6). */
const sailWord = (world: World, g: ShiverGroup) => (g === "spanker" ? `the ${spankerName(ours(world).cls)}` : SAIL_NAME[g]);
const MANOEUVRE_WORDS: Record<string, string> = { tack: "going about", wear: "wearing", "heave-to": "heaving to" };

/**
 * A sail worked by hand takes the sail out of the master's hands, as a sail order does: a station
 * he keeps on a vessel ends and the sails he spilled for it are filled. The sails the captain has
 * just ordered (`groups`) stay as he ordered them.
 */
function takeTheSail(world: World, groups: readonly TrimGroupId[]): void {
  const v = ours(world);
  if (!v.crew.station && v.crew.task?.kind !== "alongside") return;
  const kept = groups.map((g) => [g, v.ship.trim[g].mode] as const);
  stopStation(world, v);
  stopAlongside(v); // laying a vessel aboard, the sail was his: his work ends with it
  for (const [g, mode] of kept) v.ship.trim[g].mode = mode;
}

/** Sail would have to come in before these yards were laid aback: the master would wait for it, given time. */
function needsSailIn(world: World, groups: readonly BackGroup[]): boolean {
  const need = abackNeeds(world, groups);
  return need.sails.length > 0 || need.over.length > 0;
}

/**
 * The master's line when yards ordered aback must wait (laying-aback.md, L2): he is taking in the
 * sails that endanger a mast first, or shivering the yards in place of backing them, and asks
 * whether that is the captain's wish. Nothing when they were backed at once.
 */
function abackWords(world: World, groups: readonly BackGroup[], r: { first?: string[]; over?: string[] }): string[] {
  if (!r.first?.length && !r.over?.length) return [];
  const a = askAback(world, groups, r);
  if (a.asked) return [`${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}`];
  return [`${ROLE_NAMES.master}: The ${a.mast} will not stand it aback in this, sir: ${r.over?.length ? "I'll shiver instead" : `I'll take in ${a.name} first`}.`];
}

/**
 * The master's answer about a thing, with the best bearing and range he has (the-captains-view.md,
 * "Range by eye"). In sight: how it bears and how far off as the deck judges it, or hull down and
 * too far to judge; of a vessel, her course and speed or how long until the watch has them. Out of
 * sight: a fixed mark where he reckons it lies now; a vessel where she was last seen, and where she
 * would be on the course and speed he had for her.
 */
/** What sail she is under, as the master sees it (T27): told when she is in sight and not hull down. */
function sailOf(world: World, id: string): string {
  const seen = perceive(world).marks.find((m) => m.id === id), v = world.ships.find((x) => x.id === id);
  if (!seen || seen.rangeCables === null || !v) return "I can't make out her sail from here, sir.";
  const plan = presetSet(v.ship, v.cls);
  return plan ? `She is under ${plan}, sir.` : "Her sails are being worked, sir: she is between one plan and another.";
}

/** What colours she shows, as our people have read them, or can from the deck when they know her already. */
function flagOf(world: World, id: string): string {
  const me = ours(world), v = world.ships.find((x) => x.id === id), read = knownOf(me, id)?.made?.colours;
  const nation = read ? read.nation : v && canMakeOut(world, me, "deck", v, "colours") ? colours(v) : null;
  return nation ? `She shows ${NATION_NAMES[nation]} colours.` : read ? "She has hauled down her colours, and shows none." : "I see no colours on her.";
}

/** "Ask her to show her flag" (found in play, 2026-12-30): what she shows; and if that is nothing, what we have to ask it of her with. Whether she answers is hers to say. */
function flagAsked(world: World, id: string): string {
  const said = flagOf(world, id), me = ours(world);
  if (/^She shows/.test(said)) return said.replace(/\.$/, ", sir.");
  // What she sees at our peak now, ours or another's, is the captain's affair.
  const flying = colours(me) !== null;
  return `${said} We've no way to ask it of her but ${flying ? "a gun to leeward, sir, with our colours flying as they are" : "to show her ours, sir, and a gun to leeward with them"}. (${flying ? "" : "hoist our colours; or "}fire a gun to leeward)`;
}

/** "Hail her", with nothing said of what for: what may be said to her where she lies, or how to come within hail. */
function hailedOnly(world: World, o: Extract<DeckIntent, { kind: "hail-boat" }>): string[] {
  if (o.boat) {
    const name = boatName(ours(world).cls, o.boat);
    return [boatVessel(world, o.boat) ? `What shall I tell the ${name}, sir? (recall the ${name})` : `The ${name}'s aboard, sir.`];
  }
  const her = world.ships.find((v) => v.id === o.vessel && v !== ours(world));
  if (!her) return ["There's no one in sight to hail, sir."];
  // Struck to us, there is one thing to hail her for.
  if (struckPrizes(world).some((v) => v.id === her.id)) return hailBoatAnswer(world, her.id);
  const known = spokenName(world, her.id), name = known ? `the ${known.replace(/^the /i, "")}` : "her";
  if (!withinHail(world, her.id)) return [`She's beyond hail, sir: we must close her first. (close ${name})`];
  // A merchant may be spoken to as one of her own, or told to strike; a man-of-war is summoned by neither.
  const cv = world.convoy?.vessels.find((x) => x.id === her.id && x.role === "merchant" && x.state !== "taken");
  return [`What shall we say to her, sir?${!cv ? "" : cv.believes === "friend" && speaker(world) ? " (hail her in French; or order her to strike)" : " (order her to strike)"}`];
}

/** A vessel lost sight of longer than this (s): he no longer reckons where she would be. */
const RECKONS_HER = 1800;

function makeOf(world: World, id: string): string {
  // One of our own boats at the ship, or in to the beach: what she is about, and not how she bears (the user's play, 2026-12-29: "not in sight", of the cutter alongside).
  const now = isOurBoat(world, id) || workAt(world, id) ? boatNow(world, id) : null;
  if (now) return now;
  const me = ours(world), { ship } = me;
  const seen = perceive(world).marks.find((m) => m.id === id), k = knownOf(me, id);
  const fixed = world.objects.some((o) => o.id === id && !o.motion);
  // Never sighted, the patrol lugger is what the orders call her: nobody has told him her name.
  const unmet = patrolVessel(world)?.id === id ? "the lugger" : trackedVessel(world, id)?.name;
  const said0 = capital(seen?.name ?? (k ? nameOf(world, k) : unmet ?? "she"));
  // Her state first, if she has struck (T154): "Vigilante has struck, sir. She bears ..."
  const vessel = fixed ? undefined : world.ships.find((x) => x.id === id && x !== me);
  const lead = vessel ? struckLead(world, vessel, said0) : null;
  // Then what she last fired, as our people could tell it (T161).
  const fire = vessel ? herFireWords(world, vessel) : null;
  const before = [lead, fire].filter(Boolean).join(" ");
  const name = lead ? "She" : said0;
  const led = (words: string) => (before ? `${before} ${words}` : words);
  /** How a point `dx`, `dy` m from her bears and how far off, as reckoned: "WSW, two points on the larboard bow, 6 cables off". */
  const reckoned = (dx: number, dy: number, about = "") => {
    const b = (Maths.atan2(dx, dy) * 180) / Math.PI;
    return `${compassName(b)}, ${describeRelative(norm180(b - ship.heading))}, ${about}${rangeWords(byEye(Maths.hypot(dx, dy) / NAUTICAL_MILE))} off`;
  };
  if (seen) {
    const range = seen.rangeCables === null ? `hull down, sir: too far off to judge ${fixed ? "its" : "her"} distance.` : `${rangeWords(seen.rangeCables / 10)} off, sir.`;
    const said = `${name} bears ${seen.bearingName}, ${seen.relative}, ${range}`;
    const figure = fixed ? null : watchFigure(world, id);
    const told = figure ? `${said} ${figureWords(figure)}` : said;
    // Then what he can make out of her force as she closes (the first command's UAT, 2026-12-17).
    const v = fixed ? undefined : world.ships.find((x) => x.id === id && x !== me);
    const force = v ? forceWords(world, me, v) : null;
    // And her harm, of one we have been firing on: what can be seen of it from our deck (mission-1-newcomer.md).
    const marks = v && v.rulings?.log.length && !v.prize && gunTarget(world)?.id === id && seen.rangeCables !== null ? harmWords(herHarm(v, seen.rangeCables * CABLE)) : null;
    const harm = marks ? `${marks === "no harm to be seen" ? "There's no harm to be seen in her from here" : `What I can see of her harm: ${marks}`}.` : null;
    return led([told, force, harm].filter(Boolean).join(" "));
  }
  // A place the written orders name: where his reckoning puts it, as "where is the cove?" was answered before it was a mark.
  const place = seen ? null : orderedPlace(world, id);
  if (place) return whereAnswer(world, place.name.replace(/^the /, ""));
  if (!k) return led(`${name} is not in sight, sir.`);
  const away = `${before ? `${before} ${name}` : name} is out of sight, sir`;
  // From where he reckons she is (the-chart-table.md, decision 4).
  const here = reckonedOf(world);
  if (fixed) return `${away}. By my reckoning it bears ${reckoned(k.last.x - here.x, k.last.y - here.y)}.`;
  const last = `${away}: last seen bearing ${compassName(k.last.bearing)}, ${rangeWords(byEye(k.last.range / NAUTICAL_MILE))} off, ${agoWords(world.t - k.last.t)}.`;
  if (!k.figure || k.figure.speedKn < 0.75 || world.t - k.figure.t > RECKONS_HER) return last;
  const run = k.figure.speedKn * KNOT * (world.t - k.figure.t), c = (k.figure.course * Math.PI) / 180;
  return `${last} On the course and speed I had for her she would bear ${reckoned(k.last.x + Maths.sin(c) * run - here.x, k.last.y + Maths.cos(c) * run - here.y, "about ")} now.`;
}

/** "What's the status of the cutter?" (boat-now.ts): what she is about; away on other work, how she bears; and a boat aboard or not to be told of, where they all are. */
export function boatAsked(world: World, id: string, who = false): string[] {
  const where = boatNow(world, id), people = who && where ? whoInHer(world, id) : null, now = people ? `${people} ${where!.replace(", sir", "")}` : where;
  return now ? [spoken("first-lieutenant", now)] : boatVessel(world, id) ? [spoken("master", makeOf(world, id))] : boatsAnswer(world);
}

/**
 * "What vessels are in sight?" (playtest 2026-12-11): the master names each vessel the deck can see, how she bears
 * and how far off, and what she is to us (struck, our prize, our boat); then those lost to sight.
 */
export function sightAnswer(world: World): string {
  const me = ours(world);
  // Escaped, she is named among the escaped only, not in sight (T81: "in sight ... escaped" just after "she's away into the fog").
  const seen = perceive(world).marks.filter((m) => trackedVessel(world, m.id) && world.convoy?.vessels.find((x) => x.id === m.id)?.state !== "escaped");
  const state = (id: string) => world.convoy?.vessels.find((x) => x.id === id)?.state;
  const said = seen.map((m) => {
    const v = world.ships.find((x) => x.id === m.id);
    // Ours before struck (ticket T24): a prize taken is ours though she struck, and an escort ruled beaten and taken too.
    const what = state(m.id) === "taken" || v?.prize ? ", our prize" : v && v !== me && (isOurs(world, v) || !!boatOfficerOf(v)) ? ", ours"
      : state(m.id) === "struck" || v?.rulings?.beaten ? ", struck" : "";
    // No capital mid-list (ticket T30: "; A strange sail"): a name is capitalised already.
    // Under half a cable she is close aboard (ticket T30: "0 cables").
    return `${m.name} ${m.bearingName}, ${m.rangeCables === null ? "hull down" : m.rangeCables < 0.5 ? "close aboard" : rangeWords(m.rangeCables / 10)}${what}`;
  });
  // Lost in the fog, or run out of sight in clear air (ticket T30: those dropped out of the list unnamed).
  const lost = Object.values(me.known?.list ?? {}).filter((k) => (k.lostAt !== undefined || (k.kind === "vessel" && !k.deck && !k.masthead && trackedVessel(world, k.id)))
    && !seen.some((m) => m.id === k.id) && state(k.id) !== "escaped")
    .map((k) => {
      // Where she was last seen, from where we are now: which way they went is what he asks (mission-1-newcomer.md).
      const at = reckonedOf(world), dx = k.last.x - at.x, dy = k.last.y - at.y;
      return `${nameOf(world, k)}, last seen ${compassName((Maths.atan2(dx, dy) * 180) / Math.PI)}, ${rangeWords(byEye(Maths.hypot(dx, dy) / NAUTICAL_MILE))} from here, ${agoWords(world.t - k.last.t)}`;
    }); // after the colon, no capital (T81: "Lost to sight: The cutter")
  // Escaped, she is named here, once (ticket T30), in sight or not (T81).
  const gone = world.convoy?.vessels.filter((x) => x.state === "escaped" && !seen.some((m) => m.id === x.id) && spokenName(world, x.id) !== null).map((x) => spokenName(world, x.id)!) ?? [];
  const parts = [said.length ? `In sight, sir: ${said.join("; ")}.` : "Nothing in sight, sir."];
  if (lost.length) parts.push(`Lost to sight: ${lost.join("; ")}.`);
  if (gone.length) parts.push(`Escaped: ${list(gone)}.`);
  return parts.join(" ");
}

/**
 * "What's our position?" (T5, the user 2026-12-11, overnight question 20): the master's answer from his reckoning, never
 * the truth. The latitude and longitude by account, then how far and how she bears from the last known point: the last
 * fix by cross bearings, named by its marks, or her departure where the reckoning began.
 */
export function positionAnswer(world: World): string {
  const said = positionFigures(world);
  // On a coast, where it matters, how far he would trust it (the coordinator's follow-up, 2026-12-17).
  return world.coast ? `${said} ${doubtWords(world)}${byTheMarks(world)}` : said;
}

/** Off the pilot's channel with the marks in sight and neither a departure taken nor two of them crossed of late, the two bearings that would put her right: he was given a latitude, and never told how to better it (a play from the page, 2026-12-28). */
function byTheMarks(world: World): string {
  if (!world.channel || channelStage(world) !== "offing" || !marksSeen(world) || world.t - Math.max(world.reckoned?.fix?.t ?? -Infinity, world.reckoned?.departure?.t ?? -Infinity) < FIX_SERVES) return "";
  const names = entryMarks(world).map((e) => e.mark.name);
  return ` The bearings of ${list(names)} would put her right on the chart, sir. (${names.map((n) => `take a bearing of ${n}`).join("; ")})`;
}
/** A fix is good enough to go on by for so long (s). ESTIMATE. */
const FIX_SERVES = 600;

function positionFigures(world: World): string {
  const at = reckonedOf(world), r = world.reckoned;
  const g = toLatLon(world.origin, at);
  const head = `By account, sir, ${formatLat(g.lat)}, ${formatLon(g.lon)}`;
  const from = r?.fix
    ? { x: r.fix.x, y: r.fix.y, words: `the fix at ${clockTime(r.fix.t)} by ${r.fix.marks.length > 1 ? "cross bearings on" : "the pilot's eye, on"} ${list(r.fix.marks.map((id) => pointName(world, id)))}`, at: "at the fix" }
    : r?.departure ? { x: r.departure.x, y: r.departure.y, words: `our departure at ${clockTime(r.departure.t)}`, at: "at our departure" } : null;
  if (!from) return `${head}, at our departure.`;
  const dx = at.x - from.x, dy = at.y - from.y, miles = Maths.hypot(dx, dy) / NAUTICAL_MILE;
  if (miles < 0.05) return `${head}, ${from.at}.`;
  return `${head}: ${miles.toFixed(1)} miles ${compassName(norm360((Maths.atan2(dx, dy) * 180) / Math.PI))} of ${from.words}.`;
}

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
/** "How many prizes have we?" (playtest 2026-12-11): the first lieutenant names our prizes, then what has struck and is not yet boarded. */
export function prizesAnswer(world: World): string {
  const c = world.convoy;
  if (!c) return "We have no prizes, sir.";
  // As our people know them (T27): a struck sail not yet boarded may be known only by her rig.
  const name = (vid: string) => spokenName(world, vid) ?? world.ships.find((v) => v.id === vid)?.ship.name ?? vid;
  const the = (n: string) => (/^the /i.test(n) ? n : `the ${n}`);
  const taken = c.vessels.filter((x) => x.state === "taken").map((x) => name(x.id));
  const waiting = c.vessels.filter((x) => x.state !== "taken" && (x.state === "struck" || (x.role === "escort" && world.ships.find((v) => v.id === x.id)?.rulings?.beaten))).map((x) => name(x.id));
  const n = taken.length;
  const first = n ? `${COUNT_WORDS[n] ?? String(n)} ${n === 1 ? "prize" : "prizes"}, sir: ${list(taken.map(the))}.` : "No prizes yet, sir.";
  const rest = waiting.length ? ` ${capital(list(waiting.map(the)))} ${waiting.length === 1 ? "has" : "have"} struck and ${waiting.length === 1 ? "is" : "are"} not yet boarded.` : "";
  return first + rest;
}

export const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!);
/** The first lieutenant's question, just put (world.officers.inquiry), with his name. */
const lieutenantAsks = (world: World) => `${ROLE_NAMES["first-lieutenant"]}: ${inquiryWords(world.officers.inquiry!, world)}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const GRAPPLE_SAYS: Record<string, string> = {
  "nothing to grapple": "There's nothing to grapple, sir.",
  "not alongside": "She's not alongside yet, sir: the grapnels won't reach her.",
  "not abreast": "She's not abreast of us yet, sir.",
  "too much way": "There's too much way between us, sir: the lines would part.",
  "not parallel": "We're not lying alongside her, sir: her head's too far off ours.",
  throwing: "The grapnels are going across now, sir.",
  "fast already": "She's fast already, sir.",
};
/** What stands in the way of the ropes between two ships (holds.ts). */
const HOLDS_SAY: Record<string, string> = {
  "none near": "There's no ship near enough, sir.",
  "too far": "She's too far off for the grapnels, sir.",
  "at it already": "They're at it now, sir.",
  "not touching": "She's not close enough to lash, sir: her side must be within a yard of ours.",
  "no bowsprit": "There's no bowsprit lying over the rail to lash, sir.",
  "mast gone": "That mast's gone, sir.",
  "mast too far": "The bowsprit lies too far from the mast, sir.",
  "nothing holds": "Nothing holds us to her, sir.",
};
/** The ship meant by an order about the ropes: the one named, else the one that holds or touches us, else the nearest within a cable. */
function ropesTo(world: World, id?: string): Vessel | null {
  const me = ours(world), ships = world.ships.slice(1).filter((v) => solid(world, v));
  if (id) return ships.find((v) => v.id === id) ?? null;
  const fast = ships.find((v) => holdsOf(world, me.id, v.id).length);
  const near = ships.map((v) => ({ v, gap: gapBetween(me, v) })).filter((x) => x.gap < 185).sort((a, b) => a.gap - b.gap)[0];
  return fast ?? near?.v ?? null;
}
/** With --boarding: grapnels, lashings and cutting between two ships. The hoy keeps her own (grapnels.ts). */
function ropesAnswer(world: World, order: Extract<DeckIntent, { kind: "grapple" | "lash" | "cut-clear" | "cast-off" }>): string[] {
  const me = ours(world), other = ropesTo(world, "target" in order ? order.target : undefined);
  if (!other) return [HOLDS_SAY["none near"]!];
  if (order.kind === "grapple") return answer(throwGrapnels(world, me, other), gapBetween(me, other) > GRAPPLE.reach ? "Aye aye, sir. They'll throw as she comes within reach." : "Grapnels away, sir!", HOLDS_SAY);
  if (order.kind === "lash") return answer(lash(world, me, other, { ...(order.what ? { what: order.what } : {}), ...(order.mast ? { mast: order.mast } : {}) }), "Pass the lashing, aye aye, sir. It'll take a minute.", HOLDS_SAY);
  return answer(cutClear(world, me, other), "Cut her clear, aye aye, sir!", HOLDS_SAY);
}
const NO_ROPES = "We've no gear ready for that, sir.";
const BOARD_SAYS: Record<string, string> = {
  "not fast": "She's not fast alongside us yet, sir: we must lay her aboard first, and grapple.",
  "not at quarters": "We're not at quarters, sir: the boarders aren't called.",
  boarding: "The boarders are crossing now, sir.",
  taken: "She's ours already, sir.",
  "will not board": "They'll not board, sir. Not twenty will follow.",
};
const CAST_OFF_SAYS: Record<string, string> = {
  "nothing fast": "We've no lines on her, sir.",
  "boarders across": "The boarders are still aboard her, sir.",
};
const ANSWER_SAYS: Record<string, string> = {
  none: "There's no signal flying to answer, sir.",
  answered: "It is answered already, sir.",
};
const REPEAT_SAYS: Record<string, string> = {
  "not away": "There's no boat away to ask, sir.",
  "no signal": "She has made no signal, sir.",
  flying: "The interrogative's flying already, sir.",
};
const answer = (r: DeckAnswer, yes: string, no: Record<string, string>) => [r.ok ? yes : no[r.why] ?? "Not now, sir."];

/** The time still to clear for action, in whole minutes rounded up: "four minutes". */
const clearingWords = (world: World) => minutesWords(Math.max(1, Math.ceil(clearingLeft(world) / 60)) * 60);

function quartersAnswer(world: World, r: QuartersAnswer, quietly?: true): string[] {
  const beat = quietly ? "Quietly, aye aye, sir: no drum. Pass the word to quarters!" : "Beat to quarters, aye aye, sir!";
  if (r.ok) return [r.seconds ? `${beat} She'll be cleared for action in ${minutesWords(r.seconds)}.` : r.chasers ? `Beat the retreat, aye aye, sir. The chase guns go back to their ports: ${minutesWords(r.chasers)}.` : "Beat the retreat, aye aye, sir."];
  if (r.why === "at quarters") return [clearedForAction(world) ? "We're at quarters already, sir, and cleared for action." : `We're at quarters already, sir: cleared for action in ${clearingWords(world)} more.`];
  return [r.why === "boarders across" ? "The boarders are still across, sir." : "We're not at quarters, sir."];
}

/**
 * "Clear away the cutter" (or "ready the cutter") and "secure the cutter" (T37; T113 part 5): made ready aboard to
 * hoist out, her crew mustered at the side and armed and her officer named, and stowed again with her crew back at
 * their stations. The first lieutenant answers, and says whose men her crew are.
 */
function readyAnswer(world: World, way: "clear" | "secure", id: string): string[] {
  const me = ours(world), name = boatName(me.cls, id), b = me.boats.boats[id];
  if (way === "secure") {
    const s = secureCleared(world, id);
    if (s.ok && s.waited) return [`Leave the ${name} as she is, aye aye, sir.`];
    if (s.ok) return [`Secure the ${name}, aye aye, sir: her crew back to their stations.`];
    if (s.why === "no such boat") return [`We carry no ${name}, sir.`];
    return [aboard(b) ? `The ${name}'s not cleared away, sir.` : `The ${name}'s not aboard, sir.`];
  }
  let r = clearAway(world, id);
  const w = me.boats.work;
  if (!r.ok && r.why === "in hand" && w && !(w.boat === id && w.kind !== "hoist-in")) {
    const next = clearAwayNext(world, id), ready = (seconds: number) => `ready to hoist out in ${minutesWords(seconds)}, her crew mustered and armed, and ${boatOfficerName(me.cls, id)} to command her.`;
    if (next.ok) return [w.boat === id ? `Clear away the ${name}, aye aye, sir: once she's secured. She'll be ${ready(next.seconds)}` : `The ${name} after ${beforeHer(world, id)}, aye aye, sir: she'll be ${ready(next.seconds)}`];
    if (next.why === "in hand") return [waitsWords(world, id)];
    r = next;
  }
  if (r.ok) return [`Clear away the ${name}, aye aye, sir. She'll be ready to hoist out in ${minutesWords(r.seconds)}, ${musteringWords(r.mustered!)}`];
  // Cleared away with no crew mustered (a hoisting out belayed, say): they are mustered now.
  if (r.why === "cleared away" && !b?.readied) return [`The ${name}'s cleared away already, sir: ${musteringWords(musterBoatCrew(world, id))}`];
  if (r.why === "cleared away") return [`The ${name}'s cleared away already, sir, her crew mustered and armed, ${boatOfficerName(me.cls, id)} to command.`];
  if (r.why === "in hand" && w?.boat === id) return [w.kind === "clear-away" ? `They're clearing her away now, sir.` : `We're hoisting her out now, sir.`];
  return hoistAnswer(world, "out", id, r);
}

/** The boat before her at the tackles, for one that waits: another that waits by name; the boat the hands are at, "her" if she was ordered in the same breath, else by name. */
function beforeHer(world: World, id: string): string {
  const me = ours(world), w = me.boats.work, all = waiting(me.boats), ahead = all[all.findIndex((x) => x.boat === id) - 1];
  if (ahead) return `the ${boatName(me.cls, ahead.boat)}`;
  return !w ? "the other boat" : w.at === world.t ? "her" : `the ${boatName(me.cls, w.boat)}`;
}

/** Ordered again while she waits her turn, or ordered while another waits: whose turn it is, and what for. */
function waitsWords(world: World, id: string, wants: "clear" | "out" = "clear"): string {
  const me = ours(world), next = waitsFor(me.boats, id), name = boatName(me.cls, id);
  if (!next) return "The hands are at the tackles already, sir.";
  if (next !== me.boats.next) return `The ${name} waits her turn, sir, after ${beforeHer(world, id)}.`;
  const done = `as soon as the hands have done with the ${boatName(me.cls, me.boats.work!.boat)}`;
  return wants === "clear" && !next.clear ? `The ${name}'s to be hoisted out, sir, ${done}.` : `The ${name}'s next, sir, ${done}.`;
}

/** Whose men a boat's crew at quarters are (T138): "two marines, two prime seamen from the tops and six of the hands to spare". */
function crewWords(m: Mustered): string {
  const n = (x: number, one: string, many: string) => (x === 1 ? one : `${numberWords(x)} ${many}`);
  const parts = [
    m.marines ? n(m.marines, "a marine", "marines") : "",
    m.prime ? (m.marines ? n(m.prime, "a prime seaman from the tops", "prime seamen from the tops") : "her cox'n from the tops") : "",
    m.spare ? `${numberWords(m.spare)} of the hands to spare` : "",
    m.trimmers ? `${numberWords(m.trimmers)} of the sail trimmers` : "",
    m.guns ? `${numberWords(m.guns)} from the after guns' crews` : "",
  ].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "nobody";
}

/** Her crew mustering at the side, armed, her officer named, and whose men they are (T113 part 5). */
function musteringWords(m: Mustered): string {
  const who = m.from === "watch" ? "Her crew from the watch." : `Her crew: ${crewWords(m)}.${m.guns ? gunsLeftWords({ men: m.guns, silenced: m.silenced, filled: m.filled }) : ""}`;
  return `her crew mustering at the side with cutlasses and pistols, a musket to every other man, and ${m.officer} to command her. ${who}`;
}

/** The answer to "hoist out the cutter" or "hoist in the cutter": the time it will take and the danger, or why not. */
function hoistAnswer(world: World, way: "out" | "in" | "clear" | "secure", id: string, refused?: HoistAnswer): string[] {
  if (way === "clear" || way === "secure") return readyAnswer(world, way, id);
  const me = ours(world), name = boatName(me.cls, id);
  if (way === "out" && !refused) { const man = manAnswer(world, id); if (man) return man; }
  const sits = way === "in" ? seatedIn(world, id) : null;
  if (sits && hoistWhenIn(world, id)) return [`Hoist in the ${name}, aye aye, sir, as soon as the ${numberWords(sits.party.count)} are up out of her: ${minutesWords(Math.max(60, sits.left))}.`];
  if (way === "in" && !refused && boatInPlace(world, id) && peopleIn(world, id) && hoistWhenIn(world, id)) return [`Hoist in the ${name}, aye aye, sir, as soon as the men are up out of her.`];
  const r: HoistAnswer = refused ?? (way === "out" ? hoistOut(world, id) : hoistIn(world, id));
  if (!r.ok && r.why === "in hand" && way === "out" && !refused) return nextAnswer(world, id, false);
  // Alongside, with the hands at another boat: she comes in when they have done with that one (hoistWaiting).
  const other = me.boats.work && me.boats.work.boat !== id ? boatName(me.cls, me.boats.work.boat) : null;
  if (!r.ok && r.why === "in hand" && way === "in" && other && me.boats.boats[id]?.stage === "afloat" && hoistWhenIn(world, id)) return [`Hoist in the ${name}, aye aye, sir, as soon as the hands have done with the ${other}.`];
  if (!r.ok) {
    switch (r.why === "in hand" && way === "in" && aboard(me.boats.boats[id]) ? "not afloat" : r.why) {
      case "no such boat": return [`We carry no ${name}, sir.`];
      case "not in use": return [`Only the ${inUse(me.cls)} ${me.cls.boats?.filter((b) => b.vessel).length === 1 ? "is" : "are"} in use, sir.`];
      case "stove": return [`The ${name}'s stove, sir: she'll not swim again today.`];
      // Being hoisted out: she goes on into the water, and comes in again as soon as she lies there (T247).
      case "in hand": return [way === "in" && hoistWhenIn(world, id) ? `The ${name}'s going out at this moment, sir: we'll have her in again as soon as she's down.` : "The hands are at the tackles already, sir."];
      // With no boat to send (T62): where each boat is, and the offer to hail a struck vessel for hers.
      case "not stowed": return way === "out" && !boatToSend(world) ? [boatsWhere(world), ...herBoatOffer(world)] : [ropeOf(me, id) && !officerOf(world, id) ? `The ${name} lies alongside${toSide(world, id)} already, sir, and manned.` : `The ${name}'s in the water already, sir.`];
      case "not afloat": return [me.boats.boats[id]?.stowage !== "booms" ? `The ${name}'s aboard, sir, at her davits.` : `The ${name}'s on the booms, sir.`];
      // Away from the ship: the first lieutenant offers to recall her (recalling-the-boat.md, R7).
      case "not alongside":
        // On her way back already: the order is kept till she comes (the user's UAT, 2026-12-25).
        if (hoistWhenIn(world, id)) return ["Hoist her in when she's alongside, aye aye, sir."];
        // Away and not coming: he recalls her himself, and hoists her in when she comes (T247; he used to ask, and wait).
        if (callable(world, id)) return recallFor(world, id, "hoist");
        return [offerRecall(world, id, "not-alongside") ? lieutenantAsks(world) : `The ${name}'s not alongside, sir.`];
      case "making sail": { // her sails come down again, and he goes on
        const r = recallBoat(world, id);
        return r.ok && !boatOfficerOf(boatVessel(world, id)) ? hoistAnswer(world, "in", id) : [`The ${name}'s making sail to go away, sir: recall her first.`];
      }
      // The jolly boat is lowered on the other side when she is sent for the soldiers, and wants no place on the rope.
      case "rope taken": if (id === JOLLY && world.channel) return [`There's one place on the boat rope, sir, and the ${boatName(me.cls, inHerPlace(world, id) ?? id)} has it. The jolly boat can be lowered and away in four minutes when she's sent. ${ferryLeft(world) && soldiersOf(world)?.place ? "(send the jolly boat for the soldiers)" : "She has nowhere to go yet."}`];
        return [`The ${boatName(me.cls, inHerPlace(world, id) ?? id)} lies on the boat rope, sir: she must go away or come in first.`];
      case "blowing too hard": return ["It's blowing too hard to hoist a boat, sir: I'd not answer for her."];
      case "cleared away": return [`The ${name}'s cleared away already, sir.`];
    }
  }
  const aye = way === "out" ? `Hoist out the ${name}, aye aye, sir. She'll be in the water and manned in ${minutesWords(r.seconds)}.`
    : `Hoist in the ${name}, aye aye, sir. She'll be ${me.boats.boats[id]?.stowage === "booms" ? "on the booms" : "at her davits"} in ${minutesWords(r.seconds)}.`;
  const wayKn = Math.abs(toKnots(me.ship.u));
  // Hoisting in with way on, the first lieutenant will not hook on until it is off her, and asks if that is wanted.
  if (way === "in" && askHookOn(world, id)) return [`${aye} ${inquiryWords(world.officers.inquiry!, world)}`];
  if (way === "in" && wayKn > SAFE_WAY) return [`${aye} We've ${knotsWords(wayKn)} of way on, sir: we'll hook on when the way is off her.`];
  // Hoisting out with way on, the master asks: heave to, wait, or lower her now (T147 fault 5, the user's option (a)).
  if (way === "out" && wayKn > SAFE_WAY && wayAtLowering(world, id, name, true)) {
    return [aye, `${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}`];
  }
  if (way === "out" && wayKn > SAFE_WAY) return [`${aye}${waitsForWay(world)}`];
  const danger = hoistDanger(world, way);
  return [danger ? `${aye} ${danger}` : aye];
}

/** A boat ordered manned that is in the water, or going into it: hauled up from astern, or lying alongside with her crew in her. Null where there is more to say. */
function manAnswer(world: World, id: string): string[] | null {
  const me = ours(world), name = boatName(me.cls, id), o = officerOf(world, id), at = me.boats.work?.boat === id && me.boats.work.kind === "hoist-out" ? boatWorkInHand(me.boats) : null;
  if (at) return [`We're putting her into the water, sir: the ${name} will lie alongside, manned, in ${minutesWords(Math.max(60, at.left))}.`];
  if (o?.duty === "in-tow" && o.towedBy === me.id) return boatAnswer(world, "recall", id);
  if (!boatInPlace(world, id)) return boatVessel(world, id) && (o?.landing || o?.duty === "returning" || ropeOf(me, id)) ? [boatNow(world, id)!] : null;
  if (o) return null;
  const s = seatedIn(world, id);
  return [`The ${name}'s in the water already, sir, alongside${toSide(world, id)} and manned.${s ? ` ${seatedWords(world, s)}` : ""}`];
}

/**
 * A boat ordered out while the hands are at another (T58: "tow the cutter and jolly boat behind us"): she waits her turn and
 * is hoisted out (and towed) when that work is done; or why not, as for any hoisting out.
 */
function nextAnswer(world: World, id: string, tow: boolean): string[] {
  const me = ours(world), name = boatName(me.cls, id), w = me.boats.work;
  const r = hoistOutNext(world, id, tow, tow);
  if (!r.ok) {
    if (r.why === "in hand" && waitsFor(me.boats, id) && w?.boat !== id) return [waitsWords(world, id, "out")];
    return hoistAnswer(world, "out", id, r);
  }
  if (w?.boat === id) return [`Hoist out the ${name}, aye aye, sir: once she's secured. She'll be in the water and manned in ${minutesWords(r.seconds)}.`];
  const her = beforeHer(world, id), after = her === "her" ? boatName(me.cls, w!.boat) : her.replace(/^the /, "");
  return [tow ? `The ${name} after ${her}, aye aye, sir: she'll be veered astern of the ${after} in ${minutesWords(r.seconds)}.`
    : `The ${name} after ${her}, aye aye, sir: she'll be in the water and manned in ${minutesWords(r.seconds)}.`];
}

/** " We've three knots of way on, sir: I'll lower her when it is off the ship.", or nothing with little way on her (T187, 5). */
function waitsForWay(world: World): string {
  const wayKn = Math.abs(toKnots(ours(world).ship.u));
  if (wayKn <= SAFE_WAY) return "";
  return lyingFast(ours(world)) ? ` The tide's running past us at ${knotsWords(wayKn)}, sir: I'll lower her when it eases, or now, if you'll take the risk. (lower her now)`
    : ` We've ${knotsWords(wayKn)} of way on, sir: I'll lower her when it is off the ship.`;
}

/** Away on nothing that a recall would undo, she may be called back by the officer who wants her (T247): not from a prize, a beach, or an anchor she carries. */
function callable(world: World, id: string): boolean {
  const o = officerOf(world, id);
  return !!o && (o.duty === "leading" || o.duty === "lying-to" || (o.duty === "returning" && !!o.signalled));
}

/** The boat recalled because the order given wants her alongside, and what is to be done with her then. */
function recallFor(world: World, id: string, then: "hoist" | "tow"): string[] {
  const said = boatAnswer(world, "recall", id);
  hoistWhenIn(world, id, then);
  return [`${said[0]} ${then === "hoist" ? "We'll hoist her in when she's alongside." : "We'll veer her astern when she's been alongside."}`, ...said.slice(1)];
}

/** The danger of hoisting as things are, said after the aye aye: the way on her or a sea running; null if there is none. */
function hoistDanger(world: World, way: "out" | "in"): string | null {
  const wayKn = Math.abs(toKnots(ours(world).ship.u)), windKn = toKnots(world.wind.meanSpeed);
  if (stoveChance(windKn, wayKn) <= 0) return null;
  const when = way === "out" ? "as she takes the water" : "as we hook on";
  const danger = stoveChance(windKn, 0) < stoveChance(windKn, wayKn) ? `We've ${knotsWords(wayKn)} of way on` : "There's a sea running";
  return `${danger}, sir: she may be stove against the side ${when}.`;
}

/**
 * "Hoist out the cutter and tow her astern", "take the cutter in tow" (T36): on the booms she is hoisted out and, once
 * rigged, veered astern with nobody in her; being hoisted out, she is veered astern when she is; in the water, now.
 */
function towBoatAnswer(world: World, id: string): string[] {
  const me = ours(world), name = boatName(me.cls, id), b = me.boats.boats[id];
  if (b?.stage === "afloat") return [veerAnswer(world, id)];
  if (me.boats.work?.boat === id && me.boats.work.kind === "hoist-out") {
    if (me.boats.sendTo?.boat === id) return [`The ${name}'s to take possession as soon as she's manned, sir.`];
    me.boats.towOut = id;
    return [`Aye aye, sir: the ${name}'s to be veered astern on her painter when she's in the water.`];
  }
  const r = hoistOutToTow(world, id);
  // The hands at another boat: this one is hoisted out and towed after her (T58).
  if (!r.ok && r.why === "in hand") return nextAnswer(world, id, true);
  if (!r.ok) return hoistAnswer(world, "out", id);
  const aye = `Hoist out the ${name} and veer her astern, aye aye, sir. She'll be in tow in ${minutesWords(r.seconds)}, rigged and ready, with nobody in her.`;
  const wait = waitsForWay(world);
  if (wait) return [`${aye}${wait}`];
  const danger = hoistDanger(world, "out");
  return [danger ? `${aye} ${danger}` : aye];
}

/** Yes to having both boats in the water before the light (boats-ready.ts): one after the other, and how long till they lie ready. */
export function readyBoatsAnswer(world: World): string[] {
  const r = readyBoats(world);
  if (!r.ok) return hoistAnswer(world, "out", JOLLY, r);
  madeReady(world, r.both ? shoreBoat(world) : JOLLY);
  // Under way there is one place at the side: the cutter has it, and the jolly boat rides astern.
  if (!manyBerths(world)) return [r.both ? `Hoist out the cutter and the jolly boat, aye aye, sir. ${ours(world).boats.work?.boat === JOLLY ? "The jolly boat first, to be veered astern on her painter, and the cutter alongside after her" : "The cutter first, to lie alongside, and the jolly boat after her, to be veered astern on her painter"}: they'll both lie ready in ${minutesWords(r.seconds)}.`
    : `Lower the jolly boat, aye aye, sir. She'll be veered astern on her painter, clear of the cutter, and ready in ${minutesWords(r.seconds)}.`];
  return [r.both ? `Hoist out the cutter and the jolly boat, aye aye, sir. ${ours(world).boats.work?.boat === JOLLY ? "The jolly boat first, and the cutter after her" : "The cutter first, and the jolly boat after her"}: they'll both lie ready alongside in ${minutesWords(r.seconds)}.`
    : `Lower the jolly boat, aye aye, sir. She'll lie ready alongside in ${minutesWords(r.seconds)}.`];
}

/**
 * Sent from tow astern of us (T36): she is hauled up alongside, manned and sent, or, with more than two knots on
 * the ship, when the way is off her; the master says so and offers to heave to. `then` is what she will do.
 */
function fromTowAnswer(world: World, id: string, then: string): string[] {
  const name = boatName(ours(world).cls, id), boat = boatVessel(world, id)!;
  if (!waitingToHaulUp(world, id)) return [`Haul up the ${name}, aye aye, sir. She'll be alongside, manned and away in ${minutesWords(Math.ceil(fromTowSeconds(world, boat) / 60) * 60)}: ${then}.`];
  const said = [`Aye aye, sir: we'll haul the ${name} up alongside and man her when the way is off the ship, and ${then}.`];
  if (wayAtRecall(world, id, name, "haul") === "asked") said.push(`${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}`);
  return said;
}

/** The boats in use, in words: "launch, the cutter and the jolly boat" (after "the"). */
function inUse(cls: World["ships"][number]["cls"]): string {
  // "launch, the cutter and the jolly boat": the caller says the first "the".
  const names = (cls.boats ?? []).filter((b) => b.vessel).map((b, i) => (i ? `the ${boatName(cls, b.id)}` : boatName(cls, b.id)));
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] ?? "cutter";
}

/**
 * The one vessel known by name whose name the words are, each word the same or one slip from hers ("duex freres"
 * is "Deux Frères"); undefined if none, or more than one.
 */
function vesselMistyped(world: World, words: string): string | undefined {
  const said = words.split(" ");
  const me = ours(world), fits = world.ships.filter((v) => v !== me && !me.boats.boats[v.id]).filter((v) => {
    const name = spokenName(world, v.id);
    const hers = name ? normalise(name).text.replace(/^the /, "").split(" ") : [];
    return hers.length === said.length && hers.every((w, i) => w === said[i] || oneSlip(w, said[i]!));
  });
  return fits.length === 1 ? fits[0]!.id : undefined;
}

/**
 * "Hail the Sainte-Anne to send her boat" (T62): a struck vessel within hail sends her own boat across with her
 * captain and papers, and our prize crew goes back in it. Only under our own colours; beyond hail the master offers
 * to close her. A vessel that has not struck, or is retaken, honours no hail of ours (the user, 2026-12-14).
 */
function hailBoatAnswer(world: World, vessel?: string): string[] {
  const struck = struckPrizes(world), me = ours(world);
  const her = vessel ? world.ships.find((v) => v.id === vessel) : struck.length === 1 ? struck[0] : undefined;
  if (!her) return [struck.length ? `Which of them, sir: ${listWords(struck.map((v) => `the ${spokenName(world, v.id) ?? v.ship.name}`), "or")}?` : "There's no vessel struck to us, sir."];
  const facts = herBoatFacts(world, her.id), Hers = capital(facts.name!);
  const cv = world.convoy?.vessels.find((x) => x.id === her.id);
  if (cv?.state === "struck" && !cv.herBoat && colours(me) !== nationOf(me) && offerColoursToTakeHer(world, facts.name!, { how: "hail", target: her.id })) return [inquiryWords(world.officers.inquiry!, world)];
  const r = hailHerBoat(world, her.id);
  if (r.ok) return [`Aye aye, sir. ${Hers} ahoy! Send your boat across, with your ${facts.his} and his papers! ${capital(r.officer)} and ${countWords(r.men)} men will go back to her in it, sir.`];
  switch (r.why) {
    case "not struck": return [`${Hers} has not struck, sir: she'll send no boat at our bidding.`];
    case "taken": return [`${Hers} is ours already, sir.`];
    case "hailed": return [`${Hers}'s boat is coming, sir.`];
    case "far": {
      const said = ["She's beyond hail, sir: we must close her first."];
      return offerCloseToHail(world, her.id) ? [...said, `${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}`] : said;
    }
  }
}

/**
 * "Hail the Deux Frères and order her to strike" (T155, item 5): within hail of a merchant, the hail, her master's answer
 * to come (`summon`, convoy.ts); under colours not our own, the first lieutenant asks to hoist them first; to an escort,
 * beyond hail, or to one struck already, why not.
 */
function summonAnswer(world: World, vessel?: string): string[] {
  const me = ours(world), id = vessel ?? world.named?.id;
  const her = id ? world.ships.find((v) => v.id === id && v !== me) : undefined;
  if (!her) return ["Which vessel, sir?"];
  const Hers = capital(spokenName(world, her.id) ?? her.ship.name);
  const cv = world.convoy?.vessels.find((x) => x.id === her.id);
  if (!cv) return [`${Hers} is no enemy of ours to summon, sir.`];
  if (cv.state !== "struck" && cv.state !== "taken" && cv.role !== "escort" && withinHail(world, her.id) && colours(me) !== nationOf(me)
    && offerColoursToSummon(world, spokenName(world, her.id) ?? her.ship.name, her.id)) return [inquiryWords(world.officers.inquiry!, world)];
  const r = summon(world, her.id);
  if (r.ok) return [`Aye aye, sir. ${Hers} ahoy! Strike your colours!`];
  switch (r.why) {
    case "taken": return [`${Hers} is ours already, sir.`];
    case "struck": return [`${Hers} has struck already, sir.`];
    case "escort": return [`The ${spokenName(world, her.id) ?? her.ship.name} is a man-of-war, sir: she'll strike to our guns, not to a hail.`];
    case "summoned": return [`We've hailed her, sir: her master is making up his mind.`];
    case "far": return ["She's beyond hail, sir: we must close her first."];
    case "none": return ["Which vessel, sir?"];
  }
}

/**
 * Where each of our boats is (T62, the user's UAT: "what boat is on board", "where are our boats?"): those away
 * first, then those aboard, the boats not fitted for a prize crew said so. Then, with no boat to send and a vessel
 * struck, the offer to hail her for her own.
 */
export function boatsAnswer(world: World): string[] {
  return spokenAll("first-lieutenant", [boatsWhere(world), ...herBoatOffer(world)]);
}

/** Each boat and where she is, in a sentence or three. */
function boatsWhere(world: World): string {
  const me = ours(world), away: string[] = [], fitted: string[] = [], kept: string[] = [], unfitted: string[] = [], stove: string[] = [];
  // The boats at the one beach, or going to it: each as she would be told of by herself, and not one of them by her errand only ("away to take off the royalists": 2026-12-30). The launch
  // with them when she is out of her chocks, or going out (T289: left out, with all three in tow).
  const about = (id: string) => !!boatVessel(world, id) || me.boats.work?.boat === id || !!waitsFor(me.boats, id), main = [shoreBoat(world), JOLLY];
  const rest = (me.cls.boats ?? []).map((b) => b.id).filter((id) => !main.includes(id) && about(id));
  const two = world.channel && world.service && (atWork(world).length || [...main, ...rest].some(about)) ? [...main, ...rest].filter((id, i, all) => all.indexOf(id) === i).map((id) => boatNow(world, id)) : null;
  // The launch on her chocks is one of them where she has work (a newcomer's play, 2026-12-30: "what boats do we have?", and she was left out of it).
  const chocks = world.channel && aboard(me.boats.boats[LAUNCH]) && !about(LAUNCH) ? ` The ${boatName(me.cls, LAUNCH)} is on the booms.` : "";
  if (two?.every((x) => x)) return two.map((x, i) => (i ? x!.replace(", sir", "") : x!)).join(" ") + chocks;
  for (const b of me.cls.boats ?? []) {
    const name = `the ${boatName(me.cls, b.id)}`, st = me.boats.boats[b.id];
    if (st?.stage === "stove") { stove.push(name); continue; }
    // At the bar with her light, or at the beach for the soldiers, she is no vessel (channel-lead.ts): "aboard" was said of her as she lay there (played on the page, 2026-12-29).
    if (workAt(world, b.id)) continue;
    const v = boatVessel(world, b.id), o = boatOfficerOf(v);
    // The launch aboard is kept for laying out the anchors (anchoring.md, Decided here 23): not a boat to send to a prize.
    if (!v) { (b.heavy ? kept : b.vessel ? fitted : unfitted).push(name); continue; }
    const by = o?.duty === "in-tow" ? world.ships.find((x) => x.id === o.towedBy) : undefined;
    const prize = (id?: string) => (id ? `the ${spokenName(world, id) ?? world.ships.find((x) => x.id === id)?.ship.name ?? "prize"}` : "her prize");
    const where = by === me ? "in tow astern of us"
      : by ? `in tow of ${prize(by.id)} with ${boatOfficerName(me.cls, b.id)}`
      // Sent in for people, she is not seen to come off: what she went for, and when he looks to have her back ("The cutter is away." was all; played on the page, 2026-12-29).
      : landingErrand(world, b.id) ? `away ${landingErrand(world, b.id)}${o?.due !== undefined ? `, and ${boatOfficerName(me.cls, b.id)} ${world.t > o.due ? "looked" : "looks"} to be back by ${aboutTimeWords(o.due)}` : ""}`
      : o?.duty === "possessing" || o?.duty === "making-sail" ? `on her way to ${prize(o.prize)}`
      : o?.signalled ? signalledWords(world, o)!
      : o?.duty === "returning" ? "on her way back to us"
      : o?.duty === "lying-by" ? `lying by ${prize(o.prize)}`
      : o ? "away" : seatedIn(world, b.id) ? `alongside, ${seatsWords(world, b.id)}` : "alongside";
    away.push(`${name} ${away.length ? "" : "is "}${where}`);
  }
  const are = (xs: string[]) => `${capital(listWords(xs, "and"))} ${xs.length === 1 ? "is" : "are"}`;
  return [
    // "The cutter is in tow of the Marie-Jeanne with Mr Lisle, and the jolly boat in tow of the Furet": a comma before the last, each clause long.
    away.length ? `${capital(away.length > 1 ? `${away.slice(0, -1).join(", ")}, and ${away.at(-1)}` : away[0]!)}.` : "",
    ...atWork(world).map((id) => boatNow(world, id)!),
    fitted.length ? `${are(fitted)} aboard.` : "",
    kept.length && !world.service ? `${are(kept)} aboard, kept for the anchors.` : "",
    unfitted.length && !world.service ? `${are(unfitted)} aboard, but not fitted for a prize crew.` : "",
    stove.length ? `${are(stove)} stove.` : "", chocks.trim(),
  ].filter(Boolean).join(" ");
}

/**
 * With no boat to send to a struck vessel (T62), the first lieutenant offers to hail her for her own: his words,
 * or none if there is no such vessel or a boat could go. `id`: the vessel named, else the one struck.
 */
function herBoatOffer(world: World, id?: string): string[] {
  if (boatToSend(world)) return [];
  const her = id ?? (struckPrizes(world).length === 1 ? struckPrizes(world)[0]!.id : undefined);
  return her && offerHerBoat(world, her) ? [inquiryWords(world.officers.inquiry!, world)] : [];
}

/** The first lieutenant's offer of her own boat (T62), as his spoken line, or nothing. */
export const herBoatOfferLines = (world: World, id: string): string[] => spokenAll("first-lieutenant", herBoatOffer(world, id));

/** Names joined in speech: "A", "A or B", "A, B or C". */
const listWords = (names: readonly string[], join: "and" | "or") => names.length > 1 ? `${names.slice(0, -1).join(", ")} ${join} ${names.at(-1)}` : names[0] ?? "";

/** The struck vessels not yet taken: prizes for the boat. */
const struckPrizes = (world: World) => (world.convoy?.vessels ?? []).filter((x) => x.state === "struck").map((x) => world.ships.find((v) => v.id === x.id)!).filter(Boolean);

/** "The Marie-Jeanne"; and "the strange sail" as she is. */
const withThe = (name: string) => (/^(?:the|a) /i.test(name) ? name : `the ${name}`);

/**
 * "Send the cutter to take possession of the Marie-Jeanne" (the-convoy-and-the-summons.md, 5). The first
 * lieutenant sends the cutter as she lies: hoisted out first if she is on the booms, away from her boat
 * rope, or by signal if she lies by a prize already. Only a struck vessel, and only under our own colours.
 */
function possessAnswer(world: World, id: string, vessel?: string, named?: string): string[] {
  const me = ours(world), name = boatName(me.cls, id), Name = capital(name);
  const struck = struckPrizes(world);
  // The struck vessels by name, as he would say them (T60): "the Marie-Jeanne or the Deux Frères".
  const theStruck = struck.map((v) => withThe(spokenName(world, v.id) ?? v.ship.name));
  // A name mistyped in a word too short for the slips of the pen ("the duex freres", T39's line) is still hers.
  if (named) { const meant = vesselMistyped(world, named); if (meant) { vessel = meant; named = undefined; } }
  if (named) {
    const unknown = `I don't know a vessel called the ${named.replace(/(^|[ -])([a-z])/g, (_, b: string, c: string) => b + c.toUpperCase())}, sir.`;
    return [struck.length ? `${unknown} ${capital(listWords(theStruck, "and"))} ${struck.length === 1 ? "has" : "have"} struck to us.` : `${unknown} There's no vessel struck to us.`];
  }
  const her = vessel ? world.ships.find((v) => v.id === vessel) : struck.length === 1 ? struck[0] : undefined;
  if (!her) return [struck.length ? `Which of them, sir: ${listWords(theStruck, "or")}?` : "There's no vessel struck to us, sir."];
  const cv = world.convoy?.vessels.find((x) => x.id === her.id), hers = spokenName(world, her.id) ?? her.ship.name;
  if (cv?.state === "taken") return [`${capital(withThe(hers))} is ours already, sir.`];
  if (!cv || cv.state !== "struck") return [`${capital(hers)} has not struck, sir. A boat cannot catch a vessel under sail.`];
  // Our people are in her by the rail, and have only to go through her (picket-watch.ts): no boat is wanted.
  if (world.picket?.her === her.id && world.picket.watch?.possess !== undefined) return [`Our people are in ${withThe(hers)} already, sir, and going through her. She'll be ours in ${minutesWords(Math.max(60, world.picket.watch.possess - world.t))}, and no boat is wanted.`];
  // Our colours first: she struck to a King's ship, and is taken under the King's colours.
  if (colours(me) !== nationOf(me) && offerColoursToTakeHer(world, hers, { how: "possess", target: her.id, boat: id })) return [inquiryWords(world.officers.inquiry!, world)];
  const b = me.boats.boats[id];
  // Aboard, or cleared away, or being cleared away (T37): hoisted out from where she stands; with the hands at another boat, in her turn.
  if (aboard(b) && (!me.boats.sendTo || !me.boats.work || (me.boats.sendTo.boat === id && me.boats.sendTo.vessel === her.id))) {
    const r = hoistOutInTurn(world, id);
    if (!r.ok) return hoistAnswer(world, "out", id);
    me.boats.sendTo = { boat: id, vessel: her.id };
    const asked = !r.waits && wayAtLowering(world, id, name), wait = asked ? "" : waitsForWay(world);
    const aye = `Hoist out the ${name}, aye aye, sir. She'll be in the water and manned in ${minutesWords(r.seconds)}, and ${boatOfficerName(me.cls, id)} will take her to ${hers}.${wait}`;
    return asked ? [aye, `${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}`] : [aye];
  }
  // A second prize ordered while the boat is hoisted out for another, or on her way to her (T83, item 5): she goes on
  // to this one when she has put her first prize crew aboard, if she has men for two (T174: crews by the prize's class).
  const hoisting = me.boats.sendTo?.boat === id ? me.boats.sendTo : undefined, bo = officerOf(world, id);
  const given = hoisting?.then ?? bo?.next ?? [];
  const first = hoisting?.vessel ?? (bo && (bo.duty === "possessing" || bo.duty === "making-sail") ? bo.prize : undefined);
  if (first && first !== her.id && (given.includes(her.id) || menLeft(world, id) > 0)) {
    // Kept in the order given: the last given took the place of the one before, and two struck escorts were offered by turns
    // for an hour, each yes undoing the last (scripts/yes-man.ts, 2026-12-28).
    const order = [...given.filter((v) => v !== her.id), her.id], names = [first, ...order].map((v) => the(spokenName(world, v) ?? world.ships.find((x) => x.id === v)?.ship.name ?? "her"));
    if (hoisting) hoisting.then = order; else bo!.next = order;
    const how = hoisting ? `The ${name} is being hoisted out for ${names[0]}` : `The ${name}'s on her way to ${names[0]}`;
    return [`Aye aye, sir. ${how}: when ${boatOfficerName(me.cls, id)} has put a prize crew aboard her, he'll go on to ${names.slice(1).join(", and then ")}.`];
  }
  const r = possess(world, her.id, id);
  if (r.ok && r.how === "from-tow") return fromTowAnswer(world, id, `${boatOfficerName(me.cls, id)} will take possession of ${hers}`);
  if (r.ok) return [r.how === "away" ? `Away the ${name}, aye aye, sir. ${capital(boatOfficerName(me.cls, id))} will take possession of ${hers}.` : `Signal the ${name} to take possession of ${hers}, aye aye, sir: her pendant over eight-nought, at the main.`];
  const prize = officerOf(world, id)?.prize, going = prize ? world.ships.find((v) => v.id === prize)?.ship.name : undefined;
  // No boat able to go (T62): why not, and the offer to hail her for her own boat.
  const why = ((): string[] => { switch (r.why) {
    case "not afloat": return [`The ${name}'s on the booms, sir.`];
    case "in hand": return ["The hands are at the tackles, sir."];
    case "stove": return [`The ${name}'s stove, sir: she'll not swim again today.`];
    case "hauling in": return [`The ${name}'s not alongside yet, sir: they're hauling her in.`];
    case "on her way": return [`${Name}'s on her way to ${going ?? "her"}, sir.`];
    case "no men": return offerRecall(world, id, "no-men") ? [inquiryWords(world.officers.inquiry!, world)] : [`${Name} has put all her men into prizes, sir. Recall her, and she can take more men.`];
    case "returning": return [`${Name}'s on her way back to us, sir.`];
    case "hoisted": return [`The signal is flying, sir: the ${name} has not answered it yet.`];
    case "away": return [`${Name}'s away on other work, sir.`];
  } })();
  return [...why, ...herBoatOffer(world, her.id)];
}

/** The answer to "away the cutter" or "recall the cutter". */
function boatAnswer(world: World, what: "away" | "recall" | "possess", id: string, vessel?: string, named?: string, how: { quiet?: true; gun?: true } = {}): string[] {
  // In the pilot's channel, away with a lantern (channel-lead.ts): called back by the light shown her.
  if (what === "recall" && id === "jolly-boat" && recallGuide(world)) return [`A light to the jolly boat, aye aye, sir: she's to come back to us.${overSand(world)}`];
  if (what === "recall" && ours(world).boats.work?.boat === id && ours(world).boats.work!.kind === "hoist-out") return manAnswer(world, id)!;
  const name = boatName(ours(world).cls, id);
  if (!ours(world).boats.boats[id]) return [`We carry no ${name}, sir.`];
  const makingSail = officerOf(world, id)?.duty === "making-sail";
  // In a level with prizes to take she goes only to a vessel named (the user's UAT, 2026-12-10).
  if (what === "possess" || (what === "away" && world.convoy)) return possessAnswer(world, id, vessel, named);
  if (what === "away") {
    const r = awayBoat(world, id);
    if (r.ok && r.fromTow) return fromTowAnswer(world, id, "she'll make sail and stand away on her course");
    if (r.ok) return [`Away the ${name}, aye aye, sir. She'll make sail and stand away on her course.`];
    switch (r.why) {
      case "not afloat": return [`The ${name}'s on the booms, sir.`];
      case "in hand": return ["The hands are at the tackles, sir."];
      case "stove": return [`The ${name}'s stove, sir: she'll not swim again today.`];
      case "away": return [makingSail ? `The ${name}'s making sail now, sir.` : `The ${name}'s away already, sir.`];
      case "hauling in": return [`The ${name}'s not alongside yet, sir: they're hauling her in.`];
    }
  }
  // Going to and fro for the men on the beach (ferry.ts): she comes back of herself with whom she has, and is kept.
  if (what === "recall" && endFerry(world, id)) return [boatInPlace(world, id) ? `Aye aye, sir: the ${name}'s alongside, and we'll send her in no more.` : `Aye aye, sir. She'll come off with whom she has, and we'll send her in no more.`];
  // On the beach by night no recall is seen but the light agreed (the-cliff-path.md).
  if (world.cliff && what === "recall" && errandBoat(world)?.id === id) return [cliffLight(world, 1)!];
  const r = recallBoat(world, id, how.quiet ? { quiet: true } : {});
  // In tow astern of us (T36): hauled up alongside, now or when the way is off the ship.
  if (r.ok && r.hauled === "now") return [`Haul the ${name} up alongside${toSide(world, id)}, aye aye, sir, and man her.${r.room ? ` ${placesWords(world).replace(/\.$/, ":")} the ${boatName(ours(world).cls, r.room)} will be veered astern for her.` : ""}`];
  if (r.ok && r.hauled === "rope") return [`Aye aye, sir: we'll haul the ${name} up alongside and man her as soon as the ${boatName(ours(world).cls, inHerPlace(world, id) ?? id)}'s away from the side. ${placesWords(world)}`];
  if (r.ok && r.hauled === "way-off") {
    const said = [`Aye aye, sir: we'll haul the ${name} up alongside and man her when the way is off the ship.`];
    if (wayAtRecall(world, id, name, "haul") === "asked") said.push(`${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}`);
    return said;
  }
  if (r.ok && r.veered) return [`Aye aye, sir: the ${possessive(world.ships.find((v) => v.id === r.veered)?.ship.name ?? "prize")} people are veering the ${name} down to us on her painter. We'll take her line and haul her alongside.`];
  if (r.ok && makingSail) return [`The ${name}'s to lie alongside, aye aye, sir.`];
  if (r.ok) {
    // The ship's way is the master's: keeping station on her he heaves to of himself; else, with too much on, he offers to.
    // Within hail she is called by trumpet and answers; close under the lee a line is hove to her (recalling-the-boat.md, R4, R5).
    const called = r.lantern ? "She'll read no flags in this light: a lantern shown toward her." : !r.hailed ? "Her pendant over the weft, at the main."
      : ropeOf(ours(world), id) ? `“${capital(name)} ahoy! Come alongside!” She's close under our lee, sir: they're heaving her a line.`
      : `“${capital(name)} ahoy! Come alongside!” She answers the hail, sir.`;
    const gun = how.gun && !r.hailed && !boatAlongside(world) ? fireSignalGun(world, "windward") : null;
    const said = [`Recall the ${name}, aye aye, sir. ${called}${gun?.ok ? " And a gun with it." : ""}${how.quiet && !r.hailed ? " Quietly, sir: no gun." : ""}`];
    const his = wayAtRecall(world, id, name);
    if (his === "heave-to") {
      issueOrder(world, { kind: "heave-to" });
      said.push(`${ROLE_NAMES.master}: I'll heave to for her here, sir.`);
    } else if (his === "asked") said.push(`${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}`);
    return said;
  }
  if (r.why === "returning") return alreadyComing(world, id, name);
  if (r.why === "in tow") {
    const o = officerOf(world, id), prize = world.ships.find((v) => v.id === o?.towedBy)?.ship.name ?? "her prize";
    return [`There's nobody in the ${name} to answer a signal, sir: her people are all prize crews, and she's in tow astern of the ${prize}, with nobody in her. Lay us within hail of the ${prize}, with the way off both, and her people will veer the ${name} down to us; or signal her to close.`];
  }
  if (r.why === "hoisted") return recallAgain(world, id, name, how);
  if (!ropeOf(ours(world), id)) return [aboard(ours(world).boats.boats[id]) ? `The ${name}'s aboard, sir. (hoist out the ${name})` : `The ${name}'s not away, sir.`];
  const sits = seatedIn(world, id);
  return [boatInPlace(world, id) ? `The ${name}'s alongside, sir, and manned.${sits ? ` ${seatedWords(world, sits)}` : ""}` : `The ${name} has our line, sir: they're hauling her alongside.`];
}

/** "Recall the cutter", and she is coming (T247): said only while she gains on us; kept off by our way, or making nothing of it, that is said, and what would help. */
function alreadyComing(world: World, id: string, name: string): string[] {
  const now = comingBackNow(world, id), boat = boatVessel(world, id)!, off = officerOf(world, id)?.standingOff, fast = lyingFast(ours(world));
  const kept = `she'll not come alongside ${fast ? "against this tide till it slackens" : "while we've this way on"}.`;
  const withWay = (said: string): string[] => [said, ...(off && !fast && wayAtRecall(world, id, name) === "asked" ? [`${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}`] : [])];
  if (now.state === "moving") return withWay(`She's on her way back to us already, sir${off ? `, and is ${rangeWords(whereSeen(world, boat).nm!)} off: ${kept}` : "."}`);
  if (now.state === "standing-by") return withWay(`She's come back, sir, and is standing by: ${kept}`);
  const f = noNearer(world, id);
  if (!f && now.state === "unseen") return withWay("She has her orders to come back, sir, but we can't see her.");
  if (!f) return withWay(`She's trying to come back to us, sir, and has got no nearer these ${minutesWords(world.t - now.since)}.`);
  askNow(world, f);
  return [inquiryWords(world.officers.inquiry!, world)];
}

/** "Recall the cutter" again, the recall flying and unanswered (T247): he goes on to the next thing that would serve, at once. */
function recallAgain(world: World, id: string, name: string, how: { quiet?: true; gun?: true }): string[] {
  const boat = boatVessel(world, id), h = unansweredTo(world, id), flying = "The recall's flying, sir, and she has not answered it.";
  if (how.quiet) keepAim(world, { about: id, want: "alongside", owner: "first-lieutenant", quiet: true });
  if (boat && h && gunServes(world, boat, h)) {
    if (how.gun || gunOfHimself(world, boat, h)) return fireSignalGun(world, "windward").ok ? [`${flying} I'll fire a gun with it.`] : [flying];
    const f = signalChecks(world).find((x) => x.kind === "recall-unanswered" && x.proposal);
    if (f) { askNow(world, f); return [inquiryWords(world.officers.inquiry!, world)]; }
  }
  return ["The recall's flying, sir: she has not answered it yet."];
}

type GunWork = "cast-loose" | "run-out" | "run-in" | "secure";
const GUN_WORK: Record<GunWork, { order: string; done: string }> = {
  "cast-loose": { order: "Cast loose your guns", done: "cast loose" },
  "run-out": { order: "Run out", done: "run out" },
  "run-in": { order: "Run in", done: "in" },
  secure: { order: "Secure", done: "secured" },
};

/** The answer to "cast loose your guns", "run out the starboard guns" or "secure the guns". */
function gunsAnswer(world: World, what: GunWork, side?: GunSide, port?: "bow" | "stern"): string[] {
  const r: GunsAnswer = what === "cast-loose" ? castLoose(world, side) : what === "run-out" ? runOut(world, side) : what === "run-in" ? runIn(world, side, ours(world), port) : secureGuns(world, side);
  const guns = port ? `the ${port} chasers` : side ? `the ${side} guns` : "the guns";
  if (r.ok) {
    const when = secondsWords(r.seconds);
    // Guns no crew can work stay as they are: said now, not left for the report (75's agent UAT).
    const n = what === "secure" ? 0 : crewlessGuns(ours(world), side);
    const stay = n ? ` The ${countWords(n)} with no crews stay in.` : "";
    if (what === "cast-loose") return [`${GUN_WORK[what].order}${side ? `, the ${side} side` : ""}, aye aye, sir. They'll be cast loose in ${when}.${stay}`];
    return [`${GUN_WORK[what].order} ${guns}, aye aye, sir.${what === "run-out" ? ` They'll be run out in ${when}.` : ""}${stay}`];
  }
  switch (r.why) {
    case "no guns": return ["We have no guns there, sir."];
    case "not at quarters": return ["We're not at quarters, sir: the guns' crews aren't at their guns."];
    case "clearing": return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    case "done already": return [`${capital(guns)} are ${GUN_WORK[what].done}${what === "secure" ? "" : " already"}, sir.`];
  }
}

/** The shot the most of our guns hold or are loading (null if none is loaded): what an aim given now is laid with. */
function heldShot(world: World): ShotKind | null {
  const st = gunsOf(ours(world)), n: Partial<Record<ShotKind, number>> = {};
  for (const s of Object.values(st.state)) { const h = s.busy?.load?.shot ?? s.loaded?.shot; if (h) n[h] = (n[h] ?? 0) + 1; }
  const best = (Object.entries(n) as [ShotKind, number][]).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

/** The answer to "load with grape", "load the starboard guns" or "double shot your guns". */
function loadAnswer(world: World, shot?: ShotKind, side?: GunSide): string[] {
  const r = loadWith(world, shot, side);
  const guns = side ? `the ${side} guns` : "the guns";
  const what = shot ? ` with ${SHOT_NAMES[shot]}` : "";
  if (r.ok) {
    const order = side || !shot ? `Load ${guns}${what}` : `Load${what}`;
    const when = r.seconds > 0 ? ` They'll be loaded in ${minutesWords(Math.max(60, Math.round(r.seconds / 60) * 60)).replace(/^one minute$/, "a minute")}.` : "";
    // A shot named and guns holding another (T91, fault 13): he says so and asks to draw it; told no, they keep it.
    if (r.kept && shot) {
      offerDraw(world, { shot, ...(side ? { side } : {}), ...(r.held ? { held: r.held } : {}), count: r.kept, all: r.kept === r.of, clearing: false });
      const ask = inquiryWords(world.officers.inquiry!, world);
      return [r.kept === r.of ? ask : `${order}, aye aye, sir.${when} ${ask}`];
    }
    const kept = r.kept ? ` ${capital(countWords(r.kept))} guns hold ${r.held ? SHOT_NAMES[r.held] : "another shot"} already: they'll take it when next loaded.` : "";
    const word = shot ? shotAimWords(world, shot) : "";
    return [`${order}, aye aye, sir.${when}${kept}${word ? ` ${word}` : ""}`];
  }
  // A shot named before she is cleared (T82): kept, and loaded as she clears for action.
  if (shot && (r.why === "not at quarters" || r.why === "clearing")) {
    loadWhenCleared(ours(world), shot, side);
    // Loaded at sea with another shot (T91): he says so, and asks to draw it as she clears.
    const other = heldOtherThan(ours(world), shot, side);
    if (other.count) {
      const all = other.count === (ours(world).cls.armament ?? []).filter((g) => !side || g.side === side).length;
      offerDraw(world, { shot, ...(side ? { side } : {}), ...(other.held ? { held: other.held } : {}), count: other.count, all, clearing: true });
      return [inquiryWords(world.officers.inquiry!, world)];
    }
    return r.why === "clearing" ? [`Aye aye, sir: ${guns} will be loaded with ${SHOT_NAMES[shot]} as she clears for action, ${clearingWords(world)} more.`]
      : [`Aye aye, sir: ${guns} will be loaded with ${SHOT_NAMES[shot]} when we beat to quarters and clear for action.`];
  }
  switch (r.why) {
    case "no guns": return ["We have no guns there, sir."];
    case "not at quarters": return ["We're not at quarters, sir: the guns' crews aren't at their guns."];
    case "clearing": return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    case "no powder": return ["We've no powder left, sir."];
    case "done already": return [`${capital(guns)} are loaded${what} already, sir.`];
  }
}

/** The answer to "draw it and load with grape" (T91): the guns holding another shot drawn, and loaded with this. */
function drawAnswer(world: World, shot: ShotKind, side?: GunSide): string[] {
  const r = drawAndLoad(world, shot, side);
  const guns = side ? `the ${side} guns` : "the guns", name = SHOT_NAMES[shot];
  if (r.ok) {
    const when = minutesWords(Math.max(60, Math.round(r.seconds / 60) * 60)).replace(/^one minute$/, "a minute");
    return [`Draw and load with ${name}, aye aye, sir. ${r.drawn ? `${capital(countWords(r.drawn))} ${r.drawn === 1 ? "gun" : "guns"} to draw: they'll` : "They'll"} be loaded with ${name} in ${when}.`];
  }
  if (r.why === "not at quarters" || r.why === "clearing") {
    loadWhenCleared(ours(world), shot, side, true);
    return [`Aye aye, sir: the charges will be drawn and ${guns} loaded with ${name} ${r.why === "clearing" ? `as she clears for action, ${clearingWords(world)} more` : "when we beat to quarters and clear for action"}.`];
  }
  switch (r.why) {
    case "no guns": return ["We have no guns there, sir."];
    case "no powder": return ["We've no powder left, sir."];
    case "done already": return [`${capital(guns)} are loaded with ${name} already, sir.`];
  }
}

/**
 * The answer to "draw the charges and load fresh" (every-order-understood.md, O3). While the officers
 * of the quarters are skilled, clearing for action has drawn every stale charge already.
 */
function freshAnswer(world: World, side?: GunSide, shot?: ShotKind): string[] {
  if (shot) return drawAnswer(world, shot, side);
  const r = reloadFresh(world, side);
  const guns = side ? `the ${side} guns` : "the guns";
  if (r.ok) return [`Draw the charges and load fresh, aye aye, sir. ${capital(countWords(r.drawn))} ${r.drawn === 1 ? "gun" : "guns"} to draw: they'll be loaded fresh in ${minutesWords(Math.max(60, Math.round(r.seconds / 60) * 60)).replace(/^one minute$/, "a minute")}.`];
  switch (r.why) {
    case "fresh already": return [`${side ? capital(guns) : "All the guns"} are loaded with fresh powder already, sir.`];
    case "no guns": return ["We have no guns there, sir."];
    case "not at quarters": return ["We're not at quarters, sir. The gunner draws the sea charges and loads fresh as she clears for action."];
    case "clearing": return [`The gunner is drawing the sea charges as she clears for action, sir: ${clearingWords(world)} more.`];
    case "no powder": return ["We've no powder left, sir."];
    case "done already": return [`${side ? capital(guns) : "All the guns"} are loaded with fresh powder already, sir.`];
  }
}

/**
 * The answer to "fire a warning shot" (the-convoy-and-the-summons.md, 3): at the vessel named, or the
 * one the guns are laid on. Under false colours the first lieutenant asks to hoist our own first.
 */
function warningAnswer(world: World, target?: string): string[] {
  // The only vessel in sight wants no naming.
  const about = Object.values(vesselNames(world)), sight = about.filter((x) => { const k = knownOf(ours(world), x); return !!k && k.lostAt === undefined; });
  const id = target ?? gunsOf(ours(world)).warnedLast ?? gunsOf(ours(world)).target ?? (sight.length === 1 ? sight[0] : undefined);
  const her = id ? world.ships.find((x) => x.id === id) : undefined;
  if (!her || her === ours(world)) return ["At which vessel, sir? Name her, and I'll put a shot across her bows."];
  const us = ours(world), flying = colours(us);
  if (notOurColours(world, her.id) && offerOwnColours(world, flying, { how: "warning", target: her.id })) {
    return [inquiryWords(world.officers.inquiry!, world)];
  }
  // No vessel named, the last warned is meant: she is named, lest the words for another were lost (the user's UAT,
  // 2026-12-21: "the chassee-marie" read as no vessel, and the shot was laid on our prize astern, unsaid).
  const spoken = spokenName(world, her.id) ?? her.ship.name, named = /^the /i.test(spoken) ? spoken : `the ${spoken}`;
  const the = target === undefined ? named : undefined;
  const r = fireWarningShot(world, her.id);
  if (r.ok) {
    const when = r.seconds >= 60 ? ` The long six will be cast loose and fired in ${minutesWords(Math.round(r.seconds / 60) * 60).replace(/^one minute$/, "a minute")}.` : "";
    return [`A shot across ${the ? `${the}'s` : "her"} bows, aye aye, sir.${when}`];
  }
  switch (r.why) {
    case "no target": return ["At which vessel, sir? Name her, and I'll put a shot across her bows."];
    case "none bear": {
      // A chasing ship's warning shot is the bow chaser's (playtest 2026-12-11: closing from astern, refused).
      const g = chasersFor(us, "bow").find((x) => !gunsOf(us).state[x.id]?.chase && chaseBears(us, x, "bow", her.ship));
      // At quarters already, not "beat to quarters" again (T81, the agent's UAT).
      if (g) return [`No gun of ours bears ahead of her from the broadside, sir. ${atQuarters(world, us) ? "Shift" : "Beat to quarters and shift"} the bow chasers forward, and they will; or put her on our beam.`];
      // On our beam already, and too close for a shot to clear her stem (T83, item 4).
      const abeam = Math.abs(Math.abs(norm180(relativeBearing(us.ship, her.ship))) - 90) <= 25;
      // She is named, and where she lies, so a shot laid on the wrong vessel is plain (the user's UAT, 2026-12-21).
      if (abeam) return [`${capital(named)} is too close aboard, sir: no gun will bear ahead of her and clear her stem. Open the distance a little, and one will.`];
      const off = Math.abs(norm180(relativeBearing(us.ship, her.ship)));
      const far = rangeWords(byEye(Maths.hypot(her.ship.x - us.ship.x, her.ship.y - us.ship.y) / NAUTICAL_MILE));
      const lies = `she is ${off > 135 ? "astern of us" : off > 100 ? "abaft our beam" : "before our beam"}, ${far} off`;
      return [`No gun of ours will bear ahead of ${named}, sir: ${lies}. Put her on our beam, and a gun will bear.`];
    }
    case "long guns only": return ["Only the long sixes can be fired without beating to quarters, sir, and neither bears."];
    case "none loaded": return ["No gun that bears is loaded, sir."];
  }
}

/**
 * She must show her own colours before she fires (the setting note, A.5): she flies French ones, or none
 * with a vessel of another nation in sight (the-convoy-orders.md, 1; a sham fight between King's ships asks nothing).
 */
function notOurColours(world: World, target?: string | null): boolean {
  // A merchant that struck to us and made off is fired on without the question (T151).
  if (coloursExcused(world, target)) return false;
  const us = ours(world), flying = colours(us), her = target ? world.ships.find((x) => x.id === target) : undefined;
  return flying === null ? (!!her && nationOf(her) !== nationOf(us)) || enemyInSight(world) : flying !== nationOf(us);
}

/**
 * The answer to "engage her" (ticket T6, the user 2026-12-11): fire as they bear; and if she is beyond our
 * broadside's reach, the master closes her on her quarter to gun range first, then keeps her on our beam.
 */
function engageAnswer(world: World, target?: string): string[] {
  const us = ours(world);
  // A battery (batteries.md, model 9): the guns laid on it and fired as they bear; the ship is not moved, for it is ashore.
  const ashore = target ? world.batteries?.find((b) => b.id === target) : undefined;
  if (ashore) return fireAnswer(world, "as-they-bear", undefined, ashore.id);
  const id = target ?? gunsOf(us).target ?? enemyOf(world)?.id ?? null;
  const her = id ? world.ships.find((x) => x.id === id && x !== us) : undefined;
  const seen = her ? trackedVessel(world, her.id) : null;
  if (!her || !seen) return ["At which vessel, sir? Name her, and the guns will be laid on her."];
  const k = knownOf(us, her.id), name = k ? nameOf(world, k) : seen.name;
  // A struck ship is no target (ticket T20).
  if (world.convoy?.vessels.some((x) => x.id === her.id && (x.state === "struck" || x.state === "taken"))) return [`${capital(name)} has struck, sir.`];
  const fire = fireAnswer(world, "as-they-bear", undefined, her.id);
  const reach = broadsideReach(us), range = Maths.hypot(seen.x - us.ship.x, seen.y - us.ship.y);
  if (range <= reach) {
    // The master conning on another ship: an engage order on a new ship replaces the old, and he keeps her on our
    // beam, on the side we are on (ticket T20). The captain at the helm keeps it.
    const st = us.crew.station, o = us.order;
    const other = (st && st.vessel !== her.id) || (o?.spec.kind === "chase" && o.spec.target !== her.id);
    if (!other) return fire;
    const onHerStarboard = norm180(bearingTo(seen, us.ship) - seen.heading) > 0;
    const at = { bearing: onHerStarboard ? 90 : -90, range: Math.max(CABLE, Math.min(ENGAGE_AT, Math.round(range))) };
    issueOrder(world, { kind: "keep-station", target: her.id, name, mode: "station", at, engage: true });
    return [`Master: I'll keep ${name} on our beam, sir, ${cablesWords(at.range, true)} off.`, ...fire];
  }
  const until = Math.min(ENGAGE_AT, Math.round(reach * 0.6));
  issueOrder(world, { kind: "keep-station", target: her.id, name, mode: "close", until, engage: true });
  // To the quarter cable, as the orders line gives it (ticket T30: "1.66 cables" against "1.75 cables").
  return [`Master: ${capital(name)} is beyond our guns, sir: I'll close her on her quarter to ${cablesWords(until, true)}, and bring her on our beam.`, ...fire];
}

/** "Engage" closes to this range at most (m): two cables, the plan's default (the-masters-close-orders.md, T6). */
const ENGAGE_AT = 2 * CABLE;

/** How far our broadside carries (m): the carronades' reach, if the broadside is carronades, else the long guns'. */
function broadsideReach(v: Vessel): number {
  const r = reachOf(v.cls);
  return r.carronade > 0 ? r.carronade : r.long;
}

/** The answer to "fire as they bear" or "fire a broadside"; with a target named, it must be the one the guns are laid on. */
/** "Fire the bow chasers" (ticket T14): the first lieutenant's answer, asking first under false colours as for any fire. */
function fireChasersAnswer(world: World, port?: "bow" | "stern", target?: string): string[] {
  const named = target && !world.exercise ? trackedVessel(world, target) : null;
  if (named && target) setGunTarget(world, target);
  const laid = target ? gunTarget(world) : null;
  if (target && laid && laid.id !== target) return [`We're laid on ${laid.name}, sir.`];
  const us = ours(world), flying = colours(us);
  if (notOurColours(world, gunsOf(us).target) && offerOwnColours(world, flying, { how: "chasers", ...(port ? { port } : {}), ...(target ? { target } : {}) })) {
    return [inquiryWords(world.officers.inquiry!, world)];
  }
  const r = fireChasers(world, port);
  const which = port ? `the ${port} chasers` : "the chase guns";
  if (r.ok) return [`Fire ${which}, aye aye, sir. The broadside holds its fire.${r.ready ? "" : " They don't bear on her yet."}`];
  switch (r.why) {
    case "none shifted": return [port ? `No guns are shifted to the ${port} ports, sir.` : "No guns are shifted to the chase ports, sir."];
    case "not at quarters": return ["We're not at quarters, sir: the guns are shifted with the ship cleared for action."];
    case "clearing": return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    case "no target": return [!world.exercise && Object.keys(vesselNames(world)).length ? "At which vessel, sir? Name her, and the guns will be laid on her." : "There's nothing to fire at, sir."];
    default: return ["Aye aye, sir."];
  }
}

function fireAnswer(world: World, how: "as-they-bear" | "broadside" | "by-broadside" | "held" | "warning", side?: GunSide, target?: string, free: { any?: true; within?: "effective" } = {}): string[] {
  if (how === "warning") return warningAnswer(world, target);
  // Out of a trial (whose orders name the target), a vessel named is the one the guns are laid on (the-first-command.md).
  const named = target && !world.exercise ? trackedVessel(world, target) ?? world.batteries?.find((b) => b.id === target) : null;
  if (named && target) setGunTarget(world, target);
  const laid = target ? gunTarget(world) : null;
  if (target && laid && laid.id !== target) return [`We're laid on ${laid.name}, sir.`];
  if (target && !laid) return [`The guns have no orders to engage ${trackedVessel(world, target)?.name ?? world.objects.find((o) => o.id === target)?.name ?? "her"}, sir.`];
  // Under false colours, or none with the enemy in sight, the first lieutenant asks first (the-first-command.md, "False colours").
  const us = ours(world), flying = colours(us);
  // Free fire and its range (T96 item 4) are kept on the guns at once, so that an offer said yes to fires so.
  if (how === "as-they-bear" && (free.any || free.within) && atQuarters(world, us)) ensureGuns(us).free = { ...gunsOf(us).free, ...free };
  if (notOurColours(world, gunsOf(us).target) && offerOwnColours(world, flying, { how, ...(side ? { side } : {}) })) {
    return [inquiryWords(world.officers.inquiry!, world)];
  }
  const r: FireAnswer = how === "broadside" ? fireBroadside(world, side) : how === "by-broadside" ? fireByBroadside(world, us) : how === "held" ? holdForWord(world, us) : fireAsTheyBear(world, us, free);
  if (r.ok) {
    const boat = boatInTheWay(world, side);
    if (how === "broadside") return [`${side ? `Fire the ${side} broadside, aye aye, sir!` : "Fire a broadside, aye aye, sir!"}${boat}`];
    // Firing by broadsides (T107): he fires each side together as she bears, of himself (T130, 2: said plainly).
    if (how === "by-broadside") return [`Fire by broadsides, aye aye, sir: each side together as she bears, and again as soon as they're loaded.${boat}`];
    // Held for the captain's word (T130, 3).
    if (how === "held") return [`Stand by to fire, aye aye, sir: the guns loaded and run out, and held for your word.${boat}`];
    if (r.broadsideIn) {
      // Only the chase guns are out (T19): they fire as they bear, and he offers to run out the broadside.
      offerRunOut(world, r.broadsideIn, "as-they-bear");
      return [`Fire as they bear, aye aye, sir. Only the ${r.chasePort} chasers are run out, sir. Shall I run out the ${r.broadsideIn} guns?`];
    }
    // What the guns will do, as they keep it: free fire and its range stand, given now or before (through an offer said yes to).
    const any = !!gunsOf(us).free?.any, within = gunsOf(us).free?.within === "effective";
    const order = `Fire as they bear${any ? " on any enemy" : ""}${within ? ", only within effective range" : ""}, aye aye, sir.`;
    return [`${order}${r.ready ? "" : any ? " No gun bears on an enemy yet." : within ? " None bears within its range yet." : " No gun bears on her yet."}${boat}`];
  }
  switch (r.why) {
    case "not at quarters":
      offerQuartersToFire(world, how === "broadside" ? { how, ...(side ? { side } : {}) } : how === "by-broadside" || how === "held" ? { how } : { how: "as-they-bear" });
      return ["We're not at quarters, sir. Shall I beat to quarters? Then I'll run out and fire as you order."];
    case "none out":
      offerRunOut(world, r.side, how);
      return [`The guns are not run out, sir. Shall I run out the ${r.side} guns?`];
    case "clearing": {
      // Kept, and carried out once she is cleared, as fire ordered with the drum is (the agent's UAT, 2026-12-19).
      us.quarters!.then = { how, ...(side ? { side } : {}) };
      const as = how === "broadside" ? `fire ${side ? `the ${side} broadside` : "a broadside"}` : how === "by-broadside" ? "fire by broadsides" : how === "held" ? "hold them for your word" : "fire as they bear";
      return [`Aye aye, sir: once she's cleared for action, in ${clearingWords(world)}, I'll run out and ${as}.`];
    }
    case "no target": return [!world.exercise && Object.keys(vesselNames(world)).length ? "At which vessel, sir? Name her, and the guns will be laid on her." : "There's nothing to fire at, sir."];
    case "none run out": return [`The ${r.side} guns aren't loaded and run out, sir.`];
    case "none bear": return [`No gun of the ${r.side} side bears on her, sir.`];
    case "none shifted": return ["No guns are shifted to the chase ports, sir."];
  }
}

/**
 * A boat of ours lying alongside on the side to fire (T36): the guns abreast her hold their fire while she is there,
 * as for any friend in the line (firing.ts), and the first lieutenant says so with the order. The side is the one
 * named, else the side the target bears on. Empty when no boat is in the way.
 */
function boatInTheWay(world: World, side?: GunSide): string {
  const me = ours(world), t = gunTarget(world);
  const to = side ?? (t ? (norm180(bearingTo(me.ship, t) - me.ship.heading) > 0 ? "starboard" : "larboard") : undefined);
  const rope = ropesOf(me).find((r) => (r.y > 0 ? "starboard" : "larboard") === to);
  if (!rope) return "";
  return ` The ${boatName(me.cls, rope.vessel)} lies alongside to ${to}, sir: the guns abreast her will hold their fire while she's there.`;
}

/**
 * Who answers an order on deck: the master the sails and what the watch makes of a vessel, the signal
 * midshipman the flags, the first lieutenant quarters, the guns, the boats, the grapnels and the boarders.
 */
function deckSpeaker(order: DeckIntent): Speaker {
  if (order.kind === "make-of" || (order.kind === "disguise" && order.how === "slack") || order.kind === "sweeps" || order.kind === "yaw" || order.kind === "lead" || order.kind === "departure" || order.kind === "measure" || order.kind === "lay-off" || order.kind === "waypoint" || order.kind === "guide" || order.kind === "turn-away" || order.kind === "trim-sail" || (order.kind === "bend" && !order.up && !order.down)) return "master";
  if (order.kind === "signal" || order.kind === "colours" || order.kind === "signal-vessel" || order.kind === "show-light") return "signal-midshipman";
  return "first-lieutenant";
}

/**
 * Carry out an order on deck and answer it (docs/design/every-order-understood.md, O3: read by the
 * parser, answered here), each line with its speaker's name (another officer's line names him).
 */
export function carryOutDeck(world: World, order: DeckIntent): string[] {
  const said = spokenAll(deckSpeaker(order), deckAnswer(world, order));
  return order.kind === "colours" ? [...said, ...fireOnceHoisted(world)] : said;
}

/** What was ordered of boats on the dry sand, and waited for the water (dry-boat.ts): done now, and told as an order of his that is being carried out. */
export const doneAfloat = (world: World, e: GameEvent): string[] => carryOutDeck(world, e.data!.order as DeckIntent).map((l) => l.replace(/, aye aye, sir/, ", sir"));

/**
 * Our own colours hoisted by order with the first lieutenant's question open whether to hoist them before firing (the
 * deck worker's replay, 2026-12-18: it stood after they flew): the question is answered so, and the fire given as the
 * captain ordered it.
 */
function fireOnceHoisted(world: World): string[] {
  const q = world.officers.inquiry, us = ours(world);
  if (q?.kind !== "false-colours" || q.facts.colours === undefined || q.proposal.kind !== "colours" || colours(us) !== nationOf(us)) return [];
  const then = q.proposal.then;
  world.officers.inquiry = null;
  if (!then) return [];
  if (then.how === "chasers") return carryOutDeck(world, { kind: "fire", how: "chasers", ...(then.port ? { port: then.port } : {}), ...(then.target ? { target: then.target } : {}) });
  if (then.how === "as-they-bear" || then.how === "broadside" || then.how === "by-broadside" || then.how === "held" || then.how === "warning") {
    return carryOutDeck(world, { kind: "fire", how: then.how, ...(then.side ? { side: then.side } : {}), ...(then.target ? { target: then.target } : {}) });
  }
  return [];
}

/**
 * "Come back tomorrow" (T178 part 2): the landing left for tonight, which the session ends; or why it cannot be. On a
 * last of the three nights the master says so, and asks first.
 */
function anotherNightAnswer(world: World): string {
  switch (whyNotAnotherNight(world)) {
    case "no landing": return "We've nothing here that will wait for tomorrow, sir.";
    case "over": return "The night's work is done, sir.";
    // The last of the pickup's nights: there is no tomorrow in it, whether there is time yet or none.
    case "taking off": if (!mayComeAgain(world)) return lastPickupGone(world) ? `There's no other night, sir: this was the last that we were given, and ${noBoatLeft(world) ? "there's not a boat left that will swim" : "it's too late in the tide to send a boat in"}. (stand out to sea)`
        : `It's the last night that we were given, sir, and we've time to fetch them yet.${world.service?.water ? ` ${boatWaterAnswer(world)}` : ""}`;
      if (world.service?.water) return `We've time to fetch them yet. ${boatWaterAnswer(world)}`;
      return "They may show their light at any hour tonight, sir: if we've not got them off by daybreak, we'll come back tomorrow night.";
    case "landed": return "They're out of the ship already, sir.";
    case "in the channel": return saidOrders(world, outFirstWords(world));
    case "boat away": return "The boat's away with them, sir: she must be recalled first.";
    case null: return offerToLeaveNight(world) ? `Master: ${inquiryWords(world.officers.inquiry!, world)}` : offerToSignal(world) ? `First lieutenant: ${inquiryWords(world.officers.inquiry!, world)}` : `Master: ${STAND_OUT}`;
  }
}

/** The master's answer to leaving the landing for another night. */
export const STAND_OUT = "Aye aye, sir. I'll stand her out to sea, and have her out of sight of the land by daylight.";

/** An officer sent aloft with a glass, or called down (T133, aloft.ts): the first lieutenant's answer. */
function aloftAnswer(world: World, down: boolean): string {
  if (down) {
    const r = callDown(world);
    return r.ok ? `Aye aye, sir. ${r.officer}, come down!` : "There's nobody aloft with a glass, sir.";
  }
  const r = sendAloft(world);
  if (r.ok) return `Aye aye, sir. ${r.officer}, take a glass to the masthead!`;
  return r.why === "already" ? `${r.officer} is at the masthead with a glass already, sir.` : `We're at quarters, sir: ${r.officer} is at his guns.`;
}

/** What an order wants of one of our boats, and which boat; null for an order that is about none. */
function boatWanted(world: World, order: DeckIntent): { id: string; want: BoatWant } | null {
  const of = (id: string, want: BoatWant) => (ours(world).boats.boats[id] ? { id, want } : null);
  switch (order.kind) {
    case "hoist": return order.way === "in" ? of(order.boat, "hoist") : order.way === "out" ? of(order.boat, order.tow ? "tow" : "man") : null;
    case "boat": return of(order.boat, order.what === "recall" ? "bring" : "away");
    case "land": case "take-off": return of(boatMeant(world, order), "ashore");
    case "embark": return order.out || order.stay ? null : of(boatMeant(world, order), "load");
    case "guide": return of(JOLLY, "bar");
    case "tow": return order.what === "take" && boatVessel(world, order.vessel) ? of(order.vessel, "tow") : null;
    default: return null;
  }
}

/** The passengers going in another boat than this, or gone: "send the jolly boat ashore" is for the soldiers then, if any are to be had. */
function forSoldiers(world: World, id: string): boolean {
  const men = soldiersOf(world), four = world.shoreParties?.find((p) => p.kind === "passengers");
  if (!men || men.where !== "ashore" || !ferryLeft(world) || soldiersGone(world)) return false;
  const b = ours(world).boats, other = seatedIn(world)?.boat ?? b.seatAfter?.boat ?? landsAfter(b)?.boat;
  return !four || four.where !== "ship" || (other !== undefined && other !== id);
}

/**
 * Ordered in bare before the four may go: the jolly boat, which is not the boat that lands them; or a boat with none of them in her or going down into her, who goes with her crew alone. The count was let
 * refuse for a boat that had only her crew in her, three times over (the user, 2026-12-30).
 */
function sentAlone(world: World, order: DeckIntent, id: string): "jolly" | "again" | null {
  const men = soldiersOf(world);
  // Their order to go in her when the light shows stands till he sends her at once: then it is for her crew, and they wait for another word.
  const only = !friendsKnown(world) && seatedIn(world)?.boat !== id && ours(world).boats.seatAfter?.boat !== id;
  if (order.kind !== "land" || order.party || !fourUnspoken(world) || (hasFour(world, id) && !only)) return null;
  if (byHerself(world, id) && shoreBoat(world) !== id && !friendsKnown(world)) return "jolly";
  return !men || (friendsKnown(world) && mayAskFour(world, id) && !askedOfAnother(world, id)) ? null : "again";
}

/** The order as it is meant of a boat with one errand at a time: "man", "load" and "send ashore", with the passengers gone, are for the soldiers; and a boat in the water is secured by hoisting her in. */
function meant(world: World, order: DeckIntent): DeckIntent {
  if (order.kind === "hoist" && order.way === "secure" && ours(world).boats.boats[order.boat] && !aboard(ours(world).boats.boats[order.boat])) return { ...order, way: "in" };
  // "Ready the cutter", of one in the water: alongside, and manned.
  if (order.kind === "hoist" && order.way === "clear" && boatVessel(world, order.boat)) return { kind: "hoist", way: "out", boat: order.boat };
  const x = boatWanted(world, order);
  // "Load her", "make her ready": alongside, with her crew in her; the four are another matter, and he asks it (seats.ts).
  if (x && order.kind === "embark" && !order.party && !order.crew && !order.out && !order.stay && fourUnspoken(world) && !hasFour(world, x.id)) return { kind: "hoist", way: "out", boat: x.id };
  const alone = x && sentAlone(world, order, x.id);
  const named = "named" in order && order.named ? { named: true as const } : {};
  if (alone) return { kind: "take-off", boat: x.id, ...named, party: "soldiers", ...(alone === "again" ? { without: true as const } : {}) };
  if (!x || !forSoldiers(world, x.id)) return order;
  const ashore = (order.kind === "land" && !(order.party && partyFor(world, "land", order.party))) || (order.kind === "embark" && !order.out)
    || (order.kind === "hoist" && order.way === "out" && !order.tow && x.id === JOLLY && !aboard(ours(world).boats.boats[JOLLY]) && !jollyAt(world));
  return ashore ? { kind: "take-off", boat: x.id, ...named, party: "soldiers" } : order;
}

/** Half a sentence on what was to be done with her before, and will not be. */
function givenUpWords(up: readonly GivenUp[]): string {
  const said = [
    up.includes("back") ? "She'll not be hoisted in: we'll put her back into the water." : up.includes("unhooked") || up.includes("hoist") ? "She'll not be hoisted in." : "",
    up.includes("tow") ? "She'll not be veered astern." : "", up.includes("haul") ? "She'll not be hauled up." : "",
    up.includes("soldiers") ? "She'll not go in for the soldiers." : up.includes("ashore") ? "She'll not go in to the beach." : "",
    up.includes("prize") ? "She'll not go to the prize." : "", up.includes("bar") ? "She'll not go to the bar." : "",
  ].filter(Boolean);
  return said.length ? ` ${said.join(" ")}` : "";
}

/** Called back from the bar with the sands dry between: what stands in the way, and that she waits for the water. */
function overSand(world: World): string {
  if (!world.channel?.guide?.home) return "";
  const t = wayOpens(world);
  return ` But there's dry sand between us${t === null ? "" : ` till ${aboutTimeWords(t)}`}, and she'll lie where she is, with her light, till there's water to bring her.`;
}
/** The jolly boat or the launch called home from the soldiers or the bar for something else (boat-errand.ts): what she does first, and what then. */
function calledHome(world: World, id: string, up: readonly GivenUp[], want: BoatWant): string[] {
  const name = boatName(ours(world).cls, id);
  const then = want === "hoist" ? "she'll be hoisted in" : want === "tow" ? "she'll be veered astern on her painter" : want === "ashore" ? "she'll go in for the soldiers" : "she'll lie alongside, manned,";
  return [up.includes("bar") ? `A light to the jolly boat, aye aye, sir: she's to come back to us, and ${then.replace(/,$/, "")}.${overSand(world)}` : `Aye aye, sir. The ${name} will come off with whom she has, and go in no more: ${then} when they're out of her.`];
}

/** Ordered in again with our recall still flying and not seen from the boat: it comes down, and she goes on with what she was about. Null where she has seen it, or was about something else. */
function recallTakenBack(world: World, order: DeckIntent, id: string): string | null {
  const o = officerOf(world, id), l = o?.duty === "landing" ? o.landing : undefined, h = l && unansweredTo(world, id);
  if (!o || !l || h?.kind !== "recall" || (order.kind !== "land" && order.kind !== "take-off") || order.kind !== l.how) return null;
  haulDown(world, h);
  dropAim(world, id);
  delete o.recalled; delete o.recall;
  const men = soldiersOf(world)?.ferried;
  if (men && l.how === "take-off") men.boat = id;
  return `The recall's hauled down, aye aye, sir, and she goes on: she hadn't seen it. ${boatNow(world, id)!.replace(", sir", "")}`;
}

/** The four ordered down into the jolly boat while she is away: she is not to be had, and the cutter is the boat for them. */
function fourElsewhere(world: World, order: Extract<DeckIntent, { kind: "embark" }>): string {
  const p = partyFor(world, "land", order.party), cutter = shoreBoat(world);
  if (order.crew || p?.kind !== "passengers" || p.where !== "ship" || cutter === JOLLY || order.boat === LAUNCH) return "";
  const name = boatName(ours(world).cls, cutter);
  return ` The ${numberWords(p.count)} would do better in the ${name}, which is the bigger boat.${seatedIn(world) ? "" : ` (put the passengers in the ${name})`}`;
}

/**
 * An order about one of our boats takes the place of whatever was to be done with her (boat-errand.ts; the user's play, 2026-12-29), and the answer says what is given up. An order that
 * cannot be carried out changes nothing.
 */
function deckAnswer(world: World, said: DeckIntent): string[] {
  const out = boatOrdered(world, said), f = soldiersOf(world)?.ferried;
  // The last of them called back, with men on the beach yet: how many, once.
  if (said.kind !== "boat" || said.what !== "recall" || !f || f.boat || shuttles(f).some((id) => !shuttleOf(f, id)!.then) || f.left || soldiersGone(world)) return out;
  const men = onBeach(world);
  if (!men || f.toldLeft === men || !soldiersOf(world)!.place) return out;
  f.toldLeft = men;
  return [`${out[0]} There ${men === 1 ? "is one" : `are ${countWords(men)}`} of the soldiers on the beach yet${hurtAshore(world, men)}.`, ...out.slice(1)];
}
/** The launch in tow with the last of them in her (launch-full.ts), and wanted for something: they are had up out of her first. Null when there is nobody in her. */
function launchFull(world: World, want: BoatWant): string | null {
  const n = inLaunch(world), many = numberWords(n), them = n === 1 ? "him" : "them";
  if (!n || want === "nothing") return null;
  const emptying = shuttleOf(soldiersOf(world)?.ferried, LAUNCH);
  if (want === "tow" && !emptying) return `She's in tow astern of us already, sir, with ${many} of the soldiers in her.`;
  if (want === "ashore" && !fetchesMore(world)) return `There ${n === 1 ? "is one man" : `are ${many} men`} in her, sir, and nobody that she could come to if she went in again.`;
  if (!emptying && !mayHaulUp(ours(world))) return `There ${n === 1 ? "is one man" : `are ${many} men`} in her, sir, and we've too much way on to have her alongside and get ${them} up out of her. (heave to)`;
  haveThemUp(world, want === "hoist" ? "stowed" : want === "tow" ? "tow" : want === "ashore" ? "in" : "alongside");
  const then = want === "hoist" ? ", and then we'll hoist her in" : want === "tow" ? ", and then she'll be veered astern again" : want === "ashore" ? ", and then she'll go in again" : "";
  return emptying ? `Aye aye, sir. They're to come up out of her first${then}.` : `Haul the launch up alongside, aye aye, sir. There ${n === 1 ? "is one man" : `are ${many}`} in her, to come up the side first${then}.`;
}
/** "Keep her alongside": the boat last called back, else the one in the water last ordered. */
function keptBoat(world: World): string {
  const b = ours(world).boats, last = (at: [string, number][]) => at.sort((x, y) => y[1] - x[1])[0]?.[0];
  return last(Object.entries(b.calledBack ?? {}).map(([id, c]) => [id, c.at])) ?? last(Object.entries(b.ordered ?? {}).filter(([id]) => boatVessel(world, id))) ?? FIRST_CUTTER;
}
function boatOrdered(world: World, said: DeckIntent): string[] {
  if (said.kind === "boat" && said.keep === "her") said = { ...said, boat: keptBoat(world), keep: "named" };
  const order = meant(world, said), x = boatWanted(world, order);
  if (!x) return deckOrder(world, order);
  // Ordered in with nothing said of the four, who could go in her: he asks first, and she goes with them or without.
  if (((order.kind === "land" && !order.party) || (order.kind === "take-off" && !order.without && !order.four && x.id === shoreBoat(world))) && askBeforeSending(world, x.id, order)) return [inquiryWords(world.officers.inquiry!, world)];
  // Without them by his own word it is a no; by the plain word before the light, they could not have gone.
  if (order.kind === "take-off" && order.without) {
    if ((said.kind === "take-off" && said.without) || friendsKnown(world)) fourStay(world, x.id);
    else if (world.service) world.service.earlySent = world.t;
  }
  const answer = boatDone(world, order, x);
  if ((x.want === "man" || x.want === "bring") && !workAt(world, x.id) && ours(world).boats.boats[x.id]?.stage !== "stove") madeReady(world, x.id);
  return answer;
}
function boatDone(world: World, order: DeckIntent, x: { id: string; want: BoatWant }): string[] {
  if (ours(world).boats.free) ours(world).boats.free = ours(world).boats.free!.filter((b) => b !== x.id);
  const called = order.kind === "boat" && order.what === "recall";
  if (called && order.keep) keepBack(world, x.id);
  if (called && order.keep && boatInPlace(world, x.id) && !officerOf(world, x.id) && !workAt(world, x.id) && !hasWork(world, x.id) && !peopleIn(world, x.id)) return [`Aye aye. We'll keep the ${boatName(ours(world).cls, x.id)} alongside, sir.`];
  if (!(called && order.keep)) noteCalled(world, x.id, called);
  const { id, want } = x, me = ours(world), full = id === LAUNCH ? launchFull(world, want) : null;
  if ((want === "ashore" || want === "load") && me.boats.boats[id]!.stage === "stove") return [`The ${boatName(me.cls, id)}'s stove, sir: she'll not swim again today.`];
  if (full) return [full];
  // On the dry sand beside the ship (dry-boat.ts): manned there at his word; and whatever wants water under her is kept till she floats.
  const o = officerOf(world, id), sits = grounded(world, id), lies = !!boatInPlace(world, id) && !o;
  const were = crewOut(world, id), manned = want === "man" || (want === "bring" && o?.duty === "in-tow" && o.towedBy === me.id);
  if (manned) mannedUnderFire(world, id); else if (want !== "bring" && want !== "load") notByWord(world, id);
  if ((sits || were) && lies && (want === "man" || want === "bring" || want === "load")) {
    const gives = givenUpWords(want === "load" ? [] : giveUp(world, id, want));
    if (want === "bring" && !were) return [`${boatNow(world, id)!}${gives}`];
    sitInHer(world, id);
    if (want !== "load") return [`${satInWords(world, id, were)}${gives}`];
  }
  const waits = (sits || (were && want !== "tow") || (want === "bar" && !workAt(world, id) && wantsWater(world, id, want, order))) && (o?.duty === "in-tow" && o.towedBy === me.id ? true : (lies || !boatVessel(world, id)) && (want === "ashore" || want === "bar" || want === "away" || (want === "tow" && lies)));
  // Kept while she is sent with nobody to land: "send her in again" is the same again. The passengers spoken of, she is theirs.
  if (order.kind === "take-off" && order.without && !byHerself(world, id)) me.boats.alone = id;
  else if (order.kind === "land" || (order.kind === "embark" && !order.crew && !order.out)) delete me.boats.alone;
  if (workAt(world, id) && (want === "man" || want === "load") && !laterOf(me.boats, id)) return [`${boatNow(world, id)!}${order.kind === "embark" ? fourElsewhere(world, order) : ""}`];
  const goesOn = want === "ashore" ? recallTakenBack(world, order, id) : null;
  if (goesOn) return [goesOn];
  // Taken from the soldiers, or kept aboard: the first lieutenant does not speak of her for them.
  if (id === "launch" && want === "hoist" && soldiersOf(world)?.ferried) soldiersOf(world)!.ferried!.launchNo = true;
  const home = !!workAt(world, id) && !!laterOf(me.boats, id), restore = restorer(world, id), up = giveUp(world, id, want);
  // Called home and not there yet, with nobody in her: she has turned round where she is.
  if (home && want === "ashore" && order.kind === "take-off" && workAt(world, id) === "soldiers" && !laterOf(me.boats, id) && !shuttleOf(soldiersOf(world)!.ferried, id)!.then) return [`Aye aye, sir. ${boatNow(world, id)!.replace(", sir", "")}`];
  if (workAt(world, id) && laterOf(me.boats, id)) return calledHome(world, id, up, want);
  (me.boats.ordered ??= {})[id] = world.t;
  // Being lowered for the soldiers or the bar: she stays aboard, or goes on into the water to lie alongside.
  const lowering = aboard(me.boats.boats[id]) && (up.includes("soldiers") || up.includes("bar"));
  if (lowering && want === "hoist" && me.boats.work?.boat !== id) return [`The ${boatName(me.cls, id)} stays ${me.boats.boats[id]!.stowage === "booms" ? "on the booms" : "at her davits"}, aye aye, sir.${givenUpWords(up)}`];
  const before = boatMark(world, id), answer = deckOrder(world, lowering && want === "bring" ? { kind: "hoist", way: "out", boat: id } : order);
  if (waits && boatMark(world, id) !== before) {
    restore();
    const left = givenUpWords(giveUp(world, id, want));
    keepTillAfloat(world, id, want, order);
    (me.boats.ordered ??= {})[id] = world.t;
    return [`${tillAfloatWords(world, id, want, order)}${left}`];
  }
  // She has nobody to put aboard, if she has not been in for them yet.
  if (want === "bar" && !soldiersOf(world)?.ferried?.jolly?.load) answer[0] = answer[0]!.replace("as soon as she has put her soldiers aboard", "as soon as she's back");
  const there = want === "man" || want === "bring" ? !!boatVessel(world, id) || me.boats.work?.kind === "hoist-out" : want === "tow" && officerOf(world, id)?.duty === "in-tow";
  if (boatMark(world, id) === before && !there) { restore(); return answer; }
  // On her way back with a load of them, it is the next trip that she is not to make.
  const gives = givenUpWords(up).replace("She'll not go in for the soldiers.", officerOf(world, id)?.duty === "returning" || soldiersOf(world)?.ferried?.aboard ? "She'll not go in again for the soldiers." : "$&");
  return [`${answer[0] ?? ""}${gives}`, ...answer.slice(1)];
}

function deckOrder(world: World, order: DeckIntent): string[] {
  const fight = deckFightAnswer(world, order); // an enemy fast alongside
  if (fight || order.kind === "deck-fight") return fight ?? [];
  // Asked once, for it cannot be taken back (going-home.ts); or why he may not go.
  if (order.kind === "make-port") return [askToGoHome(world) ? inquiryWords(world.officers.inquiry!, world) : whyNotHome(world)];
  if (order.kind === "another-night") return [anotherNightAnswer(world)];
  // After a wait ("when the boat is alongside, go aloft"); at once, it is the session's, with his other walks.
  if (order.kind === "go-aloft") { const kept = order.down ? null : keptOnDeck(world); if (kept) return [staysOnDeck(kept)]; goTo(world, order.down ? "deck" : "aloft"); return ["Aye aye, sir."]; }
  if (order.kind === "glass-aloft") return [aloftAnswer(world, !!order.down)];
  if (order.kind === "make-of" && order.asked) return [flagAsked(world, order.vessel)];
  if (order.kind === "make-of") return [order.sail ? `${makeOf(world, order.vessel)} ${sailOf(world, order.vessel)}` : order.flag && world.ships.some((v) => v.id === order.vessel) ? `${makeOf(world, order.vessel)} ${flagOf(world, order.vessel)}` : makeOf(world, order.vessel)];
  // Our own boat is not grappled: she comes to us (recalling-the-boat.md, R7).
  if (order.kind === "grapple" && order.boat) return [offerRecall(world, order.boat, "own-boat") ? lieutenantAsks(world) : OWN_BOAT];
  if (order.kind === "cut-clear" && world.grapple) return answer(castOff(world), "Cast off, aye aye, sir. Let go the grapnels.", CAST_OFF_SAYS);
  if (order.kind === "lash" || order.kind === "cut-clear") return world.boarding ? ropesAnswer(world, order) : [NO_ROPES];
  if (world.boarding && (order.kind === "grapple" || order.kind === "cast-off") && !world.grapple && (order.kind === "cast-off" ? holdsOf(world, ours(world).id).length > 0 : order.target || world.exercise?.kind !== "board")) return ropesAnswer(world, order);
  if (order.kind === "grapple") return answer(grapple(world), "Grapnels away, sir!", GRAPPLE_SAYS);
  // A struck vessel named is taken possession of, not boarded (T62): the boat sent if one can go, else the offer of hers.
  if (order.kind === "boarders" && order.what === "away" && order.target && struckPrizes(world).some((v) => v.id === order.target)) {
    const send = boatToSend(world, order.target);
    if (send) return possessAnswer(world, send.boat, order.target);
    const offer = herBoatOffer(world, order.target);
    return offer.length ? offer : [`${capital(herBoatFacts(world, order.target).name!)}'s boat is coming, sir.`];
  }
  if (order.kind === "boarders" && order.what === "away") {
    const r = boardersAway(world);
    if (!r.ok && r.why === "clearing") return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    return answer(r, "Away boarders, aye aye, sir!", BOARD_SAYS);
  }
  if (order.kind === "boarders") {
    // The boarders are mustered as she clears for action: he answers from the state of quarters.
    if (clearedForAction(world)) return ["The boarders are mustered, sir."];
    if (atQuarters(world)) return [`The boarders will be mustered as she clears for action, sir: ${clearingWords(world)} more.`];
    offerQuarters(world);
    return ["We're not at quarters, sir, and the boarders are mustered when the drum beats. Shall I beat to quarters?"];
  }
  if (order.kind === "guns") return gunsAnswer(world, order.work, order.side, order.port);
  if (order.kind === "yaw") {
    const id = order.target ?? gunTarget(world)?.id;
    if (order.each) return [id ? yawToFire(world, id) : "Yaw to fire on which vessel, sir?"];
    return [id ? yaw(world, id) : "Yaw to bring the guns to bear on which vessel, sir?"];
  }
  if (order.kind === "load") return order.fresh ? freshAnswer(world, order.side, order.shot) : loadAnswer(world, order.shot, order.side);
  if (order.kind === "fire" && order.how === "chasers") return fireChasersAnswer(world, order.port, order.target);
  if (order.kind === "fire") return order.how === "engage" ? engageAnswer(world, order.target) : fireAnswer(world, order.how, order.side, order.target, { ...(order.any ? { any: true as const } : {}), ...(order.within ? { within: order.within } : {}) });
  if (order.kind === "aim") {
    aimAt(world, order.aim);
    // His word on the shot in the guns, laid so (the user's UAT, 2026-12-18): once, with the order.
    const word = heldShot(world) ? shotAimWords(world, heldShot(world)!) : "";
    // With nothing told to fire, that is said (T247): "fire at her rigging" lays the guns, and fires none.
    const g = ours(world).guns, waits = g?.fire === "held" ? " They wait for your word to fire." : !g?.fire && !g?.broadside ? " They've no order to fire yet." : "";
    return [`Aim at her ${order.aim}, aye aye, sir.${word ? ` ${word}` : ""}${waits}`];
  }
  if (order.kind === "cease-fire") return [ceaseFiring(world).ok ? "Cease firing, aye aye, sir." : "We're not firing, sir."];
  // Quietly, with the people below for a disguise (T120): bringing them up shows them, so he asks first.
  if (order.kind === "quarters" && order.beat === "to" && order.quietly && peopleBelow(ours(world)) && !atQuarters(world)) {
    offerQuarters(world, "the people below");
    return ["The people are below, sir: bring them up to quarters and she'll show every man of them. Shall I?"];
  }
  if (order.kind === "quarters") return quartersAnswer(world, order.beat === "to" ? beatToQuarters(world) : beatRetreat(world), order.quietly);
  if (order.kind === "cast-off") return answer(castOff(world), "Cast off, aye aye, sir. Let go the grapnels.", CAST_OFF_SAYS);
  // A boat in tow astern of a prize is got back first: the recall veers her down to us, or says how (the user, 2026-12-11).
  if (order.kind === "hoist" && order.way === "in" && officerOf(world, order.boat)?.duty === "in-tow") {
    const said = boatAnswer(world, "recall", order.boat);
    // Hauled up, and then hoisted in as he was ordered (T247: she was hauled up and left there).
    return hoistWhenIn(world, order.boat) ? [`${said[0]} We'll hoist her in when she's there.`, ...said.slice(1)] : said;
  }
  if (order.kind === "hoist" && order.way === "in") endFerry(world, order.boat); // no more trips for the men on the beach
  if (order.kind === "hoist") return order.tow ? towBoatAnswer(world, order.boat) : hoistAnswer(world, order.way, order.boat);
  if (order.kind === "boat") return boatAnswer(world, order.what, order.boat, order.vessel, order.named, { ...(order.quietly ? { quiet: true as const } : {}), ...(order.gun ? { gun: true as const } : {}) });
  if (order.kind === "signal") {
    if (order.what === "stall") return stallAnswer(world, order.ruse);
    // The private signal has no answer of ours (the-private-signal.md, PS2).
    if (order.what === "answer" && world.convoy?.challenge && !world.convoy.challenge.ended) {
      return ["We've no answer to the private signal, sir: we haven't their book. I could run up something wrong, and slowly, or foul the halyards, to gain a little time."];
    }
    // A lantern signal from the shore waiting for its answer is answered with a light (night-and-boats.md, model 5).
    if (order.what === "answer" && shoreAwaitsAnswer(world)) return [showLightAnswer(world, 1)];
    if (order.what === "answer") return answer(answerOrder(world), `Answer it, aye aye, sir: the answering pendant, at the ${hasMizzen(world) ? "mizzen" : "main"}.`, ANSWER_SAYS);
    return answer(askRepeat(world), `Ask her to repeat it, aye aye, sir: the interrogative, at the ${hasMizzen(world) ? "mizzen" : "main"}.`, REPEAT_SAYS);
  }
  if (order.kind === "colours") return [coloursAnswer(world, order.show, !!order.any)];
  if (order.kind === "signal-vessel") return prizeSignalAnswer(world, order.to, order.steps);
  if (order.kind === "bend" && order.storm !== undefined) {
    issueOrder(world, { kind: "bend", storm: order.storm });
    return [stormWords(world, order.storm, ours(world).crew.bending?.last ?? [])];
  }
  // At quarters with an enemy in sight he asks first (T33).
  if (order.kind === "bend" && order.down) {
    if (askStrikeSpares(world)) return [inquiryWords(world.officers.inquiry!, world)];
    issueOrder(world, { kind: "bend", down: true });
    return [sparesDownWords(world, ours(world).crew.bending?.struck ?? [])];
  }
  if (order.kind === "bend" && order.up) {
    issueOrder(world, { kind: "bend", up: true });
    return [sparesUpWords(world, ours(world).crew.bending?.roused ?? [])];
  }
  if (order.kind === "bend") {
    const me = ours(world);
    const named = order.sails ? sailsNamed(me.cls, order.sails) : null;
    if (order.sails && !named) return ["She carries no such sail, sir."];
    // Sails named in general ("the topsails") are those of them that are split; one sail named is answered for itself.
    const ids = named && named.ids.length > 1 ? named.ids.filter((id) => me.ship.sails[id]!.split || (me.ship.sails[id]!.holes ?? 0) > 0) : named?.ids;
    if (ids && !ids.length) return [`${named!.name.charAt(0).toUpperCase()}${named!.name.slice(1)} are sound, sir.`];
    issueOrder(world, { kind: "bend", ...(ids ? { sails: ids, name: nameOfSails(me.cls, ids).name } : {}) });
    return [bendWords(world, me.crew.bending?.last ?? [])];
  }
  if (order.kind === "chasers") return [chasersAnswer(world, order.port)];
  if (order.kind === "lights") return [lightsAnswer(world, order.on)];
  if (order.kind === "wet-sails") { wetSails(world, ours(world)); return ["Wet the sails, aye aye, sir: the buckets are going up to the tops."]; }
  if (order.kind === "lead") return [order.what === "deep" ? deepSeaLead(world, ours(world)) : leadOrder(world, ours(world), order.what)];
  if (order.kind === "departure") return [takeDeparture(world, order.by)];
  if (order.kind === "show-light") return [order.to !== undefined ? lightToBoat(world, order.to) : showLightAnswer(world, order.count)];
  if (order.kind === "turn-away") return [world.officers.findings.some((f) => f.kind === "rake-coming") ? "I've no turn to clear us of it, sir. Give me a course, and I'll turn her." : "There's nobody raking us just now, sir. Give me a course, and I'll turn her."]; // raked, it is the answer to his offer (session.ts)
  if (order.kind === "rock-light") return [rockWords(order.mill ? (world.channel ? "asked" : "none") : askRockLight(world), order.mill)];
  if (order.kind === "sound-first") return [soundFirst(world)];
  if (order.kind === "take-his-men") return [takeHisMenWords(world, (boat) => sendsWord(world, boat))];
  if (order.kind === "word") return [order.to === "surgeon" ? surgeonTold(world) : herHand(world)];
  if (order.kind === "meet-outside") return [meetOutsideWords(world, meetOutside(world))];
  if (order.kind === "draw-off") return [drawOffAnswer(world, order.side, order.ready)];
  if (order.kind === "lay-off") return [layOffAnswer(world, order)];
  if (order.kind === "waypoint") return [waypointAnswer(world, order)];
  if (order.kind === "lighten") return [lightenAnswer(world, order)];
  if (order.kind === "guide") { const sent = sendGuide(world, order.want); return [`${order.boat && sent.ok ? "The jolly boat will do it better, sir: she draws less, and we want the ${order.boat} for other work. " : ""}${guideWords(order.want, sent)}`]; }
  if (order.kind === "measure") return [measureAnswer(world, order)];
  if (order.kind === "land" && landingToMake(world) && friendsGone(world)) return [`First lieutenant: ${oneNight(world) ? "There's no water left for a boat to come to that beach, sir" : "It's past nine, sir, and their friends have gone home: there's nobody to land them to"}.${mayComeAgain(world) ? " (come back tomorrow)" : ""}`];
  if (order.kind === "land" && toldTomorrow(world)) return ["First lieutenant: We've told them tomorrow, sir, and they've gone up from the beach: there's nobody to land them to. (come back tomorrow)"];
  if (order.kind === "land" || order.kind === "take-off") {
    // The surf too rough for her, and his question not answered (T178 part 2): he asks before the boat is called away.
    const seen = offerSurfCounsel(world, order);
    if (seen) return [...seen.map((e) => describeEvent(e, world)!), `First lieutenant: ${inquiryWords(world.officers.inquiry!, world)}`];
  }
  if (fourRefuse(world, order)) return fourRefuseWords(world, order as Extract<DeckIntent, { kind: "land" }>);
  if (asksBeforeLight(world, order)) return [`First lieutenant: ${inquiryWords(world.officers.inquiry!, world)}`];
  if ((order.kind === "land" || order.kind === "take-off") && offerToWaitForLight(world, order)) return [`First lieutenant: ${inquiryWords(world.officers.inquiry!, world)}`];
  if (order.kind === "embark" && order.stay) return [stayAboard(world)];
  if (order.kind === "embark" && order.crew) return [crewOnly(world, boatMeant(world, order))];
  if (order.kind === "embark") return [embarkAnswer(world, order.out ? order.boat : boatMeant(world, order), order.party, order.out, !!order.named || order.boat !== FIRST_CUTTER)];
  if (order.kind === "land" || order.kind === "take-off") return [landAnswer(world, order.kind, boatMeant(world, order), order.party, order.place, order.kind === "take-off" && order.without, order.kind === "take-off" && order.four)];
  if (order.kind === "night-signal") return [nightSignalAnswer(world, order)];
  // Among their fleet by night any gun of ours is heard as one of a signal (the-false-lights.md).
  if (order.kind === "gun" && world.nightFleet) return [nightSignalAnswer(world, { kind: "night-signal", what: "add", guns: 1 })];
  if (order.kind === "gun") return [signalGunAnswer(world, order.to)];
  if (order.kind === "repair") return repairDeckAnswer(world, order);
  if (order.kind === "wreck") return [wreckAnswer(world, order.how)];
  if (order.kind === "tow") return [towAnswer(world, order.what === "take" ? order.vessel : null)];
  // The lead against the berth, and the order given again: he has warned, and obeys (doubtful-berth.ts).
  if (order.kind === "anchor" && (order.what === "let-go" || order.what === "come-to") && anchorsAnyway(world)) { closeInquiry(world); return ["Master: Aye aye, sir. I'll let go here."]; }
  if (order.kind === "anchor" && order.outside) {
    closeInquiry(world);
    const told = world.channel?.outside === "lies", { master, lieutenant } = lieOutsideWords(world, lieOutside(world), told);
    return [`Master: ${master}`, ...(lieutenant ? [`First lieutenant: ${lieutenant}`] : [])];
  }
  if (order.kind === "anchor" && asksFartherOut(world, order)) return [`Master: ${inquiryWords(world.officers.inquiry!, world)}`];
  if (order.kind === "anchor" && asksShortOfPool(world, order)) return [`Pilot: ${inquiryWords(world.officers.inquiry!, world)}`];
  if (order.kind === "anchor" && order.what === "weigh" && (asksToTurn(world, [{ kind: "anchor", deck: order }]) || asksToBring(world, [{ kind: "anchor", deck: order }]))) return [`Master: ${inquiryWords(world.officers.inquiry!, world)}`];
  // "Bring our broadside to bear on her", at sea with no spring to work: it is the ship that is turned for it (mission-1-newcomer.md).
  if (order.kind === "anchor" && order.what === "spring" && order.how === "bear" && order.target && !(ours(world).crew.moored || tackleOf(ours(world)).some((a) => a.spring || a.where === "down"))) return [yaw(world, order.target)];
  if (order.kind === "anchor") return anchorAnswer(world, order);
  if (order.kind === "pumps") {
    const me = ours(world);
    if (order.stop) { const n = stopPumps(world, me); enforce(world, me); return [stopPumpsWords(n, atQuarters(world, me))]; }
    // A side named (T131): one crew works each pair, so there are no starboard crews to take; he says so, and goes on in order.
    const shared = order.side ? `The ${order.side} guns have no crews of their own, sir: one crew works each pair. ` : "";
    const r = manPumps(world, me, order.men, order.side ? undefined : order.from);
    enforce(world, me);
    if (r.ok && r.from === "order" && r.short) offerMenFromGuns(world, r, { kind: "pumps", men: r.total, from: "guns" }, "men for the pumps from the guns");
    return [`${shared}${pumpsWords(r)}`];
  }
  if (order.kind === "hail-boat" && order.only) return hailedOnly(world, order);
  if (order.kind === "hail-boat") return order.strike ? summonAnswer(world, order.vessel) : hailBoatAnswer(world, order.vessel);
  if (order.kind === "repel-boarders") return [repelAnswer(world)];
  // "Send the people to the guns", and they are not at quarters: it is the drum he wants.
  if (order.kind === "man-guns" && order.from === "work" && !order.side && !atQuarters(world) && ours(world).cls.armament?.length) return quartersAnswer(world, beatToQuarters(world));
  if (order.kind === "man-guns") return [order.from === "work" ? menBackAnswer(world, order.side) : order.from === "crews" ? crewsAnswer(world, order.side) : manGunsAnswer(world, order.from)];
  if (order.kind === "storm") return stormAnswer(world, order);
  if (order.kind === "boat-gun") return [boatGunAnswer(world, order)];
  if (order.kind === "withdraw") return withdrawAnswer(world);
  if (order.kind === "discretion") return [giveDiscretion(world)];
  // A cheer is the nerve's rally only under --nerve at quarters; else the disguise's cheer, as to a friend (T147).
  if (order.kind === "rally" && order.how === "cheer" && !(world.nerve && ours(world).quarters)) return [orderDisguise(world, { kind: "disguise", how: "wave" })];
  if (order.kind === "rally") return [orderRally(world, order)];
  if (order.kind === "disguise" && order.how === "hail-french" && world.patrol) return [nightHail(world)];
  if (order.kind === "disguise" && order.how === "hail-french" && world.nightFleet) return [hailAnswer(world)];
  if (order.kind === "disguise") return [orderDisguise(world, order)];
  if (order.kind === "sweeps" && order.turn !== undefined && (order.turn !== "about" || ours(world).crew.moored)) return turnHead(world, order.turn);
  if (order.kind === "sweeps" && ours(world).crew.moored && order.course && order.run === undefined) return turnHead(world, resolveCourse(world, order.course));
  if (order.kind === "sweeps" && (order.turn === "about" || order.run !== undefined || order.course)) {
    const said = movedAnswer(world, moveBySweeps(world, order, order.course ? resolveCourse(world, order.course) : null));
    return [said.master, ...(said.lieutenant ? [spoken("first-lieutenant", said.lieutenant)] : [])];
  }
  // Hold water, said to the men: what was in hand of a course or a distance is ended with it.
  if (order.kind === "sweeps" && order.work === "stop") { issueOrder(world, { kind: "sweeps", work: "stop" }); return [ours(world).sweeps?.said?.master ?? orderSweeps(world, ours(world), "stop").master]; }
  if (order.kind === "sweeps" && order.to) return pullUp(world);
  if (order.kind === "sweeps") {
    const me = ours(world), said = orderSweeps(world, me, order.work), sails = order.alone && Object.values(me.ship.sails).some(isSet) && !!me.cls.presets["bare poles"];
    enforce(world, me);
    // By them alone: the sail comes off her, and nobody makes any for a speed.
    if (sails) issueOrder(world, { kind: "make-sail", preset: "bare poles" });
    return [sails ? `${said.master} I'll have the sail off her.` : said.master, ...(said.lieutenant ? [spoken("first-lieutenant", said.lieutenant)] : [])];
  }
  return trimAnswer(world, order);
}

/** What the master says to "pull her up to the line" when she is not to be, and what would serve. */
const NOT_PULLED: Record<NotPulled, string> = {
  none: "There's no line of marks here to pull her up to, sir.",
  outside: "The pilot's line is inside the sands, sir: we must be in by the entry first. (make for the entry)",
  aground: "She's fast on the sand, sir: she must be got off before she'll go anywhere. (what would you advise?)",
  inward: "The pilot cons her on to the line as we go in, sir: steer as he gives it, and she'll come to it. (what course?)",
  "at-anchor": "She must be off the ground first, sir. (weigh anchor; then pull her up to the line)",
  sail: "It's under the sweeps alone that we pull her up to it, sir, and she has sail on her. (take in all sail)",
  "no-marks": "I can't see the marks, sir, nor any light to know the line by. (steer as the pilot gives it)",
  up: "She's well up to the line already, sir: there's room for her to pay off when you set sail. (set the topsails)",
  "no-wind": "There's not wind enough across the channel to set her off it, sir: she may go out from where she lies. (steer north by west)",
};

/** "Pull her up to the line" (to-the-line.ts): a yes to his question, if it stands; else the sweeps got out for it if they are not. */
function pullUp(world: World): string[] {
  const q = world.officers.inquiry, me = ours(world), asked = q?.kind === "line-first" ? q.orders ?? [] : null;
  if (asked && q!.facts.far) { world.officers.inquiry = null; return bringOver(world, asked); }
  const why = whyNotPulled(world);
  if (why) return [NOT_PULLED[why].replace("north by west", compassWords(norm360((world.channel?.line ?? 0) + 180)))];
  if (asked) world.officers.inquiry = null;
  const got = sweepsOut(me) ? null : orderSweeps(world, me, "out");
  enforce(world, me);
  if (!sweepsOut(me)) return [got!.master, ...(got!.lieutenant ? [spoken("first-lieutenant", got!.lieutenant)] : [])];
  const far = farUp(world);
  pullToTheLine(world, asked ?? []);
  return [`${got ? `${got.master} ` : "Aye aye, sir. "}${far ? `She lies ${yardsSaid(yardsOff(far.off))} to the ${far.side} of it, with the bank on that side ahead of her: I'll bring her over to it` : "I'll pull her up to it"} under the sweeps${asked?.length ? ", and set the sail as soon as she's there" : ""}.`, ...(got?.lieutenant ? [spoken("first-lieutenant", got.lieutenant)] : [])];
}

/** Yes to his bringing her over to the line from too far to windward of it: weighed first, if it was of the weighing that he asked, and the sweeps got out if they are not. */
export function bringOver(world: World, orders: OrderSpec[]): string[] {
  const me = ours(world), weigh = orders.find((x) => x.kind === "anchor"), rest = orders.filter((x) => x !== weigh);
  const lines = weigh?.kind === "anchor" ? carryOutDeck(world, weigh.deck) : [], got = sweepsOut(me) ? null : orderSweeps(world, me, "out");
  enforce(world, me);
  if (!sweepsOut(me)) return [...lines, spoken("master", got!.master), ...(got!.lieutenant ? [spoken("first-lieutenant", got!.lieutenant)] : [])];
  pullToTheLine(world, rest);
  const sail = rest.some((x) => x.kind !== "steer");
  return [...lines, spoken("master", `${got ? got.master : "Aye aye, sir."} I'll bring her over to it under the sweeps${weigh ? " as soon as the anchor's up" : ""}${sail ? ", and set the sail as soon as she's there" : ", and then take her out"}.`), ...(got?.lieutenant ? [spoken("first-lieutenant", got.lieutenant)] : [])];
}

/** "Turn her head out": the sweeps got out for it if they are not, and the course held at her anchor. */
function turnHead(world: World, to: number | "out" | "about"): string[] {
  const me = ours(world), heading = to === "out" ? norm360((world.channel?.line ?? me.ship.heading) + 180) : to === "about" ? Math.round(norm360(me.ship.heading + 180)) % 360 : to;
  // Rowed and not at anchor, she is turned where she lies and held there (T271).
  if (!me.crew.moored && underSweeps(me) && !me.ship.aground) { const o = issueOrder(world, { kind: "steer", heading, sweeps: "turn" }); return [o.spec.kind === "steer" ? rowedAnswer(world, o.spec) : "Aye aye, sir."]; }
  if (!me.crew.moored) return [`It's at anchor that the sweeps turn her head, sir. Under way, she wants a course. (steer ${courseWords(heading)})`];
  issueOrder(world, { kind: "sweeps", work: "out", turn: heading });
  const said = me.sweeps?.said;
  return [`${said?.master ?? "Aye aye, sir."} I'll bring her head round to ${courseWords(heading)}, and hold it there.`, ...(said?.lieutenant ? [spoken("first-lieutenant", said.lieutenant)] : [])];
}

/**
 * "Which ship?" (T82: said to the master's raking warning): the officer whose question stands names the vessel it is
 * about; else the officer who last spoke of a vessel, in the last five minutes, names her. Else none was spoken of.
 */
export function whichAnswer(world: World): string {
  const named = (id: unknown) => (typeof id === "string" && world.ships.some((v) => v.id === id && !isOurs(world, v)) ? the(trackedVessel(world, id)?.name ?? id) : null);
  const inq = world.officers.inquiry, asked = inq ? named(inq.matter) ?? named(inq.proposal && "target" in inq.proposal ? inq.proposal.target : undefined) : null;
  if (inq && asked) return spokenAll(inq.role, [`${capital(asked)}, sir.`])[0]!;
  // Else the latest matter an officer raised about a vessel, in the last five minutes (matterOf: "kind|vessel").
  const last = Object.entries(world.officers.memory).filter(([k, r]) => r.at >= world.t - WHICH_WITHIN && named(k.split("|")[1]))
    .sort((a, b) => b[1].at - a[1].at)[0];
  if (last) return spokenAll(specOf(last[1].kind).role, [`${capital(named(last[0].split("|")[1])!)}, sir.`])[0]!;
  return spokenAll("officer-of-the-watch", ["No vessel has been spoken of, sir."])[0]!;
}
/** "Which ship?" asks after a vessel spoken of this lately (s). */
const the = (n: string) => (/^the /i.test(n) ? n : `the ${n}`);
const WHICH_WITHIN = 300;

/** "What sail is set?" (T82): the plan she is under, and the one the hands are making if it differs. */
export function ourSailAnswer(world: World): string {
  const me = ours(world), now = sailsSet(world), making = me.crew.sails.target;
  const under = /^\d/.test(now) ? `She has ${now}, sir.` : `She's under ${now}, sir.`;
  return making && making !== presetSet(me.ship, me.cls) ? `${under} The hands are making ${making}.` : under;
}

/** "Prepare to repel boarders" (T82, repel.ts): the people to the side with pikes and cutlasses, the marines with them. */
function repelAnswer(world: World): string {
  const me = ours(world);
  if (me.repelling) return "The people are mustered to repel boarders, sir.";
  issueOrder(world, { kind: "repel-boarders" });
  const marines = billFor(me.cls).groups.some((g) => g.kind === "marines") ? ", and the marines with them" : "";
  return `Repel boarders, aye aye, sir! Pikes and cutlasses to the side${marines}.`;
}

/**
 * "Send the marines to man the guns", "put the sail trimmers on the guns" (T82): his leave to make up the crews from them
 * as well as from the hands to spare; at quarters he does it at once and says how the guns stand.
 */
/**
 * "Man the larboard guns with every crew", "shift them to the starboard guns", "man both sides" (T96 item 4): every crew to
 * one side's guns, the other side's left as they stand; or to their own pairs again.
 */
function crewsAnswer(world: World, side?: GunSide): string {
  const me = ours(world);
  if (!me.cls.armament?.length) return "We have no guns, sir.";
  if (!atQuarters(world, me)) return "We're not at quarters, sir: the crews go to their guns when the drum beats.";
  const was = gunsOf(me).manned;
  if (!side) {
    if (!was) return "Every crew is at its own pair of guns, sir: each crew works both guns of its pair.";
    manSide(world, undefined);
    return "Every crew to its own pair of guns, aye aye, sir: each crew works both guns of its pair.";
  }
  if (was === side) return `Every crew is at the ${side} guns already, sir.`;
  manSide(world, side);
  const other = side === "larboard" ? "starboard" : "larboard";
  return `${was ? "Shift every crew" : "Every crew"} to the ${side} guns, aye aye, sir. The ${other} guns are left as they stand.`;
}

/** The work a party recalled was at, as the first lieutenant names it. */
function workNamed(id: string): string {
  if (id.startsWith("fish:")) return `fishing the ${sectionName(id.slice(5))}`;
  if (id === "fother") return "fothering the leak";
  if (id === "rigging") return "lent the boatswain";
  return "lent the sailmaker";
}

/**
 * "Send men back to the guns", "shift work crews back to the starboard guns" (T96 item 4): the first lieutenant recalls
 * the work parties till the crews have their men (recall.ts), and says what work now stands.
 */
function menBackAnswer(world: World, side?: GunSide): string {
  const me = ours(world);
  if (!me.cls.armament?.length) return "We have no guns, sir.";
  const r = recallToGuns(world, me, side), crews = side ? `the ${side} guns' crews` : "the guns' crews", ashore = !!partyOf(me, RAID_HANDS);
  if (!r.ok) {
    if (r.why === "not at quarters") return "We're not at quarters, sir: every man goes to his gun when the drum beats.";
    if (r.why === "manned") return `${capital(crews)} have their men, sir.`;
    const pumps = partyOf(me, "pumps");
    if (!pumps && ashore) return `There's nobody at work to send back, sir: ${crews} are short of the men who are gone with the party.`;
    return pumps ? `There's nobody at work but the pumps, sir: secure the pumps and their men go back to the guns.` : `There's nobody at work to send back, sir: ${crews} are short of the men we've lost.`;
  }
  const what = r.parties.map(workNamed);
  const list = what.length > 1 ? `${what.slice(0, -1).join(", ")} and ${what.at(-1)}` : what[0]!;
  const stands = r.parties.some((p) => p.startsWith("fish:") || p === "fother") ? " That work stands till you order it again." : "";
  const left = r.short ? ` ${capital(countWords(r.short))} ${r.short === 1 ? "crew is" : "crews are"} still short of the men ${ashore ? "who are gone with the party" : "we've lost"}.` : ` ${capital(crews)} have their men.`;
  return `Aye aye, sir: the ${countWords(r.men)} men ${list} back to the guns.${stands}${left}`;
}

function manGunsAnswer(world: World, from: GunHandsFrom): string {
  const me = ours(world);
  if (!me.cls.armament?.length) return "We have no guns, sir.";
  const marines = billFor(me.cls).groups.some((g) => g.kind === "marines");
  if (from === "marines" && !marines) return "We carry no marines, sir.";
  const take: GunHandsFrom = marines ? from : "trimmers";
  manGunsFrom(me, take);
  enforce(world, me);
  const who = take === "marines" ? "the marines" : take === "trimmers" ? "the sail trimmers" : "the marines and the sail trimmers";
  if (!atQuarters(world, me)) return `Aye aye, sir: at quarters I'll make up any crew too few to work its guns from ${who}.`;
  const st = gunsOf(me), silent = st.silent?.length ?? 0, sails = partyOf(me, GUN_CREWS)?.from["sail-trimmers"] ?? 0;
  const slower = sails > 0 ? ` ${capital(countWords(sails))} men from the sails: she'll be slower handled.` : "";
  if (silent) return `Aye aye, sir: ${who} to the guns.${slower} ${capital(countWords(silent))} ${silent === 1 ? "crew" : "crews"} still can't work ${silent === 1 ? "its gun" : "their guns"}.`;
  if (st.madeUp) return `Aye aye, sir: ${who} to the guns. Every gun can be worked.${slower}`;
  return `Aye aye, sir: every crew has its men, and I'll make them up from ${who} as they fall.`;
}

/**
 * "Fother the leak", "fish the mainmast" (the-convoy-orders.md, 7): the first lieutenant sends the men; the
 * rest ("plug the shot holes", "repair the rigging") is answered by whoever's work it is.
 */
function repairDeckAnswer(world: World, order: Extract<DeckIntent, { kind: "repair" }>): string[] {
  const me = ours(world);
  // The rigging and the sails are answered, unless hands are named for them (ticket T7).
  if (order.what !== "leak" && order.what !== "mast" && !((order.what === "rigging" || order.what === "sails") && order.men !== undefined)) return repairAnswer(world, order);
  if (order.what === "mast" && !order.section) return repairAnswer(world, order);
  const r = orderRepair(world, me, order);
  enforce(world, me);
  // Nothing to fother: the carpenter says how the holes stand.
  if (!r.ok && r.why === "nothing") return repairAnswer(world, { what: "holes" });
  // Too few hands to spare and sail trimmers (T131): he asks before taking the men from the guns; yes is the order from them.
  if (!r.ok && r.why === "short") offerMenFromGuns(world, { short: r.short, pairs: r.pairs, madeUp: r.madeUp, trimmers: 0 }, { ...order, from: "guns" }, `men for the ${order.what} from the guns`);
  return [repairWords(r, order)];
}

/** "Save the wreck", "cut away the wreck" (the-convoy-orders.md, 12): the first lieutenant, for the boatswain. */
function wreckAnswer(world: World, how: "save" | "cut"): string {
  const r = orderWreck(world, ours(world), how);
  enforce(world, ours(world));
  if (!r.ok) return r.why === "no wreck" ? "There's no wreck over the side, sir." : "There's nobody left to take, sir.";
  const mins = Math.max(1, Math.round(r.seconds / 60));
  if (r.how === "save") return `Save the wreck, aye aye, sir: the boatswain will get the spars and sails aboard. It'll be ${mins >= 60 ? `${mins === 60 ? "an hour" : "an hour and a half"}` : `${mins} minutes`}, and it drags alongside the while.`;
  return `${countWords(r.men).charAt(0).toUpperCase()}${countWords(r.men).slice(1)} more hands to the wreck, aye aye, sir: it'll be cut away in ${mins === 1 ? "a minute" : `${mins} minutes`}.`;
}

/** "Fire a gun to leeward" (the-convoy-orders.md, 6): the first lieutenant has the gunner see to it. */
function signalGunAnswer(world: World, to: GunTo): string {
  const r = fireSignalGun(world, to);
  if (r.ok) return `A gun to ${to}, aye aye, sir: ${r.seconds >= 60 ? "the gunner will have one primed with powder only and fired in a minute" : "powder only, and fire"}.`;
  switch (r.why) {
    case "no guns": return "We've no gun to fire, sir.";
    case "no powder": return "We've no powder left, sir.";
    case "one already": return "There's a gun to be fired already, sir.";
  }
}

/** The signal midshipman's lines for each ruse against the private signal (the-private-signal.md, PS3). */
const RUSE_SAYS: Record<Exclude<Ruse, "gun">, string[]> = {
  wrong: [
    "Aye aye, sir. Bend on anything, lads, and take your time about it. There: three flags, slow as a funeral, and none of them in her book. She'll be some while making that out.",
    "Wrong flags again, aye aye, sir, and slower this time. She'll think us the clumsiest signal party in the French navy.",
  ],
  foul: [
    "Aye aye, sir. The halyard's fouled at the block, sir: the hoist hangs half up and half down. That should puzzle her for a minute or two.",
    "Fouled again, aye aye, sir. A man's gone aloft to clear it, very slow and very busy.",
  ],
  muddle: [
    "Aye aye, sir: up, down, and up again the wrong way about. It looks like a muddled midshipman, sir, which is no lie.",
    "Another muddle, aye aye, sir: two flags up, one down, and an argument at the halyards for her to watch.",
  ],
};

/** "Gain time": a ruse against the private signal, answered by the signal midshipman. */
function stallAnswer(world: World, ruse?: Exclude<Ruse, "gun">): string[] {
  const before = world.convoy?.challenge?.ruses.length ?? 0;
  const r = gainTime(world, ruse);
  if (r.ok) {
    const used = world.convoy!.challenge!.ruses.filter((x) => x === r.ruse).length;
    const line = RUSE_SAYS[r.ruse as Exclude<Ruse, "gun">][Math.min(used, 2) - 1]!;
    // Seen through: he says so (the-convoy-orders.md, 2), and the time bought already stands.
    return [r.seen ? `${line} But she's seen through it, sir: her glasses are on us and she's not deceived. She'll not wait past the time she gave us.` : line];
  }
  switch (r.why) {
    case "no signal": return ["There's no signal to answer, sir."];
    case "known": return ["She has us already, sir: there's no more time to be had from her."];
    case "seen": return ["She's seen through us, sir: more flags will only tell her what we are the sooner."];
    case "no more": return [before ? "I doubt she'll swallow any more of it, sir: she'll take any more flags as her answer." : "There's no more time to be had, sir."];
  }
}

/** Hoist colours, or haul a nation's down (the-first-command.md, F): done at once, or said to be so already. */
function coloursAnswer(world: World, show: ColoursOrder, any = false): string {
  const us = ours(world), flying = colours(us);
  const wanted: Nation | null = show === "none" ? null : show === "own" ? nationOf(us) : show;
  const name = (n: Nation) => (n === nationOf(us) ? "Our colours" : `${NATION_NAMES[n]} colours`);
  if (show === "none") {
    if (flying === null) return "We're showing no colours, sir.";
    // Our own hauled down: in sight of an enemy that is to strike (playtest 2026-12-11), and he will not; out of
    // sight, they are taken in.
    if (flying === nationOf(us)) {
      // "Haul down the French colours" with our own flying: they are not ours to haul down this way.
      if (!any) return "We're not showing French colours, sir.";
      if (enemyInSight(world)) return "Haul down our colours, sir? With the enemy in sight they'll take it that we strike. I'll not do it without your plain order to surrender, and the game gives none.";
      showColours(us, "none");
      return "Our colours taken in, aye aye, sir.";
    }
    showColours(us, "none");
    return `${NATION_NAMES[flying]} colours hauled down, aye aye, sir.`;
  }
  if (flying === wanted) return `${name(wanted!)} are flying already, sir.`;
  showColours(us, show);
  return `${name(wanted!)}, aye aye, sir.`;
}

/**
 * A yard ordered aback, or all of them, with the wind abaft the beam: nothing would lie aback, so
 * no yard is braced. The master says so, with what would check her way (less sail, or coming to
 * the wind), and offers to round to.
 */
function nothingAback(world: World): string[] {
  return [offerRoundTo(world) ? `${ROLE_NAMES.master}: ${inquiryWords(world.officers.inquiry!, world)}` : NOTHING_ABACK];
}

/** The sails worked by hand: shiver, fill, back, or spill them all. */
function trimAnswer(world: World, order: Extract<DeckIntent, { kind: "trim-sail" }>): string[] {
  const busy = ours(world).crew.manoeuvre;
  if (busy) return [`Not now, sir: the yards are braced for ${MANOEUVRE_WORDS[busy.kind] ?? "the manoeuvre"}.`];
  if (order.work === "spill") {
    const r = spill(world);
    if (!r.ok) return [r.why === "nothing" ? "There's no sail set to spill, sir." : "The sails are spilled already, sir."];
    takeTheSail(world, TRIM_GROUPS);
    const running = r.clewed?.length ? " She's before the wind: the yards won't spill it, so clew up the square sails!" : "";
    return [`Spill the sails, aye aye, sir. Let go the sheets and round in the weather braces!${running}`];
  }
  if (order.work === "stop") {
    // With something close ahead there is no time to shorten sail first: he backs her as she is.
    const pressed = !order.atOnce && noTimeToShorten(world) && needsSailIn(world, ["main", "mizzen"]);
    const r = stop(world, !!order.atOnce || pressed);
    if (!r.ok) {
      if (r.why === "abaft") return nothingAback(world);
      return [r.why === "nothing" ? "There's no sail set to lay aback, sir." : "She is laid aback already, sir."];
    }
    takeTheSail(world, TRIM_GROUPS);
    // A brig has no mizzen: her main topsail alone is laid aback (T87).
    const after = hasMizzen(world) ? "Main and mizzen topsails aback" : "The main topsail aback";
    return [`Lay all aback${order.atOnce ? " at once" : ""}, aye aye, sir. ${after}, and spill the rest!`,
      ...(pressed ? [`${ROLE_NAMES.master}: No time to shorten sail, sir: all aback as she is!`] : abackWords(world, ["main", "mizzen"], r))];
  }
  const verb = order.work;
  if (verb === "back") {
    // A brig has no mizzen: "the topsails" are her main topsail alone (T90, as T87 for laying all aback).
    const groups = (order.groups as BackGroup[]).filter((g) => g !== "mizzen" || hasMizzen(world));
    if (!groups.length) return ["She has no mizzen, sir."];
    const name = groups.length > 1 ? `the ${list(groups)} topsails` : sailWord(world, groups[0]!);
    const pressed = !order.atOnce && noTimeToShorten(world) && needsSailIn(world, groups);
    const r = back(world, groups, !!order.atOnce || pressed);
    if (!r.ok && r.why === "abaft") return nothingAback(world);
    if (!r.ok) return [`${capital(name)} ${groups.length > 1 ? "are" : "is"} aback already, sir.`];
    takeTheSail(world, groups);
    return [`Back ${name}${order.atOnce ? " at once" : ""}, aye aye, sir.`,
      ...(pressed ? [`${ROLE_NAMES.master}: No time to shorten sail, sir: aback as she is!`] : abackWords(world, groups, r))];
  }
  if (!order.groups) {
    const shivered = SHIVER_GROUPS.filter((g) => isSpilled(ours(world).ship, g));
    const r = fillAll(world);
    if (!r.ok) return ["Every sail is drawing, sir."];
    takeTheSail(world, []);
    if (r.groups!.length === TRIM_GROUPS.length || (r.groups!.some((g) => !SHIVER_GROUPS.includes(g as ShiverGroup)) || r.set!.length)) {
      return [`Fill the sails, aye aye, sir.${r.set!.length ? " Sheet home and hoist away!" : ""}`];
    }
    return [`Fill ${list(shivered.map((g) => sailWord(world, g)))}, aye aye, sir.`];
  }
  if (order.groups.length > 1) {
    // The topsails: each that is not so already. (Not `some`: every one must be tried.)
    const done = order.groups.filter((x) => shiver(world, x, verb === "shiver").ok);
    if (!done.length) return [`The topsails are ${verb === "shiver" ? "shivering" : "drawing"} already, sir.`];
    takeTheSail(world, order.groups);
    return [`${capital(verb)} the topsails, aye aye, sir.`];
  }
  const g = order.groups[0]!, name = sailWord(world, g);
  const r = shiver(world, g, verb === "shiver");
  if (!r.ok) return [`${capital(name)} is ${verb === "shiver" ? "shivering" : "drawing"} already, sir.`];
  takeTheSail(world, [g]);
  // The spanker is brailed up, as the master names it when he asks for it (T87).
  return [`${verb === "shiver" && g === "spanker" ? "Brail up" : capital(verb)} ${name}, aye aye, sir.`];
}

// ---- Signals to the prizes (signalling-prizes.md, PS3 and PS6) ----

const SIGNAL_NUMBER_WORDS: Record<string, string> = { "heave-to": "ninety-two", close: "one hundred and two", follow: "eighty-eight", course: "eighty-seven", port: "seventy-six", "keep-from": "our private signal to keep her distance", tow: "our private signal to take a vessel in tow" };
const QUARTER_WORDS = ["north", "east", "south", "west"];
const quarterWords = (deg: number) => QUARTER_WORDS[Math.round(norm360(deg) / 90) % 4]!;
const milesWords = (n: number) => (Number.isInteger(n) ? countWords(n) : String(n));

/** How the signal midshipman names the vessel a signal is about. */
function denoteWords(world: World, id: string): string {
  const us = ours(world), o = world.ships.find((x) => x.id === id);
  return !o ? "the vessel" : o === us ? "our answering pendant for ourselves" : o.prize ? `the ${possessive(o.ship.name)} pendant` : `the ${quarterWords(bearingTo(us.ship, o.ship))} quarter flag for the ${o.ship.name}, as she bears from us`;
}

/**
 * The signal midshipman makes a signal to prizes of ours, and says what he hoists: her pendant (the captain
 * never needs its number) or the Rendezvous flag for all, then each step's flags. A course goes to the
 * nearest of the 32 points, and he says so when it is not the course given.
 */
function prizeSignalAnswer(world: World, to: string[] | "prizes", given: PrizeStep[]): string[] {
  const us = ours(world);
  let note = "";
  const steps = given.map((s): PrizeStep => {
    if (s.kind === "keep-from" && s.vessel === "us") return { ...s, vessel: us.id };
    if (s.kind !== "course") return s;
    const point = norm360(Math.round(s.heading / POINT) * POINT);
    if (Math.abs(norm180(point - s.heading)) > 0.5) note = `${compassName(point)} is the nearest point, sir. `;
    return { ...s, heading: point };
  });
  // A boat of ours away (T38): hailed within a cable, else her pendant over the steps' flags.
  if (to !== "prizes" && to.length === 1 && ours(world).cls.boats?.some((b) => b.id === to[0])) return boatSignalAnswer(world, to[0]!, steps, note);
  // One prize within hail (T174, item 2): hailed by the officer of the watch, the first lieutenant saying so.
  if (to !== "prizes" && to.length === 1 && hailPrize(world, to[0]!, steps)) {
    const name = world.ships.find((v) => v.id === to[0])!.ship.name;
    return [`${ROLE_NAMES["first-lieutenant"]}: Hailing the ${name}, sir.`, `${ROLE_NAMES["officer-of-the-watch"]}: “${name} ahoy! ${steps.map((s) => hailWords(world, s, true)).join(" ")}” She answers the hail, sir.`];
  }
  const r = signalPrizes(world, to === "prizes" ? "all" : to, steps);
  if (!r.ok) {
    // A struck vessel with no prize crew of ours (T174, item 3): there is no one in her to read our flags.
    const struck = to !== "prizes" && to.length === 1 && world.convoy?.vessels.find((x) => x.id === to[0])?.state === "struck";
    if (struck) return [`The ${world.ships.find((v) => v.id === to[0])?.ship.name ?? "vessel"} has no prize crew in her, sir: there is no one to answer our signal.`];
    if (r.why === "no prizes") return ["We have no prizes to signal, sir."];
    if (r.why === "sent in") return [`The ${r.name ?? "prize"} is gone, sir: she's bound in for port.`];
    if (r.why === "cannot") return ["A prize has no signal for that, sir: lying by a vessel is for our boats."];
    return [`The ${r.name ?? "vessel"} is not one of our prizes, sir: she has no orders of ours to read a signal by.`];
  }
  const whom = to === "prizes" ? "the Rendezvous flag, for all our prizes" : r.to.length === 1 ? `the ${possessive(r.to[0]!.ship.name)} pendant` : "their pendants";
  const last = steps.at(-1);
  const end = last?.kind === "course" ? " She'll heave to at the end of it by her orders." : "";
  return [`${note}Aye aye, sir: ${whom}, and ${stepWords(world, steps)}.${end}`];
}

/** A signal's steps as the signal midshipman names its flags: "ninety-two, heave to". `boat`: a boat's course has no miles (T38). */
function stepWords(world: World, steps: readonly PrizeStep[], boat = false): string {
  return steps.map((s) => {
    switch (s.kind) {
      case "annul": return "the annul";
      case "heave-to": return "ninety-two, heave to";
      case "close": return "one hundred and two, close";
      case "follow": return "eighty-eight, keep in my wake";
      // A boat's distance, when one is given, is in cables (T155); a prize's in miles, three if none is given.
      case "course": return `eighty-seven with the ${quarterWords(s.heading)} quarter flag, the course ${compassName(s.heading)}${boat ? (s.miles === undefined ? "" : `, and ${boatDistanceFlags(s.miles)}`) : `, and ${milesWords(s.miles ?? COURSE_MILES)} under the number pendant for the miles`}`;
      case "port": return `seventy-six with the number for ${s.port ?? DEFAULT_PORT}`;
      case "keep-from": return `${SIGNAL_NUMBER_WORDS["keep-from"]}, ${denoteWords(world, s.vessel)}, and ${milesWords(s.miles ?? KEEP_MILES)} under the number pendant`;
      case "tow": return `${SIGNAL_NUMBER_WORDS.tow}, ${denoteWords(world, s.vessel)}`;
      case "lie-by": return `eighty-one, lie by the vessel indicated, ${denoteWords(world, s.vessel)}`;
    }
  }).join("; then ");
}

/** A boat's distance under the number pendant (T155): "six under the number pendant for the cables", or miles from a mile. */
function boatDistanceFlags(miles: number): string {
  const cables = Math.round(miles * 10);
  return cables < 10 || cables % 10 ? `${countWords(cables)} under the number pendant for the cables` : `${countWords(cables / 10)} under the number pendant for the miles`;
}

/** What the officer of the watch hails a boat of ours, for each step: "Heave to!" */
function hailWords(world: World, s: PrizeStep, prize = false): string {
  switch (s.kind) {
    case "heave-to": return "Heave to!";
    case "course":
      if (prize) return `Steer ${courseWords(s.heading)} ${milesWords(s.miles ?? COURSE_MILES)} miles!`;
      return s.miles === undefined ? `Steer ${courseWords(s.heading)}!` : `Pull ${courseWords(s.heading)} ${boatDistanceWords(s.miles)}, and lie on your oars!`;
    case "port": return `Make for ${s.port ?? DEFAULT_PORT}!`;
    case "tow": return `Take the ${world.ships.find((v) => v.id === s.vessel)?.ship.name ?? "vessel"} in tow!`;
    case "close": return "Come alongside!";
    case "follow": return "Keep in our wake!";
    case "keep-from": {
      const o = world.ships.find((v) => v.id === s.vessel), miles = s.miles ?? 1;
      return `Keep ${miles === 1 ? "a mile" : `${milesWords(miles)} miles`} clear of ${!o || o === ours(world) ? "us" : `the ${o.ship.name}`}!`;
    }
    case "annul": return "Belay that! Carry on as you were!";
    case "lie-by": return `Lie by the ${world.ships.find((v) => v.id === s.vessel)?.ship.name ?? "vessel"}, a cable off, and wait!`;
    default: return "";
  }
}

/** A signal to a boat of ours away (T38): hailed within a cable, else hoisted; or why it cannot be made. */
function boatSignalAnswer(world: World, id: string, steps: PrizeStep[], note: string): string[] {
  const name = boatName(ours(world).cls, id);
  // A boat carries out the first step. A course with no distance she steers until told otherwise; with one (T155), she
  // runs it and lies on her oars at the end.
  const given: PrizeStep[] = [steps[0]!];
  // Alongside on her rope, sent to lie by a vessel (T155): she casts off and goes, as she would to a prize.
  const lie = given[0]!;
  if (lie.kind === "lie-by" && ropeOf(ours(world), id) && !boatOfficerOf(boatVessel(world, id))) {
    const away = sendToLieBy(world, lie.vessel, id);
    const her = world.ships.find((v) => v.id === lie.vessel)?.ship.name ?? "vessel";
    if (away.ok) return [`${ROLE_NAMES["first-lieutenant"]}: Aye aye, sir: the ${name} will lie by the ${her}, a cable off her on our side, and board her if she strikes.`];
  }
  // Sent to lie by a vessel with no prize crew left in her (T155, item 4): the signal is made, and the first lieutenant
  // offers to recall her for more men.
  const left = boatOfficerOf(boatVessel(world, id)), empty = lie.kind === "lie-by" && !!left && (left.men ?? 1) <= 0;
  const r = signalBoat(world, id, given);
  if (r.ok && empty && offerRecall(world, id, "no-men")) return [...boatSignalWords(world, name, given, r.hailed, note), `${ROLE_NAMES["first-lieutenant"]}: ${inquiryWords(world.officers.inquiry!, world)}`];
  if (!r.ok) {
    switch (r.why) {
      case "not away": return [`The ${name}'s not away, sir.`];
      case "on the rope": return [`The ${name}'s alongside, sir.`];
      case "in tow": return [`There's nobody in the ${name} to read a signal, sir: she's in tow astern, and her people are all prize crews.`];
      case "cannot": return [`A boat has no signal for that, sir: the ${name} can be signalled to heave to, steer a course, close us, follow us, keep her distance, lie by a vessel, or the annul.`];
    }
  }
  return boatSignalWords(world, name, given, r.hailed, note);
}

/** A signal to our boat made: hailed within a cable, the first lieutenant saying so (T155, item 5); else her flags. */
function boatSignalWords(world: World, name: string, given: PrizeStep[], hailed: boolean, note: string): string[] {
  if (hailed) return [`${ROLE_NAMES["first-lieutenant"]}: Hailing the ${name}, sir.`, `${ROLE_NAMES["officer-of-the-watch"]}: “${capital(name)} ahoy! ${given.map((s) => hailWords(world, s)).join(" ")}” She answers the hail, sir.`];
  const first = given[0]!;
  const end = first.kind === "course" && first.miles !== undefined ? " She'll lie on her oars at the end of it."
    : first.kind === "lie-by" ? " She'll lie a cable off her on our side, and board her if she strikes."
    : first.kind === "follow" ? " She'll keep a cable or two astern of us." : "";
  return [`${note}Aye aye, sir: the ${possessive(name)} pendant, and ${stepWords(world, given, true)}.${end}`];
}


/** The first lieutenant's answer to shifting the chase guns (chasers.md, model 7). */
/** Darken ship or show lights (night-and-boats.md, model 4): the first lieutenant sees every light out, or lit. */
function lightsAnswer(world: World, on: boolean): string {
  const me = ours(world);
  if (showsLights(me) === on) return on ? "Our lights are showing, sir." : `The ship is darkened, sir${sternLanterns(world) ? ", but for the two lanterns over the stern that the boats are to find us by" : ""}.`;
  me.lights = on ? "shown" : "darkened";
  if (on && world.patrol) answerInLights(world); // to her challenge, a light like any other
  return on ? "Show lights, aye aye, sir." : "Darken ship, aye aye, sir: every light out, and the binnacle screened.";
}

/** The surf the swell will make on the beach, as the first lieutenant judges it from the ship (NB18); "" if little. */
function surfWarning(world: World): string {
  // Risked on his officers' word of it (T178 part 2): said already.
  if (world.service?.risked) return "";
  const sea = world.sea.waveHeight;
  if (sea > SURF_MOST) return " There's a heavy swell running in, sir: too much surf on the beach to land, I fear, until it goes down.";
  if (sea >= SURF_RUN) return " There's some surf on the beach, sir: he'll run her in stern-first.";
  return "";
}

const upper = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** When the boat's officer looks to be back (NB15): ", and looks to be back by half past ten in the evening". */
const backBy = (due: number | undefined) => (due === undefined ? "" : `, and looks to be back by ${aboutTimeWords(due)}`);

/**
 * "Wait for it", of the light on the shore: the order is kept, and carried out when it shows (T247), with the boat got ready against it. Where she cannot be
 * got ready, he says only that he waits, and the captain gives the order again.
 */
export function waitForLight(world: World, order: Extract<DeckIntent, { kind: "land" | "take-off" }>): string {
  const me = ours(world), aye = "Aye aye, sir: we'll wait for their light.";
  const boat = boatMeant(world, order), party = partyFor(world, order.kind, order.party);
  giveUp(world, boat, "ashore");
  const place = party && placeFor(world, order.place, order.kind === "take-off" ? party : undefined);
  if (!party || !place || party.ferried) return aye;
  const keep = () => setLandAfter(me.boats, { boat, how: order.kind, party: party.id, place: place.id, light: true, at: world.t });
  const name = boatName(me.cls, boat), go = order.kind === "land" ? `${upper(party.name)} will go in the ${name} as soon as it shows.` : `The ${name} will go in for them as soon as it shows.`;
  const work = me.boats.work;
  if (work?.kind === "hoist-out" && work.boat === boat && me.boats.towOut !== boat && me.boats.sendTo?.boat !== boat) { keep(); return `${aye} ${go}`; }
  if (!work && aboard(me.boats.boats[boat])) {
    if (!hoistOut(world, boat, placeAtRope(world, boat)).ok) return aye;
    keep();
    return `${aye} I'll have the ${name} out against it. ${go}${waitsForWay(world)}`;
  }
  if (!ropeOf(me, boat) || boatVessel(world, boat)?.officer) return aye;
  keep();
  return `${aye} ${go}`;
}

/**
 * Land people on a beach or take them off (night-and-boats.md, model 7): the first lieutenant sends the boat on the
 * boat rope with her officer, or says why not. The boat is the one he named, or the one for the work (`boatMeant`).
 */
function landAnswer(world: World, how: "land" | "take-off", boatId: string, partyWords?: string, placeWords?: string, without?: boolean, four?: boolean): string {
  const cls = ours(world).cls, name = boatName(cls, boatId), places = world.shorePlaces ?? [];
  if (!places.length) return how === "land" ? "There's nowhere here to land them, sir." : "There's nobody ashore here to take off, sir.";
  const party = partyFor(world, how, partyWords), sits = party && seatedIn(world);
  const back = broughtBack(world, boatId);
  if (back && (how === "land" || party?.ferried)) {
    setLandAfter(ours(world).boats, { boat: boatId, how: "land", party: back.party, place: back.place });
    if (how === "take-off") { tellToGo(world, boatId); party!.ferried!.stays = boatId; }
    return `The ${name}'s coming back to us with ${world.shoreParties!.find((p) => p.id === back.party)!.name} in her, sir, as you ordered. She'll go in again with them as soon as she has been alongside${how === "take-off" ? ", and wait there for the soldiers" : ""}.`;
  }
  if (!party && how === "land" && soldiersOf(world)) return nobodyToLand(world, boatId);
  if (sits && sits.party.id === party.id && sits.boat !== boatId && how === "land") return `The ${numberWords(party.count)} are in the ${boatName(cls, sits.boat)}, sir, and go in her.${sits.sent ? "" : ` (send the ${boatName(cls, sits.boat)} ashore)`}`;
  // They are getting into her for it already: how many, and how long yet, and never that she is away ("The cutter's away already", of a boat alongside: the user's play, 2026-12-29).
  if (sits?.sent && sits.boat === boatId && how === "land") return `She's alongside yet, sir. ${seatedWords(world, sits)}${backWords(world, boatId)}`;
  if (!party) return how === "land" ? "We've nobody aboard to land, sir." : "We've nobody ashore to take off, sir.";
  if (tideTooLate(world)) return tideShutWords(world);
  const place = placeFor(world, placeWords, how === "take-off" ? party : undefined);
  if (party.ferried && place) return ferryAnswer(world, party, place, boatId, without, four);
  if (!place) return `I know of no landing place by that name, sir: there's ${places.map((p) => p.name).join(", ")}.`;
  const officer = boatOfficerName(cls, boatId), me = ours(world);
  // Being hoisted out (NB16, T89 item 5): kept, and carried out when she is manned, as possession is.
  if (me.boats.work?.kind === "hoist-out" && me.boats.work.boat === boatId && me.boats.towOut !== boatId && me.boats.sendTo?.boat !== boatId) {
    setLandAfter(me.boats, { boat: boatId, how, party: party.id, place: place.id });
    return how === "land"
      ? `Land ${party.name} at ${place.name}, aye aye, sir. ${upper(officer)} will take them in as soon as she's manned.${surfWarning(world)}`
      : `Take off ${party.name} from ${place.name}, aye aye, sir. ${upper(officer)} will go for them as soon as she's manned.${surfWarning(world)}`;
  }
  if (how === "land" && soldiersOf(world)?.ferried?.sides?.[boatId] && party.kind === "passengers") return fourNext(world, party, place, boatId);
  const r = sendToLand(world, how, boatId, party.id, place.id);
  if (r.ok) {
    dropLandAfter(me.boats, boatId); // ordered in now, and no longer when the light shows
    const goes = seatedIn(world, boatId), into = goes && party.kind === "passengers" ? goes.left > 0 ? ` ${goes.in ? `${upper(numberWords(goes.in))} of the ${numberWords(party.count)} ${goes.in === 1 ? "is" : "are"} in her, and the rest are going down with their boxes` : `The ${numberWords(party.count)} are going down into her with their boxes`}: she'll shove off at about ${aboutTimeWords(world.t + goes.left)}.` : ` The ${numberWords(party.count)} are in her, and she's shoving off now.` : "";
    const aye = how === "land"
      ? `Land ${party.name} at ${place.name}, aye aye, sir.${into} ${upper(officer)} will take them in with muffled oars${backBy(r.due)}.`
      : `Take off ${party.name} from ${place.name}, aye aye, sir. ${upper(officer)} will bring them off${backBy(r.due)}.`;
    if (party.kind === "passengers" && how === "land" && tooLateForFour(world, boatId, party.count, goes?.left ?? 0)) {
      // Told of the water already, he is told only what her officer will do (beach-water.ts).
      const told = world.channel?.waterTold === "told";
      world.channel!.waterTold = "told";
      return `${aye.replace(backBy(r.due), "")}${told ? "" : " But the water's leaving that beach, sir."} If ${officer} finds too little ${told ? "water" : "of it"} to land them and come off again, he'll bring them back.`;
    }
    return `${aye}${surfWarning(world)}`;
  }
  // Away for the soldiers, or with them getting out of her: the four go in with her next trip, and she waits there for a load (before-light.ts).
  if ((r.why === "away" || r.why === "not alongside") && toldToGo(world, boatId) && party.kind === "passengers" && how === "land") return fourNext(world, party, place, boatId);
  // On the booms with no other work at the boats: hoisted out, and the order kept until she is manned, as possession
  // hoists her out first (the agent's UAT, 2026-12-19: refused "she must be hoisted out first", and nothing offered).
  if (r.why === "not afloat" && aboard(me.boats.boats[boatId])) {
    // With the hands at another boat, in her turn.
    const h = hoistOutForErrand(world, boatId);
    if (h.ok) {
      setLandAfter(me.boats, { boat: boatId, how, party: party.id, place: place.id });
      const when = `as soon as she's manned, in ${minutesWords(h.seconds)}`;
      return how === "land"
        ? `Land ${party.name} at ${place.name}, aye aye, sir. I'll hoist out the ${name}: ${officer} will take them in ${when}.${waitsForWay(world)}${surfWarning(world)}`
        : `Take off ${party.name} from ${place.name}, aye aye, sir. I'll hoist out the ${name}: ${officer} will go for them ${when}.${waitsForWay(world)}${surfWarning(world)}`;
    }
  }
  // In tow astern, or hauling alongside (T218): the order is kept till she is in her place.
  const hauled = r.why === "away" ? hauledUp(world, boatId) : r.why === "not alongside" && ropeOf(me, boatId) ? "" : null;
  if (hauled !== null) {
    setLandAfter(me.boats, { boat: boatId, how, party: party.id, place: place.id });
    const go = how === "land" ? `Land ${party.name} at ${place.name}, aye aye, sir. ${upper(officer)} will take them in` : `Take off ${party.name} from ${place.name}, aye aye, sir. ${upper(officer)} will go for them`;
    return `${go} as soon as the ${name}'s alongside.${hauled}${surfWarning(world)}`;
  }
  switch (r.why) {
    case "not afloat": return `The ${name}'s on the booms, sir: she must be hoisted out first.`;
    case "not alongside": return `The ${name} must be alongside to take them in, sir.`;
    case "away": return `The ${name}'s away already, sir.`;
    case "party ashore": return `${capital(party.name)} are ashore already, sir.`;
    case "party not ashore": return `${capital(party.name)} aren't ashore, sir.`;
    default: return "I don't follow you, sir.";
  }
}

/** The four to go in with the boat's next trip, when the men she has brought are out of her; and she takes in soldiers when the four are. */
function fourNext(world: World, party: ShoreParty, place: ShorePlace, id: string): string {
  const b = ours(world).boats, f = soldiersOf(world)!.ferried!, name = boatName(ours(world).cls, id);
  setLandAfter(b, { boat: id, how: "land", party: party.id, place: place.id });
  f.stays = id; tellToGo(world, id);
  return `The ${numberWords(party.count)} to go in with the ${name}, aye aye, sir, as soon as ${boatInPlace(world, id) ? "the men are out of her" : "she's back and the men are out of her"}. She'll bring off another load when she has landed them.`;
}

/** The four ordered ashore before anybody is known to be there for them (before-light.ts): the count's answer, and what is done with the boat meanwhile. */
function fourRefuseWords(world: World, order: Extract<DeckIntent, { kind: "land" }>): string[] {
  const sv = world.service!, again = sv.refused;
  sv.refused = true;
  const waits = waitForLight(world, order).replace(/^Aye aye, sir: we'll wait for their light\. ?/, "");
  return [
    again ? `The count has not moved. "You have your orders, Captain," he says, "and they are to bring us to our friends. When they show themselves we shall go at once, and not before."`
      : `The count has heard the order, and comes to you himself. "You undertook to Captain d'Auvergne to bring us to our friends, Captain," he says, "and not to put us down on an empty shore with what we carry. We will sit in your boat for as long as you please. She does not leave your ship with us until they have shown their light."`,
    `First lieutenant: ${waits || "We'll wait for their light, then, sir."}`,
  ];
}

/** "Keep the four aboard", "do not put them into the jolly boat": they stay, or come up again, and nothing is done with any boat by it. */
function stayAboard(world: World): string {
  const b = ours(world).boats, cls = ours(world).cls, four = world.shoreParties?.find((p) => p.kind === "passengers");
  if (!four) return "We've no passengers aboard, sir.";
  const n = numberWords(four.count), away = four.where === "boat" ? errandBoat(world)?.id ?? FIRST_CUTTER : null;
  if (four.where === "ashore") return `The ${n} are ashore already, sir.`;
  if (away) return `The ${n} are away in the ${boatName(cls, away)}, sir. (recall the ${boatName(cls, away)})`;
  const next = landsAfter(b) ?? b.seatAfter;
  if (landsAfter(b)) dropLandAfter(b, landsAfter(b)!.boat);
  delete b.seatAfter;
  fourStay(world, null, true);
  const s = seatedIn(world);
  if (s) return embarkAnswer(world, s.boat, undefined, true);
  return next ? `The ${n} are not to go in the ${boatName(cls, next.boat)}, aye aye, sir. They'll stay aboard till you send them.` : `The ${n} stay aboard till you send them, aye aye, sir.`;
}

/** "Man the cutter with her crew only", "keep the passengers aboard" (before-light.ts): she is got ready, and the four are not let down into her, or come up again. */
function crewOnly(world: World, id: string): string {
  const me = ours(world), b = me.boats, name = boatName(me.cls, id), four = world.shoreParties?.find((p) => p.kind === "passengers");
  const stay = four?.where === "ship" ? ` The ${numberWords(four.count)} stay aboard.` : "";
  fourStay(world, id);
  if (hasFour(world, id)) {
    if (landAfterOf(b, id)?.how === "land") dropLandAfter(b, id);
    if (b.seatAfter?.boat === id) delete b.seatAfter;
    if (seatedIn(world, id)) return embarkAnswer(world, id, undefined, true);
    return `Her own crew and nobody else in the ${name}, aye aye, sir.${stay}`;
  }
  if (boatInPlace(world, id) && !officerOf(world, id)) return `The ${name} lies alongside, sir, with her crew in her and nobody else.${stay}`;
  if (aboard(b.boats[id])) { const h = hoistOutForErrand(world, id); return h.ok ? `The ${name} out, with her own crew and nobody else, aye aye, sir: ${minutesWords(h.seconds)}.${stay}${waitsForWay(world)}` : hoistAnswer(world, "out", id, h)[0]!; }
  return `Her own crew and nobody else in the ${name}, aye aye, sir.${stay}`;
}

/** "Send her ashore", with nobody to go in her: who has gone and how, and what she could do. */
function nobodyToLand(world: World, id: string): string {
  const four = world.shoreParties?.find((p) => p.kind === "passengers"), b = errandBoat(world), name = boatName(ours(world).cls, id);
  const gone = !four ? "" : four.where === "ashore" ? ` The ${numberWords(four.count)} are ashore already.` : b ? ` The ${numberWords(four.count)} went in the ${boatName(ours(world).cls, b.id)}.` : "";
  const men = soldiersOf(world), rest = men?.where === "ship" ? " The soldiers are all aboard." : refusedAll(world) ? " M. de Kergoat won't send us his men." : soldiersGone(world) ? " There's no water left for a boat to come to the soldiers." : "";
  const could = id === JOLLY && channelStage(world) !== "offing" ? ` The ${name} could go down to the bar with the lantern. (send the jolly boat to lie at the bar)` : ` (hoist in the ${name})`;
  return `We've nobody aboard to land, sir.${gone}${rest}${could}`;
}

/**
 * "Put the passengers in the cutter" (seats.ts): down into her now, whether or not the light is seen, to sit there till she is sent. A boat not alongside is got there first. `out`: up out of her again.
 */
function embarkAnswer(world: World, id: string, words?: string, out?: true, named = false): string {
  const me = ours(world), cls = me.cls;
  if (out) {
    const s = seatedIn(world, named || seatedIn(world, id) ? id : undefined);
    if (!s) return `There's nobody but her crew in the ${boatName(cls, id)}, sir.`;
    leaveSeats(world, s.boat);
    dropLandAfter(me.boats, s.boat);
    const now = seatedIn(world, s.boat);
    return `The ${numberWords(s.party.count)} up out of the ${boatName(cls, s.boat)}, aye aye, sir${now && now.left > 0 ? `: ${minutesWords(Math.max(60, now.left))}` : ""}. ${s.sent ? "She'll not go in, and lies" : "She'll lie"} alongside, manned.`;
  }
  const name = boatName(cls, id), party = partyFor(world, "land", words), officer = boatOfficerName(cls, id);
  if (!party) return world.shorePlaces?.length ? nobodyToLand(world, id) : "There's nowhere here to land them, sir.";
  if (party.kind !== "passengers") return landAnswer(world, "land", id, words);
  const count = `the ${numberWords(party.count)}`, sits = seatedIn(world);
  if (sits?.party.id === party.id && sits.boat === id && sits.going > 0) return `They're about it, sir. ${seatedWords(world, sits)}`;
  if (sits?.party.id === party.id && sits.boat === id && !sits.going) return `${upper(count)} are in her, sir. (send the ${name} ashore)`;
  if (sits?.party.id === party.id && sits.boat !== id) return `${upper(count)} are in the ${boatName(cls, sits.boat)}, sir: they must come up out of her first. (get the passengers out of the ${boatName(cls, sits.boat)})`;
  const long = minutesWords(party.count * PER_HEAD.passengers), o = officerOf(world, id), b = me.boats;
  // Ordered in by the light, she goes by it; only seated, she waits for his word (two newcomers' nights, 2026-12-30: "as soon as their friends' light shows", and they sat in her for twenty minutes after it).
  const goes = landAfterOf(b, id) && (!world.channel || !friendsKnown(world)) ? "She'll shove off as soon as their friends' light shows." : world.channel && !friendsKnown(world) ? "She'll lie here till their friends' light shows, and then I'll ask for your word to send her." : "She'll shove off as soon as you send her in.";
  if (boatInPlace(world, id) && !o && !tacklesBusy(world, id) && !soldiersOf(world)?.ferried?.sides?.[id]) {
    takeSeats(world, id, party.id);
    return `${upper(count)} down into the ${name}, aye aye, sir, with their boxes: ${long}. ${upper(officer)} will sit them down in her, and ${goes.replace("She", "she")}`;
  }
  const keep = (how: string) => { b.seatAfter = { boat: id, party: party.id }; return `${upper(count)} into the ${name}, aye aye, sir, ${how}: they'll be ${long} getting down into her. ${goes}`; };
  if (b.work?.boat === id && b.work.kind === "hoist-out") return keep("as soon as she's in the water");
  if (aboard(b.boats[id])) { const h = hoistOutForErrand(world, id); return h.ok ? `${keep(`as soon as she's in the water, in ${minutesWords(h.seconds)}`)}${waitsForWay(world)}` : hoistAnswer(world, "out", id, h)[0]!; }
  const hauled = hauledUp(world, id);
  if (hauled !== null) return `${keep("as soon as she's alongside")}${hauled}`;
  if (soldiersOf(world)?.ferried?.sides?.[id]) return keep("as soon as the men are out of her");
  if (ropeOf(me, id)) return keep("as soon as she's alongside");
  if (o?.duty === "returning" || toldToGo(world, id)) return keep("as soon as she's back");
  return `The ${name}'s away, sir. (recall the ${name})`;
}

/** At the work: away from the ship's side for it. One that lies at the side, or in tow, is not, whatever has been ordered of her. */
const atIt = (world: World, id: string): boolean => { const o = officerOf(world, id); return soldiersOf(world)?.ferried?.boat === id && !!o && (!!o.landing || onLanding(world, id)) && !ropeOf(ours(world), id); };
/** She goes for them as soon as she lies alongside with nobody in her. */
function goesWhenReady(world: World, id: string, party: ShoreParty, place: ShorePlace): void {
  tellToGo(world, id);
  if (soldiersOf(world)!.ferried!.boat === id) setLandAfter(ours(world).boats, { boat: id, how: "take-off", party: party.id, place: place.id });
}
/** "There's one place there.", said of a ship under way; at anchor there are four, and all are taken. */
const placesWords = (world: World): string => (manyBerths(world) ? "There are four places there, and boats in them all." : "There's one place there.");
/** " to starboard", of a boat at the side or being hauled up to it, where there are places on both. */
const toSide = (world: World, id: string): string => (manyBerths(world) && ropeOf(ours(world), id) ? ` ${sideOf(world, id)}` : "");
/** The captain's word for M. de Kergoat (kergoat-leave.ts) goes in by this boat, sent for his men as she is on any other trip: now, or as soon as she can go; null if she cannot. */
function sendsWord(world: World, boat: string): "now" | "later" | null {
  const p = soldiersOf(world)!, place = placeFor(world, undefined, p);
  if (place) ferryAnswer(world, p, place, boat);
  if (!toldToGo(world, boat)) { wordNotSent(world); return null; }
  return boatOfficerOf(boatVessel(world, boat))?.landing?.how === "take-off" && !landAfterOf(ours(world).boats, boat) ? "now" : "later";
}

/** A boat put to bringing off more men than she holds (ferry.ts): sent now, or as soon as she is alongside, and kept to it till the last of them is aboard. */
function ferryAnswer(world: World, party: ShoreParty, place: ShorePlace, boatId: string, without?: boolean, withFour?: boolean): string {
  const me = ours(world), f = party.ferried!, name = boatName(me.cls, boatId), officer = boatOfficerName(me.cls, boatId), left = ferryLeft(world), outside = channelStage(world) === "offing";
  // From outside there is time for a load, and seldom for a second, before they go up from the beach.
  const once = outside && tripsFor(world)?.boats.find((b) => b.id === boatId)?.trips === 1;
  if (refusedAll(world)) return wontCome(world);
  if (soldiersGone(world)) return "They must be left, sir: there's too little water for a boat to come to them, and nothing but mud where it was, to a man's waist.";
  if (inTheWood(world) && !left) return "There's nobody on the beach to fetch, sir: all who came down are aboard, and the rest won't leave the wood without a ship in the pool.";
  // From outside there is one trip, and they are down there for it: the jolly boat goes in with the cutter that has the four (T277).
  const tooShoal = () => tooShoalFor(world, party, boatId) && f.boat !== boatId && !shuttleOf(f, boatId);
  const early = !party.place && !!world.channel && !(outside && goesWithFour(world, party));
  if (early && !withFour && !tooShoal()) { const ahead = goesAhead(world, party, boatId, without); if (ahead) return ahead; }
  // The four sit in her, or are to go in her by his answer: they go in with her, and she waits there for the first of the soldiers.
  if (withFour || (!without && !early && seatedIn(world, boatId))) {
    const land = landAnswer(world, "land", boatId, "passengers"); // as she lies now, before she is told off to go to and fro after it
    if (!hasFour(world, boatId)) return land; // what stands in the way
    tellToGo(world, boatId); f.stays = boatId;
    return `${land} When they're out of her she'll wait on the sand, and take in the first ${numberWords(carriesOff(world, boatId))} of the soldiers.`;
  }
  const alone = byHerself(world, boatId), sent = alone ? shuttleSent(world, boatId) : null, carried = () => numberWords(carriesOff(world, boatId));
  if (!party.place && alone && goesWithFour(world, party)) switch (sendShuttle(world, boatId)) {
    case "anchor": return anchorFirst(world, boatId);
    case "pilot": return "The jolly boat's away with her light, sir. (recall the jolly boat)";
    case "at it": return `The ${name}'s to go in with the cutter, sir, as you ordered.`;
    case "sent": return `The ${name} to go in with the cutter, aye aye, sir.${sent!()} She'll bring back ${carried()} of them, and the cutter ${numberWords(carriesOff(world, shoreBoat(world)))}, when the four are out of her.`;
  }
  if (!party.place && !early) return `They won't come down to the beach till the passengers are ashore, sir.${outsideTheBar(world) && channelStage(world) && onErrand(world, "land") ? " The cutter will bring back what she holds of them." : ""}`;
  if (tooShoal()) return `She'd not be there in time, sir. ${flatDries(world, boatId) < world.t ? "The water has left" : `By ${aboutTimeWords(flatDries(world, boatId))} the water will have left`} that beach, and there'd be nothing between her and the men but mud, to the waist.`;
  const meets = !!f.outside && !outside, more = !!f.held && !meets && !followsUs(world) && tooLateFor(world, party, boatId), one = (id: string) => `${headCount(Math.min(carriesOff(world, id), left))} of them, and I'll ask you again when she's back`;
  if (f.held) f.held = "go"; // told of the tide, he sends one boat more
  if (alone) switch (sendShuttle(world, boatId)) {
    case "anchor": return anchorFirst(world, boatId);
    case "pilot": return "The jolly boat's away with her light, sir. (recall the jolly boat)";
    case "at it": return `The ${name}'s at it, sir: ${headCount(left)} to come yet.`;
    case "sent": return meets ? `The ${name} for ${numberWords(Math.min(left, carriesOff(world, boatId)))} more, aye aye, sir.${sent!()}${boatId === JOLLY ? ` ${NO_LIGHT}` : ""}` : once ? `The ${name} for ${numberWords(Math.min(left, carriesOff(world, boatId)))} more, aye aye, sir.${sent!()}` : more ? `One trip more for the ${name}, aye aye, sir, for ${one(boatId)}.${sent!()}` : `The ${name} for ${party.name}, aye aye, sir, ${carried()} at a time beside her crew: ${headCount(left)} to come yet.${sent!()}${outside || boatId !== JOLLY ? "" : " We'll want her back for the pilot before we go out."}`;
  }
  if (atIt(world, boatId)) return `The ${name}'s at it, sir: ${headCount(left)} to come yet.`;
  // The anchor coming up, or she under way: one load, and the boat after us (T284: "to and fro till we have them all, a hundred and twenty to come", with the capstan manned to go).
  const leaving = !outside && (followsUs(world) || (me.anchors ?? []).some((a) => a.work?.kind === "heave" && a.work.weigh));
  const go = leaving && !early && !meets ? `Aye aye, sir. ${upper(officer)} will go in the ${name} for ${headCount(Math.min(left, carriesOff(world, boatId)))} of them. We're going out, so it's the one load, and she must follow us with it` : early ? `The ${name} for the soldiers, aye aye, sir. ${aheadWords(world)}: ${officer} will lie off the beach, and take the first of them` : meets ? `Aye aye, sir. ${upper(officer)} will go in the ${name} for ${headCount(Math.min(left, carriesOff(world, boatId)))} of them` : f.most !== undefined && outside ? `Aye aye, sir. ${upper(officer)} will go in the ${name} for ${headCount(Math.min(left, carriesOff(world, boatId)))} of them. There are ${headCount(left)} come down, and the rest are staying in the wood without a ship in the pool` : once ? `Aye aye, sir. ${upper(officer)} will go in the ${name} for ${headCount(Math.min(left, carriesOff(world, boatId)))} of them: there's time for no more before the water leaves that beach` : more ? `One boat more, aye aye, sir. ${upper(officer)} will go in the ${name} for ${one(boatId)}` : `Bring off ${party.name}, aye aye, sir. ${upper(officer)} will go to and fro in the ${name}, ${numberWords(carriesOff(world, boatId))} at a time, till we have them all: ${headCount(left)} to come`;
  if (f.sides?.[boatId]) { tellToGo(world, boatId); return `${go}, as soon as the men are out of her.`; }
  if (without && hasFour(world, boatId)) {
    const s = seatedIn(world, boatId), up = !!s && s.in > 0, name_ = numberWords(world.shoreParties!.find((p) => p.kind === "passengers")!.count);
    if (s) leaveSeats(world, boatId);
    delete me.boats.seatAfter; goesWhenReady(world, boatId, party, place);
    return `${go}.${up ? ` We'll have the ${name_} up out of her first: ${minutesWords(Math.max(60, seatedIn(world, boatId)?.left ?? 60))}.` : ` The ${name_} stay aboard.`}`;
  }
  const r = sendToLand(world, "take-off", boatId, party.id, place.id);
  const four = without ? world.shoreParties?.find((p) => p.kind === "passengers" && p.where === "ship") : undefined;
  if (r.ok) { tellToGo(world, boatId); return `${go}.${four ? ` The ${numberWords(four.count)} stay aboard.` : ""}${followsUs(world) ? ` She'd be back with us at about ${aboutTimeWords(backUnderWay(world, party, boatId))} as we go now.` : ""}`; }
  const later = () => goesWhenReady(world, boatId, party, place);
  const first = ropeForFour(world, boatId);
  if (first) return first;
  if (r.why === "not afloat" && aboard(me.boats.boats[boatId])) {
    // With the hands at another boat, in her turn.
    const h = hoistOutForErrand(world, boatId);
    if (h.ok) { later(); return `${go}. She'll be in the water in ${minutesWords(h.seconds)}.${waitsForWay(world)}`; }
  }
  // What she waits for (the user, 2026-12-31: "the first LT says it is already working, which is wrong b/c it's towing behind the ship now").
  const waits = me.boats.work?.kind === "hoist-out" && me.boats.work.boat === boatId ? `We're putting her into the water now: ${minutesWords(Math.max(60, boatWorkInHand(me.boats)!.left))} yet.`
    : ropeOf(me, boatId)?.to ? `They're hauling her up alongside${toSide(world, boatId)} now, and he'll go as soon as she's there.`
    : onLanding(world, boatId) || officerOf(world, boatId)?.duty === "returning" ? "She's away from us now, and he'll go in again when she has been alongside."
    : ropeOf(me, boatId) ? "The hands are busy at the tackles, and he'll go as soon as they've done." : hauledUp(world, boatId)?.trim() ?? null;
  if (waits) { later(); return `${go}. ${waits}`; }
  return `The ${name} can't go for them now, sir: ${r.why === "not afloat" ? "she's not in the water" : "she's away"}.`;
}

/** The four go in another boat, which has the boat rope till she is away with them, or is to have it: one lies there at a time, and their landing is not given up for the soldiers. Null where it is free. */
function ropeForFour(world: World, id: string): string | null {
  const b = ours(world).boats, first = seatedIn(world)?.boat ?? b.seatAfter?.boat ?? landsAfter(b)?.boat;
  return first === undefined || first === id || roomFor(world, id) || boatVessel(world, id) && !ropeOf(ours(world), first) ? null : `The ${boatName(ours(world).cls, first)} has the boat rope, sir, till she's away with the four. The ${boatName(ours(world).cls, id)} can go for the soldiers when she has gone.`;
}

/**
 * The soldiers sent for before they are down on the beach (the user's play, 2026-12-29: "to which I want to know 'who cares?' The order is to go to shore and wait for the soldiers and bring them
 * back"): an order that is only early is carried out as far as it can be, and waits there. The jolly boat goes in and lies off the beach. The boat that has the four to land takes in the first of the
 * soldiers when they are out of her. Null for a cutter free to go: she goes as at any time, and lies off likewise (landing.ts).
 */
function goesAhead(world: World, party: ShoreParty, id: string, without?: boolean): string | null {
  const me = ours(world), b = me.boats, f = party.ferried!, name = boatName(me.cls, id), four = world.shoreParties?.find((p) => p.kind === "passengers");
  const away = errandBoat(world), carrier = seatedIn(world)?.boat ?? b.seatAfter?.boat ?? landsAfter(b)?.boat ?? (four?.where === "boat" ? away?.id : undefined);
  if (!byHerself(world, id)) {
    if (!four || four.where === "ashore" || (carrier && carrier !== id) || (four.where === "ship" && (without || (!carrier && !friendsKnown(world))))) return null; // with her crew alone
    if (!carrier) return null;
    tellToGo(world, id);
    if (four.where === "boat") return `The ${name}'s away with the four, sir. She'll go in again for the soldiers as soon as she's back.`;
    f.stays = id;
    return `The ${name} has the four to land first, sir. When they're out of her she'll wait on the sand, and take in the first ${numberWords(carriesOff(world, id))} of the soldiers.`;
  }
  const knows = aheadWords(world, carrier);
  const lies = "she'll lie off the beach, and take the first of them", lay = !!boatVessel(world, id), sent = shuttleSent(world, id);
  switch (sendShuttle(world, id, true)) {
    case "anchor": return anchorFirst(world, id);
    case "pilot": return "The jolly boat's away with her light, sir. (recall the jolly boat)";
    case "at it": return `The ${name}'s ${workDoing(world, id)!.replace(/,|$/, (c) => `, sir${c}`)}, as you ordered.`.replace(/, sir, as you/, ", sir, as you");
    case "sent": return `The ${name} for the soldiers, aye aye, sir${id === LAUNCH ? `.${sent()}` : lay ? ": she'll be manned and away in two minutes." : ": we'll lower her, and she'll be manned and away in four minutes."} ${knows}: ${lies}.`;
  }
}

/** The launch sent off the booms, or hauled up from astern: how long till she is away, said once with the order; nothing of the jolly boat, or of one at it already. Asked for before she is sent. */
function shuttleSent(world: World, id: string): () => string {
  const f = soldiersOf(world)?.ferried, had = shuttleOf(f, id), lay = !!boatVessel(world, id);
  return () => {
    const b = shuttleOf(f, id);
    if (id !== LAUNCH || had || !b) return "";
    const turn = waitsFor(ours(world).boats, id), after = turn ? beforeHer(world, id) : "";
    return lay && !b.tackles ? ` She'll be manned and away in ${minutesWords(b.until! - world.t)}.` : ` ${turn ? `The hands will have her out after ${after === "her" ? `the ${boatName(ours(world).cls, ours(world).boats.work!.boat)}` : after}` : "She comes off the booms"}, and she'll be away in ${minutesWords(b.until! - world.t)}.`;
  };
}
/** The launch has an anchor to lay out: that comes first, and she goes in when she is back from it. */
function anchorFirst(world: World, id: string): string {
  setLater(ours(world).boats, id, "ashore", world.t);
  return `The ${boatName(ours(world).cls, id)} has the anchor to see to first, sir. She'll go for the soldiers as soon as she's back from it.`;
}

/** What he knows of the soldiers who are not down yet, said once with the order. */
function aheadWords(world: World, carrier?: string): string {
  const four = world.shoreParties?.find((p) => p.kind === "passengers");
  if (four?.where === "ashore") return "The four are ashore, and the men are coming down";
  return carrier ? `They're in the wood yet, and the four ${four?.where === "boat" ? "went" : "are going"} in the ${boatName(ours(world).cls, carrier)}` : "They're in the wood yet";
}

/** The boat in tow astern of us hauled up alongside to take a party in, and what is said of it; null where she is not in tow of us. */
function hauledUp(world: World, id: string): string | null {
  const o = officerOf(world, id);
  if (o?.duty !== "in-tow" || o.towedBy !== ours(world).id) return null;
  const r = recallBoat(world, id), name = boatName(ours(world).cls, id);
  if (!r.ok) return null;
  return r.hauled === "rope" ? ` We'll haul the ${name} up from astern as soon as the ${boatName(ours(world).cls, inHerPlace(world, id) ?? id)}'s away from the side: ${placesWords(world).replace(/^T/, "t")}`
    : r.hauled === "way-off" ? ` We'll haul the ${name} up from astern when the way is off the ship. (heave to)` : ` We'll haul the ${name} up from astern now${toSide(world, id)}.`;
}

/** Answer the shore's lantern (night-and-boats.md, model 5): the signal midshipman shows lights toward where it was seen. */
/**
 * A light shown to one of our boats (the user's play, 2026-12-27: the cutter coming back in the dark, and the ship darkened at her anchor): she is shown where we lie. By night a
 * lantern shown toward a boat is her recall (T246), so only one that is coming back already is shown it: another would leave her errand for it. The boat's officer steers for the ship by his own reckoning whether he sees it or not, so nothing in the world is changed. To the jolly boat at the bar a light is
 * the word to come back (channel-lead.ts), and those ashore who wait for an answer would take it for theirs: he says so, and shows none.
 */
function lightToBoat(world: World, id: string): string {
  const me = ours(world), name = boatName(me.cls, id), boat = boatVessel(world, id), guide = world.channel?.guide;
  if (id === "jolly-boat" && guide && guide.stage !== "alongside") return "To the jolly boat a light is the word to come back to us, sir, so I've shown her none. (recall the jolly boat)";
  if (!boat) return `The ${name}'s not away, sir.`;
  if (ropeOf(me, id)) return `The ${name}'s alongside, sir, and wants no light.`;
  if (!lightsShow(lightNow(world))) return "She wouldn't make out a lantern by daylight, sir.";
  if (showsLights(me)) return "We're showing our lights already, sir, for her to find us by.";
  if (shoreAwaitsAnswer(world)) return "They've had no answer yet to their light ashore, sir, and they'd take this for it. (answer the light)";
  if (officerOf(world, id)?.duty !== "returning") return `By night a light shown to the ${name} is her recall, sir, and she's about her orders: I've shown her none. (recall the ${name})`;
  return `One light toward the ${name}, aye aye, sir. If she sees it she'll know where we lie.`;
}

function showLightAnswer(world: World, count: number): string {
  if (world.patrol) { const said = nightLight(world, count); if (said) return said; }
  if (world.cliff) { const said = cliffLight(world, count); if (said) return said; }
  if (friendsGone(world)) return `They've gone ${oneNight(world) ? "up from the beach" : "home"}, sir: there's nobody there to see it.`;
  if (oneNight(world) && count !== 1) return `${numberWords(count).replace(/^./, (x) => x.toUpperCase())} would tell them nothing, sir: one light is all that was settled with them. (answer with one light)`;
  const r = showLight(world, count);
  if (!r.shown) return "We've seen no light to answer, sir.";
  const n = numberWords(count);
  // Two lights shown while the first lieutenant waits to hear whether to risk the boat: that is his answer (a playtest, 2026-12-26: he asked it again).
  if (toldTomorrow(world) && world.officers.inquiry?.kind === "surf-counsel") closeInquiry(world);
  return `${n.charAt(0).toUpperCase()}${n.slice(1)} light${count === 1 ? "" : "s"} toward the shore, aye aye, sir${count === NOT_TONIGHT && world.service && world.service.how !== "take-off" ? (mayComeAgain(world) ? ": not tonight, tomorrow" : ": not tonight") : ""}.${r.unseen ? ` ${unseenWords(r.unseen)}` : ""}`;
}

/**
 * A light shown on a night with the patrol lugger about (the-patrol-lugger.md): in answer to her challenge; three, the
 * boat to lie close; one, with the boat away, where we are. Null where it is the answer to the friends' light, as on any night.
 */
function nightLight(world: World, count: number): string | null {
  const n = numberWords(count), lights = `${n.charAt(0).toUpperCase()}${n.slice(1)} light${count === 1 ? "" : "s"}`;
  if (answerInLights(world)) return `${lights} toward the lugger, aye aye, sir. It's a guess, and I doubt it's the right one: she'll come and ask.`;
  const away = !!errandBoat(world);
  if (!away && count !== LIE_CLOSE) return null;
  if (!warnBoat(world, count)) return "We've seen no light ashore to show it toward, sir.";
  if (!away) return `${lights} toward the shore, aye aye, sir, but the boat's here with us.`;
  const to = world.patrol?.watch?.boatLight !== undefined ? "the boat" : "the shore";
  return count === LIE_CLOSE ? `${lights} toward ${to}, aye aye, sir: danger, lie close.` : count === 1 ? `One light toward ${to}, aye aye, sir. If they see it, they'll know where we lie.` : `${lights} toward ${to}, aye aye, sir, though the boat has no meaning for it.`;
}

/**
 * A light shown with the boat away on the night of the cliff path (the-cliff-path.md): one, come off; three, lie close.
 * Null where it is the answer to the friends' light, as on any night.
 */
function cliffLight(world: World, count: number): string | null {
  if (!errandBoat(world)) return null;
  if (count === 1 && hailBack(world)) return "She's within hail, sir, and wants no light. I'll have the passengers back aboard.";
  if (!lightToShore(world, count)) return "We've seen no light ashore to show it toward, sir.";
  const n = numberWords(count), lights = `${n.charAt(0).toUpperCase()}${n.slice(1)} light${count === 1 ? "" : "s"} toward the shore, aye aye, sir`;
  return count === 1 ? `${lights}: come off.` : count === LIE_CLOSE ? `${lights}: danger, lie close.` : `${lights}, though the boat has no meaning for it.`;
}

/** The pilot's entry on the chart (channel-entry.ts): marked where the captain says, laid off by the master, or how to do it. */
function layOffAnswer(world: World, o: Extract<DeckIntent, { kind: "lay-off" }>): string {
  if (!world.channel) return NO_ENTRY;
  if (o.what === "how") {
    if (o.part && o.part !== "way") return poolHelp(world);
    world.channel.shown = true;
    return entryHelp(world);
  }
  if (o.what === "master") {
    if (!o.part || o.part === "way") layOffEntry(world);
    if (!o.part) return entryLaidWords(world);
    if (o.part === "bar") { layOffBar(world); return partLaidWords(world, "bar"); }
    if (o.part !== "pool") layOffLine(world);
    if (o.part !== "line") layOffPool(world);
    return partLaidWords(world, o.part);
  }
  const at = o.at ? entryAt(world, o.at) : null;
  if (!at) return "Those two lines don't cross, sir, on the side they're ruled. (ask the master for help)";
  return markedAs(world, o.part === "pool" ? "the pool" : "the entry", at);
}

/** The entry or the pool marked by the captain, and what the master makes of it. */
function markedAs(world: World, name: "the entry" | "the pool", at: { x: number; y: number }): string {
  if (name === "the pool") { markPool(world, at); return poolMarkedWords(at); }
  markEntry(world, at);
  return entryMarkedWords(world, at);
}

/** The captain's waypoints (waypoints.ts, T244): marked at a point on his chart or where he reckons her, and named. One he calls the entry or the pool, in the pilot's channel, is that. */
function waypointAnswer(world: World, o: Extract<DeckIntent, { kind: "waypoint" }>): string {
  const his = world.channel && /^(?:the )?(entry|pool)$/i.exec(o.name ?? ""), marked = his ? (his[1]!.toLowerCase() === "pool" ? "the pool" : "the entry") : null;
  const name = marked ?? (o.name?.length === 1 ? o.name.toUpperCase() : o.name);
  if (o.what === "name") {
    const w = waypointOf(world, o.which!);
    if (!w) return `I've no such waypoint on the chart, sir.${world.waypoints?.length ? ` There's ${world.waypoints.map(waypointName).join(", ")}.` : " (mark a waypoint here)"}`;
    if (marked) { eraseWaypoint(world, w); return markedAs(world, marked, w); }
    if (nameTaken(world, name!, w)) return `There's a ${name!.replace(/^the /, "")} on the chart already, sir.`;
    const was = waypointName(w);
    w.name = name!;
    return `${was.charAt(0).toUpperCase()}${was.slice(1)} is ${waypointName(w)} now, aye aye, sir.`;
  }
  if (o.at?.kind === "bearing" && o.at.place === ENTRY && entryUnlaid(world)) return ENTRY_NOWHERE;
  const at = o.at ? entryAt(world, o.at) : reckonedOf(world);
  if (!at) return "I can't put my finger on that place, sir. (mark a waypoint here; or on the chart, take Waypoint and click where you want it)";
  if (marked) return markedAs(world, marked, at);
  if (name && nameTaken(world, name)) return `There's a ${name.replace(/^the /, "")} on the chart already, sir.`;
  const w = markWaypoint(world, at, name, o.tack);
  if (!w) return "The chart's full of waypoints, sir: we've no letter left for another. (erase waypoint P)";
  return `Marked on the chart as ${waypointName(w)}, sir${w.tack ? `, to go about there on to the ${w.tack} tack` : ""}.`;
}

/** The marks on the land measured (marks.ts). A place that is no mark in sight is answered from the reckoning, as "where is it?" is. */
function measureAnswer(world: World, o: Extract<DeckIntent, { kind: "measure" }>): string {
  // By night it is the two lights that he goes by (channel-lead.ts).
  if (o.what === "bar") return barWords(world);
  if (o.what === "bar-place") return barPlaceWords(world);
  if (o.what === "weigh-by") return weighByWords(world);
  if (o.what === "meet-out") return meetOutQuestion(world);
  if (o.what === "lie-out") return lieOutQuestion(world);
  if (o.what === "pool") return poolWords(world);
  if (o.what === "pool-marks") return poolMarksAnswer(world);
  if (o.what === "jolly-boat") return boatNow(world, JOLLY)!;
  const inOne = o.what === "wait" && !o.of, lights = o.what === "line" || inOne ? lightsLie(world) : null;
  if (lights) return lightsWords(world, lights);
  // The boat gone to be one of them, and not there yet.
  if (o.what === "line" && !marksSeen(world) && guideAway(world)) return `The jolly boat isn't showing her light yet, sir. ${jollyWhere(world)}`;
  if (o.what === "line") return world.channel ? marksStand(world) : "I've no marks here to bring in line, sir.";
  if (inOne) return world.channel ? waitForOne(world) : "I've no marks here to bring in line, sir.";
  const a = o.of ? markOf(world, o.of) : null, b = o.and ? markOf(world, o.and) : null;
  if (o.what === "bearing") return a ? takeBearing(world, a) : whereAnswer(world, o.of ?? "land");
  if (o.what === "wait" && !o.and && a) return waitForBearing(world, a, o.deg ?? 0);
  if (!a || !b) return "I must have two marks in sight to measure between, sir, and I haven't.";
  return o.what === "wait" ? waitForAngle(world, a, b, o.deg ?? 0) : measureAngle(world, a, b);
}

/** Her water started, or guns hove over the side, to have her float higher (lighten.ts). Neither can be got back, so with nothing named he says what may go, and with no number, asks it. */
function lightenAnswer(world: World, o: Extract<DeckIntent, { kind: "lighten" }>): string {
  const v = ours(world), started = !!v.lightened?.water, inches = Math.round(riseOf(v.cls, waterAboard(v.cls)) / 0.0254);
  if (world.exercise) return "Not for an exercise, sir.";
  if (!o.what) return `${started ? "The fresh water's going already, sir." : `Her fresh water may go over the side, sir, and she'd rise some ${numberWords(inches)} inches by it.`} Or we can heave guns over. (${started ? "" : "start the water; or "}heave four guns overboard)`;
  if (o.what === "water") return startWater(world, v) ? `Start the water, aye aye, sir. She'll rise some ${numberWords(inches)} inches by it, and it wants about ${numberWords(Math.round((600 + waterAboard(v.cls) / (2000 / 60)) / 60))} minutes.` : "It's started already, sir.";
  if (!o.count) return "How many, sir? (heave four guns overboard)";
  const going = gunsOverboard(world, v, o.count).length;
  return going ? `${numberWords(going).replace(/^./, (c) => c.toUpperCase())} gun${going === 1 ? "" : "s"} over the side, aye aye, sir, the heaviest first.` : "There are none left to go, sir.";
}

/** The jolly boat sent to draw off whoever is on the cliff: which way, how long she will be, and whether she waits for a light. */
function drawOffAnswer(world: World, side: "east" | "west" | undefined, ready: true | undefined): string {
  if (!world.cliff) return "There's no one ashore to draw off, sir, that I know of.";
  const c = world.cliff.decoy, lies = c.stage === "lying" || c.stage === "going", way = side ?? (lies ? c.side : sideOfLanterns(world));
  if (!way) return "To which side of the cove, sir? (draw them off to the westward; or to the eastward)";
  const mins = Math.max(1, Math.round(pullTo(world, NOISY[way]) / 60)), r = sendDecoy(world, way, !!ready);
  if (r === "back") return "She has made her noise, sir, and she's on her way back to us.";
  if (r === "at once") return "A light to the jolly boat, aye aye, sir: begin.";
  const when = `She'll want ${numberWords(mins)} minute${mins === 1 ? "" : "s"} to get there`;
  return ready ? `The jolly boat to the ${way} point, aye aye, sir, with a blue light and muskets. ${when}, and she'll lie there till we show her a light. (draw them off)`
    : `The jolly boat to the ${way} point, aye aye, sir, with a blue light and muskets. ${when}, and she'll begin as soon as she does.`;
}

/** The lugger's hail answered in French by whoever aboard speaks it best. */
function nightHail(world: World): string {
  const r = answerHail(world);
  if (r === "not hailed") return "There's no one hailing us, sir.";
  if (r === "not within hail") return "She's not within hail, sir: it's a light she wants.";
  if (r === "none") return "None of us has the French for it, sir, with Mr Lisle away in the boat.";
  return r.how === "fluent" ? `Aye aye, sir. ${r.who} answers her: the brig Deux Frères, of Saint-Malo, with flour for Brest, waiting for the tide.` : `Aye aye, sir. ${r.who} answers her, in such French as he has: a brig of Saint-Malo, waiting for the tide.`;
}

function chasersAnswer(world: World, port: "bow" | "stern" | "back"): string {
  const r = shiftChasers(world, port === "back" ? null : port);
  const where = port === "back" ? "the chase guns" : `the ${port} chasers`;
  if (!r.ok) {
    if (r.why === "forbidden") return "The Port Admiral's orders are that we fight with our broadsides, sir: no guns are to be shifted for chasing.";
    if (r.why === "none") return port === "back" ? "No guns are shifted, sir." : `We've no guns to shift to the ${port} ports, sir.`;
    if (r.why === "already") return port === "back" ? "The chase guns are at their broadside ports, sir." : `The ${port} chasers are there already, sir.`;
    if (r.why === "clearing") return `We're not cleared for action yet, sir: ${clearingWords(world)} more.`;
    return "We're not at quarters, sir: the guns are shifted with the ship cleared for action.";
  }
  const kind = (ours(world).cls.chasers ?? []).map((c) => ours(world).cls.armament!.find((g) => g.id === c.gun)!).find((g) => port === "back" || ours(world).cls.chasers!.some((c) => c.gun === g.id && c.port === port));
  const name = kind ? GUN_KINDS[kind.kind]!.name : "guns";
  const minutes = (sec: number) => { const m = Math.max(1, Math.round(sec / 60)); return m === 1 ? "about a minute" : `about ${countWords(m)} minutes`; };
  if (port === "back") return `Return ${where} to their broadside ports, aye aye, sir: ${minutes(r.seconds)}.`;
  if (r.runOut) return `The ${port} chasers are at their ports, sir: run them out, aye aye: ${minutes(r.seconds)}.`;
  // The whole time, to loaded and run out at the new ports (T81, 9: "about three minutes" was the shift alone, and took ten).
  const us = ours(world), shifting = (us.cls.armament ?? []).filter((g) => gunsOf(us).state[g.id]?.shifting?.to === port);
  return `Shift ${where}, aye aye, sir: the ${name}s to the ${port} ports, ${minutes(chasersReadyIn(world, us, shifting))}, before they are loaded and run out.`;
}

/** "Take the cutter in tow" of a boat in the water: veered astern on her painter (towing.md Q6). */
function veerAnswer(world: World, id: string): string {
  const sits = seatedIn(world, id);
  if (sits && hoistWhenIn(world, id, "tow")) return `Veer the ${boatName(ours(world).cls, id)} astern, aye aye, sir, as soon as the ${numberWords(sits.party.count)} are up out of her: ${minutesWords(Math.max(60, sits.left))}.`;
  const name = `the ${boatName(ours(world).cls, id)}`;
  if (peopleIn(world, id) && hoistWhenIn(world, id, "tow")) return `Veer ${name} astern, aye aye, sir, as soon as the men are up out of her.`;
  const v = veerAstern(world, id);
  if (v.ok) return `Veer ${name} astern, aye aye, sir: she'll tow on her painter.`;
  if (v.why === "already") return `${capital(name)} is in tow astern already, sir.`;
  // Away: recalled, or on her way, and veered astern when she comes (T247).
  if (hoistWhenIn(world, id, "tow")) return `Veer ${name} astern when she's alongside, aye aye, sir.`;
  if (callable(world, id)) return recallFor(world, id, "tow").join("\n");
  return `${capital(name)} is away, sir: recall her first, and she can be veered astern when she's alongside.`;
}

/** The first lieutenant's answer to taking a vessel in tow, or casting it off (towing.md, model 8). */
function towAnswer(world: World, vessel: string | null): string {
  if (vessel === null) {
    const t = castOffTow(world);
    return t ? `Cast off the tow, aye aye, sir. The ${world.ships.find((v) => v.id === t.towed)?.ship.name ?? "tow"} is adrift.` : "We have nothing in tow, sir.";
  }
  const her = world.ships.find((v) => v.id === vessel);
  if (!her) return "That's no ship to take in tow, sir.";
  if (her.cls.boat && ours(world).boats.boats[her.id]) return veerAnswer(world, her.id);
  const r = passTow(world, her);
  const name = spokenName(world, her.id) ?? (her.cls.boat ? `the ${her.ship.name}` : her.ship.name);
  if (r.ok) return `Take ${name} in tow, aye aye, sir. We'll pass her the hawser: ten minutes, if the boats and the sea allow.`;
  if (r.why === "already") return `${name.charAt(0).toUpperCase()}${name.slice(1)} is in tow already, sir.`;
  if (r.why === "too far") return `We must be within a cable and a half of ${name} to pass a hawser, sir.`;
  if (r.why === "too much way") return `There's too much way between us and ${name} to pass a hawser, sir: under a knot and a half.`;
  return "We can't take ourselves in tow, sir.";
}
