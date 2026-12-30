/**
 * The people in a boat (docs/design/the-naval-view.md): a man to every oar, two on a thwart, sitting forward of his oar and facing aft with
 * his hands on its loom, bending with the stroke the page's oars already keep (oars.ts); the coxswain at the tiller and a midshipman by
 * him. The game says how many oars she pulls and whether she pulls, lies on them or sails; the men are drawn from that. Body axes, metres.
 * The people she carries sit aft first, then between the oarsmen and forward (T288); held at the sand, her two bowmen stand in the water at her bows and
 * keep her there, and whoever is getting in or out wades beyond them.
 */
import { halfBreadthAt } from "../../../../src/core/shapes.ts";
import type { ShipShape } from "../../../../src/ship/shape.ts";
import type { Role } from "../crew.ts";
import { oarPoses, type Sides } from "../oars.ts";

type P3 = readonly [number, number, number];
export interface Seated { id: string; role: Role; x: number; y: number; /** Where his feet are. */ z: number; facing: number; /** How far he leans forward (rad). */ lean: number; /** Where his left hand and his right are, or null: on his knees. */ hands: [P3, P3] | null; /** On his feet, and whether he walks. */ stands?: "still" | "walks" }
/** Who is in her beside her crew, whether they are getting in or out, and that she is held at the sand (the frame's `boat`). */
export interface Carried { aboard?: number; getting?: "in" | "out"; held?: boolean }
/** What a boat's people are doing. */
export type InBoat = { going: "sail" | "oars" | "lying"; oars: number; sides?: Sides } & Carried;

/** How much of an oar is inboard of its rowlock in the new view, how high it is above the water there, and how far from it his hands are (m). */
export const INBOARD = 0.15;
const GRIP = [0.36, 0.58] as const, FLOOR = 0.79;
/** How far an oar slopes down to the water for each metre along it. */
export const slope = (rail: number, lwl: number, dip: number) => Math.min(0.95, (rail + 0.05 - 0.2 * Math.min(0, dip)) / (0.62 * lwl * (1 - INBOARD)));

export function boatmen(shape: ShipShape, going: "sail" | "oars" | "lying", oars: number, t: number, sides?: Sides, carried: Carried = {}): Seated[] {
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
  const places = seatsIn(shape, poses.map((p) => p.x + 0.52)).slice(0, carried.aboard ?? 0);
  places.forEach((p, i) => out.push({ id: `guest-${i}`, role: "countryman", ...p, z: z + (p.low ? -0.12 : 0), lean: 0.12, hands: null, ...(carried.getting && !carried.held && i === places.length - 1 ? { stands: "still" as const } : {}) }));
  if (carried.held) {
    for (const i of [0, 1]) { const m = out[i]; if (m) { const y = m.y < 0 ? -BY_HER : BY_HER, at = L / 2 - 0.35; Object.assign(m, { x: at, y, z: -WADES, facing: 180, lean: 0, stands: "still", hands: null }); } }
    if (carried.getting) for (const i of [0, 1]) {
      const gone = (t / WADE_S + i / 2) % 1, from = L / 2 + 0.5 + WADE * (carried.getting === "in" ? 1 - gone : gone);
      out.push({ id: `wading-${i}`, role: "countryman", x: from, y: i ? 0.3 : -0.3, z: -WADES + SHELVES * (from - L / 2), facing: carried.getting === "in" ? 180 : 0, lean: 0, hands: null, stands: "walks" });
    }
  }
  return out;
}

/** At the sand: how deep the men stand in the water at her bows, how far to each side of her, how far they wade and how long it takes them, and how the sand rises (m, s; drawn by ESTIMATE). */
const WADES = 0.7, BY_HER = 0.62, WADE = 4, WADE_S = 10, SHELVES = 0.05;

/** Where those she carries sit, in the order that they are filled: the stern sheets on both sides, two and two at the oarsmen's feet from aft forward, the bows, and between the men on the thwarts. `row`: where the oarsmen sit. */
function seatsIn(shape: ShipShape, row: readonly number[]): { x: number; y: number; facing: number; low?: true }[] {
  const L = shape.hull.lwl, at = [...new Set(row)].sort((a, b) => a - b), aftmost = at[0] ?? 0, foremost = at.at(-1) ?? 0, out: { x: number; y: number; facing: number; low?: true }[] = [], side = (x: number) => Math.max(0.2, halfBreadthAt(shape.hull.outline, x) - 0.4);
  for (let x = aftmost - 0.8; x > -0.37 * L; x -= 0.52) { out.push({ x, y: side(x), facing: -90 }); if (L <= 5 || x > -0.31 * L + 0.45) out.push({ x, y: -side(x), facing: 90 }); }
  for (const x of at) for (const y of [0.17, -0.17]) out.push({ x: x - 0.5, y, facing: 180, low: true });
  for (const [x, y] of [[0.45, 0.18], [0.45, -0.18]] as const) out.push({ x: Math.min(foremost + x, L / 2 - 0.5), y, facing: 180 });
  for (const x of at) out.push({ x, y: 0, facing: 180 });
  return out;
}

/** How much deeper she floats with so many in her beside her crew (m): their weight over her plane at the water, seven tenths of her length by her beam. */
export const sinksBy = (shape: ShipShape, men: number): number => (80 * men) / (1025 * 0.7 * shape.hull.lwl * shape.hull.beam);
