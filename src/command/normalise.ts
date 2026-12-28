/**
 * Step 1 of the layered parse: turn what the captain typed into plain lower-case words.
 * Addresses ("Master,", "Mr Hale") and politeness ("if you please") are removed, compass
 * contractions spelled out (nor'west → north west), and number words turned into digits.
 */
import type { Role } from "../orders/directive.ts";

export interface Normalised {
  text: string;
  to?: Role;
}

const ROLES: Record<string, Role> = {
  master: "master",
  helmsman: "helmsman",
  quartermaster: "helmsman",
  "officer of the watch": "officer-of-the-watch",
  "first lieutenant": "first-lieutenant",
};

/**
 * "Master," at the start, or ", Mr Hale" at the end; "tell the gunner to", "have the first lieutenant"
 * at the start (every-order-understood.md: the order goes to whoever carries it out). Other names
 * map to no particular role. The longer names come first, so that "master gunner" is not "master".
 */
const ADDRESS = "(master gunner|gunnery officer|gunnery lieutenant|first lieutenant|officer of the watch|signal midshipman|midshipman|master|helmsman|quartermaster|lieutenant|gunner|boatswain|bosun|mr\\.? [a-z]+|mister [a-z]+)";
const LEADING = new RegExp(`^${ADDRESS}\\s*,\\s*`, "i");
const TRAILING = new RegExp(`\\s*,\\s*${ADDRESS}\\s*[.!?]*$`, "i");
const TOLD = new RegExp(`^(?:tell|order|have|ask|get|pass the word to)\\s+(?:the\\s+)?${ADDRESS}\\s+(?:to\\s+)?`, "i");

const POLITE = /\b(if you please|please|thank you|thankee|sir)\b/g;
const OPENERS = /^(very well|now then|right then|well then|right(?! (?:a (?:bit|little|touch)|\d+ (?:points?|degrees?))\b)|(?:ok|okay|alright|oh)(?= \S))\b/;

/** "No, heave to", "yes, make for the cove": a refusal or a yes said before an order of his own (T90). The order is what is read; the comma is needed, and a word must follow ("No. 1" is a buoy). */
const REFUSED = /^\s*(?:no|nay|yes|aye|not yet)\s*(?:,\s*(?:sir|mr\.? [a-z]+)\s*)?[,;:.!]\s*(?:and\s+)?(?=[a-z])/i;

/** The rest of a line, after the officer told, that sends him to steady the men (T158). */
const SENT_TO_STEADY = /^(?:go (?:and )?)?steady\b|^(?:go )?(?:up )?(?:for'?r?ard|foward|forward|aft)\b/i;

export function normalise(line: string): Normalised {
  let s = line.trim().replace(REFUSED, "");
  let to: Role | undefined;
  for (const re of [TOLD, LEADING, TRAILING]) {
    const m = re.exec(s);
    // "Have Mr Lisle steady the bow guns": the officer told is the one sent, and stays in the order (T158).
    if (m && re === TOLD && SENT_TO_STEADY.test(s.slice(m[0].length))) continue;
    if (m) {
      to ??= ROLES[m[1]!.toLowerCase()];
      s = s.replace(re, "");
    }
  }
  s = s.toLowerCase()
    .replace(/°/g, " degrees ")
    // A French name said without its accents is the same name: "Deux Frères", "deux freres".
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/\bdegs?\b\.?/g, "degrees").replace(/\bpts?\b\.?/g, "points")
    .replace(/\b1\/4\b/g, "¼").replace(/\b1\/2\b/g, "½").replace(/\b3\/4\b/g, "¾")
    .replace(/\bno\.\s*(\d)/g, "no $1")
    .replace(/\b(?:[nsew]\.){1,3}/g, (m) => m.replace(/\./g, ""))
    .replace(/(\d)\.(\d)/g, "$1<dot>$2")
    .replace(/-/g, " ")
    // As a landsman says it: high water and low.
    .replace(/\b(high|low) tide\b/g, "$1 water")
    .replace(/\bnor'\s*/g, "north ").replace(/\bsou'\s*/g, "south ")
    // A point as charts and the deck's ribbon write it: "SWbW" is SW by W.
    .replace(/\b([nsew]{1,2})b([nsew])\b/g, "$1 by $2")
    .replace(/\bstu'?n'?s'?(?:ai)?ls\b|\bstuddingsails\b/g, "studding sails")
    // Forward as sailors say it and players type it (T158: "put Mr Lisle foward at the guns").
    .replace(/\b(?:for'?r?ard|foward|forwards)\b/g, "forward")
    // The chasse-marée as players spell it (the user's UAT, 2026-12-21: "the chassee-marie"); not "chase the Marie-Jeanne".
    .replace(/\bchass?e{1,2} mar(?:ie|ee|e|y)\b(?! jeanne)/g, "chasse maree")
    // "Fire both broadsides" (T147's offline words): a broadside each side, two orders joined by "and".
    .replace(/^fire (?:both (?:broadsides|sides)|(?:a |the )?broadsides? (?:on|to|from) both sides)$/, "fire the larboard broadside and fire the starboard broadside")
    // "Send both boats for the soldiers" (the pilot's channel): two orders likewise.
    .replace(/^send (?:in )?(?:both|the|both the|both of the|our) boats(?: in| ashore)? (?:for|to (?:fetch|bring off|take off)) (?:the )?(soldiers|royalists)(?= *[.!?]*$)/, "send the cutter for the $1 and send the jolly boat for the $1")
    .replace(/^send (?:in )?(?:both|the|both the|both of the|our) boats(?: (?:in|ashore|in again|again|to the beach))?(?= *[.!?]*$)/, "send the cutter and send the jolly boat")
    .replace(/^(?:(?:recall|call back|bring back|call in|get back) (?:both|all|the|both the|both of the|all the|our) boats(?: back)?|(?:call|bring|get) (?:both|all|the|both the|both of the|all the|our) boats back)(?= *[.!?]*$)/, "recall the cutter and recall the jolly boat")
    .replace(/[^a-z0-9'¼½¾<> ]+/g, " ")
    .replace(/<dot>/g, ".")
    .replace(/(^|\s)'+|'+(?=\s|$)/g, "$1")
    .replace(POLITE, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(OPENERS, "")
    .trim();
  return { text: andAHalf(numberWords(s)), to };
}

/**
 * "A cable and a half", "two miles and a half" (T82: the master says it so himself): the half after the unit, as
 * the figure before it, "1.5 cables".
 */
const AND_A_HALF = /\b(a|an|\d+(?:\.\d+)?) (cable|mile|knot|league|fathom|point|minute|hour)s? and a half\b/g;
function andAHalf(text: string): string {
  return text.replace(AND_A_HALF, (_m, n: string, unit: string) => `${(n === "a" || n === "an" ? 1 : Number(n)) + 0.5} ${unit}s`);
}

const UNITS: Record<string, number> = {
  zero: 0, oh: 0, nought: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
};
const TEENS: Record<string, number> = {
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const isNumberWord = (w: string) => w in UNITS || w in TEENS || w in TENS || w === "hundred";

/** Turn runs of number words into digits: "three three zero" → 330, "two and a half" → 2.5. */
export function numberWords(text: string): string {
  const words = text.split(" ");
  const out: string[] = [];
  for (let i = 0; i < words.length;) {
    if (!isNumberWord(words[i]!) || (words[i] === "oh" && !isNumberWord(words[i + 1] ?? ""))) {
      out.push(words[i++]!);
      continue;
    }
    const run: string[] = [];
    while (i < words.length) {
      const w = words[i]!;
      if (isNumberWord(w)) { run.push(w); i++; continue; }
      // "three hundred and thirty"; "two and a half"
      if (w === "and" && isNumberWord(words[i + 1] ?? "") && run.includes("hundred")) { i++; continue; }
      if (w === "and" && words[i + 1] === "a" && words[i + 2] === "half") { run.push("half"); i += 3; continue; }
      break;
    }
    out.push(runValue(run));
  }
  return out.join(" ");
}

function runValue(run: string[]): string {
  const half = run[run.length - 1] === "half";
  const ws = half ? run.slice(0, -1) : run;
  if (ws.length >= 2 && ws.every((w) => w in UNITS)) return ws.map((w) => UNITS[w]).join("");
  // "three thirty", "two forty five": a digit then a two-figure number, as courses are said.
  if (ws.length >= 2 && ws[0]! in UNITS && UNITS[ws[0]!]! > 0 && !ws.includes("hundred") && (ws[1]! in TENS || ws[1]! in TEENS)) {
    return String(UNITS[ws[0]!]! * 100 + plain(ws.slice(1)));
  }
  return String(plain(ws) + (half ? 0.5 : 0));
}

function plain(ws: string[]): number {
  let total = 0, cur = 0;
  for (const w of ws) {
    if (w === "hundred") { cur = (cur || 1) * 100; continue; }
    cur += UNITS[w] ?? TEENS[w] ?? TENS[w] ?? 0;
  }
  total += cur;
  return total;
}
