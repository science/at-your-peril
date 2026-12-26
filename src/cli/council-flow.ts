/**
 * The officers' council in the week (docs/design/the-council.md, C3; T227): called from the chart of the bay, played by the lightbox's engine in the terminal or on its page, whichever the captain
 * answers from, and put away at any time. What was settled is on the chart from then on, and gone on with at a word on any later morning.
 */
import { wrap } from "../exercise/intro.ts";
import { begin, frameOf, say, type Play } from "../exercise/lightbox.ts";
import { companyOf } from "../exercise/council-facts.ts";
import { planStands } from "../exercise/council-plans.ts";
import { councilClosed, councilOf, type Council } from "../exercise/council.ts";
import { doing, standsReport } from "../exercise/council-words.ts";
import { firstLieutenantAway, type Choice } from "../exercise/week-day.ts";
import type { Week } from "../exercise/week.ts";
import type { SceneAt } from "./scene-server.ts";
import type { WeekFlow } from "./week-flow.ts";

/** The council as it is being held: the scene made for this morning, where it stands, and the numbers of what has been said. */
export interface Sitting { council: Council; play: Play; said: number[] }

/** As it is offered on the chart (the user, 2026-12-25). */
export const CALL = "Call the officers to council, to consider your options.";
/** Whether they can be called this morning: once, for they have their duties. */
export const canCall = (week: Week): boolean => week.council?.day !== week.day;

/** What was settled, as it stands this morning: how the officers report it, and, unless it is off or all of it is done, the words by which it is gone on with, and what that comes to today. */
export function settledToday(week: Week): { report: string; label?: string; choice?: Choice } | null {
  const s = planStands(week); if (!s || s.plan.day === week.day) return s && s.state !== "broken" ? { report: "", ...going(week, s.today) } : null;
  return { report: standsReport(week, s, firstLieutenantAway(week) ? "Master" : "First lieutenant"), ...(s.state === "broken" || s.state === "done" ? {} : going(week, s.today)) };
}
const going = (week: Week, today: Choice) => ({ label: `Go on with what was settled: ${doing(week, today)}.`, choice: today });

/** What stands of the scene, in words, and what may be said. */
function playLines(p: Play): string[] {
  const f = frameOf(p), told = [...(f.answer ? [f.answer.words] : []), ...f.lines.map((l) => l.words)].flatMap((l) => ["", ...wrap(l)]);
  return f.end ? told : [...told, "", ...f.says.flatMap((s, i) => wrap(`${i + 1}. ${s.words}`, "     ", "  ")), "", `(Choose 1 to ${f.says.length}; leave to break it off.)`];
}

/** The officers called. */
export function callCouncil(flow: WeekFlow): string[] {
  const council = councilOf(flow.week, companyOf(flow.career ?? null, flow.week)), play = begin(council.book);
  flow.sitting = { council, play, said: [] };
  return ["", `${council.book.title.toUpperCase()}  (${council.book.place})`, ...playLines(play)];
}

/** One line typed while they sit. `over`: they have gone, and the chart is before him again. */
export function councilLine(flow: WeekFlow, line: string): { lines: string[]; over?: true } {
  const st = flow.sitting!, k = /^\d+$/.test(line) ? Number(line) : 0, n = frameOf(st.play).says.length;
  if (/^(leave|back|chart|skip|break( it)? off)$/.test(line)) { delete flow.sitting; return { lines: ["", "(You break it off, and nothing is settled.)"], over: true }; }
  if (k < 1 || k > n) return { lines: [`(Choose 1 to ${n}; leave to break it off.)`] };
  st.play = say(st.play, k); st.said.push(k);
  const lines = playLines(st.play);
  if (!st.play.end) return { lines };
  councilClosed(flow.week, st.council, st.play);
  delete flow.sitting;
  const now = settledToday(flow.week);
  return { lines: [...lines, "", ...wrap(now?.choice ? `(Settled: ${doing(flow.week, now.choice)}. Type go for that, or chart for the chart of the bay: any other day's work may still be chosen.)` : "(Nothing is settled. The chart of the bay is before you: type chart to see it again.)")] };
}

/** The council for the page that plays scenes in paintings (scene-server.ts), made for this morning and so sent with it; null, if they are not sitting. */
export function councilAt(flow: WeekFlow): SceneAt | null {
  const st = flow.sitting;
  return st ? { book: st.council.book.id, made: st.council.book, facts: {}, names: {}, said: [...st.said], next: "/scene/week.html" } : null;
}
