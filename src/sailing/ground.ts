/**
 * The keel against the bottom (docs/design/the-coast.md, model 3; CS5). Three points along her keel, the
 * forefoot, midships and the heel, each tested against the water there: whichever lacks most is where she
 * bears, unless both ends lack water, when she lies level and bears along her length. Pure: the world's step
 * (orders/ground.ts) decides what the touch does to her.
 */
import * as Maths from "../core/maths.ts";
import { bottomAt, depthAt, type Bottom, type Coastal } from "../coast/coast.ts";

export type KeelPoint = "forefoot" | "midships" | "heel";

/** Where she lacks water: by how much (m), at which point of her keel, where that is, and on what. */
export interface OnGround { lacking: number; at: KeelPoint; x: number; y: number; bottom: Bottom }

/** The keel's points as a share of her waterline length forward of midships. */
const POINTS: readonly [KeelPoint, number][] = [["forefoot", 0.45], ["midships", 0], ["heel", -0.45]];

/**
 * Heeled, her keel is lifted by the cosine of it, which is why a ship was pressed over with sail to get her off (the user, 2026-12-28); but the turn of
 * her bilge on the low side goes down, and past about seventeen degrees it is the lowest of her. Where the bilge is, as shares of her beam out from the
 * keel and of her draught down from the water: ESTIMATES, a sloop's rising floor. Under BILGE_FROM degrees it cannot be the first to touch.
 */
const BILGE = { out: 0.35, down: 0.7 }, BILGE_FROM = 10;

/** Where her keel is shortest of water now, or null while she floats clear everywhere (or there is no coast). */
export function keelOnGround(world: Coastal, ship: { x: number; y: number; heading: number; heel?: number }, hull: { lwl: number; draught: number; beam?: number }, t: number = world.t): OnGround | null {
  if (!world.coast) return null;
  const h = (ship.heading * Math.PI) / 180, sin = Maths.sin(h), cos = Maths.cos(h);
  const heel = ((ship.heel ?? 0) * Math.PI) / 180, draught = hull.draught * Maths.cos(heel);
  // The low side's bilge: how far out on the plan (m, to starboard positive), and how deep.
  const low = hull.beam && Math.abs(ship.heel ?? 0) > BILGE_FROM ? { out: Math.sign(heel) * BILGE.out * hull.beam, deep: BILGE.down * draught + BILGE.out * hull.beam * Maths.sin(Math.abs(heel)) } : null;
  let most: OnGround | null = null;
  const short: number[] = [];
  for (const [at, share] of POINTS) {
    const x = ship.x + share * hull.lwl * sin, y = ship.y + share * hull.lwl * cos;
    let lacking = draught - depthAt(world, { x, y }, t);
    if (low) lacking = Math.max(lacking, low.deep - depthAt(world, { x: x + low.out * cos, y: y - low.out * sin }, t));
    short.push(Math.max(0, lacking));
    if (lacking > 0 && (!most || lacking > most.lacking)) most = { lacking, at, x, y, bottom: "unknown" };
  }
  // Short of water at both ends, she cannot trim about her middle: she lies level, the ground along her length,
  // and bears amidships by the mean of what her keel lacks (Decided here 11).
  if (most && short[0]! > 0 && short[2]! > 0) {
    most = { lacking: (short[0]! + short[1]! + short[2]!) / 3, at: "midships", x: ship.x, y: ship.y, bottom: "unknown" };
  }
  if (most) most.bottom = bottomAt(world, most);
  return most;
}
