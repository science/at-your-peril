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
import { lookAhead } from "./look-ahead.ts";
import { goAbout, heaveToCarry, startHeaveTo } from "./manoeuvres.ts";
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
  /**
   * Close aboard a mark, his last judgement of whether to go about, and where she was when he made it: he looks
   * again once she has gone JUDGE_EVERY metres (T56).
   */
  judged?: { at: Pt; go: boolean };
}

const LEAD = 60; // degrees round the clearance circle ahead of her
const LINE_MARGIN = 0.2; // aim through the middle 60% of a line
const LINE_END_CLEAR = 50; // m: and never nearer an end than this
const LINE_BEYOND = 185; // m: aim this far short of a line, when coming back to it
const LINE_CARRY = 60; // m: aim this far on past a line, along her approach
const CLOSE_ABOARD = 3; // clearances from a mark: inside this, beat round it by the way round
const TACK_MARGIN = 0.3; // how much better the other tack must be before he tacks round a mark
const TURN_AHEAD = 240; // s: the longest he looks ahead along a turn close aboard a mark (a wear takes two minutes or more)
const TURN_AFTER = 45; // s: and on along the tack it leaves her on
const JUDGE_EVERY = 15; // m: close aboard a mark, he judges the turn again each time she has gone this far
const MORE_ROOM = 20; // m: with neither way clear of the mark, he changes his choice only for this much more room
const LINE_WITHIN = 15; // degrees: within this of close-hauled, standing on is a straight track
const LINE_SLACK = 30; // m: a straight track this much clearer than he needs wants no closer look (the helm wanders, she makes leeway)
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
    delete task.judged;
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
  if (now.kind === "round" && beatRound(crew, task, ship, env, now, pos, cls)) return events;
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
 *
 * And he judges the turn by where it will carry her (T56): a wear from large sweeps two cables
 * round, and a ship that comes to on the new tack heading for the mark with little way on may not
 * stay. So before he goes about he looks ahead along the turn and the tack it leaves her on, and
 * along the tack she is on; if the turn would carry her within half the clearance of the mark and
 * standing on would not, he stands on and goes about later; if standing on would carry her there
 * and the turn would not, he goes about sooner. When both would, he keeps to his choice unless the
 * other leaves her clearly more room.
 * Returns false when this does not apply.
 */
function beatRound(crew: CrewState, task: RouteTask, ship: ShipState, env: Env, leg: Extract<RouteLeg, { kind: "round" }>, pos: Pt, cls?: ShipClass): boolean {
  const d = Math.hypot(pos.x - leg.mark.x, pos.y - leg.mark.y);
  const { closeHauledTwa, madeGoodTwa } = crew.weatherliness;
  const way = leg.side === "larboard" ? -1 : 1; // anticlockwise (bearings from the mark falling) or clockwise
  const want = bearingTo(leg.mark, pos) + way * 90;
  if (d > CLOSE_ABOARD * leg.clearance || Math.abs(norm180(env.wind.dir - want)) >= madeGoodTwa) {
    delete task.judged;
    return false;
  }
  const tack = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1; // +1: the wind on her starboard side
  const goodness = (t: number) => Math.cos(((env.wind.dir - t * closeHauledTwa - want) * Math.PI) / 180);
  const stand = { kind: "wind" as const, twa: tack * closeHauledTwa };
  const j = task.judged;
  if (!j || Math.hypot(pos.x - j.at.x, pos.y - j.at.y) >= JUDGE_EVERY) {
    task.judged = { at: pos, go: judgeTurn(crew, ship, env, leg, stand, goodness(-tack) > goodness(tack) + TACK_MARGIN, cls) };
  }
  if (task.judged!.go) {
    crew.manoeuvre = goAbout(ship, crew.helm, cls, env, closeHauledTwa, crew.boat);
    delete task.judged;
  } else keep(crew, stand);
  return true;
}

/**
 * Whether to go about now, close aboard a mark: `wanted` by the way round, unless that would carry
 * her within half the clearance of the mark and the other would not, or would leave her MORE_ROOM
 * more. Standing on close-hauled, her track is a straight line, and he looks along it first: clear
 * of the mark by LINE_SLACK more than he needs, there is nothing more to judge.
 */
function judgeTurn(crew: CrewState, ship: ShipState, env: Env, leg: Extract<RouteLeg, { kind: "round" }>, stand: HelmOrder & { kind: "wind" }, wanted: boolean, cls?: ShipClass): boolean {
  if (!cls) return wanted;
  const safe = leg.clearance / 2;
  const standHeading = env.wind.dir - stand.twa;
  if (!wanted && Math.abs(norm180(ship.heading - standHeading)) < LINE_WITHIN
    && passes(ship, standHeading, leg.mark, Math.max(ship.u, 1) * TURN_AHEAD) > safe + LINE_SLACK) return false;
  const { closeHauledTwa } = crew.weatherliness;
  const turnNow = () => lookAhead(ship, crew.helm, cls, env, { kind: "manoeuvre", begin: (s, h) => goAbout(s, h, cls, env, closeHauledTwa, crew.boat) }, leg.mark, TURN_AHEAD, TURN_AFTER);
  const standOn = (seconds: number) => lookAhead(ship, crew.helm, cls, env, { kind: "order", order: stand }, leg.mark, seconds).nearest;
  if (wanted) {
    const turn = turnNow();
    if (turn.nearest >= safe) return true;
    const on = standOn(Math.min(TURN_AHEAD, (turn.turned ?? TURN_AHEAD) + TURN_AFTER));
    return !(on >= safe || on > turn.nearest + MORE_ROOM);
  }
  const turn = turnNow();
  const on = standOn(Math.min(TURN_AHEAD, (turn.turned ?? TURN_AHEAD) + TURN_AFTER));
  return on < safe && (turn.nearest >= safe || turn.nearest > on + MORE_ROOM);
}

/** How near a straight track of `length` m on `heading` from where she is passes `point`. */
function passes(ship: ShipState, heading: number, point: Pt, length: number): number {
  const h = (heading * Math.PI) / 180;
  const dx = point.x - ship.x, dy = point.y - ship.y;
  const along = Math.max(0, Math.min(length, dx * Math.sin(h) + dy * Math.cos(h)));
  return Math.hypot(dx - along * Math.sin(h), dy - along * Math.cos(h));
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
  // Going onto the other tack from far off the wind, goAbout wears her: the shorter turn (T46). Within the lane she
  // luffs up on the tack she is on, which is shorter still: the point in the dead angle wants one tack either way.
  if (fetchOn === -side || outOfLane) {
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
