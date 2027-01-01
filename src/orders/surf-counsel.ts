/**
 * The officers' counsel on the landing's nights (T178 part 2; the user, 2026-12-21: "That's the first test for the
 * captain: listen to your crew and the environment"). As she closes the beach with the party still aboard, the master
 * and the first lieutenant say what they see of the surf, the wind and the sea, never a figure or a chance. On a night
 * too rough for the boat (`Service.capsize`, the 28th) the first lieutenant asks whether to risk her or come back
 * tomorrow, and asks again if she is ordered away before he has his answer. On any other they say it can be done. So too at
 * the pickup (T218): in a strong breeze, or with more surf than any boat can land in, on every night but the last.
 */
import * as Maths from "../core/maths.ts";
import { compassWords } from "../core/angles.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import { NAUTICAL_MILE, toKnots } from "../core/units.ts";
import type { DeckIntent } from "./directive.ts";
import { noticed, ofKind } from "./findings.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { boatName, noBoatLeft } from "./boats.ts";
import { errandBoat, partyFor, SURF_MOST, type Service } from "./landing.ts";
import type { Seen } from "./officers.ts";
import { showsLights } from "./clarity.ts";
import { friendsGone, lastSeenLantern } from "./lanterns.ts";
import { friendsHome } from "./patrol-watch.ts";
import { channelStage } from "./channel.ts";
import { onlyTooFar, tideTooLate } from "./boat-tide.ts";
import { toldTomorrow } from "./night-signal.ts";
import { soldiersOf } from "./ferry.ts";
import { friendsKnown, hasFour } from "./before-light.ts";
import { boatMeant } from "./boats.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** How near the beach its surf is seen by daylight, and heard in the dark (m). ESTIMATES. */
const SURF_SEEN = 2 * NAUTICAL_MILE, SURF_HEARD = NAUTICAL_MILE;
const MATTER = "the surf on the beach";

type LandOrder = Extract<DeckIntent, { kind: "land" }>;

/** The landing still to be made: the level's service in hand, and its party still in the ship. Null otherwise. */
export function landingToMake(world: World): Service | null {
  const sv = world.service;
  if (!sv || sv.ended || sv.how === "take-off" || sv.goldLost) return null;
  return world.shoreParties?.find((p) => p.id === sv.party)?.where === "ship" ? sv : null;
}

type TakeOffOrder = Extract<DeckIntent, { kind: "take-off" }>;

/** The pickup still to be made (T218): the orders forbid the boat with no light shown, as the landing's do. */
export function takingOffToMake(world: World): Service | null {
  const sv = world.service;
  return sv && !sv.ended && sv.how === "take-off" && world.shoreParties?.find((p) => p.id === sv.party)?.where === "ashore" ? sv : null;
}

/** The night's work with the boat still to be done, landing or taking off. */
export const nightsWork = (world: World): Service | null => landingToMake(world) ?? takingOffToMake(world);

/** From this force of wind an open boat may not pull back to the ship from the beach, nor be hoisted out whole (T218). ESTIMATE. */
export const BOAT_BLOW = 6;
const blowing = (world: World): boolean => beaufortForce(toKnots(world.wind.meanSpeed)) >= BOAT_BLOW;

/** A night too hard for the boat: the landing's by its surf, as drawn; the pickup's by the wind and the sea there are. */
const tooHard = (world: World, sv: Service): boolean => (sv.how === "take-off" ? blowing(world) || world.sea.waveHeight > SURF_MOST : sv.capsize !== undefined);

/** What the first lieutenant's question is about: the wind or the surf at the pickup, and whether there is another night. */
function counselFacts(world: World, sv: Service): Record<string, string> {
  if (sv.how !== "take-off") return {};
  return { hard: world.sea.waveHeight > SURF_MOST ? "surf" : "blow", ...(mayComeAgain(world) ? {} : { last: "yes" }) };
}

/** How the officers know the surf from where she lies: seen by day, heard in the dark, or felt in the swell with the light ashore in sight. */
function surfKnown(world: World, sv: Service): "seen" | "heard" | "felt" | null {
  const place = world.shorePlaces?.find((p) => p.id === sv.place), me = ours(world).ship;
  if (!place) return null;
  const off = Maths.hypot(place.x - me.x, place.y - me.y);
  if (!world.sky?.dark && off <= SURF_SEEN) return "seen";
  if (world.sky?.dark && off <= SURF_HEARD) return "heard";
  return lastSeenLantern(world) ? "felt" : null;
}

/** What the master says of the surf and the wind. */
function masterSees(world: World, sv: Service, how: "seen" | "heard" | "felt"): GameEvent {
  const kn = toKnots(world.wind.meanSpeed);
  return {
    t: world.t, type: "SurfSeen", significance: 1,
    data: { how, rough: sv.capsize !== undefined || world.sea.waveHeight > SURF_MOST, wind: compassWords(world.wind.meanDir), blow: kn >= 22 ? "strong" : kn >= 14 ? "fresh" : kn >= 9 ? "moderate" : "light", ...(sv.how === "take-off" ? { pickup: true } : {}) },
  };
}

/**
 * The surf as the officers would tell it now, asked by the captain (T187, 4) or by the master's own advice: what the
 * master sees, hears or feels of it; "too far" from the beach to tell; null with nobody to send to a beach.
 */
export function surfNow(world: World): { seen: GameEvent; rough: boolean; shut: boolean } | "too far" | null {
  const sv = world.service;
  if (!sv || sv.ended) return null;
  const how = surfKnown(world, sv);
  return how ? { seen: masterSees(world, sv, how), rough: tooHard(world, sv), shut: world.sea.waveHeight > SURF_MOST } : "too far";
}

/** The surf is judged when their light is this near its hour (s): the sea has time to change before. ESTIMATE. */
const JUDGE_BEFORE = 1800;

/** At the pickup, before it is time to judge the surf (T235): the seconds yet to their light's hour. 0 when it is time, or the light is seen. */
function tooSoon(world: World, sv: Service): number {
  const lantern = world.lanterns?.[0];
  if (sv.how !== "take-off" || !lantern || lastSeenLantern(world) || world.t >= lantern.from - JUDGE_BEFORE) return 0;
  return lantern.from - world.t;
}

/** The master's word of the surf, once, as she closes the beach; and on a night the boat can be sent, the first lieutenant's. */
export function watchSurf(world: World): GameEvent[] {
  const sv = nightsWork(world);
  if (!sv || !world.officers.enabled) return [];
  if (sv.surfTold) return surfEases(world, sv);
  const how = surfKnown(world, sv);
  if (!how) return [];
  const before = tooSoon(world, sv);
  if (before) {
    if (sv.surfForetold) return [];
    sv.surfForetold = true;
    const seen = masterSees(world, sv, how);
    return [{ ...seen, data: { ...seen.data, before, now: tooHard(world, sv) ? "no" : "yes" } }];
  }
  sv.surfTold = true;
  const said = [masterSees(world, sv, how)];
  // "It can be done", and in the next breath too late in the tide for it (2026-12-30): with no water for her on the bar he says nothing of the surf.
  if (!tooHard(world, sv) && !tideTooLate(world)) said.push({ t: world.t, type: "SurfFair", significance: 1, data: {} });
  return said;
}

/** The boat was too much for the surf or the wind, and is so no longer: he says so, once, for the captain may be lying off waiting for it (a playtest, 2026-12-26: "nobody told me"). */
function surfEases(world: World, sv: Service): GameEvent[] {
  if (tooHard(world, sv)) { sv.surfHard ??= world.sea.waveHeight; return []; }
  if (sv.surfHard === undefined || sv.surfEased || sv.risked || !surfKnown(world, sv) || world.ships.some((v) => boatOfficerOf(v)?.duty === "landing")) return [];
  sv.surfEased = true;
  return [{ t: world.t, type: "SurfEased", significance: 2, data: {} }];
}

/** What the master would do about the boat, asked with the first lieutenant's question open: his own opinion, and the sea's part in it. Null when it is not in question. */
export function surfOpinion(world: World): "another night" | "going down" | "watch it" | "last night" | null {
  const sv = nightsWork(world);
  if (!sv || !counselUnanswered(world)) return null;
  if (sv.how !== "take-off") return "another night";
  if (sv.surfHard !== undefined && world.sea.waveHeight < 0.9 * sv.surfHard) return "going down";
  return mayComeAgain(world) ? "watch it" : "last night";
}

/** The first lieutenant's question on a night too rough for the boat, until the captain has said to risk her. */
export function surfChecks(world: World): Seen[] {
  const sv = nightsWork(world);
  if (!sv?.surfTold || !unanswered(world, sv)) return [];
  return [noticed("surf-counsel", { due: world.t, facts: counselFacts(world, sv), matter: MATTER, proposal: { kind: "risk-boat" } })];
}

/** Nine o'clock, no light shown them, and the friends gone home: the first lieutenant says so, once, and asks whether to leave it till tomorrow. */
export function goneChecks(world: World): Seen[] {
  if (!landingToMake(world) || !friendsGone(world) || whyNotAnotherNight(world) !== null) return [];
  const facts = { gone: "yes", ...(world.lanterns?.some((l) => l.dry) ? { aboard: "yes" } : lastSeenLantern(world) ? { seen: "yes" } : {}), ...lastNight(world) };
  return [noticed("friends-gone", { due: world.t, facts, matter: "our friends gone home", proposal: { kind: "another-night" } })];
}

/** Dark, with the night's work in hand, and the ship showing her lights to the coast she is not to be seen from (T218). */
export function lightsChecks(world: World): Seen[] {
  if (!world.service || world.service.ended || !world.sky?.dark || !showsLights(ours(world))) return [];
  return [noticed("lights-showing", { due: world.t, facts: {}, matter: "our lights", proposal: { kind: "darken" } })];
}

/** The boat going in to our friends, their light seen and never answered: they will not look for her, and will be late upon the beach (T241). */
export function answerChecks(world: World): Seen[] {
  const l = lastSeenLantern(world), sv = world.service, boat = errandBoat(world);
  if (!l || !boat || !sv || sv.ended || sv.how === "take-off" || l.answered !== undefined || l.met !== undefined || friendsGone(world)) return [];
  // Gone in ahead with her crew alone, she lies off till she has met them herself (before-light.ts).
  if (boatOfficerOf(boat)?.duty !== "landing" || world.patrol || world.cliff || (world.channel && boatOfficerOf(boat)?.landing?.how === "take-off")) return [];
  return [noticed("light-unanswered", { due: world.t, facts: { name: boatName(ours(world).cls, boat.id) }, matter: "their light unanswered", proposal: { kind: "answer-light" } })];
}

/** Whether the officers have spoken of a surf too rough for the boat, and the captain has not said to risk her. */
export function counselUnanswered(world: World): boolean {
  const sv = nightsWork(world);
  return !!sv?.surfTold && !sv.tellTomorrow && unanswered(world, sv);
}

/** He has said to risk her, or has shown the friends two lights for tomorrow night: either is his answer. */
const unanswered = (world: World, sv: Service): boolean => tooHard(world, sv) && !sv.risked && !toldTomorrow(world);

/**
 * The boat ordered in on a night too rough for her, and the question not answered: he asks it first, and "risk it"
 * carries out the order. Returns what the master says of the surf, if he has not said it, or null where nothing is asked.
 */
export function offerSurfCounsel(world: World, order: LandOrder | TakeOffOrder): GameEvent[] | null {
  const sv = order.kind === "take-off" ? takingOffToMake(world) : landingToMake(world), o = world.officers;
  if (!sv || !unanswered(world, sv) || !o.enabled || o.silenced.includes("surf-counsel")) return null;
  const said = sv.surfTold ? [] : [masterSees(world, sv, surfKnown(world, sv) ?? "felt")];
  sv.surfTold = true;
  o.inquiry = { ...ofKind("surf-counsel"), facts: counselFacts(world, sv), proposal: { kind: "risk-boat", order }, at: world.t, matter: MATTER, offered: true };
  return said;
}

/**
 * The passengers ordered in with no light seen from the shore (T187, 2): he asks whether to wait for it, each time they
 * are ordered in (T218), until the captain has said to send them without it. Whether he asked; the order waits in the question, and "send her in" carries it out.
 */
export function offerToWaitForLight(world: World, order: LandOrder | TakeOffOrder): boolean {
  const sv = order.kind === "take-off" ? takingOffToMake(world) : landingToMake(world), o = world.officers;
  if (!sv || sv.lightAsked || !world.lanterns?.length || lastSeenLantern(world) || world.lanterns.some((l) => l.answered !== undefined)) return false;
  if (!o.enabled || o.silenced.includes("no-light") || order.party && partyFor(world, order.kind, order.party)?.id !== sv.party) return false;
  o.inquiry = { ...ofKind("no-light"), facts: {}, proposal: { kind: "wait-for-light", order }, at: world.t, matter: "their light", offered: true };
  return true;
}

/** A boat sent for the soldiers with nobody seen on the shore yet: he asks once whether she is to go all the same; and with the four in her, whether to have them up and send her without them. */
export function asksBeforeLight(world: World, order: DeckIntent): boolean {
  const sv = world.service, o = world.officers, men = soldiersOf(world);
  if (order.kind !== "take-off" || order.without || !sv || !o.enabled || !men?.ferried || men.place || partyFor(world, "take-off", order.party)?.id !== men.id) return false;
  if (!world.lanterns?.length || friendsKnown(world) || !world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ship")) return false;
  const boat = boatMeant(world, order), four = !!world.channel && hasFour(world, boat);
  // The boats sent by one order: it is one question, and none of them goes till it is answered.
  const open = o.inquiry;
  if (open?.kind === "early-for-men" && open.at === world.t && open.proposal.kind === "send-early" && open.proposal.order.boat !== order.boat) {
    (open.proposal.also ??= []).push(order); open.facts.both = "yes";
    return true;
  }
  if ((sv.earlyAsked || sv.earlySent === world.t) && !four) return false; // asked already, or the cutter sent in ahead by this same order
  sv.earlyAsked = true;
  o.inquiry = { ...ofKind("early-for-men"), facts: four ? { four: "yes", name: boatName(ours(world).cls, boat) } : {}, proposal: { kind: "send-early", order }, at: world.t, matter: "the soldiers", offered: true };
  return true;
}

/** "Risk it": the boat may go in when she is ordered, and he does not ask again. */
export function riskTheBoat(world: World): void {
  if (!world.service) return;
  world.service.risked = true;
  delete world.service.tellTomorrow; // the boat goes in: no two lights for tomorrow
}

/** The landing in the pilot's channel: one night and no other, for the men on that beach are not there in the morning (the user, 2026-12-28). */
export const oneNight = (world: World): boolean => !!world.channel && !!world.service && world.service.how !== "take-off";
/** For the facts of what is asked and told: the last night there is, and whether it was ever the only one. */
const lastNight = (world: World): { last?: string } => (mayComeAgain(world) ? {} : { last: oneNight(world) ? "only" : "yes" });

/** Whether the orders give another night after this one (T170): the pickup's last is the 9th of December, the landing's the 30th of November. */
const LAST_NIGHT = 9, LAST_LANDING = 30;
export function mayComeAgain(world: World): boolean {
  if (oneNight(world)) return false;
  return new Date(world.epoch!).getUTCDate() < (world.service?.how === "take-off" ? LAST_NIGHT : LAST_LANDING);
}

/**
 * The last of the pickup's nights, and nothing more to be done of it: too late in the tide for a boat however near she stood in, or no boat left that will swim. Standing out to
 * sea is then leaving it. The officers asked for that and the master would not have it for want of land to stand off from, and the night could not be ended (a newcomer's play, 2026-12-30).
 */
export function lastPickupGone(world: World): boolean {
  const sv = world.service;
  if (sv?.how !== "take-off" || sv.ended || mayComeAgain(world) || world.shoreParties?.find((p) => p.id === sv.party)?.where !== "ashore") return false;
  if (world.ships.some((v) => boatOfficerOf(v)?.duty === "landing") || (world.landingsDue?.length ?? 0) > 0) return false;
  return noBoatLeft(world) || (tideTooLate(world) && !onlyTooFar(world));
}

/** And so left: they are still ashore, and no other night is given to fetch them in. */
export function leaveThemAshore(world: World): GameEvent {
  const sv = world.service!, party = world.shoreParties?.find((p) => p.id === sv.party);
  sv.ended = "left-ashore";
  return { t: world.t, type: "ServiceEnded", significance: 2, data: { how: "left-ashore", party: party?.name ?? "" } };
}

/** Why the landing cannot be left for another night now, or null if it can. */
export function whyNotAnotherNight(world: World): "no landing" | "taking off" | "over" | "landed" | "boat away" | "in the channel" | null {
  const sv = world.service;
  if (!sv) return "no landing";
  if (sv.ended) return "over";
  if (sv.how === "take-off" && !((sv.tooRough || sv.drivenOff || tooHard(world, sv) || tideTooLate(world) || toldTomorrow(world)) && mayComeAgain(world))) return "taking off";
  if (world.ships.some((v) => boatOfficerOf(v)?.duty === "landing") || (world.landingsDue?.length ?? 0) > 0) return "boat away";
  if (sv.how === "take-off") return null;
  if ((channelStage(world) ?? "offing") !== "offing") return "in the channel";
  return landingToMake(world) ? null : "landed";
}

/** The last of the landing's nights: the master says so, and asks before it is given up. On the others nothing is asked: one night is as good as another (the user, 2026-12-26). */
export function offerToLeaveNight(world: World): boolean {
  if (!landingToMake(world) || mayComeAgain(world) || !world.officers.enabled || noBoatLeft(world)) return false;
  world.officers.inquiry = { ...ofKind("leave-the-night"), facts: { ...lastNight(world) }, proposal: { kind: "another-night" }, at: world.t, matter: "the last of the nights", offered: true };
  return true;
}

/** The night left for another by the captain's word: the service's end at once, or null where it cannot be. */
export function leaveForTonight(world: World): GameEvent | null {
  if (whyNotAnotherNight(world) !== null) return null;
  world.service!.ended = "refused";
  world.officers.inquiry = null;
  return { t: world.t, type: "ServiceEnded", significance: 2, data: { how: "refused", party: "", ...(world.service!.unsignalled ? { unsignalled: true } : toldTomorrow(world) ? { told: true } : friendsHome(world) ? { home: "alarm" } : friendsGone(world) ? { home: "hour" } : {}), ...(mayComeAgain(world) ? {} : { last: oneNight(world) ? "only" : true }), rough: !!world.service!.tooRough || tooHard(world, world.service!) } };
}

/** Whether the officers would call the wind or the sea too much for a boat now. */
export const tooHardNow = (world: World): boolean => !!world.service && (tooHard(world, world.service) || world.sea.waveHeight > SURF_MOST);
