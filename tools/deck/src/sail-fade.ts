/**
 * Seeing past our own sails (T119, the user, 2026-12-19, "we can see very little of the sea when under full sail"):
 * a captain moved his head and body to see under and round them; the page's eye stands still, so the sails are drawn
 * thinner where he looks.
 *
 * - With the glass up, our sails inside its round field are drawn `GLASS_SAILS` opaque.
 * - Without it, when the gaze rests `REST_S` on sea our sails hide, they fade to `FADED` where they cross his line of
 *   sight (within `GAZE_HALF` of it, as the crew step out of it), and come back over `BACK_S` when he looks away.
 * - Aloft (T312) the canvas is at his elbow, and he leans out past it: at the horizon and for some way under it our sails are all but clear. Well below him they hide the sea as they do in truth, but for enough to see the deck by.
 *
 * Drawing only: what blocks a study is T117's (blocked.ts), and sails never do. Pure, as `dwellStep` is for the crew;
 * main.ts hands the hole to the sails' material (ship3d.ts, `seeThrough`).
 */
import { GAZE_HALF } from "./crew.ts";

/** How long the gaze rests on our sails before they fade (s). */
export const REST_S = 1;
/** How fast they fade (s from whole to faded), and come back (s from faded to whole). */
export const FADE_S = 0.3, BACK_S = 0.5;
/** Our sails' opacity where the gaze rests, faded; and inside the glass. */
export const FADED = 0.4, GLASS_SAILS = 0.35;
/** Our sails' opacity to the eye at the crosstrees, which has one of them close before it and the foremast's beyond; in the glass up there; and well below him. */
export const ALOFT_SAILS = 0.05, ALOFT_BELOW = 0.45;
/** They are clear to this far under the horizon, and as they are below him from there (deg). */
export const CLEAR_TO = -14, WHOLE_FROM = -36;
/** Above this elevation (deg) the gaze is on the sky, and the sails hide no sea. */
export const HORIZON_UP = 1;
/** The glass's round field: clear to 38vh, dark by 40vh (style.css, `#glass-ring`); its middle. */
const GLASS_FIELD = 0.39;

/** Whether the sails should fade: the gaze rested `REST_S` on our sails, looking at the sea or the horizon. */
export function wantsFade(g: { held: number; onSails: boolean; elevation: number }): boolean {
  return g.held >= REST_S && g.onSails && g.elevation <= HORIZON_UP;
}

/** The fade's amount (0 whole, 1 faded) after `dt` s, wanted or not. */
export function fadeStep(amount: number, wanted: boolean, dt: number): number {
  const a = wanted ? amount + dt / FADE_S : amount - dt / BACK_S;
  // A hair's tolerance so that steps adding up to the time end it.
  return a >= 1 - 1e-9 ? 1 : a <= 1e-9 ? 0 : a;
}

/** Where our sails are drawn thin: a circle in the drawing buffer's pixels (its middle, its radius) and their opacity there. */
export interface Hole { x: number; y: number; r: number; opacity: number; /** Their opacity well below the horizon, for an eye aloft. */ below?: number }

/** The hole for this picture: the glass's field, or the gaze as far as the fade has gone; null for none. */
export function seeThroughHole(p: { glass: boolean; amount: number; fov: number; width: number; height: number; dpr: number; /** What part of the window's size the sails are drawn at: less than 1 in the new view at a low quality. */ drawn?: number; /** How far aloft he is, 1 at the crosstrees. */ aloft?: number }): Hole | null {
  const px = p.dpr * (p.drawn ?? 1), x = (p.width / 2) * px, y = (p.height / 2) * px;
  if (p.glass) return { x, y, r: p.aloft ? 1.2 * Math.hypot(x, y) : GLASS_FIELD * p.height * px, opacity: p.aloft ? 0 : GLASS_SAILS };
  if (p.aloft) return { x, y, r: 1.2 * Math.hypot(x, y), opacity: 1 - Math.min(1, p.aloft) * (1 - ALOFT_SAILS), below: 1 - Math.min(1, p.aloft) * (1 - ALOFT_BELOW) };
  if (p.amount <= 0) return null;
  const r = (Math.tan((GAZE_HALF * Math.PI) / 180) / Math.tan((p.fov * Math.PI) / 360)) * (p.height / 2) * px;
  return { x, y, r, opacity: 1 - p.amount * (1 - FADED) };
}
