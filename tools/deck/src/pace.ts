/**
 * The deck's pace under time compression (the user's UAT of the first command, 2026-12-17: "some
 * kind of slow-mo effect for the ship, so that it's clear that time is running faster"). The game
 * may run at ×20 or more; the picture's cyclic motions (the waves, her roll and pitch) do not follow
 * it, or the deck shakes and the sea boils. They run on a motion clock of their own, quickened at
 * most `MOTION_CAP` times. What matters (her heading, the other ships' places, the sun, the tide,
 * the wake) still goes at the game's rate. Her roll and pitch, which the game gives sampled at its
 * own pace, are drawn instead as a steady sway of the same size at the sea's period, weighed in by
 * `calm` as the rate rises and out again within a second at ×1. A dusk at the picture's edges,
 * deeper the faster the clock, says that time is running fast. Pure, so it is unit tested
 * (test/deck/pace.test.ts).
 */

/** The most the deck's cyclic motions are quickened, however fast the game runs. */
export const MOTION_CAP = 1.5;

/** Seconds of the motion clock in `dt` wall seconds at the game's `rate`: as the game's up to the cap, none while it is stopped. */
export function motionStep(dt: number, rate: number, paused: boolean): number {
  return paused ? 0 : Math.max(0, dt) * Math.min(Math.max(0, rate), MOTION_CAP);
}

/** How far her drawn roll and pitch are the steady sway rather than the game's own (0 to 1) at a rate: none up to the cap, all from ×4. */
export function calmTarget(rate: number): number {
  if (rate <= MOTION_CAP) return 0;
  return Math.min(1, Math.log(rate / MOTION_CAP) / Math.log(4 / MOTION_CAP));
}

/** The time constant (wall s) with which `calm` and the dusk follow the rate: within 2 % of it in a second. */
export const EASE = 0.25;

/** A value eased toward `target` over `dt` wall seconds. */
export function easeToward(value: number, target: number, dt: number, tau = EASE): number {
  return target + (value - target) * Math.exp(-Math.max(0, dt) / tau);
}

/** How long (game s) the size of her roll is remembered: the swell's size changes slowly. */
export const SWAY_MEMORY = 60;

/** The size of a motion (deg) from its samples: the largest seen lately, forgotten over `SWAY_MEMORY` game seconds. */
export function swaySize(size: number, sample: number, gameDt: number): number {
  return Math.max(Math.abs(sample), size * Math.exp(-Math.max(0, gameDt) / SWAY_MEMORY));
}

/** The steady sway (deg) of a motion of `size` at the sea's `period` (s) on the motion clock, `phase` (rad) apart for the pitch. */
export function steadySway(size: number, period: number, motion: number, phase = 0): number {
  return 0.8 * size * Math.sin((2 * Math.PI * motion) / Math.max(1, period) + phase);
}

/** The game's value and the steady sway weighed by `calm`. */
export function calmed(game: number, steady: number, calm: number): number {
  if (calm <= 0 || !Number.isFinite(steady)) return game;
  return game + (steady - game) * Math.min(1, calm);
}

/** The dusk at the picture's edges (0 to 0.55): none at ×1, deepening with each doubling of the rate, the most from about ×32. */
export function duskOf(rate: number, paused: boolean): number {
  if (paused || rate <= 1) return 0;
  return Math.min(0.55, 0.11 * Math.log2(rate));
}
