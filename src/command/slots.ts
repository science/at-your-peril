/**
 * Reading the values of an order once its verb is known (step 4 of the layered parse).
 * `parseX` reads text that must be exactly the value (the lexicon's strict mode); `findX` looks
 * for the value anywhere in a longer line (after Jev has named the verb), and gives up if it
 * finds none or two different ones.
 */
import { canonicalSails, type SailWork } from "../ship/groups.ts";
import { POINT } from "../core/angles.ts";
import { findDistance as findRun, parseDistance } from "../core/distance.ts";
import { parseCourse } from "./compass.ts";
import type { Hand } from "../core/marks.ts";
import type { SailChange } from "../ship/plans.ts";
import { findObject, nameKey } from "../objects/objects.ts";
import type { ParseContext } from "./context.ts";
import type { StationPart, StationPosition } from "../orders/directive.ts";
import { normalise } from "./normalise.ts";

// ---- amounts of a turn ("two points", "ten degrees") ----

const AMOUNT = /(?:^|\s)(half a point|a couple of points|(?:a|1) point|(\d+(?:\.\d+)?) points?|(\d+(?:\.\d+)?) degrees?)(?=\s|$)/;

function amountOf(m: RegExpExecArray): number {
  if (m[1] === "half a point") return POINT / 2;
  if (m[1] === "a couple of points") return 2 * POINT;
  if (m[2]) return Number(m[2]) * POINT;
  if (m[3]) return Number(m[3]);
  return POINT;
}

/**
 * A bare number in a turn is degrees ("port 15", "fall off the wind 10"), as a helmsman takes
 * it; points are always said as points. Read only where the whole clause is a turn, never in a
 * longer line, where a bare number may be a course or a distance. No turn is above 180.
 */
const BARE = /^(\d+(?:\.\d+)?)$/;
const bare = (text: string) => {
  const m = BARE.exec(text.trim());
  return m && Number(m[1]) <= 180 ? Number(m[1]) : null;
};

export function parseAmount(text: string): number | null {
  const m = AMOUNT.exec(text);
  return m && m[0].trim() === text.trim() ? amountOf(m) : bare(text);
}

/** A turn's amount in a longer line; a bare number counts as degrees only if it is the line's only number. */
export function findAmount(text: string): number | null {
  const m = AMOUNT.exec(text);
  if (m) return amountOf(m);
  const numbers = text.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
  return numbers.length === 1 ? bare(numbers[0]!) : null;
}

// ---- steps of sail ("shorten sail", "more sail", "another reef") ----

const SAIL_STEPS: [SailChange, RegExp][] = [
  ["unreef", /\b(?:shake|let) (?:out )?(?:a |another |the )?reefs?\b/],
  ["reef", /\b(?:take|tie|put) (?:in )?(?:a|another) reef\b|\banother reef\b/],
  ["less", /\b(?:shorten|reduce)\b|\bless (?:sail|canvas)\b|\btake (?:in )?some (?:sail|canvas)\b/],
  ["more", /\bmore (?:sail|canvas)\b/],
];

/** The one step of sail the words ask for, if they ask for exactly one. */
/** What is to be done to sails, by the verb in the words: clew up, furl, set, let fly, reef. */
const SAIL_WORK_WORDS: [SailWork, RegExp][] = [
  ["let-fly", /\blet (?:fly|go)\b/],
  // "Up courses" (T125): the courses hauled up for action; "up" alone hauls up no other sail ("get the topsails up").
  ["clew-up", /\b(?:clew|haul|brail)(?:ed|ing)? (?:up|down|in)\b|\bup (?:the )?(?:courses|fore ?sail|main ?sail)\b|\b(?:courses|fore ?sail|main ?sail) up\b/],
  ["furl", /\b(?:furl|hand|stow|douse|take in)(?:ed|ing)?\b/],
  ["reef", /\breef\b/],
  ["set", /\b(?:set|sheet home|loose|let fall|haul aboard)\b/],
];

/**
 * Work on sails named anywhere in the words: the work by its verb, and the sails by the longest
 * run of words that names them ("the topgallant sails" before "sails"). Null if either is missing.
 */
const BOTH_COURSES = /\bfore(?: ?sail| course)?,? and (?:the )?main(?: ?sail| course)?\b(?! top| stay| royal)/;

export function findSailWork(text: string): { work: SailWork; sails: string } | null {
  const t = plain(text);
  const work = SAIL_WORK_WORDS.find(([, re]) => re.test(t))?.[0];
  if (!work) return null;
  // The fore and the main named together are the courses ("the foresail and mainsail", "the fore and main tacks").
  const sails = BOTH_COURSES.test(t) ? "courses" : sailsIn(t.replace(/\b(?:sheets?|halyards?)\b/g, ""), work === "let-fly");
  return sails ? { work, sails } : null;
}

/**
 * The sails named anywhere in the words, by the longest run of words that names them ("the topgallant
 * sails" before "sails"), as canonical words; null if none. `plural`: a single sail's name read as its
 * kind too ("let fly the topgallant sheets").
 */
export const findSails = (text: string, plural = false): string | null => sailsIn(plain(text), plural);

function sailsIn(text: string, plural: boolean): string | null {
  const words = text.split(" ").filter(Boolean);
  let best: string | null = null, bestLen = 0;
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(4, words.length - i); n > bestLen - 1 && n > 0; n--) {
      const run = words.slice(i, i + n).join(" ");
      const found = canonicalSails(run) ?? (plural ? canonicalSails(`${run}s`) : null);
      if (found && n > bestLen) { best = found; bestLen = n; }
    }
  }
  return best;
}

export function findSailStep(text: string): SailChange | null {
  const found = SAIL_STEPS.filter(([, re]) => re.test(text)).map(([by]) => by);
  return found.length === 1 ? found[0]! : null;
}

// ---- sides ----

const SIDE_WORDS: Record<string, Hand> = { starboard: "starboard", right: "starboard", larboard: "larboard", port: "larboard", left: "larboard" };
const SIGN: Record<Hand, number> = { starboard: 1, larboard: -1 };

export function parseSide(text: string): Hand | null {
  const t = text.replace(/^(to|towards) /, "");
  return SIDE_WORDS[t] ?? null;
}

/** The one side named anywhere in the text; null if none or both. */
export function findSide(text: string): Hand | null {
  const sides = new Set(text.split(" ").map((w) => SIDE_WORDS[w]).filter(Boolean));
  return sides.size === 1 ? [...sides][0]! : null;
}

/** "two points to starboard", "larboard a point": degrees off the heading, + = starboard. */
export function parseRelative(text: string): number | null {
  const m = AMOUNT.exec(text);
  if (!m) {
    // "port 15", "15 to starboard": a side and a bare number of degrees.
    const b = /^(.*?)\s*(?:^|\s)(\d+(?:\.\d+)?)\s*(.*)$/.exec(text.trim());
    const deg = b ? bare(b[2]!) : null;
    if (!b || deg === null) return null;
    const sideText = b[1] && !b[3] ? b[1] : b[3] && !b[1] ? b[3] : null;
    const side = sideText ? parseSide(sideText) : null;
    return side ? SIGN[side] * deg : null;
  }
  const before = text.slice(0, m.index).trim(), after = text.slice(m.index + m[0].length).trim();
  const sideText = before && !after ? before : after && !before ? after : null;
  const side = sideText ? parseSide(sideText) : null;
  return side ? SIGN[side] * amountOf(m) : null;
}

/** A relative turn anywhere in the text. */
export function findRelative(text: string): number | null {
  const amount = findAmount(text), side = findSide(text);
  return amount !== null && side ? SIGN[side] * amount : null;
}

// ---- sail plans ----

const PRESET_SYNONYMS: [RegExp, string][] = [
  [/\bt'?gallants\b/g, "topgallants"],
  [/\btop gallants\b/g, "topgallants"],
  [/\bsingle reefed\b/g, "reefed"],
];

const plain = (s: string) => {
  let t = normalise(s).text;
  for (const [re, to] of PRESET_SYNONYMS) t = t.replace(re, to);
  return t;
};

export function parsePreset(text: string, ctx: ParseContext): string | null {
  const t = plain(text).replace(/^(the|her) /, "");
  return ctx.presets.find((p) => plain(p) === t) ?? null;
}

/** The longest sail plan named anywhere in the text. */
export function findPreset(text: string, ctx: ParseContext): string | null {
  const t = ` ${plain(text)} `;
  const named = ctx.presets.filter((p) => t.includes(` ${plain(p)} `));
  named.sort((a, b) => plain(b).length - plain(a).length);
  return named[0] ?? null;
}

// ---- marks ----

/** The mark the whole text names ("no 1", "the weather mark"), if it is in sight. */
export function parseMark(text: string, ctx: ParseContext): string | null {
  // "The buoy", when there is only the one: his word for it, whatever it is called.
  if (/^(?:(?:the|that|this) )?bu?oy$/.test(text)) { const buoys = ctx.marks.filter((m) => !m.place && (/^\d+$/.test(m.id) || /\bbuoy\b/i.test(m.name))); if (buoys.length === 1) return buoys[0]!.id; }
  const m = findObject(ctx.marks, text);
  // A strange sail is not found by her own name, which is her id: only by what she is called aboard.
  if (m?.unnamed && ![m.name, ...m.aliases].some((n) => nameKey(n) === nameKey(text))) return null;
  return m?.id ?? null;
}

/** The ways a mark can be named inside a longer line. */
function mentions(m: ParseContext["marks"][number]): string[] {
  const names = [m.name, ...m.aliases].map((n) => normalise(n).text.replace(/^the /, ""));
  if (/^\d+$/.test(m.id)) names.push(`no ${m.id}`, `number ${m.id}`, `buoy ${m.id}`);
  return names;
}

/** The one mark named anywhere in the text; null if none or more than one. */
export function findMark(text: string, ctx: ParseContext): string | null {
  const t = ` ${text} `;
  // "The hoy's weather side" names the hoy.
  const ids = new Set(ctx.marks.filter((m) => mentions(m).some((n) => t.includes(` ${n} `) || t.includes(` ${n}'s `))).map((m) => m.id));
  return ids.size === 1 ? [...ids][0]! : null;
}

// ---- distances ----

/** A distance in cables or miles anywhere in the text, or else a bare trailing number of miles ("beat to ne 5"). */
export function findDistance(text: string): number | null {
  const run = findRun(text);
  if (run) return run.nm;
  const trailing = /(?:^|\s)(\d+(?:\.\d+)?)$/.exec(text);
  return trailing ? Number(trailing[1]) : null;
}

// ---- keeping station: distances, rates, "until", stations ----

/** Metres to a tenth: what the station orders hold. */
const tenth = (m: number) => Math.round(m * 10) / 10;

/**
 * The period's distance words, in metres (docs/references/station-keeping.md): half pistol shot,
 * pistol shot, half musket shot, musket shot, within hail, point-blank and gunshot of a great gun.
 */
const SHOT: [string, number][] = [
  ["half (?:a )?pistol shot", 20], ["(?:a )?pistol shot", 40], ["half (?:a )?musket shot", 90], ["(?:a )?musket shot", 180],
  ["hail", 150], ["point blank(?: range)?", 275], ["long (?:gun ?shot|range)", 1200], ["(?:a )?(?:gun ?shot|cannon shot)", 750],
];
const AMOUNT_WORDS = "\\d+(?:\\.\\d+)?|[¼½¾]|a couple of|half an?|a half|a quarter of an?|a quarter|quarter of an?|half|an?";
const UNIT_M: Record<string, number> = { cable: 185.2, mile: 1852, yard: 0.9144, fathom: 1.8288 };
/** A distance, as a regular-expression source with no capturing groups. */
const DIST = `(?:(?:${AMOUNT_WORDS}) (?:cables?|miles?|yards?|fathoms?)|${SHOT.map(([w]) => w).join("|")})`;

function amountWord(w: string): number {
  if (/^\d/.test(w)) return Number(w);
  if (w === "¼") return 0.25;
  if (w === "¾") return 0.75;
  if (w === "½" || w.includes("half")) return 0.5;
  if (w === "a couple of") return 2;
  if (w.includes("quarter")) return 0.25;
  return 1;
}

/** The first distance named in the text, in metres, with the words it took and where they start. */
export function findStationDistance(text: string): { m: number; text: string; index: number } | null {
  const m = new RegExp(`(?:^|(?<= ))(?:(${AMOUNT_WORDS}) (cable|mile|yard|fathom)s?|(${SHOT.map(([w]) => `(?:${w})`).join("|")}))(?= |$)`).exec(text);
  if (!m) return null;
  if (m[1]) return { m: tenth(amountWord(m[1]) * UNIT_M[m[2]!]!), text: m[0], index: m.index };
  const shot = SHOT.find(([w]) => new RegExp(`^(?:${w})$`).test(m[3]!))!;
  return { m: shot[1], text: m[0], index: m.index };
}

/** "at a knot", "at half a knot", "at 1.5 knots", "at a rate of 2 knots". */
const RATE = new RegExp(`(?:^| )at (?:a rate of |a speed of )?(${AMOUNT_WORDS}) knots?(?= |$)`);
/** "until we are a cable off", "to 3 cables", "to within hail of", "until 1 cable distant". */
const UNTIL = new RegExp(`(?:^| )(?:until|till|til|to within|within|to|down to|out to) (?:we are |we're |we re |she is |she's |it is |we have (?:closed|opened) to |we've (?:closed|opened) to )?(${DIST})(?: (?:off|distant|away|apart|of|from|clear))?(?= |$)`);
/** The same, said otherwise (Jev-only, T148): "a cable short of her", "till there's 3 cables between us". */
const UNTIL_SAID: RegExp[] = [
  new RegExp(`(?:^| )(?:and )?(?:stop gaining |stop |heave to |lie to )?(${DIST}) short of(?: (?:her|she|it))?(?= |$)`),
  new RegExp(`(?:^| )(?:until|till|til) (?:there's|there is|there are|there be) (${DIST}) between us(?= |$)`),
];
/** "Bring us up 2 cables off the hoy": the distance to close to, when no station takes it ("abeam a cable off"). */
const OFF = new RegExp(`(?:^| )(${DIST}) off(?= |$)`);
/** A rate of closing or opening given loose, once a distance says it is one: "a knot or so", "a knot quicker than she goes". */
const LOOSE_RATE = new RegExp(`(?:^| )(${AMOUNT_WORDS}) knots?(?: or so)?(?: (?:quicker|faster|slower) than (?:she goes|her|she is))?(?= |$)`);


const POSITIONS: RegExp[] = [
  // "Ahead of us" is ours, not hers (Jev-only, T148).
  new RegExp(`(?:^| )(?:(${DIST}) )?(astern|ahead|behind)(?! of us(?: |$))(?: of)?(?: (${DIST}) (?:back|astern))?(?= |$)`),
  new RegExp(`(?:^| )(?:(${DIST}) )?(?:on|off|upon) (?:the )?(?:(lee|weather|starboard|larboard|port) )?(beam|quarter|bow)(?: (?:at )?(${DIST})(?: off)?)?(?= |$)`),
  new RegExp(`(?:^| )(?:(${DIST}) )?(abeam|(?:on|upon) our (?:beam|broadside))(?: of)?(?: (?:at )?(${DIST})(?: off)?)?(?= |$)`),
];

const KNOTS = `(${AMOUNT_WORDS}) knots?`;
const LEAD = "(?:(?:make|keep|hold|go|sail|run|do|maintain) )?";
/** Her speed and so much over: "@" stands for the vessel. */
const OVER: RegExp[] = [
  `^give (?:me )?${KNOTS} (?:on|over|upon) @$`,
  `^${LEAD}${KNOTS} (?:more than|faster than|quicker than|over|above|better than) @(?: speed)?$`,
  `^gain (?:on|upon) @ (?:at|by) ${KNOTS}$`,
  `^gain ${KNOTS} (?:on|upon) @$`,
  `^(?:draw|pull|go|forge) ahead of @ (?:at|by) ${KNOTS}$`,
  `^fore ?reach (?:on|upon) @ (?:at|by) ${KNOTS}$`,
  `^@ speed (?:and|plus) ${KNOTS}(?: over| more)?$`,
].map((x) => new RegExp(x));
/** Her speed less so much. */
const UNDER: RegExp[] = [
  `^give @ ${KNOTS} (?:on|over|upon)(?: us| me)?$`,
  `^${LEAD}${KNOTS} (?:less than|slower than|under|below) @(?: speed)?$`,
  `^let @ gain ${KNOTS}(?: on| upon)?(?: us)?$`,
  `^let @ gain(?: on| upon)?(?: us)? (?:at|by) ${KNOTS}$`,
  `^(?:drop|fall) astern of @ (?:at|by) ${KNOTS}$`,
  `^@ speed (?:less|minus) ${KNOTS}$`,
].map((x) => new RegExp(x));

/**
 * A speed relative to a vessel's (alongside-by-hand.md, A10): "give us a knot on the hoy", "half a
 * knot slower than her". The whole clause is read, the vessel by name or as "her" (`vessel`
 * undefined: the caller says which she is). `gainKn` is over her speed, or under it (less than 0).
 */
export function readGain(text: string, ctx: ParseContext): { vessel?: string; gainKn: number } | null {
  let t = ` ${text} `, vessel: string | undefined;
  const names = ctx.marks.flatMap((m) => mentions(m).map((n) => ({ id: m.id, n }))).sort((a, b) => b.n.length - a.n.length);
  for (const { id, n } of names) {
    const re = new RegExp(` (?:the )?${escapeRe(n)}(?:'s)?(?= )`);
    if (re.test(t)) { t = t.replace(re, " @"); vessel = id; break; }
  }
  if (vessel === undefined) {
    if (!/ (?:her|she|hers) /.test(t)) return null;
    t = t.replace(/ (?:her|she|hers) /, " @ ");
  }
  t = t.trim().replace(/ +/g, " ");
  for (const [list, sign] of [[OVER, 1], [UNDER, -1]] as const) {
    for (const re of list) {
      const m = re.exec(t);
      if (m) return { ...(vessel === undefined ? {} : { vessel }), gainKn: sign * amountWord(m[1]!) };
    }
  }
  return null;
}

/** A number of knots anywhere in the words, once the order is known: "four knots", "a knot", "half a knot". */
export function findKnots(text: string): number | null {
  const m = new RegExp(`(?:^| )(${AMOUNT_WORDS}) knots?(?= |$)`).exec(text);
  return m ? amountWord(m[1]!) : null;
}

/** How far astern "follow the hoy" keeps station when no distance is given: two cables (m). */
export const FOLLOW_ASTERN = 370.4;

const OWN_SPEED = new RegExp(
  "^(?:(?:make|give|hold|keep|maintain|do|go|steady)(?: me)?(?: at| to)?|(?:bring|slow|ease|reduce|increase|work up|work)(?: speed)?(?: down| up)?(?: to)?)"
  + " (?:a speed of |speed of )?(\\d+(?:\\.\\d+)?) knots?(?: through the water| by the log)?$");
/** The speed alone: "4 knots", "1 knot speed", "a speed of 3 knots" (T223, the user's play). */
const BARE_SPEED = /^(?:(?:a )?speed (?:of |to )?)?(\d+(?:\.\d+)?) knots?(?: speed| of speed)?$/;
/** A speed of our own, through the water: "make four knots", "hold her at 3.5 knots" ("her" and "us" are gone from the words by now). */
export function readOwnSpeed(text: string): number | null {
  const m = OWN_SPEED.exec(text) ?? BARE_SPEED.exec(text);
  if (!m) return null;
  const kn = Number(m[1]);
  return kn > 0 && kn <= 15 ? kn : null;
}

/** What a station order's words hold, once its verb is taken away: the vessel, a rate, a distance, a station. */
export interface StationWords {
  vessel?: string;
  rateKn?: number;
  until?: number;
  position?: StationPosition;
  /** The words no reading took. */
  rest: string[];
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Read the words of a station order: each value is taken out of the text, and what is left is returned. */
export function readStationWords(text: string, ctx: ParseContext): StationWords {
  let t = ` ${text} `;
  const out: StationWords = { rest: [] };
  const take = (re: RegExp): RegExpExecArray | null => {
    const m = re.exec(t);
    if (m) t = `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`.replace(/ +/g, " ");
    return m;
  };
  // The vessel, by her longest name first, possessive or not: "the hoy's lee beam".
  const names = ctx.marks.flatMap((m) => mentions(m).map((n) => ({ id: m.id, n }))).sort((a, b) => b.n.length - a.n.length);
  for (const { id, n } of names) {
    if (take(new RegExp(` (?:the )?${escapeRe(n)}(?:'s)?(?= )`))) { out.vessel = id; break; }
  }
  const rate = take(RATE);
  if (rate) out.rateKn = amountWord(rate[1]!);
  const until = take(UNTIL) ?? UNTIL_SAID.reduce<RegExpExecArray | null>((m, re) => m ?? take(re), null);
  if (until) out.until = findStationDistance(until[1]!)!.m;
  for (const re of POSITIONS) {
    const m = take(re);
    if (!m) continue;
    const [lead, a, b, c] = re === POSITIONS[1] ? [m[1], m[2], m[3], m[4]] : [m[1], undefined, m[2], m[3]];
    const part = (b === "behind" ? "astern" : b === "abeam" || b?.endsWith(" our beam") || b?.endsWith(" our broadside") ? "beam" : b) as StationPart; // "on our beam": she on ours, we on hers
    const pos: StationPosition = { part };
    if (a) pos.side = a === "port" ? "larboard" : (a as StationPosition["side"]);
    const range = lead ?? c;
    if (range) pos.range = findStationDistance(range)!.m;
    out.position = pos;
    break;
  }
  const off = !out.position && out.until === undefined ? take(OFF) : null;
  if (off) out.until = findStationDistance(off[1]!)!.m;
  if (out.until !== undefined && out.rateKn === undefined) {
    const loose = take(LOOSE_RATE);
    if (loose) out.rateKn = amountWord(loose[1]!);
  }
  out.rest = t.split(" ").filter(Boolean);
  return out;
}

/**
 * "A mile north of the cove", "two cables east of No. 1", "a mile and a half to the northwest of the cove": a point a
 * distance from a mark or place on a compass bearing from it (J6's UAT), the words before "of" all distance and
 * direction. Null otherwise.
 */
export function findOffPlace(text: string, ctx: ParseContext): { target: string; off: { bearing: number; nm: number } } | null {
  const said = normalise(text).text, of = said.lastIndexOf(" of ");
  // "A mile off the cove", "within two miles of the cove": no bearing given, it is to seaward (a playtest, 2026-12-26).
  const out = /^(?:.* )?(?:about |within )?((?:\S+ ){1,6}?\S+) (?:off|from|of|out from|out of) (.+)$/.exec(said), from_ = out ? parseMark(out[2]!, ctx) : null;
  const seaward = from_ ? ctx.marks.find((m) => m.id === from_)?.seaward : undefined;
  if (out && seaward !== undefined) {
    const words = said.slice(0, said.length - out[2]!.length).replace(/ (?:off|from|of|out from|out of) $/, "").split(" ");
    for (let i = 0; i < words.length; i++) { const nm = parseDistance(words.slice(i).join(" ")); if (nm !== null && nm > 0) return { target: from_!, off: { bearing: seaward, nm } }; }
  }
  if (of < 0) return null;
  const head = said.slice(0, of).split(" "), target = parseMark(said.slice(of + 4), ctx);
  if (!target) return null;
  // The distance may follow the verb's words ("take us to a mile north of ..."): each start, the longest first.
  for (let from = 0; from < head.length - 1; from++) {
    for (let k = from + 1; k < head.length; k++) {
      const nm = parseDistance(head.slice(from, k).join(" ")), bearing = parseCourse(head.slice(k).join(" ").replace(/^to (?:the )?/, ""));
      if (nm !== null && nm > 0 && bearing !== null) return { target, off: { bearing, nm } };
    }
  }
  return null;
}

/** The same order among other words, for after Jev's fire verb or the model's fire kind (T107): its words decide. */
/**
 * A broadside held for the captain's word (T130, 3), in the words after a fire verb or cease fire: "stand by", "on my
 * word", "till I give the word", "wait for my order", "load and hold". The model and Jev have no verb of their own for it
 * (rerecord-queue.md): these words decide, as BY_BROADSIDES_SAID does for firing by broadsides.
 */
export const HELD_SAID = /\bstand by\b|\bwhen i (?:say(?: so)?|give (?:the |my |you the )?(?:word|order))\b|\bon my (?:word|order|command)\b|\b(?:till|until|for|wait for) (?:i give (?:the |my |you the )?(?:word|order)|my (?:word|order|command))\b|\bload and (?:run out and )?hold\b/;
export const BY_BROADSIDES_SAID = /\b(?:by|in) (?:full )?broadsides\b|\bhold (?:\w+ )?(?:fire|guns) (?:for|till|until) (?:\w+ )?(?:full )?broadsides?\b|\bbroadsides (?:as|when) (?:\w+ )?(?:are |is )?ready\b|\b(?:each|every) broadside\b(?: \w+){0,6} ready\b/;
