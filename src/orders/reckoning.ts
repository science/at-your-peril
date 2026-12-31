/**
 * The officers' reckoning (docs/design/first-lieutenant.md): what an officer expects to happen if
 * no new order is given.
 *
 * - `runAhead` sails a copy of the world forward under the orders in force. With the world's own
 *   random stream it is the true future, gust for gust (the god view's ghost). The world is never
 *   touched either way.
 * - `reckon` is the officer's version: the copy gets its own random stream, seeded from the world's
 *   state and the game time without drawing from it. He knows his own ship exactly, the marks and
 *   the mean wind, but not the real gusts, so his forecast can be wrong; yet the same moment of the
 *   same game always gives the same reckoning, so replays stay exact. The officers are off in the
 *   copy: no forecasts inside forecasts, no questions asked of nobody. Nor is any gun worked in it
 *   (`World.sailedOnly`): he reckons where she will go, not how the fight will go.
 * - `closestApproaches` is dead reckoning: her present course and speed over the ground projected
 *   in a straight line against each object, and a vessel's own course and speed against hers.
 *   Nearly free, so it can run every few seconds.
 */
import * as Maths from "../core/maths.ts";
import { Rng } from "../core/rng.ts";
import { nearestOnSegment } from "../core/shapes.ts";
import { footprintSegment, type SeaObject } from "../objects/objects.ts";
import { cloneWorld, DT, stepWorld, type GameEvent, type Vessel, type World, ours } from "./world.ts";
import { closestApproach } from "../core/relative.ts";
import { KNOT } from "../core/units.ts";
import type { ShipState } from "../ship/types.ts";
import { velocityOf } from "../objects/motion.ts";
import { reckonedPlace } from "../crew/watch.ts";
import { knownOf } from "./known.ts";

export interface TrackPoint { t: number; x: number; y: number; heading: number }

export interface Forecast {
  /** When it was made, and how far ahead it runs (s). */
  at: number;
  seconds: number;
  /** Her pose every 2 s of game time, and at the end. */
  track: TrackPoint[];
  /** What would happen (events of significance 1 and up), with the game time of each. */
  events: GameEvent[];
  /**
   * How close her track (midships) comes to each object's footprint (m), and when. A touch in his
   * forecast is no more certain than a near miss, since the gusts are his guess: officers judge
   * danger on the closest approach, against a clearance.
   */
  closest: { object: string; distance: number; t: number }[];
}

const EVERY = 4; // steps: a track point every 2 s

/**
 * The copy of the world a forecast sails ahead. The officer's (`own`) has his own random stream, works no guns, and
 * holds the other vessels as our watch knows them (`byTheWatch`); the god view's (`world`) is the world itself.
 */
export function forecastCopy(world: World, opts: { stream: "world" | "own" }): World {
  const w = cloneWorld(world);
  if (opts.stream === "own") { w.rng = new Rng(reckoningSeed(world)); w.sailedOnly = true; byTheWatch(world, w); }
  w.officers.enabled = false;
  w.forecast = true;
  return w;
}

/** So far off that nothing he reckons comes near her (m): a vessel our people have never seen. */
const UNSEEN_OFF = 1e7;

/**
 * The other vessels in the copy `w` as our watch knows them (first-lieutenant.md, "By what the watch knows"):
 *
 * - **With a figure:** where the watch reckons she is now, standing on at his figure for her course and speed.
 * - **In sight, no figure yet:** where she is seen, standing on at the book's last figure for her if it has one,
 *   else lying where she is.
 * - **Lost to sight:** where she was last seen, carried on by the last figure for her (she is taken to have stood
 *   on), or lying there with none.
 * - **Never seen:** far off, out of his reckoning.
 *
 * Her heading and way are set to the motion so that what reads them (her aspect, her course over the ground)
 * agrees; nothing aboard her is worked (`World.watched`).
 */
function byTheWatch(world: World, w: World): void {
  const me = ours(world), watch = me.crew.watch;
  w.watched = {};
  for (const v of w.ships.slice(1)) {
    const r = watch.on[v.id], k = knownOf(me, v.id);
    const figure = k?.figure ? { east: Maths.sin((k.figure.course * Math.PI) / 180) * k.figure.speedKn * KNOT, north: Maths.cos((k.figure.course * Math.PI) / 180) * k.figure.speedKn * KNOT } : { east: 0, north: 0 };
    let at: { x: number; y: number }, go: { east: number; north: number };
    if (r?.est.ready) { at = reckonedPlace(r, watch.t); go = { east: r.est.east!, north: r.est.north! }; }
    else if (k && (k.deck || k.masthead)) { at = { x: v.ship.x, y: v.ship.y }; go = figure; }
    else if (k) { const dt = world.t - k.last.t; at = { x: k.last.x + figure.east * dt, y: k.last.y + figure.north * dt }; go = figure; }
    else { at = { x: me.ship.x + UNSEEN_OFF, y: me.ship.y }; go = { east: 0, north: 0 }; }
    w.watched[v.id] = go;
    const through = { east: go.east - world.current.east, north: go.north - world.current.north };
    const way = Maths.hypot(through.east, through.north);
    Object.assign(v.ship, { x: at.x, y: at.y, u: way, v: 0, r: 0 });
    if (way > 0.2) v.ship.heading = (Maths.atan2(through.east, through.north) * 180 / Math.PI + 360) % 360;
  }
}

export function runAhead(world: World, seconds: number, opts: { stream: "world" | "own" }): Forecast {
  const w = forecastCopy(world, opts);
  const track: TrackPoint[] = [];
  const events: GameEvent[] = [];
  // Where each object is at each track point: a vessel under way moves on in the copy, as the ship does.
  const where: Where = [positionsOf(w)];
  const steps = Math.round(seconds / DT);
  for (let i = 1; i <= steps; i++) {
    for (const e of stepWorld(w)) if (e.significance > 0) events.push(e);
    if (i % EVERY === 0 || i === steps) {
      track.push({ t: w.t, x: ours(w).ship.x, y: ours(w).ship.y, heading: ours(w).ship.heading });
      where.push(positionsOf(w));
    }
  }
  return { at: world.t, seconds, track, events, closest: closestAlong(world, track, where) };
}

/** Each object's position by id, at one moment of the forecast. */
type Where = Map<string, { x: number; y: number }>[];
const positionsOf = (w: World) => new Map(w.objects.map((o) => [o.id, { x: o.x, y: o.y }]));

/**
 * Each object's closest approach to the track, nearest first. Between two track points the ship
 * and the object each move in a straight line, so the gap between them is measured at the same
 * moment all along, however fast they cross. Where the track would touch the object, the time
 * given is the first touch.
 */
function closestAlong(world: World, track: TrackPoint[], where: Where): Forecast["closest"] {
  const out: Forecast["closest"] = [];
  const pts = [{ t: world.t, x: ours(world).ship.x, y: ours(world).ship.y }, ...track];
  const origin = { x: 0, y: 0 };
  for (const o of world.objects) {
    const reach = reachOf(o);
    let best = { distance: Infinity, t: world.t };
    let touch: number | null = null;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!, b = pts[i]!, oa = where[i - 1]?.get(o.id), ob = where[i]?.get(o.id);
      if (!oa || !ob) continue;
      // The ship seen from the object: a straight line from ra to rb over the interval.
      const ra = { x: a.x - oa.x, y: a.y - oa.y }, rb = { x: b.x - ob.x, y: b.y - ob.y };
      const n = nearestOnSegment(origin, ra, rb);
      const d = Maths.hypot(n.x, n.y);
      const len = Maths.hypot(rb.x - ra.x, rb.y - ra.y);
      const f = len > 0 ? Maths.hypot(n.x - ra.x, n.y - ra.y) / len : 0;
      if (d < best.distance) best = { distance: d, t: a.t + f * (b.t - a.t) };
      if (touch === null && d <= reach) touch = a.t + entering(ra, rb, reach) * (b.t - a.t);
    }
    out.push({ object: o.id, distance: Math.max(0, best.distance - reach), t: touch ?? best.t });
  }
  return out.sort((p, q) => p.distance - q.distance);
}

/** The fraction of the way from ra to rb at which the line first comes within `r` of the origin (0 if it starts inside). */
function entering(ra: { x: number; y: number }, rb: { x: number; y: number }, r: number): number {
  const dx = rb.x - ra.x, dy = rb.y - ra.y;
  const A = dx * dx + dy * dy, B = 2 * (ra.x * dx + ra.y * dy), C = ra.x * ra.x + ra.y * ra.y - r * r;
  if (C <= 0 || A === 0) return 0;
  const disc = Math.max(0, B * B - 4 * A * C);
  return Math.min(1, Math.max(0, (-B - Math.sqrt(disc)) / (2 * A)));
}

/** How far the footprint reaches from the object's position (m). */
function reachOf(o: SeaObject): number {
  const [a, b] = footprintSegment(o);
  return o.footprint.radius + Maths.hypot(b.x - a.x, b.y - a.y) / 2;
}

/** The officer's forecast: on his own random stream, not the world's. */
export function reckon(world: World, seconds: number): Forecast {
  return runAhead(world, seconds, { stream: "own" });
}

/** A seed from the world's random state and the game time, read without drawing. */
export function reckoningSeed(world: World): number {
  let h = 0x811c9dc5 ^ Math.round(world.t / DT);
  for (const word of world.rng.getState()) h = Math.imul(h ^ word, 0x01000193) >>> 0;
  return h >>> 0;
}

/**
 * How long (s) until the ship comes within `r` of the object, moving at (rx, ry) relative to it from
 * (dx, dy) short of it: 0 if she is within it already.
 */
function timeToRange(rel: { dx: number; dy: number; rx: number; ry: number }, r: number): number {
  const { dx, dy, rx, ry } = rel;
  const a = rx * rx + ry * ry, b = -2 * (dx * rx + dy * ry), c = dx * dx + dy * dy - r * r;
  return c <= 0 ? 0 : Math.max(0, (-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a));
}

/**
 * How fast the ship closes the object straight toward it (knots) when she comes within `r` of it,
 * moving at (rx, ry) relative to it from (dx, dy) short of it: the rate the gap falls as they meet.
 */
function closingAtTouch(rel: { dx: number; dy: number; rx: number; ry: number }, r: number): number {
  const { dx, dy, rx, ry } = rel;
  const t = timeToRange(rel, r);
  // The ship seen from the object at that moment, and the rate she closes it.
  const px = -dx + rx * t, py = -dy + ry * t, d = Maths.hypot(px, py) || 1;
  return Math.max(0, -(px * rx + py * ry) / d) / KNOT;
}

export interface Approach {
  object: string;
  /** How close her track (midships) passes the object's footprint (m), and in how long (s): or, `byTouch`, how long until the hulls meet. */
  distance: number;
  inSeconds: number;
  /** Whether her hull would touch it on this course: the track passes inside her half-beam. */
  touches: boolean;
  /** If she touches: how fast the two close as they meet, straight toward each other (knots). */
  closingKn?: number;
}

/** A little more than her half-beam: a pass this close is a touch, for an officer judging by eye. */
const TOUCH_MARGIN = 2; // m

/** A ship's velocity over the ground (m/s east and north): surge along her heading, sway to starboard, and the current. */
export function overGround(ship: ShipState, current: { east: number; north: number }): { east: number; north: number } {
  const h = (ship.heading * Math.PI) / 180;
  return {
    east: ship.u * Maths.sin(h) + ship.v * Maths.cos(h) + current.east,
    north: ship.u * Maths.cos(h) - ship.v * Maths.sin(h) + current.north,
  };
}

/**
 * Dead reckoning: every object she is closing, by her course and speed over the ground, and every
 * vessel or other ship closing her, by both their courses and speeds; nearest in time first.
 *
 * `byTouch`: a vessel she would touch is timed by when the two hulls first meet (their centres within
 * both half-lengths), not by when the centres pass closest. Overtaking a vessel slowly, the bow meets
 * her stern minutes before the centres would pass (tickets.md, T23: the Deux Frères run down unwarned).
 */
export function closestApproaches(world: World, horizon = 600, from: Vessel = ours(world), o: { byTouch?: boolean } = {}): Approach[] {
  const { ship, cls } = from, { current } = world;
  const g = overGround(ship, current), vx = g.east, vy = g.north;
  const out: Approach[] = [];
  // Other ships move too: what counts is how the two close, whether or not she has way on herself.
  for (const v of world.ships) {
    if (v === from) continue;
    const other = overGround(v.ship, current);
    const cpa = closestApproach({ x: ship.x, y: ship.y, east: vx, north: vy }, { x: v.ship.x, y: v.ship.y, east: other.east, north: other.north });
    if (cpa.t <= 0) continue;
    const distance = Math.max(0, cpa.distance - v.cls.hull.lwl / 2);
    const touches = distance < cls.hull.beam / 2 + TOUCH_MARGIN;
    const rel = { dx: v.ship.x - ship.x, dy: v.ship.y - ship.y, rx: vx - other.east, ry: vy - other.north };
    const when = o.byTouch && touches ? timeToRange(rel, v.cls.hull.lwl / 2 + cls.hull.lwl / 2) : cpa.t;
    if (when > horizon) continue;
    out.push({ object: v.id, distance, inSeconds: when, touches, ...(touches ? { closingKn: closingAtTouch(rel, v.cls.hull.lwl / 2 + cls.hull.beam / 2 + TOUCH_MARGIN) } : {}) });
  }
  for (const o of world.objects) {
    // A vessel lashed alongside moves with her; one under way has her own course and speed, and the same current.
    if (o.motion?.state === "lashed") continue;
    const ov = o.motion?.state === "under way" ? velocityOf(o) : null;
    const rx = vx - (ov ? ov.east + current.east : 0), ry = vy - (ov ? ov.north + current.north : 0);
    const speed2 = rx * rx + ry * ry;
    if (speed2 < 0.01) continue;
    const dx = o.x - ship.x, dy = o.y - ship.y;
    const tcpa = (dx * rx + dy * ry) / speed2;
    if (tcpa <= 0 || tcpa > horizon) continue;
    const miss = Maths.hypot(dx - rx * tcpa, dy - ry * tcpa);
    const distance = Math.max(0, miss - reachOf(o));
    const touches = distance < cls.hull.beam / 2 + TOUCH_MARGIN;
    out.push({ object: o.id, distance, inSeconds: tcpa, touches, ...(touches ? { closingKn: closingAtTouch({ dx, dy, rx, ry }, reachOf(o) + cls.hull.beam / 2 + TOUCH_MARGIN) } : {}) });
  }
  return out.sort((p, q) => p.inSeconds - q.inSeconds);
}

/** Within this long of striking something on her course, there is no time to take in sail before the yards are backed (s). */
const NO_TIME_S = 90;

/**
 * No time to shorten sail (laying-aback.md, L4): by dead reckoning she would touch a vessel or a
 * mark within a minute and a half, so a master told to back his yards or to heave to backs them
 * at once, with whatever is set.
 */
export function noTimeToShorten(world: World, from: Vessel = ours(world)): boolean {
  return closestApproaches(world, NO_TIME_S, from).some((a) => a.touches);
}
