/**
 * Slips of the pen (docs/design/alongside-by-hand.md, A7; the user's decision): a word the game does
 * not know, of five letters or more, that is one slip from exactly one word it does know, is read
 * as that word. One slip is a letter dropped, added or changed, or two neighbours swapped.
 * "alonside" is "alongside"; "steet" could be "steer" or "sheet", so it is left alone.
 *
 * This module only proposes the corrected line. The caller takes it when the line as typed is not
 * understood and the corrected one is (`src/cli/session.ts`), and the officer's acknowledgement,
 * which names the order as he took it, is the captain's check.
 */

/** The shortest word a slip is looked for in: shorter words have too many neighbours. */
export const SLIP_MIN = 5;

/** Exactly one slip apart: a letter dropped, added or changed, or two neighbouring letters swapped. */
export function oneSlip(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true; // one letter changed
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // two swapped
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.slice(i) === long.slice(i + 1); // one letter dropped (or added)
}

/** "Bar poles", "bare pols" (the user's plays, 2026-12-26 to 29): words too short to be looked for one by one, and "bar" a word of its own among the sands. Together they are one thing. */
const BARE_POLES = /\b(?:bare?|bear|baer|bair) (?:poles?|pols?|polls?|poels?|boles?)\b/gi;

/**
 * The line with its slips put right, and each correction made (`[typed, read]`); null if there is
 * none to make. Only whole words of letters are looked at; case, figures and punctuation are kept.
 */
export function correctSlips(text: string, known: ReadonlySet<string>): { text: string; fixes: [string, string][] } | null {
  const fixes: [string, string][] = [];
  const poles = text.replace(BARE_POLES, (said) => { if (said.toLowerCase() !== "bare poles") fixes.push([said.toLowerCase(), "bare poles"]); return "bare poles"; });
  const out = poles.replace(/[A-Za-z']+/g, (word) => {
    const w = word.toLowerCase();
    if (w.length < SLIP_MIN || !/^[a-z]+$/.test(w) || known.has(w)) return word;
    let found: string | null = null;
    for (const k of known) {
      if (!oneSlip(w, k)) continue;
      if (found !== null) return word; // two candidates: left alone
      found = k;
    }
    if (found === null) return word;
    fixes.push([w, found]);
    return found;
  });
  return fixes.length ? { text: out, fixes } : null;
}

/**
 * Words of the orders' values that no phrase in the lexicon spells out: points of the compass,
 * measures, sides, sails and bearings. With the lexicon's own words, the deck orders' and the names
 * in sight, they are the words the game knows.
 */
export const VALUE_WORDS: readonly string[] = [
  "north", "south", "east", "west", "northeast", "northwest", "southeast", "southwest", "northerly", "southerly", "easterly", "westerly",
  "point", "points", "degree", "degrees", "cable", "cables", "mile", "miles", "yard", "yards", "fathom", "fathoms", "knot", "knots",
  "minute", "minutes", "half", "quarter", "couple", "three", "seven", "eight", "eleven", "twelve",
  "starboard", "larboard", "weather", "leeward", "windward", "ahead", "astern", "abeam", "alongside", "aboard", "abreast",
  "topsail", "topsails", "topgallant", "topgallants", "royal", "royals", "course", "courses", "spanker", "driver", "staysail", "staysails",
  "headsails", "foresail", "mainsail", "mizzen", "studding", "sails", "reefed", "double", "close", "plain", "poles", "storm",
  "speed", "heading", "station", "distance", "range", "until", "within", "motions", "faster", "slower", "after", "other",
  "about", "again", "further", "little", "there", "their", "under", "every", "everything", "regardless",
];
