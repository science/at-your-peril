/**
 * Distances as a seaman gives them: in cables (a tenth of a nautical mile, about 185 m; see
 * docs/references/naval-glossary.md) or in nautical miles. Values are in nautical miles.
 */
/** How many of each unit make a nautical mile (divided, so 9.3 cables is exactly 0.93). */
const PER_MILE: Record<string, number> = { cable: 10, cables: 10, mile: 1, miles: 1, nm: 1 };

const DISTANCE = /(\d+(?:\.\d+)?|half an?|an?|one) (cables?|miles?|nm)\b/i;

function amount(word: string): number {
  const w = word.toLowerCase();
  if (w === "a" || w === "an" || w === "one") return 1;
  if (w.startsWith("half")) return 0.5;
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

/** A range in words as the deck gives it: cables under two miles, miles from two up ("4.5 cables", "a cable", "2.5 miles"). */
export function rangeWords(nm: number): string {
  if (nm >= 2) return `${round(nm, 2)} miles`;
  const c = round(nm * 10, 2);
  return c === 0.5 ? "half a cable" : c === 1 ? "a cable" : `${c} cables`;
}
