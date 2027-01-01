/**
 * Her head turned by the sweeps before she weighs head to wind (T254; docs/design/anchoring.md, "Weighing head to wind").
 *
 * Weighed head to wind she has no sail that draws and no way on her. The anchor holds nothing for the last of the cable, so she
 * drives to leeward dragging it; then she falls off, to whichever side the wind takes her head, and gathers way. With shoal water
 * inside the ground she covers meanwhile (`noRoom`), the master offers to turn her with the sweeps before the anchor is off the bottom.
 *
 * - **In the pilot's pool** he asks it of a ship whose head is not toward the way out, however the wind is: then, and not while she lies there. Turned sooner, she would have to be
 *   held there by the men at the sweeps ("what good does it do except tire the men out"; the user, 2026-12-31).
 * - **Asked** (`asksToTurn`) of the order that weighs her, before the capstan is manned; once for each time she anchors.
 * - **Yes** (`turnThenWeigh`): the sweeps are got out, the course goes to the helm, and the cable is hove in to `HOVE_SHORT` times
 *   the depth, at which the anchor still holds. The weighing is an aim in hand (kept.ts, "weigh"), seen done here (`weighAim`).
 * - **Once her head is round** the anchor is weighed, and any order that waited is given when she is free (anchors.ts, `afterWeigh`).
 * - **Any other answer** weighs her as ordered (anchor-deck.ts).
 *
 * The figures marked ESTIMATE were measured on the brig-sloop, the gun-brig and the lugger weighing in 5 to 20 knots (anchoring.md).
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import type { Pt } from "../core/relative.ts";
import { CABLE, toKnots } from "../core/units.ts";
import { chartDangers, chartSays, coastPoint, depthAt, tideHeight } from "../coast/coast.ts";
import { streamAt } from "../coast/streams.ts";
import { freeIn, HAWSE_HEIGHT, HEAVE_RATE, heaveTo, tackleOf, weigh, type AnchorState } from "./anchors.ts";
import { headOrderedOut, TO_TURN, wayOut, weighedEarly } from "./channel.ts";
import { ofKind } from "./findings.ts";
import { aimAbout, ANCHORS, dropAim, keepAim, type KeptAim } from "./kept.ts";
import { lies } from "./lay-back.ts";
import { draughtOf } from "./lighten.ts";
import { issueOrder } from "./orders.ts";
import { UNDER_KEEL } from "./pilotage.ts";
import { farUp, heldUp } from "./to-the-line.ts";
import { orderSweeps, sweepsOut, sweepsPulling, sweepsPush } from "./sweeps.ts";
import type { GameEvent, OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/**
 * How far she drives to leeward of her anchor's place before she is under command, by the wind (m, and m to the knot), and how far to
 * either side as a share of that. ESTIMATES, fitted to 240 weighings by the brig-sloop and the gun-brig, the lugger within them (anchoring.md): from 8 to 20 knots
 * three in four kept inside the first, and all inside the second. In 5 knots only about half of the brigs' did: she may drift a long way there with no way on.
 */
const DRIVES = 180, DRIVES_PER_KN = 12, TO_EITHER_SIDE = 0.5;
/** From the anchor's leaving the ground till she is under command (s): the stream carries her so long. ESTIMATE, measured with them. */
const PAYING_OFF_S = 300;
/** The sweeps are not offered in more wind than this (kn), nor in a sea in which they pull nothing. ESTIMATE: they were tried to 23. */
const TOO_MUCH_WIND = 21;
/** In less wind than this (kn) nothing sets her down before the sweeps would serve: she is becalmed, and that is another matter (officers.ts). */
const NO_WIND = 1;
/** A course is clear with this much water along it (m), and is no use with less than that. ESTIMATES. */
const CLEAR_RUN = 5 * CABLE, LEAST_RUN = 2 * CABLE;
/** The step at which he looks along a course and about her (m). */
const STEP = 25;
/** The cable hove in to this many times the depth, she turns easily on it, and the anchor still holds. Measured: under 2.4 it comes home. */
const HOVE_SHORT = 3;
/** Her head within this of the course (deg), so long (s), she is round. */
const ROUND = 33.75, ROUND_FOR = 10;
/** Hove short, he waits this long for her to come round (s), then heaves in: the shorter the cable the easier she turns. ESTIMATE. */
const WAITS = 600;

/** The anchors she would be weighed from: those holding her, not laid out to heave on. */
const holding = (v: Vessel): AnchorState[] => tackleOf(v).filter((a) => a.where === "down" && !a.lead && !!a.at);
const windFrom = (world: World): number => norm360(world.wind.meanDir + world.wind.veer);
const offWind = (world: World, heading: number): number => Math.abs(norm180(windFrom(world) - heading));
const vertical = (world: World, a: AnchorState): number => Math.max(0, depthAt(world, a.at!)) + HAWSE_HEIGHT;

/** The ground by his chart, about the place where he pencilled her anchor, at the time it would be off the bottom. */
interface Ground { from: Pt; tide: number; need: number }
function groundAbout(world: World, v: Vessel, a: AnchorState): Ground {
  const from = a.pencilled ?? a.at!;
  const tide = tideHeight(world, world.t + a.out / HEAVE_RATE, from), draught = draughtOf(v);
  // He wants a fathom under her; where she lies with little more than that, half of what she has there.
  return { from, tide, need: draught + Math.min(UNDER_KEEL, Math.max(0, chartSays(world, from) + tide - draught) / 2) };
}
const foul = (world: World, g: Ground, p: Pt): boolean => chartSays(world, p) + g.tide < g.need;

/** What lies in the ground she would drive over: what it is, its bearing from her and how far (m). Null with room for her. */
export function noRoom(world: World, v: Vessel, a: AnchorState): { what: "rocks" | "drying" | "shoal"; bearing: number; distance: number } | null {
  if (!world.coast) return null;
  const g = groundAbout(world, v, a), lee = DRIVES + DRIVES_PER_KN * toKnots(world.wind.meanSpeed), side = lee * TO_EITHER_SIDE;
  const s = streamAt(world, v.ship), set = { x: s.east * PAYING_OFF_S, y: s.north * PAYING_OFF_S }, down = windFrom(world) + 180;
  let best: { p: Pt; d: number } | null = null;
  for (let off = -90; off <= 90; off += 10) {
    const b = ((down + off) * Math.PI) / 180, c = (off * Math.PI) / 180, reach = 1 / Maths.hypot(Maths.cos(c) / lee, Maths.sin(c) / side);
    const end = { x: reach * Maths.sin(b) + set.x, y: reach * Maths.cos(b) + set.y }, far = Maths.hypot(end.x, end.y), n = Math.ceil(far / STEP);
    for (let i = 1; i <= n; i++) {
      const d = (far * i) / n, p = { x: g.from.x + (end.x * i) / n, y: g.from.y + (end.y * i) / n };
      if (best && d >= best.d) break;
      if (foul(world, g, p)) best = { p, d };
    }
  }
  if (!best) return null;
  const { p, d } = best, on = coastPoint(world, p);
  const what = chartDangers(world).some((r) => Maths.hypot(r.x - on.x, r.y - on.y) <= r.radius + STEP) ? "rocks" : chartSays(world, p) + g.tide <= 0 ? "drying" : "shoal";
  return { what, bearing: norm360((Maths.atan2(p.x - g.from.x, p.y - g.from.y) * 180) / Math.PI), distance: d };
}

/** How far she could stand on a course from her anchor with water enough (m), to `CLEAR_RUN`. */
function clearRun(world: World, g: Ground, heading: number): number {
  const b = (heading * Math.PI) / 180;
  for (let d = STEP; d <= CLEAR_RUN; d += STEP) if (foul(world, g, { x: g.from.x + d * Maths.sin(b), y: g.from.y + d * Maths.cos(b) })) return d - STEP;
  return CLEAR_RUN;
}

/** The course the orders waiting on the anchor want of her, if they name one. */
function wantedBy(world: World, v: Vessel, orders: OrderSpec[]): number | undefined {
  const close = v.crew.weatherliness.closeHauledTwa, on = (tack: "larboard" | "starboard") => norm360(windFrom(world) + (tack === "starboard" ? -close : close));
  for (const o of orders) {
    if (o.kind === "steer") return o.heading;
    if (o.kind === "under-way" && o.heading !== undefined) return o.heading;
    if ((o.kind === "under-way" || o.kind === "full-and-by" || o.kind === "tack") && "tack" in o && o.tack) return on(o.tack);
  }
  return undefined;
}

/**
 * Where to turn her head: the way out of the pilot's pool; else a course on which her sails draw, with clear water along it. The one
 * ordered if it is such, or else the nearest to it; with none ordered the least turn; and with none clear, the longest run. Null if none would serve.
 */
export function turnTo(world: World, v: Vessel, a: AnchorState, wanted?: number): number | null {
  const out = wayOut(world);
  if (out !== null) return out;
  const g = groundAbout(world, v, a), close = v.crew.weatherliness.closeHauledTwa, draws = (h: number) => offWind(world, h) >= close - 1e-6;
  if (wanted !== undefined && draws(wanted) && clearRun(world, g, wanted) >= CLEAR_RUN) return wanted;
  const from = wanted ?? v.ship.heading, turn = (h: number) => Math.abs(norm180(h - from));
  const all = Array.from({ length: 32 }, (_, i) => i * 11.25).filter(draws).map((h) => ({ h, run: clearRun(world, g, h) })).filter((c) => c.run >= LEAST_RUN);
  return all.sort((p, q) => q.run - p.run || turn(p.h) - turn(q.h))[0]?.h ?? null;
}

/** What he would ask of an order that weighs her, or null. */
function offer(world: World, v: Vessel, orders: OrderSpec[]): { heading: number; facts: Record<string, string> } | null {
  const o = world.officers, down = holding(v), helm = v.crew.helm.order, kn = toKnots(world.wind.meanSpeed), close = v.crew.weatherliness.closeHauledTwa;
  if (!o.enabled || world.forecast || o.silenced.includes("turn-first") || v.turnAsked || !v.cls.sweeps || v.ship.aground || !down.length) return null;
  if (down.some((a) => a.work?.kind === "slip" || (a.work?.kind === "heave" && a.work.weigh))) return null;
  // A boat not back to her in the channel: the pilot speaks, and would have her wait at anchor (anchor-deck.ts). In the pool the master asks first, for with her head to the wind and no sweeps out she goes astern on to the sand.
  const early = weighedEarly(world);
  if (early && wayOut(world) === null) return null;
  // One anchor named of two: the other holds her yet.
  const first = orders[0], named = first?.kind === "anchor" ? first.deck.anchor : undefined;
  if (named && down.some((a) => a.id !== named)) return null;
  if (kn < NO_WIND || kn > TOO_MUCH_WIND || sweepsPush(v, 0, world.sea.waveHeight, v.sweeps ? world.t : undefined) <= 0) return null;
  // In the pilot's pool: her head is toward the way out, or ordered there. Elsewhere: her sails would draw as she lies; or she is being turned already.
  const way = wayOut(world), pool = way !== null, wrong = pool && Math.abs(norm180(v.ship.heading - way)) > TO_TURN;
  if (pool ? !wrong || headOrderedOut(world) : lies(world, v) !== "wind" && offWind(world, v.ship.heading) >= close) return null;
  if (!pool && sweepsOut(v) && helm.kind === "course" && offWind(world, helm.heading) >= close) return null;
  const near = noRoom(world, v, down[0]!);
  if (!pool && !near) return null;
  const heading = turnTo(world, v, down[0]!, wantedBy(world, v, orders));
  if (heading === null) return null;
  return {
    heading, facts: {
      heading: String(heading), ...(sweepsOut(v) ? { out: "yes" } : {}),
      ...(early ? { away: early.boats.join("|") } : {}), ...(pool ? { what: "sand", ...(offWind(world, v.ship.heading) >= close ? { head: String(v.ship.heading) } : {}) } : { what: near!.what, bearing: String(near!.bearing), distance: String(Math.round(near!.distance)) }),
    },
  };
}

/** An order that weighs her head to wind with no room to leeward: he asks first. `orders`: what is carried out on any answer but yes. Whether he asked. */
export function asksToTurn(world: World, orders: OrderSpec[]): boolean {
  const v = ours(world), q = offer(world, v, orders);
  if (!q) return false;
  v.turnAsked = true;
  world.officers.inquiry = { ...ofKind("turn-first"), facts: q.facts, proposal: { kind: "sweeps", work: "out", turn: q.heading }, at: world.t, matter: "turn-first|", orders };
  return true;
}

/** The orders that followed in the same breath ("weigh anchor, then steer east") wait with it, and the course they want is the one he would turn her to. */
export function joinToQuestion(world: World, specs: OrderSpec[]): boolean {
  const q = world.officers.inquiry, v = ours(world), a = holding(v)[0];
  if (q?.kind !== "turn-first" || q.at !== world.t || q.orders?.length !== 1 || !a) return false;
  q.orders = [...q.orders, ...specs];
  const heading = turnTo(world, v, a, wantedBy(world, v, specs));
  if (heading !== null) { q.proposal = { kind: "sweeps", work: "out", turn: heading }; q.facts = { ...q.facts, heading: String(heading) }; }
  return true;
}

/** The cable hove in till it is short, if it is longer. */
function heaveShort(world: World, v: Vessel, a: AnchorState): boolean {
  const to = HOVE_SHORT * vertical(world, a);
  return a.out <= to || heaveTo(world, v, a.id, to).ok;
}

/** Yes: the sweeps out, her head to the course, the cable hove short, and the weighing an aim in hand. What was said of the sweeps; `ok` false if they could not be got out. */
export function turnThenWeigh(world: World, heading: number, then: OrderSpec[]): { ok: boolean; master: string; lieutenant?: string } {
  const v = ours(world), said = sweepsOut(v) ? { master: "Aye aye, sir." } : orderSweeps(world, v, "out");
  if (!sweepsOut(v)) return { ok: false, ...said };
  issueOrder(world, { kind: "steer", heading }, v);
  for (const a of holding(v)) heaveShort(world, v, a);
  keepAim(world, { about: ANCHORS, want: "weigh", heading, owner: "master", ...(then.length ? { then } : {}) });
  return { ok: true, ...said };
}

/** The weighing that waits on her head, if it does. */
export const turningToWeigh = (world: World): KeptAim | undefined => { const a = aimAbout(world, ANCHORS); return a?.want === "weigh" ? a : undefined; };

/** An order that would sail her, given while she is being turned: it waits till she is free. False if she is not being turned. */
export function waitsOnTurn(world: World, specs: OrderSpec[]): boolean {
  const aim = turningToWeigh(world);
  if (!aim) return false;
  aim.then = specs;
  return true;
}

/** Weighed now, whatever way her head lies, the orders that waited on it kept for when she is free. False with no men for the capstan. */
function weighNow(world: World, v: Vessel, aim: KeptAim): boolean {
  dropAim(world, ANCHORS);
  const weighed = holding(v).filter((a) => weigh(world, v, a.id).ok);
  if (weighed.length && aim.then?.length) v.afterWeigh = aim.then;
  return weighed.length > 0;
}

/** Each step (seeing-done.ts): her head round, or the wait for it over, she is weighed; the sweeps laid in, or her course taken from the helm, he says that she is at anchor yet. */
export function weighAim(world: World, aim: KeptAim): GameEvent[] {
  const v = ours(world), down = holding(v), helm = v.crew.helm.order;
  const say = (type: string, data: Record<string, unknown>, significance: GameEvent["significance"]): GameEvent[] => [{ t: world.t, type, significance, data }];
  if (!down.length || v.ship.aground || v.comingTo) { dropAim(world, ANCHORS); return []; }
  if (!sweepsOut(v) || helm.kind !== "course") { dropAim(world, ANCHORS); return say("WeighingHeld", { why: "not turning" }, 2); }
  aim.heading = helm.heading; // a course ordered since is where she is to be turned
  const round = Math.abs(norm180(v.ship.heading - helm.heading)) <= ROUND;
  if (!round || !sweepsPulling(world, v)) aim.moved = world.t;
  const isRound = world.t - aim.moved >= ROUND_FOR;
  if (!isRound && down.some((a) => a.work)) { aim.short = world.t; return []; }
  if (!isRound && world.t - Math.max(aim.short ?? aim.at, v.sweeps!.ready) < WAITS) return [];
  const seconds = Math.max(...down.map((a) => freeIn(world, a)));
  const at = helm.heading, then = aim.then ?? [];
  if (!weighNow(world, v, aim)) return say("WeighingHeld", { why: "no men" }, 2);
  const far = farUp(world), up = heldUp(world, then);
  return say("TurnedToWeigh", { heading: at, seconds, ...(up === null ? {} : { up, ...(far ? { far: far.side } : {}) }), ...(isRound ? {} : { short: true }) }, 1);
}
