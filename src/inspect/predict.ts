/**
 * The prediction ghost: run a copy of the world ahead under the orders in force, to show where
 * she will be. The world is plain data with a seeded RNG, so the copy runs exactly as the game
 * would if no new order were given. The real world is never touched.
 */
import { cloneWorld, stepWorld, type World } from "../orders/world.ts";

export interface GhostPoint { t: number; x: number; y: number; heading: number }

const EVERY = 4; // steps: a point every 2 s of game time

export function predict(world: World, seconds: number): GhostPoint[] {
  const w = cloneWorld(world);
  const out: GhostPoint[] = [];
  const steps = Math.round(seconds / 0.5);
  for (let i = 1; i <= steps; i++) {
    stepWorld(w);
    if (i % EVERY === 0 || i === steps) out.push({ t: w.t, x: w.ship.x, y: w.ship.y, heading: w.ship.heading });
  }
  return out;
}
