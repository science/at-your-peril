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
