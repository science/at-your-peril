/**
 * Close sight by night (docs/design/the-patrol-lugger.md, "What can be seen"; a prototype's rule, used only where the
 * level asks for it, `World.closeSight`). The rule of sight (clarity.ts) lets a ship be made out in the dark at one range,
 * whatever is behind her and whatever she carries. For a ship lying inshore while another goes by that is too coarse:
 *
 * - **The land behind her hides her.** What of her stands below the land's skyline, from where the watcher is, is dark
 *   against dark. (Wilkinson, running the blockade off Wilmington: "as we were inside of them all, and invisible against
 *   the background of the land, we passed beyond them undiscovered"; Taylor: "absolutely indiscernible at a cable's
 *   length". That the land does it is SOURCED; the shares below are ESTIMATES: no measured range was found.)
 * - **Bare poles show less than sails.** Furled, only her hull is broad enough to be made out; her masts and yards at half
 *   a mile fill two or three minutes of arc, less than a dark-adapted eye resolves (ESTIMATE).
 * - **A boat is low,** her sails struck and her people on their thwarts, and lying on her oars she makes no white water.
 * - **The land shuts in what is behind it,** a light as well as a hull.
 */
import * as Maths from "../core/maths.ts";
import { tideHeight, chartedDepth } from "../coast/coast.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { SMALL_AT_NIGHT } from "../weather/light.ts";
import type { Target } from "./clarity.ts";
import type { World } from "./world.ts";

/** What the land wholly behind her leaves of the range she is made out at (ESTIMATE). */
export const SHADED = 0.35;
/** The range a ship under bare poles is made out at, as a share of one with her sails set (ESTIMATE). */
export const BARE = 0.7;
/** The range a boat lying on her oars is made out at, as a share of one pulling (ESTIMATE). */
export const STILL = 0.6;
/** Land further than this behind her shades her not at all (m; ESTIMATE). */
const SHADE_WITHIN = 2 * NAUTICAL_MILE;
/** A boat under oars, her people in her, stands this high (m). */
export const BOAT_LOW = 1.5;
/** The land is looked at this often along a line of sight (m), and not within this of either end of it. */
const STEP = 50, ENDS = 100;

interface Eye { x: number; y: number; eye: number }

/** Whether the land lies between an eye and a thing `height` metres above the water. */
export function landShuts(world: World, at: Eye, target: { x: number; y: number; height: number }, /** Looked at so closely along the line (m). */ every = STEP): boolean {
  if (!world.coast) return false;
  const dx = target.x - at.x, dy = target.y - at.y, d = Maths.hypot(dx, dy), tide = tideHeight(world, world.t, at);
  for (let m = ENDS; m < d - ENDS; m += every) {
    const k = m / d, ground = -chartedDepth(world, { x: at.x + dx * k, y: at.y + dy * k }) - tide;
    if (ground > at.eye + (target.height - at.eye) * k) return true;
  }
  return false;
}

/** How much of a thing lies against the land behind it, from an eye: 0 none, 1 all of what shows. */
export function shadeOf(world: World, at: Eye, target: { x: number; y: number }, shows: number): number {
  if (!world.coast) return 0;
  const dx = target.x - at.x, dy = target.y - at.y, d = Maths.hypot(dx, dy) || 1, tide = tideHeight(world, world.t, at);
  let most = 0;
  for (let m = STEP; m <= SHADE_WITHIN; m += STEP) {
    const k = (d + m) / d, ground = -chartedDepth(world, { x: at.x + dx * k, y: at.y + dy * k }) - tide;
    if (ground <= 0) continue;
    const covers = Math.min(1, (ground / (d + m)) / (shows / d));
    most = Math.max(most, covers * (1 - m / SHADE_WITHIN));
  }
  return most;
}

/** The share of the night's range a thing is made out at (clarity.ts, `veils`). */
export function nightShare(world: World, at: Eye, target: Target): number {
  const n = target.night;
  const shows = n?.boat ? BOAT_LOW : n?.bare ?? target.height;
  const size = n?.boat ? SMALL_AT_NIGHT * (n.still ? STILL : 1) : n?.bare !== undefined ? BARE : 1;
  return size * (1 - (1 - SHADED) * shadeOf(world, at, target, shows));
}
