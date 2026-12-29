/**
 * Men brought off a beach by loads (docs/design/the-pilots-channel.md, "Why the ship goes in", RB1 to RB4; the user, 2026-12-28): more than the
 * boat holds, so that she goes to and fro until all are aboard, or the captain calls her off it. How many have come is known as they climb the side.
 *
 * They come down to the beach once the passengers have been landed and met. A boat ordered in for them is kept to the work: alongside, she is emptied
 * and goes again. Once she could not be back in time for the ship to be got out over the bar, she lies alongside, and it is the captain who sends her.
 */
import { skyPlace } from "../core/sky.ts";
import { barWater, BOAT_AHEAD, boatBar, channelStage, outByLine, outsideTheBar } from "./channel.ts";
import { boatInPlace, boatName, boatVessel, shoreBoat } from "./boats.ts";
import { boatOfficerOf, type Said } from "./boat-officer.ts";
import { partyOf, PER_HEAD, placeOf, PULL_RECKONED, sendToLand, type Landing, type ShoreParty } from "./landing.ts";
import { DT, ours, removeVessel, type World } from "./world.ts";
import { depthAt, tideHeight } from "../coast/coast.ts";
import { byTheLine, onTheLine } from "../coast/pilots-bay.ts";
import type { Pt } from "../core/shapes.ts";
import type { ShipClass } from "../ship/types.ts";

/** What a party brought off by loads has besides (`ShoreParty.ferried`). */
export interface Ferried {
  /** How many are aboard the ship, up the side and counted. */
  aboard: number;
  /** The boat kept going to and fro for them. */
  boat?: string;
  /** Alongside with so many in her, and when the last of them is up the side (game time). */
  load?: number;
  emptied?: number;
  /** When they come down to the beach, unmet (game time). */
  downAt?: number;
  /** They are off the beach by this (game time), whoever is left there: the tide runs off the sands, and there is nowhere to stand unseen. */
  until?: number;
  /**
   * The ship outside the sands: how many will have come off when those who have come down to the beach are aboard. Their officer brings down as many as two boats hold, and keeps the
   * rest in the wood (the user, 2026-12-28: "only one boatload"; they come down "as soon as the ship makes it into the pool"). Absent, they have all come down, or none yet.
   */
  most?: number;
  /** She has lain inside, and they have seen her: all of them come down. */
  seen?: true;
  /** The captain has been told that they have gone. */
  gone?: true;
  /** The boats held alongside for the tide, and the captain told of it; at his word one boat more goes, and he is asked again. */
  held?: "told" | "go";
  /** The captain means to take the ship out while they are at it, and has told the boats to meet her outside the bar (channel-meet.ts): the ship's tide is no matter to them. */
  outside?: true;
  /** The jolly boat put to it too. */
  jolly?: Shuttle;
}

/**
 * The jolly boat going to and fro. There is one place on the boat rope, and it is the cutter's: she comes to the other side, and is a place on the
 * water and no vessel, as when she lies at the bar (channel-lead.ts).
 */
export interface Shuttle {
  stage: "lowering" | "in" | "loading" | "out" | "emptying";
  x: number;
  y: number;
  until?: number;
  load?: number;
  /** Coming out, and over the bar. */
  over?: true;
  /** Called off it: alongside and emptied, she is done; or she takes the pilot to the bar, to lie there or to lead. */
  then?: "home" | "lie" | "lead";
}

/** How many of them there are: more than the boats can bring off before the first lieutenant would keep them alongside, so that the last must be left or the ship risked for them (the user, 2026-12-28; the-royalists.md). ESTIMATE. */
export const SOLDIERS = 120;
/** Men in a boat of so many feet, her own people among them, in moderate weather: May gives 26 for a 20 ft cutter; the jolly boat narrower. ESTIMATE for her. */
const CARRIES: { ft: number; men: number }[] = [{ ft: 20, men: 26 }, { ft: 0, men: 11 }];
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

/** How many soldiers a boat carries at a time, beside the men who pull and steer her. */
export function holdsOf(cls: ShipClass, boatId: string): number {
  const b = cls.boats?.find((x) => x.id === boatId);
  return b ? Math.max(1, CARRIES.find((c) => b.lengthFt >= c.ft)!.men - (b.crew ?? 10)) : 0;
}

/** Those in our boats, from the beach to the ship's side. */
function inBoats(world: World, f: Ferried): number {
  return world.ships.reduce((n, v) => n + (boatOfficerOf(v)?.landing?.load ?? 0), 0) + (world.landingsDue ?? []).reduce((n, d) => n + (d.landing.load ?? 0), 0) + (f.load ?? 0) + (f.jolly?.load ?? 0);
}
/** Whether they have gone up from the beach for the night, whoever is left. */
export const soldiersGone = (world: World): boolean => { const p = soldiersOf(world), u = p?.ferried!.until; return p?.where === "ashore" && u !== undefined && world.t >= u; };

/** As many as two boats hold: so many are brought down to the open sand for a ship that lies outside. */
export const oneLoad = (world: World): number => [...new Set([shoreBoat(world), JOLLY])].reduce((n, id) => n + holdsOf(ours(world).cls, id), 0);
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
  return !p ? 0 : soldiersGone(world) ? inBoats(world, p.ferried!) : (p.ferried!.most ?? p.count) - p.ferried!.aboard;
}

/** How many are on the beach, those in the boats left out. */
export function onBeach(world: World): number {
  const f = soldiersOf(world)?.ferried;
  return f ? ferryLeft(world) - inBoats(world, f) : 0;
}

/** How many a boat at the beach takes in: her fill, or what is left there. */
export const loadFor = (world: World, boatId: string): number => Math.min(holdsOf(ours(world).cls, boatId), onBeach(world));

/** A trip there and back, and up the side (s), as he reckons it; `from`, where the ship lies for it. */
export function tripTakes(world: World, party: ShoreParty, boatId: string, from: Pt = ours(world).ship): number {
  const me = from, place = placeOf(world, party.place ?? "") ?? world.shorePlaces?.[0];
  if (!place) return 0;
  return (2 * Math.hypot(place.x - me.x, place.y - me.y)) / PULL_RECKONED + 2 * loadFor(world, boatId) * PER_HEAD.armed;
}

/** Whether a boat sent now would be back too late for the ship to go out over the bar on this tide; false where there is no bar, or it has shut already. */
export function tooLateFor(world: World, party: ShoreParty, boatId: string): boolean {
  const bar = barWater(world);
  return !!bar && !outsideTheBar(world) && world.t >= bar.from && world.t < bar.until && world.t + tripTakes(world, party, boatId) + GETTING_OUT > bar.until;
}

/** How long a boat sent now is in getting to the beach (s), from where the ship lies. */
const inThere = (world: World, party: ShoreParty, from: Pt): number => { const place = placeOf(world, party.place ?? "") ?? world.shorePlaces?.[0]; return place ? Math.hypot(place.x - from.x, place.y - from.y) / PULL_RECKONED : 0; };
/** How many trips a boat may make, each of `takes`, and still find them on the beach. No end to them, where they keep no hour. */
export function tripsTillGone(world: World, takes: number, from: Pt = ours(world).ship): number {
  const p = soldiersOf(world), u = p?.ferried!.until;
  if (!p || u === undefined) return Infinity;
  return Math.max(0, Math.floor((Math.min(u - inThere(world, p, from), lastOverBar(world, p, from)) - world.t) / takes) + 1);
}
/** The last a boat may leave a ship outside the bar, and be out over it again with the men in her before it dries (game time); no end to it from inside. */
export function lastOverBar(world: World, party: ShoreParty, from: Pt = ours(world).ship): number {
  const bar = boatBar(world), place = placeOf(world, party.place ?? "") ?? world.shorePlaces?.[0];
  if (!bar || !place || byTheLine(from).along > OVER_BAR) return Infinity;
  // Dry now: this tide's has run off, or is still to come.
  if (world.t < bar.from) return tideHeight(world, world.t + 600, place) < tideHeight(world, world.t, place) ? -Infinity : Infinity;
  const over = onTheLine(OVER_BAR);
  return bar.until - inThere(world, party, from) - holdsOf(ours(world).cls, shoreBoat(world)) * PER_HEAD.armed - Math.hypot(place.x - over.x, place.y - over.y) / PULL_RECKONED;
}
/** Whether a boat sent now would find no water on the bar as she came out: she would lie on the sand till the morning tide with the men in her. */
export const barDryFor = (world: World, party: ShoreParty): boolean => world.t > lastOverBar(world, party);
/** Whether a boat sent now would find the beach empty. */
export const goneBefore = (world: World, party: ShoreParty): boolean => party.ferried?.until !== undefined && world.t + inThere(world, party, ours(world).ship) >= party.ferried.until;

export const JOLLY = "jolly-boat";
/** To lower her with her crew (s), the pilot, the pole and the lantern too when she goes to the bar (channel-lead.ts); and the least water she floats in, laden (m). ESTIMATES. */
const LOWERED_IN = 240, FLOATS_IN = 0.5;
/** Lying in the water already, rigged, she has only to be hauled up and manned (s): as a boat is from the tackles (crew/boats.ts). */
const MANNED_IN = 120;
/** The bar is behind her from here on, standing in; and from there on, coming out (m along the pilot's line). */
const INSIDE_BAR = -1200, OVER_BAR = -1750;
/** So far to one side of the pilot's line (m) no ship lies in his channel. */
const ASIDE = 300;
/** Where a boat steers for on her way between a ship outside the sands and the beach: along the pilot's channel, and not across the banks to either side of it. */
function byChannel(world: World, from: Pt, to: Pt): Pt {
  if (!world.channel) return to;
  const a = byTheLine(from).along, b = byTheLine(to).along, out = outByLine(world, from, to);
  if (out) return out;
  if (a < OVER_BAR && b > OVER_BAR) return onTheLine(OVER_BAR + 1);
  return b > a && a < INSIDE_BAR ? onTheLine(a + BOAT_AHEAD) : to;
}

/** The jolly boat put to it. False if she is away with the pilot, or at it already. */
export function sendJolly(world: World): "sent" | "at it" | "pilot" {
  const f = soldiersOf(world)!.ferried!, me = ours(world).ship;
  if ((world.channel?.guide?.stage ?? "alongside") !== "alongside") return "pilot";
  if (f.jolly && !f.jolly.then) return "at it";
  if (f.jolly) delete f.jolly.then;
  else f.jolly = { stage: "lowering", x: me.x, y: me.y, until: world.t + fromTheWater(world) };
  return "sent";
}

/** Hoisted out already, and lying alongside or astern: it is that boat that goes, and none is left there (the second newcomer: told that she was ten yards off, when she lay at the bar). How long till
 * she is away with her crew (s): sooner than from the davits. */
export function fromTheWater(world: World): number {
  const b = ours(world).boats.boats[JOLLY];
  if (!b || !boatVessel(world, JOLLY)) return LOWERED_IN;
  const ready = b.stage === "afloat" ? MANNED_IN : LOWERED_IN;
  removeVessel(world, JOLLY);
  b.stage = "stowed";
  return ready;
}

/**
 * Where a boat takes the ground, pulling from the ship to the place. In the pilot's bay she goes in by his channel, and the edge is where it shoals, inside the bar: looked
 * for on the straight line from the ship, it leapt a quarter of a mile from the one bank to the other as she swung to her anchor, and the boat rowed to and fro after it for
 * an hour (played as told, 2026-12-28).
 */
function edgeAt(world: World, place: Pt, from: Pt): Pt {
  if (world.channel) {
    const head = byTheLine(place).along;
    for (let m = Math.min(head, Math.max(INSIDE_BAR, byTheLine(from).along)); m < head; m += 5) if (depthAt(world, onTheLine(m)) < FLOATS_IN) return onTheLine(m);
    return place;
  }
  const me = ours(world).ship, d = Math.hypot(place.x - me.x, place.y - me.y) || 1, at = (m: number) => ({ x: me.x + ((place.x - me.x) * m) / d, y: me.y + ((place.y - me.y) * m) / d });
  for (let m = 0; m < d; m += 5) if (depthAt(world, at(m)) < FLOATS_IN) return at(m);
  return place;
}

function pullTo(b: Shuttle, to: Pt): boolean {
  const d = Math.hypot(to.x - b.x, to.y - b.y), step = PULL_RECKONED * DT;
  if (d <= step) { b.x = to.x; b.y = to.y; return true; }
  b.x += ((to.x - b.x) / d) * step; b.y += ((to.y - b.y) / d) * step;
  return false;
}

function stepJolly(world: World, p: ShoreParty): Said[] {
  const f = p.ferried!, b = f.jolly!, me = ours(world).ship, due = b.until !== undefined && world.t >= b.until;
  if (b.stage === "lowering") { b.x = me.x; b.y = me.y; if (due) { b.stage = "in"; delete b.until; } return []; }
  if (b.stage === "in") {
    if (b.then) { b.stage = "out"; return []; } // called back before she was in
    const edge = edgeAt(world, placeOf(world, p.place!)!, b), next = byChannel(world, b, edge);
    if (pullTo(b, next) && next === edge) { b.stage = "loading"; b.load = loadFor(world, JOLLY); b.until = world.t + b.load * PER_HEAD.armed; }
    return [];
  }
  if (b.stage === "loading") { if (due) { b.stage = "out"; delete b.until; } return []; }
  if (b.stage === "out") {
    // Out by the line, and once over the bar straight to a ship outside. One that lay to, set up abreast of the bar and a mile to one side of it, was steered for by the line, left
    // for it again and steered for again, for two hours and a half (played on the page, 2026-12-29).
    const aside = !!world.channel && Math.abs(byTheLine(me).off) > ASIDE, from = byTheLine(b);
    if (aside && (from.along <= OVER_BAR || Math.abs(from.off) > ASIDE)) b.over = true;
    const next = aside ? (b.over ? me : onTheLine(Math.max(OVER_BAR - 1, from.along - BOAT_AHEAD))) : byChannel(world, b, me); if (pullTo(b, next) && next === me) { b.stage = "emptying"; b.until = world.t + (b.load ?? 0) * PER_HEAD.armed; delete b.over; }
    return [];
  }
  if (!due) return [];
  const load = b.load ?? 0;
  const first = !f.aboard; f.aboard += load; delete b.load; delete b.until;
  const data = { load, left: ferryLeft(world), aboard: f.aboard, name: "jolly boat", ...(first && load ? { officer: true } : {}), ...(soldiersGone(world) ? { over: true, behind: p!.count - f.aboard - inBoats(world, f) } : {}) }, then = b.then;
  const wood = data.left ? 0 : inTheWood(world);
  if (wood) { delete f.jolly; delete f.boat; if (then && then !== "home") toPilot(world, then); return [told({ ...data, wood, how: "wood" })]; }
  if (data.left === 0 && !soldiersGone(world)) { delete f.jolly; allAboard(p); if (then && then !== "home") toPilot(world, then); return [told({ ...data, how: "all" })]; }
  if (then) { delete f.jolly; if (then !== "home") toPilot(world, then); return load ? [told({ ...data, how: "stopped" })] : []; }
  const late = heldFor(world, p, JOLLY);
  if (late || onBeach(world) === 0) { delete f.jolly; return [told({ ...data, ...late, how: late?.first ? "late" : "stopped" })]; }
  b.stage = "in";
  return [told({ ...data, how: "again" })];
}

/** Nine o'clock, and they go up from the beach: the captain is told once who is left. */
function goneUp(world: World, p: ShoreParty): Said[] {
  const f = p.ferried!;
  if (f.gone || !p.place || !soldiersGone(world)) return [];
  f.gone = true;
  if (f.most !== undefined && f.aboard >= f.most) return []; // told already that the rest are in the wood
  const boats = inBoats(world, f) - (f.load ?? 0), shore = p.count - f.aboard - inBoats(world, f);
  return shore > 0 ? [told({ how: "gone", shore, aboard: f.aboard, boats })] : [];
}

/** The pilot goes down into her, and she is away to the bar. */
const toPilot = (world: World, want: "lie" | "lead"): void => { const me = ours(world).ship; world.channel!.guide = { stage: "going", want, x: me.x, y: me.y }; };
const allAboard = (p: ShoreParty): void => { p.where = "ship"; delete p.place; delete p.ferried!.boat; };

/** From the last of them up the side to her being out over the bar under her topsails, at the quickest (s): sixteen to twenty minutes, by scripted evenings. ESTIMATE. */
const AT_THE_QUICKEST = 960;

/**
 * Kept from going in again by the tide: what the captain is told, and nothing after till he has sent one again; null where she may go. His word sends one boat more, as
 * M. de Kergoat asks, and then he is told again, and whether the ship would be shut in for it (`lost`): she used to go to and fro till the beach was empty, and the bar shut.
 */
function heldFor(world: World, p: ShoreParty, id: string): { first?: true; back?: number; shuts?: number; lost?: true; beach?: true; bar?: true } | null {
  const f = p.ferried!;
  if (goneBefore(world, p)) return { first: true, beach: true };
  if (barDryFor(world, p)) return { first: true, bar: true };
  if (f.outside) return null; // they come out to the ship, wherever she is by then
  if (f.held === "told") return {};
  if (!tooLateFor(world, p, id)) return null;
  f.held = "told";
  const back = world.t + tripTakes(world, p, id), shuts = barWater(world)!.until;
  return { first: true, back, shuts, ...(back + AT_THE_QUICKEST > shuts ? { lost: true as const } : {}) };
}

/** Called off the work: she comes back with whom she has, and goes in no more. False if she is not at it. */
export function endFerry(world: World, boatId: string): boolean {
  const f = soldiersOf(world)?.ferried;
  if (f?.jolly && boatId === JOLLY && !f.jolly.then) { f.jolly.then = "home"; return true; }
  if (f?.boat !== boatId) return false;
  delete f.boat;
  if (ours(world).boats.landAfter?.boat === boatId) ours(world).boats.landAfter = null;
  return true;
}

/** A boat back alongside with a load of them (landing.ts, `watchLandings`): they begin to climb the side, and the count is given when they are up. */
export function ferryBack(world: World, l: Landing): void {
  const f = partyOf(world, l.party)!.ferried!;
  f.load = l.load ?? 0;
  f.emptied = world.t + f.load * PER_HEAD.armed;
}

/** One step of it. */
export function stepFerry(world: World): Said[] {
  const p = soldiersOf(world);
  if (!p || p.where !== "ashore") return [];
  watchForHer(world);
  const f = p.ferried!, pass = world.shoreParties!.find((x) => x.kind === "passengers");
  if (!p.place && pass?.where === "ashore" && pass.place) {
    f.downAt ??= world.t + (pass.met === false ? UNMET_LATE : 0);
    if (world.t >= f.downAt) { p.place = pass.place; delete f.downAt; }
  }
  comeDown(world, p);
  const gone = goneUp(world, p); if (gone.length) return gone;
  const jolly = f.jolly && p.place ? stepJolly(world, p) : [];
  if (jolly.length || f.emptied === undefined || world.t < f.emptied) return jolly;
  const load = f.load ?? 0, id = boatInPlace(world) ?? undefined;
  delete f.emptied; delete f.load;
  const first = !f.aboard;
  f.aboard += load;
  const left = ferryLeft(world), data = { load, left, aboard: f.aboard, name: id ? boatName(ours(world).cls, id) : "", ...(first && load ? { officer: true } : {}), ...(soldiersGone(world) ? { over: true, behind: p!.count - f.aboard - inBoats(world, f) } : {}) };
  const wood = left ? 0 : inTheWood(world);
  if (wood) { delete f.boat; return [told({ ...data, wood, how: "wood" })]; }
  if (left === 0 && !soldiersGone(world)) { allAboard(p); return [told({ ...data, how: "all" })]; }
  if (!f.boat || !id || f.boat !== id || boatOfficerOf(boatVessel(world, id))) return [told({ ...data, how: "stopped" })];
  const late = heldFor(world, p, id);
  if (late || onBeach(world) === 0) { delete f.boat; return [told({ ...data, ...late, how: late?.first ? "late" : "stopped" })]; }
  return [told({ ...data, how: sendToLand(world, "take-off", id, p.id, p.place!).ok ? "again" : "stopped" })];
}

/** A boat back from landing the four, under orders to go in again for the men: kept alongside, if the bar would be dry for her by then. Null where she may go. */
export function keptForBar(world: World, boatId: string): Said | null {
  const p = soldiersOf(world), f = p?.ferried;
  if (!f || f.boat !== boatId || !p.place || !barDryFor(world, p)) return null;
  delete f.boat;
  return told({ how: "kept", left: onBeach(world), aboard: f.aboard, name: boatName(ours(world).cls, boatId) });
}

const told = (data: Record<string, unknown>): Said => ({ type: "FerryCount", significance: data.how === "again" ? 1 : 2, data });
