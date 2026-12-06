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
 *   copy: no forecasts inside forecasts, no questions asked of nobody.
 * - `closestApproaches` is dead reckoning: her present course and speed over the ground projected
 *   in a straight line against each object, and a vessel's own course and speed against hers.
 *   Nearly free, so it can run every few seconds.
 */
import { Rng } from "../core/rng.ts";
import { nearestOnSegment } from "../core/shapes.ts";
import { footprintSegment, type SeaObject } from "../objects/objects.ts";
import { cloneWorld, DT, stepWorld, type GameEvent, type World, ours } from "./world.ts";
import { closestApproach } from "../core/relative.ts";
import type { ShipState } from "../ship/types.ts";
import { velocityOf } from "../objects/motion.ts";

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

export function runAhead(world: World, seconds: number, opts: { stream: "world" | "own" }): Forecast {
  const w = cloneWorld(world);
  if (opts.stream === "own") w.rng = new Rng(reckoningSeed(world));
  w.officers.enabled = false;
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
      const d = Math.hypot(n.x, n.y);
      const len = Math.hypot(rb.x - ra.x, rb.y - ra.y);
      const f = len > 0 ? Math.hypot(n.x - ra.x, n.y - ra.y) / len : 0;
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
  return o.footprint.radius + Math.hypot(b.x - a.x, b.y - a.y) / 2;
}

/** The officer's forecast: on his own random stream, not the world's. */
export function reckon(world: World, seconds: number): Forecast {
  return runAhead(world, seconds, { stream: "own" });
}

/** A seed from the world's random state and the game time, read without drawing. */
function reckoningSeed(world: World): number {
  let h = 0x811c9dc5 ^ Math.round(world.t / DT);
  for (const word of world.rng.getState()) h = Math.imul(h ^ word, 0x01000193) >>> 0;
  return h >>> 0;
}

export interface Approach {
  object: string;
  /** How close her track (midships) passes the object's footprint (m), and in how long (s). */
  distance: number;
  inSeconds: number;
  /** Whether her hull would touch it on this course: the track passes inside her half-beam. */
  touches: boolean;
}

/** A little more than her half-beam: a pass this close is a touch, for an officer judging by eye. */
const TOUCH_MARGIN = 2; // m

/** A ship's velocity over the ground (m/s east and north): surge along her heading, sway to starboard, and the current. */
function overGround(ship: ShipState, current: { east: number; north: number }): { east: number; north: number } {
  const h = (ship.heading * Math.PI) / 180;
  return {
    east: ship.u * Math.sin(h) + ship.v * Math.cos(h) + current.east,
    north: ship.u * Math.cos(h) - ship.v * Math.sin(h) + current.north,
  };
}

/**
 * Dead reckoning: every object she is closing, by her course and speed over the ground, and every
 * vessel or other ship closing her, by both their courses and speeds; nearest in time first.
 */
export function closestApproaches(world: World, horizon = 600): Approach[] {
  const { ship, cls } = ours(world), { current } = world;
  const g = overGround(ship, current), vx = g.east, vy = g.north;
  const out: Approach[] = [];
  // Other ships move too: what counts is how the two close, whether or not she has way on herself.
  for (const v of world.ships.slice(1)) {
    const other = overGround(v.ship, current);
    const cpa = closestApproach({ x: ship.x, y: ship.y, east: vx, north: vy }, { x: v.ship.x, y: v.ship.y, east: other.east, north: other.north });
    if (cpa.t <= 0 || cpa.t > horizon) continue;
    const distance = Math.max(0, cpa.distance - v.cls.hull.lwl / 2);
    out.push({ object: v.id, distance, inSeconds: cpa.t, touches: distance < cls.hull.beam / 2 + TOUCH_MARGIN });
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
    const miss = Math.hypot(dx - rx * tcpa, dy - ry * tcpa);
    const distance = Math.max(0, miss - reachOf(o));
    out.push({ object: o.id, distance, inSeconds: tcpa, touches: distance < cls.hull.beam / 2 + TOUCH_MARGIN });
  }
  return out.sort((p, q) => p.inSeconds - q.inSeconds);
}
