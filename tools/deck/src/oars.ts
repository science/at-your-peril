/**
 * A boat's oars (T167, the user's UAT: "Jolly boat shows no sail apparently while at sea"): out while she is pulled,
 * sweeping slowly; out and still while she lies on her oars; in, and her mast up, while she sails. Pure: where each oar
 * lies along her and how far it is swung, for the page to draw. One side may be doing other than its fellow (T288): the blade drives aft through the water
 * on a pull, and forward through it when they back her; holding water, it stands still in it, square to her.
 */

/** One stroke of the oars (s): about twenty-four a minute, a long steady pull. ESTIMATE. */
export const STROKE_S = 2.5;
/** How far an oar swings fore and aft of square in a stroke (deg). ESTIMATE. */
export const SWEEP_DEG = 28;

/** An oar: along her (m forward of midships), its side (+1 starboard), and its swing from square (deg, + its blade aft). */
export interface OarPose { x: number; side: 1 | -1; swing: number; dip: number }

/** How much water an oar's blade throws up (0 to 1): on the pull only. */
export const splashOf = (p: OarPose): number => Math.max(0, p.dip);

/** What each side's oars are doing, where it is not both pulling (the frame's `boat.sides`). */
export type Stroke = "pull" | "back" | "hold";
export interface Sides { port: Stroke; starboard: Stroke }
/** How much a blade held still breaks the water. ESTIMATE. */
const HELD = 0.3;

/** Her oars in pairs along her middle half, each pair at a thwart; swung with the stroke while pulled, square and still lying on them. */
export function oarPoses(oars: number, lwl: number, going: "sail" | "oars" | "lying", t: number, sides?: Sides): OarPose[] {
  if (going === "sail" || oars <= 0) return [];
  const pairs = Math.max(1, Math.floor(oars / 2)), span = lwl * 0.5, step = pairs > 1 ? span / (pairs - 1) : 0;
  const phase = going === "oars" ? Math.sin((2 * Math.PI * t) / STROKE_S) : 0;
  // The blade in the water on the pull (swinging aft), lifted clear on the recovery.
  const dip = going === "oars" ? Math.cos((2 * Math.PI * t) / STROKE_S) : 0;
  const out: OarPose[] = [];
  for (let i = 0; i < pairs; i++) {
    const x = pairs > 1 ? span / 2 - i * step : 0;
    for (const side of [1, -1] as const) {
      const does = going === "oars" ? (side > 0 ? sides?.starboard : sides?.port) ?? "pull" : "pull";
      out.push(does === "hold" ? { x, side, swing: 0, dip: HELD } : { x, side, swing: SWEEP_DEG * phase, dip: does === "back" ? -dip : dip });
    }
  }
  return out;
}
