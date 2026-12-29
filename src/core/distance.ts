/**
 * Distances as a seaman gives them: in cables (a tenth of a nautical mile, about 185 m; see
 * docs/references/naval-glossary.md) or in nautical miles. Values are in nautical miles.
 */
import { numberWords } from "./words.ts";
/** How many of each unit make a nautical mile (divided, so 9.3 cables is exactly 0.93). */
const PER_MILE: Record<string, number> = { cable: 10, cables: 10, mile: 1, miles: 1, nm: 1 };

const DISTANCE = /(\d+(?:\.\d+)?|half an?|a couple of|an?|one) (cables?|miles?|nm)\b/i;

function amount(word: string): number {
  const w = word.toLowerCase();
  if (w === "a" || w === "an" || w === "one") return 1;
  if (w.startsWith("half")) return 0.5;
  if (w === "a couple of") return 2;
  return Number(w);
}

function read(m: RegExpExecArray): number | null {
  const nm = amount(m[1]!) / PER_MILE[m[2]!.toLowerCase()]!;
  return nm > 0 ? nm : null;
}

/** The distance the whole text gives ("9.3 cables", "half a mile"), or null. */
export function parseDistance(text: string): number | null {
  const m = new RegExp(`^${DISTANCE.source}$`, "i").exec(text.trim());
  return m ? read(m) : null;
}

/** The first distance given inside a longer text, with the words it took and where they start. */
export function findDistance(text: string): { nm: number; text: string; index: number } | null {
  const m = new RegExp(`(?:^|(?<=\\s))${DISTANCE.source}`, "i").exec(text);
  const nm = m && read(m);
  return m && nm ? { nm, text: m[0], index: m.index } : null;
}

const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;

/** A distance in words: cables under a mile, miles from a mile up. */
export function distanceWords(nm: number): string {
  if (nm < 1) {
    const c = round(nm * 10, 2);
    if (c === 0.5) return "half a cable";
    return `${c} cable${c === 1 ? "" : "s"}`;
  }
  const m = round(nm, 2);
  return `${m} mile${m === 1 ? "" : "s"}`;
}

/** A distance to be run, as it is said back (T266): "a mile", "half a mile", "two miles", "five cables", "9.3 cables". */
export function runWords(nm: number): string {
  const m = round(nm, 2), c = round(nm * 10, 2);
  if (m === 1) return "a mile";
  if (m === 0.5) return "half a mile";
  if (m === 1.5) return "a mile and a half";
  if (c === 1) return "a cable";
  if (m > 1 && Number.isInteger(m)) return `${numberWords(m)} miles`;
  return m < 1 && Number.isInteger(c) ? `${numberWords(c)} cables` : distanceWords(nm);
}

/**
 * A range as the eye judges it (nm): the coarser the further off (the-captains-view.md, "Range by
 * eye"). To the half cable inside five cables, the cable inside two miles, the half mile inside
 * five, the mile beyond.
 */
export function byEye(nm: number): number {
  const c = nm * 10;
  if (c < 5) return Math.round(c * 2) / 2 / 10;
  if (c < 20) return Math.round(c) / 10;
  return nm < 5 ? Math.round(nm * 2) / 2 : Math.round(nm);
}

/**
 * A range as an officer says it, in words and never a decimal (the deck worker's play, 2026-12-18: "1.25 cables",
 * "0.38 cables"): under a quarter cable in yards to the ten; then half a cable, a cable; whole and half cables to five;
 * whole cables to two miles; half miles to five; whole miles beyond. "forty yards", "a cable and a half", "seven
 * cables", "two and a half miles".
 */
export function rangeWords(nm: number): string {
  const c = nm * 10;
  if (c < 0.35) return `${numberWords(Math.max(1, Math.round((nm * YARDS_PER_MILE) / 10)) * 10)} yards`;
  if (c < 0.75) return "half a cable";
  if (c < 1.25) return "a cable";
  if (c < 5.25) {
    const h = Math.round(c * 2) / 2, whole = Math.floor(h);
    if (h === 1.5) return "a cable and a half";
    return h > whole ? `${numberWords(whole)} and a half cables` : `${numberWords(whole)} cables`;
  }
  if (Math.round(c) < 20) return `${numberWords(Math.round(c))} cables`;
  const m = nm < 5 ? Math.round(nm * 2) / 2 : Math.round(nm), whole = Math.floor(m);
  return m > whole ? `${numberWords(whole)} and a half miles` : `${numberWords(whole)} miles`;
}

/** Yards in a nautical mile (1852 m at 0.9144 m to the yard). */
const YARDS_PER_MILE = 1852 / 0.9144;
