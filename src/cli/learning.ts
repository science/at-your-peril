/**
 * A lesson being played, or a trial with the book beside it (docs/design/learning-the-ropes.md): what he has typed, the aims he has met, and the lines that are
 * the lesson's own and no order ("I know this", "next lesson"). It hangs on the session and not on the world, so that nothing here can alter the game.
 */
import { lessonFrame, lessonPage, trialFrame, trialPage } from "../learn/book.ts";
import { LESSONS, lessonLevel, type Lesson } from "../learn/lessons.ts";
import type { Mind } from "../learn/fight.ts";
import type { BookFrame, Eye, Heard, Page } from "../learn/types.ts";
import type { Pt } from "../core/relative.ts";
import { questionCannotWait } from "../orders/stops.ts";
import type { Clock } from "../time/controller.ts";
import type { JournalRow } from "./journal.ts";

export interface Learning {
  /** The lesson; null in a trial, where there is only the book. */
  lesson: Lesson | null;
  heard: Heard[];
  met: Set<string>;
  /** The lines ruled at the chart (`ruledLines` in session.ts). */
  ruled: { a: Pt; b: Pt }[];
  /** What the book last wanted him to order, without its figures; null while it wants nothing. */
  asked?: string | null;
  /** The officer's question that was last before him, so that the clock is stopped once for each. */
  question?: string;
  /** The clock has just been stopped for him, and it is not yet said. */
  stopped?: true;
  /** In a fight, what the book makes of it (src/learn/fight.ts). */
  mind: Mind;
  /** When the last of its aims was met (game s), where there is something to be seen before he is told. */
  doneAt?: number;
  /** All its aims are met, and he has been told so. */
  over: boolean;
  /** Told as it is done, so that it is marked. */
  passed?: (id: string) => void;
}

export const learning = (lesson: Lesson | null, passed?: (id: string) => void): Learning => ({ lesson, heard: [], met: new Set(), ruled: [], mind: { captain: null, at: -1, said: null }, over: false, ...(passed ? { passed } : {}) });

export const eyeOf = (l: Learning, clock: Clock): Eye => ({ w: clock.world, heard: l.heard, paused: clock.paused, rate: clock.rate, met: l.met, ruled: l.ruled, mind: l.mind, over: l.over });

const NOTHING: ReadonlySet<string> = new Set(["not-understood", "clarify", "error"]);
/** A line he has typed, and what was made of it. */
export function hear(l: Learning, line: string, t: number, note: Partial<JournalRow> | null): void {
  if (!line.trim() || /^(?:status|st)$/i.test(line.trim())) return;
  const kind = note?.kind ?? "command";
  l.heard.push({ line: line.trim(), t, read: !NOTHING.has(kind), asked: kind === "question", answered: kind === "answer" });
}

/** The aims looked at again. True, once, when the last of them is met. */
export function look(l: Learning, clock: Clock): boolean {
  if (!l.lesson || l.over) return false;
  const e = eyeOf(l, clock);
  for (const a of l.lesson.aims) if (!l.met.has(a.id) && a.met(e)) { l.met.add(a.id); l.lesson.then?.[a.id]?.(clock.world); }
  const most = l.lesson.slow?.(e);
  if (most) clock.rate = Math.min(clock.rate, most);
  if (l.met.size < l.lesson.aims.length) return false;
  if (l.lesson.rest) {
    if (l.doneAt === undefined) { l.doneAt = clock.world.t; clock.rate = Math.min(clock.rate, 1); }
    if (clock.world.t < l.doneAt + l.lesson.rest) return false;
  }
  l.over = true;
  l.passed?.(l.lesson.id);
  return true;
}
/** All is done but the seeing of it: the clock is not to stand still now, whatever stopped it, or the lesson would never end. */
export const resting = (l: Learning | undefined): boolean => l?.doneAt !== undefined && !l.over;

/** Running at this rate or faster, he cannot read what is new and do it before it has gone by. */
const TOO_QUICK = 5;
/** Hurried on, and something is wanted of him that was not wanted before: true, once, and the clock is to be stopped for him. A question that cannot wait stops it already; one that can stood a second or two, and lapsed under his hand (T315). */
export function wanted(l: Learning, clock: Clock): boolean {
  if (!l.lesson || l.over || clock.paused) return false;
  const q = clock.world.officers.inquiry;
  if (q) {
    const put = `${q.kind}|${q.matter}|${q.at}`, another = put !== l.question;
    l.question = put;
    return another && clock.rate >= TOO_QUICK && !questionCannotWait(q.kind);
  }
  const p = pageOf(l, clock), line = p.line ?? p.key?.line, now = line && !/^(?:x\d+|resume|next)$/.test(line) ? line.replace(/\d+/g, "") : null, fresh = !!now && now !== l.asked;
  l.asked = now;
  return fresh && clock.rate >= TOO_QUICK;
}

export const pageOf = (l: Learning, clock: Clock): Page => (l.lesson ? lessonPage(l.lesson, eyeOf(l, clock)) : trialPage(eyeOf(l, clock)));
export function bookOf(l: Learning, clock: Clock): BookFrame | null {
  if (l.lesson) return lessonFrame(l.lesson, eyeOf(l, clock), LESSONS.indexOf(l.lesson));
  return clock.world.exercise ? trialFrame(eyeOf(l, clock)) : null;
}

/** The lesson after this one; null after the last. */
export const after = (lesson: Lesson): Lesson | null => LESSONS[LESSONS.indexOf(lesson) + 1] ?? null;

/** What he may say of the lesson itself: where it takes him, as a level's name or the menu; or the book read out; or null, an order like any other. */
export type LessonLine = { go: string } | { menu: true } | { know: true } | { read: true } | { stay: true };
export function lessonLine(l: Learning, line: string, level: string): LessonLine | null {
  const said = line.trim().toLowerCase().replace(/[.!?]+$/, "");
  if (/^(?:(?:open|read) the book|the book|by the book|what does the book say)$/.test(said)) return { read: true };
  if (/^(?:(?:begin|start|do it|once|try) (?:it )?(?:again|over)|restart|restart (?:the |this )?lesson|reset)$/.test(said)) return { go: level };
  if (/^take command$/.test(said)) return { go: "career" };
  if (/^(?:another lesson|leave the lesson|i give up|back to the beginning|leave)$/.test(said)) return { menu: true };
  if (!l.lesson) return null;
  // At a loss: the book is what answers him, and it is read out.
  if (!l.over && /^(?:what|huh|eh|why|how|what now|now what|what can i (?:say|do|type|write|order)|what are my (?:options|choices)|what do i (?:say|type|write)|i (?:don't|do not) (?:understand|get it|know)|i'm stuck|hint)$/.test(said)) return { read: true };
  if (/^(?:i know this|i know (?:that|it)(?: already)?|skip|skip (?:this|it|the lesson))$/.test(said)) return { know: true };
  if (/^(?:the )?next lesson$/.test(said)) { const n = after(l.lesson); return n ? { go: lessonLevel(n.id) } : { menu: true }; }
  if (/^(?:stay|stay (?:here|on deck)|sail on|stay and sail on)$/.test(said) && l.over) return { stay: true };
  return null;
}
