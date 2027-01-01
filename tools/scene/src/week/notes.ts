/**
 * What the officers told him in council, beside each place on the chart and by itself (docs/design/the-council.md, "The notes"; T309): a captain's memorandum, each thing under what it bears on, with the name of the man who said it.
 */
import type { WeekAt } from "../../../../src/cli/week-flow.ts";
import { notesOfWhat } from "../../../../src/exercise/notes-word.ts";
import type { NoteGroup, SaidOf } from "../../../../src/exercise/council-notes.ts";

function el(tag: string, words = "", cls = ""): HTMLElement { const e = document.createElement(tag); e.textContent = words; if (cls) e.className = cls; return e; }
const list = (said: readonly SaidOf[]): HTMLElement => { const ul = el("ul"); for (const s of said) { const li = el("li"); li.append(el("b", `${s.by}${s.when ? `, ${s.when}` : ""}. `), s.words); ul.append(li); } return ul; };
const group = (g: NoteGroup): HTMLElement[] => [el("h3", g.title), list(g.said)];

/** The notes of one place; nothing, if nobody has spoken of it. */
export function notesOfPlace(now: WeekAt, id: string): HTMLElement[] {
  const gs = now.notes.places[id as keyof WeekAt["notes"]["places"]]; if (!gs) return [];
  const box = el("div", "", "notes"); box.append(el("p", "What your officers told you of it", "head"), ...gs.flatMap(group)); return [box];
}
/** And those that are of no one place, always to be read, with the night that she is wanted at the cove. */
export function notesOfWeek(now: WeekAt): HTMLElement[] { return [el("h2", "Notes of the week"), el("p", now.notes.cove), ...(now.notes.general.length ? [list(now.notes.general)] : [])]; }
/** Where he types `notes`, or `notes brehat`, on the page: what to open, by its name or its number; "" for those of the week; undefined, if it is another line. */
export function notesAsked(now: WeekAt, line: string): string | undefined {
  const of = notesOfWhat(line), plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); if (of === undefined) return undefined;
  return now.chart.places.find((p) => String(p.n) === of || plain(p.name) === plain(of))?.id ?? "";
}
