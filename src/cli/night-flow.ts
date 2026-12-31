/**
 * A night's work with the boats, in the week (docs/design/the-council.md, "The cutting-out" and "The raid left to chance"): when the captain has said that he will settle how it is done, the scene of it is played from the chart as the
 * officers' council is, in the terminal or on its page, whichever he answers from. It may be put away until the boats have gone; after that it is seen out, and the day is reported as any other is.
 */
import { begin, frameOf, play as playSaid, typedSaying, type Book, type Play } from "../exercise/lightbox.ts";
import { companyOf } from "../exercise/council-facts.ts";
import type { Leader, Night } from "../exercise/cutting-out.ts";
import { cuttingOut, leadersOf, planOf } from "../exercise/cutting-words.ts";
import { isStormed, type RaidNight } from "../exercise/storming.ts";
import { planOf as raidPlanOf, storming } from "../exercise/storming-words.ts";
import { agoWords, dayName, guardedTonight, nightFor, raidNightFor, tooLate, type Choice, type Settled } from "../exercise/week-day.ts";
import { playLines } from "./council-flow.ts";
import { today } from "../exercise/week.ts";
import type { WeekFlow } from "./week-flow.ts";

export type ByNight = Extract<Choice, { kind: "take" | "raid" }>;
/** What is so on the night of one or the other. */
type Tonight = { night: Night } | { raid: RaidNight };
/** The scene made for tonight, where it stands, and the numbers of what has been said in it. */
export interface Boats { choice: ByNight; tonight: Tonight; book: Book; play: Play; said: number[] }

/** Who may lead tonight, as the ship is manned this morning. */
export const whoLeads = (flow: WeekFlow): ReturnType<typeof leadersOf> => leadersOf(companyOf(flow.career ?? null, flow.week));
/** Whether there is a lieutenant on his legs to settle it with. */
export const canSettle = (flow: WeekFlow): boolean => whoLeads(flow)[0]!.post !== "master's-mate";

/** Tonight, by the week's own dice for the day; undefined for the raid on Erquy, which is not done in this way. */
export function tonight(flow: WeekFlow, c: ByNight): Tonight | undefined {
  const l = whoLeads(flow), posts: readonly [Leader, Leader] = [l[0]!.post, (l[1] ?? l[0]!).post];
  return c.kind === "take" ? { night: nightFor(flow.week, c, posts) } : isStormed(c.battery) ? { raid: raidNightFor(flow.week, c, posts) } : undefined;
}

/** The officers come down to settle it. */
export function openBoats(flow: WeekFlow, choice: ByNight): string[] {
  const { week } = flow, now = tonight(flow, choice)!, company = companyOf(flow.career ?? null, week), date = dayName(today(week), true, week.first), guarded = guardedTonight(week, choice.district), home = tooLate(week, choice.district);
  const last = week.log.filter((l) => (l.choice.kind === "look" || l.choice.kind === "beach") && l.choice.district === choice.district && l.saw !== undefined).at(-1), looked = last && { when: agoWords(week, last), saw: last.saw! };
  const { book } = "night" in now ? cuttingOut(now.night, company, date, { guarded, home, again: week.log.some((l) => l.night?.settled) })
    : storming(now.raid, company, date, { guarded, home, looked, again: week.log.filter((l) => l.raid?.settled).length, been: week.log.some((l) => l.raid?.settled && l.choice.kind === "raid" && choice.kind === "raid" && l.choice.battery === choice.battery) });
  const play = begin(book);
  flow.boats = { choice, tonight: now, book, play, said: [] };
  return ["", `${book.title.toUpperCase()}  (${book.place})`, ...playLines(play)];
}

/** Whether the boats have gone: then it cannot be put away. */
const gone = (p: Play): boolean => !!(p.counts.awake || p.counts.work) && p.at !== "guarded";

/** One line typed. `over`: put away or left alone, and the chart is before him again. `done`: the night is over, and what he settled; or, with a corvette there, nothing was. */
export function boatsLine(flow: WeekFlow, said: string): { lines: string[]; over?: true; done?: { choice: ByNight; settled?: Settled } } {
  const st = flow.boats!, line = said.trim().toLowerCase(), k = /^\d+$/.test(line) ? Number(line) : typedSaying(st.play, line, true), n = frameOf(st.play).says.length, raid = st.choice.kind === "raid";
  if (/^(leave|back|chart|skip|break( it)? off)$/.test(line)) {
    if (gone(st.play)) return { lines: [`(${raid ? "The party has gone" : "The boats are away"}, and it must be seen out. Choose 1 to ${n}.)`] };
    delete flow.boats; return { lines: ["", `(You break it off, and ${raid ? "nobody is landed" : "no boats are sent"}. The day is still to be settled.)`], over: true };
  }
  if (k < 1 || k > n) return { lines: [`(Choose 1 to ${n}${gone(st.play) ? "" : "; leave to break it off"}.)`] };
  st.play = playSaid(st.play, [k]); st.said.push(k);
  const lines = playLines(st.play, false, gone(st.play));
  if (!st.play.end) return { lines };
  flow.sat = { book: st.book.id, made: st.book, facts: {}, names: {}, said: [...st.said] }; delete flow.boats;
  if (st.play.end === "cancelled") return { lines: [...lines, "", `(${raid ? "Nobody is landed" : "No boats are sent"}. The day is still to be settled.)`], over: true };
  return { lines, done: { choice: st.choice, ...settledIn(st) } };
}
function settledIn({ tonight: now, play }: Boats): { settled?: Settled } {
  if ("night" in now) { const plan = planOf(play); return plan ? { settled: { night: now.night, plan } } : {}; }
  const plan = raidPlanOf(play); return plan ? { settled: { raid: now.raid, plan } } : {};
}
