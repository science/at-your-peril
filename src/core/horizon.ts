/**
 * The horizon (docs/design/the-captains-view.md, model 1; docs/references/sighting.md). The sea
 * curves away, so a ship far off shows her topsails over the horizon and hides her hull. With the
 * usual refraction of the air, the horizon lies d ≈ 2.08 √h nautical miles from an eye h metres
 * above the water, and a target h₂ high shows from h₁ when the two horizons meet:
 * d ≈ 2.08 (√h₁ + √h₂).
 *
 * The simulation's rule of sight (`src/orders/clarity.ts`) and the deck view's picture both read
 * these, so the picture hides by geometry exactly what the lookout cannot see.
 */
import { NAUTICAL_MILE } from "./units.ts";

/** Metres of horizon distance per √metre of height of eye: 2.08 nautical miles. */
export const HORIZON_K = 2.08 * NAUTICAL_MILE;

/** How far off the horizon lies from an eye `eye` metres above the water (m). */
export function horizonDistance(eye: number): number {
  return HORIZON_K * Math.sqrt(Math.max(0, eye));
}

/** The furthest a target `height` metres high shows at all from an eye `eye` metres up: where the two horizons meet (m). */
export function seenOver(eye: number, height: number): number {
  return horizonDistance(eye) + horizonDistance(height);
}

/** How much of a target `d` metres off is below the horizon from an eye `eye` metres up (m from the waterline). */
export function hiddenHeight(d: number, eye: number): number {
  const beyond = d / HORIZON_K - Math.sqrt(Math.max(0, eye));
  return beyond > 0 ? beyond * beyond : 0;
}

/**
 * How far the sea `d` metres off lies below the level of the observer's own waterline (m). A
 * picture that lowers the sea and everything on it by this sees the horizon where the rule does.
 */
export function curvatureDrop(d: number): number {
  return (d * d) / (HORIZON_K * HORIZON_K);
}
