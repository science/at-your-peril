/**
 * The officers' council in the week (docs/design/the-council.md, C3; T227): called from the chart of the bay, played by the lightbox's engine in the terminal or on its page, whichever the captain
 * answers from, and put away at any time. What was settled is on the chart from then on, and gone on with at a word on any later morning.
 */
import { wrap } from "../exercise/intro.ts";
import { begin, frameOf, play as playSaid, sayingsOf, typedSaying, type Heard, type Play, type Said } from "../exercise/lightbox.ts";
import { heardIn, keptLine, readIn } from "../exercise/own-words.ts";
import type { Ask } from "../core/questions.ts";
import { companyOf } from "../exercise/council-facts.ts";
import { agreeNext, planStands, type Stands } from "../exercise/council-plans.ts";
import { councilBroken, councilClosed, councilOf, type Council } from "../exercise/council.ts";
import { doing, standsReport } from "../exercise/council-words.ts";
import { weekChart } from "../exercise/week-chart.ts";
import { readWeek } from "./week-said.ts";
import { firstLieutenantAway, morningChoices, type Choice } from "../exercise/week-day.ts";
import { isChoice, lastDeed } from "../exercise/week-three.ts";
import { lightAt } from "../exercise/week-hours.ts";
import type { Week } from "../exercise/week.ts";
import type { SceneAt } from "./scene-server.ts";
import type { WeekFlow } from "./week-flow.ts";
import { notesLines } from "./week-notes.ts";

/** The council as it is being held: the scene made for this morning, where it stands, and the numbers of what has been said. */
export interface Sitting { council: Council; play: Play; said: Said[] }

/** As it is offered on the chart (the user, 2026-12-25). */
export const CALL = "Call the officers to council, to consider your options.";
/** Whether they can be called this morning: once, for they have their duties; and when there is something to choose, which on a last day with the wind on the land there is not. */
/** By hours (T290) it is once a morning, from the first light until noon, which is when they come to him; at any other hour they are on deck, or asleep. */
export const canCall = (week: Week): boolean => week.hours ? forenoon(week) && (week.council?.at === undefined || week.hours.at - week.council.at > 12) : isChoice(week) && week.council?.day !== week.day && (!week.three || morningChoices(week).length > 1);

const forenoon = (week: Week): boolean => { const { at } = week.hours!, clock = at % 24; return clock < 12 && lightAt(week, at) !== "dark"; };
/** What was settled, as it stands this morning: how the officers report it, and, unless it is off or all of it is done, the words by which it is gone on with, and what that comes to today. */
export function settledToday(week: Week): { report: string; label?: string; choice?: Choice } | null {
  if (week.three && !isChoice(week)) return null; // the second day of a choice is taken up already: it was told of a plan for another place beside the question of what is to be done here
  const s = planStands(week); if (!s || s.plan.day === week.day) return s && s.state !== "broken" ? { report: "", ...going(week, s) } : null;
  // Told once, on the morning after they were beaten off there: it was told again on every morning till the week was out.
  const last = lastDeed(week); if (s.why === "beaten" && !(last && "district" in last.choice && s.next && "district" in s.next && last.choice.district === s.next.district)) return null;
  return { report: standsReport(week, s, firstLieutenantAway(week) ? "Master" : "First lieutenant"), ...(s.state === "broken" || s.state === "done" ? {} : going(week, s)) };
}
const going = (week: Week, s: Stands) => ({ label: `${s.after ? "Go on to the next thing" : "Go on with what was settled"}: ${doing(week, s.today)}.`, choice: s.today });

/** He goes on with it at a word: what was only spoken of is settled by that. */
export const goOn = (week: Week): void => agreeNext(week);

/** What stands of the scene, in words, and what may be said. `held`: it is not to be broken off. */
export function playLines(p: Play, own = false, held = false): string[] {
  const f = frameOf(p), told = [...(f.answer ? [f.answer.words] : []), ...f.lines.map((l) => l.words)].flatMap((l) => ["", ...wrap(l)]);
  return f.end ? told : [...told, "", ...f.says.flatMap((s, i) => wrap(`${i + 1}. ${s.words}`, "     ", "  ")), "", ...wrap(f.own && own ? `(1 to ${f.says.length}, or say it in your own words; leave to break it off.)` : held ? (f.says.length > 1 ? `(Choose 1 to ${f.says.length}.)` : "(1 to go on.)") : f.says.length > 1 ? `(Choose 1 to ${f.says.length}; leave to break it off.)` : "(1 to go on; leave to break it off.)")];
}

/** The officers called. */
export function callCouncil(flow: WeekFlow): string[] {
  const council = councilOf(flow.week, companyOf(flow.career ?? null, flow.week)), play = begin(council.book);
  flow.sitting = { council, play, said: [] };
  return ["", `${council.book.title.toUpperCase()}  (${council.book.place})`, ...playLines(play)];
}

const same = (a: Choice, b: Choice) => JSON.stringify(a) === JSON.stringify(b);
/** Whether she will be back at the cove when she is wanted, asked in any of the ways that anybody would ask it. */
const HOME = /^(and |but )?(shall|will|would|can|could|how long|how far|how many|how soon|are|do|have|is|when)\b.*\b(back|return|reach|get to|be at|be off|time for|to the cove)\b/, COVE = /\b(cove|in time|tomorrow|pickup|passengers|the 6th|for them)\b/;
/**
 * A line that needs nobody to read it (a playtest, 2026-12-26): what the ship is to do today, in the words of the chart ("we'll go in tonight and blow up the battery at Saint-Brieuc"), whether or not it is on the list before him; a man asked what
 * he says; whether she will be back in time; or some words of a choice that are in no other. What to say for it, or what is told him if it cannot be done; null, if it is none of these. A doubt or a question is never taken for an order.
 */
function plainly(flow: WeekFlow, said: string): { say: Said[] } | { told: string } | null {
  const st = flow.sitting!, p = st.play, line = said.trim().replace(/^"([\s\S]*?)"?$/, "$1").trim(), low = line.toLowerCase(), f = frameOf(p), asks = line.endsWith("?"), exact = typedSaying(p, line); if (exact) return { say: [exact] };
  if (HOME.test(low) && COVE.test(low)) return { say: [{ words: line, act: "home" }] };
  const names = companyOf(flow.career ?? null, flow.week).sitters.map((s) => s.name).filter((n) => low.includes(n.toLowerCase())), man = names.length === 1 ? f.says.flatMap((s, i) => (s.words.endsWith("?") && s.words.includes(names[0]!) ? [i + 1] : [])) : [];
  if (man.length === 1) return { say: [man[0]!] };
  if (!asks && !/\b(not|never|but|if|unless|what|why|who|how|don't|won't|wouldn't|can't)\b/.test(low)) {
    const read = readWeek(weekChart(flow.week), line, flow.week, true);
    if (read && "thing" in read) {
      const { choice } = read.thing, id = Object.entries(st.council.plans).find(([k, { plan }]) => same(k.startsWith("plan-") ? planStands(flow.week, plan).today : plan.aims[0]!, choice))?.[0], act = id?.replace(/^plan-/, "take-");
      if (act) { const heard = { words: line, act }; if (f.own) return { say: [heard] }; const on = p.book.moments[p.at]!.says!.filter((s) => sayingsOf(p).some((y) => y.words === s.words)).findIndex((s) => s.act === "advise" || s.act === "again"); if (on >= 0) return { say: [on + 1, heard] }; }
    } else if (read && "told" in read) return read;
    else if (read && (read.why ?? read.place.why)) return { told: (read.why ?? read.place.why)! };
  }
  const part = typedSaying(p, line, true); return part && (f.says[part - 1]!.words.endsWith("?") || (!asks && !names.some((n) => low.replace(/[.!]$/, "") === n.toLowerCase()))) ? { say: [part] } : null;
}

/** One line typed while they sit. `over`: they have gone, and the chart is before him again; `kept`, by hours: what was settled before is to be gone on with. */
export function councilLine(flow: WeekFlow, said: string): { lines: string[]; over?: true; kept?: true } {
  const st = flow.sitting!, heard = heardIn(said.trim()), line = said.trim().toLowerCase(), n = frameOf(st.play).says.length;
  if (/^(leave|back|chart|skip|break( it)? off)$/.test(line)) { councilBroken(flow.week, st.council, st.play); delete flow.sitting; return { lines: ["", "(You break it off, and nothing is settled. What they have told you is in your notes.)"], over: true }; }
  const notes = notesLines(flow, said); if (notes) return { lines: [...notes, `(Choose 1 to ${n}; leave to break it off.)`] };
  const it = heard ? { say: [heard] } : /^\d+$/.test(line) ? { say: [Number(line)] } : plainly(flow, said), choose = `(Choose 1 to ${n}; leave to break it off.)`;
  if (it && "told" in it) return { lines: ["", ...wrap(it.told), "", choose] };
  if (!it || (typeof it.say[0] === "number" && (it.say[0] < 1 || it.say[0] > n))) return { lines: [choose] };
  st.play = playSaid(st.play, it.say); st.said.push(...it.say);
  const lines = playLines(st.play, flow.own);
  if (!st.play.end) return { lines };
  councilClosed(flow.week, st.council, st.play);
  flow.sat = councilAt(flow)!; delete flow.sitting; if (flow.week.hours) return { lines, ...(st.play.end === "kept" ? { kept: true as const } : {}) };
  const now = settledToday(flow.week); if (now?.choice) flow.offered = true;
  return { lines: [...lines, "", ...wrap(now?.choice ? `(Settled: ${doing(flow.week, now.choice)}. Type go for that, or chart for the chart of the bay: any other day's work may still be chosen.)` : "(Nothing is settled. The chart of the bay is before you: type chart to see it again.)")] };
}

/**
 * The captain's own words, where he gives his decision, read before the line is taken: the line to be taken for them (own-words.ts, `keptLine`), which plays the council again with nobody asked; null, if they could not be read;
 * and undefined for any other line, or where he is not heard. Opened with a quotation mark it is speech, whatever it is.
 */
export async function councilHeard(flow: WeekFlow, line: string, ask: Ask): Promise<string | null | undefined> {
  const st = flow.sitting, it = line.trim(); if (!st || !flow.own || !frameOf(st.play).own || !it || heardIn(it) || notesLines(flow, it) || /^(\d+|quit|leave|back|chart|skip|break( it)? off)$/i.test(it) || typedSaying(st.play, it)) return undefined;
  const words = it.replace(/^"([\s\S]*?)"?$/, "$1"), self = plainly(flow, words), aside = self && "say" in self && self.say.find((s) => typeof s !== "number" && s.act === "home"); if (aside) return keptLine(aside as Heard);
  // Whoever is asked is asked first; if nobody answers, what is plain enough is taken as it stands.
  const heard = await readIn(st.play, words, ask, flow.career?.seed ?? flow.week.seed); return heard ? keptLine(heard) : self ? undefined : null;
}
/** What is said when they could not be read. */
export const UNREAD = "(That could not be read just now, and nothing has been said. Say it again, or choose one by its number.)";

/** The council, or the night's boats (night-flow.ts), for the page that plays scenes in paintings (scene-server.ts), made for the occasion and so sent with it; null, if neither is open. */
export function councilAt(flow: WeekFlow): SceneAt | null {
  const st = flow.sitting;
  if (flow.boats) return { book: flow.boats.book.id, made: flow.boats.book, facts: {}, names: {}, said: [...flow.boats.said] };
  return st ? { book: st.council.book.id, made: st.council.book, facts: {}, names: {}, said: [...st.said], ...(flow.own ? { own: true as const } : {}) } : null;
}
