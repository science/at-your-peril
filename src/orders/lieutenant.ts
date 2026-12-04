/**
 * The first lieutenant (docs/design/first-lieutenant.md). The master asks whether she is sailing
 * well; the first lieutenant asks whether what she is doing will get the captain what he wants. He
 * keeps a reckoning (reckoning.ts: a forecast on his own random stream, so he does not know the
 * real gusts) and compares it with the objectives (objectives.ts).
 *
 * At the competent baseline he leaves the master's pilotage alone: while the master is conning her
 * on a route or a beat (`make for`, `round`, `sail the course`, `bring to`, `beat to`), he checks
 * only what is nobody's steering, such as the time allowed. His other checks are of the captain's
 * own helm orders.
 *
 * His reckoning is made when an order is given or something material changes, and again every
 * minute of game time, unless she is still where his last one put her (it is then kept up to three
 * minutes). All of this reads only the world, so it is the same at any rate of time and in a replay.
 */
import { norm180, norm360, POINT } from "../core/angles.ts";
import type { OrderSpec, GameEvent } from "./types.ts";
import { nextWaypoint } from "./objectives.ts";
import type { Seen } from "./officers.ts";
import { issueOrder } from "./orders.ts";
import { reckon, type Forecast } from "./reckoning.ts";
import { cloneWorld, type World } from "./world.ts";

export interface LieutenantState {
  /** His latest reckoning, or null if there is nothing to forecast against. */
  reckoning: Forecast | null;
  /** The latest order he has seen given (its id), and when. */
  orderId: number;
  orderAt: number;
  /** The proposal he worked out for the danger he sees, so he works it out once. */
  danger: { object: string; proposal: OrderSpec; facts: Record<string, string> } | null;
}

/**
 * How far ahead he reckons (s), how often (s), and how long he keeps one while she is where it said.
 * The horizon must be at least RECKON_KEPT + WARN_AHEAD, so that a danger just beyond one reckoning
 * is still WARN_AHEAD off when the next is made.
 */
export const RECKON_HORIZON = 360, RECKON_EVERY = 60, RECKON_KEPT = 180;
/** She is "where he reckoned" within this (m). */
const ON_TRACK = 50;
/**
 * Her track (midships) passing an object's footprint closer than this is danger (m): her half-beam
 * and a few metres, "very close aboard". Judged on the closest approach, not on a forecast touch,
 * because his gusts are a guess and a near miss in his reckoning may be a touch in fact.
 */
export const DANGER_CLEARANCE = 12;
/** He warns of danger this far ahead (s), after giving the captain this long since his last order to see it himself, and at once inside WARN_AT_ONCE. */
const WARN_AHEAD = 180, SEE_FOR_HIMSELF = 20, WARN_AT_ONCE = 90;

export function createLieutenant(world: World): LieutenantState {
  return { reckoning: null, orderId: world.nextOrderId, orderAt: world.t, danger: null };
}

/** The master is conning her: a route round marks or a beat to windward is his. */
export const masterConning = (world: World) => world.crew.route !== null || world.crew.task !== null;

/** What the first lieutenant sees now. Keeps his reckoning up to date first. */
export function lieutenantChecks(world: World, events: GameEvent[]): Seen[] {
  const l = world.officers.lieutenant;
  const ordered = world.nextOrderId !== l.orderId;
  if (ordered) { l.orderId = world.nextOrderId; l.orderAt = world.t; }
  const watching = world.objects.length > 0 && !masterConning(world);
  if (!watching) { l.reckoning = null; l.danger = null; return []; }
  if (needsReckoning(world, l, ordered, events)) l.reckoning = reckon(world, RECKON_HORIZON);
  const out: Seen[] = [];
  const danger = standingIntoDanger(world, l);
  if (danger) out.push(danger);
  return out;
}

function needsReckoning(world: World, l: LieutenantState, ordered: boolean, events: GameEvent[]): boolean {
  const r = l.reckoning;
  if (!r || ordered || world.officers.conditionsAt > r.at) return true;
  if (events.some((e) => e.type === "SailPlanSet" || e.type === "ManoeuvreCompleted" || e.type === "ContactStarted")) return true;
  const age = world.t - r.at;
  if (age < RECKON_EVERY) return false;
  if (age >= RECKON_KEPT) return true;
  const p = r.track.find((x) => x.t >= world.t - 1e-6);
  return !p || Math.hypot(p.x - world.ship.x, p.y - world.ship.y) > ON_TRACK;
}

/** The forecast puts her very close aboard something: he asks, giving the captain time to see it first. */
function standingIntoDanger(world: World, l: LieutenantState): Seen | null {
  const r = l.reckoning!;
  const now = world.t;
  const close = r.closest.filter((c) => c.distance < DANGER_CLEARANCE && c.t > now).sort((a, b) => a.t - b.t)[0];
  if (!close) { l.danger = null; return null; }
  const o = world.objects.find((x) => x.id === close.object)!;
  if (l.danger?.object !== o.id) l.danger = { object: o.id, ...proposalFor(world, o.id, close.t) };
  const due = Math.min(Math.max(close.t - WARN_AHEAD, l.orderAt + SEE_FOR_HIMSELF), close.t - WARN_AT_ONCE);
  return {
    kind: "standing-into-danger", role: "first-lieutenant", nature: "danger", due,
    facts: { object: o.id, name: o.name, touch: close.distance < 3 ? "yes" : "no", ...l.danger.facts },
    proposal: l.danger.proposal,
  };
}

/**
 * What he would propose: the next mark of the course rounded by the master on its proper side; the
 * master to sail the course, if it is a buoy of the next line or gate; otherwise the smallest
 * alteration (a point or two, away from it first) that his reckoning shows clearing it; failing that,
 * heave to.
 */
function proposalFor(world: World, id: string, passAt: number): { proposal: OrderSpec; facts: Record<string, string> } {
  const next = nextWaypoint(world);
  const o = world.objects.find((x) => x.id === id)!;
  if (next?.kind === "mark" && next.id === id) return { proposal: { kind: "round", mark: id, name: o.name, side: next.side! }, facts: { side: next.side! } };
  const ex = world.exercise;
  if (next && ex?.kind === "course") {
    const c = ex.course, p = ex.progress;
    const ends: string[] = next.kind === "line" ? (p.started ? c.finish : c.start) : next.kind === "gate" ? (c.legs[next.leg] as { ends: [string, string] }).ends : [];
    if (ends.includes(id)) return { proposal: { kind: "sail-course" }, facts: {} };
  }
  const helm = world.crew.helm.order;
  const windDir = world.wind.meanDir + world.wind.veer;
  const base = helm.kind === "course" ? helm.heading : helm.kind === "wind" ? norm360(windDir - helm.twa) : world.ship.heading;
  const rel = norm180((Math.atan2(o.x - world.ship.x, o.y - world.ship.y) * 180) / Math.PI - world.ship.heading);
  const away = rel >= 0 ? -1 : 1; // alter away from it first
  for (const points of [away, -away, 2 * away, -2 * away]) {
    const heading = norm360(base + points * POINT);
    if (Math.abs(norm180(windDir - heading)) < world.crew.weatherliness.closeHauledTwa) continue; // she won't lie it
    const c = cloneWorld(world);
    c.officers.enabled = false;
    issueOrder(c, { kind: "steer", heading });
    const f = reckon(c, Math.min(RECKON_HORIZON, passAt - world.t + 60));
    if (f.closest.every((x) => x.distance >= (x.object === id ? 2 : 1) * DANGER_CLEARANCE)) {
      const n = Math.abs(points);
      return { proposal: { kind: "steer", heading }, facts: { alter: `${n === 1 ? "a point" : "two points"} to ${points > 0 ? "starboard" : "larboard"}` } };
    }
  }
  return { proposal: { kind: "heave-to" }, facts: {} };
}
