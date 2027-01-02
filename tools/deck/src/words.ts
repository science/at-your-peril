/**
 * The deck page's words: the compass card's points, the slate, the clock. Pure, so they are unit
 * tested (test/deck/words.test.ts).
 */
import { clockWithSeconds } from "../../../src/core/clock.ts";
import { compassName } from "../../../src/core/angles.ts";
import { ladderPhrase, ladderSecondsLeft } from "../../../src/core/ladder.ts";
import type { Where } from "../../../src/orders/cabin.ts";
import type { CaptainView } from "../../../src/present/view.ts";
import { besides } from "../../../src/present/lying-to.ts";
import { alertLine, type Alert } from "../../../src/present/alerts.ts";

/** The nearest of the 32 points, short as a compass card writes it ("NbE"). */
export function compassPoint(deg: number): string {
  return compassName(deg).replace(" by ", "b");
}

/**
 * F6, the ladder (the user, 2026-12-17): the order that takes him the other way from where he is, or is going. It is
 * sent through the order line, so it is in the command log.
 */
/**
 * The walk shown in the middle of the view while he is on the ladder (T152): "Walking from the deck to your cabin...
 * 8", the whole game seconds left; null off the ladder. The count goes as the game's time goes: faster compressed,
 * still when paused.
 */
export function ladderWords(c: { at: Where; to: Where | null; arrives?: number; up?: number } | undefined, t: number): string | null {
  if (!c?.to || c.arrives === undefined) return null;
  return `${ladderPhrase(c.to, !!c.up)}... ${ladderSecondsLeft(c.arrives, t)}`;
}

/**
 * What the game says when he may not leave the deck or the chart because the clock is stopped (T231), without its brackets;
 * null when none of these lines says it. F6 is pressed with his eyes on the view, and the words panel's filter may be hiding
 * the line, so the page shows it where the walk is counted.
 */
export function ladderRefusal(lines: readonly string[]): string | null {
  for (const l of lines) { const m = /^\((The clock is stopped\b.*, then (?:go (?:below|on deck|aloft)|come down)\.)\)$/.exec(l.trim()); if (m) return m[1]!; }
  return null;
}

export function ladderOrder(c: { at: Where; to: Where | null } | undefined): "go below" | "go on deck" {
  const bound = c ? c.to ?? c.at : "deck";
  return bound === "deck" ? "go below" : "go on deck";
}

/** F7 (T312): aloft, or down from there; sent through the order line as F6 is. */
export function aloftOrder(c: { at: Where; to: Where | null } | undefined): "go aloft" | "come down from aloft" {
  return (c ? c.to ?? c.at : "deck") === "aloft" ? "come down from aloft" : "go aloft";
}

/** In the shrouds, going up or coming down, with the sea still before him; not on the ladder below. */
export function inShrouds(c: { at: Where; to: Where | null; up?: number } | undefined): boolean {
  return !!c?.to && ((c.to === "aloft" && c.at === "deck") || (c.up ?? 0) > 0);
}

/** The sweeps on the slate: how they stand, the speed ordered of them, and the most they will give her. */
const sweepsLine = (v: CaptainView): string => `${v.sweeps!.replace(/^getting the sweeps out/, "going out").replace(/^getting the sweeps ready/, "being got ready").replace(/^sweeps ready/, "ready").replace(/^laying in the sweeps/, "being laid in").replace(/^half the sweeps out/, "half of them out").replace(/^sweeps out/, "out")}${v.sweepsKn ? `; ${fmt(v.sweepsKn)} kn at the most` : ""}`;

/** The slate: what the captain is told of his own ship and his orders, line by line; his anchors' lines (A11) after. */
export function slateLines(v: CaptainView, anchors: readonly string[] = [], alerts: readonly Alert[] = [], soundings: readonly string[] = [], aim?: string): string[] {
  const lines = [
    `Head ${v.headingName}`,
    `Log ${fmt(v.speedKn)} kn`,
    // The last cast and the chart's depth, beside the log (T220, the user).
    ...soundings,
    `Wind ${v.wind.dirName}, ${v.wind.forceName} (force ${v.wind.force}), ${v.wind.relative}`,
    `${capital(v.pointOfSail)}; heel ${Math.round(Math.abs(v.heelDeg))}°`,
    `Sail: ${v.sails}`,
    // Beside the sail, and what they can do for her beside the log (the user's UAT, 2026-12-28).
    ...(v.sweeps ? [`Sweeps: ${sweepsLine(v)}`] : []),
  ];
  // What his written orders ask of him just now (all-on-the-page.md, P1).
  if (aim) lines.push(`Aim: ${aim}`);
  if (v.order) lines.push(`Order: ${v.order}`);
  // An order that is done and says over again what is set is not said twice.
  if (v.sailOrder && v.sailOrder !== v.sails) lines.push(`Sail order: ${v.sailOrder}`);
  const doing = besides(v);
  if (doing) lines.push(`Doing: ${doing}`);
  if (v.quarters) lines.push(v.quarters);
  if (v.colours) lines.push(`Colours: ${v.colours}`);
  // Another vessel's routine business (our boat in a prize's tow) is not the slate's (T145, the user).
  if (v.boats && !v.boatsRoutine) lines.push(v.boats);
  if (v.alongside) lines.push(`${v.alongside.name}: ${v.alongside.words}`);
  lines.push(...anchors);
  if (v.trial) {
    const n = v.trial.next;
    lines.push(`${v.trial.title}${v.trial.elapsed !== null ? `, ${duration(v.trial.elapsed)}` : ""}${v.trial.penalties ? `, ${v.trial.penalties} penalty` : ""}`);
    if (n) lines.push(`  next: ${n.name}${n.side ? ` to ${n.side}` : ""}, ${n.bearingName}, ${n.rangeCables} cables`);
  }
  for (const d of v.damage) lines.push(`Damage: ${d}`);
  // What cannot wait, flagged (T145): an open question about danger, a danger, the call for orders. Last, so that no line moves as it comes and goes.
  lines.push(...alerts.filter((a) => a.urgent).map((a) => `⚑ ${alertParts(a).text[0]}`));
  return lines;
}

/** An alert as its box has it: what he says, a paragraph to a line, and its answers, each a button; a thing numbered in what he says ("1. Who leads: I do, sir") is the button for its number. */
export function alertParts(a: Alert): { text: string[]; answers: { line: string; words: string; long?: true }[] } {
  const all = alertLine(a).split("\n"), numbered = (l: string) => { const n = /^(\d+)\. /.exec(l)?.[1]; return n !== undefined && a.answers.includes(n) ? n : null; };
  const things = all.flatMap((l) => { const n = numbered(l); return n ? [{ line: n, words: l, long: true as const }] : []; });
  return { text: all.filter((l) => !numbered(l)), answers: [...things, ...a.answers.filter((x) => !things.some((t) => t.line === x)).map((x) => ({ line: x, words: x }))] };
}

/** The clock: the ship's time of day as hh:mm:ss (T29), and its rate or that it is stopped. */
export function clockLine(t: number, rate: number, paused: boolean): string {
  return `${clockWithSeconds(t)}  ${paused ? "stopped" : `×${rate}`}`;
}

/** A length of time as h:mm:ss: a trial's time so far. */
function duration(t: number): string {
  const s = Math.max(0, Math.round(t)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

const fmt = (kn: number) => (Number.isInteger(kn) ? String(kn) : kn.toFixed(1));
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Who a line in the officers' words is from, as the server sends it (`LineKind` in src/cli/viz-server.ts). */
export type WordsKind = "captain" | "officer" | "officer-reply" | "ship" | "ship-reply";

/** The filters on the officers' words (the user, 2026-12-10), in the order the bar shows them. */
export const WORDS_FILTERS = [
  { id: "all", label: "All", short: "All" },
  { id: "orders", label: "Orders", short: "Ord." },
  { id: "captain", label: "Captain", short: "Capt." },
  { id: "officers", label: "Officers and crew", short: "Crew" },
  { id: "ship", label: "Ship", short: "Ship" },
  // What is open and wants the captain (T145): the alerts in place of the log's lines, each with its answers.
  { id: "alerts", label: "Alerts", short: "⚑" },
] as const;
export type WordsFilter = (typeof WORDS_FILTERS)[number]["id"];

/** Whether a line of this kind shows under this filter: "captain" is what he has said and the answers to it; under "orders" are his written orders, in the lines' place (orders-panel.ts). */
export function shownIn(filter: WordsFilter, kind: string | undefined): boolean {
  switch (filter) {
    case "all": return true;
    case "captain": return kind === "captain" || kind === "officer-reply" || kind === "ship-reply";
    case "officers": return kind === "officer" || kind === "officer-reply";
    case "ship": return kind === "ship" || kind === "ship-reply";
    case "orders": case "alerts": return false;
  }
}

/**
 * Which sides' guns are run out, from the quarters line of the captain's view ("At quarters, cleared
 * for action; starboard guns run out, larboard cast loose", "...; guns partly run out"): for the
 * picture of the guns at their ports.
 */
export function gunsOut(quarters: string | null | undefined): { larboard: boolean; starboard: boolean } {
  if (!quarters) return { larboard: false, starboard: false };
  const both = /;\s*guns (partly )?run out/.test(quarters);
  return {
    starboard: both || /starboard guns (partly )?run out/.test(quarters),
    larboard: both || /larboard (guns )?(partly )?run out/.test(quarters),
  };
}

/** Her state after her name, if she has struck (T154): " · struck", " · prize". */
const struckAfter = (t: { struck?: string }) => (t.struck ? ` · ${t.struck}` : "");

/** A vessel's words on her mark (T150): her letter, while she is a stranger, before what our people call her; then her state if she has struck (T154). */
export function markName(t: { name: string; tag?: string; struck?: string }): string {
  return (t.tag ? `${t.tag}, ${t.name}` : capital(t.name)) + struckAfter(t);
}

/** What the lookout aloft has in sight and the deck has not, on the ribbon: he sees her now, and first saw her so long since. */
export function mastheadMark(r: { name: string; tag?: string; ago: number }): string {
  const n = Math.floor(r.ago / 60);
  return `in sight from the masthead: ${markName(r)}, ${n < 1 ? "just seen" : `first seen ${n} min ago`}`;
}

/** A sail's words pencilled on the chart (T150): her letter while she is a stranger, else as she was called; then her state if she has struck (T154). */
export function pencilName(m: { name: string; tag?: string; struck?: string }): string {
  return (m.tag ?? m.name) + struckAfter(m);
}

/** What a click on her puts in the order line (T150): her letter while she is a stranger, else her name. */
export function orderName(t: { name: string; tag?: string; struck?: string }): string {
  return t.tag ?? t.name.replace(/^a /, "the ");
}
