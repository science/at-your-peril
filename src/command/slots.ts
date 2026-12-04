/**
 * Reading the values of an order once its verb is known (step 4 of the layered parse).
 * `parseX` reads text that must be exactly the value (the lexicon's strict mode); `findX` looks
 * for the value anywhere in a longer line (after Jev has named the verb), and gives up if it
 * finds none or two different ones.
 */
import { POINT } from "../core/angles.ts";
import { findDistance as findRun } from "../core/distance.ts";
import type { Hand } from "../core/marks.ts";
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

export function parseAmount(text: string): number | null {
  const m = AMOUNT.exec(text);
  return m && m[0].trim() === text.trim() ? amountOf(m) : null;
}

export function findAmount(text: string): number | null {
  const m = AMOUNT.exec(text);
  return m ? amountOf(m) : null;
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
  if (!m) return null;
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
