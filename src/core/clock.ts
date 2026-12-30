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

/** The hour that `aboutTimeWords` names for a time, as a time (game s): the nearest quarter. */
export const aboutTime = (t: number): number => t + Math.round(secondOfDay(t) / 900) * 900 - secondOfDay(t);

/** An hour that something lasts until, never given as later than it is: "a little before eight o'clock in the evening" (the second newcomer: told eight of a bar that shut at six minutes to). */
export function tillWords(t: number): string {
  const said = aboutTimeWords(t), quarter = Math.round(secondOfDay(t) / 900) * 900;
  return quarter > secondOfDay(t) + 60 ? `a little before ${said}` : said;
}

/**
 * An evening's hour as an order or an officer names it, and the part of the night it falls in: "half past five" and "in
 * the evening", "eleven" and "at night".
 */
export function eveningHour(t: number): { hour: string; part: "in the evening" | "at night" } {
  return { hour: aboutTimeWords(t).replace(/ (?:o'clock|in the \w+)\b/g, ""), part: secondOfDay(t) >= 22 * 3600 ? "at night" : "in the evening" };
}

const HOUR_NAMES = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];

/**
 * How long (s) from game time `t` until the time of day the captain names comes round (J7 5: "call me at eight"): "eight",
 * "eight o'clock", "8", "20:00", "2000", "half past seven", "a quarter to eight", "eight in the morning", "noon",
 * "midnight". An hour of the twelve-hour clock with no part of the day is the next it comes round, morning or evening.
 * Always ahead, within a day. Null for words that are no time.
 */
export function secondsUntil(t: number, said: string): number | null {
  const words = said.toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
  const ahead = (sec: number) => { const d = (((sec - secondOfDay(t)) % 86_400) + 86_400) % 86_400; return d === 0 ? 86_400 : d; };
  if (words === "midnight") return ahead(0);
  if (words === "noon" || words === "midday") return ahead(12 * 3600);
  const day = /^(\d{1,2}):(\d{2})$/.exec(words) ?? /^(\d{2})(\d{2})$/.exec(words);
  if (day) {
    const h = Number(day[1]), m = Number(day[2]);
    return h < 24 && m < 60 ? ahead(h * 3600 + m * 60) : null;
  }
  const m = /^(?:(half past|a quarter past|quarter past|a quarter to|quarter to) )?(\d{1,2}|[a-z]+)(?: o'?clock)?(?: (in the morning|in the forenoon|am|a m|in the afternoon|in the evening|tonight|this evening|pm|p m))?$/.exec(words);
  if (!m) return null;
  const n = /^\d+$/.test(m[2]!) ? Number(m[2]) : HOUR_NAMES.indexOf(m[2]!);
  if (n < 0 || n > 12 || (n === 0 && /^\d+$/.test(m[2]!) === false && m[2] !== "twelve")) return null;
  const minutes = m[1] === "half past" ? 30 : m[1]?.endsWith("past") ? 15 : m[1]?.endsWith("to") ? -15 : 0;
  const h12 = n % 12, part = m[3];
  const at = (h: number) => ahead(h * 3600 + minutes * 60);
  if (part && /morning|forenoon|a ?m/.test(part)) return at(h12);
  if (part) return at(h12 + 12);
  return Math.min(at(h12), at(h12 + 12));
}
