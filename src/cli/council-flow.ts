/**
 * The officers' council in the week (docs/design/the-council.md, C3; T227): called from the chart of the bay, played by the lightbox's engine in the terminal or on its page, whichever the captain
 * answers from, and put away at any time. What was settled is on the chart from then on, and gone on with at a word on any later morning.
 */
import { wrap } from "../exercise/intro.ts";
import { begin, frameOf, play as playSaid, typedSaying, type Play, type Said } from "../exercise/lightbox.ts";
import { heardIn, keptLine, readIn } from "../exercise/own-words.ts";
import type { Ask } from "../core/questions.ts";
import { companyOf } from "../exercise/council-facts.ts";
import { agreeNext, planStands, type Stands } from "../exercise/council-plans.ts";
import { councilClosed, councilOf, type Council } from "../exercise/council.ts";
import { doing, standsReport } from "../exercise/council-words.ts";
import { firstLieutenantAway, type Choice } from "../exercise/week-day.ts";
import type { Week } from "../exercise/week.ts";
import type { SceneAt } from "./scene-server.ts";
import type { WeekFlow } from "./week-flow.ts";

/** The council as it is being held: the scene made for this morning, where it stands, and the numbers of what has been said. */
export interface Sitting { council: Council; play: Play; said: Said[] }

/** As it is offered on the chart (the user, 2026-12-25). */
export const CALL = "Call the officers to council, to consider your options.";
/** Whether they can be called this morning: once, for they have their duties. */
export const canCall = (week: Week): boolean => week.council?.day !== week.day;

/** What was settled, as it stands this morning: how the officers report it, and, unless it is off or all of it is done, the words by which it is gone on with, and what that comes to today. */
export function settledToday(week: Week): { report: string; label?: string; choice?: Choice } | null {
  const s = planStands(week); if (!s || s.plan.day === week.day) return s && s.state !== "broken" ? { report: "", ...going(week, s) } : null;
  return { report: standsReport(week, s, firstLieutenantAway(week) ? "Master" : "First lieutenant"), ...(s.state === "broken" || s.state === "done" ? {} : going(week, s)) };
}
const going = (week: Week, s: Stands) => ({ label: `${s.after ? "Go on to the next thing" : "Go on with what was settled"}: ${doing(week, s.today)}.`, choice: s.today });

/** He goes on with it at a word: what was only spoken of is settled by that. */
export const goOn = (week: Week): void => agreeNext(week);

/** What stands of the scene, in words, and what may be said. `held`: it is not to be broken off. */
export function playLines(p: Play, own = false, held = false): string[] {
  const f = frameOf(p), told = [...(f.answer ? [f.answer.words] : []), ...f.lines.map((l) => l.words)].flatMap((l) => ["", ...wrap(l)]);
  return f.end ? told : [...told, "", ...f.says.flatMap((s, i) => wrap(`${i + 1}. ${s.words}`, "     ", "  ")), "", ...wrap(f.own && own ? `(1 to ${f.says.length}, or say it in your own words, which are sent to Jev to be read; leave to break it off.)` : held ? (f.says.length > 1 ? `(Choose 1 to ${f.says.length}.)` : "(1 to go on.)") : `(Choose 1 to ${f.says.length}; leave to break it off.)`)];
}

/** The officers called. */
export function callCouncil(flow: WeekFlow): string[] {
  const council = councilOf(flow.week, companyOf(flow.career ?? null, flow.week)), play = begin(council.book);
  flow.sitting = { council, play, said: [] };
  return ["", `${council.book.title.toUpperCase()}  (${council.book.place})`, ...playLines(play)];
}

/** One line typed while they sit. `over`: they have gone, and the chart is before him again. */
export function councilLine(flow: WeekFlow, said: string): { lines: string[]; over?: true } {
  const st = flow.sitting!, heard = frameOf(st.play).own ? heardIn(said.trim()) : null, line = said.trim().toLowerCase(), k = /^\d+$/.test(line) ? Number(line) : typedSaying(st.play, line, true), n = frameOf(st.play).says.length;
  if (/^(leave|back|chart|skip|break( it)? off)$/.test(line)) { delete flow.sitting; return { lines: ["", "(You break it off, and nothing is settled.)"], over: true }; }
  if (!heard && (k < 1 || k > n)) return { lines: [`(Choose 1 to ${n}; leave to break it off.)`] };
  const it = heard ?? k; st.play = playSaid(st.play, [it]); st.said.push(it);
  const lines = playLines(st.play, flow.own);
  if (!st.play.end) return { lines };
  councilClosed(flow.week, st.council, st.play);
  flow.sat = councilAt(flow)!; delete flow.sitting;
  const now = settledToday(flow.week);
  return { lines: [...lines, "", ...wrap(now?.choice ? `(Settled: ${doing(flow.week, now.choice)}. Type go for that, or chart for the chart of the bay: any other day's work may still be chosen.)` : "(Nothing is settled. The chart of the bay is before you: type chart to see it again.)")] };
}

/**
 * The captain's own words, where he gives his decision, read before the line is taken: the line to be taken for them (own-words.ts, `keptLine`), which plays the council again with nobody asked; null, if they could not be read;
 * and undefined for any other line, or where he is not heard. Opened with a quotation mark it is speech, whatever it is.
 */
export async function councilHeard(flow: WeekFlow, line: string, ask: Ask): Promise<string | null | undefined> {
  const st = flow.sitting, it = line.trim(); if (!st || !flow.own || !frameOf(st.play).own || !it || heardIn(it) || /^(\d+|quit|leave|back|chart|skip|break( it)? off)$/i.test(it) || typedSaying(st.play, it)) return undefined;
  const heard = await readIn(st.play, it.replace(/^"([\s\S]*?)"?$/, "$1"), ask, flow.career?.seed ?? flow.week.seed); return heard && keptLine(heard);
}
/** What is said when they could not be read. */
export const UNREAD = "(That could not be read just now, and nothing has been said. Say it again, or choose one by its number.)";

/** The council, or the night's boats (night-flow.ts), for the page that plays scenes in paintings (scene-server.ts), made for the occasion and so sent with it; null, if neither is open. */
export function councilAt(flow: WeekFlow): SceneAt | null {
  const st = flow.sitting;
  if (flow.boats) return { book: flow.boats.book.id, made: flow.boats.book, facts: {}, names: {}, said: [...flow.boats.said], next: "/scene/week.html" };
  return st ? { book: st.council.book.id, made: st.council.book, facts: {}, names: {}, said: [...st.said], ...(flow.own ? { own: true as const } : {}), next: "/scene/week.html" } : null;
}
