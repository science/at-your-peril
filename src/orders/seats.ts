/**
 * People for the shore put down into a boat that lies alongside, before she is sent (the user's play, 2026-12-29: "Why can't I load those passengers into the cutter before the
 * light shows? ... I'd want to inconvenience the guests with a sit on a boat for a few minutes to speed this up"). They take as long to get down into her as they ever did
 * (PER_HEAD), and as long to come up again; they sit in her till she is sent, and then she shoves off at once, or when the last is in. Till she shoves off they are the
 * ship's people (`where` is "ship"): they are in one boat's seats and in no other's, and are counted once.
 *
 * They are in no boat but by the captain's word (the user, 2026-12-31: "I think we need to back this off entirely and not auto-load the french"): he names them in his order, or says yes to the first
 * lieutenant, who asks it of a boat ordered ready when she lies alongside and manned, and of one ordered in when they could go (docs/design/berths.md).
 */
import type { Said } from "./boat-officer.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { aboard, landAfterOf, landsAfter } from "../crew/boats.ts";
import { crewOut } from "./dry-boat.ts";
import { hasWork, peopleIn, ropeOf, sideOf } from "./berths.ts";
import { boatInPlace, boatName, boatOfficerName, boatVessel, tacklesBusy } from "./boats.ts";
import { lyingFast } from "./anchor-watch.ts";
import { weighingNow } from "./anchors.ts";
import type { DeckIntent } from "./directive.ts";
import { carriesOff, LAUNCH, onBeach, shuttleOf, soldiersGone, soldiersOf, tooLateFor, tooShoalFor } from "./ferry.ts";
import { noticed, ofKind } from "./findings.ts";
import { onErrand, partyOf, PER_HEAD, type ShoreParty } from "./landing.ts";
import { friendsKnown, hasFour } from "./before-light.ts";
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
  const lies = (id: string) => !!boatInPlace(world, id) && !boatOfficerOf(boatVessel(world, id)) && !tacklesBusy(world, id) && !soldiersOf(world)?.ferried?.sides?.[id];
  if (after) {
    if (partyOf(world, after.party)?.where !== "ship") delete b.seatAfter;
    else if (!b.seats && lies(after.boat)) takeSeats(world, after.boat, after.party);
  }
  const s = b.seats;
  if (!s) return [];
  if (!boatInPlace(world, s.boat)) { delete b.seats; return []; }
  if (!s.going) return [];
  const sec = secondsIn(world), party = partyOf(world, s.party)!;
  const data = { boat: s.boat, name: boatName(ours(world).cls, s.boat), count: party.count, passengers: party.kind === "passengers" };
  if (s.going > 0 && sec >= whole(party)) { b.seats = { ...s, done: whole(party), at: world.t, going: 0 }; return [{ type: "BoatLoaded", significance: 2, data: { ...data, ...(landAfterOf(b, s.boat) ? { waits: true } : {}), ...(world.channel && party.kind === "passengers" && !friendsKnown(world) ? { light: true } : {}) } }]; }
  if (s.going < 0 && sec <= 0) { delete b.seats; return [{ type: "BoatLoaded", significance: 1, data: { ...data, out: true } }]; }
  return [];
}

/** The passengers are aboard, and there are soldiers ashore whom a boat could be wanted for as well: that they are to go in the boat ordered ready, or ordered in, is not to be taken for granted. */
export function fourUnspoken(world: World): ShoreParty | null {
  const sv = world.service, men = soldiersOf(world);
  if (!world.channel || !sv || sv.ended || sv.how === "take-off" || !men || men.where !== "ashore") return null;
  return world.shoreParties?.find((p) => p.kind === "passengers" && p.where === "ship" && p.id === sv.party) ?? null;
}

/** A boat got ready by the captain's order: when she lies alongside, manned, he is asked whether the four are to go down into her. */
export function madeReady(world: World, boat: string): void {
  if (!fourUnspoken(world) || hasFour(world, boat) || ours(world).boats.fourAsk?.[boat]?.is === "no") return;
  (ours(world).boats.fourAsk ??= {})[boat] = { at: world.t, is: "ready" };
}
/** The captain will not have them in her, on this trip of hers; `quite`, nor in any boat, till he speaks of it himself or their light shows. */
export function fourStay(world: World, boat: string | null, quite = false): void {
  const b = ours(world).boats;
  if (boat) (b.fourAsk ??= {})[boat] = { at: world.t, is: "no" };
  b.fourNoes = quite ? ASKS_MOST : (b.fourNoes ?? 0) + 1;
  b.fourNoAt = world.t;
}
/** So often told no, he asks no more till their light shows. */
const ASKS_MOST = 2;
/** Whether he may ask it of this boat: not told no of her for this trip, nor twice of any. */
export const mayAskFour = (world: World, boat: string): boolean => { const b = ours(world).boats; return b.fourAsk?.[boat]?.is !== "no" && (b.fourNoes ?? 0) < ASKS_MOST; };

/** He has said no of them since their light was answered: of this boat and this trip of hers, or of any. The level's own reminder (landing-aims.ts) does not ask it again in other words. */
export function fourRefused(world: World, boat: string): "boat" | "any" | null {
  const b = ours(world).boats, answered = world.lanterns?.[0]?.answered;
  if (answered === undefined || b.fourNoAt === undefined || b.fourNoAt < answered) return null;
  return (b.fourNoes ?? 0) >= ASKS_MOST ? "any" : b.fourAsk?.[boat]?.is === "no" ? "boat" : null;
}

/** After each step: their light having shown, he may ask again; and a boat that has gone away is asked about afresh when she is next made ready. */
function stepAsks(world: World): void {
  const b = ours(world).boats;
  if (!b.fourLight && friendsKnown(world)) { b.fourLight = true; delete b.fourNoes; }
  for (const id of Object.keys(b.fourAsk ?? {})) {
    const o = boatOfficerOf(boatVessel(world, id));
    if (b.fourAsk![id]!.is === "no" && o && o.duty !== "in-tow" && !ropeOf(ours(world), id) && !o.work?.side) delete b.fourAsk![id];
  }
}

/** His question of the boat just got ready (the user, 2026-12-31: "We should get a boat ready and the first LT asks 'should we load the french comrades' or whatever once it's ready to go"). */
export function seatsChecks(world: World): Seen[] {
  stepAsks(world);
  const me = ours(world), b = me.boats, party = fourUnspoken(world);
  if (!party || me.quarters || b.seats || b.seatAfter || landsAfter(b) || onErrand(world, "land")) return [];
  const id = Object.keys(b.fourAsk ?? {}).find((x) => b.fourAsk![x]!.is === "ready" && mayAskFour(world, x) && !!boatInPlace(world, x) && !crewOut(world, x) && !boatOfficerOf(boatVessel(world, x)) && b.work?.boat !== x && !soldiersOf(world)!.ferried!.sides?.[x]);
  if (!id) return [];
  return [noticed("seats-offered", { due: world.t, matter: `the four into the ${boatName(me.cls, id)}, ${b.fourAsk![id]!.at}`, facts: { name: boatName(me.cls, id), officer: boatOfficerName(me.cls, id), count: String(party.count), side: sideOf(world, id) }, proposal: { kind: "embark", boat: id, party: party.id } })];
}
/** Several boats sent in by one order: he asks it of the first of them, and the others go with their own crews. */
export const askedOfAnother = (world: World, boat: string): boolean => { const q = world.officers.inquiry; return q?.kind === "seats-offered" && q.at === world.t && q.proposal.kind === "embark" && !!q.proposal.then && q.proposal.boat !== boat; };
/** An order about the four, given while he asks of them: it is his answer. */
export function answersOfFour(world: World, order: DeckIntent): "yes" | "no" | null {
  const q = world.officers.inquiry;
  if (order.kind !== "embark" || order.out || !q || (q.kind !== "seats-offered" && q.kind !== "four-next")) return null;
  if (order.stay) return "no";
  const p = q.proposal;
  if (p.kind !== "embark" || (order.named && order.boat !== p.boat) || (order.boat !== "first-cutter" && order.boat !== p.boat)) return null;
  return order.crew ? "no" : order.party ? "yes" : null;
}
/** A boat ordered in with nothing said of them, and they could go: he asks before she is sent. False if there is nothing to ask. */
export function askBeforeSending(world: World, boat: string, order: Extract<DeckIntent, { kind: "land" | "take-off" }>): boolean {
  const party = fourUnspoken(world), me = ours(world), b = me.boats;
  if (!party || !world.officers.enabled || !friendsKnown(world) || seatedIn(world) || b.seatAfter || landsAfter(b) || onErrand(world, "land") || !mayAskFour(world, boat) || askedOfAnother(world, boat)) return false;
  world.officers.inquiry = { ...ofKind("seats-offered"), facts: { name: boatName(me.cls, boat), officer: boatOfficerName(me.cls, boat), count: String(party.count), sent: "yes" }, proposal: { kind: "embark", boat, party: party.id, then: order }, at: world.t, matter: `the four into the ${boatName(me.cls, boat)}, ${world.t}`, offered: true };
  return true;
}

/** A boat comes free with no order and men on the beach yet: he asks, once, whether she is to go for them too. */
export function comesFree(world: World, boat: string): void {
  const b = ours(world).boats;
  if (!b.keptBack?.includes(boat) && !b.free?.includes(boat)) (b.free ??= []).push(boat);
}
/** Called back from the beach, a boat lies so long idle before he asks of her (s). ESTIMATE. */
const LAIN_IDLE = 300;
export const forgetCalled = (world: World, boat: string): void => { const c = ours(world).boats.calledBack; if (c?.[boat]) { delete c[boat]; if (!Object.keys(c).length) delete ours(world).boats.calledBack; } };
/** Kept at the side by his order: he is asked about her no more, till he has another order for her. */
export function keepBack(world: World, boat: string): void {
  const b = ours(world).boats;
  forgetCalled(world, boat);
  if (!b.keptBack?.includes(boat)) (b.keptBack ??= []).push(boat);
  if (b.free) b.free = b.free.filter((x) => x !== boat);
}
/** An order of the captain's for her: a recall from her work for the men on the beach is kept, to be asked about once (T313), and any other ends it. */
export function noteCalled(world: World, boat: string, recall: boolean): void {
  const b = ours(world).boats, f = soldiersOf(world)?.ferried, o = boatOfficerOf(boatVessel(world, boat));
  if (b.keptBack) { b.keptBack = b.keptBack.filter((x) => x !== boat); if (!b.keptBack.length) delete b.keptBack; }
  if (recall && (o?.landing?.how === "take-off" || f?.boat === boat || shuttleOf(f, boat) || (b.calledBack?.[boat] && !boatInPlace(world, boat)))) (b.calledBack ??= {})[boat] = { at: world.t };
  else forgetCalled(world, boat);
}
/** Nothing in hand for her, wherever she has been put since: alongside, veered astern by the officers to make room, or the jolly boat at her davits. */
const nothingToDo = (world: World, id: string): boolean => {
  const b = ours(world).boats, o = boatOfficerOf(boatVessel(world, id)), there = aboard(b.boats[id]) || (boatInPlace(world, id) ? !o : o?.duty === "in-tow" && o.towedBy === ours(world).id);
  return there && !hasWork(world, id) && !shuttleOf(soldiersOf(world)?.ferried, id) && !peopleIn(world, id) && b.work?.boat !== id;
};
/** After each step: since when each boat he called back has lain idle. */
export function stepCalled(world: World): void {
  for (const [id, c] of Object.entries(ours(world).boats.calledBack ?? {})) if (nothingToDo(world, id)) c.idle ??= world.t; else delete c.idle;
}
/** After each step in the pilot's channel: since when each boat has lain manned at the side with nothing to do and men on the beach (the launch lay so for an hour, and was never spoken of: an independent player's nights, 2027-01-01). */
export function stepLain(world: World): void {
  const b = ours(world).boats, p = soldiersOf(world), wanted = !!p?.place && p.where === "ashore" && onBeach(world) > 0;
  for (const id of Object.keys(b.boats)) {
    if (wanted && boatInPlace(world, id) && nothingToDo(world, id)) (b.lain ??= {})[id] ??= world.t;
    else if (b.lain?.[id] !== undefined) delete b.lain[id];
  }
  if (b.lain && !Object.keys(b.lain).length) delete b.lain;
}
export function idleChecks(world: World): Seen[] {
  const me = ours(world), b = me.boats, p = soldiersOf(world);
  if (!p?.place || p.where !== "ashore" || me.quarters || p.ferried!.held || p.ferried!.left || onBeach(world) <= 0 || soldiersGone(world)) return [];
  const serves = (x: string) => !tooShoalFor(world, p, x) && !tooLateFor(world, p, x);
  const ask = (id: string, matter: string, facts: Record<string, string> = {}): Seen[] => [noticed("boat-idle", { due: world.t, matter, facts: { name: boatName(me.cls, id), count: String(carriesOff(world, id)), ...facts }, proposal: { kind: "send-early", order: { kind: "take-off", boat: id, named: true, party: "soldiers" } } })];
  const lies = Object.keys(b.lain ?? {}).find((x) => world.t - b.lain![x]! >= LAIN_IDLE && !b.keptBack?.includes(x) && !b.calledBack?.[x] && !(x === LAUNCH && p.ferried!.launchNo) && serves(x));
  const id = b.free?.find((x) => !!boatInPlace(world, x) && !boatOfficerOf(boatVessel(world, x)) && !hasWork(world, x) && !peopleIn(world, x) && b.work?.boat !== x && serves(x));
  if (id) return ask(id, `the ${boatName(me.cls, id)} with nothing to do`);
  // One question at a time, and none while she weighs or is under way: the boats are wanted aboard then.
  const open = world.officers.inquiry;
  if ((open && open.kind !== "boat-idle") || (world.channel && (!lyingFast(me) || weighingNow(me)))) return [];
  if (lies) return ask(lies, `the ${boatName(me.cls, lies)} with nothing to do`);
  const back = Object.entries(b.calledBack ?? {}).find(([x, c]) => c.idle !== undefined && world.t - c.idle >= LAIN_IDLE && serves(x));
  return back ? ask(back[0], `the ${boatName(me.cls, back[0])} called back, ${back[1].at}`, { back: aboard(b.boats[back[0]]) ? "aboard" : boatInPlace(world, back[0]) ? "alongside" : "astern" }) : [];
}
