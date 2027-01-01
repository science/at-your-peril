/**
 * Landing people on a beach and taking them off (docs/design/night-and-boats.md, model 7): a boat officer's errand.
 *
 * Sent from the boat rope with a party aboard (or for one waiting ashore), the boat pulls in under muffled oars to a
 * place on the shore. At the surf line her officer judges the surf: under SURF_RUN he runs in; up to SURF_MOST he runs
 * in stern-first on the coxswain's word, with a chance of broaching (swamped: ten minutes bailing); over it he lies off
 * a while, then pulls back to report. Run up until her keel takes the sand, the party goes over the bows (or comes
 * aboard), each person in their time. While she lies there the tide may leave her: her crew haul her down toward the
 * water, or, if the edge goes out faster than they can haul, she waits for the flood. Then she shoves off, pulls out
 * through the surf and comes back to the ship, and her officer's report is passed on deck by the first lieutenant.
 *
 * In the dark nothing of this is seen from the ship while it happens: the report comes when the boat is alongside.
 * The boat is held on the beach by the errand, not by the ship's grounding (agreed with at-your-peril-21).
 */
import { castOff, inPlace } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { comesFree, secondsIn } from "./seats.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { OVER_MUD, putBack, wordAtBeach } from "./kergoat-leave.ts";
import { againForMen, ferryBack, flatServes, flatServesBack, flatServesFour, onFlat, takesIn, toldToGo, waitingWithFriends, type Ferried } from "./ferry.ts";
import { intoHer } from "./hurt-first.ts";
import { patrolOf, patrolVessel } from "./patrol.ts";
import { roundTold, type MetRound } from "./cove-rounds.ts";
import { cliffEnds } from "./cliff-watch.ts";
import { norm180 } from "../core/angles.ts";
import type { Pt } from "../core/shapes.ts";
import { breakerHeight, type ShorePlace } from "../coast/beach.ts";
import { rocky, depthAt, tideHeight } from "../coast/coast.ts";
import { boatInPlace, boatName, boatOfficerName, boatVessel } from "./boats.ts";
import { roundVessels } from "./clear-way.ts";
import { boatOfficerOf, obeyRecall, offGround, planFor, pull, pullOff, waterBetween, wayRound, SIDE_CLEAR, type BoatOfficer, type Said } from "./boat-officer.ts";
import { DT, ours, rngOf, seedFor, type Vessel, type World } from "./world.ts";
import { Rng } from "../core/rng.ts";
import { goneHome, toldTomorrow } from "./lanterns.ts";
import { clearTo, clearWide } from "./clear-water.ts";
import { byTheLine, onTheLine } from "../coast/pilots-bay.ts";
import { toKnots } from "../core/units.ts";
import { START_HOUR } from "../core/clock.ts";
import { makeSail } from "../crew/master.ts";

/** People to be landed or taken off: their count, their names if known, and whether they are passengers or an armed party. */
export interface ShoreParty {
  id: string;
  /** What they are called on deck: "the passengers", "the raiding party". */
  name: string;
  count: number;
  names?: string[];
  kind: "passengers" | "armed";
  /** Where they are: in the ship, in a boat (her id), or ashore at a place (its id). */
  where: "ship" | "boat" | "ashore";
  boat?: string;
  place?: string;
  /**
   * Landed where their friends show a light (NB17): whether the friends met them on the beach. Unset where no light
   * is theirs. Phase 5 reads it for the passengers' safety.
   */
  met?: boolean;
  /** Brought off by loads, a boat going to and fro for them (ferry.ts): how that stands. `count` is all of them. */
  ferried?: Ferried;
}

export type LandingStage = "embarking" | "clearing" | "pulling" | "lying-off" | "bailing" | "beached" | "hauling" | "waiting-flood" | "shoving-off" | "standing-out";

/** The errand in hand: landing a party at a place or taking it off, and how it stands. */
export interface Landing {
  how: "land" | "take-off";
  place: string;
  party: string;
  stage: LandingStage;
  /** When the stage in hand ends (game time), where it has an end. */
  until?: number;
  /** The surf as her officer judged it at the surf line (m), and whether she ran in stern-first or broached. */
  surf?: number;
  sternFirst?: true;
  /** Sent in for the soldiers before they are down: she lies off the beach for them, afloat. */
  early?: true;
  /** Called back before the errand was done, by hail or by signal. */
  recalled?: true;
  broached?: true;
  /** Capsized in the surf (T170, the 28th): righted and bailed, she brings her people back; the gold is lost. */
  capsized?: true;
  /** Where she lies on the beach while beached or hauled down, and since when she has been left dry. */
  at?: Pt;
  dry?: number;
  /** How long she lay dry (s), told in the report. */
  dryFor?: number;
  /** Whether the party's work at the beach is done (landed, or taken into the boat). */
  done?: true;
  /** Off the place's line, the point of it she makes for, and when she chose it (T87). */
  via?: { x: number; y: number; t: number };
  /** Having touched ground on her way that is not the beach: the deep water she is pulling back to, and when she touched. */
  off?: { x: number; y: number; t: number };
  /** Lying off for heavy surf: given up, coming back with the party. */
  gaveUp?: true;
  /**
   * Landing a party and waiting for it (NB11, for T85's raid): landed, she lies off outside the surf instead of coming
   * back, until the party has gone up from the place and come down to it again; then she runs in and takes it off.
   * She has no limit of her own: whoever sent the party recalls her if it is lost.
   */
  wait?: true;
  /** Waiting: the party has gone up from the place. */
  left?: true;
  /** Waiting: the party came down again and she has run in for it: taking it off now, the errand still a landing. */
  broughtOff?: true;
  /** The coast roused by the patrol lugger with the party still in the boat: she brings it back (patrol-boat.ts). */
  alarmed?: true;
  /** Broken off with some still in her (cliff-boat.ts): why, and who was ashore by then. */
  cut?: { why: "hailed" | "called" | "seen" | "coming"; out: string[] };
  /** She could not take the ground, and lay at the water's edge held on her oars while the party went over (NB19). */
  afloat?: true;
  /** Men brought off by loads (ferry.ts): how many are in her, and how many of those are hurt (hurt-first.ts); and whether she is over the edge of the flat before the beach, or has found too little water there and turned back. */
  load?: number;
  hurt?: number;
  flat?: "over" | "turned";
  /** Going back to the beach with the men who are in her (kergoat-leave.ts); and they are out of her, there or over the mud before it. */
  back?: "going" | "done" | "mud";
  /** What the rounds at the cove came to for her (cove-rounds.ts). */
  round?: MetRound;
}

/** Muffled oars pull a tenth slower (ESTIMATE). */
export const MUFFLED = 0.9;
/** Surf (m) under which he runs straight in, and over which he will not land (ESTIMATES). */
export const SURF_RUN = 0.6;
export const SURF_MOST = 1.5;
/** The chance of broaching for each metre of surf, running in stern-first (ESTIMATE: 10% at 1 m), and the bailing after. */
export const BROACH_PER_M = 0.1;
export const BAIL_S = 600;
/** How long each person takes over the bows, with baggage or armed (s, ESTIMATES). */
export const PER_HEAD: Record<ShoreParty["kind"], number> = { passengers: 180, armed: 10 };
/** How much deeper than her class's draught she floats laden (m, ESTIMATE): the cutter 0.45 m light, 0.6 m laden. */
export const LADEN = 0.15;
/** Taking in a load on the ebb he does not let her take the sand: so much more water than she wants laden is left under her (m), over what the tide will take, and so long to shove off (s). ESTIMATES: the men wade to the thigh. */
const KEEPS_AFLOAT = 0.1;
export const SHOVES_OFF = 60;
/** How fast her crew haul her down the sand toward the water (m/s; ESTIMATE, 5 m a minute: eight men, a ton and a half). */
export const HAUL_RATE = 5 / 60;
/** Lying off for heavy surf, how long he waits for it to ease before he comes back (s, ESTIMATE). */
export const LIE_OFF_S = 600;
/** How far outside the surf line she lies off, and how far past it she pulls before she is clear of the beach (m). */
const OFF_SURF = 60;
/** How far out along the place's seaward line she first makes for, before turning in to the beach (m). */
const APPROACH = 400;
/** In a place's channel (ShorePlace.lane) she steers for the point of its line this far ahead of her (m), so that she is soon on it and stays there. */
const LANE_AHEAD = 120;
/**
 * The way in and out by the place's seaward line (T87, the agent's UAT): within this of the line (m) she is on it, and
 * goes in along it; off it, she makes for the nearest point of it she can reach by water clear of the ground
 * (`clearTo`), looking at points this far apart (m), and no further out than this beyond her (m).
 */
const ON_LINE = 100, LINE_STEP = 100, LINE_REACH = 3000;
/**
 * At the place still afloat (4b: a place set below high-water mark; she pulled on for hours), she goes on in along its
 * line within ARRIVED of it; still afloat INLAND_MOST past it, the party goes over from her held on her oars (m; NB19).
 */
const ARRIVED = 10, INLAND_MOST = 500;
/** Off the line, how often she looks again for her way to it (s). */
const VIA_EVERY = 15;
/** Off the line, ground she touches this near the place is its beach (m); any further off it is ground on her way (T242, P7: she took a rock three miles short of it for the strand). */
const AT_PLACE = 1000;
/** Off ground on her way, the longest she is about it before she tries her way again (s; ESTIMATE). */
const OFF_GROUND_S = 300;

export function partyOf(world: World, id: string): ShoreParty | null {
  return world.shoreParties?.find((p) => p.id === id) ?? null;
}

/** How far off a place the ship lies, by the reckoning (m). */
export function offPlace(world: World, id: string): number {
  const p = placeOf(world, id), r = reckonedOf(world);
  return p ? Maths.hypot(p.x - r.x, p.y - r.y) : 0;
}

export function placeOf(world: World, id: string): ShorePlace | null {
  return world.shorePlaces?.find((p) => p.id === id) ?? null;
}

/**
 * Words as said, matched against a name: "passengers" is "the passengers", "party" is "the shore party", and "cove
 * under cape" (the normaliser drops every "the") is "the cove under the cape".
 */
function answersTo(name: string, words: string): boolean {
  const bare = (s: string) => s.toLowerCase().replace(/\bthe /g, "").trim();
  const n = bare(name), w = bare(words);
  return n === w || n.endsWith(` ${w}`) || w.endsWith(` ${n}`) || n.split(" ").includes(w);
}

const PRONOUNS = new Set(["them", "they", "people", "everyone"]);
const SOLDIERS_WORDS = new Set(["men", "soldiers", "royalists", "troops", "party", "shore party", "friends", "our friends"]);
/** A party in general words: the only one that can go, when none is named so (T93: "load the landing party"). */
const ANY_PARTY = new Set(["party", "landing party", "shore party", "boat party", "boarding party"]);

/**
 * The party an order to land (or take off) means: the one named, else the only one that could be meant, in the ship
 * to land or ashore to take off. Null if none, or none answers to the words.
 */
export function partyFor(world: World, how: Landing["how"], words?: string): ShoreParty | null {
  const can = (world.shoreParties ?? []).filter((p) => (how === "land" ? p.where === "ship" : p.where === "ashore"));
  // Men to be brought off by loads are who is meant by taking them off, whoever else is ashore (ferry.ts).
  const loads = how === "take-off" && can.find((p) => p.ferried);
  if (loads && (!words || PRONOUNS.has(words) || SOLDIERS_WORDS.has(words))) return loads;
  if (!words || PRONOUNS.has(words)) return can.length === 1 ? can[0]! : null;
  const named = can.find((p) => p.id === words || answersTo(p.name, words));
  if (named) return named;
  return ANY_PARTY.has(words) && can.length === 1 ? can[0]! : null;
}

/** The place an order means: the one named, else the party's own (taking off), else the only one. */
export function placeFor(world: World, words?: string, party?: ShoreParty): ShorePlace | null {
  const places = world.shorePlaces ?? [];
  if (!words || ["beach", "shore", "there"].includes(words)) {
    if (party?.place) return placeOf(world, party.place) ?? (places.length === 1 ? places[0]! : null);
    return places.length === 1 ? places[0]! : null;
  }
  return places.find((p) => p.id === words || answersTo(p.name, words)) ?? null;
}

const rad = (d: number) => (d * Math.PI) / 180;
const along = (p: Pt, deg: number, m: number): Pt => ({ x: p.x + m * Maths.sin(rad(deg)), y: p.y + m * Maths.cos(rad(deg)) });
const bearing = (a: Pt, b: Pt) => (Maths.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI;

/** The bearing from the place out to sea: its own, or from the place toward the boat. */
export function seawardOf(place: ShorePlace, boat: Pt): number {
  return place.seaward ?? bearing(place, boat);
}

/** Her draught as she floats now (m). */
const draughtOf = (boat: Vessel, o: BoatOfficer) => boat.cls.hull.draught + (partyIn(o) ? LADEN : 0);
/** She has people in her for the beach, or from it. */
export const carriesNow = (o: BoatOfficer): boolean => partyIn(o);
const partyIn = (o: BoatOfficer) => !!o.landing && ((o.landing.how === "land") !== !!o.landing.done || o.landing.back === "going" || (o.landing.how === "land" && !!o.landing.load));

/**
 * The water (m) at which she is stopped to do her work at the beach: where her keel takes the sand; but come for a load of men on a falling tide, further out, that she
 * may lie afloat till they are in her. On the flat sand of the pilot's bay the ebb left her dry in the three minutes that sixteen men took, and she was half the night
 * getting back to the water (played as told, 2026-12-28).
 */
function stopsIn(world: World, boat: Vessel, o: BoatOfficer, party: ShoreParty, place: ShorePlace): number {
  const l = o.landing!, light = draughtOf(boat, o);
  if (l.how !== "take-off" || !party.ferried) return light;
  const men = l.back ? { load: l.load ?? 0, hurt: l.hurt } : takesIn(world, boat.id), takes = intoHer(men.load, men.hurt) + SHOVES_OFF, falls = tideHeight(world, world.t, place) - tideHeight(world, world.t + takes, place);
  return falls > 0 ? boat.cls.hull.draught + LADEN + falls + KEEPS_AFLOAT : light;
}

/** Her bow and her stern (m from her centre along her heading). */
function ends(boat: Vessel): { bow: Pt; stern: Pt } {
  const half = boat.cls.hull.lwl / 2, s = boat.ship;
  return { bow: along(s, s.heading, half), stern: along(s, s.heading, -half) };
}

export type LandingAnswer = { ok: true; due?: number } | { ok: false; why: "not afloat" | "not alongside" | "away" | "no place" | "no party" | "party ashore" | "party not ashore" };

/**
 * "Land the passengers at the cove" / "take off the party": the boat on the boat rope is given the errand. To land,
 * the party must be in the ship; to take off, ashore (where they wait for her or not: she waits on the beach).
 */
/** The pace her officer reckons on, pulling (m/s): a cutter's under muffled oars. */
export const PULL_RECKONED = 2.5 * 0.514444 * MUFFLED;
/** A boat's pull, the oars not muffled (m/s): two and a half knots. */
export const PULL_PLAIN = 2.5 * 0.514444;
/** He names the hour he looks to be back to the quarter, later rather than sooner (s). */
const NAMED_TO = 900;
/** What is allowed over his reckoning, for the beach and the surf, before she is missed (s). ESTIMATE. */
const DUE_ALLOWED = 1800;
/** That is taken to the half hour (s). */
const DUE_TO = 1800;
/** A trip reckoned shorter than this (s) is out of sheltered water close in: half as much again is allowed, to the quarter hour. ESTIMATE. */
const SHORT_TRIP = 3600;

/** The trip as he reckons it (s): the party into the boat, the pull in and out at muffled oars' pace, the party out of the boat or into it. */
function tripReckoned(how: Landing["how"], party: ShoreParty, place: ShorePlace, from: Pt): number {
  return (how === "land" ? 2 : 1) * party.count * PER_HEAD[party.kind] + (2 * Maths.hypot(place.x - from.x, place.y - from.y)) / PULL_RECKONED;
}
const clockTo = (t: number, to: number): number => Math.ceil((t + START_HOUR * 3600) / to) * to - START_HOUR * 3600;

/**
 * When her officer looks to be back alongside (NB15), as he names it: the trip as he reckons it, at the next quarter hour. He used to name the hour at which she would be
 * missed: "back by nine", of a boat that was back at twenty-two minutes past eight (the rehearsal of mission 2, 2026-12-29; measured, his reckoning is within a few minutes
 * from the pool, and never short, from half a mile to three). None when she waits off the beach for the party: when she comes back is theirs.
 */
export function dueBack(world: World, how: Landing["how"], party: ShoreParty, place: ShorePlace, wait: boolean, from: Pt = ours(world).ship, seated = 0): number | undefined {
  if (wait || party.ferried) return undefined; // going to and fro, she has no time to be back by
  return clockTo(world.t + tripReckoned(how, party, place, from) - seated, NAMED_TO);
}

/** When the ship begins to miss her (NB15): half an hour over the trip for the beach, at the next half hour of the clock; for a short pull, as from the pilot's pool, half as much again and the quarter hour. */
export function missedAt(world: World, how: Landing["how"], party: ShoreParty, place: ShorePlace, wait: boolean, from: Pt = ours(world).ship, seated = 0): number | undefined {
  if (wait || party.ferried) return undefined;
  const trip = tripReckoned(how, party, place, from) - seated, short = trip < SHORT_TRIP;
  return clockTo(world.t + trip + (short ? trip / 2 : DUE_ALLOWED), short ? DUE_TO / 2 : DUE_TO);
}

export function sendToLand(world: World, how: Landing["how"], boatId: string, partyId: string, placeId: string, opts: { wait?: boolean } = {}): LandingAnswer {
  const me = ours(world), boat = boatVessel(world, boatId);
  if (!boat || me.boats.boats[boatId]?.stage !== "afloat") return { ok: false, why: "not afloat" };
  if (boat.officer) return { ok: false, why: "away" };
  if (!inPlace(me, boatId)) return { ok: false, why: "not alongside" };
  const place = placeOf(world, placeId);
  if (!place) return { ok: false, why: "no place" };
  const party = partyOf(world, partyId);
  if (!party) return { ok: false, why: "no party" };
  if (how === "land" && party.where !== "ship") return { ok: false, why: "party ashore" };
  if (how === "take-off" && party.where !== "ashore") return { ok: false, why: "party not ashore" };
  // Those who sit in her already have not to get in again (seats.ts).
  const seated = me.boats.seats?.boat === boatId && me.boats.seats.party === partyId ? secondsIn(world) : 0;
  // Of one boat's people and no other's: another may be taking hers in meanwhile.
  if (me.boats.seats?.boat === boatId || me.boats.seats?.party === partyId) delete me.boats.seats;
  if (me.boats.seatAfter?.boat === boatId || how === "land") delete me.boats.seatAfter;
  const due = dueBack(world, how, party, place, !!opts.wait, undefined, seated);
  boat.officer = {
    kind: "boat", duty: "landing", since: world.t, course: [], leg: 0, plan: "bare poles", clear: false, sheer: 0, standingOff: false, runIn: false, say: [],
    oars: true, muffled: true, ...(due !== undefined ? { due, overdueAt: missedAt(world, how, party, place, !!opts.wait, undefined, seated) } : {}), leftAt: offPlace(world, place.id),
    landing: {
      how, place: placeId, party: partyId, stage: how === "land" ? "embarking" : "clearing",
      ...(how === "land" ? { until: world.t + party.count * PER_HEAD[party.kind] - seated } : {}), ...(how === "land" && opts.wait ? { wait: true as const } : {}),
    },
  };
  return { ok: true, ...(due !== undefined ? { due } : {}) };
}

/** One step of the errand. */
export function stepLanding(world: World, boat: Vessel, o: BoatOfficer): Said[] {
  const l = o.landing!, me = ours(world), s = boat.ship;
  const place = placeOf(world, l.place)!, party = partyOf(world, l.party)!;
  const seaward = seawardOf(place, s);
  const said: Said[] = [];
  switch (l.stage) {
    case "embarking": {
      holdStill(boat);
      if (world.t < l.until!) break;
      Object.assign(party, { where: "boat", boat: boat.id });
      delete party.place;
      if (party.id === world.service?.party && party.kind === "passengers") {
        said.push({ type: "PartyAway", significance: 1, data: { name: boatName(me.cls, boat.id), count: party.count, ...(world.service.boarded ? { again: true } : {}) } });
        world.service.boarded = true;
      }
      castOff(me, boat.id);
      o.sheer = me.ship.heading + (Math.sign(norm180(bearing(me.ship, s) - me.ship.heading)) || 1) * (180 - 35);
      l.stage = "clearing";
      delete l.until;
      break;
    }
    case "clearing": {
      castOff(me, boat.id);
      if (waterBetween(me, boat) < SIDE_CLEAR) { pullOff(world, boat, o, me); break; }
      l.stage = "pulling";
      break;
    }
    case "pulling": {
      // Off the ground she touched on the way, before she goes on.
      if (l.off) {
        pull(world, boat, o, l.off, Infinity);
        if (Maths.hypot(l.off.x - s.x, l.off.y - s.y) < ARRIVED || world.t - l.off.t > OFF_GROUND_S) { delete l.off; delete l.via; }
        break;
      }
      // For a load of men, with too little water left before the beach to have them in her and be off again: her officer turns back (ferry.ts, T277).
      if (l.how === "take-off" && party.ferried && !l.flat && onFlat(world, s)) {
        l.flat = (l.back ? flatServesBack(world, boat.id, l.load!, l.hurt) : flatServes(world, party, boat.id)) ? "over" : "turned";
        // Those whom she is taking back go over the side here, and in across the mud.
        if (l.flat === "turned" && l.back) { l.afloat = true; beach(world, boat, l, party); break; }
        if (l.flat === "turned") { l.stage = "standing-out"; break; }
      }
      if (l.how === "land" && party.kind === "passengers" && !l.flat && onFlat(world, s)) {
        l.flat = flatServesFour(world, boat.id, party.count) ? "over" : "turned";
        if (l.flat === "turned") { l.stage = "standing-out"; break; }
      }
      // In ahead of the men she is to fetch, she lies off the beach for them, and does not take the ground (the user's play, 2026-12-29).
      if (l.how === "take-off" && party.ferried && party.place !== l.place) {
        const holds = holdOff(world, boat, o, party, place, seaward);
        if (Maths.hypot(s.x - holds.x, s.y - holds.y) < 3 * ARRIVED || projection(s, place, seaward) <= projection(holds, place, seaward)) { l.early = true; l.stage = "lying-off"; delete l.via; break; }
      }
      // On the place's line, in along it; off it, by clear water to it, looked for again every VIA_EVERY s (T87).
      let aim: Pt;
      const out = projection(s, place, seaward);
      const lane = place.lane && laneIn(world, boat, o, place, seaward, place.lane.mouth);
      if (lane) aim = lane;
      else if (Math.abs(across(s, place, seaward)) <= ON_LINE) {
        aim = out > APPROACH + 50 ? along(place, seaward, APPROACH) : out > ARRIVED ? place : along(place, seaward, -INLAND_MOST - 50);
        if (out < -INLAND_MOST) { l.afloat = true; beach(world, boat, l, party); break; }
      }
      else {
        if (!l.via || world.t - l.via.t >= VIA_EVERY) l.via = { ...wayIn(world, boat, o, place, seaward), t: world.t };
        aim = l.via;
      }
      // A vessel in his way, his own ship among them, he passes clear of, as a boat sent to a prize does (the agent's
      // UAT, 2026-12-19: cast off under the lee with the cove beyond the ship, the cutter crossed under her quarter and
      // was struck).
      aim = roundVessels(world, boat, aim, [], o) ?? aim;
      pull(world, boat, o, aim, out > ARRIVED ? Maths.hypot(s.x - place.x, s.y - place.y) : ARRIVED);
      const { bow } = ends(boat);
      const sea = world.sea.waveHeight;
      if (l.surf === undefined && breakerHeight(world, bow, sea) > 0) {
        l.surf = sea;
        if (sea > SURF_MOST) { l.stage = "lying-off"; l.until = world.t + LIE_OFF_S; break; }
        if (sea >= SURF_RUN) {
          l.sternFirst = true;
          // On a night too rough for her (T170, the 28th), a broach is likely, and capsizes her.
          const capsize = world.service?.capsize;
          if (rngOf(world, boat).next() < (capsize ?? BROACH_PER_M * sea)) {
            l.broached = true;
            l.stage = "bailing";
            l.until = world.t + BAIL_S;
            if (capsize !== undefined) { l.capsized = true; world.service!.goldLost = true; }
            break;
          }
        }
      }
      const atPlace = place.lane ? out <= place.lane.beach : Math.abs(across(s, place, seaward)) <= ON_LINE || Maths.hypot(s.x - place.x, s.y - place.y) <= AT_PLACE;
      if (depthAt(world, bow) > (atPlace ? stopsIn(world, boat, o, party, place) : draughtOf(boat, o))) break;
      if (atPlace) beach(world, boat, l, party);
      else l.off = { ...offGround(world, s, draughtOf(boat, o)), t: world.t };
      break;
    }
    case "bailing": {
      holdStill(boat);
      // Capsized, righted and bailed, her officer brings everyone back to the ship (T170).
      if (world.t >= l.until!) { delete l.until; l.stage = l.capsized ? "standing-out" : "pulling"; }
      break;
    }
    case "lying-off": {
      if (l.early) {
        if (party.where === "ashore" && party.place === l.place) { delete l.early; l.stage = "pulling"; said.push({ type: "BoatRunningIn", significance: 0, data: { boat: boat.id, place: l.place } }); break; }
        // Nobody to come any more, or the ebb about to leave too little water to have them in her and be off again.
        if (party.where !== "ashore" || !flatServes(world, party, boat.id)) { delete l.early; l.flat = "turned"; l.stage = "standing-out"; break; }
        const holds = holdOff(world, boat, o, party, place, seaward);
        pull(world, boat, o, holds, Maths.hypot(s.x - holds.x, s.y - holds.y));
        break;
      }
      // Outside the surf, holding her place on her oars, watching it.
      const off = l.round?.holds ?? along(place, seaward, place.lane && !l.done ? place.lane.mouth : distanceOut(world, place, seaward) + OFF_SURF);
      pull(world, boat, o, off, Maths.hypot(s.x - off.x, s.y - off.y));
      // Waiting for the party landed: when it has been up from the place and come down to it again, she runs in.
      if (l.wait && l.done) {
        const down = party.where === "ashore" && party.place === l.place;
        if (!down) l.left = true;
        else if (l.left) {
          Object.assign(l, { stage: "pulling", broughtOff: true });
          for (const k of ["done", "left", "surf", "sternFirst", "broached"] as const) delete l[k];
          said.push({ type: "BoatRunningIn", significance: 0, data: { boat: boat.id, place: l.place } });
        }
        break;
      }
      if (world.t < l.until!) break;
      if (world.sea.waveHeight <= SURF_MOST) { delete l.until; delete l.surf; l.stage = "pulling"; break; }
      l.gaveUp = true;
      l.stage = "standing-out";
      break;
    }
    case "beached": {
      hold(boat, l);
      const { stern } = ends(boat);
      if (depthAt(world, stern) < draughtOf(boat, o)) l.dry ??= world.t;
      partyWork(world, boat, l, party);
      if (l.dry !== undefined) l.stage = "hauling";
      else if (l.done) l.stage = "shoving-off";
      break;
    }
    case "hauling":
    case "waiting-flood": {
      partyWork(world, boat, l, party);
      // Her stern in the water again, she floats: on the flood where she lies, or hauled down to it.
      const { stern } = ends(boat);
      if (depthAt(world, stern) >= draughtOf(boat, o)) {
        if (l.dry !== undefined) { l.dryFor = (l.dryFor ?? 0) + world.t - l.dry; delete l.dry; }
        // Afloat again: off, if the party's work is done; else she keeps her nose on the sand where she now lies.
        l.stage = l.done ? "shoving-off" : "beached";
        hold(boat, l);
        break;
      }
      const falling = tideHeight(world, world.t + 60, place) < tideHeight(world, world.t, place);
      l.stage = falling && edgeSpeed(world, place, seaward) > HAUL_RATE ? "waiting-flood" : "hauling";
      if (l.stage === "hauling") l.at = along(l.at!, seaward, HAUL_RATE * DT);
      hold(boat, l);
      break;
    }
    case "shoving-off": {
      const out = along(place, seaward, distanceOut(world, place, seaward) + OFF_SURF);
      pull(world, boat, o, out, Maths.hypot(s.x - out.x, s.y - out.y) + 50);
      if (projection(s, place, seaward) < projection(out, place, seaward)) break;
      // Landed with orders to wait: she lies off for the party; else she stands out and comes back to the ship.
      l.stage = l.wait && l.done && !l.broughtOff ? "lying-off" : "standing-out";
      break;
    }
    case "standing-out": {
      // Out along the place's line until the water to the ship is clear of the ground, then back to her (T87).
      const from = projection(s, place, seaward);
      if (place.lane ? from >= place.lane.mouth : clearTo(world, s, me.ship, draughtOf(boat, o)) || from > LINE_REACH) { comeBack(world, boat, o); break; }
      // In the pilot's bay his channel is the way out, and not the cove's own line, which leaves it for the bank.
      const line = world.channel && byTheLine(s).along, out = line ? onTheLine(line - LANE_AHEAD) : along(place, seaward, from + (place.lane ? LANE_AHEAD : 200));
      pull(world, boat, o, out, Maths.hypot(s.x - out.x, s.y - out.y) + 50);
      break;
    }
  }
  return said;
}

/**
 * The party's work while she lies on the beach: over the bows, or into her, each in their time. Taking off, the party
 * must have come down to the place first.
 */
function partyWork(world: World, boat: Vessel, l: Landing, party: ShoreParty): void {
  if (l.done) return;
  if (l.back) {
    if (l.until === undefined) { l.until = world.t + (l.flat === "turned" ? OVER_MUD : 1) * intoHer(l.load!, l.hurt); return; }
    if (world.t < l.until) return;
    delete l.until; l.done = true;
    putBack(world, l, l.flat === "turned");
    return;
  }
  // The four are out of her, and the soldiers who waited with their friends are getting in (ferry.ts).
  if (l.how === "land" && l.load) { if (world.t >= l.until!) { delete l.until; l.done = true; } return; }
  const takingOff = l.how === "take-off" || !!l.broughtOff;
  if (takingOff && !(party.where === "ashore" && party.place === l.place)) return;
  // Of men brought off by loads she takes her fill, or what is left (ferry.ts); the rest wait for her on the beach.
  const loads = takingOff && !!party.ferried;
  if (loads && l.load === undefined) wordAtBeach(world);
  if (loads && l.load === undefined) Object.assign(l, takesIn(world, boat.id));
  if (l.until === undefined) { l.until = world.t + (loads ? intoHer(l.load!, l.hurt) : party.count * PER_HEAD[party.kind]); return; }
  if (world.t < l.until) return;
  delete l.until;
  l.done = true;
  if (!takingOff) {
    Object.assign(party, { where: "ashore", place: l.place });
    delete party.boat;
    // Their friends' light (NB17, T89 item 3): answered, the friends came down to the beach and meet them; unanswered,
    // they did not, and the party is met only by chance. Either way the light is shown no more (T87).
    const light = (world.lanterns ?? []).find((lt) => lt.party === party.id);
    // Driven off by soldiers before she took the sand (cliff.ts), they meet nobody.
    if (light) party.met = light.met !== undefined || goneHome(light, world.t) ? false : light.answered !== undefined || rngOf(world, boat).next() < MET_UNANNOUNCED;
    for (const lt of world.lanterns ?? []) if (lt.party === party.id && lt.met === undefined) lt.met = world.t;
    soldiersComeDown(world, party);
    const waiting = party.kind === "passengers" && party.met !== false ? waitingWithFriends(world, boat.id, l.place) : 0;
    if (waiting) { Object.assign(l, takesIn(world, boat.id)); l.until = world.t + intoHer(l.load!, l.hurt); delete l.done; }
  }
  else if (!party.ferried) { Object.assign(party, { where: "boat", boat: boat.id }); delete party.place; }
}

/** Soldiers sent to watch the beach come upon the landing this often, and the count's nephew is killed holding them off (T225, the user: "maybe the Chevalier is killed"; an ESTIMATE). */
const PATROL_COMES = 1 / 2;

/** On a beach that is watched (Service.watched): the soldiers go by, or come down on them as the last of them land. Nothing is drawn from the world's chances. */
function soldiersComeDown(world: World, party: ShoreParty): void {
  const sv = world.service;
  if (!sv?.watched || sv.beach || party.id !== sv.party) return;
  sv.beach = new Rng(seedFor(world.rng, "beach-patrol")).next() < PATROL_COMES ? "fight" : "passed";
  if (sv.beach === "passed") return;
  party.count -= 1; party.names = party.names?.filter((n) => n !== "his nephew");
}

/** A party landed without its friends' light answered is met on the beach this often (ESTIMATE, NB17). */
export const MET_UNANNOUNCED = 1 / 3;

/** Run up on the beach: she stops where her keel takes the sand. */
function beach(world: World, boat: Vessel, l: Landing, _party: ShoreParty): void {
  l.stage = "beached";
  l.at = { x: boat.ship.x, y: boat.ship.y };
  holdStill(boat);
  void world;
}

/** Held on the sand where `l.at` says, her way off. */
function hold(boat: Vessel, l: Landing): void {
  boat.ship.x = l.at!.x;
  boat.ship.y = l.at!.y;
  holdStill(boat);
}

function holdStill(boat: Vessel): void {
  const s = boat.ship;
  s.u = 0;
  s.v = 0;
  s.r = 0;
}

/**
 * Where she makes for, going in off the place's seaward line (T87): the approach if the water to it is clear, else the
 * nearest point of the line beyond it that is; and with none of it clear short of her, the way round the ground between, as a boat
 * coming back goes round it (T242, P7: at low water off the Cap d'Erquy she pulled straight over the rocks, took the
 * ground three miles short of the strand, and had landed the party there).
 */
function wayIn(world: World, boat: Vessel, o: BoatOfficer, place: ShorePlace, seaward: number): Pt {
  const s = boat.ship, draught = draughtOf(boat, o), near = Math.max(projection(s, place, seaward), APPROACH), furthest = near + LINE_REACH;
  let beyond: Pt | null = null;
  for (let k = APPROACH; k <= furthest && !beyond; k += LINE_STEP) {
    const p = along(place, seaward, k);
    if (!clearWide(world, s, p, draught)) continue;
    if (k <= near) { delete o.round; return p; }
    beyond = p;
  }
  // Only further out than she is herself, or nowhere: she looks for the way round first, while she has water all about her.
  return wayRound(world, boat, o, along(place, seaward, APPROACH)) ?? beyond ?? along(place, seaward, furthest);
}

/** To a place with a channel (ShorePlace.lane): the mouth of it while she is outside, by water clear of the ground; and once there, the line ahead of her. Null when she has come to the end of it, and goes in to the beach. */
function laneIn(world: World, boat: Vessel, o: BoatOfficer, place: ShorePlace, seaward: number, mouth: number): Pt | null {
  const s = boat.ship, out = projection(s, place, seaward), off = Math.abs(across(s, place, seaward));
  if (out <= LANE_AHEAD) return null;
  if (out < mouth + LANE_AHEAD && off <= ON_LINE) { delete o.round; return along(place, seaward, out - LANE_AHEAD); }
  const at = along(place, seaward, mouth);
  return wayRound(world, boat, o, at) ?? at;
}

/** How far to the side of the place's seaward line a point lies (m, to starboard of the line looking out positive). */
function across(p: Pt, place: Pt, seaward: number): number {
  return (p.x - place.x) * Maths.cos(rad(seaward)) - (p.y - place.y) * Maths.sin(rad(seaward));
}

/** How far out from the place along its seaward line a point lies (m). */
function projection(p: Pt, place: Pt, seaward: number): number {
  return (p.x - place.x) * Maths.sin(rad(seaward)) + (p.y - place.y) * Maths.cos(rad(seaward));
}

/** How far out from the place the sea breaks now (m along the seaward line), or where the water ends if it does not. */
function distanceOut(world: World, place: ShorePlace, seaward: number): number {
  const sea = Math.max(world.sea.waveHeight, 0.01);
  for (let m = 0; m < 3000; m += 5) {
    const p = along(place, seaward, m);
    if (depthAt(world, p) > sea / 0.78) return m;
  }
  return 3000;
}

/** Where she lies afloat for men who are not down yet: a boat's length or two outside where she would touch, and so farther out as the ebb goes (m). ESTIMATE. */
const OFF_EDGE = 20;
function holdOff(world: World, boat: Vessel, o: BoatOfficer, party: ShoreParty, place: ShorePlace, seaward: number): Pt {
  const needs = Math.max(draughtOf(boat, o), stopsIn(world, boat, o, party, place));
  let m = 0;
  while (m < 3000 && depthAt(world, along(place, seaward, m)) < needs) m += 5;
  return along(place, seaward, m + OFF_EDGE);
}

/** How fast the water's edge moves out along the seaward line (m/s), over the next minute. */
function edgeSpeed(world: World, place: ShorePlace, seaward: number): number {
  return (edgeAt(world, place, seaward, world.t + 60) - edgeAt(world, place, seaward)) / 60;
}

/** How far the water's edge is from the place, along the seaward line (m). */
export function edgeAt(world: World, place: ShorePlace, seaward: number, t = world.t): number {
  for (let m = 0; m < 3000; m += 1) if (depthAt(world, along(place, seaward, m), t) > 0) return m;
  return 3000;
}

/**
 * The errand over (or given up): she makes sail and comes back to the ship as a recalled boat does. Her officer's
 * report waits until she is alongside (`watchLandings`).
 */
function comeBack(world: World, boat: Vessel, o: BoatOfficer): void {
  (world.landingsDue ??= []).push({ boat: boat.id, landing: { ...o.landing! } });
  delete o.landing;
  o.oars = false;
  delete o.muffled;
  o.plan = planFor(toKnots(world.wind.meanSpeed));
  makeSail(boat.crew, boat.ship, boat.cls, o.plan, toKnots(world.wind.meanSpeed));
  obeyRecall(world, boat, o, null);
}

/** Called back in the middle of it: whoever is in her comes back with her, and her officer reports when she is alongside. Unreported, the four sat in her for ever, and could be sent nowhere (2026-12-29). */
export function breakOff(world: World, boat: Vessel, o: BoatOfficer): void {
  const party = o.landing && partyOf(world, o.landing.party);
  if (!party || !(party.kind === "passengers" || party.ferried)) return;
  (world.landingsDue ??= []).push({ boat: boat.id, landing: { ...o.landing!, recalled: true } });
  delete o.landing;
}

/** The errand a boat was called back from, and is coming home from with the party in her yet. */
export function broughtBack(world: World, id: string): Landing | null {
  const l = world.landingsDue?.find((d) => d.boat === id)?.landing;
  return l?.recalled && l.how === "land" && partyOf(world, l.party)?.where === "boat" ? l : null;
}

/**
 * After each step: a boat back from the beach, once she is on the boat rope (or hoisted in), brings her party into the
 * ship, and her officer's report is passed on deck.
 */
export function watchLandings(world: World): Said[] {
  const said: Said[] = [];
  const me = ours(world);
  for (const due of [...(world.landingsDue ?? [])]) {
    const boat = boatVessel(world, due.boat);
    // Her officer reports when she is hauled up alongside, and that report is the word of her coming back (the agent's
    // UAT, 2026-12-19: "The cutter's back, sir ..." then "The cutter's alongside, sir, on her boat rope").
    const home = inPlace(me, due.boat) || !boat;
    if (!home) continue;
    world.landingsDue = world.landingsDue!.filter((d) => d !== due);
    const party = partyOf(world, due.landing.party);
    // A load of the men she goes to and fro for: counted when they are up the side (ferry.ts).
    if (party?.ferried && due.landing.recalled && !due.landing.load && !due.landing.back) continue; // called back with nobody in her
    if (party?.ferried && !due.landing.gaveUp) { said.push(...ferryBack(world, due.boat, due.landing)); continue; }
    if (party?.where === "boat" && party.boat === due.boat) {
      party.where = "ship"; delete party.boat;
      // Called back, they sit in her till she is sent again or they are had out of her (seats.ts).
      if (due.landing.recalled && boat && boatInPlace(world, due.boat) && !me.boats.hoistWhenIn) me.boats.seats = { boat: due.boat, party: party.id, done: party.count * PER_HEAD[party.kind], at: world.t, going: 0 };
    }
    said.push(landingReport(world, due.boat, due.landing));
    if (due.landing.load) said.push(...ferryBack(world, due.boat, due.landing)); // soldiers with him, from the trip that landed the four
    // Told while she was away to go for the soldiers when she was back, and none with her: she goes now (a newcomer's second night, 2026-12-30: "as soon as she's back", and she lay there).
    else if (due.landing.how === "land" && due.landing.done) {
      againForMen(world, due.boat, due.landing.place);
      if (!toldToGo(world, due.boat)) comesFree(world, due.boat);
    }
  }
  return said;
}

/** Her officer's report of the errand, passed on deck by the first lieutenant when she is alongside. */
export function landingReport(world: World, boatId: string, l: Landing): Said {
  const party = partyOf(world, l.party);
  if (l.gaveUp && world.service?.how === "take-off" && world.service.party === l.party) world.service.tooRough = true;
  return {
    type: "LandingReported", significance: 2,
    data: {
      boat: boatId, name: boatName(ours(world).cls, boatId), officer: boatOfficerName(ours(world).cls, boatId),
      how: l.how, count: party?.count ?? 0, party: party?.name ?? "", done: !!l.done, surf: l.surf ?? 0,
      ...(l.sternFirst ? { sternFirst: true } : {}), ...(l.broached ? { broached: true } : {}), ...(l.gaveUp ? { gaveUp: true } : {}), ...(l.how === "land" && l.flat === "turned" ? { mud: true } : {}), ...(l.recalled && !l.done ? { recalled: true } : {}), ...(l.capsized ? { capsized: true } : {}), ...(l.alarmed ? { alarmed: true } : {}), ...(l.cut ? { cut: l.cut.why, out: l.cut.out } : {}), ...(l.round ? roundTold(l.round) : {}), ...(world.cliff?.hurt ? { hurt: world.cliff.hurt } : {}), ...(world.cliff?.pickup?.lay?.times ? { lay: world.cliff.pickup.lay.times } : {}),
      ...(l.how === "land" && l.load ? { soldiers: l.load } : {}), ...(l.dryFor ? { dryMinutes: Math.round(l.dryFor / 60) } : {}), ...(l.broughtOff ? { broughtOff: true } : {}), ...(l.afloat ? { afloat: true } : {}),
      ...(party?.kind === "passengers" && party.id === world.service?.party ? { passengers: true } : {}),
      ...(l.how === "land" && l.done && !l.broughtOff && party?.met !== undefined ? { met: party.met } : {}),
      ...(l.how === "land" && l.done && l.party === world.service?.party && world.service.beach ? { beach: world.service.beach } : {}),
    },
  };
}

/** How a night's service ended; `refused`, the landing left for another night by the captain's word (surf-counsel.ts). */
export type ServiceEnd = "part-landed" | "boat-taken" | "landed" | "boat-out" | "not-landed" | "refused" | "taken-off" | "left-ashore" | "capsized";

/**
 * A level's particular service (the landing level): a party to be landed at a place before first light. `dark` is
 * set once night has fallen, so that the next daybreak ends it.
 */
export interface Service {
  party: string;
  place: string;
  /** Landing the party (the landing), or taking it off (the pickup, mission-2-joined.md J5); absent, landing. */
  how?: "land" | "take-off";
  dark?: true;
  ended?: ServiceEnd;
  /** The master has spoken of the surf on the beach (T178 part 2, surf-counsel.ts), and the captain has said to risk the boat in it. */
  surfTold?: true;
  /** At the pickup, what the master sees of it hours before the boat can go in, told as that and not judged (T235). */
  surfForetold?: true;
  /** The sea (m) when the officers first found it too much for the boat, and whether he has said since that it has eased (surf-counsel.ts). */
  surfHard?: number;
  surfEased?: true;
  risked?: true;
  /** The captain has said to send the boat in with no light seen (T187, 2; T218): the first lieutenant asks no more whether to wait. */
  lightAsked?: true;
  /** He has asked whether a boat is to go in for the soldiers before anybody has shown there. */
  earlyAsked?: true;
  /** A boat of ours was sent in ahead of their light by the plain word, at this moment: the others of the same order are not asked about (surf-counsel.ts). */
  earlySent?: number;
  /** The four have refused to go in before their friends are known to be there (before-light.ts). */
  refused?: true;
  /** The night's chance that a broach in the surf capsizes the boat (T170: the 28th, too rough), and whether it did, the gold lost. */
  capsize?: number;
  /** Two lights to be shown as soon as the friends' own is seen (T225); the plan of the night told; and the friends left on the beach all night with no word. */
  tellTomorrow?: true;
  /** The two lights shown and, for all we saw, not made out: when, and how far off the cove the master had her (m). */
  twoUnseen?: { t: number; off: number };
  planTold?: true;
  unsignalled?: true;
  goldLost?: true;
  /** They have been down into the boat once tonight: what is said of it is not said twice. */
  boarded?: true;
  /** The beach watched by soldiers tonight, the friends having been left there last night with no word (T225, the career's); and what came of it as the party landed. */
  watched?: true;
  beach?: "passed" | "fight";
  shotsHeard?: true;
  /** The boat has been in for them and found too much surf to land (T218, the pickup): the captain may leave it for tomorrow, and he is not asked every few minutes to send her again. */
  tooRough?: true;
  /** The boat came off without them, for the soldiers (cove-rounds.ts), and when: he may wait for their light again, or leave it for tomorrow. */
  drivenOff?: { t: number };
  /** The hours there is water for the boat on her way in (boat-tide.ts), and how far the shoalest of it lies from the beach (m). Unset where the tide is no matter. */
  water?: { from: number; until: number; off: number; /** What the ship would have under her on it at the top of the tide (m): why she lies outside. */ ship?: number };
  /** So many royalist soldiers aboard, who have no part in the night (the-royalists.md). */
  royalists?: number;
}

/** A boat of ours away on a landing's errand, to land people or to take them off, and not yet back. */
export function errandBoat(world: World): Vessel | null {
  // Pulled off the beach and coming back, her errand waits in `landingsDue` to be reported.
  return world.ships.slice(1).find((v) => !!boatOfficerOf(v)?.landing || world.landingsDue?.some((d) => d.boat === v.id)) ?? null;
}

/** The first time a boat is away on such an errand (T178 part 4), the first lieutenant says how a captain waits for her: once in a career. */
export function teachNext(world: World): Said[] {
  if (world.nextTaught || !world.officers.enabled || !errandBoat(world)) return [];
  world.nextTaught = true;
  return [{ type: "NextTaught", significance: 1, data: {} }];
}

/** On the patrol lugger's night, whether she challenged or hailed us and what came of it, as our deck saw it: they were not landed unseen. */
function spokenByLugger(world: World): { spoken?: "answered" | "lost" } {
  if (world.patrol?.watch?.met === undefined || world.patrol.roused) return {};
  return { spoken: patrolOf(patrolVessel(world))?.satisfied ? "answered" : "lost" };
}

/**
 * After each step, in a level with a service: it ends when the party is ashore at the place and no boat is still out
 * on the errand ("landed unseen": nothing French watches in this phase), or at daybreak with the party not landed.
 */
export function watchService(world: World): Said[] {
  const sv = world.service;
  if (!sv || sv.ended) return [];
  if (world.sky?.dark) sv.dark = true;
  if (world.cliff) return cliffEnds(world);
  // The soldiers on the beach (T225): heard from the deck when it happens, and explained when the boat is back.
  if (sv.beach === "fight" && !sv.shotsHeard) { sv.shotsHeard = true; return [{ type: "ShotsOnBeach", significance: 2, data: {} }]; }
  const party = partyOf(world, sv.party);
  const out = world.ships.some((v) => boatOfficerOf(v)?.duty === "landing") || (world.landingsDue?.length ?? 0) > 0;
  // The pickup: it ends when they are aboard and no boat is still out, or at daybreak with them not taken off.
  if (sv.how === "take-off") {
    if (party?.where === "ship" && !out) {
      sv.ended = "taken-off";
      return [{ type: "ServiceEnded", significance: 2, data: { how: "taken-off", party: party.name } }];
    }
    if (sv.dark && world.sky && !world.sky.dark) {
      sv.ended = "left-ashore";
      return [{ type: "ServiceEnded", significance: 2, data: { how: "left-ashore", party: party?.name ?? "" } }];
    }
    return [];
  }
  // The boat capsized and the gold lost (T175): everyone aboard again and no boat out, the night, and the service, are over.
  if (sv.goldLost && party?.where === "ship" && !out) {
    sv.ended = "capsized";
    return [{ type: "ServiceEnded", significance: 2, data: { how: "capsized", party: party.name } }];
  }
  if (party?.where === "ashore" && party.place === sv.place && !out) {
    sv.ended = "landed";
    return [{ type: "ServiceEnded", significance: 2, data: { how: "landed", party: party.name, ...(world.patrol?.roused ? { roused: true, overtaken: !!world.patrol.landed?.overtaken } : {}), ...spokenByLugger(world), ...(party.met !== undefined ? { met: party.met } : {}), ...(world.sky?.dark && ours(world).lights !== "darkened" ? { lit: true } : {}) } }];
  }
  if (sv.dark && world.sky && !world.sky.dark) {
    // Ashore, with the boat not back (T87): not "still aboard".
    const how = party?.where === "ashore" && party.place === sv.place ? "boat-out" : "not-landed";
    sv.ended = how;
    // One light shown them, no boat sent, and no word to go home (T225): they waited for her till it was near day.
    if (how === "not-landed" && !toldTomorrow(world) && (world.lanterns ?? []).some((l) => l.party === sv.party && (l.answer === 1 || (l.expecting && l.met === undefined)))) sv.unsignalled = true;
    return [{ type: "ServiceEnded", significance: 2, data: { how, party: party?.name ?? "", ...(how === "not-landed" && party?.where !== "ship" && out ? { out: true } : {}), ...(ours(world).ship.aground ? { fast: true } : {}) } }];
  }
  return [];
}

/** Whether the errand holds this boat on or near the beach, so the ship's grounding is not hers (ground.ts). */
export function onLandingErrand(v: Vessel): boolean {
  const duty = boatOfficerOf(v)?.duty;
  return duty === "landing" || duty === "at-work"; // the jolly boat takes the sand too, and keeps to the channel by her work's own rule (ferry.ts)
}

/** First light the morning after a night's level began (game s): seven in the morning (ESTIMATE for late November). */
const FIRST_LIGHT = (24 + 7 - START_HOUR) * 3600;
/** How far ahead the flood is looked for (s): a tide and a little. */
const FLOOD_LOOK = 13 * 3600, FLOOD_STEP = 300;

/**
 * How she lies when a night ends (mission-2-joined.md, J7 1), for the career: null afloat; aground, on rock or not,
 * whether the tide's rise floats her within a tide (she wants `lacking` metres more; bilged, never), and whether that
 * comes only after first light, when the shore sees her.
 */
export function strandedAt(world: World): { rock: boolean; floats: boolean; seen: boolean; bilged?: true } | null {
  const v = ours(world), s = v.ship, a = s.aground;
  // Her bottom stove in, she is lost, though the flood may lift her for a while.
  if (v.bilged !== undefined || a?.bilged !== undefined) return { rock: true, floats: false, seen: true, bilged: true };
  if (!a) return null;
  const rock = rocky(a.bottom), now = tideHeight(world, world.t, s);
  for (let t = world.t; t <= world.t + FLOOD_LOOK; t += FLOOD_STEP) {
    if (tideHeight(world, t, s) - now >= a.lacking) return { rock, floats: true, seen: t > FIRST_LIGHT };
  }
  return { rock, floats: false, seen: true };
}

/**
 * Whether a boat of ours is away on a landing of this kind: sent, on the beach, or coming back and not yet reported
 * alongside (J6's UAT, finding 10: the first lieutenant offered to send her every twenty minutes while she was away).
 */
export function onErrand(world: World, how: Landing["how"]): boolean {
  return world.ships.some((v) => boatOfficerOf(v)?.landing?.how === how) || (world.landingsDue ?? []).some((d) => d.landing.how === how);
}
