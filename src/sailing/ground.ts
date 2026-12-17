/**
 * The keel against the bottom (docs/design/the-coast.md, model 3; CS5). Three points along her keel, the
 * forefoot, midships and the heel, each tested against the water there: whichever lacks most is where she
 * bears. Pure: the world's step (orders/ground.ts) decides what the touch does to her.
 */
import { bottomAt, depthAt, type Bottom, type Coastal } from "../coast/coast.ts";

export type KeelPoint = "forefoot" | "midships" | "heel";

/** Where she lacks water: by how much (m), at which point of her keel, where that is, and on what. */
export interface OnGround { lacking: number; at: KeelPoint; x: number; y: number; bottom: Bottom }

/** The keel's points as a share of her waterline length forward of midships. */
const POINTS: readonly [KeelPoint, number][] = [["forefoot", 0.45], ["midships", 0], ["heel", -0.45]];

/** Where her keel is shortest of water now, or null while she floats clear everywhere (or there is no coast). */
export function keelOnGround(world: Coastal, ship: { x: number; y: number; heading: number }, hull: { lwl: number; draught: number }, t: number = world.t): OnGround | null {
  if (!world.coast) return null;
  const h = (ship.heading * Math.PI) / 180, sin = Math.sin(h), cos = Math.cos(h);
  let most: OnGround | null = null;
  for (const [at, share] of POINTS) {
    const x = ship.x + share * hull.lwl * sin, y = ship.y + share * hull.lwl * cos;
    const lacking = hull.draught - depthAt(world, { x, y }, t);
    if (lacking > 0 && (!most || lacking > most.lacking)) most = { lacking, at, x, y, bottom: "unknown" };
  }
  if (most) most.bottom = bottomAt(world, most);
  return most;
}
