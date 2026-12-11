/**
 * The sea's waves in the deck view (docs/design/the-deck-drawn.md, model 1): a sum of Gerstner
 * waves, whose crests are sharp and troughs flat as a real sea's, made from the frame's wave height,
 * period and direction. The water's shader (sea.ts) draws the same sum; this is it in TypeScript,
 * for what floats on it and for the tests. No Three.js here.
 *
 * Scene axes: x east, z south, y up (m). A wave's phase at a scene point p is k (d · p) + c, where
 * c, its phase constant, carries the time and the ship's run through the water and is worked here in
 * double precision and kept within one turn, so the graphics card's single floats stay exact however
 * long the game has run or far she has sailed.
 */

export interface Wave {
  /** The way it travels (scene x, z; a unit vector). */
  dx: number;
  dz: number;
  /** Wave number (rad/m), angular speed (rad/s), height of its crest above the mean (m). */
  k: number;
  omega: number;
  amp: number;
  /** Gerstner steepness: 0 a plain sine, 1 a crest just sharp. */
  q: number;
  /** Its own starting phase (rad), so the waves do not all crest together. */
  phase: number;
}

export const WAVE_COUNT = 6;
const G = 9.81;
const TAU = 2 * Math.PI;
/** Each wave's length against the sea's peak, its way off the mean (deg), its share of the energy, its phase. */
const SPECTRUM: readonly { length: number; off: number; energy: number; phase: number }[] = [
  { length: 1.0, off: 0, energy: 1, phase: 0 },
  { length: 1.3, off: -18, energy: 0.45, phase: 1.7 },
  { length: 0.8, off: 22, energy: 0.7, phase: 3.1 },
  { length: 0.62, off: -35, energy: 0.4, phase: 4.4 },
  { length: 0.47, off: 40, energy: 0.25, phase: 0.9 },
  { length: 0.36, off: 10, energy: 0.15, phase: 2.6 },
];
/** How sharp the crests may be in all (Σ q k a): under one, so no crest folds over itself. */
const STEEPNESS = 0.7;

/** The waves of a sea `height` m (significant) and `period` s, running from `from` (deg true). */
export function waveSet(height: number, period: number, from: number): Wave[] {
  const peak = (G * Math.max(1.5, period) ** 2) / TAU;
  const energy = SPECTRUM.reduce((s, w) => s + w.energy, 0);
  // Hs = 4 √m0 and m0 = Σ a²/2, so Σ a² = Hs²/8.
  const total = (Math.max(0, height) ** 2) / 8;
  return SPECTRUM.map((w) => {
    const k = TAU / (peak * w.length), amp = Math.sqrt((total * w.energy) / energy);
    const travel = ((from + 180 + w.off) * Math.PI) / 180;
    const q = amp > 0 ? Math.min(1, STEEPNESS / (WAVE_COUNT * k * amp)) : 0;
    return { dx: Math.sin(travel), dz: -Math.cos(travel), k, omega: Math.sqrt(G * k), amp, q, phase: w.phase };
  });
}

/** Σ q k a: how near the sum comes to folding (1). */
export function steepnessSum(set: readonly Wave[]): number {
  return set.reduce((s, w) => s + w.q * w.k * w.amp, 0);
}

/**
 * Each wave's phase constant at game time `t` (s), the ship having run `east`, `south` m through the
 * water since the page began (scene x, z): within [0, 2π).
 */
export function phasesAt(set: readonly { dx: number; dz: number; k: number; omega: number; phase: number }[], t: number, east: number, south: number): number[] {
  return set.map((w) => {
    const c = (w.k * (w.dx * east + w.dz * south) - w.omega * t + w.phase) % TAU;
    return c < 0 ? c + TAU : c;
  });
}

/** Where the water at rest at (x, z) is carried: its place and height (scene m). */
export function displace(set: readonly Wave[], phases: readonly number[], x: number, z: number): { x: number; y: number; z: number } {
  let px = x, pz = z, y = 0;
  set.forEach((w, i) => {
    const th = w.k * (w.dx * x + w.dz * z) + phases[i]!;
    const c = Math.cos(th), s = Math.sin(th);
    px += w.q * w.amp * w.dx * c;
    pz += w.q * w.amp * w.dz * c;
    y += w.amp * s;
  });
  return { x: px, y, z: pz };
}

/** The sea's height (m) at a scene point: the water at rest under it found by a few steps back. */
export function heightAt(set: readonly Wave[], phases: readonly number[], x: number, z: number): number {
  let sx = x, sz = z;
  for (let i = 0; i < 5; i++) {
    const d = displace(set, phases, sx, sz);
    sx += x - d.x;
    sz += z - d.z;
  }
  return displace(set, phases, sx, sz).y;
}

/**
 * The small waves the eye sees and the vertices cannot carry: drawn in the water's shader as a
 * ruffle on its surface only. Lengths (m), ways off the wind (deg), slopes, phases.
 */
export const RIPPLES: readonly { length: number; off: number; slope: number; phase: number }[] = [
  { length: 9.1, off: -25, slope: 0.07, phase: 0.3 },
  { length: 6.3, off: 30, slope: 0.07, phase: 2.2 },
  { length: 4.4, off: -60, slope: 0.06, phase: 4.0 },
  { length: 3.1, off: 70, slope: 0.06, phase: 1.1 },
  { length: 2.2, off: 5, slope: 0.05, phase: 5.1 },
  { length: 1.5, off: -95, slope: 0.05, phase: 3.3 },
  { length: 1.05, off: 110, slope: 0.04, phase: 0.6 },
  { length: 0.75, off: -140, slope: 0.04, phase: 2.8 },
];

/** The ripples running before a wind from `from` (deg true), as waves with no height of their own. */
export function rippleSet(from: number): { dx: number; dz: number; k: number; omega: number; phase: number; slope: number }[] {
  return RIPPLES.map((r) => {
    const travel = ((from + 180 + r.off) * Math.PI) / 180, k = TAU / r.length;
    return { dx: Math.sin(travel), dz: -Math.cos(travel), k, omega: Math.sqrt(G * k), phase: r.phase, slope: r.slope };
  });
}
