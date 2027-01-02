/**
 * Our ship's boats in the world (docs/design/the-boat-ahead.md, model 2). The evolutions
 * themselves, their stages, times and dangers, are the crew's (crew/boats.ts). This module
 * gives the orders, and puts the boat in the world and takes her out of it:
 *
 * - "Hoist out the cutter." When she is lowered and unhooked she becomes a vessel of her own,
 *   under the ship's lee, held alongside by her boat rope (a line from well forward in the ship
 *   to the boat's bow, by which she lies abreast the main mast) while her crew go down into
 *   her. On the boat rope she goes wherever the ship goes.
 * - "Hoist in the cutter", when she lies on her boat rope. She leaves the world as she is swayed
 *   up out of the water.
 * - Stove against the side, she is lost for the day: hoisting out, no vessel ever appears;
 *   hoisting in, the vessel is gone.
 */
import * as Maths from "../core/maths.ts";
import { depthAt } from "../coast/coast.ts";
import { eraseOf } from "./chart.ts";
import { rangeTo } from "../core/relative.ts";
import { berthFor, castOff, inHerPlace, leeOf, makeFast, manyBerths, oneBerth, peopleIn, roomFor, ropeOf, ropesOf, sideOf } from "./berths.ts";
import { boatOfficerOf, clearRope, mayHaulUp, officerOf, placeFor, possess, signalledWords, veerAstern, weatherWords } from "./boat-officer.ts";
import { crewOut } from "./dry-boat.ts";
import { atWork, nextFor, seatsWords, workDoing } from "./boat-errand.ts";
import { seatedIn } from "./seats.ts";
import { afloatAtWork, pulledAtWork } from "./boat-at-work.ts";
import { oarsOf, strokesOf, type Sides } from "./oars.ts";
import { partyFor, partyOf, placeOf, sendToLand } from "./landing.ts";
import { keptForWater, mannedForWork, shuttleOf, soldiersOf, tooLateForFour } from "./ferry.ts";
import { friendsKnown } from "./before-light.ts";
import { offerSurfCounsel } from "./surf-counsel.ts";
import { drawInOrder, drawMarines, drawParty, gunsLeftWords, moveMen, partyOf as workParty, releaseParty, type Filled } from "./parties.ts";
import { hoistsOf } from "./signals.ts";
import { atQuarters } from "./quarters.ts";
import { numberWords } from "../core/words.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { byEye, rangeWords } from "../core/distance.ts";
import { aboard, boatWorkInHand, dropLandAfter, hookOnWhen, landAfterOf, landsAfter, queueClearAway, queueHoistOut, SAFE_WAY, secureBoat, startClearAway, startHoistIn, startHoistOut, stepBoats, dropHoistIn, dropToVeer, setHoistIn, setToVeer, strikeOff, toHoistIn, toVeer, waiting, waitsFor, type BoatAnswer, type BoatEvent, type BoatWorkKind, type LandAfter, type SecureAnswer } from "../crew/boats.ts";
import type { Weatherliness } from "../crew/master.ts";
import { CHASSE_MAREE } from "../ship/classes/chasse-maree.ts";
import { CUTTER } from "../ship/classes/cutter.ts";
import { bodyToWorld } from "../ship/outline.ts";
import { isSet } from "../ship/ship.ts";
import type { ShipClass } from "../ship/types.ts";
import type { GameEvent } from "./types.ts";
// world.ts and anchors.ts import this module too; each uses the other only inside functions, so the cycle is safe.
import { tackleOf } from "./anchors.ts";
import { addVessel, DT, ours, removeVessel, type Vessel, type World } from "./world.ts";

/** The boat sent away in working up, by her id in the ship's class. */
export const FIRST_CUTTER = "first-cutter";

/** The vessel class each kind of boat sails as (`BoatSpec.vessel`). */
const VESSEL_CLASSES: Record<string, ShipClass> = { [CUTTER.id]: CUTTER };

/**
 * How close the cutter lies and what she makes good, leeway counted
 * (test/trials/cutter-calibration.test.ts: 62° is the research's close-hauled course).
 */
export const CUTTER_WEATHERLINESS: Weatherliness = { closeHauledTwa: 62, madeGoodTwa: 73 };

/** Clear water between the ship's side and a boat on her boat rope (m). */
export const ALONGSIDE_GAP = 0.8;

/**
 * A boat held alongside: the vessel, and where she lies in the ship's body axes (m, +x forward, +y to starboard).
 * A boat that has just caught the line is hauled in from where she caught it: `to` is her place, and `yaw` how
 * far her head still lies off the ship's (deg). Both are gone once she lies alongside.
 */
export interface BoatRope {
  vessel: string;
  x: number;
  y: number;
  to?: { x: number; y: number };
  /** A point she is hauled to first, on her way to `to`: out to the lee quarter from astern (T36). */
  via?: { x: number; y: number };
  /** And by these after it, round the stern to her other side (berths.ts). */
  then?: { x: number; y: number }[];
  yaw?: number;
}

/** A boat on the line is hauled in at this speed (m/s), and her head comes round to the ship's at this rate (deg/s). */
export const HAUL_IN = 1;
const HAUL_SLEW = 8;

export type HoistAnswer = BoatAnswer | { ok: false; why: "not alongside" | "making sail" | "rope taken" };

/** What the boat is called on deck: the first cutter is "the cutter"; and one she has not got, by the words he used. */
export function boatName(cls: ShipClass, id: string): string {
  return (cls.boats?.find((b) => b.id === id)?.name ?? id.replace(/-/g, " ")).replace(/^first /, "");
}

/** The boat as a vessel in the world, or null while she is aboard (or lost). */
/** Way through the water (kn) above which a boat with no sail set is being pulled, not lying on her oars. */
const PULLED_KN = 0.5;

/** How a boat goes (T167): under sail with any sail set; pulled under oars; or lying on her oars. Her oars: her crew less her coxswain, in pairs. */
export type BoatGoing = "sail" | "oars" | "lying";
export function boatGoing(world: World, v: Vessel): { going: BoatGoing; oars: number; sides?: Sides } {
  const oars = oarsOf(world, v), sides = strokesOf(world, v);
  if (v.cls.sails.some((x) => isSet(v.ship.sails[x.id]!))) return { going: "sail", oars };
  const o = boatOfficerOf(v), pulled = o?.duty === "in-tow" ? false : o?.work ? pulledAtWork(o) : !!o?.oars || toKnots(v.ship.u) > PULLED_KN;
  // One side backing, or holding water, while the other pulls: said only when they differ, or when both back her.
  return { going: pulled ? "oars" : "lying", oars, ...(pulled && sides && (sides.port !== "pull" || sides.starboard !== "pull") ? { sides } : {}) };
}

export function boatVessel(world: World, id: string = FIRST_CUTTER): Vessel | null {
  return world.ships.slice(1).find((v) => v.id === id) ?? null;
}

/**
 * The boat for a night's work at the cove: the cutter, unless she is stove; then a sound boat in use, one afloat first
 * (pickup seed 6, measured: stove hoisting out with way on, the order and the reminders went on naming her).
 * Another boat brought out while the cutter is still aboard is the one he means to use (a playtest, 2026-12-26: the launch).
 */
export function shoreBoat(world: World): string {
  const boats = ours(world).boats.boats;
  if (boats[FIRST_CUTTER]?.stage !== "stove") return (aboard(boats[FIRST_CUTTER]) && boatBroughtOut(world)) || FIRST_CUTTER;
  const sound = Object.entries(boats).filter(([, b]) => b && b.vessel && b.stage !== "stove").map(([id, b]) => ({ id, afloat: b!.stage === "afloat" }));
  // The launch last: she is kept for laying out the anchors (anchoring.md, Decided here 23).
  const cls = ours(world).cls, heavy = (id: string) => !!cls.boats?.find((b) => b.id === id)?.heavy;
  const rank = (b: { id: string; afloat: boolean }) => (b.afloat ? 0 : 1) + (heavy(b.id) ? 2 : 0);
  return sound.sort((a, b) => rank(a) - rank(b))[0]?.id ?? FIRST_CUTTER;
}

/** So little water (m) that a boat lies on the ground in it. */
export const SITS_IN = 0.3;
/** The water gone from under a boat beside the ship, who is on the sand herself: she is afloat nowhere, and in tow of nobody (an independent player's nights, 2027-01-01). */
export function onDrySand(world: World, id: string): boolean {
  const v = boatVessel(world, id);
  return !!v && !!ours(world).ship.aground && depthAt(world, v.ship) < SITS_IN;
}

/** The boat that the four are in, or are to go in; with no boat settled for them, the boat for the night's work. Whatever speaks of their boat reads it here (played on the page, 2027-01-01: they sat in the jolly boat, and he was told of the cutter). */
export function fourBoat(world: World): string {
  const b = ours(world).boats;
  return seatedIn(world)?.boat ?? b.seatAfter?.boat ?? landsAfter(b)?.boat ?? shoreBoat(world);
}

/** The party named in an order to land it has a boat already: it sits in her, or is to. */
function boatOfParty(world: World, words: string): string | null {
  const b = ours(world).boats, sits = seatedIn(world), party = partyFor(world, "land", words)?.id;
  if (!party) return null;
  return sits?.party.id === party ? sits.boat : b.seatAfter?.party === party ? b.seatAfter.boat : b.landAfter?.find((l) => l.how === "land" && l.party === party)?.boat ?? null;
}

/**
 * The boat an order is for: the one he named, and no other, though she is stove (T305; the user: officers try to carry out orders as they are given them). With none named, the boat that the people he
 * names are in or are to go in; else the boat for the night's work.
 */
export function boatMeant(world: World, order: { kind?: string; boat: string; named?: true; party?: string }): string {
  if (order.boat !== FIRST_CUTTER || order.named) return order.boat;
  return (order.kind === "land" && order.party && boatOfParty(world, order.party)) || shoreBoat(world);
}

/** A boat hoisting out, or on the boat rope, and not wanted for an anchor or to be towed; null if there is none. */
function boatBroughtOut(world: World): string | null {
  const me = ours(world), b = me.boats, id = b.work?.kind === "hoist-out" ? b.work.boat : boatAlongside(world);
  if (!id || b.boats[id]?.stage === "stove" || b.towOut === id || tackleOf(me).some((a) => a.work?.kind === "lay-out")) return null;
  return id;
}

/** No boat in use is left that will swim: all of them stove (T187, 5). */
export function noBoatLeft(world: World): boolean {
  const boats = Object.values(ours(world).boats.boats).filter((b) => b.vessel);
  return boats.length > 0 && boats.every((b) => b.stage === "stove");
}

/** The boat being hoisted out waits at the falls for the way to come off, or will: "lower her now" would lower her (T187, 5). */
export function heldForWay(world: World): boolean {
  const me = ours(world), w = me.boats.work, at = boatWorkInHand(me.boats);
  if (w?.kind !== "hoist-out" || w.hookOn !== "way-off" || at?.stage === "man the boat") return false;
  return !!w.held || Math.abs(toKnots(me.ship.u)) > SAFE_WAY;
}

/** Whether a vessel afloat is one of our own boats (any of them, not only the cutter). */
export function isOurBoat(world: World, id: string): boolean {
  return !!ours(world).cls.boats?.some((b) => b.id === id) && !!boatVessel(world, id);
}

/** The boat on her boat rope, if one is: lying alongside, or with the line and being hauled in (see boatInPlace). */
export function boatAlongside(world: World): string | null {
  return ropesOf(ours(world))[0]?.vessel ?? null;
}

const windKn = (world: World) => toKnots(world.wind.meanSpeed);

/** The deck page's shape for a boat drawn smaller than the class she sails as (`allShapes` in viz-server.ts). */
export const boatShapeId = (cls: string, drawn: number): string => `${cls}@${drawn.toFixed(2)}`;

/**
 * "Hoist out the cutter": begin, or say why not. With way on the ship she may be stove (crew/boats.ts). Only one
 * boat lies on the boat rope at a time: another is not hoisted out while one lies there (the-convoy-orders.md, 5), unless
 * `makeRoom`: the one lying there is veered astern for her as she takes the water (`launch`).
 */
export function hoistOut(world: World, id: string = FIRST_CUTTER, makeRoom = false): HoistAnswer {
  const me = ours(world);
  if (!makeRoom && !roomFor(world, id) && aboard(me.boats.boats[id])) return { ok: false, why: "rope taken" };
  const r = ordered(world, startHoistOut(me.boats, id, windKn(world), me.ship.crew));
  // Whatever her errand, she is lowered only when the way is off the ship (T187, 5): the ship may gather way after the
  // order. "Lower her now" lowers her regardless (hookOnWhen).
  if (r.ok && me.boats.work) me.boats.work.hookOn = "way-off";
  return r;
}

/** The boat work just begun is marked with the time it was ordered, for a belay (T113). */
function ordered<T extends { ok: boolean }>(world: World, r: T): T {
  const work = ours(world).boats.work;
  if (r.ok && work) work.at = world.t;
  return r;
}

/**
 * A boat hoisted out (and towed, with `tow`) when the boat work in hand is done (T58), as `queueHoistOut`; the boat rope
 * as for `hoistOut`.
 */
export function hoistOutNext(world: World, id: string, tow = false, makeRoom = false, anew = false): HoistAnswer {
  const me = ours(world);
  if (!makeRoom && !roomFor(world, id) && aboard(me.boats.boats[id])) return { ok: false, why: "rope taken" };
  const r = queueHoistOut(me.boats, id, windKn(world), me.ship.crew, tow, anew);
  if (r.ok) { const next = waitsFor(me.boats, id)!; next.at = world.t; if (makeRoom && !tow) next.room = true; }
  return r;
}

/**
 * Hoisted out now if the hands are free of the other boats, else in her turn (`waits`): for an order that wants her in the water and does not mind when.
 * One waiting already, to be cleared away or hoisted out or towed, waits to be hoisted out for this.
 */
export function hoistOutInTurn(world: World, id: string, makeRoom = false): HoistAnswer & { waits?: true } {
  const r = hoistOut(world, id, makeRoom);
  if (r.ok || r.why !== "in hand") return r;
  const q = hoistOutNext(world, id, false, makeRoom, true);
  return q.ok ? { ...q, waits: true } : q;
}

/** Hoisted out, now or in her turn, for an errand of her own: a boat lying at the boat rope with nothing to wait there for is veered astern for her (T305). */
export const hoistOutForErrand = (world: World, id: string): HoistAnswer & { waits?: true } => hoistOutInTurn(world, id, placeFor(world, id));

/**
 * A boat of ours is bound for this vessel (T124, the user's UAT: the first lieutenant offered a boat for a prize the
 * captain had just signalled the cutter to take). One rule, read by every offer of a boat: laid aboard by the ship; a
 * boat hoisted out (or waiting her turn) to be sent to her, or to go on to her after another; a boat's officer with her
 * as his prize, or as his next errand, other than lying by her; the ship's signal to take possession of her flying,
 * read or not. A boat sent on from tow is a boat's officer with her as his prize.
 */
export function boatBoundFor(world: World, vessel: string): boolean {
  const me = ours(world);
  if (world.boardPrize?.target === vessel || me.boats.sendTo?.vessel === vessel || me.boats.sendTo?.then?.includes(vessel)) return true;
  if (Object.keys(me.boats.boats).some((b) => { const o = officerOf(world, b); return (o?.prize === vessel && o.duty !== "lying-by") || o?.next?.includes(vessel); })) return true;
  return hoistsOf(me).some((h) => h.kind === "possess" && h.indicated === vessel && h.down === undefined);
}

/** The work party of a boat's crew mustered at the side (T113 part 5). */
export const boatParty = (id: string): string => `boat:${id}`;

/**
 * Her crew mustered at the side: how many, and whose men (at quarters: `marines`, `prime` seamen from the tops, the hands
 * to `spare`, the sail `trimmers` she can spare and the after `guns`' crews), and the guns left without a crew or made up.
 */
export type Mustered = {
  men: number; from: "watch" | "quarters"; silenced: number; officer: string;
  marines: number; prime: number; spare: number; trimmers: number; guns: number; filled?: Filled;
};

/**
 * A boat's crew at quarters going armed, to take possession or to cut out (T138, the user: "possibly idlers or marines
 * make up part of the boat crew. Probably 1-2 prime seaman from the tops have to go also"; ESTIMATES): a fifth of her
 * crew marines, and two prime seamen from the tops, one in a boat of fewer than PRIME_TWO, her cox'n among them.
 */
export const BOAT_MARINES = 1 / 5;
export const PRIME_TWO = 8;

/**
 * Her crew mustered at the side as a party (T113 part 5), her officer named: the watch's men, or at quarters drawn as
 * the period drew a boat's crew (T138). Going `armed` (cleared away, with cutlasses and pistols, a musket to every other
 * man; or to take a prize): her marines and prime seamen from the tops; otherwise her cox'n from the tops. The rest
 * by T131's order: the hands to spare, the sail trimmers she can spare, then the after guns' crews, made up from the
 * idlers: a boat is mustered at once, so he does not ask first, but says what it costs the guns.
 */
export function musterBoatCrew(world: World, id: string, armed = true): Mustered {
  const me = ours(world), boat = me.boats.boats[id]!, spec = me.cls.boats?.find((b) => b.id === id);
  const officer = boatOfficerName(me.cls, id), men = spec?.crew ?? 6, party = boatParty(id);
  boat.readied = true;
  return { ...drawCrew(world, me, party, men, armed), officer };
}

/** A crew of `men` drawn to the party `id` as musterBoatCrew draws a boat's (T138); the prize crew from the ship too. */
function drawCrew(world: World, me: Vessel, id: string, men: number, armed: boolean): Omit<Mustered, "officer"> {
  const none = { marines: 0, prime: 0, spare: 0, trimmers: 0, guns: 0, silenced: 0 };
  if (!atQuarters(world, me)) {
    drawParty(world, me, id, men, "watch");
    return { ...none, men, from: "watch" };
  }
  const marines = armed ? drawMarines(world, me, id, Math.round(men * BOAT_MARINES)) : 0;
  const tops = drawParty(world, me, id, Math.min(armed && men >= PRIME_TWO ? 2 : 1, men - marines), "trimmers");
  const prime = tops.ok ? tops.men : 0;
  const o = drawInOrder(world, me, id, men - marines - prime);
  const r = o.short ? drawParty(world, me, id, o.short, "guns") : null;
  const guns = r?.ok ? r.men : 0;
  return { ...none, men: marines + prime + o.spare + o.trimmers + guns, from: "quarters", marines, prime, spare: o.spare, trimmers: o.trimmers, guns, ...(r?.ok ? { silenced: r.silenced, ...(r.filled ? { filled: r.filled } : {}) } : {}) };
}

/** Prize crews left in a prize stay away from the ship (T138): the party of her prize crew. */
export const prizeParty = (vessel: string): string => `prize:${vessel}`;

/** `men` of the boat's crew put aboard a prize (T138): they leave the boat's party for the prize's, and stay there. */
export function putPrizeCrew(world: World, v: Vessel, id: string, vessel: string, men: number): number {
  return moveMen(world, v, boatParty(id), prizeParty(vessel), men);
}

/**
 * A prize taken and her prize crew aboard (T138): from our boat, those men of her crew; from the ship herself (laid
 * aboard, or carried in the prize's own boat), drawn from the ship as a boat's crew going armed is.
 */
export function manPrize(world: World, vessel: string, men: number, boat?: string): void {
  const me = ours(world);
  if (boat && workParty(me, boatParty(boat))) putPrizeCrew(world, me, boat, vessel, men);
  else if (!boat && men > 0) drawCrew(world, me, prizeParty(vessel), men, true);
  else if (men > 0) drawParty(world, me, prizeParty(vessel), men, "watch"); // missed from their stations when she is at quarters (one-job.ts)
}

/**
 * "Clear away the cutter", or "ready the cutter" (T37; T113 part 5, the user: they are one order): she is made ready
 * aboard, so that hoisting her out starts from the hook on, and her crew mustered at the side, armed, her officer named.
 */
export function clearAway(world: World, id: string = FIRST_CUTTER): BoatAnswer & { mustered?: Mustered } {
  const me = ours(world);
  const r = ordered(world, startClearAway(me.boats, id, windKn(world), me.ship.crew));
  return r.ok ? { ...r, mustered: musterBoatCrew(world, id) } : r;
}

/** The same, when the hands have done with the boat they are at (the user's UAT, 2026-12-29): her crew are mustered as her turn comes (stepBoatWork). */
export function clearAwayNext(world: World, id: string): BoatAnswer {
  const me = ours(world), r = queueClearAway(me.boats, id, windKn(world), me.ship.crew);
  if (r.ok) waitsFor(me.boats, id)!.at = world.t;
  return r;
}

/** "Secure the cutter" (T37): a boat cleared away stowed again, and her crew back to their stations; one waiting her turn, left as she is. */
export function secureCleared(world: World, id: string = FIRST_CUTTER): SecureAnswer {
  const r = secureBoat(ours(world).boats, id);
  if (r.ok) { releaseParty(ours(world), boatParty(id)); forgetErrand(ours(world), id); }
  return r;
}

/** What a boat was to be hoisted out for goes with her: a prize to possess, a party to land or to get down into her, a tow astern. */
export function forgetErrand(v: Vessel, id: string): void {
  if (v.boats.seatAfter?.boat === id) delete v.boats.seatAfter;
  if (v.boats.sendTo?.boat === id) v.boats.sendTo = null;
  dropLandAfter(v.boats, id);
  if (v.boats.towOut === id) v.boats.towOut = null;
}

/**
 * "Hoist out the cutter and tow her astern" (T36): hoisted out as for any service, her masts stepped and rudder
 * shipped, and then, without a second order, veered astern on her painter with nobody in her.
 */
export function hoistOutToTow(world: World, id: string = FIRST_CUTTER): HoistAnswer {
  // As she takes the water she is veered astern, clear of whatever lies at the boat rope (T280; from the booms too, T289).
  const r = hoistOut(world, id, true);
  if (r.ok) ours(world).boats.towOut = id;
  return r;
}

/** The men a boat carries for prize crews (BoatSpec's crews times their men; the cutter's ten when left out). */
export function prizeMenOf(cls: ShipClass, id: string): number {
  const b = cls.boats?.find((x) => x.id === id);
  return (b?.prizeCrews ?? 2) * (b?.prizeCrew ?? 5);
}

/**
 * The prize crew a vessel takes, by her class (T174, item 1; the user: "Three for a small merchant"): an unarmed merchant
 * of the chasse-marée's size or smaller SMALL_PRIZE_CREW, any other PRIZE_CREW (a prize of war, or a larger merchant in
 * a later mission). The one place the size is decided. A boat keeps PULL_MEN to pull her home.
 */
export const PRIZE_CREW = 5, SMALL_PRIZE_CREW = 3, PULL_MEN = 4;
export function prizeCrewFor(cls: ShipClass): number {
  return !cls.armament?.length && cls.hull.displacement <= CHASSE_MAREE.hull.displacement ? SMALL_PRIZE_CREW : PRIZE_CREW;
}

/**
 * The men a boat with `men` for prize crews puts aboard a prize that takes `need`: her crew, or all the boat has if that is
 * fewer; and all of them (`last`, the empty boat taken in tow by the prize) if fewer than PULL_MEN would be left to pull.
 */
export function crewToPut(men: number, need: number): { men: number; last: boolean } {
  const give = Math.min(men, need);
  return men - give < PULL_MEN ? { men, last: true } : { men: give, last: false };
}

/**
 * The men a boat will have left for prizes when she has crewed every vessel already given her (the one she goes to, or is
 * hoisted out for, and those she goes on to after): 0 when they will take all she has, and she can be given no more.
 */
export function menLeft(world: World, id: string): number {
  const me = ours(world), o = officerOf(world, id), out = me.boats.sendTo?.boat === id ? me.boats.sendTo : undefined;
  const going = o && (o.duty === "possessing" || o.duty === "making-sail") && o.prize !== undefined ? [o.prize] : [];
  let men = o?.men ?? prizeMenOf(me.cls, id);
  for (const v of out ? [out.vessel, ...(out.then ?? [])] : [...going, ...(o?.next ?? [])]) {
    const cls = world.ships.find((x) => x.id === v)?.cls;
    if (!cls) continue;
    const put = crewToPut(men, prizeCrewFor(cls));
    men = put.last ? 0 : men - put.men;
  }
  return men;
}

/** Who commands the boat away, in the officers' words. */
export const boatOfficerName = (cls: ShipClass, id: string): string => cls.boats?.find((x) => x.id === id)?.officer ?? LISLE;

/** Heaving to by order, or hove to: he is not told to do it. */
const heaving = (me: Vessel): boolean => me.crew.manoeuvre?.kind === "heave-to" || (me.order?.status === "active" && me.order.spec.kind === "heave-to");
const LISLE = "Mr Lisle";
/** Her officers as a career has them now: named so, and the first cutter given to the second lieutenant; with none aboard, to a midshipman. Before anything else is done in the level. */
export function officersAre(world: World, people: NonNullable<World["people"]>): void {
  const me = ours(world), second = people.find((p) => p.role === "second-lieutenant")?.short ?? "a midshipman";
  world.people = people.map((p) => ({ ...p })); world.peopleChanged = true;
  if (second !== LISLE && me.cls.boats) me.cls = { ...me.cls, boats: me.cls.boats.map((x) => (x.officer === LISLE ? { ...x, officer: second } : x)) };
}

/**
 * Whether a boat's officer is away from the ship (ticket T24): in her, afloat and off her boat rope, or gone from her
 * into a prize. On the booms, or alongside on the rope, he is aboard.
 */
export function officerAway(world: World, id: string): boolean {
  return !!boatVessel(world, id) && !ropeOf(ours(world), id);
}

/** The officers away from the ship in her boats, or gone from them into prizes (T158): his words ("Mr Lisle"), and the boat's name. */
export function officersAway(world: World): Map<string, string> {
  const cls = ours(world).cls;
  return new Map((cls.boats ?? []).filter((b) => b.vessel && officerAway(world, b.id)).map((b) => [boatOfficerName(cls, b.id), boatName(cls, b.id)]));
}

/** Who leads a prize crew across from the ship herself (board-prize.ts): the first cutter's officer, or, with him away in a boat, the next. */
export function shipPrizeOfficer(world: World): string {
  const cls = ours(world).cls;
  const away = new Set((cls.boats ?? []).filter((b) => b.vessel && officerAway(world, b.id)).map((b) => boatOfficerName(cls, b.id)));
  return [boatOfficerName(cls, FIRST_CUTTER), "the master's mate", "a midshipman"].find((n) => !away.has(n)) ?? "the boatswain";
}

/** The boat he would send: `men` she has for prizes and `need`, the crew the vessel takes; `off` (m), when she is away from the ship. */
export interface BoatChoice { boat: string; name: string; officer: string; men: number; need: number; off?: number }

/**
 * The boat to send to a vessel newly struck, and who would take possession (ticket T24): of her sailing boats with men
 * for a prize (on the booms, alongside, in tow astern of us, or lying by a prize with men left in her), first one with men
 * enough for `vessel`, then one not on her way to another, then the nearest to her, aboard or away (T185: the cutter two
 * miles off was offered with the jolly boat aboard). With no vessel named, the first free. A boat in tow of a prize, or
 * with no prize crew left, is not sent.
 */
export function boatToSend(world: World, vessel?: string): BoatChoice | null {
  const us = ours(world), cls = us.cls, her = world.ships.find((v) => v.id === vessel);
  const need = her ? prizeCrewFor(her.cls) : 0;
  // The launch is kept for the heavy work (anchoring.md, Decided here 23): sent to a prize only when named.
  const able = (cls.boats ?? []).filter((b) => b.vessel && !b.heavy).flatMap((b) => {
    const v = boatVessel(world, b.id), o = boatOfficerOf(v);
    // In tow astern of us she is free (T36): hauled up and manned, she goes; in tow of a prize she has no men left.
    const astern = o?.duty === "in-tow";
    if (o && (astern ? o.towedBy !== us.id : (o.men ?? 1) <= 0)) return [];
    const men = astern ? prizeMenOf(cls, b.id) : menLeft(world, b.id), away = !!v && !!o && !astern;
    if (men <= 0) return []; // all her men are for the prizes she has been given already
    return [{
      choice: { boat: b.id, name: boatName(cls, b.id), officer: boatOfficerName(cls, b.id), men, need, ...(away ? { off: rangeTo(us.ship, v.ship) } : {}) },
      rank: [men >= need ? 0 : 1, o?.duty === "possessing" ? 1 : 0, her ? rangeTo((away ? v : us).ship, her.ship) : 0],
    }];
  });
  const first = able.reduce<(typeof able)[number] | null>((best, x) => {
    const i = best ? x.rank.findIndex((r, k) => r !== best.rank[k]) : -1;
    return !best || (i >= 0 && x.rank[i]! < best.rank[i]!) ? x : best;
  }, null);
  return first?.choice ?? null;
}

/** A boat this near her prize (m) is lying by her (boatsReport). */
const LYING_BY = 1.5 * CABLE;

/** "Hoist in the cutter": only when she lies alongside on her boat rope. */
export function hoistIn(world: World, id: string = FIRST_CUTTER): HoistAnswer {
  const me = ours(world);
  if (me.boats.boats[id]?.stage === "afloat" && !boatInPlace(world, id)) return { ok: false, why: "not alongside" };
  if (boatVessel(world, id)?.officer) return { ok: false, why: "making sail" }; // on her boat rope still, but going away
  return startHoistIn(me.boats, id, windKn(world), me.ship.crew);
}

/** A boat of ours on her way back to us: returning, recalled, on a landing's errand that ends in it, or being hauled up on the line. */
export function comingBack(world: World, id: string): boolean {
  const o = boatOfficerOf(boatVessel(world, id));
  return (o?.duty === "returning" && !o.signalled) || o?.duty === "landing" || o?.recalled !== undefined || !!o?.send?.stay || !!ropeOf(ours(world), id)?.to;
}

/**
 * "Bring the cutter on board when she arrives" (the user's UAT, 2026-12-25): ordered while she is coming back, the hoisting
 * in is kept till she lies alongside; and so is veering her astern (`then`; T247). Returns whether it was: a boat that is
 * not coming must be recalled first.
 */
export function hoistWhenIn(world: World, id: string = FIRST_CUTTER, then: "hoist" | "tow" = "hoist"): boolean {
  const b = ours(world).boats;
  const goingOut = b.work?.boat === id && b.work.kind === "hoist-out"; // she lies alongside when that is done
  if (!comingBack(world, id) && !boatInPlace(world, id) && !goingOut) return false;
  if (goingOut) b.sendTo = null; // whatever she was going out for
  const others = toHoistIn(b).filter((x) => x !== id);
  setHoistIn(b, then === "hoist" ? [...others, id] : others);
  dropToVeer(b, id);
  if (then === "tow") setToVeer(b, [...toVeer(b), id]);
  return true;
}

/**
 * After each step: the boat ordered in when she should come lies alongside, her officer's report made, and the hands hook
 * on, waiting for the way to come off the ship if there is any. Sent about something else, she is no longer to come in.
 */
export function hoistWaiting(world: World): Omit<GameEvent, "t">[] {
  const me = ours(world), tow = toVeer(me.boats), all = [...toHoistIn(me.boats), ...tow];
  if (!all.length || me.boats.work) return [];
  const forget = (x: string) => { dropHoistIn(me.boats, x); dropToVeer(me.boats, x); };
  const id = all.find((x) => boatInPlace(world, x) && !boatOfficerOf(boatVessel(world, x)) && !peopleIn(world, x));
  if (!id) {
    for (const x of all) if (!comingBack(world, x) && !boatInPlace(world, x)) forget(x);
    return [];
  }
  forget(id);
  if (tow.includes(id)) return veerAstern(world, id).ok ? [{ type: "BoatVeered", significance: 1, data: { boat: id, name: boatName(me.cls, id), back: true } }] : [];
  const r = hoistIn(world, id);
  if (r.ok && Math.abs(toKnots(me.ship.u)) > SAFE_WAY) hookOnWhen(me.boats, "way-off");
  return [{ type: "BoatHookingOn", significance: 1, data: { boat: id, name: boatName(me.cls, id), ...(r.ok ? {} : { refused: true }) } }];
}

/**
 * A boat on her boat rope keeps her place alongside: called after the ship has moved. A boat that has caught
 * the line is hauled in to her place first; the report that she is alongside is returned when she gets there.
 */
export function holdBoat(world: World): Omit<GameEvent, "t">[] {
  oneBerth(world);
  return ropesOf(ours(world)).flatMap((rope) => holdRope(world, rope));
}
/** The side she lies on, where there are boats on both. */
const sideSaid = (world: World, id: string): { side?: string } => (manyBerths(world) ? { side: sideOf(world, id) } : {});
function holdRope(world: World, rope: BoatRope): Omit<GameEvent, "t">[] {
  const me = ours(world), said: Omit<GameEvent, "t">[] = [], boat = boatVessel(world, rope.vessel);
  if (!boat) { castOff(me, rope.vessel); return said; }
  if (rope.to) {
    const goal = rope.via ?? rope.to;
    const dx = goal.x - rope.x, dy = goal.y - rope.y, d0 = Maths.hypot(dx, dy), step = HAUL_IN * DT;
    if (d0 <= step) { rope.x = goal.x; rope.y = goal.y; }
    else { rope.x += (dx / d0) * step; rope.y += (dy / d0) * step; }
    const turned = !!rope.via && d0 <= step;
    if (turned) { const on = rope.then?.shift(); if (on) rope.via = on; else delete rope.via; if (!rope.then?.length) delete rope.then; }
    const d = turned || rope.via ? Infinity : d0;
    const yaw = rope.yaw ?? 0;
    rope.yaw = Math.abs(yaw) <= HAUL_SLEW * DT ? 0 : yaw - Math.sign(yaw) * HAUL_SLEW * DT;
    if (d <= step && rope.yaw === 0) {
      delete rope.to;
      delete rope.yaw;
      // Hauled up from tow to be sent (T36), her people now go down into her.
      const manning = boatOfficerOf(boat)?.hauled ? { manning: true } : {};
      // Back from the beach, her officer's report says she is back (landing.ts, watchLandings): no second word of it.
      const reporting = !manning.manning && world.landingsDue?.some((d) => d.boat === rope.vessel);
      // Going in at once, it is told that she is away.
      const goes = !!landAfterOf(me.boats, rope.vessel) && !manning.manning;
      if (!reporting && !goes) said.push({ type: "BoatAlongside", significance: 2, data: { boat: rope.vessel, name: boatName(me.cls, rope.vessel), ...sideSaid(world, rope.vessel), ...manning } });
    }
  }
  const at = bodyToWorld(me.ship, rope.x, rope.y);
  Object.assign(boat.ship, { x: at.x, y: at.y, heading: me.ship.heading + (rope.yaw ?? 0), u: me.ship.u, v: me.ship.v, r: me.ship.r, rudder: 0, rudderCmd: 0 });
  return said;
}

/** The boat lying at the side in her place (not still being hauled in to it), if one is: this one, or the first of them. */
export function boatInPlace(world: World, id?: string): string | null {
  return ropesOf(ours(world)).find((r) => !r.to && (id === undefined || r.vessel === id))?.vessel ?? null;
}
/** The hands at the tackles are at this boat; or at another, and the one place at the side is wanted for her. */
export const tacklesBusy = (world: World, id: string): boolean => { const w = ours(world).boats.work; return !!w && (w.boat === id || !manyBerths(world)); };

/** Made fast in the place found for her (berths.ts); with none, where she takes the water, under the lee abreast the main mast. */
function ropeFor(world: World, id: string): BoatRope {
  const me = ours(world), cls = VESSEL_CLASSES[me.boats.boats[id]!.vessel!]!;
  return { vessel: id, ...(berthFor(world, id, cls.hull.beam) ?? { x: 0, y: leeOf(world) * (me.cls.hull.beam / 2 + cls.hull.beam / 2 + ALONGSIDE_GAP) }) };
}

/** She is a vessel in the world, abreast the main mast under the lee, her masts not yet stepped. */
export function putInWater(world: World, id: string, rope: BoatRope): Vessel {
  const me = ours(world);
  const cls = VESSEL_CLASSES[me.boats.boats[id]!.vessel!]!;
  const at = bodyToWorld(me.ship, rope.x, rope.y);
  addVessel(world, {
    id, cls, name: boatName(me.cls, id), preset: "bare poles", heading: me.ship.heading, speedKn: toKnots(me.ship.u),
    x: at.x, y: at.y, weatherliness: CUTTER_WEATHERLINESS,
  });
  // A smaller boat sailing as this class: her drag in the water, and drawn at her size (the-convoy-orders.md, 5).
  const spec = me.cls.boats?.find((b) => b.id === id), v = boatVessel(world, id)!;
  if (spec?.drag) (v.ship.dragging ??= []).push({ id: "small-boat", x: 0, y: 0, cdA: spec.drag, keel: true });
  if (spec?.drawn) { v.drawn = spec.drawn; v.shape = boatShapeId(cls.id, spec.drawn); }
  return v;
}

/**
 * The jolly boat or the launch, home from her work (boat-at-work.ts), left in the water: alongside if there is room there, else astern
 * on her painter, to be hauled up when there is (`then`).
 */
export function leftAfloat(world: World, id: string, then: "tow" | "alongside"): void {
  const me = ours(world), here = afloatAtWork(world, id), rope = ropeFor(world, id);
  if (here) {
    // From where she lies at the side, if she does: she is not seen to leap to the other.
    const side = boatOfficerOf(here)!.work!.side;
    if (side) Object.assign(rope, { x: side.x, y: side.y });
    here.officer = null;
  } else if (boatVessel(world, id)) return;
  else putInWater(world, id, rope);
  me.boats.boats[id]!.stage = "afloat";
  if (then === "alongside" && roomFor(world, id)) { makeFast(me, rope); holdBoat(world); return; }
  veerAstern(world, id);
  if (then === "alongside") officerOf(world, id)!.send = { stay: true };
}

/** She takes the water from the tackles, on her boat rope. */
function launch(world: World, id: string): void {
  const me = ours(world);
  putInWater(world, id, ropeFor(world, id));
  // To tow, with another lying there: she drops astern on her painter, and the other keeps her place (boats-ready.ts).
  if (me.boats.towOut === id && ropesOf(me).some((r) => r.vessel !== id)) { veerAstern(world, id); return; }
  // The boat lying there is veered astern for her; with people going down into that one, it is she who drops astern.
  if (!clearRope(world, id)) { veerAstern(world, id); return; }
  makeFast(me, ropeFor(world, id));
  holdBoat(world);
}

/** She is out of the water, or a wreck: no longer a vessel in the world. */
function unship(world: World, id: string): void {
  removeVessel(world, id);
}

/** The last boat that would swim is stove, on a night when people are to be landed or taken off: which (T187, 5). */
function lastOfThem(world: World): { last?: "landing" | "take-off" } {
  const sv = world.service;
  return sv && !sv.ended && noBoatLeft(world) ? { last: sv.how === "take-off" ? "take-off" : "landing" } : {};
}

/** The question just put, told on deck. */
function asked(world: World): GameEvent {
  const q = world.officers.inquiry!;
  return { t: world.t, type: "Inquiry", significance: 2, data: { kind: q.kind, role: q.role, nature: q.nature, facts: q.facts, proposal: q.proposal } };
}

/** Whether the landing ordered waits yet for the light on the shore, by the captain's word (T247). */
const waitsForLight = (world: World, l: LandAfter): boolean => !!l.light && !friendsKnown(world);

/**
 * A boat hauled up alongside to take a party (T218): as soon as she is in her place, her officer goes with them, as from the
 * tackles (NB16). Hoisting out, her manning sends her (stepBoatWork).
 */
export function landWhenAlongside(world: World): GameEvent[] {
  return (ours(world).boats.landAfter ?? []).flatMap((land) => landsNow(world, land));
}
function landsNow(world: World, land: LandAfter): GameEvent[] {
  const me = ours(world);
  if (waitsForLight(world, land) || tacklesBusy(world, land.boat) || !boatInPlace(world, land.boat) || boatOfficerOf(boatVessel(world, land.boat))) return [];
  if (world.landingsDue?.some((d) => d.boat === land.boat && (d.landing.recalled || d.landing.back))) return []; // called back, or back from putting men ashore (kergoat-leave.ts), her officer reports first
  if (me.boats.seats?.boat === land.boat && !me.boats.seats.going && me.boats.seats.at === world.t) return []; // he is reporting now
  // The men who came off in her are getting out of her, or the four are: she goes when they are.
  if (soldiersOf(world)?.ferried?.sides?.[land.boat] || (land.how === "take-off" && me.boats.seats?.boat === land.boat)) return [];
  dropLandAfter(me.boats, land.boat);
  const sitting = seatedIn(world, land.boat)?.left === 0;
  const kept = land.how === "take-off" ? keptForWater(world, land.boat) : null;
  if (kept) return [{ ...kept, t: world.t }];
  // The surf got up while they waited: the question he would have asked had she been ordered in now.
  const order = { kind: land.how, boat: land.boat, party: land.party, place: land.place };
  const rough = land.light && offerSurfCounsel(world, order);
  if (rough) return [...rough, asked(world)];
  const r = sendToLand(world, land.how, land.boat, land.party, land.place);
  if (!r.ok) return [];
  return [{
    t: world.t, type: "BoatHoistedOut", significance: 2,
    data: {
      boat: land.boat, name: boatName(me.cls, land.boat), alongside: true, landing: land.how, party: partyOf(world, land.party)?.name ?? "the party", ...(sitting ? { sitting: true } : {}), ...(partyOf(world, land.party)?.kind === "passengers" ? { passengers: true } : {}),
      place: placeOf(world, land.place)?.name ?? "the beach", officer: boatOfficerName(me.cls, land.boat), ...(r.due !== undefined && !turnsBack(world, land) ? { due: r.due } : {}),
    },
  }];
}

/** Away now with the four, she would find too little water at the beach: no hour is given for her to be back from landing them (beach-water.ts). */
function turnsBack(world: World, land: { how: string; boat: string; party: string }): boolean {
  const p = partyOf(world, land.party);
  return land.how === "land" && p?.kind === "passengers" && tooLateForFour(world, land.boat, p.count, seatedIn(world, land.boat)?.left ?? 0);
}

/** One step of the evolution in hand, and what it does to the world. */
export function stepBoatWork(world: World): GameEvent[] {
  const me = ours(world), work = me.boats.work;
  if (!work) return startNext(world); // the hands were called off the boat they were at
  const kind: BoatWorkKind = work.kind, t = world.t;
  const raw = stepBoats(me.boats, { windKn: windKn(world), wayKn: toKnots(me.ship.u), crew: me.ship.crew }, DT, world.rng);
  // Hoisted out to take possession of a struck vessel (the-convoy-and-the-summons.md, 5): manned, she goes to her.
  const send = me.boats.sendTo;
  const out = raw.map((e: BoatEvent): GameEvent => {
    const data = { boat: e.boat, name: boatName(me.cls, e.boat), kind };
    switch (e.type) {
      case "BoatStage": return { t, type: "BoatStage", significance: 0, data: { ...data, stage: e.stage, ...(e.begins ? { begins: true } : {}) } };
      case "BoatInWater":
        launch(world, e.boat);
        return { t, type: "BoatInWater", significance: 0, data };
      // Hoisted out to be towed (T36): rigged, she is veered astern rather than manned and reported hoisted out.
      case "BoatManned":
        // For the soldiers (T289): to a place of her own at the side, and in.
        if (mannedForWork(world, e.boat)) { me.boats.towOut = null; return { t, type: "BoatHoistedOut", significance: 2, data: { ...data, landing: "take-off", party: soldiersOf(world)!.name, place: placeOf(world, soldiersOf(world)!.place ?? "")?.name ?? "the beach", officer: boatOfficerName(me.cls, e.boat) } }; }
        if (me.boats.towOut === e.boat) return { t, type: "BoatVeered", significance: 2, data };
        return { t, type: "BoatHoistedOut", significance: 2, data: { ...data, ...sideSaid(world, e.boat) } };
      case "BoatOutOfWater":
        unship(world, e.boat);
        return { t, type: "BoatOutOfWater", significance: 0, data };
      case "BoatStowed": return { t, type: "BoatStowed", significance: 2, data };
      case "BoatClearedAway": return { t, type: "BoatClearedAway", significance: 2, data: me.boats.boats[e.boat]?.readied ? { ...data, officer: boatOfficerName(me.cls, e.boat) } : data };
      case "BoatStove":
        unship(world, e.boat);
        return { t, type: "BoatStove", significance: 3, data: { ...data, cause: e.cause, ...lastOfThem(world) } };
      // Ready to hook on, and waiting on the ship's way: the captain may want to take it off her.
      case "BoatHeld": return { t, type: "BoatHeld", significance: 2, data: { ...data, wayKn: Math.abs(toKnots(me.ship.u)), ...(me.boats.sendTo?.boat === e.boat || me.boats.towOut === e.boat || heaving(me) ? {} : { choice: true }), ...(tackleOf(me).some((a) => a.where === "down" && !a.lead) ? { fast: true } : {}) } };
    }
  });
  // Her crew mustered at the side (T113 part 5) are in her once she is manned, and stand down when she is stowed or stove.
  // At quarters they stay away from the ship while she is away (T138), mustered as she is manned if they were not (her
  // errand a prize: armed); not at quarters, the watch's men are nobody's loss.
  for (const e of raw) {
    if (e.type === "BoatStowed" || e.type === "BoatStove") releaseParty(me, boatParty(e.boat));
    // Hoisted in: where she was seen while she was away is of no more use, and the master rubs it off the chart (T226, the
    // user: a line to the cutter stood there after she was aboard, and seemed to be a course of hers).
    if (e.type === "BoatStowed" && me === ours(world)) eraseOf(world, e.boat);
    else if (e.type === "BoatManned") {
      if (!atQuarters(world, me) || me.boats.towOut === e.boat) releaseParty(me, boatParty(e.boat));
      else if (!workParty(me, boatParty(e.boat))) musterBoatCrew(world, e.boat, send?.boat === e.boat);
    }
  }
  if (send && raw.some((e) => e.type === "BoatStove" && e.boat === send.boat)) me.boats.sendTo = null;
  const tow = me.boats.towOut;
  if (tow && raw.some((e) => e.type === "BoatStove" && e.boat === tow)) me.boats.towOut = null;
  if (tow && raw.some((e) => e.type === "BoatManned" && e.boat === tow)) {
    me.boats.towOut = null;
    veerAstern(world, tow);
  }
  if (send && raw.some((e) => e.type === "BoatManned" && e.boat === send.boat)) {
    me.boats.sendTo = null;
    possess(world, send.vessel, send.boat);
    const o = send.then ? officerOf(world, send.boat) : undefined;
    if (o) o.next = send.then;
  }
  // Hoisted out to land a party or take one off (NB16): manned, she goes, and the report of her in the water says so.
  // Refused then (the party gone ashore some other way), she lies alongside as any boat hoisted out, and the order
  // given again says why.
  for (const e of raw) if (e.type === "BoatStove") dropLandAfter(me.boats, e.boat);
  const manned = raw.find((e) => e.type === "BoatManned")?.boat, land = manned && landAfterOf(me.boats, manned);
  if (land && !waitsForLight(world, land)) {
    dropLandAfter(me.boats, land.boat);
    const r = sendToLand(world, land.how, land.boat, land.party, land.place);
    const told = out.find((e) => e.type === "BoatHoistedOut" && e.data?.boat === land.boat);
    if (r.ok && told) {
      told.data = {
        ...told.data, landing: land.how, party: partyOf(world, land.party)?.name ?? "the party", ...(partyOf(world, land.party)?.kind === "passengers" ? { passengers: true } : {}), place: placeOf(world, land.place)?.name ?? "the beach",
        officer: boatOfficerName(me.cls, land.boat), ...(r.due !== undefined && !turnsBack(world, land) ? { due: r.due } : {}),
      };
    }
  }
  return [...out, ...startNext(world)];
}

/** The first of the boats waiting their turns (T58): hoisted out, or cleared away, as soon as the hands are free, or the first lieutenant says why not. */
function startNext(world: World): GameEvent[] {
  const me = ours(world), t = world.t;
  const taken = (id: string) => !roomFor(world, id) && !(waitsFor(me.boats, id)?.room && placeFor(world, id));
  // One told off to wait for the boat rope keeps her turn till it is free (a newcomer's night, 2026-12-30: "the launch waits until it is free", and she was forgotten).
  const next = waiting(me.boats).find((x) => !x.rope || !taken(x.boat));
  if (!next || me.boats.work) return [];
  const data = { boat: next.boat, name: boatName(me.cls, next.boat) };
  if (!next.clear && !next.tow && !next.rope && taken(next.boat) && aboard(me.boats.boats[next.boat])) {
    next.rope = true;
    return [{ t, type: "BoatNotHoisted", significance: 2, data: { ...data, kind: "hoist-out", why: "rope taken" } }];
  }
  strikeOff(me.boats, next.boat);
  const r: HoistAnswer & { mustered?: Mustered } = next.clear ? clearAway(world, next.boat) : next.tow ? hoistOutToTow(world, next.boat) : hoistOut(world, next.boat, next.room);
  if (!r.ok) return [{ t, type: "BoatNotHoisted", significance: 2, data: { ...data, kind: next.clear ? "clear-away" : "hoist-out", why: r.why } }];
  if (next.at !== undefined) me.boats.work!.at = next.at; // ordered when she was put in the queue
  // Her crew told off now, and not when he answered: what they cost the guns is said now.
  const m = r.mustered;
  return m?.guns ? [{ t, type: "BoatMustering", significance: 2, data: { ...data, guns: m.guns, left: gunsLeftWords({ men: m.guns, silenced: m.silenced, filled: m.filled }) } }] : [];
}

const STAGE_WORDS: Record<string, string> = {
  "clear away": "clearing away", "hook on": "hooking on", "sway up": "swaying up", "sway out": "swaying out",
  lower: "lowering", "man the boat": "manning her", "sway in": "swaying in", "lower into the chocks": "lowering her into the chocks",
  "hoist up": "hoisting her up", "secure at the davits": "securing her at the davits",
};

/**
 * The errand a boat of ours was sent on, in the words of the status (NB15): "to land the passengers at the cove". Kept
 * until she is alongside again, for the ship does not see her come off the beach. Null if she is on none.
 */
export function landingErrand(world: World, id: string): string | null {
  const l = boatOfficerOf(boatVessel(world, id))?.landing ?? world.landingsDue?.find((d) => d.boat === id)?.landing;
  if (!l) return null;
  const party = partyOf(world, l.party)?.name ?? "the party", place = placeOf(world, l.place)?.name ?? "the beach";
  if (l.how === "take-off") return `to take off ${party} from ${place}`;
  return l.wait ? `to land ${party} at ${place} and bring them off` : `to land ${party} at ${place}`;
}

/**
 * What the captain can see of his boats, for `status`: the evolution in hand with its stage and
 * the whole minutes it has still to run, a boat alongside or away, a boat stove. Null when all
 * are stowed. `minutes` puts a number of seconds in words ("five minutes").
 */
/** Our boat in another vessel's tow (a prize took her astern): another vessel's business, not ours (T145). */
const inOthersTowWords = (name: string, by: string | undefined) => `The ${name} is in tow astern of the ${by ?? "prize"}`;

/**
 * Whether the boats' report is routine state of another vessel, our boat in her tow (T145, the user: "Deux Freres is
 * towing the cutter" does not belong in the status panel): the slate leaves it out.
 */
export function boatsReportRoutine(world: World, report: string | null): boolean {
  if (!report) return false;
  const me = ours(world), of = (words: string) => report === words;
  return Object.keys(me.boats.boats).some((id) => {
    const by = world.ships.find((v) => v.id === boatOfficerOf(boatVessel(world, id))?.towedBy);
    return !!by && by !== me && of(inOthersTowWords(boatName(me.cls, id), by.ship.name));
  });
}

export function boatsReport(world: World, minutes: (seconds: number) => string): string | null {
  const me = ours(world), work = workLine(world, minutes);
  const lines = Object.keys(me.boats.boats).map((id) => (work && me.boats.work?.boat === id ? null : boatLine(world, id, !!work)));
  const all = [work, ...lines, ...atWork(world).map((id) => (work && me.boats.work?.boat === id ? null : `The ${boatName(me.cls, id)} is ${workDoing(world, id)}${nextFor(world, id)}`))].filter((l): l is string => !!l);
  return all.length ? [...new Set(all)].map((l, i) => (i ? l.replace(/^The /, "the ") : l)).join("; ") : null;
}

/** The hands at the tackles: which boat, at what, and how long yet; and what she is for. */
function workLine(world: World, minutes: (seconds: number) => string): string | null {
  const me = ours(world), work = boatWorkInHand(me.boats);
  if (work) {
    const left = minutes(Math.max(1, Math.round(work.left / 60)) * 60);
    const name = boatName(me.cls, work.boat);
    // Held swayed out for the way to come off the ship (the play of seed 27205): not "two minutes more" for an hour.
    if (me.boats.work?.held && work.kind === "hoist-out") return `The ${name} swayed out ready, waiting for ${tackleOf(me).some((a) => a.where === "down" && !a.lead) ? "the stream to ease" : "the way to come off the ship"}`;
    // The boat waiting her turn (T58), and what for where it is not what the hands are at now.
    const forWhat = (x: { boat: string; tow?: boolean }) => (shuttleOf(soldiersOf(world)?.ferried, x.boat) ? ", to go in for the soldiers" : x.tow ? ", to tow astern" : "");
    const [nx, ...rest] = waiting(me.boats), clearing = work.kind === "clear-away";
    const then = (!nx ? "" : nx.boat === work.boat ? (nx.clear ? "; then to be cleared away again" : `; then out again${nx.tow ? ", to tow astern" : ""}`)
      : `; the ${boatName(me.cls, nx.boat)}${!!nx.clear === clearing ? "" : nx.clear ? " to be cleared away" : " to be hoisted out"} after her${forWhat(nx)}`)
      + rest.map((x, i) => `, and the ${boatName(me.cls, x.boat)}${!!x.clear === clearing ? "" : x.clear ? " to be cleared away" : " to be hoisted out"} after the ${boatName(me.cls, (rest[i - 1] ?? nx!).boat)}${forWhat(x)}`).join("");
    if (clearing) return `Clearing away the ${name}, ${left} more${then}`;
    // Hoisted out to be towed (T36): her last stage rigs her, and nobody stays in her.
    const tow = work.kind === "hoist-out" && me.boats.towOut === work.boat && !shuttleOf(soldiersOf(world)?.ferried, work.boat);
    const stage = tow && /^man\b/.test(work.stage) ? "rigging her" : STAGE_WORDS[work.stage] ?? work.stage, towing = tow ? " to tow astern" : shuttleOf(soldiersOf(world)?.ferried, work.boat) ? ", to go in for the soldiers" : "";
    const after = work.kind === "hoist-out" ? nextFor(world, work.boat) : "";
    // A boat at davits is lowered and hoisted up to them, not hoisted out and in (T35).
    if (me.boats.boats[work.boat]?.stowage !== "booms") {
      return `${work.kind === "hoist-out" ? "Lowering" : "Hoisting up"} the ${name}${towing}: ${stage}, ${left} more${after}${then}`;
    }
    return `Hoisting ${work.kind === "hoist-out" ? "out" : "in"} the ${name}${towing}: ${stage}, ${left} more${after}${then}`;
  }
  return null;
}

/** A boat of ours in the water, stove, or standing ready aboard; null for one that is stowed. With the hands at another (`busy`), nothing of those aboard. */
function boatLine(world: World, id: string, busy: boolean): string | null {
  const is = boatIs(world, id, busy);
  return is && is + nextFor(world, id);
}

/** How many of a party going down into her are there already: ", two of them in her"; "" for none. */
const inHer = (world: World, id: string): string => { const s = seatedIn(world, id); return s && s.party.kind === "passengers" && s.in > 0 && s.in < s.party.count ? `, ${numberWords(s.in)} of them in her` : ""; };

function boatIs(world: World, id: string, busy: boolean): string | null {
  const me = ours(world), b = me.boats.boats[id]!, name = boatName(me.cls, id);
  if (b.stage === "stove") return `The ${name} is stove`;
  if (busy && b.stage !== "afloat") return null;
  const ready = Object.entries(me.boats.boats).filter(([, x]) => x.stage === "cleared away");
  if (b.stage === "cleared away" && ready.length > 1) {
    const names = ready.map(([x]) => `the ${boatName(me.cls, x)}`).join(" and ");
    return `${names.replace(/^t/, "T")} are cleared away, ready to hoist out${ready.every(([, x]) => x.readied) ? ", their crews mustered at the side" : ""}`;
  }
  if (b.stage === "cleared away") return `The ${name} is cleared away, ready to hoist out${b.readied ? `, her crew mustered at the side, ${boatOfficerName(me.cls, id)} to command` : ""}`;
  if (b.stage !== "afloat") return null;
  const bo = boatOfficerOf(boatVessel(world, id)), duty = bo?.duty;
  if (duty === "at-work") return null; // at her work: `workDoing` says it (boat-errand.ts)
  // Hauled up from tow to be sent (T36): along the side, then manned.
  const rope = ropeOf(me, id), dry = onDrySand(world, id), lies = dry ? `is on the sand ${sideOf(world, id)}` : `lies alongside ${sideOf(world, id)}`;
  if (rope?.to && bo?.hauled) return `The ${name} is being hauled up alongside from astern, to be manned`;
  if (rope && bo?.hauled) return `The ${name} ${lies}, her people going down into her`;
  if (rope?.to) return `The ${name} has our line, and is hauling alongside`;
  // The party going down into her for the beach (T218): she is not away yet, whatever the first lieutenant has ordered.
  if (rope && bo?.landing?.how === "land") return `The ${name} ${lies}, ${partyOf(world, bo.landing.party)?.name ?? "the party"} going down into her${inHer(world, id)}`;
  if (me.boats.seats?.boat === id) return `The ${name} ${lies}, ${seatsWords(world, id)}`;
  if (rope) return `The ${name} ${lies}, ${duty === "making-sail" ? "making sail" : crewOut(world, id) ? "with nobody in her" : "manned"}`;
  // In a heavy sea (T44): what her officer chose, and his signal of distress.
  const distress = bo?.distress !== undefined ? ", flying a signal of distress" : "";
  // Lost, as the ship was told; away on a landing, as far as the ship knows, and overdue once missed (NB15).
  if (bo?.wreckTold !== undefined) return `The ${name} is lost on the rocks`;
  const errand = landingErrand(world, id);
  if (errand) return `The ${name} is away ${errand}${bo?.overdueTold !== undefined ? `, and overdue: ${boatOfficerName(me.cls, id)} looked to be back by ${aboutTimeWords(bo.due!)}` : ""}`;
  if (duty === "returning") return bo?.signalled ? `The ${name} is ${signalledWords(world, bo)}${distress}` : `The ${name} is returning${distress}`;
  if (duty === "weathering" && !bo!.signalled) return `The ${name} is ${weatherWords(world, bo!)}${distress}`;
  if (duty === "in-tow") {
    const by = world.ships.find((v) => v.id === boatOfficerOf(boatVessel(world, id))?.towedBy);
    if (by === me && bo?.send) return `The ${name} is in tow astern of us, to be hauled up ${mayHaulUp(me) ? roomFor(world, id) ? "now" : `when the ${boatName(me.cls, inHerPlace(world, id) ?? id)}'s away from the side` : "when the way is off the ship"}`;
    if (by === me && dry) return `The ${name} is on the sand astern of us`;
    return by === me ? `The ${name} is in tow astern of us` : inOthersTowWords(name, by?.ship.name);
  }
  // What we signalled or hailed her to do (T38), and our signal to her if it flies unanswered.
  const told = boatOfficerOf(boatVessel(world, id));
  const flying = (me.hoists ?? []).some((h) => h.kind === "prize" && h.boat === id && h.down === undefined && !told?.answered?.includes(h.serial)) ? "; our signal to her is flying" : "";
  if (told?.signalled) return `The ${name} is ${signalledWords(world, told)}${flying}`;
  if (flying) return `The ${name} is away${flying}`;
  if (duty === "possessing" && boatOfficerOf(boatVessel(world, id))!.oars) {
    const prize = world.ships.find((v) => v.id === boatOfficerOf(boatVessel(world, id))!.prize);
    return `The ${name} is pulling for the ${prize?.ship.name ?? "prize"}`;
  }
  if (duty === "lying-by") {
    // Said as it is (ticket T24): her prize may have sailed off under her standing orders.
    const o = boatOfficerOf(boatVessel(world, id))!, prize = world.ships.find((v) => v.id === o.prize), boat = boatVessel(world, id)!;
    if (!prize) return `The ${name} is away, lying to`;
    const r = Maths.hypot(prize.ship.x - boat.ship.x, prize.ship.y - boat.ship.y);
    return r <= LYING_BY ? `The ${name} is lying by the ${prize.ship.name}` : `The ${name} is lying to, ${rangeWords(byEye(r / NAUTICAL_MILE))} from the ${prize.ship.name}`;
  }
  const recall = (me.hoists ?? []).some((h) => h.kind === "recall" && h.down === undefined) ? "; the recall is flying" : "";
  return `${duty === "lying-to" ? `The ${name} is away, lying to` : `The ${name} is away, standing on her course`}${recall}`;
}
