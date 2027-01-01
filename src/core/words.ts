import { NAUTICAL_MILE } from "./units.ts";
/** A whole number fixed by the words, the same on every machine (FNV-1a): a seed for whatever is to come out alike each time they are said. */
export function wordsSeed(words: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** Numbers in words, for the officers' speech: one place for every layer (ticket T30: "Three killed, sir, and 13 wounded"). */
export const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** "thirteen", "twenty-two"; from a hundred, the figures. */
export const numberWords = (n: number): string => NUMBER_WORDS[n] ?? (Number.isInteger(n) && n > 0 && n < 100 ? `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${NUMBER_WORDS[n % 10]}` : ""}` : String(n));

/** Men counted, in words past a hundred too: "a hundred and four". `numberWords` keeps the figures there, for tons and yards. */
export const countWords = (n: number): string => n < 100 || n > 999 ? numberWords(n) : `${n < 200 ? "a" : numberWords(Math.floor(n / 100))} hundred${n % 100 ? ` and ${numberWords(n % 100)}` : ""}`;
/** The first letter a capital, to begin a sentence. */
export const upperFirst = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** So many of them, all: "the sixty", "the hundred and twenty". */
export const theCount = (n: number): string => `the ${countWords(n).replace(/^a /, "")}`;

/**
 * A name's possessive: "the Furet's", and a name ending in s only the apostrophe, "the Deux Frères' pendant"
 * (ticket T30: "the Deux Frères's pendant").
 */
export const possessive = (name: unknown): string => (/s$/i.test(String(name)) ? `${String(name)}'` : `${String(name)}'s`);

/** "three knots", "a knot and a half", "half a knot": to the quarter knot, for every layer (moved from present/view.ts). */
export function knotsWords(kn: number): string {
  const quarters = Math.round(kn * 4), whole = Math.floor(quarters / 4), part = quarters % 4;
  const n = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][whole] ?? String(whole);
  const frac = ["", " and a quarter", " and a half", " and three quarters"][part] ?? "";
  if (whole === 0 && part) return `${["", "a quarter of a", "half a", "three quarters of a"][part]} knot`;
  return `${n}${frac} knot${whole === 1 && !part ? "" : "s"}`;
}

/** "about twenty minutes", "about a minute", "about an hour and a quarter": whole minutes, rounded up. */
export function aboutWords(seconds: number): string {
  const m = Math.max(1, Math.ceil(seconds / 60 - 1e-9));
  if (m === 1) return "about a minute";
  if (m < 60) return `about ${numberWords(m)} minutes`;
  const q = Math.round(m / 15), h = Math.floor(q / 4), part = ["", " and a quarter", " and a half", " and three quarters"][q % 4];
  return `about ${h === 1 ? "an hour" : `${numberWords(h)} hours`}${part}`;
}

/**
 * The master's doubt of his reckoning in his words (m): "a cable or two", "half a mile", "a mile and a half", "two
 * miles". In core so that the deck page can say the same of the charted shore's band (PovFrame.reckoned.doubt).
 */
export function withinWords(m: number): string {
  if (m <= 2 * (NAUTICAL_MILE / 10)) return "a cable or two";
  const nm = m / NAUTICAL_MILE;
  if (nm <= 0.6) return "half a mile";
  if (nm < 1.25) return "a mile";
  const h = Math.round(nm * 2) / 2, whole = Math.floor(h);
  if (h === 1.5) return "a mile and a half";
  return h > whole ? `${numberWords(whole)} and a half miles` : `${numberWords(whole)} miles`;
}

/** "the cutter", "the cutter and the launch", "the cutter, the jolly boat and the launch". */
export const listWords = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] ?? "");
