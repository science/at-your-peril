/**
 * The career between levels (the-career-frame.md, "The career flow"): a state machine like the intro pager it
 * replaces, so that the terminal loop (main.ts) only passes it lines and prints what it returns. It reads the
 * career and does the step at the head of its path: the background and the name for a new career; the intro's
 * pages and then the level for a mission; the choice of playing again or skipping after an honest attempt
 * that did not pass; a scene's pages and choices; a page for a mission not yet built; and an ended career's
 * choices. `papers` at any of its prompts shows the career page.
 */
import { place } from "../coast/places.ts";
import { personIn, BACKGROUNDS, DEFAULT_NAME, newCareer, serviceDate, type Background, type Career } from "../exercise/career.ts";
import { introPages, paragraphs, wrap } from "../exercise/intro.ts";
import { MISSIONS, isMission, type MissionId } from "../exercise/missions.ts";
import { applyEffects, takenUpAt, type Beat } from "../exercise/scenes.ts";
import { eveningKept, eveningOpened, eveningText, heard, playEvening, sayEvening, toAsk, typed, type Evening } from "../exercise/evening.ts";
import { innOpened, innWritten } from "../exercise/inn.ts";
import { readerOf } from "../exercise/talk.ts";
import { innRoom, letterRoom, type RoomAt } from "./rooms.ts";
import { asText, chosen, step, type TalkAt } from "./talk.ts";
import { askNobody, type Ask } from "../core/questions.ts";
import { SCENES } from "../exercise/interlude.ts";
import { BOOKS } from "../exercise/books/index.ts";
import { beginIn, careerAfter, frameOf, typedSaying, play as playSaid, type Play, type Said } from "../exercise/lightbox.ts";
import { heardIn, keptLine, readIn } from "../exercise/own-words.ts";
import type { SceneAt } from "./scene-server.ts";
import { skipMission } from "../exercise/standing.ts";
import { papers } from "../exercise/papers.ts";
import { numberWords } from "../present/brief.ts";
import type { CareerPutBy, CareerStore } from "./saves.ts";
import { NO_MORE_YET } from "./players-words.ts";
import { dayInHand, inHandLevel, landingSkipped, lieAtGorey, lookEnded, raidEnded, serviceFailed, playedInHand, SERVICE, servicePart, weekDone, weekKept } from "../exercise/service.ts";
import { theirLook } from "./look-in-level.ts";
import { BATTERY_NAMES, weekReport } from "../exercise/week-day.ts";
import { coveOf } from "../exercise/week-bay.ts";
import { weekOver } from "../exercise/week-three.ts";
import { countWords } from "../core/words.ts";
import { allBrought } from "../exercise/royalists.ts";
import { councilAt, councilHeard, UNREAD } from "./council-flow.ts";
import { companyOf } from "../exercise/council-facts.ts";
import { rubOut } from "../exercise/council-notes.ts";
import { recoverNotes } from "../exercise/council-recover.ts";
import { tellLooks } from "../exercise/week-look.ts";
import { weekLine, weekLines, weekOpen, type WeekAt, type WeekFlow } from "./week-flow.ts";

/** What the flow hands back: lines to print, and whether a level now begins or the menu comes back. */
export interface FlowResult {
  lines: string[];
  /** A level begun; `service`, as a part of mission 2, its end written into the career (mission-2-joined.md). */
  then?: { level: string; service?: true } | { menu: true };
  /** The line as it is to be kept, if the flow may be come to again by its lines (play-career.ts): his own words in a scene, with how they were read. */
  kept?: string;
  /** Nothing was made of the line, and it is not to be kept: typed again when the flow is come to by its lines, it might be taken for something. */
  unread?: true;
  /**
   * How many of the lines, from the first, tell of what is past (the evening's report, the week's, a letter) and are on no page but the deck's: laid before him
   * there before the page goes on to a scene, the chart or the next level (all-on-the-page.md, P4).
   */
  read?: number;
  /** How many of the lines, from the first, are the end of a scene that has a page of its own, and are told there: the deck does not tell them again to one who has come from it. */
  told?: number;
}

/** What follows, with `lines` told before it; `toRead`: they are to be read before he goes on. */
const after = (lines: string[], next: FlowResult, toRead = false): FlowResult => ({ ...next, lines: [...lines, ...next.lines], ...(toRead || next.read ? { read: lines.length + (next.read ?? 0) } : {}) });

type Stage =
  | { kind: "background" }
  | { kind: "name"; background: Background }
  | { kind: "pages"; level: string; page: number }
  | { kind: "decide"; mission: MissionId }
  | { kind: "ended" }
  /** The sloop lost in the first command, and he acquitted: on, or the day again (the user's rule for a career that ends, 2026-12-30, taken for this too). */
  | { kind: "lost" }
  /** A new career asked for, and not yet said yes to; and the careers put by, to be taken up again (saves.ts, `CareerShelf`). */
  | { kind: "new" }
  | { kind: "shelf"; put: CareerPutBy[] }
  /** `play`: the book that the beat is played from, as far as it has gone, with what was said. `over`: the path has been moved on past this scene already. */
  | { kind: "scene"; beat: number; beats: Beat[]; place: string; play?: Play; said?: Said[]; over?: true; /** It is a day within a mission (Jersey on the 29th), and the path stands where it is when it is over. */ within?: true }
  | { kind: "week"; flow: WeekFlow }
  /** The evening after the first command: his letter to the admiral, and the answer (evening.ts; T200, W4). */
  | { kind: "evening"; evening: Evening }
  /** Mr Ashby at the inn (inn.ts, T210): the talk is kept in the career. */
  | { kind: "talk"; /** Why the last thing said could not be taken. */ stop?: string }
  /** The boat capsized on the 28th (T170): the night again, or the service let fail (T175). */
  | { kind: "capsized" }
  /** A day of the week taken in hand and left unfinished (T229): in again, or come away. */
  | { kind: "unfinished" }
  | { kind: "done" };

export interface CareerFlow {
  store: CareerStore | null;
  career: Career | null;
  stage: Stage;
  /** Somebody can read what the captain writes himself (a key for Jev): else his letter is written from the clerk's wordings. */
  own?: boolean;
  /** The edition for players (players.ts): the pilot's channel in the second mission, and the end of what is built told kindly. */
  players?: true;
  /** The day by his own calendar, on which a career is put by; now, if not given. */
  now?: Date;
  /** The book that was played last, as it stood when it was over: for its page, which said the last thing in it. */
  played?: SceneAt;
  /** The letter or the inn that was played last, as it was when it was over, for its page (all-on-the-page.md, P5). */
  left?: RoomAt;
}

const NEXT = "(Enter for the next page; skip to go to sea; papers to read your papers.)";
const LAST = "(Enter to go on deck.)";
const ON = "(Enter to go on; papers to read your papers.)";
const NAME_Q = `Your name, sir, as it stands on your commission? (Enter for ${DEFAULT_NAME})`;
const MENU: FlowResult["then"] = { menu: true };

function keep(f: CareerFlow, c: Career): void {
  f.career = c;
  f.store?.save(c);
}

const choices = (q: string, labels: string[], footer = `(Choose 1 to ${labels.length}; papers to read your papers.)`) =>
  ["", q, ...labels.flatMap((l, i) => wrap(`${i + 1}. ${l}`, "     ", "  ")), "", footer];

/** A number typed for one of `n` choices, counted from 0; null if it is not one. */
function pick(said: string, n: number): number | null {
  const k = Number(said);
  return said && Number.isInteger(k) && k >= 1 && k <= n ? k - 1 : null;
}

function backgroundLines(): string[] {
  return choices("How were you born, sir?", BACKGROUNDS.map((b) => `${b.title}: ${b.line}.`),
    `(Choose 1 to ${BACKGROUNDS.length}; Enter for ${BACKGROUNDS[0]!.title.toLowerCase()}.)`);
}

function pageLines(f: CareerFlow, st: Extract<Stage, { kind: "pages" }>): string[] {
  const pages = introPages(f.career!), pg = pages[st.page]!, last = st.page === pages.length - 1;
  return ["", `${pg.title.toUpperCase()}  (${st.page + 1} of ${pages.length})`, "", ...pg.lines, "", last ? LAST : NEXT];
}

/** A book as it stands, in words: what he did, if it is told; the answer; what is told and said; and what he may say, or, at the end, nothing more. */
function playLines(f: CareerFlow, p: Play, did?: string): string[] {
  const fr = frameOf(p), told = [...(did ? [did] : []), ...(fr.answer ? [fr.answer.words] : []), ...fr.lines.map((l) => l.words)].flatMap((l) => ["", ...wrap(l)]);
  return fr.end ? told : [...told, ...choices("What do you say?", fr.says.map((s) => s.words), ...(fr.own ? [ownWords(f, fr.says.length)] : []))];
}
/** The numbers he may choose: "1 to 3", or "1" where there is the one. */
const upTo = (n: number): string => (n === 1 ? "1" : `1 to ${n}`);
/** Where he may say his own words: that he may; or, with nobody to read them, the numbers alone. */
const ownWords = (f: CareerFlow, n: number): string => wrap(f.own ? `(${upTo(n)}, or say it in your own words; papers to read your papers.)`
  : `(Choose ${upTo(n)}; papers to read your papers.)`).join("\n");

/** The scene in paintings that is open just now, for its page (scene-server.ts); null, if none is. */
export function bookOpen(f: CareerFlow): SceneAt | null {
  const st = f.stage;
  if (st.kind === "week") return councilAt(st.flow);
  return st.kind === "scene" && st.play && !st.play.end ? bookAt(f, st.play, st.said!) : null;
}
const bookAt = (f: CareerFlow, p: Play, said: readonly Said[]): SceneAt => ({ book: p.book.id, facts: p.facts, names: p.names, said: [...said], ...(f.own ? { own: true } : {}) });
/** The scene that was played last, as it ended; null, if none has been since the career was opened. */
export const bookEnded = (f: CareerFlow): SceneAt | null => (f.stage.kind === "week" ? f.stage.flow.sat ?? (["hurt", "gorey"].includes(f.played?.book ?? "") ? f.played : undefined) : f.played) ?? null;

/** The chart of the bay, if a morning of the week is open just now, for its page (scene-server.ts); null, if none is. */
export const chartOpen = (f: CareerFlow): WeekAt | null => (f.stage.kind === "week" ? weekOpen(f.stage.flow) : null);

/** The letter or the talk at the inn that is open just now, for its page (all-on-the-page.md, P5); null, if neither is. */
export function roomOpen(f: CareerFlow): RoomAt | null {
  const st = f.stage, talk = f.career?.talk;
  if (st.kind === "evening") return letterRoom(st.evening, !!f.own);
  return st.kind === "talk" && talk ? innRoom({ talk, ...(st.stop ? { stop: st.stop } : {}) }, !!f.own) : null;
}
/** The one that was played last, with what is told at the end of it. */
export const roomEnded = (f: CareerFlow): RoomAt | null => f.left ?? null;

/** One thing said in the book, by its number or in his own words as they were read. When it is over it is written to the career, and the path moved on, so that it is never played twice; what is left of the scene is read. */
function bookSaid(f: CareerFlow, st: Extract<Stage, { kind: "scene" }>, it: Said): FlowResult {
  const was = st.play!, told = typeof it === "number" ? frameOf(was).says[it - 1]!.told : undefined, b = st.beats[st.beat]!;
  st.play = playSaid(was, [it]);
  st.said = [...st.said!, it];
  const lines = playLines(f, st.play, told);
  if (!st.play.end) return { lines };
  f.played = bookAt(f, st.play, st.said);
  const c = careerAfter(st.play, f.career!);
  if (st.within) { keep(f, c.service?.jersey === "lay" ? lieAtGorey(c) : c); return { ...after(lines, proceed(f)), told: lines.length }; }
  keep(f, { ...(b.effects ? applyEffects(c, b.effects, c.path[0]!, { kind: "orders" }) : c), path: c.path.slice(1) });
  st.over = true;
  if (st.beat < st.beats.length - 1) { st.beat++; delete st.play; return { lines: [...lines, ...beatLines(st)], told: lines.length }; }
  return { ...after(lines, proceed(f)), told: lines.length };
}

/** The picture at the head of the page that he is at, with the heading it stands under; null, if the page has none. */
export function pictureNow(f: CareerFlow): { title: string; shows: string } | null {
  const b = f.stage.kind === "scene" ? f.stage.beats[f.stage.beat] : undefined;
  return b?.shows ? { title: b.title.toUpperCase(), shows: b.shows } : null;
}

/** The beat at hand; a book in it begun as the career has come to it. */
function beatBegun(f: CareerFlow, st: Extract<Stage, { kind: "scene" }>): string[] {
  const { book } = st.beats[st.beat]!;
  if (!book) return beatLines(st);
  st.play = beginIn(BOOKS[book]!, f.career!);
  st.said = [];
  return ["", `${st.play.book.title.toUpperCase()}  (${frameOf(st.play).place})`, ...playLines(f, st.play)];
}

function beatLines(st: Extract<Stage, { kind: "scene" }>): string[] {
  const b = st.beats[st.beat]!;
  const head = ["", `${b.title.toUpperCase()}  (${st.place})`, "", ...b.lines];
  return b.choices ? [...head, ...choices(b.question ?? "What do you do?", b.choices.map((x) => x.label))] : [...head, "", ON];
}

/** The night that mission 2 is at: the pickup, or the landing, by the pilot's channel in a career that has it (the-night-joined.md). */
const nightLevel = (c: Career): string => (servicePart(c) === "pickup" ? (c.service?.channel ? "pickup-bay" : "pickup") : c.service?.channel ? "pilots-channel" : MISSIONS[SERVICE].level!);

/** A mission played again: straight to sea, the intro's pages being in his papers (T83, C2). */
function again(f: CareerFlow, mission: MissionId): FlowResult {
  f.stage = { kind: "done" };
  const level = mission === SERVICE && f.career ? nightLevel(f.career) : MISSIONS[mission].level!;
  if (mission === SERVICE) return { lines: ["", ...wrap("The night again, from the evening. (Your orders are in your papers.)")], then: { level, service: true } };
  return { lines: ["", ...wrap("The day again, from daybreak. (Your commission and orders are in your papers.)")], then: { level } };
}

/** Mission 2's part in hand (mission-2-joined.md): the landing night as a level, or the week's morning in these pages. */
function service(f: CareerFlow): FlowResult {
  const c = f.career!, title = ["", MISSIONS[SERVICE].title.toUpperCase(), ""];
  // A day taken in hand and not yet played to its end: its level again (J3).
  const pending = c.service?.pending;
  if (pending) {
    // A look left before it was over (T312): up again, or the officers make it for him.
    if (pending.choice.kind === "look") {
      f.stage = { kind: "unfinished" };
      return { lines: [...title, ...wrap(`${place(pending.choice.harbour).name}: you began to look into it, and left it.`), ...choices("What are your orders, sir?", ["Look into it again, for yourself.", "Leave it to the officers."])] };
    }
    const what = pending.choice.kind === "anchorage" ? `The blow, at anchor ${coveOf(c.service!.week!).rides}`
      : `${capital(BATTERY_NAMES[pending.choice.battery] ?? pending.choice.battery)}, ${pending.night ? "by night" : "by day"}`;
    // A raid left unfinished (T229, the user: "there's no way to proceed forward"): he may come away from it, and the week goes on.
    if (pending.choice.kind === "raid") {
      f.stage = { kind: "unfinished" };
      return { lines: [...title, ...wrap(`${what}: it was begun, and left.`), ...choices("What are your orders, sir?", [`Go in again, from the ${pending.night ? "evening" : "morning"}.`, "Come away: the day is spent, and nothing done."])] };
    }
    f.stage = { kind: "done" };
    return { lines: [...title, ...wrap(`${what}: the day is still to be played.`)], then: { level: inHandLevel(pending), service: true } };
  }
  // The boat capsized on the 28th (T170): the gold lost, and with it the service (T175); the night again, or let it stand.
  if (c.service?.capsized) {
    f.stage = { kind: "capsized" };
    return { lines: [...title, ...wrap(`The cutter capsized in the surf on the night of the 28th. ${personIn(c, "second-lieutenant")?.short ?? "The midshipman in her"} got everyone out, and the passengers are aboard again, wet and silent; the gold is at the bottom of the cove. The friends ashore needed it to pay their people and to buy the help the passengers came to rally: without it there is nothing to land them for, and the service has failed.`),
      ...choices("What now?", ["Play the night of the 28th again, from the evening.", "Let it stand: the service has failed."])] };
  }
  // The passage to Jersey, and the day there, between the night and the week (docs/design/the-wounded-first.md).
  const jersey = servicePart(c) === "week" ? c.service?.jersey : undefined;
  if (jersey === "passage" || jersey === "due") {
    const book = jersey === "due" ? "gorey" : "hurt", st = { kind: "scene" as const, beat: 0, beats: [{ title: BOOKS[book]!.title, lines: [], book }], place: BOOKS[book]!.place, within: true as const };
    f.stage = st; return { lines: beatBegun(f, st) };
  }
  if (servicePart(c) === "week" && c.service?.week) {
    const flow: WeekFlow = { week: structuredClone(c.service.week), inHand: playedInHand, firstLieutenant: personIn(c, "first-lieutenant")?.short, career: c, ...(f.own ? { own: true as const } : {}) };
    recoverNotes(flow.week, (w) => companyOf(c, w)); rubOut(flow.week); tellLooks(flow.week);
    f.stage = { kind: "week", flow };
    // The evening's report of a day played as a level, shown once.
    const evening = c.service.evening ? ["", "THE EVENING", "", ...wrap(c.service.evening)] : [];
    // The chart of the bay tells of the day before; what else is told of it is read before the chart is come to.
    const read = !!evening.length && c.service.evening !== flow.week.log.at(-1)?.words;
    if (c.service.evening) { const { evening: _shown, ...rest } = c.service; keep(f, { ...c, service: rest }); }
    if (weekOver(flow.week)) return weekEnded(f, evening);
    // The days that pass by themselves, when what was in hand is done, are told and kept (T260); and the week may be over with them.
    const lines = weekLines(flow), over = weekOver(flow.week);
    if (flow.week.day !== c.service.week.day || flow.week.hours) { keep(f, weekKept(f.career!, flow.week)); flow.career = f.career!; }
    return over ? weekEnded(f, [...title, ...evening, ...lines]) : after([...title, ...evening], { lines }, read);
  }
  f.stage = { kind: "done" };
  // A night to be played again, and why (J7 1: not floated by the flood), shown once.
  const said = c.service?.evening ? ["", ...wrap(c.service.evening)] : [], toRead = said.length ? { read: title.length + said.length } : {};
  if (c.service?.evening) { const { evening: _shown, ...rest } = c.service; keep(f, { ...c, service: rest }); }
  // The pickup's night (J5; T170: the 6th to the 9th of December), and the landing's (the 28th or the 29th of November).
  const date = serviceDate(c);
  if (servicePart(c) === "pickup") return { lines: [...title, ...said, ...wrap(`The night of the ${date}th of December: she goes back to the ${c.service?.channel ? "bay" : "cove"} for the passengers.`)], then: { level: nightLevel(c), service: true }, ...toRead };
  return { lines: [...title, ...said, ...wrap(`The night of the ${date}th of November: your orders are read to you as she lies off the coast.`)], then: { level: nightLevel(c), service: true }, ...toRead };
}

/** "once", "twice", "three times" (T83, C3). */
const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${numberWords(n)} times`);

function toPages(f: CareerFlow, level: string): FlowResult {
  const st = { kind: "pages" as const, level, page: 0 };
  f.stage = st;
  return { lines: pageLines(f, st) };
}

/**
 * Whether the career stands at the part of the mission that was tried and not done. The attempt is kept for good, and the landing lost once and
 * then made was "not yet done" for ever after: he was offered the landing again in place of the week, and again in place of the pickup.
 */
function atALoss(c: Career, mission: MissionId): boolean {
  if (mission !== SERVICE) return true;
  const part = servicePart(c);
  return part === "week" ? false : part === "pickup" ? !!c.service?.pickupLost : true;
}

/** Both missions done. It said only that there was no more, over the menu, and a newcomer could not tell whether he had finished it (2026-12-30). */
const NO_MORE = "You have brought your second service to its end, and that is as far as your career goes for now. There is no more of the career yet. It is kept as it stands, and your letters and what is thought of you are in your papers (type papers at the levels). Any level on the menu may be played again by itself, and a new career goes differently for a captain who does it another way.";

/** The sloop taken in the first command's day and he acquitted, and nothing done since: the day may be had again. Once he goes on, the career as it stood before it is let go. */
const sloopLost = (c: Career): boolean => c.missions["first-command"]?.outcome === "lost" && c.path[0] === "letters" && c.checkpoint?.path[0] === "first-command";

/** The career as it stood when the day began (the user's reload, decided 8): nothing of the day is left in it but that it was tried. */
function asBefore(c: Career): Career {
  const missions = structuredClone(c.missions), from: Career = { ...structuredClone(c.checkpoint ?? newCareer(c.name, c.background)), missions };
  const mission = missions[from.path[0] as MissionId];
  if (mission) delete mission.outcome;
  return from;
}

/** The step at the head of the career's path, begun. */
function proceed(f: CareerFlow): FlowResult {
  const c = f.career!;
  // The day's letter first, whatever the day came to: an ended career's too, since the answer to it says so.
  if (c.evening) {
    const evening = eveningOpened(c, !!f.own);
    f.stage = { kind: "evening", evening };
    return { lines: ["", ...eveningText(evening)] };
  }
  if (c.ended) {
    f.stage = { kind: "ended" };
    // The ship lost in mission 2 (the user, 2026-12-30): how it came to that, each time that he opens it.
    const from = c.checkpoint as Career | undefined, night = from?.path[0] === SERVICE, part = night ? servicePart(from!) : null, told = night && c.service?.evening ? ["", ...wrap(c.service.evening)] : [];
    return { lines: [...told, "", ...wrap(`Your career has ended: you were ${c.ended}.`),
      ...choices("What now?", [!night ? "Play the day again, from where it began." : part === "landing" ? "Play the night again, from the afternoon of the 28th." : `Play that ${part === "pickup" || from!.service?.pending?.night ? "night" : "day"} again, from where it began.`, skipOffer(from ?? c, night ? SERVICE : "first-command"), "Begin a new career.", "Go back to the levels."])] };
  }
  if (sloopLost(c)) {
    f.stage = { kind: "lost" };
    return { lines: ["", `THE LOSS OF THE ${c.ship.name.toUpperCase()}`, "", ...wrap(`The ${c.ship.name} was lost to the French, and a court martial has honourably acquitted you. You may go on from there, or have the day again as if it had never been.`),
      ...choices("What now?", ["Go on.", "Play the day again, from where it began.", "Go back to the levels."])] };
  }
  const head = c.path[0];
  if (!head) { f.stage = { kind: "done" }; return { lines: f.players ? ["", "THE STORY SO FAR", "", ...paragraphs(...NO_MORE_YET)] : ["", ...wrap(NO_MORE)], then: MENU }; }
  if (head === "inn") {
    f.stage = { kind: "talk" };
    if (!c.talk) keep(f, { ...c, talk: innOpened(c) });
    return { lines: talkLines(f, { talk: f.career!.talk! }) };
  }
  if (isMission(head)) {
    const m = MISSIONS[head], r = c.missions[head];
    if (!m.level) {
      f.stage = { kind: "done" };
      return { lines: ["", m.title.toUpperCase(), "", ...wrap("This mission is not yet built. Your career waits here, with your orders in your papers: type papers at the levels to read them.")], then: MENU };
    }
    if (r?.honest && atALoss(c, head)) {
      f.stage = { kind: "decide", mission: head };
      // A day that ended with nothing struck or taken does not pass the gate: say so (T83, C4).
      const why = r.outcome === "empty" ? " The Admiral will not let a day stand in which nothing was struck or taken: play it again, or skip it." : "";
      // How the service's last night went, shown once (the three used).
      const evening = head === SERVICE && c.service?.evening ? ["", ...wrap(c.service.evening)] : [];
      if (evening.length) { const { evening: _shown, ...rest } = c.service!; keep(f, { ...c, service: rest }); }
      return { lines: [...evening, "", ...wrap(`${m.title}: tried ${times(r.attempts)}, and not yet done.${why}`),
        ...choices("What now?", ["Play it again.", skipOffer(c, head), "Go back to the levels."])] };
    }
    if (head === SERVICE) return service(f);
    return toPages(f, m.level);
  }
  // Left in the middle, it goes on after the last choice made in it.
  const script = SCENES[head](c), at = takenUpAt(c, script);
  if (at >= script.beats.length) { keep(f, { ...c, path: c.path.slice(1) }); return proceed(f); }
  const st = { kind: "scene" as const, beat: at, beats: script.beats, place: script.place };
  f.stage = st;
  return { lines: beatBegun(f, st) };
}

/** The six days done: the week's report, then the pickup night (J5). */
function weekEnded(f: CareerFlow, before: string[]): FlowResult {
  const week = f.career!.service!.week!;
  const report = before.some((l) => l === "THE WEEK'S END") ? [] : ["", "THE WEEK'S END", "", ...weekReport(week).flatMap((p) => [...wrap(p), ""])];
  keep(f, weekDone(f.career!));
  return after([...before, ...report], proceed(f), true);
}

const capital = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

/** What a skip passes over, in plain words: the first command whole; of mission 2 its landing alone, when it was that which was lost, or else what is left of it (the user, 2026-12-30). */
function skipOffer(c: Career, mission: MissionId): string {
  if (mission !== SERVICE) return "Skip it: it will count as par (the par letter, and nothing better).";
  if (servicePart(c) === "week") return "Skip the rest of it, and end the mission: the whole of it will count as par, whatever you have done in the week, and nothing better.";
  if (servicePart(c) === "pickup") return "Skip the pickup, and end the mission: the whole of it will count as par, whatever you did in the week, and nothing better.";
  return `Skip ${c.service?.channel ? "that night" : "the landing"}, and no more of the mission: it will count as an ordinary good ${c.service?.channel ? "night" : "one"}, and the week and the pickup are still yours to play.`;
}

/** The landing passed over, and what it is taken to have come to; and the week begun. */
function skipLanding(f: CareerFlow, c: Career): FlowResult {
  keep(f, landingSkipped(c));
  const r = f.career!.service!.week!.royalists, came = r && allBrought(r);
  return after(["", ...wrap(came === undefined ? "The landing is passed over. It is taken that the passengers were put ashore on the night of the 28th, with nobody hurt."
    : `The night of the 28th is passed over. It is taken that you landed the four, brought ${countWords(came)} men off the beach, ${countWords(r!.hurt ?? 0)} of them hurt, and had her out over the bar again before the tide left it, with nobody hurt.`)], proceed(f), true);
}

/** The mission skipped, the par letter shown, and the next step begun. */
function skip(f: CareerFlow, c: Career, mission: MissionId): FlowResult {
  if (mission === SERVICE && servicePart(c) === "landing") return skipLanding(f, c);
  keep(f, skipMission(c, mission));
  const letter = f.career!.letters.at(-1);
  return after(["", `${MISSIONS[mission].title}: skipped, and taken to have gone fairly.`, ...(letter ? ["", ...letter.lines.flatMap((l) => wrap(l))] : [])], proceed(f), true);
}

/** The evening moved on: kept as it stands, or, once the answer is put away, written into the career and the next step begun. */
function eveningOn(f: CareerFlow, e: Evening): FlowResult {
  if (e.beat !== "done") {
    f.stage = { kind: "evening", evening: e };
    keep(f, eveningKept(e));
    return { lines: ["", ...eveningText(e)] };
  }
  f.left = letterRoom(e, !!f.own);
  // A day in which nothing was struck or taken does not stand, and is played again: nor does what its letter did, unless it ended him.
  const { evening: _done, ...before } = f.career!;
  keep(f, before.missions["first-command"]?.outcome === "empty" && !e.insisted ? before : e.career);
  const lines = ["", ...eveningText(e)];
  return { ...after(lines, proceed(f)), told: lines.length };
}

/** The talk as it stands, and what he may type. */
function talkLines(f: CareerFlow, s: TalkAt): string[] {
  const n = s.talk.offered.length;
  return ["", ...asText(s), ...(s.talk.end ? [] : ["", ...wrap(f.own ? `(${upTo(n)}, or say it in your own words; papers to read your papers.)`
    : `(Choose ${upTo(n)}; papers to read your papers.)`)])];
}

/** The talk moved on by a line, and kept; once it is over its end is written into the career, and the next step begun. */
function talkOn(f: CareerFlow, s: TalkAt): FlowResult {
  const lines = talkLines(f, s);
  f.stage = { kind: "talk", ...(s.stop ? { stop: s.stop } : {}) };
  if (s.stop) return { lines };
  keep(f, { ...f.career!, talk: s.talk });
  if (!s.talk.end) return { lines };
  f.left = innRoom(s, !!f.own);
  keep(f, innWritten(f.career!));
  return { ...after(lines, proceed(f)), told: lines.length };
}

/** One line typed, with whoever is to be asked asked (Jev, of what the captain writes himself): what the terminal calls. */
export async function flowSaid(f: CareerFlow, line: string, ask: Ask = askNobody): Promise<FlowResult> {
  const st = f.stage;
  if (st.kind === "talk" && !isPapers(f, line)) return talkOn(f, await step({ talk: f.career!.talk! }, line, ...(f.own ? [readerOf(ask)] : [])));
  if (st.kind === "scene" && st.play && f.own && !isPapers(f, line) && frameOf(st.play).own && line.trim() && !/^\s*\d+\s*$/.test(line)) {
    const printed = typedSaying(st.play, line);
    if (printed) return flowLine(f, String(printed));
    // Opened with a quotation mark, it is speech whatever it is: so a page sends it, and "quit" said to a man on the page does not leave the game.
    const heard = await readIn(st.play, line.trim().replace(/^"([\s\S]*?)"?$/, "$1"), ask, f.career!.seed ?? 0);
    return heard ? { ...bookSaid(f, st, heard), kept: keptLine(heard) } : { lines: wrap(`(That could not be read just now, and nothing has been said. Say it again, or choose ${upTo(frameOf(st.play).says.length)}.)`), unread: true };
  }
  const council = st.kind === "week" ? await councilHeard(st.flow, line, ask) : undefined;
  if (council !== undefined) return council === null ? { lines: wrap(UNREAD), unread: true } : { ...flowLine(f, council), kept: council };
  if (st.kind !== "evening" || isPapers(f, line)) return flowLine(f, line);
  return eveningOn(f, await playEvening(st.evening, typed(st.evening, line), ask));
}

const isPapers = (f: CareerFlow, line: string) => line.trim().toLowerCase() === "papers" && !!f.career;

/** Open the career: a new one asked for, or the step it stands at. `own`: he may write his own words, there being somebody to read them. */
const same = (c: Career): Career => c;
/** The second mission's night by the pilot's channel (the-night-joined.md), in the edition for players; a career past that night is left as it is. */
const withChannel = (c: Career): Career => (servicePart(c) === "landing" && !c.service?.channel ? { ...c, service: { ...c.service, channel: true } } : c);

const careerOf = (c: Career): string => `The career of ${c.name}, ${c.rank}.`;

/** How far a career has come, in a few words: "the first command is behind him". */
function howFar(c: Career): string {
  if (c.ended) return `he was ${c.ended}`;
  if (c.path.includes("first-command")) return "the first command is before him";
  return c.path.includes(SERVICE) ? "the first command is behind him" : "the first command and the service on the Breton coast are behind him";
}
const dayPutBy = (on: string): string => new Date(`${on}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Asked at the players' menu: a new career, which he is asked of again before it is begun; or the careers put by. */
export function openShelf(store: CareerStore, what: "new" | "old", o: { own?: boolean; players?: boolean; now?: Date } = {}): { flow: CareerFlow } & FlowResult {
  let career: Career | null = null;
  try { career = store.load(); } catch { /* it cannot be read: it is put by as it is */ }
  const flow: CareerFlow = { store, career, stage: { kind: "new" }, ...(o.own ? { own: true } : {}), ...(o.players ? { players: true as const } : {}), ...(o.now ? { now: o.now } : {}) };
  if (what === "new") return { flow, lines: ["", "A NEW CAREER", "",
    ...wrap(career ? `You are ${career.name}, ${career.rank}, of the ${career.ship.name}, and ${howFar(career).replace(/\bhim\b/, "you").replace(/^he was/, "you were")}. A new career is another captain's, from his birth and his commission.` : "The career that is kept here could not be read."), "",
    ...wrap(`This one is not lost by it. It is put by just as it stands, under ${career ? "the captain's name and " : ""}today's date, and can be taken up again from the same place. The lessons and trials you have done stay done.`),
    ...choices("What now?", ["Begin a new career.", "Go back to the levels."], "(Choose 1 or 2.)")] };
  const put = store.shelf?.list() ?? [];
  flow.stage = { kind: "shelf", put };
  return { flow, lines: ["", "CAREERS PUT BY", "",
    ...wrap(!put.length ? "There are none that can be read." : career ? `Take one up, and it goes on from where it was left. The career of ${career.name}, which stands now, is put by in its turn.` : "Take one up, and it goes on from where it was left."),
    ...choices(put.length ? "Whose career?" : "What now?", [...put.map((p) => `${p.career.name}, ${p.career.rank}: ${howFar(p.career)}. Put by on ${dayPutBy(p.on)}.`), "Go back to the levels."], `(Choose ${upTo(put.length + 1)}.)`)] };
}

export function openCareer(store: CareerStore | null, o: { own?: boolean; players?: boolean; now?: Date } = {}): { flow: CareerFlow } & FlowResult {
  const was = store?.load() ?? null, career = was && o.players ? withChannel(was) : was;
  const flow: CareerFlow = { store, career, stage: { kind: "background" }, ...(o.own ? { own: true } : {}), ...(o.players ? { players: true as const } : {}), ...(o.now ? { now: o.now } : {}) };
  if (!career) return { flow, lines: backgroundLines() };
  return { flow, ...after([careerOf(career)], proceed(flow)) };
}

/** One line typed while the career flow is open. */
export function flowLine(f: CareerFlow, line: string): FlowResult {
  const said = line.trim();
  if (isPapers(f, line)) return { lines: ["", ...papers(f.career!), "", "(Carry on where you were.)"] };
  const st = f.stage;
  switch (st.kind) {
    case "background": {
      const k = said ? pick(said, BACKGROUNDS.length) : 0;
      if (k === null) return { lines: [`(Choose 1 to ${BACKGROUNDS.length}.)`] };
      f.stage = { kind: "name", background: BACKGROUNDS[k]!.id };
      return { lines: ["", `${BACKGROUNDS[k]!.title}.`, "", NAME_Q] };
    }
    case "name":
      // The one that stands is put by only now, when there is another to take its place.
      if (f.players) f.store?.shelf?.putBy(f.now ?? new Date());
      keep(f, (f.players ? withChannel : same)(newCareer(said.replace(/\s+/g, " ") || DEFAULT_NAME, st.background)));
      return proceed(f);
    case "pages": {
      if (said.toLowerCase() !== "skip" && st.page < introPages(f.career!).length - 1) {
        st.page++;
        return { lines: pageLines(f, st) };
      }
      f.stage = { kind: "done" };
      return { lines: [], then: { level: st.level } };
    }
    // With nobody asked: his own words, if he writes any, are read by the clerk's nearest (flowSaid asks).
    case "evening": {
      let e = sayEvening(st.evening, typed(st.evening, line));
      while (toAsk(e)) e = heard(e, null);
      return eveningOn(f, e);
    }
    // His own words wait on somebody to read them (flowSaid): here only the written sayings are taken.
    case "talk":
      return talkOn(f, chosen({ talk: f.career!.talk! }, line));
    case "capsized": {
      const k = pick(said, 2);
      if (k === null) return { lines: ["(Choose 1 or 2.)"] };
      const c = f.career!;
      if (k === 0) {
        const { capsized: _was, ...rest } = c.service ?? {};
        keep(f, { ...c, service: rest });
        return again(f, SERVICE);
      }
      keep(f, serviceFailed(c));
      return proceed(f);
    }
    case "unfinished": {
      const k = pick(said, 2), c = f.career!;
      if (k === null) return { lines: ["(Choose 1 or 2.)"] };
      if (k === 0) { f.stage = { kind: "done" }; return { lines: [], then: { level: inHandLevel(c.service!.pending!), service: true } }; }
      keep(f, c.service!.pending!.choice.kind === "look" ? lookEnded(c, theirLook(c.service!.week!, c.service!.pending!.choice) ?? { theirs: true, lies: false, guns: 0, soldiers: "none" }) : raidEnded(c, null));
      return proceed(f);
    }
    case "decide": {
      const k = pick(said, 3);
      if (k === null) return { lines: ["(Choose 1 to 3.)"] };
      if (k === 0) return again(f, st.mission);
      if (k === 1) return skip(f, f.career!, st.mission);
      f.stage = { kind: "done" };
      return { lines: [], then: MENU };
    }
    case "ended": {
      const k = pick(said, 4);
      if (k === null) return { lines: ["(Choose 1 to 4.)"] };
      const c = f.career!;
      const from = asBefore(c);
      const mission = isMission(from.path[0] ?? "first-command") ? (from.path[0] as MissionId) : "first-command";
      if (k === 0) { keep(f, from); return mission === SERVICE && servicePart(from) !== "landing" ? service(f) : again(f, mission); }
      if (k === 1) return skip(f, from, mission);
      if (k === 2) { f.career = null; f.stage = { kind: "background" }; return { lines: backgroundLines() }; }
      f.stage = { kind: "done" };
      return { lines: [], then: MENU };
    }
    case "lost": {
      const k = pick(said, 3);
      if (k === null) return { lines: ["(Choose 1 to 3.)"] };
      if (k === 0) { const { checkpoint: _day, ...on } = f.career!; keep(f, on); return proceed(f); }
      if (k === 1) { keep(f, asBefore(f.career!)); return again(f, "first-command"); }
      f.stage = { kind: "done" };
      return { lines: [], then: MENU };
    }
    case "new": {
      const k = pick(said, 2);
      if (k === null) return { lines: ["(Choose 1 or 2.)"] };
      if (k === 1) { f.stage = { kind: "done" }; return { lines: [], then: MENU }; }
      f.career = null; f.stage = { kind: "background" };
      return { lines: backgroundLines() };
    }
    case "shelf": {
      const k = pick(said, st.put.length + 1);
      if (k === null) return { lines: [`(Choose ${upTo(st.put.length + 1)}.)`] };
      const up = st.put[k];
      if (!up) { f.stage = { kind: "done" }; return { lines: [], then: MENU }; }
      f.store!.shelf!.takeUp(up.save, f.now ?? new Date());
      f.career = f.store!.load();
      if (f.players) f.career = withChannel(f.career!);
      return after(["", careerOf(f.career!)], proceed(f));
    }
    case "scene": {
      const b = st.beats[st.beat]!;
      if (st.play) {
        const { says: { length: n }, own } = frameOf(st.play), by = typedSaying(st.play, said), k = by ? by - 1 : pick(said, n), heard = own ? heardIn(said) : null;
        return heard ? bookSaid(f, st, heard) : k === null ? { lines: [own && !f.own && said && !/^\d+$/.test(said) ? ownWords(f, n) : `(Choose 1 to ${n}.)`] } : bookSaid(f, st, k + 1);
      }
      let reply: string[] = [], c = f.career!;
      const last = st.beat === st.beats.length - 1;
      if (b.choices) {
        const k = pick(said, b.choices.length);
        if (k === null) return { lines: [`(Choose 1 to ${b.choices.length}.)`] };
        const ch = b.choices[k]!;
        c = applyEffects(c, ch.effects, c.path[0]!, { kind: "choice", choice: { moment: b.title, taken: ch.label } });
        reply = ["", ...ch.reply];
      }
      // The last choice and the end of the scene are saved together.
      if (last && !st.over) c = { ...c, path: c.path.slice(1) };
      if (c !== f.career) keep(f, c);
      if (!last) {
        st.beat++;
        return after(reply, { lines: beatBegun(f, st) }, !!reply.length);
      }
      return after(reply, proceed(f), !!reply.length);
    }
    case "week": {
      const r = weekLine(st.flow, said);
      keep(f, weekKept(f.career!, st.flow.week));
      // The next morning is his who has lost what he lost today: his marines are counted from it.
      st.flow.career = f.career!;
      if (!r.then) return r;
      // A day taken in hand: its level begun, the choice kept until its end is written (J3).
      if ("level" in r.then && st.flow.play) {
        keep(f, dayInHand(f.career!, st.flow.play.choice, st.flow.play.night));
        f.stage = { kind: "done" };
        return r;
      }
      if (!weekOver(st.flow.week)) { f.stage = { kind: "done" }; return r; }
      return weekEnded(f, r.lines);
    }
    case "done":
      return { lines: [], then: MENU };
  }
}
