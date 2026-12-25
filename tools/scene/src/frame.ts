/**
 * What the page is told and what it says back, beyond the first evening's (docs/design/in-your-own-words.md): choices that are whole
 * wordings, which he may take, change or leave for his own; a talk at the inn; and the hour and the harbour there. Pure.
 */
import { OWN_WORDS_MOST } from "../../../src/exercise/letter.ts";
import type { EveningFrame } from "../../../src/exercise/evening.ts";
import type { Part } from "./hands.ts";

export type Hour = "day" | "evening" | "dusk" | "night" | number;
export interface SceneFrame extends Omit<EveningFrame, "beat" | "answer"> {
  beat: string;
  answer?: Part[];
  where?: "cabin" | "inn";
  hour?: Hour;
  harbour?: "flagship-lying" | "flagship-sailing" | "quiet";
  speaker?: string;
  /** What the other man says now, and all that passed before it. */
  said?: string[];
  log?: { who: string; words: string }[];
  /** The talk is over, and how: his step, stays, the flagship, or hurt. `lines` is then what came of it after. */
  end?: "step" | "stay" | "flag" | "hurt" | "cool" | "slips" | "parts";
}

/** The most letters of his own that are sent. */
export const LONGEST = OWN_WORDS_MOST;

/** "(Say nothing of her.)": a thing done and not words said, and sent as its number at once. */
export const isAct = (choice: string): boolean => /^\(.*\)$/.test(choice.trim());
export const actWords = (choice: string): string => choice.trim().slice(1, -1);

/** What goes back for his words: the number of a wording left as it was, or `=` and the words themselves. */
export function reply(words: string, choices: readonly string[]): string {
  const own = words.replace(/\s+/g, " ").trim().slice(0, LONGEST), n = choices.findIndex((c) => !isAct(c) && c.replace(/\s+/g, " ").trim() === own);
  return n >= 0 ? String(n + 1) : `=${own}`;
}

/** The hour as a number of the clock. */
export const hourOf = (h: Hour | undefined): number => (typeof h === "number" ? h : { day: 15.5, evening: 16.6, dusk: 17.4, night: 19.5 }[h ?? "day"]);

/** How late it may get while the word for the hour is the same. */
const UNTIL = { day: 16.3, evening: 16.9, dusk: 17.55, night: 21 };
/** The hour once one more thing has been said: what he is told, or, if that is what he was told before, a little later than it was. */
export const hourAfter = (was: number | null, h: Hour | undefined): number => (was === null || typeof h === "number" ? hourOf(h) : Math.max(was, hourOf(h), Math.min(was + 0.4, UNTIL[h ?? "day"])));

/** Straight quotation marks as a printer sets them: opening at the start or after a space, a dash or a bracket, and closing elsewhere. */
export const curled = (s: string): string => s.replace(/(^|[\s(\[\u2014\u2013-])"/g, "$1\u201c").replace(/"/g, "\u201d").replace(/(^|[\s(\[\u2014\u2013\u201c-])'/g, "$1\u2018").replace(/'/g, "\u2019");
