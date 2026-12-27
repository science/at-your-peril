/** Units. SI internally (m, s, kg, N); naval units only at the edges (see CLAUDE.md, DRY). */

export const KNOT = 1852 / 3600; // m/s
export const NAUTICAL_MILE = 1852; // m
export const CABLE = NAUTICAL_MILE / 10; // m (RN cable ≈ 1/10 nautical mile)
export const FOOT = 0.3048; // m
export const G = 9.80665; // m/s²
export const RHO_AIR = 1.225; // kg/m³
export const RHO_SEA = 1025; // kg/m³
export const TONNE = 1000; // kg

export const knots = (kn: number): number => kn * KNOT;
export const toKnots = (ms: number): number => ms / KNOT;
export const feet = (ft: number): number => ft * FOOT;
export const minutes = (m: number): number => m * 60;
export const hours = (h: number): number => h * 3600;

/** A yard, in metres. */
export const YARD = 0.9144;
