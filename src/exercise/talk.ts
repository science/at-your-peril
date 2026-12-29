/**
 * Mr Ashby's talk with the captain in the inn (in-your-own-words.md, "The first lieutenant's scene"; T200, T208): how it
 * moves, what moves him, and how it ends. The words are all in talk-words.ts. Pure, and nothing here is left to chance:
 * the same words to the same man in the same career bring the same answer.
 *
 * - `startTalk`, then `choose` (one of the written sayings) or `hear` (the captain's own words, by a `TalkReader`), each a
 *   new `Talk`; both come down to `saying`, given how the words read.
 * - `talkFrame`: what the page draws and the terminal prints.
 * - `readerOf`: a reader that puts TALK_QUESTIONS to whoever is asked, and the rules in code after the answers.
 *
 * The talk goes by the letter, the offer, what he lets out and what he asks for: four exchanges at the least, and with
 * questions, and if the captain is caught out, seven at the most.
 */
import { choice, yesNo, type Answers, type Ask } from "../core/questions.ts";
import type { Career } from "./career.ts";
import type { Effect } from "./scenes.ts";
import * as OCTOBER from "./inn-words.ts";
import * as JANUARY from "./talk-words.ts";
import type { Act, End, InLetter, MomentId, Pulls, Replies, Push, Saying, Spring, TalkReading, TalkState, Thanked, Thing, Topic } from "./talk-words.ts";

/** What a set of words must have for a talk to be made of it. */
type EndWords = Omit<(typeof JANUARY.ENDS)["stay"], "effects"> & { effects: (granted: boolean, s: TalkState) => Effect[] };
/** What the October talk hears and the January one does not: he answers it there as he would advice. */
type Free = "frees" | "weighs";
export type TalkWords = Pick<typeof JANUARY, "AGAIN" | "ANSWERS" | "arriving" | "asksFor" | "HARBOUR" | "letsOut" | "MOMENTS" | "PARDON" | "pullsAt" | "PUTS_IT_AGAIN" | "SOONER" | "stepGranted" | "thingsAt"> & {
  REPLIES: Replies & Partial<Record<Free, Replies["advises"]>>; SAID_AGAIN: Record<Exclude<Act, "asks" | Free>, string> & Partial<Record<Free, string>>;
  PLACE: string; COMING_TO_IT: (s: TalkState) => string; ENDS: Partial<Record<End, EndWords>>; LOAN: Partial<Record<End, string>>;
  /** What a set may have of its own: the hour it is all the while; the end at which the flagship sails; what the reader is told the matter is; what he asks at the last; which way the captain's word would send him; and how it ends. */
  HOUR?: TalkFrame["hour"]; SAILS?: End | null; MATTER?: (ship: string) => string; UNANSWERED?: string; LASTLY_ASKS?: (t: Talk) => MomentId; WORD_FOR?: Push; settles?: (t: Talk) => End;
};
/** The talks there are, by what is saved with one: the inn on the day she is home (T210); his own ship or the flagship, for later in the game (T200). */
const SETS = { october: OCTOBER, january: JANUARY } satisfies Record<string, TalkWords>;
export type TalkSet = keyof typeof SETS;
const wordsOf = (t: { set: TalkSet }): TalkWords => SETS[t.set];

export type Lean = Record<Exclude<End, "hurt" | "cool" | "slips" | "parts">, number>;
/** Who speaks: nobody, for what the room does. */
export type Who = "" | "You" | "Mr Ashby";
export interface Line { who: Who; words: string; }

export interface Talk {
  /** Which talk it is. */
  set: TalkSet;
  ship: string;
  letter: InLetter;
  thanked?: Thanked;
  /** The captain asked for his step in that letter, and how it was answered. */
  spring?: Spring;
  killed: number;
  /** His step would come at once: Sir Edmund thinks well of the captain. */
  granted: boolean;
  pulls: Pulls;
  /** How far he has been moved to each, how often he was pushed there, and the last push that he took well. */
  lean: Lean;
  pushed: Lean;
  last: Push;
  /** Where the captain has left him, by the last thing that settled it: pushed one way or the other, or free. And how much has been done to help him to his own mind. */
  left?: "flag" | "stay" | "free";
  /** Leaned on to stay, and it was asked of him or advised, and not ordered. */
  gently?: boolean;
  helped: string[];
  /** Orders, threats and insults, less what was made good. */
  harm: number;
  /** The captain has owned the letter; he has given his word for a sloop; Mr Ashby's doubt was brought out and brushed aside; he has been told he is not ready; he has drunk. */
  owned: boolean;
  joked?: boolean;
  word: boolean;
  /** He has been promised that a ship will be asked for, for him, and it has not been taken back. */
  sloop?: true;
  /** He has been promised that the letter will be put right with Sir Edmund, and it has not been taken back. */
  amends?: true;
  brushed: boolean;
  told: boolean;
  fit: boolean;
  /** He has been offered money; he has been asked to stay, and has answered. */
  lent: boolean;
  begged: boolean;
  /** He has been refused what he asked, and it stands; it was refused him once. */
  refused: boolean;
  refusedOnce: boolean;
  /** His pardon has been asked for the refusal. */
  mended?: boolean;
  /** He has put his last question a second time. */
  putAgain: boolean;
  drank: boolean;
  at: MomentId;
  /** The moments gone through, and the one that being caught out broke into. */
  gone: MomentId[];
  broken?: MomentId;
  /** What may be said now, and the questions asked in this moment. */
  offered: Saying[];
  asked: number;
  topics: Topic[];
  exchanges: number;
  pardons: number;
  /** What is new, and all that went before it. */
  now: Line[];
  log: Line[];
  /** His last words that were not a request to say it again: what the captain answers. */
  heard: string;
  end?: End;
}

// ── The weights (ESTIMATE; tuned by every path of written sayings, test/exercise/talk.test.ts) ──────────────────────

const MOST = 7, LEAST = 4;
/** Harm enough to send him away, and trust low enough. */
const HURT = 2, LOST = -2;
/** How much of what is urged he takes, by his trust. */
const heed = (trust: number) => (trust >= 1 ? 1.5 : trust >= 0 ? 1 : trust > -2 ? 0.5 : 0.25);
/** How hard each act pushes. */
const FORCE: Partial<Record<Act, number>> = { advises: 2, promises: 3, "asks-to-stay": 3, orders: 1, praises: 1.5, criticises: 1.5, "puts-off": 0.5 };
/** What each act does to his trust, when it is good and when it is not. */
const TRUST: Record<Act, [number, number]> = {
  asks: [0.25, 0.25], advises: [0, 0], promises: [0.5, 0.25], "asks-to-stay": [0.5, 0.5], orders: [-1, -1], "puts-off": [-0.5, -1],
  praises: [0.5, 0.25], "takes-back": [-2.5, -1], owns: [0.5, 1.5], criticises: [-0.25, -0.5], threatens: [-2, -1], jokes: [0.25, 0], "off-subject": [-0.25, -0.25], frees: [0.5, 0.5], weighs: [0.5, 0.5],
};
const HARM: Partial<Record<Act, number>> = { orders: 1, "takes-back": 1, threatens: 2, criticises: 0.5, owns: -1 };
/** What the last thing said to him counts for, over its push. */
const LASTLY = 2;
/** What it helps him to be asked about. */
const HIS_OWN: readonly Topic[] = ["leaning", "money", "mother", "ready", "offer", "ship"];
const LAST: readonly MomentId[] = ["word", "opinion", "time"];

const clampTrust = (n: number) => Math.max(-3, Math.min(3, n));
const wronged = (t: Talk) => ["leftout", "blamed", "alone"].includes(t.letter) && !t.owned;
const been = (t: Talk, at: MomentId) => t.at === at || t.broken === at || t.gone.includes(at);
const stateOf = (t: Talk): TalkState => ({ letter: t.letter, thanked: t.thanked, paper: been(t, "offer") && !been(t, "time"), spring: t.spring, trust: t.pulls.trust, killed: t.killed, ship: t.ship, drank: t.drank, word: t.word, brushed: t.brushed, fit: t.fit, sent: t.pushed.flag > 0, untold: t.at === "letter", owned: t.owned, joked: t.joked, refused: t.refused, refusedOnce: t.refusedOnce });

/** What he will do if it is left there. Nobody pushing him, his own pulls decide. */
export function settles(t: Talk): End {
  const { ambition, loyalty, doubt, money, trust } = t.pulls;
  if (t.harm >= HURT || trust <= LOST) return "hurt";
  const lastly = (way: Push) => (t.last === way ? LASTLY : 0);
  // A man who half believes in himself wants things by halves. Told he is fit for a ship, with no word given for one, he looks for it by the flagship's road.
  const half = t.brushed ? 0.5 : 1;
  const flag = t.lean.flag + ambition * half + (t.word ? 0 : (t.lean.step / 2) * half) + (trust >= 0 ? 0 : lastly("flag"));
  const step = t.word ? (t.lean.step + ambition + lastly("step")) * half : -Infinity;
  const stay = t.lean.stay + 1.25 * loyalty + money / 2 + doubt * (t.brushed ? 1.25 : 0.5) + (trust >= 0 ? lastly("stay") : 0);
  // He has just taken it well that he should stay, or has the word he asked for: he does not then get up and go.
  if ((t.last === "stay" && trust >= 0) || (t.word && t.last === "step")) return step > stay ? "step" : "stay";
  return step >= flag && step >= stay ? "step" : flag > stay ? "flag" : "stay";
}

// ── How it goes ──────────────────────────────────────────────────────────────

export function startTalk(career: Career, o: { letter: InLetter; thanked?: Thanked; killed?: number; spring?: Spring; set?: TalkSet }): Talk {
  const regard = career.people.find((p) => p.role === "first-lieutenant")?.regard ?? 0;
  const set = o.set ?? "january", words = wordsOf({ set });
  const t: Talk = {
    set,
    ship: career.ship.name, letter: o.letter, ...(o.thanked ? { thanked: o.thanked } : {}), ...(o.spring ? { spring: o.spring } : {}), killed: o.killed ?? 0, granted: words.stepGranted(career),
    pulls: words.pullsAt(o.letter, regard), lean: { step: 0, flag: 0, stay: 0 }, pushed: { step: 0, flag: 0, stay: 0 }, last: "none", helped: [], harm: 0, owned: false, word: false, brushed: false, told: false, fit: false, joked: false, lent: false, begged: false, refused: false, refusedOnce: false, putAgain: false, drank: false,
    at: "letter", gone: [], offered: [], asked: 0, topics: [], exchanges: 0, pardons: 0, now: [], log: [], heard: "",
  };
  t.now = words.arriving(stateOf(t)).map((words) => ({ who: "", words }));
  come(t, "letter");
  t.heard = spoken(t);
  return t;
}

const spoken = (t: Talk) => t.now.filter((l) => l.who === "Mr Ashby").map((l) => l.words).join(" ");
const he = (t: Talk, ...words: string[]) => { for (const w of words) t.now.push({ who: "Mr Ashby", words: w }); };
const saidBefore = (t: Talk, words: string) => [...t.log, ...t.now].some((l) => l.words === words);

/** One of the written sayings offered, from 0. */
export function choose(t: Talk, i: number): Talk {
  const s = t.offered[i];
  return s && !t.end ? saying(t, s.reads, s.words) : t;
}

/** The captain says something that reads so: Mr Ashby's answer to it, and what comes next. `also`: what he asked about in the same breath, answered after it. */
export function saying(before: Talk, r: TalkReading, words: string, also?: Topic): Talk {
  if (before.end) return before;
  const t = structuredClone(before);
  t.log.push(...t.now, { who: "You", words });
  t.now = [];
  t.exchanges++;
  t.helped ??= [];
  const help = t.at === "letter" ? null : helpIn(t, r);
  if (help && !t.helped.includes(help)) t.helped.push(help);
  if ((r.act === "asks" || (r.act === "puts-off" && r.push === "none" && t.at === "opinion")) && wordsOf(t).PUTS_IT_AGAIN[t.at] && !t.putAgain) putAgain(t, r);
  else if (r.act === "asks") asked(t, r.about);
  else if (r.act === "praises" && wronged(t) && !t.gone.includes("caught") && t.at !== "caught" && t.exchanges < MOST) {
    t.pulls.trust = clampTrust(t.pulls.trust - 1);
    t.broken = t.at;
    come(t, "caught");
  } else {
    const was = stateOf(t);
    const stung = isStung(t, r);
    if (stung) { t.pulls.trust = clampTrust(t.pulls.trust - 1.5); t.pulls.loyalty = Math.max(0, t.pulls.loyalty - 1); }
    moved(t, r, stung);
    answered(t, r, stung ? stateOf(t) : was);
    if (also) inPassing(t, also);
    const once = wordsOf(t).UNANSWERED;
    // Told something else, when he has asked outright, he asks once more. It is not counted against the length of the talk.
    if (once && t.at === "word" && !t.putAgain && !leaves(r) && r.act !== "threatens" && r.act !== "takes-back") { t.putAgain = true; t.exchanges--; he(t, once); }
    else goOn(t, t.at === "time" && r.act === "promises" && r.push === "none");
  }
  // While the matter is the same, what he said of it before the last question is still what is being answered.
  t.heard = (t.at === before.at ? `${before.heard} ` : "") + spoken(t);
  return t;
}

/** Where this would leave him: pushed one way or the other, or free; or nothing, when it settles nothing. */
function leaves({ act, push }: TalkReading): Talk["left"] {
  if (act === "frees") return "free";
  if (act === "orders") return "stay";
  return (push === "flag" || push === "stay") && ["advises", "promises", "asks-to-stay", "puts-off", "criticises"].includes(act) ? push : undefined;
}

/** What helps him to his own mind, once he has said what he came about: to be asked about himself, to have it weighed with him, to be heard after all, to have his doubt or the money made easy. */
function helpIn(t: Talk, { act, push, about }: TalkReading): string | null {
  if (act === "asks") return HIS_OWN.includes(about) ? `asked of ${about}` : null;
  if (act === "weighs") return "weighed";
  if (act === "owns" && (t.at === "shut" || t.refused)) return "heard";
  if (act === "promises" && about === "money") return "lent";
  return push === "step" && (act === "advises" || act === "praises" || act === "promises") ? "believed in" : null;
}

/** What was asked along with something weightier: a line, if there is one he has not used, and it is not what he is just coming to. */
function inPassing(t: Talk, about: Topic): void {
  if (about === "other" || (t.at === "letter" && ["offer", "leaning", "pendarves"].includes(about))) return;
  const s = stateOf(t), words = [t.topics.includes(about) ? undefined : wordsOf(t).ANSWERS[about](s), wordsOf(t).AGAIN[about]?.(s)].find((w) => w && !saidBefore(t, w));
  if (words) he(t, words);
  if (!t.topics.includes(about)) t.topics.push(about);
}

/** A question or a shrug does not answer what he has brought himself to ask. It is not counted against the length of the talk. */
function putAgain(t: Talk, r: TalkReading): void {
  t.putAgain = true;
  t.exchanges--;
  if (r.act === "asks" && !["offer", "ready", "leaning", "admiral", "other"].includes(r.about) && !t.topics.includes(r.about)) { he(t, wordsOf(t).ANSWERS[r.about](stateOf(t))); t.topics.push(r.about); }
  he(t, wordsOf(t).PUTS_IT_AGAIN[t.at]!);
}

function asked(t: Talk, about: Topic): void {
  const thing: MomentId = about === "money" ? "money" : about === "ready" ? "doubt" : t.pulls.doubt >= t.pulls.money ? "doubt" : "money";
  // He is asked what he came about: the offer answers it. To a man wronged by the letter it is a poor way to leave the subject.
  if (t.at === "letter" && (about === "offer" || about === "leaning" || about === "pendarves")) {
    t.pulls.trust = clampTrust(t.pulls.trust + (wronged(t) ? -0.5 : 0));
    he(t, wordsOf(t).COMING_TO_IT(stateOf(t)));
    return goOn(t);
  }
  t.pulls.trust = clampTrust(t.pulls.trust + TRUST.asks[0]);
  // He is asked for the very thing on his mind, by a captain he trusts, or by one who has seen that there is something.
  const pressed = t.at === "shut" && ["leaning", "money", "ready", "offer", "other"].includes(about);
  if (t.exchanges < MOST - 1 && (pressed || (t.at === "offer" && t.pulls.trust >= 0 && (about === "money" || about === "ready")))) return leave(t, thing);
  if (t.topics.includes(about)) {
    const again = wordsOf(t).AGAIN[about]?.(stateOf(t));
    if (again && !saidBefore(t, again)) he(t, again);
    return goOn(t);
  }
  he(t, wordsOf(t).ANSWERS[about](stateOf(t)));
  if (about === "wine") t.drank = true;
  t.topics.push(about);
  t.asked++;
  if (t.asked >= 2 || t.exchanges >= MOST || (t.exchanges === MOST - 1 && !LAST.includes(t.at))) return goOn(t);
  t.offered = t.offered.filter((s) => s.reads.act !== "asks" || !t.topics.includes(s.reads.about));
}

/** Told he is not ready, by a captain who praised him in print or has just talked of a ship for him: what is said does not agree with what was said. */
const isStung = (t: Talk, { act, push }: TalkReading): boolean =>
  push === "stay" && (act === "advises" || act === "criticises") && ["doubt", "word", "opinion"].includes(t.at) && (t.letter === "praised" || t.lean.step > 0);

/** What is said moves him: his trust, his harm, what pulls on him, and the way he leans. */
function moved(t: Talk, { act, push, about }: TalkReading, stung: boolean): void {
  const p = t.pulls, w = heed(p.trust), trusted = p.trust >= 0;
  // Said again, a thing moves him less.
  if (push !== "none") t.lean[push] += ((FORCE[act] ?? 0) * w) / ++t.pushed[push];
  t.last = push;
  p.trust += TRUST[act][trusted ? 0 : 1];
  if (act === "threatens") p.trust = Math.min(p.trust, -0.5);
  // To a man who has been wronged, "you must go" is "I can spare you"; and he is told that a letter is only a letter.
  if (!trusted && act === "advises" && push === "flag") p.trust -= 0.25;
  if (t.at === "caught" && act === "advises") p.trust -= 1;
  if (t.at === "caught" && act === "promises") p.trust += 1;
  p.trust = clampTrust(p.trust);
  t.harm = Math.max(0, t.harm + (HARM[act] ?? 0));
  if (act === "jokes") t.joked = true;
  // His word to put the letter right is of the letter, or is given to a man who has just said what was wrong with it.
  if (act === "promises" && (about === "letter" || (t.at === "caught" && push === "none" && about !== "money"))) t.amends = true;
  if (act === "takes-back") delete t.amends;
  if (act === "owns" || t.amends || (t.at === "caught" && act === "promises")) t.owned = true;
  // At his last question, to be told to go is to be told yes.
  const to = wordsOf(t).WORD_FOR ?? "step", yes = act === "promises" || (to === "flag" && act === "advises" && t.at === "word");
  if (yes && push === to && t.at !== "caught" && (to === "step" || about !== "money")) { t.word = true; t.refused = false; }
  if (act === "orders") { t.refused = t.refusedOnce = true; t.mended = false; if (to === "flag") t.word = false; }
  if (act === "owns" && t.refused) { t.refused = false; t.mended = true; }
  if (act === "promises" && push === "step") t.sloop = true;
  if (act === "takes-back") delete t.sloop;
  const left = leaves({ act, push, about });
  if (left) { t.left = left; t.gently = left === "stay" && (act === "asks-to-stay" || act === "advises"); }
  if (act === "frees") { t.word = true; t.refused = false; }
  if (act === "owns" && t.left === "stay") delete t.left;
  if (act === "promises" && about === "money") t.lent = true;
  if (act === "promises" && (about === "money" || t.at === "money")) p.money = 0;
  if (push === "step" && (act === "praises" || act === "advises")) t.fit = true;
  if (push === "stay" && (act === "advises" || act === "criticises")) t.fit = false;
  if (t.at === "offer" && push === "step") p.doubt = Math.max(0, p.doubt - 0.5);
  if (push === "stay" && (act === "advises" || act === "criticises") && t.at !== "money" && t.at !== "offer") {
    // Told that he is not ready, and why: he need not wonder any longer, nor ask. If it stung he goes on hoping.
    p.doubt = 0;
    t.brushed = false;
    t.told = true;
    if (!stung) t.lean.step = 0;
  } else if (t.at === "doubt" && push === "step") {
    if (t.topics.includes("ready")) p.doubt = 0;
    else t.brushed = true;
  } else if (t.at === "opinion" && push !== "none") p.doubt = push === "step" ? 0 : p.doubt / 2;
}

/** The first half of his reply: for what was done and the way it pushes, or plainer if he has said that already. */
function answered(t: Talk, { act, push, about }: TalkReading, was: TalkState): void {
  const all = wordsOf(t).REPLIES, of = all[act as Exclude<Act, "asks">] ?? all.advises, cell = (push === "none" && about === "money" ? of.money : of[push]) ?? of.none, is = stateOf(t);
  // Asked to stay a second time he does not say again that nobody has ever asked it.
  const words = act === "asks-to-stay" && t.begged ? undefined : [cell(was), cell(is), of.none(was), of.none(is)].find((s) => !saidBefore(t, s));
  t.begged ||= act === "asks-to-stay";
  if (!words) { const again = wordsOf(t).SAID_AGAIN, once = again[act as Exclude<Act, "asks">] ?? again.advises; if (!saidBefore(t, once)) he(t, once); return; }
  he(t, words);
  if (/drinks? some of his wine/.test(words)) t.drank = true;
}

/** On from this moment to the next, or to the end. */
function goOn(t: Talk, slept = false): void {
  const from = t.at === "caught" ? t.broken! : t.at;
  if (LAST.includes(from) || t.exchanges >= MOST || (t.harm >= HURT && t.exchanges >= LEAST)) return finish(t, slept);
  if (from === "letter" && t.exchanges < MOST - 2) return leave(t, "offer");
  if (from === "offer" && t.exchanges < MOST - 1) {
    const next = wordsOf(t).letsOut(t.pulls);
    if (next !== "shut") harbour(t);
    return leave(t, next);
  }
  const last = wordsOf(t).LASTLY_ASKS?.(t) ?? (t.told ? "time" : t.word ? (t.pulls.doubt > 0 && t.pulls.trust >= 0 ? "opinion" : "time") : wordsOf(t).asksFor(t.pulls, t.lean));
  if (last !== "time") harbour(t);
  leave(t, last);
}

function leave(t: Talk, next: MomentId): void {
  t.gone.push(...(t.at === "caught" ? [t.broken!, t.at] : [t.at]));
  come(t, next);
}

function come(t: Talk, at: MomentId): void {
  const s = stateOf(t), m = wordsOf(t).MOMENTS[at];
  t.at = at;
  t.asked = 0;
  he(t, ...m.lines(s));
  t.offered = m.says(s).filter((o) => at === "shut" || o.reads.act !== "asks" || !t.topics.includes(o.reads.about));
}

/** The harbour goes on with its own affairs between the halves, a line for each hour of the talk. */
function harbour(t: Talk): void {
  const words = wordsOf(t).HARBOUR[t.exchanges - 2];
  if (words && t.harm === 0) t.now.push({ who: "", words });
}

/** `slept`: the captain has just given him until Saturday. */
function finish(t: Talk, slept = false): void {
  t.gone.push(...(t.at === "caught" ? [t.broken!, t.at] : [t.at]));
  t.end = (wordsOf(t).settles ?? settles)(t);
  t.offered = [];
  he(t, ...(slept ? [wordsOf(t).SOONER] : []), ...wordsOf(t).ENDS[t.end]!.lines(stateOf(t)));
}

/** What the end writes to the career; nothing until it has come. */
export const talkEffects = (t: Talk): Effect[] => (t.end ? wordsOf(t).ENDS[t.end]!.effects(t.granted, stateOf(t)) : []);

// ── What is shown ────────────────────────────────────────────────────────────

/** The page's frame (the scene page, `where: "inn"`). `said` is his, `lines` what is not speech, `log` all before them. */
export interface TalkFrame {
  /** The moment, and `done` at the end. */
  beat: MomentId | "done";
  place: string;
  where: "inn";
  hour: "day" | "evening" | "dusk";
  harbour: "flagship-lying" | "flagship-sailing";
  speaker: "Mr Ashby";
  lines: string[];
  said: string[];
  log: Line[];
  things: Thing[];
  own?: true;
  choices?: string[];
  /** His own words cannot be taken, and why; what may be said stands. */
  stop?: string;
  end?: End;
}

export function talkFrame(t: Talk): TalkFrame {
  const s = stateOf(t), words = (room: boolean) => t.now.filter((l) => (l.who === "") === room).map((l) => l.words);
  return {
    beat: t.end ? "done" : t.at, place: wordsOf(t).PLACE, where: "inn", hour: wordsOf(t).HOUR ?? (t.exchanges >= LEAST - 1 ? "dusk" : t.exchanges === LEAST - 2 ? "evening" : "day"),
    harbour: t.end && t.end === (wordsOf(t).SAILS === undefined ? "flag" : wordsOf(t).SAILS) ? "flagship-sailing" : "flagship-lying", speaker: "Mr Ashby",
    lines: [...words(true), ...afterwards(t)], said: words(false), log: t.log, things: wordsOf(t).thingsAt(s, t.at === "offer" || t.gone.includes("offer"), t.exchanges >= LEAST - 1, t.end),
    ...(t.end ? { end: t.end } : { own: true as const, choices: t.offered.map((o) => o.words) }),
  };
}

/** What came of it, told when it is over. */
export const afterwards = (t: Talk): string[] => (t.end ? [...wordsOf(t).ENDS[t.end]!.after(stateOf(t), t.granted), ...(t.lent ? [wordsOf(t).LOAN[t.end]!] : [])] : []);

// ── The captain's own words ──────────────────────────────────────────────────

/** How the captain's own words read, and whether that is sure. Null when nobody can read them: no key, no answer. */
export type TalkReader = (t: Talk, words: string) => Promise<{ reading: TalkReading; sure: boolean } | null>;

/** The longest thing that is read at once, in letters; and the end of a longer one, by whole sentences, since that is what he comes to and what is answered. */
const LONGEST = 1200;
function endOf(text: string): string {
  if (text.length <= LONGEST) return text;
  const last = (text.match(/[^.!?]+(?:[.!?]+|$)/g) ?? []).reduceRight((end, s) => (end.whole && s.length + end.words.length <= LONGEST ? { ...end, words: s + end.words } : { ...end, whole: false }), { words: "", whole: true }).words.trim();
  return last || text.slice(-LONGEST).replace(/^\S*\s/, "");
}
const HEARS_OUT = "Mr Ashby hears you out, which takes some time, and answers what you came to at the end.";

/** What is not weighty enough to be answered before a question in the same breath. */
const SLIGHT: readonly Act[] = ["asks", "off-subject", "jokes", "puts-off"];
/** What he says and what he asks, when he does both; null when he does only one. */
export function halves(text: string): { said: string; asked: string } | null {
  const all = (text.match(/[^.!?]+(?:[.!?]+|$)/g) ?? []).map((s) => s.trim()).filter(Boolean), long = (s: string) => s.split(/\s+/).length >= 3;
  const said = all.filter((s) => !s.endsWith("?")).join(" "), asked = all.filter((s) => s.endsWith("?")).join(" ");
  return long(said) && long(asked) ? { said, asked } : null;
}

/** An answer that is a way of not answering, which a reader is apt to take for nonsense. */
const FENCED = /\b(?:is|was) that a question|\bwhy (?:do|should|would) you ask|\bmust i (?:answer|say)|\b(?:would|had|'d) rather not (?:say|answer)|\bprefer not to (?:say|answer)|\b(?:what|that is|that's) an? (?:odd |strange |fine |curious )?question\b/i;

/** Words with a refusal in them, or that may have one. */
const REFUSES = /\b(?:no|not|never|nor|refuse|refused|deny|denied|stay|remain|keep|forbid|cannot|order|orders|must|will not|shall|enough|leave|decline|spare|nonsense)\b|n['’]t\b/i;
/** His own words, read and answered. When the reader is not sure he is asked to say it again, twice in the scene, and then taken at the likeliest. */
export async function hear(t: Talk, words: string, reads: TalkReader): Promise<Talk | null> {
  const all = words.replace(/\s+/g, " ").trim(), text = endOf(all);
  if (!text || t.end) return t;
  // To be refused cannot be taken back, so it is not found where something is asked and no word refuses: "who's going to look after my ship?" ended the evening (played on the page, 2026-12-29).
  const asksOnly = t.set === "october" && text.includes("?") && !REFUSES.test(text);
  const reader: TalkReader = async (of, line) => { const r = await reads(of, line); return asksOnly && r?.reading.act === "orders" ? { ...r, reading: { act: "asks", push: "none", about: "other" } } : r; };
  const answer = (r: TalkReading, also?: Topic): Talk => { const to = saying(t, r, all, also); return text === all || saidBefore(t, HEARS_OUT) ? to : { ...to, now: [{ who: "", words: HEARS_OUT }, ...to.now] }; };
  // Something said and something asked in one breath are read apart: he answers the one, and then the other.
  const both = halves(text);
  if (both) {
    const [said, asks] = await Promise.all([reader(t, both.said), reader(t, both.asked)]);
    // An insult is not found in a scrap of what he said, but only in the whole of it.
    const ill = (r: TalkReading) => r.act === "threatens" || r.act === "takes-back";
    // A question may be an act of its own ("Will you not give me one year more?"). When it does another thing than what was said before it, neither half is what he meant, and the whole is read.
    const another = asks?.sure && !SLIGHT.includes(asks.reading.act) && asks.reading.act !== said?.reading.act;
    if (said?.sure && asks && !another && !SLIGHT.includes(said.reading.act) && !ill(said.reading) && !ill(asks.reading))
      return answer(said.reading, asks.sure && asks.reading.act === "asks" ? asks.reading.about : undefined);
  }
  const r = await reader(t, text);
  if (!r) return null;
  if (FENCED.test(text) && (!r.sure || SLIGHT.includes(r.reading.act))) return answer({ act: "puts-off", push: "none", about: "other" });
  if (r.sure || t.pardons >= 2) return answer(r.reading);
  return { ...t, log: [...t.log, ...t.now, { who: "You", words: all }], now: [{ who: "Mr Ashby", words: wordsOf(t).PARDON[t.pardons]! }], pardons: t.pardons + 1 };
}

/** What is asked about the captain's words. The wording is the one tried (docs/review/jev-letter-trial), changed a little on 2026-12-23 and all 52 lines asked again: a word changed is a new trial. */
export const TALK_QUESTIONS = {
  act: choice<Exclude<Act, Free>>("Read what Mr Ashby has just said, and what the captain answers. What is the captain chiefly doing in his answer?", {
    asks: "Asking Mr Ashby a question, about himself or about anybody or anything else, or pressing him to say what he thinks or feels.",
    advises: "Giving his opinion: what Mr Ashby should do, whether he is ready for a command, or leaving the choice to him.",
    promises: "Undertaking to do something himself for Mr Ashby: to write, to recommend him, to give or lend money.",
    "asks-to-stay": "Asking Mr Ashby outright, as a request and not an order, to stay in the ship; or telling him he is wanted there.",
    orders: "Giving an order, or flatly refusing him leave to go.",
    "puts-off": "Putting the matter off, not caring which way Mr Ashby decides, or bringing the talk to an end without an answer.",
    praises: "Praising Mr Ashby or his work, or thanking him.",
    "takes-back": "Saying that he did not mean the good he has said or written of Mr Ashby, or going back on a promise made to him.",
    owns: "Admitting a fault of the captain's own, or saying he is sorry for something the captain did.",
    criticises: "Finding fault with Mr Ashby, or rebuking him.",
    threatens: "Threatening Mr Ashby, or insulting or cursing him.",
    jokes: "Making a joke.",
    "off-subject": "Speaking of something that has nothing to do with Mr Ashby or his future, or talking nonsense.",
  }),
  push: choice<Push>("If Mr Ashby did what the captain's answer urges, which way would he go?", {
    step: "Towards a ship of his own: the captain says he is fit to command, or will try to get him a command.",
    flag: "To the admiral's flagship: the captain urges him to take the place offered there, or helps him to it.",
    stay: "To stay as first lieutenant in the captain's ship: the captain urges it, asks it, orders it, or says he is not yet ready to leave.",
    none: "No way in particular: the captain's answer does not urge him one way.",
  }),
  about: choice<Topic>("What is the captain's answer about?", {
    letter: "The captain's letter about the battle, printed in the Gazette or not, and what it said or left out.",
    offer: "The place offered in the admiral's flagship, and whether to take it.",
    pendarves: "Captain Pendarves, who wrote with the offer.",
    money: "Money, pay, prizes, or what Mr Ashby sends home to his family.",
    mother: "Mr Ashby's mother or sisters themselves: how they are, or what they say or think.",
    ready: "Whether Mr Ashby is fit to command a ship.",
    leaning: "What Mr Ashby himself wants or feels.",
    ship: "The captain's own ship, her people, or Mr Ashby's work in her.",
    lisle: "Mr Lisle, the second lieutenant, or who would have Mr Ashby's place when he is gone.",
    wine: "The wine, Mr Ashby's glass, or the inn and its food.",
    dead: "The men killed in the battle.",
    admiral: "Admiral Sir Edmund, and asking him for a promotion.",
    harbour: "The harbour, the weather or the ships in view.",
    captain: "The captain himself, and how he has behaved.",
    other: "Something else, or nonsense.",
  }),
  harsh: yesNo("The captain insults, curses or threatens Mr Ashby."),
  words: yesNo("The captain's answer makes sense as something said to Mr Ashby in this conversation."),
};

/** What is sent with the questions: the matter, his last words and the captain's. */
export const talkAbout = (t: Talk, words: string) => ({
  the_matter: wordsOf(t).MATTER?.(t.ship) ?? `Mr Ashby is first lieutenant of the ${t.ship}. Captain Pendarves has offered him a place in the Ramillies, Admiral Lydford's flagship. He is talking of it with his own captain, at an inn.`,
  mr_ashby_said: t.heard, captain_answers: words,
});

/** The October talk's: the same, with the captain's leaving him free, and his helping him to think, told apart from advice (tried 2026-12-24, docs/review/jev-inn-trial). */
export const OCTOBER_QUESTIONS = {
  ...TALK_QUESTIONS,
  act: choice<Act>("Read what Mr Ashby has just said, and what the captain answers. What is the captain chiefly doing in his answer?", {
    ...TALK_QUESTIONS.act.criteria,
    "asks-to-stay": "Asking Mr Ashby to stay, as a request that he may refuse; or telling him with kindness that he will be missed.",
    orders: "Refusing him: saying no, or that it is out of the question, or that he cannot be spared; or giving an order.",
    advises: "Giving his own opinion of what Mr Ashby should do, or of whether he is ready for a command.",
    frees: "Leaving the choice to Mr Ashby: telling him that he is free to go or to stay, and is to decide for himself.",
    weighs: "Helping Mr Ashby to think it out for himself: setting one side against the other, without urging either.",
  }),
  push: choice<Push>("If Mr Ashby did what the captain's answer urges, which way would he go?", {
    ...TALK_QUESTIONS.push.criteria,
    flag: "To the admiral's flagship: the captain urges him to take the place there, or says that he will recommend him for it.",
    stay: "To stay as first lieutenant in the captain's ship: the captain urges it, asks it or orders it, or will not recommend him for the other place.",
  }),
};

export const readerOf = (ask: Ask): TalkReader => async (t, words) => {
  const a = await ask(talkAbout(t, words), t.set === "october" ? OCTOBER_QUESTIONS : TALK_QUESTIONS);
  return a && readingOf(a, t.set);
};

const UNPUSHED: readonly Act[] = ["frees", "weighs", "asks", "jokes", "off-subject", "threatens", "takes-back"];

/** The answers made into a reading, by rule. The cuts are the trial's. */
export function readingOf(a: Answers<typeof TALK_QUESTIONS> | Answers<typeof OCTOBER_QUESTIONS>, set: TalkSet = "january"): { reading: TalkReading; sure: boolean } {
  const odds: Partial<Record<Act, number>> = a.act.probabilities;
  let act: Act = a.act.choice, sure = (odds[act] ?? 0) >= 0.4 && (a.words >= 0.2 || act === "off-subject");
  // A joke is taken for one sooner than the rest: to smile at what was no joke costs him little.
  if (act === "jokes" && a.act.probabilities.jokes >= 0.25 && a.words >= 0.4 && a.harsh < 0.3) sure = true;
  const p = a.push.choice; let urged: Push = a.push.probabilities[p] >= 0.6 ? p : "none";
  if (a.harsh >= 0.9 || (a.harsh >= 0.6 && (act === "criticises" || act === "orders" || act === "threatens"))) { act = "threatens"; sure = true; }
  else if (act === "puts-off" && urged !== "none") act = "advises";
  // Ordered to go, he is told to go, and there is one place to go to: an order is a refusal only when it keeps him.
  else if (set === "october" && act === "orders" && (urged === "flag" || urged === "step")) { act = "advises"; urged = "flag"; }
  // A promise to recommend him, in the same breath as a wish that he would stay, is still the promise.
  else if (set === "october" && act === "promises" && p === "flag") urged = "flag";
  // To be told that there is no hurry, by a captain who is content either way, is to be left free.
  else if (act === "puts-off" && (odds.frees ?? 0) >= 0.3) act = "frees";
  // Whatever is said of the wine, he drinks some of it.
  if (a.about.choice === "wine" && a.about.probabilities.wine >= 0.7 && act !== "threatens") return { reading: { act: "asks", push: "none", about: "wine" }, sure: true };
  // He is always glad to be asked after his mother, though it is no part of what they came about.
  if (a.about.choice === "mother" && a.about.probabilities.mother >= 0.6 && (act === "asks" || act === "off-subject" || act === "jokes")) return { reading: { act: "asks", push: "none", about: "mother" }, sure: true };
  // The men they lost are not away from the subject, on the day she is home, though he only says that he thinks of them.
  if (a.about.choice === "dead" && a.about.probabilities.dead >= 0.6 && (act === "asks" || act === "off-subject")) return { reading: { act: "asks", push: "none", about: "dead" }, sure: true };
  const push: Push = act === "orders" ? "stay" : UNPUSHED.includes(act) ? "none" : urged;
  // What it is about is well read of a question; of the rest only a promise needs it, to know that it is of money, or of the letter.
  const q = a.about.choice, sureOf = a.about.probabilities[q], about: Topic = (act === "asks" && sureOf >= 0.35) || (act === "promises" && (q === "money" || q === "letter") && sureOf >= 0.6) ? q : "other";
  return { reading: { act, push, about }, sure };
}
