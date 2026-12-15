/** Numbers in words, for the officers' speech: one place for every layer (ticket T30: "Three killed, sir, and 13 wounded"). */
export const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** "thirteen", "twenty-two"; from a hundred, the figures. */
export const numberWords = (n: number): string => NUMBER_WORDS[n] ?? (Number.isInteger(n) && n > 0 && n < 100 ? `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${NUMBER_WORDS[n % 10]}` : ""}` : String(n));

/**
 * A name's possessive: "the Furet's", and a name ending in s only the apostrophe, "the Deux Frères' pendant"
 * (ticket T30: "the Deux Frères's pendant").
 */
export const possessive = (name: unknown): string => (/s$/i.test(String(name)) ? `${String(name)}'` : `${String(name)}'s`);

/** "about twenty minutes", "about a minute", "about an hour and a quarter": whole minutes, rounded up. */
export function aboutWords(seconds: number): string {
  const m = Math.max(1, Math.ceil(seconds / 60 - 1e-9));
  if (m === 1) return "about a minute";
  if (m < 60) return `about ${numberWords(m)} minutes`;
  const q = Math.round(m / 15), h = Math.floor(q / 4), part = ["", " and a quarter", " and a half", " and three quarters"][q % 4];
  return `about ${h === 1 ? "an hour" : `${numberWords(h)} hours`}${part}`;
}
