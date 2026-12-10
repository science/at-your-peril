/**
 * How far one can see at sea (docs/design/the-captains-view.md, model 2;
 * docs/references/sighting.md): the day's visible distance in clear air. Fog banks come with the
 * plan's CV3.
 *
 * A world that says nothing of its weather has the visible distance every level had before the
 * rule of sight was built: 4 miles, within which any vessel was seen and beyond which none was.
 */
import { NAUTICAL_MILE } from "../core/units.ts";

export interface Visibility {
  /** How far off a large dark thing (a ship) can just be made out, in the day's clear air (m). */
  clear: number;
}

/** The visible distance of a world that names none: the 4 miles of the rule before (m). */
export const USUAL_VISIBILITY = 4 * NAUTICAL_MILE;

/** The least contrast against the sky the eye can make out: the visible distance is where a dark thing's falls to it. */
const THRESHOLD = 0.02;

/** How far one can see along a line through this weather (m). */
export function visibleDistance(vis: Visibility | undefined): number {
  return vis?.clear ?? USUAL_VISIBILITY;
}

/**
 * How plain a thing `d` metres off stands out through air whose visible distance is `visible`,
 * from 1 (as it is) to 0 (lost). The air veils a dark thing exponentially with distance
 * (Koschmieder's law); it is lost when its contrast falls to the threshold, at the visible distance.
 */
export function airClarity(d: number, visible: number): number {
  if (visible <= 0 || d >= visible) return 0;
  const contrast = Math.exp((Math.log(THRESHOLD) * d) / visible);
  return Math.max(0, (contrast - THRESHOLD) / (1 - THRESHOLD));
}
