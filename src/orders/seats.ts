/**
 * People for the shore put down into a boat that lies alongside, before she is sent (the user's play, 2026-12-29: "Why can't I load those passengers into the cutter before the
 * light shows? ... I'd want to inconvenience the guests with a sit on a boat for a few minutes to speed this up"). They take as long to get down into her as they ever did
 * (PER_HEAD), and as long to come up again; they sit in her till she is sent, and then she shoves off at once, or when the last is in. Till she shoves off they are the
 * ship's people (`where` is "ship"): they are in one boat's seats and in no other's, and are counted once.
 *
 * The first lieutenant asks it once, when the cutter lies manned with nothing to do but wait for the light, however long that is (the user, 2026-12-30).
 */
import type { Said } from "./boat-officer.ts";
import { boatOfficerOf, ropeBusy } from "./boat-officer.ts";
import { boatInPlace, boatName, boatOfficerName, boatVessel, shoreBoat } from "./boats.ts";
import { barLeft, channelStage } from "./channel.ts";
import { soldiersOf } from "./ferry.ts";
import { noticed } from "./findings.ts";
import { onErrand, partyOf, PER_HEAD, type ShoreParty } from "./landing.ts";
import { friendsKnown } from "./before-light.ts";
import { lastSeenLantern } from "./lanterns.ts";
import type { Seen } from "./officers.ts";
import { ours, type World } from "./world.ts";

/** Who is getting into a boat of ours, out of her, or sits in her: how many are in her, and how long yet (s). */
export interface Seated { boat: string; party: ShoreParty; in: number; going: 1 | 0 | -1; left: number; /** She is ordered away with them as soon as the last is in. */ sent: boolean }

const whole = (p: ShoreParty): number => p.count * PER_HEAD[p.kind];

/** The seconds of their getting in that are done. */
export function secondsIn(world: World): number {
  const s = ours(world).boats.seats, p = s && partyOf(world, s.party);
  return !s || !p ? 0 : Math.max(0, Math.min(whole(p), s.done + s.going * (world.t - s.at)));
}

/** The party in a boat that has not shoved off, or going down into her; null if there is nobody. */
export function seatedIn(world: World, boat?: string): Seated | null {
  const s = ours(world).boats.seats;
  if (s && (!boat || s.boat === boat)) {
    const party = partyOf(world, s.party)!, sec = secondsIn(world), each = PER_HEAD[party.kind];
    return { boat: s.boat, party, going: s.going, sent: false, in: s.going < 0 ? Math.ceil(sec / each) : Math.floor(sec / each), left: s.going > 0 ? whole(party) - sec : s.going < 0 ? sec : 0 };
  }
  for (const v of world.ships.slice(1)) {
    const l = boatOfficerOf(v)?.landing;
    if (!l || l.how !== "land" || l.stage !== "embarking" || (boat && v.id !== boat)) continue;
    const party = partyOf(world, l.party)!, left = Math.max(0, l.until! - world.t);
    return { boat: v.id, party, going: 1, sent: true, left, in: Math.floor((whole(party) - left) / PER_HEAD[party.kind]) };
  }
  return null;
}

/** They are ordered down into her: she lies alongside in her place, with nobody else's work in hand. */
export function takeSeats(world: World, boat: string, party: string): void {
  const b = ours(world).boats, s = b.seats;
  b.seats = s?.boat === boat && s.party === party ? { ...s, done: secondsIn(world), at: world.t, going: 1 } : { boat, party, done: 0, at: world.t, going: 1 };
  delete b.seatAfter;
}

/** They are had up out of her again. False if there is nobody in her. */
export function leaveSeats(world: World, boat: string): boolean {
  holdLanding(world, boat);
  const b = ours(world).boats;
  if (b.seats?.boat !== boat) return false;
  b.seats = { ...b.seats, done: secondsIn(world), at: world.t, going: -1 };
  return true;
}

/** A boat ordered in, and not shoved off yet, is kept alongside: those who are in her sit there, and the rest go on down. False if she was not. */
export function holdLanding(world: World, boat: string): boolean {
  const v = boatVessel(world, boat), l = boatOfficerOf(v)?.landing;
  if (!v || l?.how !== "land" || l.stage !== "embarking") return false;
  ours(world).boats.seats = { boat, party: l.party, done: whole(partyOf(world, l.party)!) - Math.max(0, l.until! - world.t), at: world.t, going: 1 };
  v.officer = null;
  return true;
}

/** After each step: whoever waits for the boat goes down into her as soon as she lies in her place; and it is told when they are all in her, or all out. */
export function stepSeats(world: World): Said[] {
  const b = ours(world).boats, after = b.seatAfter;
  const lies = (id: string) => boatInPlace(world) === id && !boatOfficerOf(boatVessel(world, id)) && !b.work && soldiersOf(world)?.ferried?.emptied === undefined;
  if (after) {
    if (partyOf(world, after.party)?.where !== "ship") delete b.seatAfter;
    else if (!b.seats && lies(after.boat)) takeSeats(world, after.boat, after.party);
  }
  const s = b.seats;
  if (!s) return [];
  if (boatInPlace(world) !== s.boat) { delete b.seats; return []; }
  if (!s.going) return [];
  const sec = secondsIn(world), party = partyOf(world, s.party)!;
  const data = { boat: s.boat, name: boatName(ours(world).cls, s.boat), count: party.count, passengers: party.kind === "passengers" };
  if (s.going > 0 && sec >= whole(party)) { b.seats = { ...s, done: whole(party), at: world.t, going: 0 }; return [{ type: "BoatLoaded", significance: 2, data: { ...data, ...(b.landAfter?.boat === s.boat ? { waits: true } : {}), ...(world.channel && party.kind === "passengers" && !friendsKnown(world) ? { light: true } : {}) } }]; }
  if (s.going < 0 && sec <= 0) { delete b.seats; return [{ type: "BoatLoaded", significance: 1, data: { ...data, out: true } }]; }
  return [];
}

/** The boat alongside so long (s), he speaks of it. ESTIMATE. */
const SEATS_QUIET = 60;

/** The first lieutenant's, once: the boat lies alongside manned, the passengers are aboard, and nothing is waited for but their light. */
export function seatsChecks(world: World): Seen[] {
  const c = world.channel, me = ours(world), b = me.boats, light = world.lanterns?.[0], sv = world.service, boat = shoreBoat(world);
  if (!c || !sv || sv.ended || sv.how === "take-off" || b.seatsAsked || !me.crew.moored || me.quarters || channelStage(world) !== "pool" || !barLeft(world)) return [];
  if (!light || light.watch?.reported !== undefined || light.answered !== undefined || lastSeenLantern(world)) return [];
  const party = world.shoreParties?.find((p) => p.kind === "passengers" && p.where === "ship");
  if (!party || b.work || b.next || b.seats || b.seatAfter || boatInPlace(world) !== boat || boatOfficerOf(boatVessel(world, boat)) || ropeBusy(world, "") || onErrand(world, "land")) return [];
  return [noticed("seats-offered", { grace: SEATS_QUIET, matter: "the passengers into the boat", facts: { name: boatName(me.cls, boat), officer: boatOfficerName(me.cls, boat), count: String(party.count) }, proposal: { kind: "embark", boat, party: party.id } })];
}
