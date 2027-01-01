/**
 * Men brought off a beach by loads (docs/design/the-pilots-channel.md, "Why the ship goes in", RB1 to RB4; the user, 2026-12-28): more than the
 * boat holds, so that she goes to and fro until all are aboard, or the captain calls her off it. How many have come is known as they climb the side.
 *
 * They come down to the beach once the passengers have been landed and met. A boat ordered in for them is kept to the work: alongside, she is emptied
 * and goes again. Once she could not be back in time for the ship to be got out over the bar, she lies alongside, and it is the captain who sends her.
 *
 * What ends it for the night is the water (T277; the user, 2026-12-29). Between the pool and the beach is a flat as high as the sands, and when the ebb leaves too little on it
 * to float a boat there is only mud, to a man's waist. The officer of the boat that finds it so reports it, once. Nor will the morning's flood serve: whoever is not
 * fetched by midnight has his officer's orders to disperse and hide.
 */
import * as Maths from "../core/maths.ts";
import { skyPlace } from "../core/sky.ts";
import { barWater, BOAT_AHEAD, channelStage, outByLine, outsideTheBar } from "./channel.ts";
import { waitsAstern } from "./berths.ts";
import { gunSeats } from "./boat-guns.ts";
import { boatInPlace, boatName, boatOfficerName, boatVessel, forgetErrand, hoistOutNext, hoistOutToTow, shoreBoat, tacklesBusy } from "./boats.ts";
import { tackleOf } from "./anchors.ts";
import { boatWorkInHand, dropLandAfter, landAfterOf, landsAfter, laterOf, setLandAfter, setLater, strikeOff, waitsFor } from "../crew/boats.ts";
import { boatCrew, boatHolds } from "../ship/boat-holds.ts";
import { boatOfficerOf, emptiesSlower, type Said } from "./boat-officer.ts";
import { bearingTo } from "../core/relative.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { KNOT, toKnots } from "../core/units.ts";
import { followsUs } from "./leaving-boat.ts";
import { hasFour, meetFriends } from "./before-light.ts";
import { friendsGone } from "./lanterns.ts";
import { onSand } from "./channel-sand.ts";
import { LADEN, onErrand, PER_HEAD, placeOf, PULL_RECKONED, sendToLand, SHOVES_OFF, type Landing, type ShoreParty } from "./landing.ts";
import { afloatAtWork, AT_WORK, awayAtWork, holdAtSand, JOLLY, LAUNCH, manAtSide, pullFor, pullHome, THERE } from "./boat-at-work.ts";
import { aimAbout, ANCHORS } from "./kept.ts";
import { ours, type World } from "./world.ts";
import { depthAt, tideHeight } from "../coast/coast.ts";
import { byTheLine, onTheLine, PILOTS_FLAT } from "../coast/pilots-bay.ts";
import type { Pt } from "../core/shapes.ts";
import { seatedIn } from "./seats.ts";
import type { ShipClass } from "../ship/types.ts";
import { CUTTER } from "../ship/classes/cutter.ts";
import { hurtKnown, hurtThere, intoHer, upTheSide } from "./hurt-first.ts";
import { inLaunch, haveThemUp, staysInHer } from "./launch-full.ts";
import { backTold, cutterBack, howHeTookIt, nobodyUp, OVER_MUD, putBack, stepLeave, turnedAway, wordAtBeach, type Leave } from "./kergoat-leave.ts";
import { comesOff, goesByOrder, goesWithHer, hurtData, seenFromBoat, seenInGlass, theirOfficerComes, type BeachTold } from "./beach-seen.ts";

/** So many in a boat at the side, and when the last of them is up (game time). */
export interface ComingUp { load: number; hurt?: number; until: number }

/** What a party brought off by loads has besides (`ShoreParty.ferried`). */
export interface Ferried {
  /** How many are aboard the ship, up the side and counted; and how many of those are hurt. */
  aboard: number;
  hurtAboard?: number;
  /** How many of the party are hurt or sick, as the ship knows it, and go before the others (hurt-first.ts). */
  hurt?: number;
  /** How it truly is with them, till their officer has told it: the party's `count` is what the captain was given. */
  unknown?: { count: number; hurt: number };
  /** The boat kept going to and fro for them. */
  boat?: string;
  /** The boats alongside with men coming up out of them, by the boat: the cutter, or whichever has come back from the beach by herself (`beginToComeUp`). The jolly boat and the launch at their work keep theirs in `Shuttle`. */
  sides?: Record<string, ComingUp>;
  /** Where their officer is, once he has been aboard (beach-seen.ts); what has been told of the beach; and the captain has been answered that the hurt go first. */
  leader?: "aboard" | "ashore";
  seenDone?: BeachTold[];
  refused?: true;
  /** Their officer has asked the captain's leave to bring them aboard, and how that stands (kergoat-leave.ts). */
  leave?: Leave;
  /** When they come down to the beach, unmet (game time). */
  downAt?: number;
  /** The boat with the four to land has the captain's order for the soldiers as well: she waits there, and takes in the first of them. */
  stays?: string;
  /** The cutter has brought some of them aboard (the officer who had her tells of it on the passage). */
  cutterHad?: true;
  /** So many of those counted aboard are in the launch, in tow astern (launch-full.ts). */
  towed?: number;
  /** Whoever has not been fetched by this (game time) has his officer's orders to disperse and hide: the French walk the sands at low water. */
  until?: number;
  /**
   * The ship outside the sands: how many will have come off when those who have come down to the beach are aboard. Their officer brings down as many as two boats hold, and keeps the
   * rest in the wood (the user, 2026-12-28: "only one boatload"; they come down "as soon as the ship makes it into the pool"). Absent, they have all come down, or none yet.
   */
  most?: number;
  /** A boat of ours lying off the beach is in talk with the friends till then; and when she had met them, with the four not landed yet (before-light.ts). */
  parley?: number;
  contact?: number;
  /** She has lain inside, and they have seen her: all of them come down. */
  seen?: true;
  /** The captain has been told that there is no water left to bring a boat to them, and that they must be left. */
  left?: true;
  /** The boats held alongside for the tide, and the captain told of it; at his word one boat more goes, and he is asked again. */
  held?: "told" | "go";
  /** The captain means to take the ship out while they are at it, and has told the boats to meet her outside the bar (channel-meet.ts): the ship's tide is no matter to them. */
  outside?: true;
  /** He has said that the four are aboard yet, the boats told to meet us outside; and how many were on the beach when everybody was called back. */
  toldFour?: true;
  toldLeft?: number;
  /** He has said at what speed the jolly boat could come up with the ship under way. */
  slowSaid?: true;
  /** The launch once sent for them, by whosever thought it was; and the captain would not have her (launch-offer.ts). */
  launchAsked?: true;
  launchNo?: true;
  /** The jolly boat put to it too, and the launch (T289): `shuttleOf`. */
  jolly?: Shuttle;
  launch?: Shuttle;
}

/**
 * The jolly boat or the launch going to and fro: what she is about. She is a vessel, and is pulled where this sends her (boat-at-work.ts); `x` and `y` say where she has come to. There is one
 * place on the boat rope, and it is the cutter's: she comes to the other side.
 */
export interface Shuttle {
  stage: "lowering" | "in" | "loading" | "out" | "emptying";
  x: number;
  y: number;
  until?: number;
  load?: number;
  hurt?: number;
  /** The launch aboard yet, or in the tackles: the hands have her out in her turn, and `until` is when they look to have her manned. */
  tackles?: true;
  /** Coming out, and over the bar. */
  over?: true;
  /** Over the edge of the flat before the beach, there being water enough. */
  flat?: true;
  /** In at the beach, lying off it till the men come down. */
  waits?: true;
  /** Sent in ahead by the captain, to wait for them there: whether or not the four are on their way. */
  early?: true;
  /** Called off it: alongside and emptied, she is done; or she takes the pilot to the bar, to lie there or to lead. */
  then?: "home" | "lie" | "lead";
  /** Going back to the beach with the men who are in her, the captain not having them as they came (kergoat-leave.ts); and they are out of her there, or over the mud before it. */
  back?: "going" | "done" | "mud";
}

/** How many of them there are, as Captain d'Auvergne has it (the user, 2026-12-28; the-royalists.md): their officer tells of the others when he comes (hurt-first.ts). */
export const SOLDIERS = 120;
/** The passengers with nobody to meet them, the soldiers are this much longer in coming down (s). ESTIMATE. */
const UNMET_LATE = 1200;
/** To weigh, turn her head and take her out over the bar (s): he reckons on it when he counts the tide. ESTIMATE, from the nights measured (thirty-three minutes from the pool). */
export const GETTING_OUT = 2400;

/** They watch from under the trees for a ship at anchor in the pool, and show their light so soon after (s). ESTIMATE. */
const SEE_HER = 60;
/** The sun is down when it is so far below the horizon (deg): its edge is gone. */
const SET = -0.8;
/** The friends come down as she anchors among the sands, from sunset on (the user, 2026-12-28); for a ship that does not come in they keep to the hour agreed. */
function watchForHer(world: World): void {
  const l = world.lanterns?.[0];
  if (!l || world.t >= l.from - SEE_HER || !world.channel || !ours(world).crew.moored || outsideTheBar(world) || !world.origin || !world.epoch) return;
  if (skyPlace("sun", world.epoch + world.t * 1000, world.origin).altitude < SET) l.from = world.t + SEE_HER;
}

/** The party to be brought off by loads, if the level has one. */
export const soldiersOf = (world: World): ShoreParty | null => world.shoreParties?.find((p) => p.ferried) ?? null;

/** The boats that go to and fro from a place of their own at the side, and not from the boat rope: what one of them is about; and those that are at it. */
export const shuttleOf = (f: Ferried | null | undefined, id: string): Shuttle | undefined => (id === JOLLY ? f?.jolly : id === LAUNCH ? f?.launch : undefined);
export const shuttles = (f: Ferried | null | undefined): string[] => AT_WORK.filter((id) => shuttleOf(f, id));
export function setShuttle(f: Ferried, id: string, b?: Shuttle): void { const k = id === LAUNCH ? "launch" : "jolly"; if (b) f[k] = b; else delete f[k]; }
/** Off the work: she is no longer sent for them. */
export const endShuttle = (f: Ferried, id: string): void => setShuttle(f, id);
/** A boat of ours is at the work, whichever she is. */
export const atFerry = (f: Ferried | null | undefined): boolean => !!f?.boat || shuttles(f).length > 0;

/** How many soldiers a boat carries at a time, beside the men who pull and steer her: what she holds by the one rule for it (ship/boat-holds.ts). */
export function holdsOf(cls: ShipClass, boatId: string): number {
  const b = cls.boats?.find((x) => x.id === boatId);
  return b ? Math.max(1, boatHolds(b) - boatCrew(b)) : 0;
}

/** The same as she is: the launch with the carronade in her bow (boat-guns.ts) has the room of eight men fewer. */
export function carriesOff(world: World, boatId: string): number {
  const cls = ours(world).cls, b = cls.boats?.find((x) => x.id === boatId);
  return b ? Math.max(1, holdsOf(cls, boatId) - gunSeats(world, b)) : 0;
}

/** The boats with men coming up out of them, but for those at their work. */
export const comingUp = (f: Ferried | null | undefined): [string, ComingUp][] => Object.entries(f?.sides ?? {});

/** Those in our boats, from the beach to the ship's side. */
function inBoats(world: World, f: Ferried): number {
  return world.ships.reduce((n, v) => n + (boatOfficerOf(v)?.landing?.load ?? 0), 0) + (world.landingsDue ?? []).reduce((n, d) => n + (d.landing.load ?? 0), 0) + comingUp(f).reduce((n, [, s]) => n + s.load, 0) + shuttles(f).reduce((n, id) => n + (shuttleOf(f, id)!.load ?? 0), 0);
}
/** Nobody is on the beach yet, for those still to come are in our boats: it is said so. */
const inTheBoats = (world: World, f: Ferried): { coming?: true } => (onBeach(world) === 0 && inBoats(world, f) > 0 ? { coming: true } : {});
/** The hour gone by at which they disperse. */
const dispersed = (world: World, f: Ferried): boolean => f.until !== undefined && world.t >= f.until;
/** A boat on her way in for them, or at the beach, who may yet have a load of them. */
function goingIn(world: World, f: Ferried): boolean {
  return shuttles(f).some((id) => { const j = shuttleOf(f, id)!; return !j.then && (j.stage === "lowering" || j.stage === "in" || j.stage === "loading"); }) || world.ships.some((v) => { const l = boatOfficerOf(v)?.landing; return l?.how === "take-off" && !l.done && l.flat !== "turned"; });
}
/** Whether no more of them can be had tonight, whoever is left: their officer will not send them (kergoat-leave.ts); or the water has gone from before the beach, and the captain knows it; or they have dispersed. */
export const soldiersGone = (world: World): boolean => { const p = soldiersOf(world), f = p?.ferried; return p?.where === "ashore" && (turnedAway(f) || dispersed(world, f!) || (!!f!.left && !goingIn(world, f!))); };

/** As many as two boats hold: so many are brought down to the open sand for a ship that lies outside. */
export const oneLoad = (world: World): number => [...new Set([shoreBoat(world), JOLLY])].reduce((n, id) => n + carriesOff(world, id), 0);
/** How many their officer keeps in the wood, there being no ship in the pool. */
export function inTheWood(world: World): number { const p = soldiersOf(world); return p?.where === "ashore" && p.ferried!.most !== undefined && !soldiersGone(world) ? p.count - p.ferried!.most : 0; }
/** Who comes down to the beach, by where the ship lies. */
function comeDown(world: World, p: ShoreParty): void {
  const f = p.ferried!;
  if (!world.channel || f.seen) return;
  if (!outsideTheBar(world) && (ours(world).crew.moored || channelStage(world) === "pool")) { f.seen = true; delete f.most; }
  else if (p.place) f.most ??= Math.min(p.count, f.aboard + inBoats(world, f) + oneLoad(world));
}

/** How many are still to come aboard, those in a boat among them, and not those kept in the wood. Once the rest have gone up from the beach, those in a boat alone. */
export function ferryLeft(world: World): number {
  const p = soldiersOf(world);
  return !p || turnedAway(p.ferried) ? 0 : soldiersGone(world) ? inBoats(world, p.ferried!) : (p.ferried!.most ?? p.count) - p.ferried!.aboard;
}

/** How many are on the beach, those in the boats left out. */
export function onBeach(world: World): number {
  const p = soldiersOf(world), f = p?.ferried;
  // Not to be had, they are there yet till he has been put on shore, and takes them up into the wood again.
  if (f && turnedAway(f)) return f.leave!.ashore || !p.place ? 0 : (f.most ?? p.count) - inBoats(world, f);
  return f ? ferryLeft(world) - inBoats(world, f) : 0;
}

/** How many a boat at the beach takes in: her fill, or what is left there. */
export function loadFor(world: World, boatId: string): number {
  const p = soldiersOf(world), f = p?.ferried;
  return !f || turnedAway(f) || dispersed(world, f) ? 0 : Math.min(carriesOff(world, boatId), (f.most ?? f.unknown?.count ?? p.count) - f.aboard - inBoats(world, f));
}
/** The load that a boat at the beach takes in now, and how many of them are hurt: those go first. */
export function takesIn(world: World, boatId: string): { load: number; hurt?: number } {
  const load = loadFor(world, boatId), hurt = Math.min(load, hurtThere(world));
  return { load, ...(hurt ? { hurt } : {}) };
}

/** A trip there and back, and up the side (s), as he reckons it; `from`, where the ship lies for it. */
export function tripTakes(world: World, party: ShoreParty, boatId: string, from: Pt = ours(world).ship): number {
  const me = from, place = placeOf(world, party.place ?? "") ?? world.shorePlaces?.[0];
  if (!place) return 0;
  const load = loadFor(world, boatId), hurt = Math.min(load, hurtKnown(world));
  return (2 * Maths.hypot(place.x - me.x, place.y - me.y)) / PULL_RECKONED + intoHer(load, hurt) + upTheSide(load, hurt);
}

/** When a boat sent in from the ship as she stands out would be up with her again (game time), the ship going on as she does: a stern chase, but for as long as she is in the channel only. */
export function backUnderWay(world: World, party: ShoreParty, boatId: string): number {
  const me = ours(world).ship, there = tripTakes(world, party, boatId) / 2, on = Math.max(0, me.u) * there, room = Math.max(0, byTheLine(me).along - OVER_BAR);
  return world.t + 2 * there + Math.min(on, room) / PULL_RECKONED;
}

/** Whether a boat sent now would be back too late for the ship to go out over the bar on this tide; false where there is no bar, or it has shut already, or she is fast on the sand and will not go out on this tide in any case (T284: a boat was kept back for it). */
export function tooLateFor(world: World, party: ShoreParty, boatId: string): boolean {
  const bar = barWater(world), sand = onSand(world);
  if (sand && !sand.lifts) return false;
  return !!bar && !outsideTheBar(world) && world.t >= bar.from && world.t < bar.until && world.t + tripTakes(world, party, boatId) + GETTING_OUT > bar.until;
}

/** How long a boat sent now is in getting to the beach (s), from where the ship lies. */
const inThere = (world: World, party: ShoreParty, from: Pt): number => { const place = placeOf(world, party.place ?? "") ?? world.shorePlaces?.[0]; return place ? Maths.hypot(place.x - from.x, place.y - from.y) / PULL_RECKONED : 0; };
/** What a boat floats in with her men in her (m). */
const floatsIn = (world: World, boatId: string): number => (boatId === JOLLY ? FLOATS_IN : (boatVessel(world, boatId)?.cls ?? CUTTER).hull.draught + LADEN);
/** The launch wanted for an anchor: laying one out, or told to. That comes first (T289). */
export function wantedForAnchor(world: World, id: string): boolean {
  const duty = boatOfficerOf(boatVessel(world, id))?.duty;
  return id === LAUNCH && (tackleOf(ours(world)).some((a) => a.work?.kind === "lay-out") || aimAbout(world, ANCHORS)?.want === "lay-out" || duty === "laying-out" || (duty === "returning" && !onLanding(world, id)));
}
/** Away to put the passengers ashore, or back from it and her officer not yet come up. */
export const onLanding = (world: World, id: string): boolean => boatOfficerOf(boatVessel(world, id))?.duty === "landing" || !!world.landingsDue?.some((d) => d.boat === id);
/** She goes to her work from a place of her own at the side: the jolly boat and the launch, but for one that has the passengers, or has men in her from that trip. */
export const byHerself = (world: World, id: string): boolean => AT_WORK.includes(id) && !onLanding(world, id) && !hasFour(world, id) && !soldiersOf(world)?.ferried?.sides?.[id];
/** She has the captain's order to go for the soldiers, and to go again: kept for the jolly boat and the launch, when they are about something else first, with what is to be done with them next. */
export const toldToGo = (world: World, id: string): boolean => soldiersOf(world)?.ferried?.boat === id || laterOf(ours(world).boats, id)?.then === "ashore" || (!!shuttleOf(soldiersOf(world)?.ferried, id) && !shuttleOf(soldiersOf(world)?.ferried, id)!.then);
export function tellToGo(world: World, id: string): void {
  if (AT_WORK.includes(id)) setLater(ours(world).boats, id, "ashore", world.t); else soldiersOf(world)!.ferried!.boat = id;
}
/**
 * When the ebb leaves too little water on the flat before the beach to float her with men in her (game time): gone by already on a falling tide, it is long past; and there is no end to it
 * where there is no such flat, or while the flood is making. The tide's hour and her draught, and nothing else.
 */
export function flatDries(world: World, boatId: string = shoreBoat(world), from = world.t): number {
  if (!world.channel) return Infinity;
  const at = ours(world).ship, on = (t: number) => tideHeight(world, t, at) >= PILOTS_FLAT.dries + floatsIn(world, boatId);
  if (!on(from)) return tideHeight(world, from + 600, at) < tideHeight(world, from, at) ? -Infinity : Infinity;
  let t = from;
  for (const end = t + 13 * 3600; on(t + 60) && t < end;) t += 60;
  return t;
}
/** Her fill of men into her at the beach, with so many of the hurt there to go first, and out over the flat again (s). */
function loads(world: World, boatId: string, hurt: number): number { const n = carriesOff(world, boatId); return intoHer(n, Math.min(n, hurt)) + SHOVES_OFF + PILOTS_FLAT.wide / PULL_RECKONED; }
/** A boat comes to the edge of the flat, or is upon it. */
export const onFlat = (world: World, at: Pt): boolean => !!world.channel && byTheLine(at).along >= PILOTS_FLAT.along - EDGE;
/** With the four in her: whether she can be in, put them out and be off again with water under her (the user, 2026-12-30: she turns back with them as she does for a load of men). */
export const flatServesFour = (world: World, boatId: string, count: number): boolean => world.t + (2 * PILOTS_FLAT.wide) / PULL_RECKONED + count * PER_HEAD.passengers + SHOVES_OFF <= flatDries(world, boatId);
/** Ordered in with them now, those who are not in her yet having so long still to get down (s): whether she would find too little water when she came to the flat, and turn back. */
export function tooLateForFour(world: World, boatId: string, count: number, getting = 0): boolean {
  const party = soldiersOf(world);
  return !!world.channel && !!party && world.t + getting + inThere(world, party, ours(world).ship) + PILOTS_FLAT.wide / PULL_RECKONED + count * PER_HEAD.passengers + SHOVES_OFF > flatDries(world, boatId);
}
/**
 * The latest that a boat may shove off with them (game time): for there to be water for her at the beach; and with the ship inside the bar and the bar open, for her to be back before the ship must be weighed
 * (`bar`), where that is the sooner.
 */
export function lastForFour(world: World, count: number, boatId: string): { by: number; bar?: true } {
  const party = soldiersOf(world)!, pull = inThere(world, party, ours(world).ship), out = count * PER_HEAD.passengers + SHOVES_OFF, bar = outsideTheBar(world) ? null : barWater(world);
  const water = flatDries(world, boatId) - pull - PILOTS_FLAT.wide / PULL_RECKONED - out, weighs = bar && world.t >= bar.from ? bar.until - GETTING_OUT - 2 * pull - out : Infinity;
  return weighs < water && weighs > world.t ? { by: weighs, bar: true } : { by: water };
}
/** Whether she can be in over it, put out those whom she is taking back, and be off it again with water under her (kergoat-leave.ts). */
export const flatServesBack = (world: World, boatId: string, load: number, hurt?: number): boolean => world.t + (2 * PILOTS_FLAT.wide) / PULL_RECKONED + intoHer(load, hurt) + SHOVES_OFF <= flatDries(world, boatId);
/** At the edge of it: whether she can be in, take her men and be off it again with water under her. */
export const flatServes = (world: World, party: ShoreParty, boatId: string): boolean => !dispersed(world, party.ferried!) && world.t + PILOTS_FLAT.wide / PULL_RECKONED + loads(world, boatId, hurtThere(world)) <= flatDries(world, boatId);
/**
 * The ship lying outside, there is water for one trip and no second, and it was so agreed ashore: their officer has as many as two boats hold waiting with the friends who meet the four, and
 * they go into the boat as the four come out of her (T277). How many go into this one; none for a ship in the pool, to whom they come down when they are sent for,
 * unless the captain has told her officer to wait for them (`stays`).
 */
export function waitingWithFriends(world: World, boatId: string, place: string): number {
  const p = soldiersOf(world), f = p?.ferried;
  if (!f || !world.channel || p.where !== "ashore" || turnedAway(f) || dispersed(world, f) || ((f.seen || !outsideTheBar(world)) && f.stays !== boatId)) return 0;
  delete f.stays;
  p.place ??= place;
  comeDown(world, p);
  return world.t + loads(world, boatId, hurtThere(world)) <= flatDries(world, boatId) ? loadFor(world, boatId) : 0;
}
/** Outside with the four yet to be landed: how many of the men the boats bring back with them, sent in so long (s) from now, if both go. */
export function loadWithFour(world: World, awayIn: number, boats: readonly string[], from: Pt = ours(world).ship): number {
  const p = soldiersOf(world), four = world.shoreParties?.find((x) => x.kind === "passengers");
  if (!p || !four) return 0;
  return boats.reduce((n, id) => n + (world.t + awayIn + four.count * PER_HEAD.passengers <= lastToBeach(world, p, id, from) ? carriesOff(world, id) : 0), 0);
}
/** The last that a boat may leave a ship lying at `from`, and have a load of them (game time). */
export function lastToBeach(world: World, party: ShoreParty, boatId: string, from: Pt = ours(world).ship): number {
  return Math.min(party.ferried?.until ?? Infinity, flatDries(world, boatId) - loads(world, boatId, hurtKnown(world))) - inThere(world, party, from);
}
/**
 * How many trips there is time for, for each boat that goes to and fro from `from` with the others, the first of hers begun so `late` (s): back by `by`, where there is such an hour, and with water at the beach to bring her
 * load off it. The hurt go first, whichever boat is there, so that the later trips are the quicker. No end to them, where nothing sets one.
 */
export function tripsInTime(world: World, boats: readonly { id: string; late: number }[], from: Pt, by = Infinity): Record<string, number> {
  const p = soldiersOf(world), out: Record<string, number> = {};
  if (!p) return out;
  const pull = inThere(world, p, from), until = p.ferried?.until ?? Infinity, all = boats.map(({ id, late }) => ({ id, at: world.t + late, holds: carriesOff(world, id), dries: flatDries(world, id) }));
  let hurt = hurtKnown(world);
  for (const b of all) out[b.id] = Math.min(by, until, b.dries) === Infinity ? Infinity : 0;
  for (let going = all.filter((b) => out[b.id] === 0); going.length;) {
    const b = going.reduce((x, y) => (y.at < x.at ? y : x)), h = Math.min(b.holds, hurt), back = b.at + 2 * pull + intoHer(b.holds, h) + upTheSide(b.holds, h);
    if (back > by || b.at > Math.min(until, b.dries - loads(world, b.id, hurt)) - pull) { going = going.filter((x) => x !== b); continue; }
    out[b.id]! += 1; b.at = back; hurt -= h;
  }
  return out;
}
/** Whether a boat sent now would find too little water to come to them, or nobody there. */
export const tooShoalFor = (world: World, party: ShoreParty, boatId: string): boolean => world.t > lastToBeach(world, party, boatId);

export { JOLLY, LAUNCH };
/** To lower her with her crew (s), the pilot, the pole and the lantern too when she goes to the bar (channel-lead.ts); and the least water she floats in, laden (m). ESTIMATES. */
const LOWERED_IN = 240, FLOATS_IN = 0.5;
/** So near the place where she would touch (m, from her middle), her bow is on the sand. */
const TOUCHES = 4;
/** Waiting for the men, so far outside it (m), as the cutter does (landing.ts). */
const LIES_OFF = 20;
/** So near the edge of the flat (m) her officer sees how the water stands on it. ESTIMATE. */
const EDGE = 10;
/** Lying in the water already, rigged, she has only to be hauled up and manned (s): as a boat is from the tackles (crew/boats.ts). */
export const MANNED_IN = 120;
/** The bar is behind her from here on, standing in; and from there on, coming out (m along the pilot's line). */
const INSIDE_BAR = -1200, OVER_BAR = -1750;
/** So far to one side of the pilot's line (m) no ship lies in his channel. */
const ASIDE = 300;
/** Where a boat steers for on her way between a ship outside the sands and the beach: along the pilot's channel, and not across the banks to either side of it. */
function byChannel(world: World, from: Pt, to: Pt): Pt {
  if (!world.channel) return to;
  const a = byTheLine(from).along, b = byTheLine(to).along, out = outByLine(world, from, to);
  if (out) return out;
  // Both outside the bar, there is no channel between them: she was sent back in from beside the ship, for the ship's lying a yard further in than she.
  if (a <= OVER_BAR && b <= OVER_BAR) return to;
  if (a < OVER_BAR && b > OVER_BAR) return onTheLine(OVER_BAR + 1);
  return b > a && a < INSIDE_BAR ? onTheLine(a + BOAT_AHEAD) : to;
}

/** The jolly boat or the launch put to it. Not if the one is away with her light, or the other wanted for an anchor; nor if she is at it already. */
export function sendShuttle(world: World, id: string, early = false): "sent" | "at it" | "pilot" | "anchor" {
  const f = soldiersOf(world)!.ferried!, me = ours(world).ship, had = shuttleOf(f, id);
  if (id === JOLLY && (world.channel?.guide?.stage ?? "alongside") !== "alongside") return "pilot";
  if (wantedForAnchor(world, id)) return "anchor";
  if (id === LAUNCH) { f.launchAsked = true; delete f.launchNo; }
  if (id === LAUNCH && f.towed) { haveThemUp(world, "in"); return "sent"; } // those in her first
  if (had && !had.then) return "at it";
  if (had) delete had.then;
  else {
    const tackles = id === LAUNCH && !(boatVessel(world, id) && ours(world).boats.work?.boat !== id);
    setShuttle(f, id, { stage: "lowering", x: me.x, y: me.y, until: world.t + (tackles ? offTheBooms(world, id) : fromTheWater(world, true, id)), ...(tackles ? { tackles: true as const } : {}) });
  }
  if (early) shuttleOf(f, id)!.early = true;
  return "sent";
}
export const sendJolly = (world: World, early = false): "sent" | "at it" | "pilot" => sendShuttle(world, JOLLY, early) as "sent" | "at it" | "pilot";

/** The launch got out by the hands at the tackles, now or in her turn: how long till she is manned (s). She is not to take the cutter's place on the boat rope. */
function offTheBooms(world: World, id: string): number {
  const b = ours(world).boats;
  forgetErrand(ours(world), id);
  if (b.work?.boat === id && b.work.kind === "hoist-out") { b.towOut = id; return boatWorkInHand(b)!.left; }
  const now = hoistOutToTow(world, id), r = now.ok || now.why !== "in hand" ? now : hoistOutNext(world, id, true, true, true);
  return r.ok ? r.seconds : LOWERED_IN;
}
/** Manned at the tackles (boats.ts), she goes to her place at the side, and in for them. False if it was not for this that she was hoisted out. */
export function mannedForWork(world: World, id: string): boolean {
  const b = shuttleOf(soldiersOf(world)?.ferried, id);
  if (!b?.tackles) return false;
  delete b.tackles;
  b.until = world.t;
  manAtSide(world, true, id);
  return true;
}

/** Hoisted out already, and lying alongside or astern: it is that boat that goes, and none is left there (the second newcomer: told that she was ten yards off, when she lay at the bar). How long till
 * she is away with her crew (s): sooner than from the davits. `muffled`, her oars are. */
export function fromTheWater(world: World, muffled: boolean, id = JOLLY): number {
  const boats = ours(world).boats, b = boats.boats[id];
  // Whatever the hands were doing with her is this now.
  if (boats.work?.boat === id) { boats.work = null; if (!boatVessel(world, id) && b) b.stage = "stowed"; }
  strikeOff(boats, id);
  forgetErrand(ours(world), id);
  if (!b || !boatVessel(world, id)) return LOWERED_IN;
  const ready = b.stage === "afloat" ? MANNED_IN : LOWERED_IN;
  b.stage = "afloat";
  manAtSide(world, muffled, id);
  return ready;
}

/**
 * Where a boat takes the ground, pulling from the ship to the place. In the pilot's bay she goes in by his channel, and the edge is where it shoals, inside the bar: looked
 * for on the straight line from the ship, it leapt a quarter of a mile from the one bank to the other as she swung to her anchor, and the boat rowed to and fro after it for
 * an hour (played as told, 2026-12-28). The cove lies to one side of that line: for the last of the way she pulls straight for it, and the edge is looked for on that.
 */
function edgeAt(world: World, place: Pt, from: Pt, floats: number): Pt {
  if (world.channel) {
    const turns = byTheLine(place).along - STRAIGHT_IN, along = byTheLine(from).along;
    for (let m = Math.max(INSIDE_BAR, along); m < turns; m += 5) if (depthAt(world, onTheLine(m)) < floats) return onTheLine(m);
    return shoalsOn(world, along < turns ? onTheLine(turns) : from, place, floats);
  }
  return shoalsOn(world, ours(world).ship, place, floats);
}

/** So far from the cove (m, along the pilot's line) she leaves the line and pulls straight in to it. ESTIMATE. */
const STRAIGHT_IN = 200;
/** The first place on the straight way from one point to another with too little water to float her; the other, if there is none. */
function shoalsOn(world: World, from: Pt, to: Pt, floats: number): Pt {
  const d = Maths.hypot(to.x - from.x, to.y - from.y) || 1, at = (m: number) => ({ x: from.x + ((to.x - from.x) * m) / d, y: from.y + ((to.y - from.y) * m) / d });
  for (let m = 0; m < d; m += 2) if (depthAt(world, at(m)) < floats) return at(m);
  return to;
}

/** Which way her head lies when she has taken the sand: square to the shore. */
const inward = (from: Pt, beach: Pt & { seaward?: number }): number => norm360(beach.seaward === undefined ? bearingTo(from, beach) : beach.seaward + 180);
/** Outside the place where she would touch. */
function lyingOff(from: Pt, beach: Pt & { seaward?: number }, edge: Pt): Pt {
  const a = (inward(from, beach) * Math.PI) / 180;
  return { x: edge.x - LIES_OFF * Maths.sin(a), y: edge.y - LIES_OFF * Maths.cos(a) };
}

/** She keeps to the pilot's line till she is up with the place where she leaves it for the cove. */
function inByTheLine(world: World, from: Pt, beach: Pt, edge: Pt, next: Pt): Pt {
  if (!world.channel || next !== edge) return next;
  const along = byTheLine(from).along, turns = Math.min(byTheLine(beach).along - STRAIGHT_IN, byTheLine(edge).along);
  return along < turns - THERE ? onTheLine(Math.min(turns, along + BOAT_AHEAD)) : edge;
}

/** Where a boat comes to the beach: the launch along the sand from the others, for three of them to lie there together. */
function beachOf(world: World, p: ShoreParty, id: string) {
  const at = placeOf(world, p.place ?? "") ?? world.shorePlaces?.[0];
  if (!at || id !== LAUNCH) return at;
  const along = ((at.seaward ?? 0) + 90) * (Math.PI / 180);
  return { ...at, x: at.x + ABREAST * Maths.sin(along), y: at.y + ABREAST * Maths.cos(along) };
}
/** So far along the sand from the others (m). ESTIMATE: room for the oars of both. */
const ABREAST = 14;
/** The four are on their way in, or ordered in; and they are not away from the ship's side yet. */
export const fourGoIn = (world: World): boolean => onErrand(world, "land") || !!landsAfter(ours(world).boats);
export const fourEmbark = (world: World): boolean => !!landsAfter(ours(world).boats) || !!seatedIn(world) || !!ours(world).boats.seatAfter || world.ships.some((v) => { const l = boatOfficerOf(v)?.landing; return l?.how === "land" && l.stage === "embarking"; });
/** The jolly boat or the launch may go in with the cutter that has the four, or after her, and lie off the beach till the men come down to it. */
export const goesWithFour = (world: World, party: ShoreParty): boolean => !!world.channel && !party.place && (fourGoIn(world) || fourEmbark(world) || party.ferried!.downAt !== undefined);

function stepShuttle(world: World, p: ShoreParty, id: string): Said[] {
  const f = p.ferried!, b = shuttleOf(f, id)!, me = ours(world).ship, due = b.until !== undefined && world.t >= b.until;
  if (b.tackles) {
    b.x = me.x; b.y = me.y;
    const boats = ours(world).boats;
    if (boats.work?.boat !== id && !waitsFor(boats, id)) endShuttle(f, id); // stove, or the hands called off her
    return [];
  }
  // In the water for the last of it, while her people get into her.
  const v = b.stage !== "lowering" ? awayAtWork(world, b, true, id) : world.t >= b.until! - MANNED_IN ? manAtSide(world, true, id) : afloatAtWork(world, id);
  if (v) { b.x = v.ship.x; b.y = v.ship.y; const w = boatOfficerOf(v)?.work; if (w && b.load) w.load = b.load; else if (w) delete w.load; }
  if (b.stage === "lowering") { if (!v) { b.x = me.x; b.y = me.y; } if (v && due && (p.place || b.early || !fourEmbark(world))) { b.stage = "in"; delete b.until; } return []; }
  if (b.stage === "in") {
    if (b.then && !b.back) { b.stage = "out"; return []; } // called back before she was in
    if (!p.place && !b.early && !fourGoIn(world) && f.downAt === undefined) { b.stage = "out"; return []; } // the four not to be landed after all
    if (!b.flat && onFlat(world, b)) { if (b.back ? flatServesBack(world, id, b.load!, b.hurt) : flatServes(world, p, id)) b.flat = true; else if (b.back) { holdAtSand(v!, inward(b, beachOf(world, p, id)!)); b.stage = "loading"; b.until = world.t + OVER_MUD * intoHer(b.load!, b.hurt); return []; } else { b.stage = "out"; return []; } } // too little water on it: she turns back
    const beach = beachOf(world, p, id)!, edge = edgeAt(world, beach, b, floatsIn(world, id)), next = byChannel(world, b, edge), waits = !p.place;
    // Till the men are down she keeps outside the place where she would touch, and lies on her oars there.
    const off = waits && next === edge ? lyingOff(b, beach, edge) : inByTheLine(world, b, beach, edge, next), left = pullFor(world, v!, off, off === next && next === edge ? "eases" : waits && next === edge ? "keeps" : undefined);
    if (next === edge && (off === edge || waits) && left <= (waits ? 2 * THERE : TOUCHES)) {
      // In with the cutter from outside, she waits for the four to be landed, and the men with their friends; but not till the ebb has her.
      if (!p.place) { b.waits = true; if (world.t + loads(world, id, hurtThere(world)) > flatDries(world, id)) { b.stage = "out"; delete b.waits; } return []; }
      delete b.waits;
      holdAtSand(v!, inward(b, beach));
      if (!b.back) wordAtBeach(world);
      b.stage = "loading"; if (!b.back) Object.assign(b, takesIn(world, id)); b.until = world.t + intoHer(b.load!, b.hurt); }
    return [];
  }
  if (b.stage === "loading") { if (due) { if (b.back === "going") { putBack(world, b, !b.flat && !!world.channel); b.then ??= "home"; } b.stage = "out"; delete b.until; } return []; }
  if (b.stage === "out") {
    // Out by the line, and once over the bar straight to a ship outside. One that lay to, set up abreast of the bar and a mile to one side of it, was steered for by the line, left
    // for it again and steered for again, for two hours and a half (played on the page, 2026-12-29).
    const aside = !!world.channel && Math.abs(byTheLine(me).off) > ASIDE, from = byTheLine(b);
    if (aside && (from.along <= OVER_BAR || Math.abs(from.off) > ASIDE)) b.over = true;
    const next = aside ? (b.over ? me : onTheLine(Math.max(OVER_BAR - 1, from.along - BOAT_AHEAD))) : byChannel(world, b, me);
    if (next !== me) pullFor(world, v!, next); else if (pullHome(world, v!)) {
      if (!nobodyUp(f) && !f.unknown && staysInHer(world, p, id, b)) return staysFull(world, p, b.load!);
      delete b.over; delete b.flat; return beginToComeUp(world, id, b.load ?? 0, b.hurt); }
    return cannotComeUp(world, f, id);
  }
  // Hauled up from astern with men in her, she is emptied when she lies at the side.
  if (id === LAUNCH && f.towed && b.until === undefined) { return pullHome(world, v!) ? beginToComeUp(world, id, f.towed) : []; }
  if (!due) return [];
  if (id === LAUNCH && f.towed) {
    const up = f.towed, sound = f.hurt !== undefined;
    delete f.towed; delete b.until;
    if (b.then) endShuttle(f, id); else b.stage = "in";
    return [told({ load: up, left: ferryLeft(world), aboard: f.aboard, name: boatName(ours(world).cls, id), how: "up", ...(sound ? { sound } : {}) })];
  }
  // Back from putting them on shore again: her officer tells of it, and she is done, or goes in with the captain's word.
  const back = backTold(world, id, b);
  if (back.length || (turnedAway(f) && !b.load)) { const then = b.then; if (then || turnedAway(f)) endShuttle(f, id); else { b.stage = "in"; delete b.until; } if (then && then !== "home") toPilot(world, then); return back; }
  const load = b.load ?? 0;
  const first = !f.aboard, hurt = b.hurt ?? 0; f.aboard += load; if (hurt) f.hurtAboard = (f.hurtAboard ?? 0) + hurt; delete b.load; delete b.hurt; delete b.until;
  const seen = seenFromBoat(world, f, id, hurt), data = { load, left: ferryLeft(world), ...inTheBoats(world, f), aboard: f.aboard, name: boatName(ours(world).cls, id), ...hurtData(world, f, hurt), ...(first && load ? { begins: true } : {}), ...(f.leader === "aboard" ? { leader: true } : {}), ...(soldiersGone(world) ? { over: true, behind: p!.count - f.aboard - inBoats(world, f), ...comesOff(world, f, load, inBoats(world, f) > 0) } : {}) }, then = b.then;
  const wood = data.left ? 0 : inTheWood(world);
  if (wood) { endShuttle(f, id); delete f.boat; if (then && then !== "home") toPilot(world, then); return [told({ ...data, wood, ...ebbs(world, p, id), how: "wood" })]; }
  if (data.left === 0 && !soldiersGone(world)) { endShuttle(f, id); allAboard(p); if (then && then !== "home") toPilot(world, then); return [told({ ...data, how: "all" })]; }
  const late = then && !tooShoalFor(world, p, id) ? null : heldFor(world, p, id);
  if (then) { endShuttle(f, id); if (then !== "home") toPilot(world, then); return load || late?.mud ? [told({ ...data, ...late, how: late?.mud ? "mud" : "stopped" }), ...seen] : then !== "home" ? [told({ ...data, how: "light", want: then })] : []; }
  if (late || onBeach(world) === 0) { endShuttle(f, id); return [told({ ...data, ...late, how: late?.mud ? "mud" : late?.first ? "late" : "stopped" }), ...seen]; }
  b.stage = "in";
  return [told({ ...data, how: "again", ...goesWithHer(f), ...backAsWeGo(world, p, id) }), ...seen];
}

/** Up with the ship outside the bar, the launch goes on with them in her (launch-full.ts), dropping astern as she does when she is done under way (`workOver`). */
function staysFull(world: World, p: ShoreParty, load: number): Said[] {
  const f = p.ferried!, name = boatName(ours(world).cls, LAUNCH);
  endShuttle(f, LAUNCH);
  f.aboard += load; f.towed = load;
  const left = ferryLeft(world), all = left === 0, him = f.leader === "ashore" && (all || (!inBoats(world, f) && !goingIn(world, f))); // with the last boat of all
  if (him) f.leader = "aboard";
  if (all) allAboard(p);
  return [told({ load, left, aboard: f.aboard, name, how: "towed", ...hurtData(world, f), ...inTheBoats(world, f), ...(all ? { all } : {}), ...(him ? { comes: true } : {}) })];
}

/** All of them aboard, the last by the other boat, while she was away for them yet: she turns round and comes home. She was left out for ever, and with her out the night could not be ended (2026-12-30). */
function shuttleHome(world: World, p: ShoreParty, id: string): Said[] {
  const f = p.ferried!, b = shuttleOf(f, id)!;
  if (b.tackles) return stepShuttle(world, p, id);
  if (b.stage === "in" || b.stage === "loading") { b.stage = "out"; delete b.load; delete b.hurt; delete b.until; delete b.waits; }
  if (b.stage === "out" || (id === LAUNCH && inLaunch(world))) return stepShuttle(world, p, id);
  endShuttle(f, id);
  if (b.then && b.then !== "home") toPilot(world, b.then);
  return b.stage === "emptying" ? [told({ load: 0, left: 0, aboard: f.aboard, name: boatName(ours(world).cls, id), how: "home" })] : [];
}

/**
 * The water gone from the beach with the four aboard and no boat away with them: the night is lost, whether their light was answered or not (the-night-joined.md, "The night lost"). It was so
 * only of a light never answered: answered, or the friends met early, she lay there till morning with the four "wanting only his word" (2026-12-30).
 */
function waterGone(world: World): void {
  const l = world.lanterns?.[0], four = world.shoreParties?.find((x) => x.kind === "passengers");
  if (!world.channel || !l || l.dry || l.until === undefined || world.t < l.until || world.service?.how === "take-off" || world.service?.ended) return;
  if (four?.where === "ship" && !onErrand(world, "land")) l.dry = true;
}

/** The last of the water gone from before the beach with no boat of ours there to find it: the captain is told once who is left, in passing if she is under way. */
function ebbedAway(world: World, p: ShoreParty): Said[] {
  const f = p.ferried!, v = ours(world);
  if (f.left || turnedAway(f) || atFerry(f) || comingUp(f).length || inBoats(world, f) || goingIn(world, f) || world.t < flatDries(world, JOLLY)) return [];
  if (!p.place) { if (friendsGone(world)) f.left = true; return []; } // told already, of the friends' light (surf-counsel.ts); or the four are on their way in, and he is told when they have landed
  f.left = true;
  const shore = (f.most ?? p.count) - f.aboard;
  if (shore <= 0) return []; // told already that the rest are in the wood
  const waits = !!v.crew.moored || !!v.ship.aground || v.crew.manoeuvre?.kind === "heave-to";
  return [{ ...told({ how: "gone", shore, aboard: f.aboard, ...hurtData(world, f) }), significance: waits ? 2 : 1 }];
}

/** She takes in a dark lantern and is away to the bar. */
const toPilot = (world: World, want: "lie" | "lead"): void => { const me = ours(world).ship; world.channel!.guide = { stage: "going", want, x: me.x, y: me.y }; };
const allAboard = (p: ShoreParty): void => { p.where = "ship"; delete p.place; delete p.ferried!.boat; };

/** From the last of them up the side to her being out over the bar under her topsails, at the quickest (s): sixteen to twenty minutes, by scripted evenings. ESTIMATE. */
const AT_THE_QUICKEST = 960;

/** Her officer's report that there is too little water left to come to them, the first time that it is found: what is said of it, and of whom. Nothing, told already or not so. */
function ebbs(world: World, p: ShoreParty, id: string): { mud?: true; by?: string } {
  const f = p.ferried!;
  if (f.left || !tooShoalFor(world, p, id)) return {};
  f.left = true;
  return { mud: true, by: boatOfficerName(ours(world).cls, id) };
}

/**
 * Kept from going in again by the tide: what the captain is told, and nothing after till he has sent one again; null where she may go. His word sends one boat more, as
 * M. de Kergoat asks, and then he is told again, and whether the ship would be shut in for it (`lost`): she used to go to and fro till the beach was empty, and the bar shut.
 */
function heldFor(world: World, p: ShoreParty, id: string): { first?: true; back?: number; shuts?: number; lost?: true; mud?: true; by?: string } | null {
  const f = p.ferried!;
  if (onBeach(world) > 0 && tooShoalFor(world, p, id)) return ebbs(world, p, id);
  if (f.outside) return null; // they come out to the ship, wherever she is by then
  if (followsUs(world)) return null; // under way, and going out: she comes after us, and we wait for nobody
  if (f.held === "told") return {};
  if (!tooLateFor(world, p, id)) return null;
  f.held = "told";
  const back = world.t + tripTakes(world, p, id), shuts = barWater(world)!.until;
  return { first: true, back, shuts, ...(back + AT_THE_QUICKEST > shuts ? { lost: true as const } : {}) };
}

/** Called off the work: she comes back with whom she has, and goes in no more. False if she is not at it. */
export function endFerry(world: World, boatId: string): boolean {
  const f = soldiersOf(world)?.ferried;
  const b = shuttleOf(f, boatId);
  if (b && !b.then) { b.then = "home"; return true; }
  if (f?.boat !== boatId) return false;
  delete f.boat;
  dropLandAfter(ours(world).boats, boatId);
  return true;
}

/** A boat back alongside with a load of them (landing.ts, `watchLandings`): they begin to climb the side, and the count is given when they are up. */
export function ferryBack(world: World, id: string, l: Landing): Said[] {
  const f = soldiersOf(world)!.ferried!, b = ours(world).boats;
  if (l.back === "done" || l.back === "mud") return cutterBack(world, id, l);
  if (f.boat === id && landAfterOf(b, id)?.how === "take-off") dropLandAfter(b, id); // ordered in again meanwhile: when these are out of her
  return beginToComeUp(world, id, l.load ?? 0, l.hurt);
}

/** The one place where men begin to come up the side out of a boat, whichever she is and whatever has the ordering of her: she lies alongside, and they are counted when the last of them is up. */
export function beginToComeUp(world: World, id: string, load: number, hurt?: number): Said[] {
  const f = soldiersOf(world)!.ferried!, until = world.t + upTheSide(load, hurt) * emptiesSlower(world), b = shuttleOf(f, id);
  if (b) { b.stage = "emptying"; b.until = until; } else (f.sides ??= {})[id] = { load, ...(hurt ? { hurt } : {}), until };
  return load && !f.towed ? theyCome(world, id) : [];
}

/** The boat is back from landing the four with none of the soldiers in her, and is under orders for them: in she goes, from the ship's side (boats.ts, `landWhenAlongside`). */
export function againForMen(world: World, boatId: string, place: string): void {
  const p = soldiersOf(world), b = ours(world).boats;
  if (p?.where === "ashore" && p.ferried!.boat === boatId && !landAfterOf(b, boatId)) setLandAfter(b, { boat: boatId, how: "take-off", party: p.id, place });
}
/** The soldiers' boat lying alongside with nobody in her, none of them on the side, and nothing to send her in: she is not at it, whatever was ordered of her. */
export function idleAlongside(world: World, boatId: string): boolean {
  const b = ours(world).boats;
  return !!boatInPlace(world, boatId) && !tacklesBusy(world, boatId) && !boatOfficerOf(boatVessel(world, boatId)) && !landAfterOf(b, boatId) && !soldiersOf(world)?.ferried?.sides?.[boatId] && !hasFour(world, boatId);
}

/** The first load of them alongside, their officer is up the side before they are (beach-seen.ts), and goes back in the next boat in, if there is water for one. */
const theyCome = (world: World, id: string): Said[] => { const word = howHeTookIt(world, id); return word.length ? word : theirOfficerComes(world, tooShoalFor(world, soldiersOf(world)!, id)); };
/** So long for those in a boat to be out of her and up the side (s). */
export const stepsUp = (world: World, load: number, hurt?: number): number => upTheSide(load, hurt) * emptiesSlower(world);

/** The boat under orders to go to and fro, and found in tow astern with nothing else ordered of her: another had her place, or the ship had way on. She is hauled up and goes in again when she can, and the order stands. */
function sentAgain(world: World, p: ShoreParty): void {
  const f = p.ferried!, o = f.boat ? boatOfficerOf(boatVessel(world, f.boat)) : null, b = ours(world).boats;
  if (!f.boat || !p.place || o?.duty !== "in-tow" || o.towedBy !== ours(world).id || o.send || landAfterOf(b, f.boat) || onBeach(world) <= 0 || tooShoalFor(world, p, f.boat)) return;
  waitsAstern(world, f.boat, { boat: f.boat, how: "take-off", party: p.id, place: p.place });
}

/** One step of it. */
export function stepFerry(world: World): Said[] {
  waterGone(world);
  const done = soldiersOf(world);
  if (done?.where === "ship" && shuttles(done.ferried).length) return shuttles(done.ferried).flatMap((id) => shuttleHome(world, done, id));
  const p = soldiersOf(world);
  if (!p || p.where !== "ashore") return [];
  watchForHer(world);
  const leave = stepLeave(world); if (leave.length) return leave;
  const f = p.ferried!, pass = world.shoreParties!.find((x) => x.kind === "passengers");
  if (!p.place && pass?.where === "ashore" && pass.place) {
    f.downAt ??= world.t + (pass.met === false ? UNMET_LATE : 0);
    if (world.t >= f.downAt) { p.place = pass.place; delete f.downAt; }
  }
  const met = meetFriends(world); if (met.length) { comeDown(world, p); return met; }
  comeDown(world, p);
  const gone = ebbedAway(world, p); if (gone.length) return gone;
  sentAgain(world, p);
  const said: Said[] = [...goesByOrder(world, f), ...seenInGlass(world, f)];
  for (const id of shuttles(f)) said.push(...(p.where === "ashore" ? stepShuttle(world, p, id) : shuttleHome(world, p, id)));
  if (said.length || p.where !== "ashore" || !comingUp(f).length) return said;
  const up = comingUp(f).find(([, s]) => world.t >= s.until);
  if (!up) return said;
  const [id, { load, hurt = 0 }] = up;
  const first = !f.aboard;
  f.aboard += load;
  if (load) f.cutterHad = true;
  if (hurt) f.hurtAboard = (f.hurtAboard ?? 0) + hurt;
  delete f.sides![id];
  if (!comingUp(f).length) delete f.sides;
  const seen = seenFromBoat(world, f, id, hurt), left = ferryLeft(world), data = { load, left, ...inTheBoats(world, f), aboard: f.aboard, name: boatName(ours(world).cls, id), ...hurtData(world, f, hurt), ...(first && load ? { begins: true } : {}), ...(f.leader === "aboard" ? { leader: true } : {}), ...(soldiersGone(world) ? { over: true, behind: p!.count - f.aboard - inBoats(world, f), ...comesOff(world, f, load, inBoats(world, f) > 0) } : {}) };
  const wood = left ? 0 : inTheWood(world);
  if (wood) { delete f.boat; return [told({ ...data, wood, ...ebbs(world, p, id), how: "wood" })]; }
  if (left === 0 && !soldiersGone(world)) { allAboard(p); return [told({ ...data, how: "all" })]; }
  const works = toldToGo(world, id) && !!boatInPlace(world, id) && !boatOfficerOf(boatVessel(world, id)), late = (works || tooShoalFor(world, p, id)) ? heldFor(world, p, id) : null;
  if (works && hasFour(world, id)) { f.stays = id; return [told({ ...data, how: "four", ...goesWithHer(f) }), ...seen]; } // the four go in with her this time (before-light.ts)
  if (!works) return [told({ ...data, ...late, how: late?.mud ? "mud" : "stopped" }), ...seen];
  if (late || onBeach(world) === 0) { if (f.boat === id) delete f.boat; else setLater(ours(world).boats, id); return [told({ ...data, ...late, how: late?.mud ? "mud" : late?.first ? "late" : "stopped" }), ...seen]; }
  const own = AT_WORK.includes(id); // the jolly boat and the launch go from now on as they do (stepShuttle)
  if (own) setLater(ours(world).boats, id);
  const goes = own ? sendShuttle(world, id) === "sent" : sendToLand(world, "take-off", id, p.id, p.place!).ok;
  return [told({ ...data, how: goes ? "again" : "stopped", ...(goes ? goesWithHer(f) : {}), ...backAsWeGo(world, p, id) }), ...seen];
}

/** A boat back from landing the four, under orders to go in again for the men: kept alongside, if there would be no water for her at the beach by then. Null where she may go. */
export function keptForWater(world: World, boatId: string): Said | null {
  const p = soldiersOf(world), f = p?.ferried;
  if (!f || f.boat !== boatId || !p.place || !tooShoalFor(world, p, boatId)) return null;
  const left = onBeach(world);
  delete f.boat; f.left = true;
  return told({ how: "kept", left, aboard: f.aboard, ...hurtData(world, f), name: boatName(ours(world).cls, boatId), by: boatOfficerName(ours(world).cls, boatId) });
}

/** Sent in again from the ship as she stands out: when she would be up with us, told with the count. */
const backAsWeGo = (world: World, p: ShoreParty, boatId: string): Record<string, unknown> => (followsUs(world) ? { follows: backUnderWay(world, p, boatId) } : {});

/** The jolly boat has no sail: a ship running from her at more than this (kn) she does not come up with. */
const COMES_UP_AT = 1.5;
/** Coming off full after a ship that runs from her: the captain is told once in the night at what speed she could come up with us. Not when she is to meet us outside. */
function cannotComeUp(world: World, f: Ferried, id: string): Said[] {
  const me = ours(world), way = toKnots(me.ship.u), b = shuttleOf(f, id);
  if (f.slowSaid || f.outside || !b?.load || !followsUs(world) || way * KNOT < PULL_RECKONED || headedFor(me.ship, b)) return [];
  f.slowSaid = true;
  return [{ type: "BoatStandingOff", significance: 2, data: { name: boatName(me.cls, id), pulls: true, wayKn: way, most: COMES_UP_AT } }];
}
/** The ship stands toward it. */
const headedFor = (s: { x: number; y: number; heading: number }, p: Pt): boolean => Math.abs(norm180(bearingTo(s, p) - s.heading)) < 90;

const told = (data: Record<string, unknown>): Said => ({ type: "FerryCount", significance: data.how === "again" || data.how === "light" ? 1 : 2, data });
