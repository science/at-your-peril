/**
 * A vessel cut out by night, in the week (docs/design/the-council.md, "The cutting-out"): when the captain has said that he will settle how it is done, the scene of it is played from the chart as the officers' council is, in the
 * terminal or on its page, whichever he answers from. It may be put away until the boats have gone; after that it is seen out, and the day is reported as any other is.
 */
import { wrap } from "../exercise/intro.ts";
import { begin, frameOf, play as playSaid, type Play } from "../exercise/lightbox.ts";
import { companyOf } from "../exercise/council-facts.ts";
import type { NightPlan } from "../exercise/cutting-out.ts";
import { cuttingOut, leadersOf, planOf, type NightBook } from "../exercise/cutting-words.ts";
import { dayName, guardedTonight, nightFor, type Choice } from "../exercise/week-day.ts";
import { playLines } from "./council-flow.ts";
import type { WeekFlow } from "./week-flow.ts";

type Take = Extract<Choice, { kind: "take" }>;
/** The scene made for tonight, where it stands, and the numbers of what has been said in it. */
export interface Boats { choice: Take; made: NightBook; play: Play; said: number[] }

/** Tonight, and who may lead, as the ship is manned this morning. */
export function tonight(flow: WeekFlow, choice: Take): { made: NightBook; leaders: ReturnType<typeof leadersOf> } {
  const { week } = flow, company = companyOf(flow.career ?? null, week), leaders = leadersOf(company);
  return { leaders, made: cuttingOut(nightFor(week, choice, [leaders[0]!.post, leaders[1]!.post]), company, dayName(week.day, true, week.first), { guarded: guardedTonight(week, choice.district), again: week.log.some((l) => l.night?.settled) }) };
}

/** The officers come down to settle it. */
export function openBoats(flow: WeekFlow, choice: Take): string[] {
  const { made } = tonight(flow, choice), play = begin(made.book);
  flow.boats = { choice, made, play, said: [] };
  return ["", `${made.book.title.toUpperCase()}  (${made.book.place})`, ...playLines(play)];
}

/** Whether the boats have gone: then it cannot be put away. */
const gone = (p: Play): boolean => !!p.counts.awake && p.at !== "guarded";

/** One line typed. `over`: put away or left alone, and the chart is before him again. `done`: the night is over, and what he settled; or, with a corvette there, nothing was. */
export function boatsLine(flow: WeekFlow, said: string): { lines: string[]; over?: true; done?: { choice: Take; made: NightBook; plan: NightPlan | null } } {
  const st = flow.boats!, line = said.trim().toLowerCase(), k = /^\d+$/.test(line) ? Number(line) : 0, n = frameOf(st.play).says.length;
  if (/^(leave|back|chart|skip|break( it)? off)$/.test(line)) {
    if (gone(st.play)) return { lines: [`(The boats are away, and it must be seen out. Choose 1 to ${n}.)`] };
    delete flow.boats; return { lines: ["", "(You break it off, and no boats are sent. The day is still to be settled.)"], over: true };
  }
  if (k < 1 || k > n) return { lines: [`(Choose 1 to ${n}${gone(st.play) ? "" : "; leave to break it off"}.)`] };
  st.play = playSaid(st.play, [k]); st.said.push(k);
  const lines = playLines(st.play, false, gone(st.play));
  if (!st.play.end) return { lines };
  const { id } = st.made.book;
  flow.sat = { book: id, made: st.made.book, facts: {}, names: {}, said: [...st.said], next: "/scene/week.html" }; delete flow.boats;
  if (st.play.end === "cancelled") return { lines: [...lines, "", "(No boats are sent. The day is still to be settled.)"], over: true };
  return { lines, done: { choice: st.choice, made: st.made, plan: planOf(st.play) } };
}
