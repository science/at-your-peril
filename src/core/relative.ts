/**
 * Relative geometry between vessels and things at sea (docs/design/working-up.md C5, roadmap
 * step 2.3): range and bearing, the bearing on a ship's bow, her aspect, the closing rate, the
 * closest approach on present courses and speeds, and which of two lies to windward.
 *
 * Positions are metres in the world's frame, x east and y north; headings and bearings are
 * degrees true; velocities are metres per second east and north, over the ground.
 */
import * as Maths from "./maths.ts";
import { norm180, norm360, toDeg } from "./angles.ts";

export interface Pt { x: number; y: number }
export interface Pose extends Pt { heading: number }
/** A position and a velocity over the ground (m/s east and north). */
export interface Moving extends Pt { east: number; north: number }

/** The true bearing (0 to 360) from one point to another. */
export function bearingTo(from: Pt, to: Pt): number {
  return norm360(toDeg(Maths.atan2(to.x - from.x, to.y - from.y)));
}

/** The most a course is laid off up into a stream (deg): against a stronger one she still heads toward her mark. ESTIMATE. */
const MOST_LAID_OFF = 65;

/**
 * The heading (deg true) that makes good a bearing over the ground at a speed through the water (m/s) in a stream (m/s east
 * and north): laid off up into it, as a seaman ferries a boat across a tide (T224). Lying still, the bearing itself.
 */
export function headingToMake(bearing: number, speed: number, stream: { east: number; north: number }): number {
  const b = (bearing * Math.PI) / 180, across = stream.east * Maths.cos(b) - stream.north * Maths.sin(b);
  if (speed <= 0 || across === 0) return bearing;
  const off = Math.min(MOST_LAID_OFF, toDeg(Maths.asin(Math.min(1, Math.abs(across) / speed))));
  return norm360(bearing - Math.sign(across) * off);
}

/** The range (m) from one point to another. */
export function rangeTo(from: Pt, to: Pt): number {
  return Maths.hypot(to.x - from.x, to.y - from.y);
}

/** The bearing of a point on a ship's bow: 0 right ahead, + to starboard, - to larboard, ±180 right astern. */
export function relativeBearing(ship: Pose, to: Pt): number {
  return norm180(bearingTo(ship, to) - ship.heading);
}

/**
 * A vessel's aspect to an observer: where he lies on her bow. 0 she heads straight for him, 180
 * she shows him her stern; + he is on her starboard side.
 */
export function aspect(vessel: Pose, observer: Pt): number {
  return relativeBearing(vessel, observer);
}

/** How fast the range between two is closing (m/s): + closing, - opening. */
export function closingRate(a: Moving, b: Moving): number {
  const dx = b.x - a.x, dy = b.y - a.y, r = Maths.hypot(dx, dy);
  if (r === 0) return 0;
  return -((b.east - a.east) * dx + (b.north - a.north) * dy) / r;
}

/**
 * When (s from now) and how close (m) two pass on their present courses and speeds, looking no
 * further ahead than `horizon` seconds. If they are opening already, or neither moves relative to
 * the other, the closest is now.
 */
export function closestApproach(a: Moving, b: Moving, horizon = Infinity): { t: number; distance: number } {
  const dx = b.x - a.x, dy = b.y - a.y;
  const vx = b.east - a.east, vy = b.north - a.north;
  const v2 = vx * vx + vy * vy;
  const t = v2 === 0 ? 0 : Math.min(horizon, Math.max(0, -(dx * vx + dy * vy) / v2));
  return { t, distance: Maths.hypot(dx + vx * t, dy + vy * t) };
}

/**
 * How far (m) the first lies to windward of the second, measured along the wind: + she holds the
 * weather gauge of him, - he holds it of her. The wind is given as the direction it blows from.
 */
export function windwardOf(a: Pt, b: Pt, windFrom: number): number {
  const w = (windFrom * Math.PI) / 180;
  return (a.x - b.x) * Maths.sin(w) + (a.y - b.y) * Maths.cos(w);
}

/**
 * The least time (s) at which a ship making `speed` (m/s) through any heading can be where another
 * will be, she lying at `rel` from her (m) and moving at `vel` (m/s) over the ground; null if she
 * cannot be caught (make-for-and-intercept.md, model 7). Solves |rel + vel·t| = speed·t.
 */
export function interceptTime(rel: Pt, vel: { east: number; north: number }, speed: number): number | null {
  const a = vel.east * vel.east + vel.north * vel.north - speed * speed;
  const b = 2 * (rel.x * vel.east + rel.y * vel.north);
  const c = rel.x * rel.x + rel.y * rel.y;
  if (c === 0) return 0;
  if (Math.abs(a) < 1e-12) {
    // As fast as she is: only if she comes toward her.
    return b < 0 ? -c / b : null;
  }
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const r = Math.sqrt(disc);
  const ts = [(-b - r) / (2 * a), (-b + r) / (2 * a)].filter((t) => t > 0);
  return ts.length ? Math.min(...ts) : null;
}
