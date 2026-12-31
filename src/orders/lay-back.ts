/**
 * Laying her back on her cable (T223; the user, 2026-12-25: "I was trying to use sail to veer out more cable to bite the
 * cable/anchor and to orient the ship to reduce jerk when the cable does bite"). An anchor let go holds nothing until the
 * ship has gone back from it and drawn the cable along the ground. The books have her do it under a topsail aback, with
 * the cable veered as she goes: "when she gets Stern-way, the Helm is righted, and the Anchor let go", the cable veered
 * "to give it time to settle in the ground", stoppered, and only then the hands sent up to furl (Lever p. 97); "veer away
 * the cable plentifully, that the anchor may have time to take the ground; then begin to check her gently" (Steel p. 294);
 * docs/references/anchors.md, 2.1.
 *
 * So the master, told to: her topsails aback (or, with wind enough, no sail at all); the cable run out freely to three
 * times the depth, then held at the stoppers and let out only as she pulls it; the topsails in as the anchor bites; the
 * rest of the cable let out under check; and brought up, reported. Measured against leaving her to drift: handoff.md, T223.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import { bottomAt, depthAt } from "../coast/coast.ts";
import { streamAt } from "../coast/streams.ts";
import { orderHelm } from "../crew/master.ts";
import { FATHOM, type AnchorId } from "../ship/ground-tackle.ts";
import { easySail, isSet, presetSet } from "../ship/ship.ts";
import { currentWind } from "../weather/wind.ts";
import { HAWSE_HEIGHT, LONG_SCOPE_KN, SLIDING, VEER_RATE, hawseOf, holdingOf, tackleOf, veerTo, type AnchorState } from "./anchors.ts";
import { belay, issueOrder } from "./orders.ts";
import type { GameEvent } from "./types.ts";
import { DT, ours, type Vessel, type World } from "./world.ts";

/** The master's work laying her back on an anchor's cable, veering it under check to `to` m. */
export interface LayingBack {
  anchor: AnchorId;
  to: number;
  since: number;
  /** The topsails backed to do it; or none set, in wind enough without. */
  sail: boolean;
  /** The sail taken in again (or never set): she rides to her cable. */
  furled?: true;
  /** When she was first back on the end of it, the anchor not bitten; and the anchor's place then. */
  taut?: { t: number; x: number; y: number };
}

/** Below this wind (kn) there is not enough to lay her back with; and the cable lies slack harmlessly. ESTIMATE. */
export const LEAST_WIND_KN = 3;
/** The cable runs out freely to this many times the depth, for the anchor to take the ground, before he checks it (Steel p. 294). ESTIMATE. */
const FREE_SCOPE = 3;
/**
 * Checking her, the strain (a share of what would drag the anchor) at which the cable runs as fast as the stoppers let it.
 * By the strain at the moment as well as its mean, for a stopper gives at once: by the mean alone she brought up all standing
 * in a fresh breeze, 130 kN on the cable against 70 left alone. ESTIMATE; a quarter and a third came out much the same.
 */
const CHECK = 0.5;
/** The last of the cable, this share of it, he lets out slower and slower, so that her way is off her when it ends. ESTIMATE. */
const LAST = 0.25, SLOWEST = 0.1;
/** She is brought up when her way at the end of the cable is under this (m/s). */
const QUIET = 0.3;
/** Slid this far (m) under the topsails at the end of her cable, it will not bite for more pull. */
const SLID = 5;
/** Back on the end of her cable (a share of its reach) and not bitten: the anchor sliding, the sail comes in; else the topsails are kept aback this long (s), for in a light air it is their pull that beds it. */
const TAUT = 0.97, KEEP_PULLING_S = 600;
/** He gives it up after this long (s). */
const GIVE_UP_S = 45 * 60;

/** The anchor she lies to at her hawse, nothing being hove in or slipped. */
export function lyingTo(v: Vessel): AnchorState | undefined {
  return tackleOf(v).find((a) => a.where === "down" && !a.lead && a.at && a.work?.kind !== "heave" && a.work?.kind !== "slip");
}

/** Her cable is slack: the anchor on the ground and never yet bitten. */
export const cableSlack = (a: AnchorState): boolean => !a.bitten;

export type LayBackAnswer = { ok: true; sail: boolean; to: number } | { ok: false; why: "not anchored" | "aground" | "bitten" | "coming to" | "already" | "no wind" };

/** Lay her back on her cable till the anchor bites. */
export function layBack(world: World, v: Vessel): LayBackAnswer {
  const a = lyingTo(v);
  if (!a) return { ok: false, why: "not anchored" };
  if (v.ship.aground) return { ok: false, why: "aground" };
  if (v.layingBack) return { ok: false, why: "already" };
  if (v.comingTo) return { ok: false, why: "coming to" };
  if (!cableSlack(a)) return { ok: false, why: "bitten" };
  const kn = toKnots(world.wind.meanSpeed);
  if (kn < LEAST_WIND_KN) return { ok: false, why: "no wind" };
  const to = a.work?.kind === "veer" ? a.work.to : a.out, sail = kn < LONG_SCOPE_KN;
  delete a.work;
  v.layingBack = { anchor: a.id, to, since: world.t, sail };
  if (sail) {
    if (presetSet(v.ship, v.cls) !== easySail(v.cls)) issueOrder(world, { kind: "make-sail", preset: easySail(v.cls), own: true }, v);
    issueOrder(world, { kind: "heave-to" }, v);
  } else takeIn(world, v);
  return { ok: true, sail, to };
}

/** All sail in and the helm amidships: she rides to her cable. */
function takeIn(world: World, v: Vessel): void {
  v.layingBack!.furled = true;
  belay(world, v);
  orderHelm(v.crew, { kind: "rudder", angle: 0 });
  if (v.cls.presets["bare poles"]) issueOrder(world, { kind: "make-sail", preset: "bare poles", own: true }, v);
}

/** The captain, or another order, has taken her out of his hands. */
function takenFromHim(v: Vessel, b: LayingBack): boolean {
  const sail = v.sailOrder;
  if (sail && sail.issuedAt >= b.since && !(sail.spec.kind === "make-sail" && sail.spec.own)) return true;
  return b.furled ? !!v.crew.manoeuvre || !!v.crew.route || !!v.crew.underWay : v.crew.manoeuvre?.kind !== "heave-to";
}

/** Each step of the world (anchors.ts, stepAnchors), before the cable is stepped. */
export function stepLayingBack(world: World, v: Vessel): GameEvent[] {
  const b = v.layingBack!, a = v.anchors?.find((x) => x.id === b.anchor);
  if (!a || a.where !== "down" || a.work || v.ship.aground) {
    // The capstan manned to weigh, or the cable veered or let go by order: the topsails are not left aback against it.
    if (!b.furled && a?.work?.kind === "heave" && !takenFromHim(v, b)) takeIn(world, v);
    delete v.layingBack;
    return [];
  }
  if (takenFromHim(v, b)) {
    delete v.layingBack;
    if (a.out < b.to) veerTo(world, v, a.id, b.to);
    return [];
  }
  const m = v.crew.manoeuvre;
  if (!b.furled && m?.kind === "heave-to" && m.done && v.cls.sails.some((x) => x.kind === "square")) m.allAback = true;
  const depth = Math.max(0, depthAt(world, a.at!));
  // The cable: freely at first, then only as she pulls it, never harder than would start the anchor.
  if (a.out < b.to) {
    const bears = CHECK * SLIDING * holdingOf(world, v, a);
    const share = a.out < FREE_SCOPE * depth ? 1 : bears > 0 ? Math.min(1, Math.max(a.mean ?? 0, a.tension ?? 0) / bears) : 1;
    const last = a.bitten ? Math.max(SLOWEST, Math.min(1, (b.to - a.out) / (LAST * b.to))) : 1;
    a.out = Math.min(b.to, a.out + share * last * VEER_RATE * DT);
  }
  const say = (type: string, significance: GameEvent["significance"], data: Record<string, unknown> = {}): GameEvent[] =>
    v === ours(world) ? [{ t: world.t, type, significance, data: { anchor: a.id, ...data } }] : [];
  const out: GameEvent[] = [], all = a.out >= b.to - 1e-9, bitten = !!a.bitten && !a.dragging;
  const h = hawseOf(v), flat = Maths.hypot(a.at!.x - h.x, a.at!.y - h.y);
  if (!bitten && all && !b.taut && flat > TAUT * reach(a.out, depth)) b.taut = { t: world.t, x: a.at!.x, y: a.at!.y };
  const pulledLong = !!b.taut && (world.t - b.taut.t >= KEEP_PULLING_S || Maths.hypot(a.at!.x - b.taut.x, a.at!.y - b.taut.y) > SLID);
  if (!b.furled && (bitten || pulledLong)) {
    if (bitten) out.push(...say("AnchorTakes", 1, { sail: true, ...(all ? {} : { to: Math.round(b.to / FATHOM) }) }));
    takeIn(world, v);
  }
  if (bitten && all && lies(world, v) !== null && Maths.hypot(v.ship.u, v.ship.v) < QUIET) {
    delete v.layingBack;
    return [...out, ...say("BroughtUp", 2, { fathoms: Math.round(depth / FATHOM), bottom: bottomAt(world, a.at!), veered: Math.round(a.out / FATHOM), lies: lies(world, v)! })];
  }
  // A light air that never put strain enough on it to bed it: laid out straight, and she lies quiet to it, as in coming to (anchors.ts, BRING_UP_S).
  if (!bitten && b.furled && b.taut && pulledLong && world.t - b.taut.t >= KEEP_PULLING_S && (a.mean ?? 0) < 0.05 * holdingOf(world, v, a) && Maths.hypot(v.ship.u, v.ship.v) < QUIET) {
    delete v.layingBack;
    a.upTold = true;
    return [...out, ...say("BroughtUp", 2, { fathoms: Math.round(depth / FATHOM), bottom: bottomAt(world, a.at!), veered: Math.round(a.out / FATHOM), light: true })];
  }
  if (world.t - b.since < GIVE_UP_S) return out;
  // Neither wind nor sail has brought her back on it: he leaves her to it.
  if (!b.furled) takeIn(world, v);
  delete v.layingBack;
  if (a.out < b.to) veerTo(world, v, a.id, b.to);
  return [...out, ...say("WontLieBack", 2)];
}

/** How far along the ground the cable reaches when straight (m). */
const reach = (out: number, depth: number): number => Math.sqrt(Math.max(0, out * out - (depth + HAWSE_HEIGHT) ** 2));

/** Within this of the wind, or of the stream, she lies to it (deg); and a stream of less than this (kn) turns no ship. ESTIMATES. */
const LIES_WITHIN = 35, STREAM_KN = 0.5;

/** What her head lies to at anchor: the wind, the stream, or neither yet. */
export function lies(world: World, v: Vessel): "wind" | "stream" | null {
  if (Math.abs(norm180(currentWind(world.wind).dir - v.ship.heading)) <= LIES_WITHIN) return "wind";
  const s = streamAt(world, v.ship), kn = toKnots(Maths.hypot(s.east, s.north));
  const from = (Maths.atan2(-s.east, -s.north) * 180) / Math.PI;
  return kn >= STREAM_KN && Math.abs(norm180(from - v.ship.heading)) <= LIES_WITHIN ? "stream" : null;
}

/** Left to herself with no sail on her, she goes from her anchor at about this share of the wind (measured: 0.4 knots in 16 at the last, and less while she falls off). */
const DRIFT_OF_WIND = 0.02;

/**
 * How long (s) until she has drifted back far enough to draw her cable taut, left to herself: what is left of its reach at
 * what the wind or the stream gives her, or with sail on her at the rate she goes from the anchor now if that is more (under
 * bare poles the way she had when it was let go is soon off her). Infinity in a calm.
 */
export function bitesIn(world: World, v: Vessel, a: AnchorState): number {
  const to = a.work?.kind === "veer" ? a.work.to : a.out, h = hawseOf(v), dx = h.x - a.at!.x, dy = h.y - a.at!.y, flat = Maths.hypot(dx, dy) || 1e-9;
  const s = v.ship, head = (s.heading * Math.PI) / 180, st = streamAt(world, s);
  const east = s.u * Maths.sin(head) + s.v * Maths.cos(head) + st.east, north = s.u * Maths.cos(head) - s.v * Maths.sin(head) + st.north;
  const now = Object.values(s.sails).some((x) => isSet(x)) ? (east * dx + north * dy) / flat : 0;
  const rate = Math.max(now, DRIFT_OF_WIND * world.wind.meanSpeed, Maths.hypot(st.east, st.north));
  return rate < 0.02 ? Infinity : Math.max(0, reach(to, Math.max(0, depthAt(world, a.at!))) - flat) / rate;
}
