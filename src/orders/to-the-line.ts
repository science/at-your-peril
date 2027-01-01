/**
 * Pulled to the line before any sail is set (docs/design/the-pilots-channel.md, "Out of the pool under sail"; the newcomer's play, fault 7).
 *
 * Sail set on her in the pilot's channel with no way on her, her head falls off to leeward while she gathers it, and she drives fifteen to
 * sixty metres that way. The lee sand is within eighty. Measured over eight winds (wind W by S, nine knots): from thirty metres to windward of
 * the line she always went out clear; from the line itself not always; from forty to leeward one time in three she went on the sand. Pulled up to
 * the line by the sweeps first, and the sail set when she was moving, she went out clear every time.
 *
 * *Measured again 2026-12-31,* from rest in the pool, in six winds from WSW to WNW. **All plain sail,** the spanker with it, holds her head up: she slides twenty-eight to thirty-seven metres in
 * every one of them. **The topsails alone** let her head fall off, the more the farther ahead the wind is: 15 metres with the wind abeam of the channel, 30 with it W by S (the usual), 48 at west, 77 at W by N, and
 * that is on the sand. So the room that she wants goes by the sail and the wind (`room`). Where only the topsails want more than there is, he asks for all plain sail (`facts.plain`), and there is no pulling.
 *
 * - **Asked** (`questionLine`) of an order that would set sail on her there, the sweeps being manned and she to leeward; once in a night.
 * - **Yes** (`pullToTheLine`): the master pulls her up to it, and the sail and whatever was ordered with it wait. It is an aim in hand (kept.ts), about
 *   `LINE`, seen done here (`lineAim`): on the line with way on her he gives the orders. The captain may take the helm meanwhile (`takesTheHelm`): bound out
 *   still, the sail waits for the line as before. A course that is not the way out, or the sweeps laid in, ends it, and he says so.
 * - **Any other answer** sets the sail as ordered.
 * - **Ordered again** while it waits, or "now" (`sailNow`): the captain has heard what the master thinks and will have it now. It is set, and the pulling given up. The
 *   user, 2026-12-29, put off twice after his yes: it is not for the master to hold him to it, "in terms of what a captain can order and what mistakes he can make".
 * - **Ordered** in his own words, "pull her up to the line" (`whyNotPulled`; carried out in cli/deck.ts): with his question open it is a yes to it; else she is
 *   pulled up to it all the same, no sail waiting, and goes on out under the sweeps till the captain orders some.
 */
import * as Maths from "../core/maths.ts";
import { byTheLine } from "../coast/pilots-bay.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { lightsOut, marksSeen, channelStage, sailsSet } from "./channel.ts";
import { ofKind } from "./findings.ts";
import { weighingNow } from "./anchors.ts";
import { aimAbout, dropAim, keepAim, type KeptAim } from "./kept.ts";
import { issueOrder, issueOrders } from "./orders.ts";
import { sweepsOut } from "./sweeps.ts";
import type { GameEvent, OrderSpec } from "./types.ts";
import { ours, type World } from "./world.ts";

/** What the aim is about. */
export const LINE = "line";

/** The lee sand from the line (m), and what is to be kept of it between. */
const LEE_SAND = 68, KEEP = 15;
/** How far she slides under all plain sail (m), and under less: at least `LESS`, with the wind `ABEAM` of the way out or abaft it, and so much more for each degree that it is ahead of that. Measured: above. */
const PLAIN_SLIDES = 37, LESS = 15, ABEAM = 99, A_DEGREE = 2.05;
/** Less wind than this across the channel (m/s) sets her nowhere. ESTIMATE. */
const ACROSS = 1.5;
/** The courses he pulls her up on: to windward of the way out by so much (deg), and by half as much when she is within so far of the line (m). As tried. */
const POINTS_UP = 22.5, NEARLY = 20;

/** She lies so far to leeward of the line (m; less than nothing, to windward), on that side of it. Null with no wind across it. */
function toLeeward(world: World): { off: number; side: "east" | "west" } | null {
  const c = world.channel!, w = world.wind, across = Maths.sin(((w.meanDir + w.veer - c.line) * Math.PI) / 180) * w.meanSpeed;
  if (Math.abs(across) < ACROSS) return null;
  const { off } = byTheLine(ours(world).ship);
  return across > 0 ? { off, side: "east" } : { off: -off, side: "west" };
}

const setsSail = (x: OrderSpec): boolean => x.kind === "make-sail" ? x.preset !== "bare poles" : x.kind === "carry-sail" || x.kind === "under-way" || (x.kind === "handle-sail" && x.work === "set");
const outOf = (world: World): number => norm360(world.channel!.line + 180);
const isPlain = (x: OrderSpec): boolean => x.kind === "carry-sail" || (x.kind === "make-sail" && x.preset === "all plain sail");
/** With no more than so much to leeward of the line (m) she may make sail from where she lies: all plain sail, or less. Under nothing, she would have to lie to windward of it. */
function room(world: World, plain: boolean): number {
  const ahead = Math.abs(norm180(world.wind.meanDir + world.wind.veer - outOf(world)));
  return LEE_SAND - KEEP - (plain ? PLAIN_SLIDES : LESS + Math.max(0, ABEAM - ahead) * A_DEGREE);
}
/** What sail is to be set on her for the way out, from where she lies or from the line if she must be pulled up to it first: the topsails, if they will not put her on the sand. */
export function sailForOut(world: World): "topsails" | "all plain sail" {
  const lee = toLeeward(world), off = lee && lee.off <= room(world, true) ? lee.off : 0;
  return !lee || off <= room(world, false) ? "topsails" : "all plain sail";
}
/** The same orders with all plain sail in place of less, and the way out with them if it was for the master to choose the course. */
export function withPlainSail(world: World, specs: OrderSpec[]): OrderSpec[] {
  const rest = specs.filter((x) => !setsSail(x)), steers = specs.some((x) => x.kind === "under-way") && !rest.some((x) => x.kind === "steer");
  return [{ kind: "make-sail", preset: "all plain sail" }, ...(steers ? [{ kind: "steer" as const, heading: outOf(world) }] : []), ...rest];
}

/** Sail ordered on her in the channel, on her way out, where she would fall off on to the lee sand: he asks to pull her to the line first. */
export function questionLine(world: World, specs: OrderSpec[]): GameEvent | null {
  const c = world.channel, o = world.officers, v = ours(world), stage = channelStage(world);
  if (!c || c.lineAsked || !o.enabled || world.forecast || (stage !== "pool" && stage !== "line")) return null;
  if (!specs.some(setsSail) || sailsSet(v) || v.ship.aground || !sweepsOut(v)) return null;
  // On her way out: her head, or the course ordered, nearer the way out than the way in. And he knows where she lies: by the marks, by the lights, or by her berth in the pool.
  const course = specs.find((x) => x.kind === "steer") ?? null, head = course?.kind === "steer" ? course.heading : v.ship.heading;
  if (Math.abs(norm180(head - outOf(world))) > 90 || !(stage === "pool" || marksSeen(world) || lightsOut(world))) return null;
  const lee = toLeeward(world);
  if (!lee || lee.off <= room(world, specs.some(isPlain))) return null;
  c.lineAsked = true;
  const plain = lee.off <= room(world, true), his = ofKind("line-first"), facts = { side: lee.side, off: String(Math.round(lee.off)), ...(plain ? { plain: "yes" } : {}) };
  const proposal: OrderSpec = plain ? { kind: "make-sail", preset: "all plain sail" } : { kind: "steer", heading: pullOn(world, lee) };
  o.inquiry = { ...his, facts, proposal, at: world.t, matter: "line-first|", orders: specs };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/** The master has the matter of the line in hand: he is pulling her up to it by order, or his question of it is open. Nobody gives another counsel beside his. */
export const hisLine = (world: World): boolean => !!aimAbout(world, LINE) || (world.officers.inquiry?.kind === "line-first" && !world.officers.inquiry.facts.plain);

/** Under her sweeps in there with no sail set, she lies where she is to be pulled up to the line before any is: the master's counsel, and nobody is to give another beside it. */
export function lineFirst(world: World): boolean {
  const lee = whyNotPulled(world) === null && sweepsOut(ours(world)) ? toLeeward(world) : null;
  return !!lee && lee.off > room(world, true);
}

/** Why she is not to be pulled up to the line, told to be: nothing of it to do, or something else to be done first. Null when she may be. */
export type NotPulled = "none" | "outside" | "aground" | "inward" | "at-anchor" | "sail" | "no-marks" | "up" | "no-wind";
export function whyNotPulled(world: World): NotPulled | null {
  const v = ours(world), stage = channelStage(world);
  if (!world.channel) return "none";
  if (stage !== "pool" && stage !== "line") return "outside";
  if (v.ship.aground) return "aground";
  if (stage === "line" && Math.abs(norm180(v.ship.heading - outOf(world))) > 90) return "inward";
  if (v.crew.moored && !weighingNow(v)) return "at-anchor";
  if (sailsSet(v)) return "sail";
  if (!(stage === "pool" || marksSeen(world) || lightsOut(world))) return "no-marks";
  const lee = toLeeward(world);
  return !lee ? "no-wind" : lee.off <= 0 ? "up" : null;
}

/** The course he pulls her up to the line on. */
function pullOn(world: World, lee: { off: number; side: "east" | "west" }): number {
  const up = lee.off > NEARLY ? POINTS_UP : POINTS_UP / 2;
  return norm360(outOf(world) + (lee.side === "east" ? -up : up));
}

/** Yes: she is pulled up to the line, and the orders wait. */
export function pullToTheLine(world: World, then: OrderSpec[]): void {
  const lee = toLeeward(world), heading = lee ? pullOn(world, lee) : outOf(world);
  issueOrder(world, { kind: "steer", heading }, ours(world));
  // The way out he ordered as she began to weigh waits with them, or it was given as the anchor broke out and ended this (the second newcomer, 2026-12-28).
  const v = ours(world), waiting = v.afterWeigh && goesWith(world, v.afterWeigh) ? v.afterWeigh : null;
  if (waiting) delete v.afterWeigh;
  keepAim(world, { about: LINE, want: "on-the-line", owner: "master", heading, then: waiting ? joined(waiting, then) : then });
}

/**
 * Her head round and the anchor to be weighed in the pool, to leeward of the line: for the minutes that it takes to come home she has nothing to hold her, and with her head straight down the channel she sets
 * toward the lee sand (from 26 m to 59, and aground, measured 2026-12-31). So he keeps her head up toward the line. With no sail waiting he pulls her up to it; with sail waiting, that is given when she
 * is free, and the way out with it. The course he holds, or null where there is no need, or the captain has other orders waiting for her.
 */
export function heldUp(world: World, then: OrderSpec[]): number | null {
  const v = ours(world), stage = channelStage(world), helm = v.crew.helm.order;
  if (stage !== "pool" || helm.kind !== "course" || Math.abs(norm180(helm.heading - outOf(world))) > THE_WAY_OUT || !goesWith(world, then) || then.some((x) => x.kind === "steer" && x.distanceNm !== undefined)) return null;
  const lee = toLeeward(world);
  if (!lee || lee.off <= 0) return null;
  const heading = pullOn(world, lee);
  if (!then.some(setsSail)) { v.afterWeigh = then; pullToTheLine(world, []); return heading; }
  issueOrder(world, { kind: "steer", heading }, v);
  v.afterWeigh = then.some((x) => x.kind === "steer" || x.kind === "under-way") ? then : [...then, { kind: "steer", heading: outOf(world) }];
  return heading;
}

/** So near the way out (deg), a course ordered with the sail goes with it. */
const THE_WAY_OUT = 12;
/** A course this far to windward of the way out (deg) brings her up to the line in time. ESTIMATE. */
const LEADS_UP = 3;
/** A course of the captain's no farther than this from the way out (deg): he cons her out himself, and the sail waits for the line yet. ESTIMATE. */
const HIS_CON = 60;
const nearlyOut = (world: World, heading: number): boolean => Math.abs(norm180(heading - outOf(world))) <= HIS_CON;

/** While she is pulled up, the captain takes the helm himself, still bound out: true the first time, for the master to say that the sail waits. */
export function takesTheHelm(world: World, specs: OrderSpec[]): boolean {
  const aim = aimAbout(world, LINE), first = specs[0];
  if (!aim || aim.heading === undefined || first?.kind !== "steer" || specs.length > 1 || !nearlyOut(world, first.heading)) return false;
  delete aim.heading;
  return true;
}

/** While the master pulls her up, the captain orders a course for the way out that will not bring her to the line: he goes out from where she lies. It is steered, and what waited is done. Null: another order, or none waits. */
export function goesAsSheLies(world: World, specs: OrderSpec[]): { sail: boolean } | null {
  const aim = aimAbout(world, LINE), first = specs[0];
  if (!aim || ours(world).crew.moored || first?.kind !== "steer" || !goesWith(world, specs)) return null;
  const lee = toLeeward(world), up = norm180(first.heading - outOf(world)) * (lee?.side === "west" ? 1 : -1);
  if (up > LEADS_UP) return null;
  const sail = sailWaits(world) || specs.some(setsSail);
  sailNow(world, specs);
  return { sail };
}

/** Being pulled up by the master, an order for more sail waits with the rest. A course the captain orders is steered at once (`takesTheHelm`; the user, 2026-12-31). False if she is not, or the order is another. */
export function waitsOnTheLine(world: World, specs: OrderSpec[]): boolean {
  const aim = aimAbout(world, LINE);
  if (!aim || !goesWith(world, specs) || (specs.some((x) => x.kind === "steer") && !ours(world).crew.moored)) return false;
  aim.then = joined(aim.then ?? [], specs);
  return true;
}

/** Sail waits for her to be up to the line. */
export const sailWaits = (world: World): boolean => !!aimAbout(world, LINE)?.then?.some(setsSail);
/** An order for sail given over his waiting for the line, with "now" in it or not for the first time. */
export const overTheLine = (world: World, specs: OrderSpec[], now: boolean): boolean => !!aimAbout(world, LINE) && specs.some(setsSail) && goesWith(world, specs) && (now || sailWaits(world));

/** What waits for the line is done now, at the captain's word: she is pulled up no farther. "anchor" if she is not off the ground yet, and it is done as she is. */
export function sailNow(world: World, more: OrderSpec[] = []): "now" | "anchor" {
  const v = ours(world), aim = aimAbout(world, LINE), then = joined(aim?.then ?? [], more);
  const orders: OrderSpec[] = aim?.heading === undefined || then.some((x) => x.kind === "steer" || x.kind === "under-way") ? then : [...then, { kind: "steer", heading: outOf(world) }];
  dropAim(world, LINE);
  if (v.crew.moored) { v.afterWeigh = joined(v.afterWeigh ?? [], orders); return "anchor"; }
  issueOrders(world, orders, v);
  return "now";
}

/** Orders for the way out or for more sail, that go with the sail he has been asked for. */
const goesWith = (world: World, specs: OrderSpec[]): boolean => specs.every((x) => setsSail(x) || (x.kind === "steer" && Math.abs(norm180(x.heading - outOf(world))) <= THE_WAY_OUT));
/** One order after another, a later of the same kind in place of the earlier. */
const joined = (had: OrderSpec[], more: OrderSpec[]): OrderSpec[] => [...had.filter((x) => !more.some((y) => y.kind === x.kind && x.kind !== "handle-sail")), ...more];

/**
 * His question is open, and the captain, without a word to it, orders the way out: the sail he ordered is not to be lost by that. The first time the
 * order is kept with the sail and he asks again ("asks"); the next, the captain means to go as she is, and all of it is given ("goes": what to give).
 */
export function orderedOverTheQuestion(world: World, specs: OrderSpec[]): { asks: true } | { goes: OrderSpec[] } | null {
  const q = world.officers.inquiry;
  if (q?.kind !== "line-first" || !goesWith(world, specs)) return null;
  const orders = joined(q.orders ?? [], specs);
  if (q.facts.again) return { goes: orders };
  q.orders = orders;
  q.facts = { ...q.facts, again: "yes" };
  return { asks: true };
}

/** Each step (seeing-done.ts): on the line with way on her, the orders that waited are given. */
export function lineAim(world: World, aim: KeptAim): GameEvent[] {
  const v = ours(world), helm = v.crew.helm.order, lee = toLeeward(world);
  const say = (type: string, data: Record<string, unknown> = {}): GameEvent[] => [{ t: world.t, type, significance: 2, data }];
  const his = aim.heading === undefined, goesOn = helm.kind === "course" && sweepsOut(v) && (his ? nearlyOut(world, helm.heading) : helm.heading === aim.heading);
  if (v.crew.moored && goesOn) return []; // the anchor is not up yet
  if (v.ship.aground || sailsSet(v)) { dropAim(world, LINE); return []; }
  if (!goesOn) { dropAim(world, LINE); return say("LineHeld", (aim.then ?? []).some(setsSail) ? {} : { sail: "none" }); }
  if (!lee || lee.off <= (his ? room(world, true) : 0)) {
    dropAim(world, LINE);
    const out = outOf(world), asked = aim.then ?? [], fuller = asked.some(setsSail) && !asked.some(isPlain) && sailForOut(world) !== "topsails", then = fuller ? withPlainSail(world, asked) : asked;
    issueOrders(world, his || then.some((x) => x.kind === "steer" || x.kind === "under-way") ? then : [...then, { kind: "steer", heading: out }], v);
    return say("OnTheLine", { ...(his ? {} : { out }), ...(then.some(setsSail) ? (fuller ? { sail: "plain" } : {}) : { sail: "none", ...(sailForOut(world) === "topsails" ? {} : { sails: "plain" }) }) });
  }
  if (his) return [];
  const heading = pullOn(world, lee);
  if (heading !== aim.heading) { issueOrder(world, { kind: "steer", heading }, v); aim.heading = heading; }
  return [];
}
