/**
 * Reading the values of an order once its verb is known (step 4 of the layered parse).
 * `parseX` reads text that must be exactly the value (the lexicon's strict mode); `findX` looks
 * for the value anywhere in a longer line (after Jev has named the verb), and gives up if it
 * finds none or two different ones.
 */
import { canonicalSails, type SailWork } from "../ship/groups.ts";
import { POINT } from "../core/angles.ts";
import { findDistance as findRun } from "../core/distance.ts";
import type { Hand } from "../core/marks.ts";
import type { SailChange } from "../ship/plans.ts";
import { findObject } from "../objects/objects.ts";
import type { ParseContext } from "./context.ts";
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
  ["clew-up", /\b(?:clew|haul|brail)(?:ed|ing)? (?:up|down|in)\b/],
  ["furl", /\b(?:furl|hand|stow|douse|take in)(?:ed|ing)?\b/],
  ["reef", /\breef\b/],
  ["set", /\b(?:set|sheet home|loose)\b/],
];

/**
 * Work on sails named anywhere in the words: the work by its verb, and the sails by the longest
 * run of words that names them ("the topgallant sails" before "sails"). Null if either is missing.
 */
export function findSailWork(text: string): { work: SailWork; sails: string } | null {
  const t = plain(text);
  const work = SAIL_WORK_WORDS.find(([, re]) => re.test(t))?.[0];
  if (!work) return null;
  const words = t.replace(/\b(?:sheets?|halyards?)\b/g, "").split(" ").filter(Boolean);
  let best: string | null = null, bestLen = 0;
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(4, words.length - i); n > bestLen - 1 && n > 0; n--) {
      const run = words.slice(i, i + n).join(" ");
      const found = canonicalSails(run) ?? (work === "let-fly" ? canonicalSails(`${run}s`) : null);
      if (found && n > bestLen) { best = found; bestLen = n; }
    }
  }
  return best ? { work, sails: best } : null;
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
  return findObject(ctx.marks, text)?.id ?? null;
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
  const ids = new Set(ctx.marks.filter((m) => mentions(m).some((n) => t.includes(` ${n} `))).map((m) => m.id));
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
