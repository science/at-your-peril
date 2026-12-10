/**
 * Figures of a hull worked out from its dimensions (the-first-command.md, "the lugger and the
 * chasse-marée": the classes' hull friction held to one figure per square metre).
 */
import type { HullSpec } from "./types.ts";

const SEA_WATER = 1025; // kg/m³

/**
 * Wetted surface (m²) by Denny and Mumford's rule for a ship's hull: 1.7 × length × draught, plus the
 * volume displaced over the draught. Within a few per cent for hulls of ordinary form.
 */
export function wettedSurface(hull: Pick<HullSpec, "lwl" | "draught" | "displacement">): number {
  return 1.7 * hull.lwl * hull.draught + hull.displacement / SEA_WATER / hull.draught;
}
