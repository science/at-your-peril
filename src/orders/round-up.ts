/**
 * Rounding her up into the wind (T273; docs/design/anchoring.md, "Coming to by the helm").
 *
 * The user, 2026-12-28: "I wanted to steer her into the wind with the way still on her, then go to bare poles, and use the sweeps to rotate the ship while she
 * drifted down and drop anchor pointed out." It is how a ship came to an anchor (Dana, "Coming to anchor": "clew up the fore and main topsails, put the helm
 * down", and "when she has lost her headway, let go the anchor"): the turn takes the way off her, and no yard is backed.
 *
 * - **The order** (`round-up`): the sail is clewed up and the helm put down. Close to shoal water inside the turn he stands on till she is clear of it
 *   (`whereToTurn`), and says so. He judges by what he knows: the chart, the lead, and, with the pilot aboard in his own channel, the pilot's knowledge of the sands.
 * - **Her way off** (`RoundedUp`): he says how her head lies and that she will not stay so, and asks whether to let go, if there is ground for it (`letGoChecks`).
 * - **Left so**, he says once when she falls off or gathers sternway (`FallingOff`).
 *
 * The same rule brings her to when an anchor is ordered and she has no square sail set to back (anchors.ts, `roundTo`).
 */
import * as Maths from "../core/maths.ts";
import { pilotKnows } from "../coast/pilots-bay.ts";
import { tideHeight } from "../coast/coast.ts";
import { compassWords, norm180, norm360 } from "../core/angles.ts";
import { POINT } from "../core/angles.ts";
import { CABLE, KNOT } from "../core/units.ts";
import { heaveToCarry } from "../crew/manoeuvres.ts";
import { orderHelm } from "../crew/master.ts";
import { isSet } from "../ship/ship.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import { tackleOf } from "./anchors.ts";
import { byTheSands, channelStage } from "./channel.ts";
import { noticed } from "./findings.ts";
import { draughtOf } from "./lighten.ts";
import type { Seen } from "./officers.ts";
import { issueOrder } from "./orders.ts";
import { believedDepth, UNDER_KEEL } from "./pilotage.ts";
import { liesReady } from "./sweeps-moves.ts";
import { lieOnOars, sweepsOut, underSweeps } from "./sweeps.ts";
import type { GameEvent, Order } from "./types.ts";
import { envOf, ours, type Vessel, type World } from "./world.ts";

/** With less way than this (m/s) the helm will not bring her up. Measured: anchoring.md, "Coming to by the helm". */
export const WAY_TO_COME_UP = 0.9 * KNOT;
/** Her way is off her under this (m/s): the anchor may go (as in anchors.ts, WAY_OFF). */
const WAY_OFF = 0.3;
/** Her head within this of the wind (deg), she is up to it: the helm is put amidships. */
const UP = 8;
/**
 * How she comes up, in her lengths on the water, fitted to runs of every class (anchoring.md): so far straight on before the helm bites; the radius of her
 * turn; and how far through the water her way takes her in all, with no way and for each knot she has, longer where she turns from before the wind; and no more than so far
 * after her head is up.
 */
const LAG = 1, RADIUS = 2.55, CARRIES = 2.2, CARRIES_PER_KN = 2.45, FROM_BEFORE_IT = 0.8, AFTER = 5;
/** The helm hard over (deg). */
const HARD_OVER = 35;
/** He looks so far ahead for room to turn her in (m), so far at a time. */
const LOOKS = 4 * CABLE, STEP = 10;
/** The pilot, and the lead under her, are content with so much water under her (m). ESTIMATE. */
const ENOUGH = 0.6;
/** Deeper than this (m) he does not ask whether to let go. "It is not common to anchor in a greater depth than forty fathoms" (Falconer); he would have half that. */
const TOO_DEEP = 20 * FATHOM;
/** Her head so far from where it was when her way came off (deg), or so much sternway (m/s), she is falling off, or going astern: he says so. */
const FALLEN = 30, STERNWAY = 0.15;

type Pt = { x: number; y: number };
const from = (p: Pt, heading: number, m: number): Pt => { const h = (heading * Math.PI) / 180; return { x: p.x + m * Maths.sin(h), y: p.y + m * Maths.cos(h) }; };

/** The water he takes to be at a place, over what she wants (m): by the pilot in his own channel, else by the chart and the lead. Less than nothing, she would touch. */
export function spare(world: World, v: Vessel, p: Pt): number {
  const his = world.channel && world.pilot && v === ours(world) && byTheSands(world) ? pilotKnows(p) : null;
  if (his !== null) return tideHeight(world, world.t, p) - his - draughtOf(v) - ENOUGH;
  const b = believedDepth(world, v, p);
  return b.depth - draughtOf(v) - (b.by === "lead" ? ENOUGH : UNDER_KEEL);
}

/** How far she would run on her heading before water too shoal for her (m), as he takes it to be; null with none inside `reach`. */
export function shoalOn(world: World, v: Vessel, reach: number, heading = v.ship.heading): number | null {
  if (!world.coast) return null;
  for (let d = STEP; d <= reach; d += STEP) if (spare(world, v, from(v.ship, heading, d)) < 0) return d;
  return null;
}

const windFrom = (world: World, v: Vessel): number => norm360(envOf(world, v.ship).wind.dir);

/** The least water to spare on the way round to the wind, the helm put down at `at`. */
function leastRound(world: World, v: Vessel, at: Pt, side: number, turn: number): number {
  let least = Infinity;
  const way = trackRound(v, at, side, turn), end = way.at(-1)!;
  for (const p of way) least = Math.min(least, spare(world, v, p));
  return Math.min(least, spare(world, v, from(end, end.heading, v.cls.hull.lwl / 2)));
}

/** Her track as she comes up to the wind from `at`, till her way is off her: straight on, round, and on again into the wind's eye with what way is left. */
export function trackRound(v: Vessel, at: Pt, side: number, turn: number): (Pt & { heading: number })[] {
  const l = v.cls.hull.lwl, r = RADIUS * l, h = v.ship.heading, before = Math.max(0, turn - 90) / 90;
  const carries = (CARRIES + CARRIES_PER_KN * (Math.max(0, v.ship.u) / KNOT)) * l * (1 + FROM_BEFORE_IT * before);
  const all = Math.min(carries, (LAG + AFTER) * l + (r * turn * Math.PI) / 180), out: (Pt & { heading: number })[] = [];
  let p = at, on = h;
  for (let d = 0; d <= all; d += STEP) {
    out.push({ ...p, heading: norm360(on) });
    if (d >= LAG * l && Math.abs(on - h) < turn) on += side * Math.min(turn - Math.abs(on - h), (STEP / r) * (180 / Math.PI));
    p = from(p, on, STEP);
  }
  return out;
}

/** Where the helm is to be put down: so far on (m), with room to come round in; `foul`, there is no such place ahead of her, and that is the best of them. */
export function whereToTurn(world: World, v: Vessel): { on: number; foul?: true } {
  if (!world.coast) return { on: 0 };
  const off = norm180(windFrom(world, v) - v.ship.heading), side = off >= 0 ? 1 : -1;
  let best = { on: 0, least: -Infinity };
  for (let d = 0; d <= LOOKS; d += STEP) {
    const p = from(v.ship, v.ship.heading, d);
    if (d && spare(world, v, p) < 0) break;
    const least = leastRound(world, v, p, side, Math.abs(off));
    if (least >= 0) return { on: d };
    if (least > best.least) best = { on: d, least };
  }
  return { on: best.on, foul: true };
}

/** Where she would lie with her way off her, the order given now. */
export function comesToRest(world: World, v: Vessel): Pt {
  const off = norm180(windFrom(world, v) - v.ship.heading);
  return trackRound(v, from(v.ship, v.ship.heading, whereToTurn(world, v).on), off >= 0 ? 1 : -1, Math.abs(off)).at(-1)!;
}

export type NotUp = "aground" | "moored" | "no wind" | "up" | "no way";
/** Hove to with no square sail set to back, she runs on so far for each knot she has (m) while the topsails are set for it. Measured: anchoring.md. */
const NOTHING_TO_BACK = 220;
/** How far she would run on, told now to heave to (m). */
export function carriesHoveTo(world: World, v: Vessel): number {
  const square = v.cls.sails.some((s) => s.kind === "square"), set = v.cls.sails.some((s) => s.kind === "square" && isSet(v.ship.sails[s.id]!));
  return square && !set ? NOTHING_TO_BACK * (Math.max(0, v.ship.u) / KNOT) : heaveToCarry(v.ship, envOf(world, v.ship));
}

/** How far ahead she carries her way as she comes up to the wind (m), as the master judges it. */
export const runsAhead = (v: Vessel): number => Math.min(LAG + RADIUS, CARRIES + CARRIES_PER_KN * (v.ship.u / KNOT)) * v.cls.hull.lwl;

/** A course refused for the wind may be meant to take her way off: it is in the wind's very eye, or she is going in to be anchored. Under sail at sea, a point too near is only a course. */
export function mayMeanUp(world: World, course: number): boolean {
  const v = ours(world), off = Math.abs(norm180(course - world.wind.meanDir - world.wind.veer)), stage = channelStage(world);
  const goesIn = !!v.comingTo || ((stage === "line" || stage === "pool") && Math.abs(norm180(v.ship.heading - world.channel!.line)) < 90);
  return (off <= POINT / 2 || (off < 2 * POINT && goesIn)) && whyNotUp(world, v) === null;
}

/** Why she is not to be rounded up, or null. */
export function whyNotUp(world: World, v: Vessel): NotUp | null {
  const { ship, crew } = v, off = Math.abs(norm180(windFrom(world, v) - ship.heading));
  if (ship.aground) return "aground";
  if (crew.moored) return "moored";
  if (world.wind.meanSpeed < KNOT) return "no wind";
  if (off <= 2 * UP && ship.u < WAY_TO_COME_UP) return "up";
  return ship.u < WAY_TO_COME_UP && !underSweeps(v) && !(v === ours(world) && liesReady(world, v)) ? "no way" : null;
}

/** Why she is not to be rounded up, and what would serve. */
export function notUpWords(world: World, why: NotUp): string {
  const v = ours(world), wind = compassWords(world.wind.meanDir + world.wind.veer);
  switch (why) {
    case "aground": return "She's aground, sir, and won't come round till she floats.";
    case "moored": return "She's riding to her anchor, sir, and the wind and the tide have the turning of her.";
    case "no wind": return "There's no wind to round her up to, sir. Give me a heading, and what's to turn her.";
    case "up": return `She's head to wind now, sir, near enough, and her way's off her.${v.cls.sweeps ? " Without an anchor down or the sweeps out she won't stay so." : " Without an anchor down she won't stay so."}`;
    case "no way": return `She hasn't way enough on her to come up into the wind, sir: the helm won't turn her.${v.cls.sweeps ? ` The sweeps would. (out sweeps; steer ${wind})` : ""}`;
  }
}

/** The order given: he puts the helm down, or stands on till there is room. */
export function beginRoundUp(world: World, v: Vessel, order: Order): void {
  Object.assign(v.crew, { task: null, route: null, manoeuvre: null });
  delete v.roundedUp;
  const w = whereToTurn(world, v), side = norm180(windFrom(world, v) - v.ship.heading) >= 0 ? 1 : -1;
  order.up = { side, on: w.on, ...(w.foul ? { foul: true } : {}) };
  if (w.on > 0) orderHelm(v.crew, { kind: "course", heading: v.ship.heading, ordered: v.ship.heading });
  else helmDown(world, v, order);
}

function helmDown(world: World, v: Vessel, order: Order): void {
  order.up!.down = world.t;
  orderHelm(v.crew, { kind: "rudder", angle: HARD_OVER * order.up!.side });
  if (v.cls.presets["bare poles"]) issueOrder(world, { kind: "make-sail", preset: "bare poles", own: true }, v);
  if (sweepsOut(v)) lieOnOars(v); // or they would pull her on, and her way would never be off
}

/** Each step of it. `order.up.done` when her way is off her (world.ts completes the order). */
export function stepRoundUp(world: World, v: Vessel): GameEvent[] {
  const o = v.order, up = o?.up, { ship } = v;
  if (o?.spec.kind !== "round-up" || o.status !== "active" || !up || up.done) return watchFalling(world, v);
  if (up.down === undefined) {
    const w = whereToTurn(world, v);
    if (w.on > 0) return [];
    helmDown(world, v, o);
    return v === ours(world) ? [{ t: world.t, type: "HelmDown", significance: 1, data: { role: "master", ...(w.foul ? { foul: true } : {}) } }] : [];
  }
  const off = Math.abs(norm180(windFrom(world, v) - ship.heading));
  if (off <= UP && v.crew.helm.order.kind === "rudder" && v.crew.helm.order.angle !== 0) orderHelm(v.crew, { kind: "rudder", angle: 0 });
  if (ship.u > WAY_OFF && !ship.aground) return [];
  orderHelm(v.crew, { kind: "rudder", angle: 0 });
  if (sweepsOut(v)) lieOnOars(v);
  up.done = true;
  if (v === ours(world) && !v.comingTo) v.roundedUp = { at: world.t, heading: ship.heading, order: o.id };
  return [];
}

/** Being rounded up, or lying as that left her: no order of sail or helm is wanted of anybody else. */
export const upInTheWind = (v: Vessel): boolean => !!v.roundedUp || (v.order?.spec.kind === "round-up" && v.order.status === "active");

/** Lying as she was rounded up, no order given her since. */
function lying(v: Vessel): boolean {
  const r = v.roundedUp;
  return !!r && !v.crew.moored && !v.comingTo && !v.ship.aground && !v.crew.manoeuvre && (!v.order || v.order.id === r.order) && v.crew.helm.order.kind === "rudder";
}

/** Shoal water within this of her stem (m), he speaks of it. ESTIMATE. */
const CLOSE = 70;
/** Shoal water near astern of her, where the wind will set her (m). */
const sandAstern = (world: World, v: Vessel): { shoal?: number } => { const m = shoalOn(world, v, CABLE, norm360(windFrom(world, v) + 180)); return m === null ? {} : { shoal: m }; };

/** Left with no order, she does not stay head to wind: said once. */
function watchFalling(world: World, v: Vessel): GameEvent[] {
  const r = v.roundedUp;
  if (!r) return [];
  if (!lying(v)) { delete v.roundedUp; return []; }
  const gone = norm180(v.ship.heading - r.heading), astern = v.ship.u < -STERNWAY;
  if (r.told) return [];
  // Creeping ahead yet, with shoal water close under her bows.
  const ahead = v.ship.u > 0 && world.t - r.at >= 45 && world.t % 5 === 0 ? shoalOn(world, v, CLOSE) : null;
  if (Math.abs(gone) < FALLEN && !astern && ahead === null) return [];
  r.told = true;
  return [{ t: world.t, type: "FallingOff", significance: 2, data: { role: "master", ...(ahead !== null ? { ahead } : {}), side: gone < 0 ? "larboard" : "starboard", ...(astern && Math.abs(gone) < FALLEN ? { astern: true } : {}), ...sandAstern(world, v) } }];
}

/** The water where she lies, if there is ground there for an anchor and enough of it under her (fathoms); else null. */
function goodGround(world: World, v: Vessel): number | null {
  if (!tackleOf(v).length || !world.coast) return null;
  const water = believedDepth(world, v, v.ship);
  return water.noBottom || water.depth > TOO_DEEP || spare(world, v, v.ship) < 0 ? null : Math.round(water.depth / FATHOM);
}

/** Another officer's question is open as her way comes off: he does not wait behind it with his own, but tells the captain of the anchor (fathoms). */
export function groundTold(world: World, v: Vessel): number | null {
  if (!world.officers.inquiry || !v.roundedUp) return null;
  const f = goodGround(world, v);
  if (f !== null) v.roundedUp.anchorTold = true;
  return f;
}

/** Her way off and her head to the wind: he asks whether to let go, if there is ground for it. */
export function letGoChecks(world: World): Seen[] {
  const v = ours(world), r = v.roundedUp;
  const f = r && !r.anchorTold && lying(v) ? goodGround(world, v) : null;
  if (!r || f === null) return [];
  return [noticed("let-go-here", { grace: 0, matter: String(r.order), facts: { fathoms: String(f), next: "the anchor here" }, proposal: { kind: "anchor", deck: { kind: "anchor", what: "let-go" } } })];
}
