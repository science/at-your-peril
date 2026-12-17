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

const HOUR_WORDS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];

/**
 * The time of day as an officer says it, to the nearest quarter of an hour: "half past two in the afternoon",
 * "a quarter to eleven in the forenoon", "noon", "midnight".
 */
export function aboutTimeWords(t: number): string {
  const q = Math.round(secondOfDay(t) / 900) % 96; // quarters since midnight
  if (q === 0) return "midnight";
  if (q === 48) return "noon";
  const quarter = q % 4, h = Math.floor(q / 4); // the hour it is now
  const named = (quarter === 3 ? h + 1 : h) % 12; // "a quarter to" names the next hour
  const part = h < 9 ? "in the morning" : h < 12 ? "in the forenoon" : h < 18 ? "in the afternoon" : "in the evening";
  const name = HOUR_WORDS[named]!;
  const said = quarter === 0 ? `${name} o'clock` : quarter === 1 ? `a quarter past ${name}` : quarter === 2 ? `half past ${name}` : `a quarter to ${name}`;
  return `${said} ${part}`;
}
