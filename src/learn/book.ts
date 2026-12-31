/**
 * The book (docs/design/learning-the-ropes.md, "The advisor"): what is best done now, by the state of the world. What is common to every lesson comes first: a line
 * that nobody followed, an officer's open question, sails left spilled. Then the lesson's own rule. In a trial it is what the master would do in his own run of it,
 * which the officers' advice holds already (present/trial-advice.ts).
 */
import { inquiryWords } from "../present/text.ts";
import { trialAdvice } from "../present/trial-advice.ts";
import { nextWaypoint } from "../orders/objectives.ts";
import { atQuarters, clearedForAction } from "../orders/quarters.ts";
import { counsel } from "./fight.ts";
import { gunsOf } from "../orders/guns.ts";
import { away, bare, far, hoveTo, inHand, making, me, MILE, spilled, waitFor } from "./look.ts";
import type { Aim, BookFrame, Eye, Lesson, Page } from "./types.ts";

/** The aim of the moment: the first not yet met. */
export const aimNow = (lesson: Lesson, e: Eye): Aim | undefined => lesson.aims.find((a) => !e.met.has(a.id));

/** What stands before whatever the lesson has to say. */
function first(e: Eye, lesson?: Lesson): Page | null {
  // Left so far behind that it is hardly to be seen, and he is not on his way back to it.
  const it = lesson?.seek ? e.w.objects.find((o) => o.id === lesson.seek) ?? e.w.ships.find((v) => v.id === lesson.seek) : undefined, at = it && ("ship" in it ? it.ship : it);
  if (at && away(e.w, at) > STRAYED && !making(e.w, lesson!.seek!)) return {
    amiss: `You have left ${"ship" in it! ? "her" : it!.name} behind, ${far(e.w, at)} off by now.`,
    say: "You could work back to it, and it would take her an hour or more. It is quicker to begin again, and nothing is lost by it but the ground.", line: "begin again",
  };
  const q = e.w.officers.inquiry;
  if (q) {
    const his = lesson?.answer?.(q, e);
    return {
      say: his?.say ?? "An officer has asked you something, and waits. When he offers to do a thing he has commonly seen the need of it, and yes is the safe answer.",
      line: his?.line ?? "yes",
      more: `He said: “${inquiryWords(q, e.w).replace(/^[^:]*: /, "")}” You may say no, and nothing is done. You may ask him something else first. Or give another order, which answers him as well.`,
      topic: "officers",
    };
  }
  if (!lesson) return null;
  if (bare(e.w)) return {
    say: "She has no sail set. She will drift before the wind like that, and the rudder can do little with her. Give her something to go by.", line: "set topsails",
    more: "Taking everything in is no way to stop her: she goes on for a long while, and cannot then be turned. To stop her, heave to.", topic: "sails",
  };
  return null;
}
/** So far from the thing (m), it is not worth the going back. */
const STRAYED = 2.25 * MILE;

/** The last thing he typed was made nothing of, and he has not said anything since. */
function missed(e: Eye): string | undefined {
  const last = e.heard.at(-1);
  return last && !last.read ? `They did not follow “${last.line.length > 60 ? `${last.line.slice(0, 57)}...` : last.line}”, and nothing was done. Say it more plainly, in the order in which it is to happen.` : undefined;
}

/** What the book says in a lesson just now. */
export function lessonPage(lesson: Lesson, e: Eye): Page {
  if (lesson.aims.every((a) => e.met.has(a.id))) return !e.over ? { say: "There." } : { say: "That is all of it. Sail on for as long as you like, or go on to the next." };
  const page = first(e, lesson) ?? lesson.book(e), amiss = missed(e) ?? page.amiss;
  return { ...page, ...(amiss ? { amiss } : {}) };
}

export function lessonFrame(lesson: Lesson, e: Eye, n: number): BookFrame {
  const { officer: _his, ...page } = lessonPage(lesson, e), aims = lesson.aims.map((a) => ({ words: a.words, done: e.met.has(a.id) })), over = aims.every((a) => a.done);
  return { ...page, title: lesson.title, lesson: lesson.id, todo: aimNow(lesson, e)?.words ?? "Done", aims, ...(n === 0 ? { open: true as const } : {}), ...(e.heard.length ? {} : { opening: lesson.opening }), ...(over ? { over: true as const } : {}) };
}

/** Why the steps of a trial are what they are, by its kind. */
const WHY: Record<string, string> = {
  course: "The master can sail the whole of the course by himself, and that is the ordinary way of it. You may take any part of it out of his hands: a course to steer, when to tack, how much sail she carries. A captain who sees something that he has not will be home sooner.",
  station: "He works her up to the boat, lays the main topsail aback a little before she is there, and lets her lose her way. How far she carries is the whole of the art.",
  pilotage: "Make for the berth with the lead going. Come to an anchor when he says that this is the place.",
  board: "She is chased, and then ranged up on from astern and to leeward; hooks are thrown when the two hulls touch. The people go over once she is fast, and not before.",
  mark: "Brought to with the mark on her beam she makes a steady floor for the guns, and drifts down on it as she fires.",
  engage: "Get where your guns bear and hers do not. Failing that, keep close, and keep firing.",
  lead: "The boat goes in the water with the ship stopped. Then follow her, two cables behind, and turn where she turned.",
};

/** What the book says in a sea trial: the master's own next step, with the words for it; or that they are about it. */
const FIGHT = "The book tells you what a careful captain would do with the ship at this moment. The other captain is not careful to oblige him, and either may win.";
export function trialPage(e: Eye): Page {
  const ex = e.w.exercise!, amiss = missed(e);
  const page = ((): Page => {
    if (ex.result || ex.progress.finished) return { say: "The trial is over. You may sail on as long as you please, or go back and choose another." };
    const asks = first(e);
    if (asks) return asks;
    if (ex.kind === "engage" && ex.progress.started && clearedForAction(e.w)) {
      const c = counsel(e.w, e.mind);
      if (c) return { say: c.why, line: c.line, more: FIGHT, topic: "gunnery" };
      return waitFor(e, gunsOf(me(e.w)).fire ? "She is where you want her, and the guns are at work. Let them." : "You are going where you should. Let her come on.", FIGHT);
    }
    const more = WHY[ex.kind], told = trialAdvice(e.w), m = told && /^(.*?)\s*\(([^()]+)\)$/.exec(told);
    // Stopped by his own order, with her sails spilled: nothing else that he orders will move her till they draw.
    if (spilled(e.w) && !hoveTo(e.w) && !["station", "lead", "mark"].includes(ex.kind)) return { say: "Her sails are spilled, and she has no way on her. Let them draw again.", line: "fill the sails", ...(more ? { more } : {}), topic: "sails" };
    if (m) return { say: plain(m[1]!), line: m[2]!.split(/;| or /)[0]!.trim(), ...(more ? { more } : {}), topic: ex.kind === "board" ? "boarding" : ex.kind === "lead" ? "follow" : ex.kind === "mark" ? "gunnery" : ex.kind === "engage" ? "sham-fight" : "trials" };
    if (ex.kind === "engage" && gunsOf(me(e.w)).fire) return waitFor(e, "You are in action. Keep her guns bearing, answer your officers, and let them fire.", more);
    if (ex.kind === "mark" && atQuarters(e.w) && gunsOf(me(e.w)).fire) return waitFor(e, "The guns are firing as they bear. Let them.", more);
    // What they are about, and how he might do that part of it himself.
    const next = nextWaypoint(e.w), name = next?.name.replace(/^the /, "the "), own = next && ex.kind === "course" ? `To do this part of it yourself: “${next.kind === "mark" ? `round ${name}${next.side ? ` to ${next.side}` : ""}` : `make for ${name}`}”, or give the courses as you see fit. ${more}` : more;
    return inHand(e.w) ? waitFor(e, next ? `The master has it in hand. ${name![0]!.toUpperCase()}${name!.slice(1)} is next, ${far(e.w, next)} off.` : "They are about it. Let them go on.", own) : waitFor(e, "She is doing what she should.", own);
  })();
  return amiss ? { ...page, amiss } : page;
}
/** The officers' words, as a book would have them. */
const plain = (s: string): string => { const t = s.replace(/,? sir\b/gi, "").replace(/\bWe've\b/g, "You have").replace(/\bwe're\b/gi, (x) => (x[0] === "W" ? "You are" : "you are")).replace(/\bWe\b/g, "You").replace(/\bwe\b/g, "you").replace(/\bus\b/g, "you").trim(); return /[.!?]$/.test(t) ? t : `${t}.`; };

export const trialFrame = (e: Eye): BookFrame => { const { officer: _his, ...page } = trialPage(e); return { ...page, title: e.w.exercise!.title, todo: e.w.exercise!.title, aims: [], ...(e.w.exercise!.result ? { over: true as const } : {}) }; };
