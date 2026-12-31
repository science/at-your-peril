/**
 * "Proceed 1 mile", "keep going for 2 miles", "stay on this tack for half a mile", "carry on for ten minutes" (T230, T266): as she is, for a distance or
 * a time (orders/keep-on.ts). The distance by itself is that order too; a time by itself is none, and "carry on" with neither is the game's own command.
 */
import { findRun, parseRun } from "../core/distance.ts";
import type { Intent } from "../orders/directive.ts";
import { waitMinutes } from "./service-words.ts";

const HER_COURSE = "(?:(?:this|your|our|her|the|that) )?(?:(?:present|current|same) )?(?:course|heading|direction|tack|board)";
const GO_ON = "proceed|continue|(?:carry|go|keep|hold|run|sail|stand|press) on|keep going|keep straight(?: on)?|go forwards?|go ahead|go straight(?: on| ahead)?|ahead|sail|run|go|let her (?:run|go)(?: on)?|stay"
  + `|(?:hold|keep|keep to|stay on|keep on|continue on|proceed on|carry on on|maintain|stick to) ${HER_COURSE}|steady as (?:she|you) goe?s?|steady|(?:keep|hold) her (?:so|steady|as she (?:goes|is)|going)|as (?:she goes|(?:we|you) are)`;
const SO = `(?: (?:ahead|forwards?|onwards?|as (?:she|we|you|it) (?:goes|go|is|are)|(?:on|in|along) ${HER_COURSE}))?`;
const KEEP_ON = new RegExp(`^(?:(?:please )?(${GO_ON})${SO} ?(?:for )?(?:(?:another|a further) (?=\\d|half|an? ))?)?((?:\\d|half |an? |another ).*?)(?: (?:further|more|longer|straight ahead))?${SO}$`);

export function readKeepOn(text: string): Extract<Intent, { kind: "keep-on" }> | null {
  const m = KEEP_ON.exec(text);
  if (!m) return null;
  const said = m[2]!.replace(/^another /, "a "), nm = parseRun(said), minutes = nm === null && m[1] ? timeSaid(said) : null;
  return nm ? { kind: "keep-on", distanceNm: nm, ...held(text) } : minutes ? { kind: "keep-on", minutes, ...held(text) } : null;
}

/** Whether he named the tack or the course she is on. */
const held = (text: string): { hold?: "course" | "tack" } => (/\b(?:this|her|our|the|same|present|current) (?:tack|board)\b/.test(text) ? { hold: "tack" } : /\b(?:course|heading|direction)\b/.test(text) ? { hold: "course" } : {});

/** Minutes said with their unit: "10 minutes", "half an hour"; a bare number is none. */
const timeSaid = (said: string): number | null => (/\b(?:minutes?|mins?|hours?)\b/.test(said) ? waitMinutes(said) : null);

/** "For a mile", "for ten minutes", at the end of an order: what it runs for, and the words before it. */
export function endsWithRun(text: string): { before: string; distanceNm?: number; minutes?: number } | null {
  const m = /^(.*?) ?(?:\bfor )((?:another )?\S.*)$/.exec(text);
  if (!m) return null;
  const said = m[2]!.replace(/^another (?=\d)/, "").replace(/^another /, "a "), nm = parseRun(said), minutes = nm === null ? timeSaid(said) : null;
  return nm ? { before: m[1]!, distanceNm: nm } : minutes ? { before: m[1]!, minutes } : null;
}

const TIME = /(?:\d+(?:\.\d+)?|half an|a quarter of an|3 quarters of an|an?) (?:minutes?|mins?|hours?)(?: and a half)?/;
/** The distance or the time among the words of an order that Jev has read as holding her steady: as `readKeepOn`, in any order. */
export function findKeepOn(words: string): Extract<Intent, { kind: "keep-on" }> | null {
  // "Another mile", "this next half hour": as "a mile", "half an hour".
  const clause = words.replace(/\bhalf hour\b/g, "half an hour").replace(/\b(?:another|(?:the |this )?next) (?=\d|half|an? )/g, "").replace(/\b(?:another|next) (?=(?:mile|cable|hour)\b)/g, "a ");
  const run = findRun(clause);
  if (run) return { kind: "keep-on", distanceNm: run.nm, ...held(clause) };
  const time = TIME.exec(clause), minutes = time && waitMinutes(time[0]);
  return minutes ? { kind: "keep-on", minutes, ...held(clause) } : null;
}

/** "Pull her ahead", "move her up a little", "take us forward": a run with no distance said. He asks how far, and offers one: half a cable, as near as she can well be placed. */
const LITTLE = "a (?:little|bit|trifle|touch)(?: (?:way|more|further))?|some way|slowly|gently|handsomely";
const AHEAD = new RegExp(`^(?:pull|move|take|bring|get|shift|push|ease|nudge|haul|warp|row)(?: (?:her|us|the ship))?(?: (?:ahead|forwards?|further ahead)(?: (?:${LITTLE}))*| (?:on|up|along)(?: (?:${LITTLE}))+)$`);
export const HOW_FAR = "How far ahead, sir? A hundred yards?";
export const readHowFar = (text: string): Extract<Intent, { kind: "keep-on" }> | null => (AHEAD.test(text) ? { kind: "keep-on", distanceNm: parseRun("100 yards")! } : null);
