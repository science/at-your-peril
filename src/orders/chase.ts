/**
 * Making for a vessel under way, and intercepting her (docs/design/make-for-and-intercept.md):
 * the point the master steers for, worked again as she moves, from what the ship knows of her and
 * never her truth.
 *
 * The chase is sailed as a route of one `reach` leg (`src/crew/pilot.ts`), whose point is moved
 * here each step: straight for it when she can lie the course, beating up to it when it lies in
 * the wind's eye. Far off, intercepting, he steers for where the two would meet; the leg cannot be
 * reached there, only when he is within a cable of her.
 */
import { CABLE, KNOT } from "../core/units.ts";
import { bearingTo, interceptTime, rangeTo, type Pt } from "../core/relative.ts";
import type { RouteLeg } from "../crew/pilot.ts";
import { bestMadeGoodKn } from "./objectives.ts";
import { sightOf } from "./sight.ts";
import { trackedVessel } from "./tracked.ts";
import type { GameEvent, OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

export type ChaseSpec = Extract<OrderSpec, { kind: "chase" }>;

/** Within this of her, intercepting, he steers for her and no longer for the meeting point (m). */
export const CLOSE_IN = 3 * CABLE;
/** The chase is done within this of her (m). */
export const UP_WITH = CABLE;

/**
 * Where the ship has her quarry, and how she moves. `figured`: the watch has given a course and speed
 * for her (`the-watch-on-vessels.md`), and `east` and `north` are its figure; else they are nothing to
 * steer by. `lost`: since when she has been out of sight, the rest as she was last seen.
 */
export interface Quarry extends Pt { east: number; north: number; figured: boolean; lost?: number }

/**
 * The vessel `id` as `v`'s people have her: where, by her book (a ship) or as she is seen (a boat or
 * hoy); how she moves, by the watch's figure while she is in sight, by her last sighting once lost.
 * Null if neither.
 */
export function quarryOf(world: World, v: Vessel, id: string): Quarry | null {
  const ship = world.ships.find((s) => s.id === id);
  const at = ship ? sightOf(world, v, ship) : trackedVessel(world, id, v);
  if (!at) return null;
  if (ship && "lost" in at && at.lost !== undefined) return { x: at.x, y: at.y, east: at.east, north: at.north, figured: true, lost: at.lost };
  const est = v.crew.watch.on[id]?.est;
  if (est?.ready) return { x: at.x, y: at.y, east: est.east!, north: est.north!, figured: true };
  return { x: at.x, y: at.y, east: 0, north: 0, figured: false };
}

/** Where she would be now, lost since `lost`, by her last course and speed (dead reckoning). */
function reckoned(q: Quarry, now: number): Pt {
  if (q.lost === undefined) return { x: q.x, y: q.y };
  const dt = now - q.lost;
  return { x: q.x + q.east * dt, y: q.y + q.north * dt };
}

/** The best speed she could make good toward a bearing, or the speed she makes now if better (m/s). */
function ourSpeed(world: World, toward: number): number {
  const v = ours(world);
  const table = bestMadeGoodKn(world, toward);
  return Math.max(Math.hypot(v.ship.u, v.ship.v), (table ?? 0) * KNOT);
}

/** The meeting point for our ship, or null if she cannot be caught at our best speed. Unfigured, she is steered for as she lies. */
export function meetingPoint(world: World, q: Quarry): Pt | null {
  if (!q.figured) return { x: q.x, y: q.y };
  const me = ours(world).ship;
  const at = reckoned(q, world.t);
  const speed = ourSpeed(world, bearingTo(me, at));
  const t = interceptTime({ x: at.x - me.x, y: at.y - me.y }, q, speed);
  return t === null ? null : { x: at.x + q.east * t, y: at.y + q.north * t };
}

/** The leg he sails now, for the chase in hand: her place (pursuit, or close in), or where they meet. */
export function chaseLeg(world: World, v: Vessel, spec: ChaseSpec, q: Quarry): Extract<RouteLeg, { kind: "reach" }> {
  const at = reckoned(q, world.t);
  if (spec.how === "intercept" && rangeTo(v.ship, at) > CLOSE_IN) {
    const meet = meetingPoint(world, q);
    // Unreachable as a leg: he is up with her only near her, not at the point.
    if (meet) return { kind: "reach", point: meet, arrival: 0 };
  }
  return { kind: "reach", point: at, arrival: UP_WITH };
}

/** Each step of a chase: the leg moved to where she is, or where they will meet; told once if she is lost. */
export function followChase(world: World, v: Vessel): GameEvent[] {
  const spec = v.order?.spec;
  const route = v.crew.route;
  if (spec?.kind !== "chase" || v.order?.status !== "active" || !route || route.legs.length !== 1) return [];
  const q = quarryOf(world, v, spec.target);
  if (!q) return [];
  route.legs[0] = chaseLeg(world, v, spec, q);
  const out: GameEvent[] = [];
  const order = v.order!;
  if (q.lost !== undefined && !order.lostTold) {
    order.lostTold = true;
    out.push({ t: world.t, type: "ChaseLost", significance: 2, data: { vessel: spec.target, name: spec.name } });
  } else if (q.lost === undefined && order.lostTold) {
    order.lostTold = false;
    out.push({ t: world.t, type: "ChaseSighted", significance: 2, data: { vessel: spec.target, name: spec.name } });
  }
  return out;
}
