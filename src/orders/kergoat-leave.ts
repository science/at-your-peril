/**
 * M. de Kergoat asks the captain's leave (docs/design/the-wounded-first.md, "The captain's leave"; the user, 2026-12-31: "the captain needs a decision moment here because no one steps onto a Navy ship without the captain's
 * order"). With the first load alongside he comes up alone, says how it is with his men, and asks leave to bring them aboard, the hurt first. Till the captain has said yes nobody comes up out of any boat, the doctor and
 * the sisters included.
 *
 * The captain may take them as they are sent. Or he will have the sound men first, or none: that is disputed, and he is asked again. Said a second time, M. de Kergoat asks to be put on shore, and every man who
 * is alongside goes back to the beach with him. The captain may think better of it while he is at the side yet, or send him word in by a boat for as long as one can come to the beach.
 *
 * It is one of the officers' questions (`Inquiry`), so that the clock stops for it and the page has its two answers; it is put again after any other order, for it is not answered by one. The words are in
 * present/kergoat-words.ts.
 */
import * as Maths from "../core/maths.ts";
import type { Said } from "./boat-officer.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { AT_WORK, LAUNCH } from "./boat-at-work.ts";
import { boatName, boatOfficerName, boatVessel, shoreBoat } from "./boats.ts";
import { dropLandAfter, laterOf, setLater } from "../crew/boats.ts";
import { againForMen, comingUp, JOLLY, shuttleOf, shuttles, soldiersOf, stepsUp, tooShoalFor, type Ferried } from "./ferry.ts";
import { outsideTheBar } from "./channel.ts";
import { lightOn } from "./beach-seen.ts";
import { ofKind } from "./findings.ts";
import { setAside } from "./heard.ts";
import { sendToLand, type Landing } from "./landing.ts";
import { ours, type World } from "./world.ts";

/** How it stands between M. de Kergoat and the captain (`Ferried.leave`). Absent, he has not come yet; or it is a game kept from before he asked. */
export interface Leave {
  /** He asks; he has been told the sound men first, or none, and asks again; told it twice, he takes them back; he has leave. */
  stage: "asks" | "again" | "refused" | "given";
  /** When it came to that (game time). */
  at: number;
  /** There may be no other boat for him to go back in. */
  last?: true;
  /** The first lieutenant has spoken of him once more. */
  reminded?: true;
  /** Refused: the boat with him in her has shoved off; and he has been put on shore. */
  off?: true;
  ashore?: true;
  /** The first boat back from that has told of it. */
  told?: true;
  /** The beach has been seen in the glass since, and it is told what they do there. */
  seen?: true;
  /** The captain has thought better of it, and the next boat in has his word for him; and he has had it, by a boat, and it is to be told how he took it. */
  word?: true;
  cool?: true;
}

/** The two answers, as the captain says them: each is what its button sends. */
export const AS_YOU_SEND = "I'll take your men as you see fit to send them", SOUND_OR_NONE = "I'll take your sound men first, or no men at all";

/** The first lieutenant speaks of him again after so long; he waits at the side so long for the boat's crew to have their oars out. A boat so near can be hailed back (s, s, m). ESTIMATES. */
const REMINDS = 180, OARS_OUT = 120, HAILED = 200;
/** Put out of a boat at the edge of the flat, they are so many times as long about it over the mud to the beach. ESTIMATE. */
export const OVER_MUD = 3;
const MATTER = "M. de Kergoat's men";

const leaveOf = (world: World): Leave | undefined => soldiersOf(world)?.ferried?.leave;
/** He is waiting for the captain's answer. */
export function leaveWanted(world: World): boolean { const l = leaveOf(world); return (l?.stage === "asks" || l?.stage === "again") && soldiersOf(world)?.where === "ashore"; }
/** Nobody comes up out of a boat. */
export const nobodyUp = (f: Ferried): boolean => !!f.leave && f.leave.stage !== "given";
/** He has been told it twice, and no word has been sent him since: none of them come. */
export const turnedAway = (f: Ferried | null | undefined): boolean => f?.leave?.stage === "refused" && !f.leave.word;
export const refusedAll = (world: World): boolean => turnedAway(soldiersOf(world)?.ferried);

const story = (what: string, significance: 1 | 2 | 3, data: Record<string, unknown> = {}): Said => ({ type: "FerryStory", significance, data: { what, ...data } });

/** He is on deck, and has asked. The master sailing it in his head (a par) is asked nothing. */
export function asksLeave(world: World, f: Ferried, last: boolean): void {
  f.leave = { stage: world.officers.enabled ? "asks" : "given", at: world.t, ...(last ? { last: true } : {}) };
  if (!world.officers.enabled) return;
  setAside(world);
  put(world, f.leave);
}
function put(world: World, l: Leave): void {
  const o = world.officers;
  if (o.aside) { o.aside = o.aside.filter((a) => a.q.kind !== "leave-aboard"); if (!o.aside.length) delete o.aside; }
  delete o.lapsed;
  o.inquiry = { ...ofKind("leave-aboard"), facts: l.stage === "again" ? { again: "yes" } : {}, proposal: { kind: "take-his-men" }, at: l.at, matter: MATTER, offered: true };
}
function unask(world: World): void {
  const o = world.officers;
  if (o.inquiry?.kind === "leave-aboard") o.inquiry = null;
  if (o.aside) { o.aside = o.aside.filter((a) => a.q.kind !== "leave-aboard"); if (!o.aside.length) delete o.aside; }
  if (o.lapsed?.q.kind === "leave-aboard") delete o.lapsed;
}

/** One step of it, before the boats' work. */
export function stepLeave(world: World): Said[] {
  const p = soldiersOf(world), f = p?.ferried, l = f?.leave;
  if (!p || !f || !l || l.stage === "given" || p.where !== "ashore") return [];
  // Whoever is alongside sits in the boat: none of them has begun to climb.
  for (const id of shuttles(f)) { const b = shuttleOf(f, id)!; if (b.stage === "emptying" && b.load) b.until = world.t + stepsUp(world, b.load, b.hurt); }
  for (const [, s] of comingUp(f)) if (s.load) s.until = world.t + stepsUp(world, s.load, s.hurt);
  if (l.stage === "refused" && l.ashore && !l.seen && lightOn(world) && !outsideTheBar(world)) { l.seen = true; return [story("leave-glass", 1)]; }
  if (l.stage === "refused" && l.word && l.off) return []; // a boat is going in with the captain's word, and is not to be called home
  if (l.stage === "refused") return l.off || world.t >= l.at + OARS_OUT ? takeThemBack(world, f, l) : [];
  // The captain struck down: the first lieutenant has the ship, and will not have them lie there for it.
  if (world.wounded) { give(world, l); return [story("leave-given", 2, { for: true, ...(l.last ? { last: true } : {}) })]; }
  if (!world.officers.inquiry) put(world, l);
  if (l.reminded || world.t < l.at + REMINDS) return [];
  l.reminded = true;
  return [story("leave-waits", 3, comingUp(f).length + shuttles(f).filter((id) => shuttleOf(f, id)!.stage === "emptying").length > 1 ? { boats: true } : {})];
}

function give(world: World, l: Leave): void { l.stage = "given"; l.at = world.t; delete l.word; unask(world); }

export type LeaveAnswer = "thanks" | "disputes" | "ashore";
/** The captain's answer to him, however it was given. */
export function answerLeave(world: World, yes: boolean): LeaveAnswer {
  const l = leaveOf(world)!;
  if (yes) { give(world, l); return "thanks"; }
  const again = l.stage === "again";
  l.stage = again ? "refused" : "again"; l.at = world.t;
  if (!again) { put(world, l); return "disputes"; }
  unask(world);
  const f = soldiersOf(world)!.ferried!, b = ours(world).boats;
  // No boat is to go for them, whichever had the order.
  for (const land of [...(b.landAfter ?? [])]) if (land.how === "take-off") dropLandAfter(b, land.boat);
  for (const id of AT_WORK) if (laterOf(b, id)?.then === "ashore") setLater(b, id);
  delete f.boat; delete f.stays; delete f.held; delete f.outside;
  return "ashore";
}

/** Every boat with men in her goes back to the beach with them, he in the first; and those going in for more are called home. */
function takeThemBack(world: World, f: Ferried, l: Leave): Said[] {
  const p = soldiersOf(world)!, me = ours(world), names: string[] = [];
  for (const [id, { load, hurt }] of comingUp(f)) {
    if (!load || !sendToLand(world, "take-off", id, p.id, p.place!).ok) continue;
    Object.assign(boatOfficerOf(boatVessel(world, id))!.landing!, { load, ...(hurt ? { hurt } : {}), back: "going" });
    delete f.sides![id];
    names.push(boatName(me.cls, id));
  }
  if (!comingUp(f).length) delete f.sides;
  for (const id of shuttles(f)) {
    const b = shuttleOf(f, id)!;
    if (b.stage === "emptying" && b.load) { b.stage = "in"; b.back = "going"; delete b.until; delete b.flat; names.push(boatName(me.cls, id)); }
    else if (!b.load && !b.back && !b.then && (b.stage === "lowering" || b.stage === "in")) b.then = "home";
  }
  for (const v of world.ships) { const x = boatOfficerOf(v)?.landing; if (x?.how === "take-off" && x.party === p.id && !x.load && !x.back && (x.stage === "pulling" || x.stage === "lying-off")) { x.stage = "standing-out"; delete x.early; } }
  if (!names.length) return [];
  const first = !l.off;
  l.off = true;
  if (first) f.leader = "ashore";
  return [story("leave-off", 1, { names, ...(first ? { him: true } : {}) })];
}

/** They are out of her upon the beach, or, there being too little water to come to it, over the mud that lies before it. */
export function putBack(world: World, b: { load?: number; hurt?: number; back?: "going" | "done" | "mud" }, mud: boolean): void {
  const l = leaveOf(world)!;
  delete b.load; delete b.hurt; b.back = mud ? "mud" : "done";
  l.ashore = true;
}
/** Her officer's report of it, when she is alongside again. */
export function backTold(world: World, id: string, b: { back?: "going" | "done" | "mud" }): Said[] {
  if (b.back !== "done" && b.back !== "mud") return [];
  const mud = b.back === "mud", f = soldiersOf(world)!.ferried!, him = !f.leave!.told;
  delete b.back; f.leave!.told = true;
  return [story("leave-ashore", 2, { by: boatOfficerName(ours(world).cls, id), name: boatName(ours(world).cls, id), ...(him ? { him } : {}), ...(mud ? { mud } : {}), ...(f.until !== undefined && world.t >= f.until ? { late: true } : {}) })];
}
/** The cutter alongside from it: she lies there; or goes in again, if she has been told to since. */
export function cutterBack(world: World, id: string, l: Landing): Said[] {
  const f = soldiersOf(world)!.ferried!, said = backTold(world, id, l);
  if (f.boat === id && !boatOfficerOf(boatVessel(world, id))?.landing) againForMen(world, id, l.place);
  return said;
}

/** A boat is at the beach with the captain's word for him: he has it, and they get into her as before. */
export function wordAtBeach(world: World): void {
  const l = leaveOf(world);
  if (l?.stage !== "refused" || !l.word) return;
  give(world, l); l.cool = true;
}
/** Alongside with the first load since: what her officer tells of it, once. */
export function howHeTookIt(world: World, id: string): Said[] {
  const l = leaveOf(world);
  if (l?.stage !== "given" || !l.cool) return [];
  delete l.cool;
  return [story("leave-word", 2, { by: boatOfficerName(ours(world).cls, id), name: boatName(ours(world).cls, id) })];
}

export type HisMen = { is: "none" | "all" | "early" | "given" | "thanks" | "turns" | "hailed" | "sent already" | "late" | "midnight" } | { is: "word"; boat: string };
/** "Tell M. de Kergoat I'll take them as he pleases", at whatever time it is said. "word": it is to go in by this boat, which the caller sends. */
export function takeHisMen(world: World): HisMen {
  const p = soldiersOf(world), f = p?.ferried, l = f?.leave;
  if (!p || !f) return { is: "none" };
  if (p.where !== "ashore") return { is: "all" };
  if (!l) return { is: f.unknown ? "early" : "given" };
  if (l.stage === "given") return { is: "given" };
  if (l.stage !== "refused") { answerLeave(world, true); return { is: "thanks" }; }
  if (!l.off) { give(world, l); return { is: "turns" }; }
  if (l.word) return { is: "sent already" };
  if (hailBack(world, f)) { give(world, l); f.leader = "aboard"; return { is: "hailed" }; }
  if (f.until !== undefined && world.t >= f.until) return { is: "midnight" };
  const boat = [shoreBoat(world), JOLLY, LAUNCH].find((id) => canReach(world, id));
  if (!boat) return { is: "late" };
  l.word = true;
  return { is: "word", boat };
}
const canReach = (world: World, id: string): boolean => { const b = ours(world).boats.boats[id]; return !!b && b.stage !== "stove" && !tooShoalFor(world, soldiersOf(world)!, id); };
/** He may be sent word yet, or called back: a boat can come to them, and they are there. */
export function mayRelent(world: World): boolean {
  const f = soldiersOf(world)?.ferried;
  return refusedAll(world) && (!f!.leave!.off || (!(f!.until !== undefined && world.t >= f!.until) && [shoreBoat(world), JOLLY, LAUNCH].some((id) => canReach(world, id))));
}
/** No boat could be sent with it after all. */
export function wordNotSent(world: World): void { const l = leaveOf(world); if (l) delete l.word; }

/** The boats that have him and his men in them turned round by a hail, if none has gone out of hearing. */
function hailBack(world: World, f: Ferried): boolean {
  const me = ours(world).ship, near = (at: { x: number; y: number }) => Maths.hypot(at.x - me.x, at.y - me.y) < HAILED;
  const boats = shuttles(f).map((id) => shuttleOf(f, id)!).filter((b) => b.back === "going"), cutters = world.ships.flatMap((v) => { const l = boatOfficerOf(v)?.landing; return l?.back === "going" ? [{ v, l }] : []; });
  if (leaveOf(world)!.ashore || !(boats.length + cutters.length) || !boats.every(near) || !cutters.every((c) => near(c.v.ship))) return false;
  for (const b of boats) { b.stage = "out"; delete b.back; }
  for (const { l } of cutters) { l.stage = "standing-out"; l.done = true; delete l.back; }
  return true;
}
