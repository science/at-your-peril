/**
 * The prediction ghost: run a copy of the world ahead under the orders in force, to show where
 * she will be. The copy continues the world's own random stream, so it runs exactly as the game
 * would if no new order were given: the truth, gust for gust. The real world is never touched.
 * (The officers' reckoning, orders/reckoning.ts, runs the same copy on its own stream instead.)
 */
import { runAhead, type TrackPoint } from "../orders/reckoning.ts";
import type { World } from "../orders/world.ts";

export type GhostPoint = TrackPoint;

export function predict(world: World, seconds: number): GhostPoint[] {
  return runAhead(world, seconds, { stream: "world" }).track;
}
