/**
 * A boat's oars (T167, the user's UAT: "Jolly boat shows no sail apparently while at sea"): out while she is pulled,
 * sweeping slowly; out and still while she lies on her oars; in, and her mast up, while she sails. Pure: where each oar
 * lies along her and how far it is swung, for the page to draw.
 */

/** One stroke of the oars (s): about twenty-four a minute, a long steady pull. ESTIMATE. */
export const STROKE_S = 2.5;
/** How far an oar swings fore and aft of square in a stroke (deg). ESTIMATE. */
export const SWEEP_DEG = 28;

/** An oar: along her (m forward of midships), its side (+1 starboard), and its swing from square (deg, + its blade aft). */
export interface OarPose { x: number; side: 1 | -1; swing: number; dip: number }

/** How much water an oar's blade throws up (0 to 1): on the pull only. */
export const splashOf = (p: OarPose): number => Math.max(0, p.dip);

/** Her oars in pairs along her middle half, each pair at a thwart; swung with the stroke while pulled, square and still lying on them. */
export function oarPoses(oars: number, lwl: number, going: "sail" | "oars" | "lying", t: number): OarPose[] {
  if (going === "sail" || oars <= 0) return [];
  const pairs = Math.max(1, Math.floor(oars / 2)), span = lwl * 0.5, step = pairs > 1 ? span / (pairs - 1) : 0;
  const phase = going === "oars" ? Math.sin((2 * Math.PI * t) / STROKE_S) : 0;
  // The blade in the water on the pull (swinging aft), lifted clear on the recovery.
  const dip = going === "oars" ? Math.cos((2 * Math.PI * t) / STROKE_S) : 0;
  const out: OarPose[] = [];
  for (let i = 0; i < pairs; i++) {
    const x = pairs > 1 ? span / 2 - i * step : 0;
    for (const side of [1, -1] as const) out.push({ x, side, swing: SWEEP_DEG * phase, dip });
  }
  return out;
}
