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

/** Standard deviation of the random yaw acceleration (rad/s²) the sea imparts. */
export function yawDisturbanceSd(waveHeight: number): number {
  return waveHeight <= 0 ? 0 : 0.0008 * waveHeight;
}

/** A uniform surface current (m/s). */
export interface Current {
  east: number;
  north: number;
}

export const NO_CURRENT: Current = { east: 0, north: 0 };
