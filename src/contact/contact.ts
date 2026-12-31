/**
 * Collision detection between a ship's hull and things in the sea. Each step, the hull's
 * waterline outline is tested against every object's footprint (a capsule). The test is swept:
 * when the hull moves further in a step than an object is wide, intermediate poses are checked
 * too, so nothing is passed over between two checks.
 *
 * A moored buoy or boat has no effect on a frigate's motion; contacts are only recorded. A vessel
 * under way (the hoy, docs/design/the-hoy.md) is measured against relative to her own motion, and
 * gives way before the frigate, which is about ten times her mass: she is pushed clear (`separate`).
 * Another ship is measured against as a body of the same kind: a capsule along her centre line, as
 * wide as her beam, moving with her way.
 */
import * as Maths from "../core/maths.ts";
import { KNOT } from "../core/units.ts";
import { capsuleToPolygon, nearestOnPolygon, nearestOnSegment, pointToSegment, type Pt } from "../core/shapes.ts";
import { footprintSegment, type SeaObject } from "../objects/objects.ts";
import { velocityOf } from "../objects/motion.ts";
import { bodyToWorld, hullPolygon, hullRegion, worldToBody, type HullPart, type Pose } from "../ship/outline.ts";

/** What the hull is tested against: a thing in the sea, or another ship seen as one. */
export type Body = Pick<SeaObject, "id" | "x" | "y" | "heading" | "footprint" | "motion" | "moored">;

export interface ContactState {
  /** Objects in contact now, by id. */
  touching: Record<string, true>;
}

export interface Contact {
  object: string;
  part: HullPart;
  side: "starboard" | "larboard" | null;
  /** Speed of the hull at the point of contact (knots), relative to the object. */
  speedKn: number;
  /** The part of it straight toward the object, across the surfaces where they meet (knots): how hard the blow is. */
  closingKn: number;
  at: Pt;
}

export function createContactState(): ContactState {
  return { touching: {} };
}

const MAX_SUBSTEPS = 32;

function lerpPose(a: Pose, b: Pose, f: number): Pose {
  const dh = ((b.heading - a.heading + 540) % 360) - 180;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, heading: a.heading + dh * f };
}

/**
 * Contacts started and ended over one step, from pose `prev` to pose `now` (dt seconds).
 * Updates `state`.
 */
export function detectContacts(
  state: ContactState, hull: { lwl: number; beam: number }, prev: Pose, now: Pose, dt: number, objects: readonly Body[],
): { started: Contact[]; ended: string[] } {
  // The furthest any point of the hull moves this step.
  const ends = [[hull.lwl / 2, 0], [-hull.lwl / 2, hull.beam / 2], [-hull.lwl / 2, -hull.beam / 2]] as const;
  const move = Math.max(...ends.map(([bx, by]) => {
    const a = bodyToWorld(prev, bx, by), b = bodyToWorld(now, bx, by);
    return Maths.hypot(b.x - a.x, b.y - a.y);
  }));
  const started: Contact[] = [], ended: string[] = [];
  const polys = new Map<number, Pt[]>();
  const polyAt = (i: number, n: number) => {
    let p = polys.get(i);
    if (!p) { p = hullPolygon(hull.lwl, hull.beam, lerpPose(prev, now, i / n)); polys.set(i, p); }
    return p;
  };
  // No point of the hull is further from midships than this, at any pose between the two.
  const hullReach = Maths.hypot(hull.lwl / 2, hull.beam / 2);
  for (const o of objects) {
    // Too far off to touch at any pose on the way (midships moves in a straight line from prev to
    // now): the outlines need not be laid down at all. A metre to spare for rounding.
    const far = pointToSegment(o, prev, now) > hullReach + o.footprint.half + o.footprint.radius + 1;
    let touchIndex = -1;
    const n = Math.min(MAX_SUBSTEPS, Math.max(1, Math.ceil(move / Math.max(0.25, o.footprint.radius))));
    const [a, b] = far ? [o, o] : footprintSegment(o);
    if (!far) {
      const nowPoly = polyAt(n, n);
      touchIndex = capsuleToPolygon(a, b, nowPoly) <= o.footprint.radius ? n : -1;
      if (touchIndex < 0 && !state.touching[o.id]) {
        for (let i = 1; i < n && touchIndex < 0; i++) if (capsuleToPolygon(a, b, polyAt(i, n)) <= o.footprint.radius) touchIndex = i;
      }
    }
    // Different objects may want different subdivisions: keep the cache per object.
    polys.clear();
    if (touchIndex >= 0) {
      if (!state.touching[o.id]) {
        state.touching[o.id] = true;
        started.push(contactAt(hull, prev, now, dt, lerpPose(prev, now, touchIndex / n), o, a, b));
      }
    } else if (state.touching[o.id]) {
      delete state.touching[o.id];
      ended.push(o.id);
    }
  }
  return { started, ended };
}

function contactAt(hull: { lwl: number; beam: number }, prev: Pose, now: Pose, dt: number, pose: Pose, o: Body, a: Pt, b: Pt): Contact {
  const poly = hullPolygon(hull.lwl, hull.beam, pose);
  const centre = nearestOnSegment(nearestOnPolygon({ x: o.x, y: o.y }, poly), a, b);
  const at = nearestOnPolygon(centre, poly);
  const body = worldToBody(pose, at);
  const { part, side } = hullRegion(hull.lwl, hull.beam, body.x, body.y);
  // The speed of that point of the hull over the step, relative to the object (which may be under way).
  const p0 = bodyToWorld(prev, body.x, body.y), p1 = bodyToWorld(now, body.x, body.y);
  const v = velocityOf(o);
  const rel = { x: (p1.x - p0.x) / dt - v.east, y: (p1.y - p0.y) / dt - v.north };
  const speedKn = Maths.hypot(rel.x, rel.y) / KNOT;
  const n = { x: centre.x - at.x, y: centre.y - at.y }, len = Maths.hypot(n.x, n.y);
  const closingKn = len > 1e-6 ? Math.max(0, (rel.x * n.x + rel.y * n.y) / len) / KNOT : speedKn;
  return { object: o.id, part, side, speedKn, closingKn, at };
}

/**
 * A vessel that is not moored, overlapping the hull, is pushed out along the line between the
 * nearest points of the two until she lies just against the side (still touching, so one contact
 * is one contact however long she is pressed). The frigate is about ten times her mass,
 * so she takes the whole of the push. Moored things are never moved.
 */
export function separate(hull: { lwl: number; beam: number }, pose: Pose, o: Body): void {
  if (!o.motion || o.moored) return;
  const poly = hullPolygon(hull.lwl, hull.beam, pose);
  for (let i = 0; i < 20; i++) {
    const [a, b] = footprintSegment(o);
    const d = capsuleToPolygon(a, b, poly);
    if (d >= o.footprint.radius - 0.02) return; // just touching: she lies against the side, the contact unbroken
    const c = nearestOnSegment(nearestOnPolygon({ x: o.x, y: o.y }, poly), a, b);
    const h = nearestOnPolygon(c, poly);
    let nx = c.x - h.x, ny = c.y - h.y, len = Maths.hypot(nx, ny);
    if (d === 0 || len < 1e-6) {
      // Her centre line is inside the hull: push her out abeam, on the side she lies.
      const r = (pose.heading * Math.PI) / 180, ax = Maths.cos(r), ay = -Maths.sin(r); // starboard abeam
      const side = (o.x - pose.x) * ax + (o.y - pose.y) * ay >= 0 ? 1 : -1;
      nx = ax * side; ny = ay * side; len = 1;
    }
    const push = d === 0 ? o.footprint.radius : o.footprint.radius - d - 0.01;
    o.x += (nx / len) * push;
    o.y += (ny / len) * push;
  }
}
