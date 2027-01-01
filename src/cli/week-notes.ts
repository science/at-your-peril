/**
 * The captain's notes of the council at the chart of the bay (docs/design/the-council.md, "The notes"; T309): in the terminal beside each place, and all together at the word `notes`; and for the chart's page (`WeekAt.notes`).
 * What they are and how long they hold is council-notes.ts.
 */
import { notesOf, type NoteGroup, type Notes, type SaidOf } from "../exercise/council-notes.ts";
import { soFar } from "../exercise/council.ts";
import { notesOfWhat } from "../exercise/notes-word.ts";
import { wrap } from "../exercise/intro.ts";
import type { DistrictId } from "../exercise/week-bay.ts";
import { weekChart } from "../exercise/week-chart.ts";
import { weekDays, type Week } from "../exercise/week.ts";
import { dayName } from "../exercise/week-day.ts";
import type { WeekFlow } from "./week-flow.ts";
import { placeIn, plain } from "./week-said.ts";

/** The notes as the page has them; `cove`: when she is wanted there, which is always to be read. */
export interface WeekNotes extends Notes { cove: string }
export const weekNotes = (week: Week): WeekNotes => ({ ...notesOf(week), cove: `She is wanted at the cove on the night of ${dayName(weekDays(week) + 1, false, week.first)}.` });
/** Whether there is anything to read. */
export const hasNotes = (week: Week): boolean => { const n = notesOf(week); return n.general.length > 0 || Object.keys(n.places).length > 0; };
/** What stands after the name of a place that has any. */
export const notedMark = (notes: Notes, d: DistrictId): string => (notes.places[d] ? " (Notes.)" : "");

const line = (s: SaidOf): string[] => wrap(`${s.by}${s.when ? `, ${s.when}` : ""}: ${s.words}`, "      ", "    ");
const groups = (gs: readonly NoteGroup[]): string[] => gs.flatMap((g) => [`  ${g.title}`, ...g.said.flatMap(line)]);
/** Under what is known of a place, what they said of it; nothing, if nobody has. */
export function placeNotes(week: Week, d: DistrictId): string[] { const gs = notesOf(week).places[d]; return gs ? ["WHAT THEY SAID OF IT", ...groups(gs), ""] : []; }

/** `notes`, or `notes brehat`, and what is answered; null for any other line. While the officers sit it is what they have said so far. */
export function notesLines(flow: WeekFlow, said: string): string[] | null {
  const of = notesOfWhat(said); if (of === undefined) return null;
  const week = flow.sitting ? soFar(flow.week, flow.sitting.council, flow.sitting.play) : flow.week, chart = weekChart(week), notes = weekNotes(week), named = (id: DistrictId) => chart.places.find((p) => p.id === id)!.name;
  if (of && !/^(the )?(council|week|officers)$/i.test(of)) {
    const p = /^\d+$/.test(of) ? chart.places[Number(of) - 1] : placeIn(chart, plain(of)); if (!p) return ["", ...wrap("(There is no place of that name on the chart. notes, by itself, reads all of them.)"), ""];
    const gs = notes.places[p.id]; return ["", ...(gs ? [p.name.toUpperCase(), ...groups(gs)] : wrap(`(They have told you nothing of ${p.name}.)`)), ""];
  }
  const ids = Object.keys(notes.places) as DistrictId[];
  return ["", "NOTES OF THE COUNCIL", "", ...wrap(notes.cove, "    ", "  "), ...notes.general.flatMap(line), ...ids.flatMap((id) => ["", named(id).toUpperCase(), ...groups(notes.places[id]!)]), ...(notes.general.length || ids.length ? [] : ["", ...wrap("(Your officers have told you nothing yet. council calls them, in the forenoon.)")]), ""];
}
