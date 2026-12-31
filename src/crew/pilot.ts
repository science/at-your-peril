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
import * as Maths from "../core/maths.ts";
import { BECALMED } from "../weather/beaufort.ts";
import { norm180 } from "../core/angles.ts";
import { lineCrossing, rayCrossing, type Hand } from "../core/marks.ts";
import { sideOf, type Pt } from "../core/shapes.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import type { Env } from "../sailing/step.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import { setHelmOrder, type HelmOrder } from "./helmsman.ts";
import { lookAhead } from "./look-ahead.ts";
import { goAbout, heaveToCarry, startHeaveTo } from "./manoeuvres.ts";
import type { CrewState } from "./master.ts";
import { bearingTo, headingToMake } from "../core/relative.ts";

export type RouteLeg =
  /** Round a mark on a side, circling it at `clearance`; `ray` is its rounding ray (deg true). */
  | { kind: "round"; mark: Pt; side: Hand; ray: number; clearance: number; /** Crossings of the ray already counted (−1 after a wrong-side pass): he must unwind them first. */ net?: number }
  /** Cross the line a–b to the side `toward` (+1 left of a→b, −1 right). */
  /** `start`: a start line, before which the time is her own, so he may spend way to cross it clear of its ends (T69). */
  | { kind: "line"; a: Pt; b: Pt; toward: -1 | 1; start?: true }
  /**
   * Reach the point, within `arrival`. On a way among shoals (orders/shoal-route.ts) a leg has `from`, its start:
   * a `turning` point is reached also once she is past it, beyond the line square to the leg through it; and with
   * `channel`, beating up to the point she goes about before she stands further than that either side of the leg.
   */
  | { kind: "reach"; point: Pt; arrival: number; from?: Pt; turning?: true; channel?: number }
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
  /**
   * Beating up to a gate or a mark, his last judgement of whether she would fetch it if she went about now, and
   * where she was when he made it (T64).
   */
  laid?: { at: Pt; go: boolean };
  /** Too close short of a line to fetch it clear of its ends, bearing away to come at it again (T64). */
  fallBack?: boolean;
  /** Close short of a start line, luffing to cross it clear of its end (T69). */
  luffing?: boolean;
  /**
   * Beating up to this leg's mark by its lay lines: he goes on judging the tack by where she would really go while
   * the point to windward of it lies within LAY_NEAR of the dead angle (T69).
   */
  beating?: boolean;
}

/**
 * What she beats up to (T64): a point, and the line through it she must reach there (a unit vector along it).
 * For a line facing the wind, its middle, and its ends; for a mark, the point a clearance to windward of it.
 */
interface Beat {
  target: Pt;
  along: Pt;
  /** A line's ends. */
  ends?: [Pt, Pt];
  /** How far past the target, the way she is going along its line, still fetches it (m). */
  tol: number;
  /** How far short of a line she is (m). */
  short?: number;
  /** For a line, the point FALL_BACK short of its middle. */
  back?: Pt;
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
const LINE_LANE = 250; // m: the narrowest lane when working up to a line (one not facing the wind: T64)
const LINE_FACING = 60; // degrees: a line whose far side lies within this of the wind's eye is beaten up to by its middle (T64)
const LAY_NEAR = 15; // degrees: a tack the table's angle puts within this of fetching, he looks at where it would really carry her
const LINE_FAR = 120; // m: a line is fetched within this of its middle, or half its length less this if that is more
const OVERSTAND = 4; // degrees: and he stands on until she would make good this much freer than she needs, against a header on the last board
const END_SAFE = 40; // m: he does not tack where the tack would carry her nearer a line's end than this
const TACK_ROOM = 100; // m: with no board that fetches a line, and no lay line on this board this far short of it, he bears away for room
const FALL_BACK = 250; // m: as far short of the line as that, below its middle
const START_TIGHT = 120; // m: within this of a start line, her board must cross it clear of its ends with OVERSTAND in hand (T69)
const START_LUFF = 6; // degrees: and if it does not, he luffs this much closer than close-hauled to shoot the line clear of the end (T69)
const LAY_STEP = 10; // m: the step along her board in looking for its lay line
const LAY_LOOK = 3000; // m: and how far along it he looks
const LAY_SHORT = 5; // degrees: a board the table's angle puts this near fetching may yet fetch it, by bearing away from close-hauled
const SETTLE = 60; // s: after a tack she settles this long on the new board before he reads her track
const DEFAULT_LANE = 1852 * 0.6;

export function followRoute(crew: CrewState, legs: RouteLeg[], opts: { lane?: number } = {}): void {
  crew.task = null;
  crew.route = { legs, index: 0, net: startNet(legs[0]), prev: null, aim: null, lane: opts.lane ?? DEFAULT_LANE };
}

const startNet = (leg: RouteLeg | undefined) => (leg?.kind === "round" ? leg.net ?? 0 : 0);
const along = (p: Pt, bearing: number, d: number): Pt => ({ x: p.x + d * Maths.sin((bearing * Math.PI) / 180), y: p.y + d * Maths.cos((bearing * Math.PI) / 180) });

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
    else if (leg.kind === "reach") done = Maths.hypot(pos.x - leg.point.x, pos.y - leg.point.y) < leg.arrival || (!!leg.turning && !!leg.from && passed(leg.from, leg.point, pos));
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
    delete task.laid;
    delete task.fallBack;
    delete task.beating;
    delete task.luffing;
    if (task.index >= task.legs.length) {
      crew.route = null;
      if (!crew.manoeuvre) keep(crew, { kind: "course", heading: ship.heading });
      events.push({ type: "RouteDone" });
      return events;
    }
  }
  if (!steer || crew.manoeuvre) return events;
  const now = task.legs[task.index]!;
  // A luff that has carried her across the line's extension outside its ends has failed: she comes back below the line
  // and at it afresh, not pinched along it to the other end (T128: seed 23 luffed past the mark boat's end, then the
  // whole length of the line and out past the pin's, and came back round the pin close aboard).
  if (task.luffing && now.kind === "line" && sideOf(now.a, now.b, pos) === now.toward) delete task.luffing;
  task.aim = aimFor(now, pos);
  if (now.kind === "round" && beatRound(crew, task, ship, env, now, pos, cls)) return events;
  // Working up to a gate or a mark, he beats by its lay lines: he holds his board until she will fetch it on the
  // other tack, by where she really goes, and tacks once; the lane only guards a long leg (T64).
  // No wind (under a knot, she moved by her sweeps or not at all): nothing to beat against, so no beating.
  const beat = env.wind.speed < BECALMED || crew.rowed ? null : beatTarget(now, pos, env, crew.weatherliness.madeGoodTwa, task.beating);
  task.beating = !!beat && now.kind === "round";
  if (beat) {
    task.aim = beat.target;
    // Going to cross a line between its ends, she stands on. Close short of it with no board that fetches it clear
    // of its ends, he bears away for room below its middle and comes at it again.
    // Close short of a start line, a board that crosses it between its ends but clear of them only if the wind holds is
    // not good enough: a header carries her onto the mark boat at its end, and a tack there is a tack beside the boat
    // (T69: the officer of the watch warned of it). He luffs to shoot the line clear of the end, and holds his luff
    // until she is across; the way it costs her before the start is her own. Further out, the puffs swing her crossing
    // too far to judge by, and coming at the line again from below its middle took her minutes and did not serve.
    const tight = now.kind === "line" && !!now.start && beat.short !== undefined && beat.short < START_TIGHT
      && crossesBetween(ship, env, beat, 0) && !crossesBetween(ship, env, beat, LINE_END_CLEAR, OVERSTAND);
    if (tight || task.luffing) {
      task.luffing = true;
      const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
      keep(crew, { kind: "wind", twa: side * (crew.weatherliness.closeHauledTwa - START_LUFF) });
      return events;
    }
    const crossing = crossesBetween(ship, env, beat);
    if (beat.short !== undefined && task.fallBack && beat.short >= FALL_BACK - JUDGE_EVERY) delete task.fallBack;
    if (beat.short !== undefined && !task.fallBack && beat.short < FALL_BACK && !crossesBetween(ship, env, beat, 0)
      && !fetchesOnThisBoard(crew, ship, env, beat) && !laid(crew, task, ship, env, beat, cls)
      && layShort(crew, ship, env, beat) < TACK_ROOM) task.fallBack = true;
    if (task.fallBack && beat.back) {
      task.aim = beat.back;
      navigateTo(crew, ship, env, beat.back, task.lane, cls);
      return events;
    }
    windward(crew, ship, env, beat.target, crossing ? Infinity : task.lane, cls, () => !crossing && laid(crew, task, ship, env, beat, cls));
    return events;
  }
  delete task.laid;
  // Beating up a channel among shoals, he goes about at its edge on either board (CS8).
  if (now.kind === "reach" && now.channel !== undefined && now.from && outOfChannel(crew, ship, env, now.from, now.point, now.channel)) {
    crew.manoeuvre = goAbout(ship, crew.helm, cls, env, crew.weatherliness.closeHauledTwa, crew.boat);
    return events;
  }
  // Working up to a line, keep within its ends rather than standing off across the wind. Beyond the channel's edge and
  // standing back into it, she stands on: the open water's lane would put her about again at once, on the spot.
  const back = now.kind === "reach" && now.channel !== undefined && now.from ? besideLeg(ship, now.from, now.point) : null;
  const lane = now.kind === "line" ? Math.max(LINE_LANE, Maths.hypot(now.b.x - now.a.x, now.b.y - now.a.y) / 2) : back && back.across * back.going < 0 ? Infinity : task.lane;
  navigateTo(crew, ship, env, task.aim, lane, cls);
  return events;
}

/** Whether she is past `to` on the leg from `from`: beyond the line square to the leg through it. */
function passed(from: Pt, to: Pt, pos: Pt): boolean {
  return (pos.x - to.x) * (to.x - from.x) + (pos.y - to.y) * (to.y - from.y) > 0;
}

/**
 * Beating up the leg `from`–`to` (the point in the dead angle), she stands further than `channel` to one side of it
 * and her board takes her further still: time to go about.
 */
function outOfChannel(crew: CrewState, ship: ShipState, env: Env, from: Pt, to: Pt, channel: number): boolean {
  if (Math.abs(norm180(env.wind.dir - bearingTo(ship, to))) >= crew.weatherliness.madeGoodTwa) return false;
  const { across, going } = besideLeg(ship, from, to);
  return Math.abs(across) > channel && Math.sign(going) === Math.sign(across);
}

/** How far she lies to the left of the leg `from`–`to` (m), and how much of her heading takes her to the left of it (-1 to 1). */
function besideLeg(ship: ShipState, from: Pt, to: Pt): { across: number; going: number } {
  const dx = to.x - from.x, dy = to.y - from.y, len = Maths.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, h = (ship.heading * Math.PI) / 180;
  return { across: (ship.x - from.x) * nx + (ship.y - from.y) * ny, going: Maths.sin(h) * nx + Maths.cos(h) * ny };
}

/**
 * Heave to now, and she stops at the point: it lies on her track (within `within` either side)
 * no further ahead than the way she will carry. Heaving to when she reaches it would carry her a
 * cable or more past.
 */
function stopsAt(ship: ShipState, leg: Extract<RouteLeg, { kind: "heave-to" }>, env: Env): boolean {
  const h = (ship.heading * Math.PI) / 180;
  const dx = leg.point.x - ship.x, dy = leg.point.y - ship.y;
  const ahead = dx * Maths.sin(h) + dy * Maths.cos(h), abeam = dx * Maths.cos(h) - dy * Maths.sin(h);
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
  const d = Maths.hypot(pos.x - leg.mark.x, pos.y - leg.mark.y);
  const { closeHauledTwa, madeGoodTwa } = crew.weatherliness;
  const way = leg.side === "larboard" ? -1 : 1; // anticlockwise (bearings from the mark falling) or clockwise
  const want = bearingTo(leg.mark, pos) + way * 90;
  if (d > CLOSE_ABOARD * leg.clearance || Math.abs(norm180(env.wind.dir - want)) >= madeGoodTwa) {
    delete task.judged;
    return false;
  }
  const tack = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1; // +1: the wind on her starboard side
  const goodness = (t: number) => Maths.cos(((env.wind.dir - t * closeHauledTwa - want) * Math.PI) / 180);
  const stand = { kind: "wind" as const, twa: tack * closeHauledTwa };
  const j = task.judged;
  if (!j || Maths.hypot(pos.x - j.at.x, pos.y - j.at.y) >= JUDGE_EVERY) {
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
  const along = Math.max(0, Math.min(length, dx * Maths.sin(h) + dy * Maths.cos(h)));
  return Maths.hypot(dx - along * Maths.sin(h), dy - along * Maths.cos(h));
}

/**
 * What she beats up to on this leg, if it lies to windward (T64): a line facing the wind (its far side within
 * LINE_FACING of the wind's eye), while she is short of it, by its middle; a mark by the point a clearance to
 * windward of it, while the mark lies in the dead angle and she is more than CLOSE_ABOARD clearances off. Null when
 * she is not beating up to the leg's end.
 */
function beatTarget(leg: RouteLeg, pos: Pt, env: Env, madeGoodTwa: number, beating = false): Beat | null {
  const up = (env.wind.dir * Math.PI) / 180;
  if (leg.kind === "line") {
    if (sideOf(leg.a, leg.b, pos) === leg.toward) return null;
    const dx = leg.b.x - leg.a.x, dy = leg.b.y - leg.a.y, len = Maths.hypot(dx, dy);
    const facing = (leg.toward * (-dy * Maths.sin(up) + dx * Maths.cos(up))) / len; // the far side's normal toward the wind
    if (facing < Maths.cos((LINE_FACING * Math.PI) / 180)) return null;
    const middle = { x: (leg.a.x + leg.b.x) / 2, y: (leg.a.y + leg.b.y) / 2 };
    const short = Math.abs(((pos.x - leg.a.x) * dy - (pos.y - leg.a.y) * dx) / len);
    const back = { x: middle.x + (dy / len) * leg.toward * FALL_BACK, y: middle.y - (dx / len) * leg.toward * FALL_BACK };
    return { target: middle, along: { x: dx / len, y: dy / len }, ends: [leg.a, leg.b], tol: Math.max(0, len / 2 - LINE_FAR), short, back };
  }
  if (leg.kind === "round") return markBeat(leg.mark, leg.clearance, pos, env, madeGoodTwa, beating);
  return null;
}

/**
 * A mark beaten up to by the point a clearance to windward of it: out of the reach of the rounding close aboard
 * (beatRound and the circle about the mark), while the mark itself lies in the dead angle; once `beating`, while
 * that point lies within LAY_NEAR of it (T69). A mark she can lie, as
 * the narrows' buoys, is reached, not beaten to (with 10 degrees more, the narrows' par took 2 h 40 min).
 */
function markBeat(mark: Pt, clearance: number, pos: Pt, env: Env, madeGoodTwa: number, beating = false): Beat | null {
  const up = (env.wind.dir * Math.PI) / 180, square = { x: Maths.cos(up), y: -Maths.sin(up) };
  if (Maths.hypot(pos.x - mark.x, pos.y - mark.y) <= CLOSE_ABOARD * clearance) return null;
  const target = along(mark, env.wind.dir, clearance);
  // Already beating up to it, he judges the lay line himself (laid) until the point to windward of it is well out of
  // the dead angle: the mark comes out of it first, and at the table's lay line a puff took her to plain steering for
  // the mark, which tacked by the table and brought her up below it, on the wrong hand (T69: seed 4).
  if (beating ? Math.abs(norm180(env.wind.dir - bearingTo(pos, target))) >= madeGoodTwa + LAY_NEAR
    : Math.abs(norm180(env.wind.dir - bearingTo(pos, mark))) >= madeGoodTwa) return null;
  return { target, along: square, tol: 0 };
}

/**
 * Would she fetch the target on the other tack if she went about now? Near the table's lay line he looks ahead
 * along the tack and the board it leaves her on (`lookAhead`), and reads where she settles and the track she
 * makes good there: her leeway and the ground the tack loses are in it, not the table's angle alone. Kept until
 * she has gone JUDGE_EVERY metres.
 */
function laid(crew: CrewState, task: RouteTask, ship: ShipState, env: Env, beat: Beat, cls?: ShipClass): boolean {
  const { closeHauledTwa, madeGoodTwa } = crew.weatherliness;
  // The other tack by the table: the track she would make good from here, were the tack free.
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  const pos = { x: ship.x, y: ship.y };
  const table = env.wind.dir + side * madeGoodTwa;
  if (!fetches(pos, table, beat, env, -LAY_NEAR)) return false;
  if (!cls) return fetches(pos, table, beat, env);
  const j = task.laid;
  if (j && Maths.hypot(pos.x - j.at.x, pos.y - j.at.y) < JUDGE_EVERY) return j.go;
  const after = lookAhead(ship, crew.helm, cls, env, { kind: "manoeuvre", begin: (s, h) => goAbout(s, h, cls, env, closeHauledTwa, crew.boat) }, beat.ends ?? beat.target, TURN_AHEAD, SETTLE);
  const go = (after.turned === undefined ? fetches(pos, table, beat, env) : fetches(after.at, after.track, beat, env)) && (!beat.ends || after.nearest >= END_SAFE);
  task.laid = { at: pos, go };
  return go;
}

/**
 * Standing on along the board she is on, by the table's angle, how far short of the beat's line she will be where a
 * tack would fetch it (Infinity if it never will, or not before she reaches the line).
 */
function layShort(crew: CrewState, ship: ShipState, env: Env, beat: Beat): number {
  if (!beat.ends) return Infinity;
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1, mg = crew.weatherliness.madeGoodTwa;
  const on = ((env.wind.dir - side * mg) * Math.PI) / 180, other = env.wind.dir + side * mg;
  const [a, b] = beat.ends, len = Maths.hypot(b.x - a.x, b.y - a.y);
  const shortOf = (p: Pt) => ((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / len;
  const here = Math.sign(shortOf(ship));
  for (let d = 0; d <= LAY_LOOK; d += LAY_STEP) {
    const p = { x: ship.x + d * Maths.sin(on), y: ship.y + d * Maths.cos(on) };
    if (Math.sign(shortOf(p)) !== here) return Infinity;
    if (fetches(p, other, beat, env)) return Math.abs(shortOf(p));
  }
  return Infinity;
}

/** Whether the board she is on fetches the beat's target, by the table's angle, or misses it by less than LAY_SHORT. */
function fetchesOnThisBoard(crew: CrewState, ship: ShipState, env: Env, beat: Beat): boolean {
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  return fetches({ x: ship.x, y: ship.y }, env.wind.dir - side * crew.weatherliness.madeGoodTwa, beat, env, -OVERSTAND - LAY_SHORT);
}

/**
 * Whether she will cross the beat's line between its ends as she is going (`clear` inside either end): then there is
 * nothing to tack for, though its middle may lie on her other hand. `headed`: so many degrees of header allowed for,
 * her track turned that much off the wind (T69).
 */
function crossesBetween(ship: ShipState, env: Env, beat: Beat, clear = LINE_END_CLEAR, headed = 0): boolean {
  if (!beat.ends) return false;
  const g = groundVelocity(ship, env.current);
  const speed = Maths.hypot(g.east, g.north);
  if (speed < 0.1) return false;
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  const turn = (-side * headed * Math.PI) / 180, c = Maths.cos(turn), sn = Maths.sin(turn);
  // A compass turn of `turn` (clockwise positive) of the track (east, north).
  const [a, b] = beat.ends, d = { x: (g.east * c + g.north * sn) / speed, y: (g.north * c - g.east * sn) / speed };
  const ex = b.x - a.x, ey = b.y - a.y, len = Maths.hypot(ex, ey);
  const den = d.x * ey - d.y * ex;
  if (Math.abs(den) < 1e-6) return false;
  const rx = a.x - ship.x, ry = a.y - ship.y;
  const t = (rx * ey - ry * ex) / den, u = (rx * d.y - ry * d.x) / den;
  return t >= 0 && u * len >= clear && (1 - u) * len >= clear;
}

/**
 * Whether a track from `at` on `track` (deg true) fetches the beat's target with OVERSTAND degrees in hand (and
 * `slack` more): the point she must reach (the target, or as far past it along its line as `tol` allows, the way
 * she is going) lies that much further off the wind than her track. A line already behind her is fetched.
 */
function fetches(at: Pt, track: number, beat: Beat, env: Env, slack = 0): boolean {
  const h = (track * Math.PI) / 180, d = { x: Maths.sin(h), y: Maths.cos(h) };
  const a = d.x * beat.along.x + d.y * beat.along.y >= 0 ? beat.along : { x: -beat.along.x, y: -beat.along.y };
  const cross = (p: Pt, q: Pt) => p.x * q.y - p.y * q.x;
  const dxa = cross(d, a);
  if (Math.abs(dxa) < 1e-6) return false;
  const r = { x: beat.target.x - at.x, y: beat.target.y - at.y };
  if (cross(r, a) / dxa < 0) return true;
  const p = { x: beat.target.x + a.x * beat.tol, y: beat.target.y + a.y * beat.tol };
  const need = norm180(env.wind.dir - bearingTo(at, p)), made = norm180(env.wind.dir - track);
  return Math.sign(need) === Math.sign(made) && Math.abs(need) >= Math.abs(made) + OVERSTAND + slack;
}

/**
 * Beating up to a mark, whether she is short of its lay line (T64): the mark lies in the dead angle, she is more than
 * CLOSE_ABOARD clearances off, and the other tack would not yet fetch the point a clearance to windward of it. Then
 * she can hold her board and tack for it later; past the lay line, or close aboard, she cannot.
 */
export function shortOfLayLine(crew: CrewState, ship: ShipState, env: Env, mark: Pt, clearance: number): boolean {
  const beat = markBeat(mark, clearance, { x: ship.x, y: ship.y }, env, crew.weatherliness.madeGoodTwa);
  if (!beat) return false;
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  return !fetches({ x: ship.x, y: ship.y }, env.wind.dir + side * crew.weatherliness.madeGoodTwa, beat, env);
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
      const dx = leg.b.x - leg.a.x, dy = leg.b.y - leg.a.y, len = Maths.hypot(dx, dy);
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
      const d = Maths.hypot(p.x - pos.x, p.y - pos.y) || 1;
      return { x: p.x + ((p.x - pos.x) / d) * LINE_CARRY, y: p.y + ((p.y - pos.y) / d) * LINE_CARRY };
    }
    case "reach":
    case "heave-to": return leg.point;
  }
}

/** Laying a course off across a stream, he reckons on this way at least (m/s, two knots): gathering way she will soon have it. ESTIMATE. */
const LAYS_AT = 1.03;

/**
 * Steer for a point: straight for it if she can lie the course (tacking first if the shortest
 * turn would take her through the wind; turning through the stern is left to the helm and the
 * yards), or beat up to it.
 */
export function navigateTo(crew: CrewState, ship: ShipState, env: Env, target: Pt, lane: number, cls?: ShipClass): void {
  // Knowing of a stream, he lays his course off up into it, at the way she has or a little to come (T224).
  const straight = bearingTo(ship, target), bearing = crew.allowFor ? headingToMake(straight, Math.max(ship.u, LAYS_AT), crew.allowFor) : straight;
  // No wind (under a knot): straight for it, her sweeps' work if she has them out; there is no wind's eye to work up to.
  if (env.wind.speed < BECALMED || crew.rowed) { keep(crew, { kind: "course", heading: bearing }); return; }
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
 * wind from it (a lane either side of the wind's line through it). Given `laid`, his own judgement
 * of whether she would fetch it on the other tack (T64), he tacks by that and not by the table.
 */
export function windward(crew: CrewState, ship: ShipState, env: Env, target: Pt, lane: number, cls?: ShipClass, laid?: () => boolean): void {
  const { closeHauledTwa, madeGoodTwa } = crew.weatherliness;
  const bearing = bearingTo(ship, target);
  const dist = Maths.hypot(target.x - ship.x, target.y - ship.y);
  const markTwa = norm180(env.wind.dir - bearing);
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  const fetchOn = Math.abs(markTwa) >= madeGoodTwa ? Math.sign(markTwa) : 0;
  if (fetchOn === side) {
    keep(crew, { kind: "course", heading: bearing });
    return;
  }
  const standingAway = markTwa * side < 0;
  const outOfLane = standingAway && dist * Maths.sin((Math.abs(markTwa) * Math.PI) / 180) > lane;
  // Going onto the other tack from far off the wind, goAbout wears her: the shorter turn (T46). Within the lane she
  // luffs up on the tack she is on, which is shorter still: the point in the dead angle wants one tack either way.
  // Given his own judgement of the lay line (T64), he tacks by that and not by the table's angle.
  if ((laid && standingAway ? laid() : fetchOn === -side) || outOfLane) {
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
