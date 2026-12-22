/**
 * When the picture goes over from the last of the sun's light to the night's own sky (docs/design/the-naval-view.md). The two are drawn
 * in different measures of light. So the one is melted into the other over some seconds where both are nearly dark, the old sky brought
 * into the new one's measure (sky.ts, `melt`), and the eye is held so that the picture neither dips nor leaps.
 */

/** The sun's height (degrees) at which the night's sky takes over: where his light is as weak as the stars', or the moon's. */
export function nightfall(moonUp: boolean): number { return moonUp ? -9.5 : -12; }

/** How much further the eye opens in the twilight than the whole picture's brightness asks (1 = no further): it is the deck he looks to, and not the west. */
export function opened(sunAltitude: number): number {
  const k = Math.min(1, Math.max(0, (-1 - sunAltitude) / 4));
  return 1 + 0.9 * k * k * (3 - 2 * k);
}

/** The most of its light the night's picture begins with, so that it is no brighter than the evening it follows. Measured from the pictures. */
const FIRST = { moon: 0.075, none: 0.033 };

/** How much of its light the night's picture keeps, by the game's own light (`daylight`, 0 to 1). */
export function nightDim(day: number, moonUp: boolean): number { return Math.min(moonUp ? FIRST.moon : FIRST.none, 0.020 + 0.980 * Math.max(0, day) ** 0.72); }
