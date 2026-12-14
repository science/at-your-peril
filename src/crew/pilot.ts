/**
 * The sailing master's pilotage: steering for a point, beating up to it when it lies in the
 * dead angle, and following a route of legs: round a mark on a side, cross a line between its
 * ends, reach a point, or heave to at a point.
 *
 * Rounding: he circles the mark at a clearance, the required way round, aiming always at a
 * point on that circle a little ahead of where he is (LEAD degrees round). That one rule
 * approaches the mark on the correct side, takes her round it, and unwinds a mark passed on the
 * wrong side. The mark is rounded when she crosses its rounding ray the right way round
 * (src/core/marks.ts), the same test the sea-trials judge uses.
 */
import { norm180 } from "../core/angles.ts";
import { lineCrossing, rayCrossing, type Hand } from "../core/marks.ts";
import { sideOf, type Pt } from "../core/shapes.ts";
import type { Env } from "../sailing/step.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import { setHelmOrder, type HelmOrder } from "./helmsman.ts";
import { goAbout, heaveToCarry, startHeaveTo, wearsFrom } from "./manoeuvres.ts";
import type { CrewState } from "./master.ts";
import { bearingTo } from "../core/relative.ts";

export type RouteLeg =
  /** Round a mark on a side, circling it at `clearance`; `ray` is its rounding ray (deg true). */
  | { kind: "round"; mark: Pt; side: Hand; ray: number; clearance: number; /** Crossings of the ray already counted (−1 after a wrong-side pass): he must unwind them first. */ net?: number }
  /** Cross the line a–b to the side `toward` (+1 left of a→b, −1 right). */
  | { kind: "line"; a: Pt; b: Pt; toward: -1 | 1 }
  | { kind: "reach"; point: Pt; arrival: number }
  /** Make for the point and heave to so that she stops there: on her track, at most `within` to either side of it. */
  | { kind: "heave-to"; point: Pt; within: number };

export interface RouteTask {
  legs: RouteLeg[];
  index: number;
  /** Rounding-ray crossings for the current mark (rounded at +1). */
  net: number;
  /** Her position at the last step, for crossings. */
  prev: Pt | null;
  /** The point being steered for now (for the god view). */
  aim: Pt | null;
  /** How far either side of the wind's line through a point to windward she may stand (m). */
  lane: number;
}

const LEAD = 60; // degrees round the clearance circle ahead of her
const LINE_MARGIN = 0.2; // aim through the middle 60% of a line
const LINE_END_CLEAR = 50; // m: and never nearer an end than this
const LINE_BEYOND = 185; // m: aim this far short of a line, when coming back to it
const LINE_CARRY = 60; // m: aim this far on past a line, along her approach
const CLOSE_ABOARD = 3; // clearances from a mark: inside this, beat round it by the way round
const TACK_MARGIN = 0.3; // how much better the other tack must be before he tacks round a mark
const LINE_LANE = 250; // m: the narrowest lane when working up to a line
const DEFAULT_LANE = 1852 * 0.6;

export function followRoute(crew: CrewState, legs: RouteLeg[], opts: { lane?: number } = {}): void {
  crew.task = null;
  crew.route = { legs, index: 0, net: startNet(legs[0]), prev: null, aim: null, lane: opts.lane ?? DEFAULT_LANE };
}

const startNet = (leg: RouteLeg | undefined) => (leg?.kind === "round" ? leg.net ?? 0 : 0);
const along = (p: Pt, bearing: number, d: number): Pt => ({ x: p.x + d * Math.sin((bearing * Math.PI) / 180), y: p.y + d * Math.cos((bearing * Math.PI) / 180) });

/**
 * One step of the route, before the ship is stepped. Crossings are tracked every step; the
 * steering is left alone while a manoeuvre (a tack, say) is in hand (`steer` false).
 */
export function stepRoute(crew: CrewState, task: RouteTask, ship: ShipState, env: Env, steer = true, cls?: ShipClass): CrewEvent[] {
  const pos = { x: ship.x, y: ship.y };
  const prev = task.prev ?? pos;
  task.prev = pos;
  const events: CrewEvent[] = [];
  const leg = task.legs[task.index];
  let done = false;
  if (leg) {
    if (leg.kind === "round") {
      task.net += rayCrossing(leg.mark, leg.ray, leg.side, prev, pos);
      done = task.net >= 1;
    } else if (leg.kind === "line") done = lineCrossing(leg.a, leg.b, prev, pos) === leg.toward;
    else if (leg.kind === "reach") done = Math.hypot(pos.x - leg.point.x, pos.y - leg.point.y) < leg.arrival;
    else if (steer && stopsAt(ship, leg, env)) {
      crew.manoeuvre = startHeaveTo(ship, env, crew.weatherliness.closeHauledTwa);
      done = true;
    }
  }
  if (done || !leg) {
    events.push({ type: "RouteLegDone", index: task.index });
    task.index++;
    task.net = startNet(task.legs[task.index]);
    if (task.index >= task.legs.length) {
      crew.route = null;
      if (!crew.manoeuvre) keep(crew, { kind: "course", heading: ship.heading });
      events.push({ type: "RouteDone" });
      return events;
    }
  }
  if (!steer || crew.manoeuvre) return events;
  const now = task.legs[task.index]!;
  task.aim = aimFor(now, pos);
  if (now.kind === "round" && beatRound(crew, ship, env, now, pos, cls)) return events;
  // Working up to a line, keep within its ends rather than standing off across the wind.
  const lane = now.kind === "line" ? Math.max(LINE_LANE, Math.hypot(now.b.x - now.a.x, now.b.y - now.a.y) / 2) : task.lane;
  navigateTo(crew, ship, env, task.aim, lane, cls);
  return events;
}

/**
 * Heave to now, and she stops at the point: it lies on her track (within `within` either side)
 * no further ahead than the way she will carry. Heaving to when she reaches it would carry her a
 * cable or more past.
 */
function stopsAt(ship: ShipState, leg: Extract<RouteLeg, { kind: "heave-to" }>, env: Env): boolean {
  const h = (ship.heading * Math.PI) / 180;
  const dx = leg.point.x - ship.x, dy = leg.point.y - ship.y;
  const ahead = dx * Math.sin(h) + dy * Math.cos(h), abeam = dx * Math.cos(h) - dy * Math.sin(h);
  return Math.abs(abeam) <= leg.within && ahead <= heaveToCarry(ship, env) && ahead >= -leg.within;
}

/**
 * Close aboard a mark with the way round it lying in the dead angle, the lay lines and lane of
 * an open beat no longer serve: she might stand on into the mark or round it the wrong way.
 * Instead he wants to go round the mark the ordered way (along the tangent of a circle about
 * it), and of the two tacks takes the one that best carries her that way. A tack costs a
 * frigate minutes and a cable or more, so he tacks only when the other tack is clearly better.
 * Returns false when this does not apply.
 */
function beatRound(crew: CrewState, ship: ShipState, env: Env, leg: Extract<RouteLeg, { kind: "round" }>, pos: Pt, cls?: ShipClass): boolean {
  const d = Math.hypot(pos.x - leg.mark.x, pos.y - leg.mark.y);
  if (d > CLOSE_ABOARD * leg.clearance) return false;
  const { closeHauledTwa, madeGoodTwa } = crew.weatherliness;
  const way = leg.side === "larboard" ? -1 : 1; // anticlockwise (bearings from the mark falling) or clockwise
  const want = bearingTo(leg.mark, pos) + way * 90;
  if (Math.abs(norm180(env.wind.dir - want)) >= madeGoodTwa) return false;
  const tack = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1; // +1: the wind on her starboard side
  const goodness = (t: number) => Math.cos(((env.wind.dir - t * closeHauledTwa - want) * Math.PI) / 180);
  if (goodness(-tack) > goodness(tack) + TACK_MARGIN) crew.manoeuvre = goAbout(ship, crew.helm, cls, env, closeHauledTwa, crew.boat);
  else keep(crew, { kind: "wind", twa: tack * closeHauledTwa });
  return true;
}

function aimFor(leg: RouteLeg, pos: Pt): Pt {
  switch (leg.kind) {
    case "round": {
      const theta = bearingTo(leg.mark, pos);
      return along(leg.mark, leg.side === "larboard" ? theta - LEAD : theta + LEAD, leg.clearance);
    }
    case "line": {
      // Through the nearest point of the middle of the line, clear of the boats at its ends,
      // to a point a cable beyond it. Already beyond it without having crossed between the
      // ends: back to a cable short of it first, to come at it again.
      const dx = leg.b.x - leg.a.x, dy = leg.b.y - leg.a.y, len = Math.hypot(dx, dy);
      const m = Math.min(0.5, Math.max(LINE_MARGIN, LINE_END_CLEAR / len)); // a narrow gate: near its middle
      const f = Math.max(m, Math.min(1 - m, ((pos.x - leg.a.x) * dx + (pos.y - leg.a.y) * dy) / (len * len)));
      const p = { x: leg.a.x + f * dx, y: leg.a.y + f * dy };
      if (sideOf(leg.a, leg.b, pos) === leg.toward) {
        // Beyond the line without having crossed it between its ends: back to a cable short of it.
        const nx = (-dy / len) * -leg.toward, ny = (dx / len) * -leg.toward;
        return { x: p.x + nx * LINE_BEYOND, y: p.y + ny * LINE_BEYOND };
      }
      // Through that point and a little on, along her line of approach: if she can lay it she
      // steers straight through; if not, she beats up to it.
      const d = Math.hypot(p.x - pos.x, p.y - pos.y) || 1;
      return { x: p.x + ((p.x - pos.x) / d) * LINE_CARRY, y: p.y + ((p.y - pos.y) / d) * LINE_CARRY };
    }
    case "reach":
    case "heave-to": return leg.point;
  }
}

/**
 * Steer for a point: straight for it if she can lie the course (tacking first if the shortest
 * turn would take her through the wind; turning through the stern is left to the helm and the
 * yards), or beat up to it.
 */
export function navigateTo(crew: CrewState, ship: ShipState, env: Env, target: Pt, lane: number, cls?: ShipClass): void {
  const bearing = bearingTo(ship, target);
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  const markTwa = norm180(env.wind.dir - bearing); // + = the point lies on the starboard-tack side
  if (Math.abs(markTwa) >= crew.weatherliness.madeGoodTwa) {
    if (Math.sign(markTwa) !== side) {
      const turn = norm180(bearing - ship.heading), toWind = norm180(env.wind.dir - ship.heading);
      if (Math.sign(toWind) === Math.sign(turn) && Math.abs(toWind) < Math.abs(turn)) {
        crew.manoeuvre = goAbout(ship, crew.helm, cls, env, crew.weatherliness.closeHauledTwa, crew.boat);
        return;
      }
    }
    keep(crew, { kind: "course", heading: bearing });
    return;
  }
  windward(crew, ship, env, target, lane, cls);
}

/**
 * Work up to a point in the dead angle: full and by; tack on the lay line (the point can be
 * fetched on the other tack, by the made-good angle) or when she has stood too far across the
 * wind from it (a lane either side of the wind's line through it).
 */
export function windward(crew: CrewState, ship: ShipState, env: Env, target: Pt, lane: number, cls?: ShipClass): void {
  const { closeHauledTwa, madeGoodTwa } = crew.weatherliness;
  const bearing = bearingTo(ship, target);
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  const markTwa = norm180(env.wind.dir - bearing);
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  const fetchOn = Math.abs(markTwa) >= madeGoodTwa ? Math.sign(markTwa) : 0;
  if (fetchOn === side) {
    keep(crew, { kind: "course", heading: bearing });
    return;
  }
  const standingAway = markTwa * side < 0;
  const outOfLane = standingAway && dist * Math.sin((Math.abs(markTwa) * Math.PI) / 180) > lane;
  // Far off the wind with the point on the other tack's side, luffing up onto this tack to tack later turns her
  // further than wearing onto the other now (T46: |twa| - close-hauled, then a tack's 2 close-hauled, against
  // 360 - |twa| - close-hauled): goAbout wears her.
  const offTheWind = standingAway && Math.abs(norm180(env.wind.dir - ship.heading)) > wearsFrom(closeHauledTwa);
  if (fetchOn === -side || outOfLane || offTheWind) {
    crew.manoeuvre = goAbout(ship, crew.helm, cls, env, closeHauledTwa, crew.boat);
    return;
  }
  keep(crew, { kind: "wind", twa: side * closeHauledTwa });
}

/** Change the helm order only if it differs (so the helmsman's integral is not reset each step). */
export function keep(crew: CrewState, order: HelmOrder): void {
  const o = crew.helm.order;
  const same = o.kind === order.kind && (
    (o.kind === "wind" && order.kind === "wind" && o.twa === order.twa) ||
    (o.kind === "course" && order.kind === "course" && Math.abs(norm180(o.heading - order.heading)) < 2));
  if (!same) setHelmOrder(crew.helm, order);
}
