/**
 * Her rail as the captain's eye meets it (finding 15, the agent's UAT of mission 2, 2026-12-18: "looking ahead from
 * the quarterdeck, the bulwark and the sails hide the horizon"). The rail's height along her length, as ship3d.ts
 * draws it (the sheer lifting it toward the bow, the hammocks stowed in the nettings through the waist), and the
 * captain's eye on the quarterdeck raised, if it must be, so that he sees the horizon ahead and on the beam over it
 * with her at rest: as he would, standing up on the step by the weather rail. Pure: tested in test/deck/rail.test.ts.
 */
import type { ShipShape } from "../../../src/ship/shape.ts";

/** The rail's sheer above its height amidships (m) at `x` forward of amidships. */
export function sheerAt(h: Pick<ShipShape["hull"], "lwl" | "look">, x: number): number {
  return (h.look?.sheer ?? 0.35) * ((2 * x) / h.lwl) ** 2;
}

/** The hammocks in the nettings along the rail: from this share of her length abaft amidships to this share forward. */
export const NETTINGS = { aft: -0.3, fore: 0.28 } as const;
/** The hammocks stand this far above the rail (m), and are this thick (m, a radius). */
export const HAMMOCKS = { rise: 0.3, radius: 0.12 } as const;

/** Whether the hammocks are stowed along the rail at `x`. */
export function nettingAt(L: number, x: number): boolean {
  return x > NETTINGS.aft * L && x < NETTINGS.fore * L;
}

/** The top of her rail at `x` (m above the water), the hammocks included where they are stowed. */
export function railTopAt(h: ShipShape["hull"], x: number): number {
  const top = (h.raised?.rail ?? h.rail) + sheerAt(h, x);
  return nettingAt(h.lwl, x) ? top + HAMMOCKS.rise + HAMMOCKS.radius : top;
}

/**
 * How far below the level of his eye (deg) every part of her rail ahead of him and on the beam lies, at least: the
 * horizon is a twentieth of a degree below level from a deck, and her pitch lifts her bow about a degree.
 */
export const CLEAR_DEG = 1;

/**
 * The captain's height of eye (m) at a place on her deck (`at`, body axes, x forward and y to starboard): his
 * standing eye, or higher, by as little as will put every part of her rail ahead of him and on the beam `CLEAR_DEG`
 * below his eye's level.
 */
export function eyeOverRail(shape: ShipShape, at: { x: number; y: number }, standing: number): number {
  const tan = Math.tan((CLEAR_DEG * Math.PI) / 180);
  let eye = standing;
  for (const p of shape.hull.outline) {
    const dx = p[0] - at.x, d = Math.hypot(dx, p[1] - at.y);
    if (dx < 0 || d < 1) continue;
    eye = Math.max(eye, railTopAt(shape.hull, p[0]) + d * tan);
  }
  return eye;
}
