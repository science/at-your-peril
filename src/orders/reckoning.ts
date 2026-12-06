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
 *   in a straight line against each object. Nearly free, so it can run every few seconds.
 */
import { Rng } from "../core/rng.ts";
import { nearestOnSegment } from "../core/shapes.ts";
import { footprintSegment, type SeaObject } from "../objects/objects.ts";
import { cloneWorld, DT, stepWorld, type GameEvent, type World, ours } from "./world.ts";
import { closestApproach } from "../core/relative.ts";
import type { ShipState } from "../ship/types.ts";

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
  const steps = Math.round(seconds / DT);
  for (let i = 1; i <= steps; i++) {
    for (const e of stepWorld(w)) if (e.significance > 0) events.push(e);
    if (i % EVERY === 0 || i === steps) track.push({ t: w.t, x: ours(w).ship.x, y: ours(w).ship.y, heading: ours(w).ship.heading });
  }
  return { at: world.t, seconds, track, events, closest: closestAlong(world, track) };
}

/** Each object's closest approach to the track, nearest first. */
function closestAlong(world: World, track: TrackPoint[]): Forecast["closest"] {
  const out: Forecast["closest"] = [];
  const pts = [{ t: world.t, x: ours(world).ship.x, y: ours(world).ship.y }, ...track];
  for (const o of world.objects) {
    let best = { distance: Infinity, t: world.t };
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!, b = pts[i]!;
      const n = nearestOnSegment({ x: o.x, y: o.y }, a, b);
      const d = Math.hypot(n.x - o.x, n.y - o.y);
      if (d < best.distance) {
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const f = len > 0 ? Math.hypot(n.x - a.x, n.y - a.y) / len : 0;
        best = { distance: d, t: a.t + f * (b.t - a.t) };
      }
    }
    out.push({ object: o.id, distance: Math.max(0, best.distance - reachOf(o)), t: best.t });
  }
  return out.sort((p, q) => p.distance - q.distance);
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
 * other ship closing her, by both their courses and speeds; nearest in time first.
 */
export function closestApproaches(world: World, horizon = 600): Approach[] {
  const { ship, cls } = ours(world), { current } = world;
  const g = overGround(ship, current), vx = g.east, vy = g.north;
  const speed2 = vx * vx + vy * vy;
  const out: Approach[] = [];
  // Other ships move too: what counts is how the two close, whether or not she has way on herself.
  for (const v of world.ships.slice(1)) {
    const other = overGround(v.ship, current);
    const cpa = closestApproach({ x: ship.x, y: ship.y, east: vx, north: vy }, { x: v.ship.x, y: v.ship.y, east: other.east, north: other.north });
    if (cpa.t <= 0 || cpa.t > horizon) continue;
    const distance = Math.max(0, cpa.distance - v.cls.hull.lwl / 2);
    out.push({ object: v.id, distance, inSeconds: cpa.t, touches: distance < cls.hull.beam / 2 + TOUCH_MARGIN });
  }
  if (speed2 < 0.01) return out.sort((p, q) => p.inSeconds - q.inSeconds);
  for (const o of world.objects) {
    const dx = o.x - ship.x, dy = o.y - ship.y;
    const tcpa = (dx * vx + dy * vy) / speed2;
    if (tcpa <= 0 || tcpa > horizon) continue;
    const miss = Math.hypot(dx - vx * tcpa, dy - vy * tcpa);
    const distance = Math.max(0, miss - reachOf(o));
    out.push({ object: o.id, distance, inSeconds: tcpa, touches: distance < cls.hull.beam / 2 + TOUCH_MARGIN });
  }
  return out.sort((p, q) => p.inSeconds - q.inSeconds);
}
