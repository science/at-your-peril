/**
 * The ship's time of day from the game's clock. The game opens at eight bells in the morning watch,
 * and its clock counts seconds from then. Here, at the bottom of the layers, so that the pages can
 * give the ship's time without the words of the game (T29: the deck's clock read the time since
 * daybreak).
 */

/** The hour the game opens at. */
export const START_HOUR = 8;

/** Seconds since midnight at game time `t` (s), within the day. */
export function secondOfDay(t: number): number {
  const s = Math.floor(t) + START_HOUR * 3600;
  return ((s % 86_400) + 86_400) % 86_400;
}

/** "09:40:13". */
export function clockWithSeconds(t: number): string {
  const s = secondOfDay(Math.max(0, Math.round(t)));
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
