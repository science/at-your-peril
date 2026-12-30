/**
 * The people in a boat (docs/design/the-naval-view.md): a man to every oar, two on a thwart, sitting forward of his oar and facing aft with
 * his hands on its loom, bending with the stroke the page's oars already keep (oars.ts); the coxswain at the tiller and a midshipman by
 * him. The game says how many oars she pulls and whether she pulls, lies on them or sails; the men are drawn from that. Body axes, metres.
 */
import { halfBreadthAt } from "../../../../src/core/shapes.ts";
import type { ShipShape } from "../../../../src/ship/shape.ts";
import type { Role } from "../crew.ts";
import { oarPoses, type Sides } from "../oars.ts";

type P3 = readonly [number, number, number];
export interface Seated { id: string; role: Role; x: number; y: number; /** Where his feet are. */ z: number; facing: number; /** How far he leans forward (rad). */ lean: number; /** Where his left hand and his right are, or null: on his knees. */ hands: [P3, P3] | null }

/** How much of an oar is inboard of its rowlock in the new view, how high it is above the water there, and how far from it his hands are (m). */
export const INBOARD = 0.15;
const GRIP = [0.36, 0.58] as const, FLOOR = 0.79;
/** How far an oar slopes down to the water for each metre along it. */
export const slope = (rail: number, lwl: number, dip: number) => Math.min(0.95, (rail + 0.05 - 0.2 * Math.min(0, dip)) / (0.62 * lwl * (1 - INBOARD)));

export function boatmen(shape: ShipShape, going: "sail" | "oars" | "lying", oars: number, t: number, sides?: Sides): Seated[] {
  const h = shape.hull, L = h.lwl, z = h.rail - FLOOR, out: Seated[] = [], poses = oarPoses(oars, L, going === "sail" ? "lying" : going, t, sides);
  poses.forEach((p, i) => {
    const half = halfBreadthAt(h.outline, p.x), a = (p.swing * Math.PI) / 180, drop = slope(h.rail, L, p.dip), n = Math.hypot(1, drop);
    const on = (d: number): P3 => [p.x + (Math.sin(a) * d) / n, p.side * (half - (Math.cos(a) * d) / n), h.rail + (drop * d) / n];
    // He faces aft, so his right hand is to larboard: the inner one on a starboard oar.
    const hands: [P3, P3] = p.side > 0 ? [on(GRIP[0]), on(GRIP[1])] : [on(GRIP[1]), on(GRIP[0])], x = p.x + 0.52, y = p.side * Math.max(0.2, Math.min(half - 0.46, halfBreadthAt(h.outline, x) - 0.34));
    out.push({ id: `oar-${i}`, role: "hand", x, y, z, facing: 180, lean: going === "oars" ? 0.27 - (0.42 * p.swing) / 28 : 0.12, hands: going === "sail" ? null : hands });
  });
  const x = -0.41 * L;
  out.push({ id: "coxswain", role: "hand", x, y: 0.05, z, facing: 0, lean: 0.05, hands: [[x + 0.33, -0.10, z + 0.68], [x - 0.10, 0.36, z + 0.74]] });
  if (L > 5) out.push({ id: "boat-mid", role: "midshipman", x: -0.31 * L, y: -0.42, z, facing: 25, lean: 0, hands: null });
  return out;
}
