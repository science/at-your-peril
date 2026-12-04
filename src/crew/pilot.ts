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
import { norm180, norm360, toDeg } from "../core/angles.ts";
import { lineCrossing, rayCrossing, type Hand } from "../core/marks.ts";
import { sideOf, type Pt } from "../core/shapes.ts";
import type { Env } from "../sailing/step.ts";
import type { ShipState } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import { setHelmOrder, type HelmOrder } from "./helmsman.ts";
import { startHeaveTo, startTack } from "./manoeuvres.ts";
import type { CrewState } from "./master.ts";

export type RouteLeg =
  /** Round a mark on a side, circling it at `clearance`; `ray` is its rounding ray (deg true). */
  | { kind: "round"; mark: Pt; side: Hand; ray: number; clearance: number }
  /** Cross the line a–b to the side `toward` (+1 left of a→b, −1 right). */
  | { kind: "line"; a: Pt; b: Pt; toward: -1 | 1 }
  | { kind: "reach"; point: Pt; arrival: number }
  /** Make for the point and heave to once within `within` of it. */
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
const LINE_BEYOND = 185; // m: aim this far past a line
const LINE_LANE = 250; // m: the narrowest lane when working up to a line
const DEFAULT_LANE = 1852 * 0.6;

export function followRoute(crew: CrewState, legs: RouteLeg[], opts: { lane?: number } = {}): void {
  crew.task = null;
  crew.route = { legs, index: 0, net: 0, prev: null, aim: null, lane: opts.lane ?? DEFAULT_LANE };
}

const bearingTo = (from: Pt, to: Pt) => norm360(toDeg(Math.atan2(to.x - from.x, to.y - from.y)));
const along = (p: Pt, bearing: number, d: number): Pt => ({ x: p.x + d * Math.sin((bearing * Math.PI) / 180), y: p.y + d * Math.cos((bearing * Math.PI) / 180) });

/**
 * One step of the route, before the ship is stepped. Crossings are tracked every step; the
 * steering is left alone while a manoeuvre (a tack, say) is in hand (`steer` false).
 */
export function stepRoute(crew: CrewState, task: RouteTask, ship: ShipState, env: Env, steer = true): CrewEvent[] {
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
    else if (Math.hypot(pos.x - leg.point.x, pos.y - leg.point.y) < leg.within && steer) {
      crew.manoeuvre = startHeaveTo(ship, env, crew.weatherliness.closeHauledTwa);
      done = true;
    }
  }
  if (done || !leg) {
    events.push({ type: "RouteLegDone", index: task.index });
    task.index++;
    task.net = 0;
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
  // Working up to a line, keep within its ends rather than standing off across the wind.
  const lane = now.kind === "line" ? Math.max(LINE_LANE, Math.hypot(now.b.x - now.a.x, now.b.y - now.a.y) / 2) : task.lane;
  navigateTo(crew, ship, env, task.aim, lane);
  return events;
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
      const f = Math.max(LINE_MARGIN, Math.min(1 - LINE_MARGIN, ((pos.x - leg.a.x) * dx + (pos.y - leg.a.y) * dy) / (len * len)));
      const way = sideOf(leg.a, leg.b, pos) === leg.toward ? -leg.toward : leg.toward;
      const nx = (-dy / len) * way, ny = (dx / len) * way;
      return { x: leg.a.x + f * dx + nx * LINE_BEYOND, y: leg.a.y + f * dy + ny * LINE_BEYOND };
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
export function navigateTo(crew: CrewState, ship: ShipState, env: Env, target: Pt, lane: number): void {
  const bearing = bearingTo(ship, target);
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  const markTwa = norm180(env.wind.dir - bearing); // + = the point lies on the starboard-tack side
  if (Math.abs(markTwa) >= crew.weatherliness.madeGoodTwa) {
    if (Math.sign(markTwa) !== side) {
      const turn = norm180(bearing - ship.heading), toWind = norm180(env.wind.dir - ship.heading);
      if (Math.sign(toWind) === Math.sign(turn) && Math.abs(toWind) < Math.abs(turn)) {
        crew.manoeuvre = startTack(ship, env, crew.weatherliness.closeHauledTwa);
        return;
      }
    }
    keep(crew, { kind: "course", heading: bearing });
    return;
  }
  windward(crew, ship, env, target, lane);
}

/**
 * Work up to a point in the dead angle: full and by; tack on the lay line (the point can be
 * fetched on the other tack, by the made-good angle) or when she has stood too far across the
 * wind from it (a lane either side of the wind's line through it).
 */
export function windward(crew: CrewState, ship: ShipState, env: Env, target: Pt, lane: number): void {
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
  if (fetchOn === -side || outOfLane) {
    crew.manoeuvre = startTack(ship, env, closeHauledTwa);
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
