/**
 * The hull's plan outline at the waterline: what collides, and what the god view draws.
 * Body axes: metres from midships, x forward, y to starboard.
 */
import * as Maths from "../core/maths.ts";
import type { Pt } from "../core/shapes.ts";

export type BodyPt = [number, number];
export interface Pose { x: number; y: number; heading: number }

/** Starboard side, bow to transom, as (fraction of L from midships, fraction of half-beam). */
const PLAN: [number, number][] = [
  [0.5, 0], [0.46, 0.34], [0.4, 0.62], [0.3, 0.86], [0.16, 0.98], [0, 1],
  [-0.18, 0.98], [-0.32, 0.92], [-0.42, 0.84], [-0.5, 0.74],
];

/** A rounded bow, full sides, a transom stern. Starboard side first. */
export function hullOutline(lwl: number, beam: number): BodyPt[] {
  const stbd = PLAN.map(([fx, fy]): BodyPt => [fx * lwl, (fy * beam) / 2]);
  const port = stbd.slice(1).reverse().map(([x, y]): BodyPt => [x, -y]);
  return [...stbd, ...port];
}

/** The half of the hull on one side of the centreline (+1 starboard, −1 larboard), for shading the heel. */
export function hullHalf(lwl: number, beam: number, side: 1 | -1): BodyPt[] {
  return [...PLAN.map(([fx, fy]): BodyPt => [fx * lwl, (side * fy * beam) / 2]), [-lwl / 2, 0]];
}

/** A body-axes point in the world. */
export function bodyToWorld(pose: Pose, bx: number, by: number): Pt {
  const h = (pose.heading * Math.PI) / 180;
  return { x: pose.x + bx * Maths.sin(h) + by * Maths.cos(h), y: pose.y + bx * Maths.cos(h) - by * Maths.sin(h) };
}

/** A world point in body axes. */
export function worldToBody(pose: Pose, p: Pt): { x: number; y: number } {
  const h = (pose.heading * Math.PI) / 180;
  const dx = p.x - pose.x, dy = p.y - pose.y;
  return { x: dx * Maths.sin(h) + dy * Maths.cos(h), y: dx * Maths.cos(h) - dy * Maths.sin(h) };
}

/** The outline placed at her pose, in world coordinates. */
export function hullPolygon(lwl: number, beam: number, pose: Pose): Pt[] {
  return hullOutline(lwl, beam).map(([bx, by]) => bodyToWorld(pose, bx, by));
}

export type HullPart = "stem" | "bow" | "side" | "quarter" | "stern";

/** The part of the hull a body-axes point is nearest, and the side (none for stem and stern). */
export function hullRegion(lwl: number, beam: number, bx: number, by: number): { part: HullPart; side: "starboard" | "larboard" | null } {
  const f = bx / lwl;
  const side = by >= 0 ? "starboard" : "larboard";
  if (f >= 0.45 && Math.abs(by) < beam * 0.2) return { part: "stem", side: null };
  if (f <= -0.48 && Math.abs(by) < beam * 0.3) return { part: "stern", side: null };
  if (f >= 0.25) return { part: "bow", side };
  if (f <= -0.25) return { part: "quarter", side };
  return { part: "side", side };
}
