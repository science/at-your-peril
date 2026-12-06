/**
 * Effects of the sea on a ship ("water", milestone 1: sea state as a scalar, uniform current).
 */

/**
 * Multiplier on hull resistance from waves. Grows with wave height relative to ship length;
 * `headSea` (0..1) is how much the ship is heading into the waves (1 = head sea).
 */
export function addedResistanceFactor(waveHeight: number, lwl: number, headSea = 1, coeff = 90): number {
  if (waveHeight <= 0) return 1;
  const rel = waveHeight / lwl; // e.g. 4 m / 42 m ≈ 0.095
  return 1 + headSea * coeff * rel * rel;
}

/** What the scaling of a seaway coefficient needs of a hull: waterline length and beam (m), still-water resistance (N per (m/s)²). */
export interface SeawayHull { lwl: number; beam: number; resistanceCoeff: number }

/**
 * A first figure for a new class's seaway coefficient, scaled from a class already fitted.
 * Added resistance in waves goes as ρ·g·H²·B²/L (H the wave height, B the beam, L the length).
 * The model writes it as a share of still-water resistance, coeff·(H/L)²·resistanceCoeff·u², so
 * for two hulls to agree at one speed the coefficient must go as B²·L / resistanceCoeff. The
 * frigate's 268 becomes about 27 for a 25 ft cutter. Used untouched, the frigate's figure gives
 * a boat some twenty times her resistance in a force 5 sea. Calibration may refine the result.
 */
export function scaledSeawayCoeff(hull: SeawayHull, reference: SeawayHull & { seawayCoeff: number }): number {
  const shape = (h: SeawayHull): number => (h.beam * h.beam * h.lwl) / h.resistanceCoeff;
  return reference.seawayCoeff * (shape(hull) / shape(reference));
}

/**
 * How the sea knocks a ship's head about: an oscillation near the wave period, not a drift.
 * `headingSd` is the yaw it causes on its own (degrees, standard deviation); `period` in seconds.
 * Rough figures for a 40 m ship: about ±1° in a 2 m sea, a few degrees in a gale.
 */
export function seaYawSpectrum(waveHeight: number): { headingSd: number; period: number } {
  if (waveHeight <= 0) return { headingSd: 0, period: 6 };
  return { headingSd: 0.6 * waveHeight, period: Math.max(4, 4 * Math.sqrt(waveHeight)) };
}

/** A uniform surface current (m/s). */
export interface Current {
  east: number;
  north: number;
}

export const NO_CURRENT: Current = { east: 0, north: 0 };
