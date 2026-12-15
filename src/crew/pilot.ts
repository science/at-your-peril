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
  /** Cross the line a–b to the side `toward` (+1 left of a→b, −1 right); `clearance` as for a mark (LINE_CLEARANCE if not given). */
  | { kind: "line"; a: Pt; b: Pt; toward: -1 | 1; clearance?: number }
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
  /** The ends of the line last crossed, kept clear while she is still near them (T64). */
  behind?: Pt[];
  /** Near a line's ends, his last judgement of whether to go about, as `judged` is at a mark (T64). */
  endsJudged?: { at: Pt; go: boolean };
}

const LEAD = 60; // degrees round the clearance circle ahead of her
const LINE_MARGIN = 0.2; // aim through the middle 60% of a line
const LINE_END_CLEAR = 50; // m: and never nearer an end than this
const LINE_BEYOND = 185; // m: aim this far short of a line, when coming back to it
const LINE_CARRY = 60; // m: aim this far on past a line, along her approach
const SQUARE_CARRY = 15; // m: beating up to a line, aim this far beyond its middle: her lay line crosses near it
const CLOSE_ABOARD = 3; // clearances from a mark: inside this, beat round it by the way round
const TACK_MARGIN = 0.3; // how much better the other tack must be before he tacks round a mark
const TURN_AHEAD = 240; // s: the longest he looks ahead along a turn close aboard a mark (a wear takes two minutes or more)
const TURN_AFTER = 45; // s: and on along the tack it leaves her on
const JUDGE_EVERY = 15; // m: close aboard a mark, he judges the turn again each time she has gone this far
const MORE_ROOM = 20; // m: with neither way clear of the mark, he changes his choice only for this much more room
const LINE_WITHIN = 15; // degrees: within this of close-hauled, standing on is a straight track
const LINE_SLACK = 30; // m: a straight track this much clearer than he needs wants no closer look (the helm wanders, she makes leeway)
const LINE_LANE = 250; // m: the narrowest lane when working up to a line
const LINE_CLEARANCE = 150; // m: a line's clearance when the course gives none (the buoy courses')
const GUARD_NEAR = 300; // m: within this of a line's end he judges a tack by where it carries her
const CROSS_SLACK = 15; // m: kept in hand from the room a crossing of a line's middle leaves at its ends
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
    delete task.endsJudged;
    if (leg?.kind === "line") task.behind = [leg.a, leg.b];
    if (task.index >= task.legs.length) {
      crew.route = null;
      if (!crew.manoeuvre) keep(crew, { kind: "course", heading: ship.heading });
      events.push({ type: "RouteDone" });
      return events;
    }
  }
  if (!steer || crew.manoeuvre) return events;
  const now = task.legs[task.index]!;
  task.aim = aimFor(now, pos, env, crew.weatherliness.madeGoodTwa);
  if (now.kind === "round" && beatRound(crew, task, ship, env, now, pos, cls)) return events;
  // Working up to a line, keep within its ends rather than standing off across the wind.
  const lane = now.kind === "line" ? Math.max(LINE_LANE, Math.hypot(now.b.x - now.a.x, now.b.y - now.a.y) / 2) : task.lane;
  navigateTo(crew, ship, env, task.aim, lane, cls, endsNear(crew, task, now, pos));
  return events;
}

/**
 * The ends of the line she is working up to, and of the line she has just crossed while she is still near them, for
 * the master to keep clear when he judges a tack by where it carries her (T64). Null when none is within GUARD_NEAR.
 */
function endsNear(crew: CrewState, task: RouteTask, now: RouteLeg, pos: Pt): Ends | null {
  const near = (e: Pt) => Math.hypot(e.x - pos.x, e.y - pos.y) < GUARD_NEAR;
  if (task.behind && !task.behind.some(near)) delete task.behind;
  const points = [...(now.kind === "line" ? [now.a, now.b] : []), ...(task.behind ?? [])];
  if (!points.some(near)) { delete task.endsJudged; return null; }
  const line = now.kind === "line" ? now : { kind: "line" as const, a: points[0]!, b: points[1]!, toward: 1 as const };
  return { points, safe: lineSafe(line, crew.weatherliness.madeGoodTwa), task, slot: "endsJudged" };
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
  if (judged(crew, ship, env, { points: [leg.mark], safe: leg.clearance / 2, task, slot: "judged" }, stand, goodness(-tack) > goodness(tack) + TACK_MARGIN, cls)) {
    crew.manoeuvre = goAbout(ship, crew.helm, cls, env, closeHauledTwa, crew.boat);
    delete task.judged;
  } else keep(crew, stand);
  return true;
}

/** Points to keep clear when he judges a tack, how far, and where his judgement is kept. */
interface Ends { points: Pt[]; safe: number; task: RouteTask; slot: "judged" | "endsJudged" }

/**
 * Whether to go about now, close to points he must keep clear (a mark, a line's ends): `wanted` by his pilotage,
 * unless that would carry her within `safe` of one and the other would not, or would leave her MORE_ROOM more.
 * Standing on close-hauled, her track is a straight line, and he looks along it first: clear by LINE_SLACK more than
 * he needs, there is nothing more to judge.
 */
function judgeTurn(crew: CrewState, ship: ShipState, env: Env, points: Pt[], safe: number, stand: HelmOrder & { kind: "wind" }, wanted: boolean, cls?: ShipClass): boolean {
  if (!cls) return wanted;
  const standHeading = env.wind.dir - stand.twa;
  if (!wanted && Math.abs(norm180(ship.heading - standHeading)) < LINE_WITHIN
    && Math.min(...points.map((e) => passes(ship, standHeading, e, Math.max(ship.u, 1) * TURN_AHEAD))) > safe + LINE_SLACK) return false;
  const { closeHauledTwa } = crew.weatherliness;
  const turnNow = () => lookAhead(ship, crew.helm, cls, env, { kind: "manoeuvre", begin: (s, h) => goAbout(s, h, cls, env, closeHauledTwa, crew.boat) }, points, TURN_AHEAD, TURN_AFTER);
  const standOn = (seconds: number) => lookAhead(ship, crew.helm, cls, env, { kind: "order", order: stand }, points, seconds).nearest;
  if (wanted) {
    const turn = turnNow();
    if (turn.nearest >= safe) return true;
    const on = standOn(Math.min(TURN_AHEAD, (turn.turned ?? TURN_AHEAD) + TURN_AFTER));
    return !(on >= safe || on > turn.nearest + MORE_ROOM);
  }
  if (process.env.NO_SOONER && points.length > 1) return false;
  const turn = turnNow();
  const on = standOn(Math.min(TURN_AHEAD, (turn.turned ?? TURN_AHEAD) + TURN_AFTER));
  return on < safe && (turn.nearest >= safe || turn.nearest > on + MORE_ROOM);
}

/** `judgeTurn`, kept until she has gone JUDGE_EVERY metres. */
function judged(crew: CrewState, ship: ShipState, env: Env, ends: Ends, stand: HelmOrder & { kind: "wind" }, wanted: boolean, cls?: ShipClass): boolean {
  const pos = { x: ship.x, y: ship.y }, j = ends.task[ends.slot];
  if (j && Math.hypot(pos.x - j.at.x, pos.y - j.at.y) < JUDGE_EVERY) return j.go;
  const go = judgeTurn(crew, ship, env, ends.points, ends.safe, stand, wanted, cls);
  ends.task[ends.slot] = { at: pos, go };
  return go;
}

/** How near the straight track from `p` to `q` passes `e`. */
function segment(p: Pt, q: Pt, e: Pt): number {
  const dx = q.x - p.x, dy = q.y - p.y, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((e.x - p.x) * dx + (e.y - p.y) * dy) / l2));
  return Math.hypot(e.x - p.x - t * dx, e.y - p.y - t * dy);
}

/** How near a straight track of `length` m on `heading` from where she is passes `point`. */
function passes(ship: ShipState, heading: number, point: Pt, length: number): number {
  const h = (heading * Math.PI) / 180;
  const dx = point.x - ship.x, dy = point.y - ship.y;
  const along = Math.max(0, Math.min(length, dx * Math.sin(h) + dy * Math.cos(h)));
  return Math.hypot(dx - along * Math.sin(h), dy - along * Math.cos(h));
}

/**
 * How close to either end of a line she may come (T64): half its clearance, as at a mark, but no more than a
 * crossing of its middle at her made-good angle leaves at the ends, less CROSS_SLACK. Beating up to a line square to
 * the wind, a frigate's track over the ground (her heading and her leeway) meets it at some 17 degrees, so the
 * middle of a gate 240 m wide passes each end at about 37 m.
 */
export function lineSafe(leg: Extract<RouteLeg, { kind: "line" }>, madeGoodTwa: number, len = Math.hypot(leg.b.x - leg.a.x, leg.b.y - leg.a.y)): number {
  const half = (leg.clearance ?? LINE_CLEARANCE) / 2;
  return Math.max(0, Math.min(half, (len / 2) * Math.cos((madeGoodTwa * Math.PI) / 180) - CROSS_SLACK));
}

function aimFor(leg: RouteLeg, pos: Pt, env?: Env, madeGoodTwa?: number): Pt {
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
      const raw = ((pos.x - leg.a.x) * dx + (pos.y - leg.a.y) * dy) / (len * len);
      const safe = lineSafe(leg, madeGoodTwa ?? 90, len);
      const m = Math.min(0.5, Math.max(LINE_MARGIN, LINE_END_CLEAR / len)); // a narrow gate: near its middle
      const f = Math.max(m, Math.min(1 - m, raw));
      const p = { x: leg.a.x + f * dx, y: leg.a.y + f * dy };
      if (sideOf(leg.a, leg.b, pos) === leg.toward) {
        // Beyond the line without having crossed it between its ends: back to a cable short of it. Out beyond an end,
        // she comes back square across the line's extension, keeping that end clear, rather than steering past it for
        // a point on the line (T64).
        const nx = (-dy / len) * -leg.toward, ny = (dx / len) * -leg.toward;
        const g = raw < 0 ? Math.min(raw, -safe / len) : raw > 1 ? Math.max(raw, 1 + safe / len) : f;
        return { x: leg.a.x + g * dx + nx * LINE_BEYOND, y: leg.a.y + g * dy + ny * LINE_BEYOND };
      }
      // A line to windward, beaten up to, is crossed at a slant (some 17 degrees over the ground to a line square to
      // the wind): coming at a point near one end she would pass that end close aboard first. So she beats up to a
      // point just beyond its middle, and her lay line to it crosses the line near the middle (T64).
      const mid = { x: leg.a.x + dx / 2, y: leg.a.y + dy / 2 };
      if (env && madeGoodTwa !== undefined && Math.abs(norm180(env.wind.dir - bearingTo(pos, mid))) < madeGoodTwa) {
        return { x: mid.x - (dy / len) * leg.toward * SQUARE_CARRY, y: mid.y + (dx / len) * leg.toward * SQUARE_CARRY };
      }
      // Coming at the line at a slant, she crosses it far enough in from the end she comes from to pass that end at
      // the safe distance (T64): the slant's sine of that far.
      const sin = Math.abs(((p.x - pos.x) * dy - (p.y - pos.y) * dx) / (len * (Math.hypot(p.x - pos.x, p.y - pos.y) || 1)));
      const fromEnd = Math.min(0.5, Math.max(m, safe / Math.max(sin, 0.1) / len));
      const q = Math.max(fromEnd, Math.min(1 - fromEnd, raw));
      const at = { x: leg.a.x + q * dx, y: leg.a.y + q * dy };
      // Lying on the line's extension, or so near it that the way to that point runs past an end, she first stands
      // off to a cable short of it on her own side, and comes at it square from there (T64).
      const nx = (-dy / len) * leg.toward, ny = (dx / len) * leg.toward;
      if (Math.min(segment(pos, at, leg.a), segment(pos, at, leg.b)) < safe) return { x: at.x - nx * LINE_BEYOND, y: at.y - ny * LINE_BEYOND };
      // Through that point and a little on, along her line of approach: if she can lay it she
      // steers straight through; if not, she beats up to it.
      const d = Math.hypot(at.x - pos.x, at.y - pos.y) || 1;
      return { x: at.x + ((at.x - pos.x) / d) * LINE_CARRY, y: at.y + ((at.y - pos.y) / d) * LINE_CARRY };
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
export function navigateTo(crew: CrewState, ship: ShipState, env: Env, target: Pt, lane: number, cls?: ShipClass, ends?: Ends | null): void {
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
  windward(crew, ship, env, target, lane, cls, ends);
}

/**
 * Work up to a point in the dead angle: full and by; tack on the lay line (the point can be
 * fetched on the other tack, by the made-good angle) or when she has stood too far across the
 * wind from it (a lane either side of the wind's line through it).
 */
export function windward(crew: CrewState, ship: ShipState, env: Env, target: Pt, lane: number, cls?: ShipClass, ends?: Ends | null): void {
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
  // Near the ends of a line he judges the tack by where it carries her, standing on or going about sooner (T64).
  const stand = { kind: "wind" as const, twa: side * closeHauledTwa };
  const wanted = fetchOn === -side || outOfLane;
  if (ends ? judged(crew, ship, env, ends, stand, wanted, cls) : wanted) {
    crew.manoeuvre = goAbout(ship, crew.helm, cls, env, closeHauledTwa, crew.boat);
    if (ends) delete ends.task[ends.slot];
    return;
  }
  keep(crew, stand);
}

/** Change the helm order only if it differs (so the helmsman's integral is not reset each step). */
export function keep(crew: CrewState, order: HelmOrder): void {
  if (!sameOrder(crew.helm.order, order)) setHelmOrder(crew.helm, order);
}

const sameOrder = (o: HelmOrder, order: HelmOrder): boolean => o.kind === order.kind && (
  (o.kind === "wind" && order.kind === "wind" && o.twa === order.twa) ||
  (o.kind === "course" && order.kind === "course" && Math.abs(norm180(o.heading - order.heading)) < 2));
