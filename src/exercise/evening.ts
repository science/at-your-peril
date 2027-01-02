/**
 * The evening after the first command (docs/design/scenes-in-pictures.md): the captain below in his cabin, the day about
 * him, his letter to the admiral written a matter at a time (in-your-own-words.md; letter.ts reads it), and the admiral's
 * answer. Three parts, all pure:
 *
 * - `dayOf`: what the finished world says of the day, and no more than her captain knows of it by that night.
 * - `Evening`, moved on by `sayEvening` with what a player could type: an empty line, a number, or "=" and his own words.
 *   What he writes himself is asked about first (`toAsk`, `heard`; `playEvening` does the asking).
 * - `eveningFrame`, what the page draws, and `eveningText`, the same evening read without a picture.
 *
 * The career's flow plays it after the first command (src/cli/career-flow.ts), and its own page draws it (tools/scene).
 */
import { FLAGSHIP, FOUGHT, HOME } from "./calendar.ts";
import { numberWords } from "../core/words.ts";
import type { GunSide } from "../ship/guns.ts";
import { nobodySent } from "../orders/convoy.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import type { Answers, Ask, Questions } from "../core/questions.ts";
import type { Career, Letter, Role } from "./career.ts";
import { firstCommandVerdict, heavyLoss, type FirstCommandVerdict } from "./first-command.ts";
import { wrap } from "./intro.ts";
import { clerks, fairly, guardAsked, inHisWords, letterAsked, namedIn, nextMatter, noticesIn, officersNamed, OWN_WORDS_MOST, queried, readLetter, saidOf, unsendable, type GuardAnswers, type LetterAnswers, type Said } from "./letter.ts";
import { aboard, answerTo, CLOSE, easy, effectsOf, kittoAsks, KITTO_NOTICES, KITTO_REFUSES, KITTO_YIELDS, namedBy, NAMED_MOST, officersOf, OPENING, printed, supersededFor, wordingsOf, type Answer, type LetterReading, type Matter, type Notice } from "./letter-words.ts";
import { withDay } from "./day-log.ts";
import { letterIn, letterSent, readingBy } from "./letter-log.ts";
import { applyEffects, prose } from "./scenes.ts";

/**
 * The cabin's after bulkhead and its forward one, metres forward of midships (negative is aft): 2.45 and 4.9 forward of
 * the sternpost, measured off the class's deck plan (RMG J4531). A ball through her is taken to have crossed the cabin at
 * its own height: the game keeps where along her a ball went, and does not keep how high.
 */
const AFTER_BULKHEAD = -10.75;
/** The bulkhead's panels, to either side of the stove's recess, metres from the middle line. */
const PANELS = { from: 0.35, to: 1.6 };

/** A ball that came in astern and crossed the cabin. */
export interface Through {
  /** Whose gun it was, and the weight of its ball. */
  by: string;
  pounder: number;
  /** Where it crossed the after bulkhead: which side of the middle line, and how far from it (m). */
  side: GunSide;
  off: number;
  /** It went the length of her: past the foremost gun's place. */
  length: boolean;
}

/** The day, as her captain has it by that evening. */
export interface Day {
  ship: string;
  /** How it ended: by the fog, by making for port, or with nothing left to do. */
  ended: "fog" | "port" | "done";
  killed: number;
  wounded: number;
  /** A fifth of her people or more. */
  heavy: boolean;
  /** The escorts that struck, those a boat took possession of, and those that never struck. */
  struck: string[];
  boarded: string[];
  away: string[];
  /** Merchantmen in his hands; those that had struck and made off; prizes the enemy had back. */
  merchants: string[];
  ran: string[];
  /** Merchantmen that struck and had no boat sent to them. */
  left: string[];
  retaken: string[];
  /** Minutes from the first ball to strike either ship to the first escort's colours coming down. */
  fought?: number;
  /** Balls in at her stern; holes at the waterline. */
  raked: number;
  leaks: number;
  /** Our own guns dismounted, and how long after daybreak the first ball struck (min). */
  guns: number;
  opened?: number;
  through?: Through;
  /** Guns fired under a false flag, or none. */
  falseColours?: "none" | "French";
  verdict: FirstCommandVerdict;
  /** When each escort that struck did so (s from the day's beginning), and who had each prize back that was retaken: by her name. */
  struckAt?: Record<string, number>;
  retakenBy?: Record<string, string>;
}

const rigs: Record<string, string> = { "French gun-brig": "gun-brig", "armed lugger": "lugger", "chasse-marée": "chasse-marée" };
const rigged = (d: Rigged, name: string) => `${d.rigs[name] ?? "vessel"} ${name}`;
interface Rigged extends Day { rigs: Record<string, string> }

/** The day as the evening has it; null when he has no cabin to go down to (the sloop taken, or the day not done). */
export const dayOf = (w: World): Rigged | null => (w.convoy?.ended === "taken" ? null : theDay(w));

/** What the world says of the day, the sloop taken or not; null when it is not done. */
export function theDay(w: World): Rigged | null {
  const c = w.convoy;
  if (!c?.ended) return null;
  const us = ours(w), r = us.rulings, vessels = c.vessels;
  const vessel = (id: string) => w.ships.find((v) => v.id === id);
  const name = (id: string) => vessel(id)?.ship.name ?? id;
  const names = (p: (x: (typeof vessels)[number]) => boolean) => vessels.filter(p).map((x) => name(x.id));
  const beaten = (id: string) => vessel(id)?.rulings?.beaten;
  const escorts = c.vessels.filter((x) => x.role === "escort");
  const hits = [us, ...escorts.map((x) => vessel(x.id))].flatMap((v) => (v?.rulings?.log ?? []).map((l) => l.t));
  const first = Math.min(...escorts.map((x) => beaten(x.id)?.t ?? Infinity));
  const through = throughCabin(w, us);
  return {
    ship: us.ship.name,
    ended: c.ended === "fog" ? "fog" : c.ended === "made-port" ? "port" : "done",
    killed: r?.killed ?? 0, wounded: r?.wounded ?? 0, heavy: heavyLoss(w),
    struck: names((x) => x.role === "escort" && !!beaten(x.id)),
    boarded: names((x) => x.role === "escort" && x.state === "taken"),
    away: names((x) => x.role === "escort" && !beaten(x.id) && x.state !== "taken"),
    merchants: names((x) => x.role === "merchant" && x.state === "taken"),
    ran: names((x) => x.role === "merchant" && !!x.ranAfterStriking && x.state !== "taken" && !x.retakenBy),
    left: names((x) => nobodySent(w, x)),
    retaken: names((x) => !!x.retakenBy && x.state !== "taken"),
    ...(Number.isFinite(first) && hits.length ? { fought: Math.max(1, Math.round((first - Math.min(...hits)) / 60)) } : {}),
    raked: (r?.log ?? []).filter((l) => l.kind === "through" && l.rakedFrom === "astern").length,
    leaks: r?.holes?.length ?? 0, guns: r?.dismounted?.length ?? 0,
    ...(hits.length ? { opened: Math.round(Math.min(...hits) / 60) } : {}),
    ...(through ? { through } : {}),
    ...(c.firedUnderFalseColours ? { falseColours: c.firedUnder === "none" ? "none" as const : "French" as const } : {}),
    verdict: firstCommandVerdict(w),
    struckAt: Object.fromEntries(escorts.flatMap((x) => { const b = beaten(x.id); return b ? [[name(x.id), b.t]] : []; })),
    retakenBy: Object.fromEntries(vessels.flatMap((x) => (x.retakenBy ? [[name(x.id), x.retakenBy]] : []))),
    rigs: Object.fromEntries(c.vessels.map((x) => [name(x.id), Object.entries(rigs).find(([k]) => vessel(x.id)?.cls.name.startsWith(k))?.[1] ?? "vessel"])),
  };
}

/** The first ball in at her stern whose line crossed the after bulkhead's panels, if there was one. */
function throughCabin(w: World, us: Vessel): Through | undefined {
  for (const l of us.rulings?.log ?? []) {
    if (l.kind !== "through" || l.rakedFrom !== "astern" || !l.sweep) continue;
    const { from, to } = l.sweep;
    if (to.x <= AFTER_BULKHEAD || from.x >= AFTER_BULKHEAD) continue;
    const y = from.y + ((to.y - from.y) * (AFTER_BULKHEAD - from.x)) / (to.x - from.x);
    if (Math.abs(y) < PANELS.from || Math.abs(y) > PANELS.to) continue;
    const by = w.ships.find((v) => v.id === l.by);
    // Her long guns' weight: the ball that rakes a ship from end to end is a long gun's.
    const pounder = Math.max(0, ...(by?.cls.armament ?? []).filter((g) => !/carronade/i.test(g.kind)).map((g) => Number(/\d+/.exec(g.kind)?.[0] ?? 0)));
    return { by: by?.ship.name ?? l.by, pounder, side: y >= 0 ? "starboard" : "larboard", off: Math.abs(y), length: to.x > us.cls.hull.lwl * 0.4 };
  }
  return undefined;
}

// ---------------------------------------------------------------- the evening

/** `letter`: a matter of it being written. `whole`: all written, to be read over and mended. `seal`: the clerk's fair copy. */
export type Beat = "below" | "about" | "letter" | "whole" | "seal" | "answer" | "done";

export interface Evening {
  beat: Beat;
  day: Rigged;
  career: Career;
  /** Whether the captain may write his own words: there is somebody to read them (a key for Jev). */
  own: boolean;
  /** The letter's matters as far as they are written, and which of them is being mended, if one is. */
  said: Said[];
  mending?: number;
  /** What he has just written, not yet on the paper: the clerk is asked whether he can put it down. Or the whole letter, being read. */
  asked?: { say: string } | { read: true };
  /** The words the clerk would not write. The same words given again are insisted on. */
  stopped?: string;
  /** What he asks about those words, when it is not that no officer could send them, but that they are not so; and the matters he has asked it of. */
  query?: string; queries?: Matter[];
  insisted?: true;
  /** He has just insisted, and the clerk has written it. */
  yielded?: true;
  /** What the clerk let be seen at the captain's last words, and all he has let be seen in this letter. */
  notice?: Notice; noticed?: Notice[];
  /** How the letter was read, once and for all, when he let it go to be copied. */
  reading?: LetterReading;
}

export const startEvening = (career: Career, day: Rigged, own = true): Evening => ({ beat: "below", day, career, own, said: [] });

/** The career with the evening still to be played kept in it, and the evening taken up again from there. */
export function eveningKept(e: Evening): Career { const { career, ...evening } = e; return { ...career, evening }; }
export function eveningOpened(c: Career, own: boolean): Evening { const { evening, ...career } = c; return { ...evening!, career, own }; }

/** Written by one of the clerk's wordings (its number), or in his own words, marked with a leading "=". */
export const ownWords = (line: string): string | null => (/^\s*=/.test(line) ? line.replace(/^\s*=/, "").replace(/\s+/g, " ").trim().slice(0, OWN_WORDS_MOST) : null);

/** The evening after one line typed. A line it does not take leaves it as it was. What he writes himself waits to be heard (`toAsk`). */
export function sayEvening(e: Evening, line: string): Evening {
  const s = line.trim(), n = Number(s);
  if (e.asked) return e;
  switch (e.beat) {
    case "below": return s ? e : { ...e, beat: "about" };
    case "about": return s ? e : { ...e, beat: "letter" };
    case "letter": {
      const matter = matterOf(e), own = ownWords(line);
      // Let be as it stands, whoever is or is not there to read his own words.
      if (own && e.mending !== undefined && own === e.said[e.mending]!.words) return put(e, e.said[e.mending]!);
      const named = matter === "credit" ? namedBy(s, e.day, e.career) : null;
      if (named) return put(e, officersNamed(named, e.day, e.career));
      if (own === null) return s && wordingsOf(matter, e.day, e.career)[n - 1] ? put(e, clerks(matter, n - 1, e.day, e.career)) : e;
      if (!own || !e.own) return e;
      const said = saidOf(matter, own, e.day, e.career);
      if (said.clerk !== undefined || e.insisted) return put(e, said);
      if (own === e.stopped && !e.query) return { ...put(e, said), insisted: true, yielded: true };
      const query = own === e.stopped || e.queries?.includes(matter) ? null : queried(own, matter, e.day);
      if (query) return { ...e, stopped: own, query, queries: [...(e.queries ?? []), matter] };
      return { ...e, asked: { say: own } };
    }
    case "whole": {
      if (!s || n === 1) return inHisWords(e.said) && !e.insisted ? { ...rest(e), asked: { read: true } } : read(rest(e), null);
      return e.said[n - 2] ? { ...rest(e), beat: "letter", mending: n - 2 } : e;
    }
    case "seal": return s ? e : { ...e, beat: "answer" };
    case "answer": return s ? e : { ...e, beat: "done", career: written(e) };
    case "done": return e;
  }
}

/** What Jev is to be asked before the evening goes on: of words just written, whether an officer could send them; of the whole letter, how it reads. */
export function toAsk(e: Evening): { about: Record<string, string>; questions: Questions } | null {
  if (!e.asked) return null;
  return "say" in e.asked ? guardAsked(withSaid(e, saidOf(matterOf(e), e.asked.say, e.day, e.career)), e.career, e.asked.say) : letterAsked(e.said, e.day, e.career);
}

/** The evening once Jev has answered. No answer (null) stops nothing: his words are written, and the letter is read by the clerk's wordings nearest to them. */
export function heard(e: Evening, a: Answers<Questions> | null): Evening {
  if (!e.asked) return e;
  const { asked, query: _q, ...now } = e;
  if ("read" in asked) return read(now, a as LetterAnswers | null);
  const guard = a as unknown as GuardAnswers | null, matter = matterOf(e);
  if (guard && unsendable(guard)) return { ...now, stopped: asked.say };
  const seen = e.noticed ?? [], notice = noticesIn(asked.say, matter, guard).find((n) => !seen.includes(n)), next = put(now, saidOf(matter, asked.say, e.day, e.career));
  return notice ? { ...next, notice, noticed: [...seen, notice] } : next;
}

/** One line said, and whatever must be asked asked: what the terminal and the page's server call. */
export async function playEvening(e: Evening, line: string, ask: Ask): Promise<Evening> {
  let now = sayEvening(e, line);
  for (let q = toAsk(now); q; q = toAsk(now)) now = heard(now, await ask(q.about, q.questions));
  return now;
}

const matterOf = (e: Evening): Matter => (e.mending !== undefined ? e.said[e.mending]!.matter : nextMatter(e.said, e.day)!);
const withSaid = (e: Evening, s: Said): Said[] => (e.mending !== undefined ? e.said.map((x, i) => (i === e.mending ? s : x)) : [...e.said, s]);
/** The evening without what the last line left behind. */
const rest = (e: Evening): Evening => { const { stopped: _s, yielded: _y, mending: _m, notice: _n, query: _q, ...r } = e; return r; };
/** A matter put on the paper, and the next begun. */
function put(e: Evening, s: Said): Evening {
  const said = withSaid(e, s);
  return { ...rest(e), said, beat: nextMatter(said, e.day) ? "letter" : "whole" };
}
/** The letter read, and handed to the clerk to be copied. */
const read = (e: Evening, a: LetterAnswers | null): Evening => ({ ...e, beat: "seal", reading: readLetter(e.said, e.day, e.career, a) });

// ---------------------------------------------------------------- the words

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const num = (n: number) => (n ? numberWords(n) : "none");
const person = (c: Career, r: Role) => c.people.find((p) => p.role === r)!;

/** One paragraph on the sheet: what it is, for its place and its hand. */
export interface Paragraph { kind: "head" | "salute" | "body" | "close" | "sign"; words: string; /** The choice that goes back to it, once it is all written. */ mend?: number }

/** His letter as far as he has written it, with its close; `at`: where the matter in hand goes, among the paragraphs. */
export function letterOf(e: Evening): { sheet: Paragraph[]; at: number } {
  const d = e.day;
  if (e.beat === "below" || e.beat === "about") return { sheet: [], at: 0 };
  // From the seal onward it is the clerk's copy that is read and kept.
  const copied = e.beat === "seal" || e.beat === "answer" || e.beat === "done";
  const sheet: Paragraph[] = [
    { kind: "head", words: `His Majesty's Sloop ${d.ship}, ${d.ended === "port" ? "at sea" : "off Ushant"}, ${FOUGHT}.` },
    { kind: "salute", words: "Sir," },
    { kind: "body", words: OPENING },
  ];
  let at = -1;
  for (const [i, s] of e.said.entries()) {
    if (i === e.mending) at = sheet.length;
    else if (s.words) sheet.push({ kind: "body", words: copied ? fairly(s.words) : s.words, ...(e.beat === "whole" ? { mend: i + 2 } : {}) });
  }
  if (at < 0) at = sheet.length;
  // The close and his name from the first, so that the page can lay the whole sheet out once.
  sheet.push({ kind: "close", words: CLOSE }, { kind: "sign", words: e.career.name });
  return { sheet, at };
}

/** The career with the letter gone: the day's events in its log, if the day did not write them there, and the letter as accounts of them. */
function sent(e: Evening): Career {
  const day = e.career.log.events.some((x) => x.when === "first-command" && x.kind !== "mission-ended") ? e.career : withDay(e.career, e.day);
  const text = letterOf(e).sheet.map((p) => p.words).join(" "), laid = e.reading!.fault === "blamed" ? e.said.find((s) => s.matter === "fault")?.words ?? "" : "";
  return letterSent(day, e.reading!, e.day, text, { insisted: !!e.insisted, named: namedIn(text, day), blamed: namedIn(laid, day) });
}

/** The admiral's answer, which follows the day and what has reached him of it (letter-log.ts). */
export function answerOf(e: Evening): Paragraph[] {
  const over = e.day.falseColours || e.insisted, a: Answer = e.insisted && !e.day.falseColours ? supersededFor(e.day) : answerTo(readingBy(sent(e), "carrow", e.day), e.day, e.career);
  return [{ kind: "salute", words: "Sir," }, ...a.paragraphs.map((words) => ({ kind: "body" as const, words })),
    ...(over ? [] : [{ kind: "close" as const, words: "I am, sir, your obedient humble servant," }]), { kind: "sign", words: "E. Carrow" },
    ...(a.postscript ? [{ kind: "body" as const, words: a.postscript }] : [])];
}

/** Why his career ends, when he insisted on a letter no officer could send. */
export const LETTER_ENDED = "superseded in the command for a letter no officer could send";

/** The evening written into the career, once the answer has been read: what each cell of the reading does, both letters, and the reading itself. */
function written(e: Evening): Career {
  const r = e.reading!, kept = (ps: Paragraph[], from: string, to: string, date: string): Letter => ({ date, from, to, lines: ps.map((x) => x.words), whole: true });
  const now = sent(e), out = applyEffects(now, [
    ...(e.insisted ? [] : effectsOf(r, e.day)),
    { letter: kept(letterOf(e).sheet, e.career.name, "Admiral Sir Edmund Carrow", FOUGHT) },
    { letter: kept(answerOf(e), "Admiral Sir Edmund Carrow", e.career.name, HOME) },
  ], "first-command-evening", { id: letterIn(now)!.id }, "heard");
  out.firstLetter = { reading: r, printed: e.insisted ? "not" : printed(r, e.day), ...(e.insisted || e.day.falseColours ? {} : { aboard: aboard(r, e.day, e.career) }) };
  // The day was put down for the Gazette when it ended: a letter that is not sent on is not printed.
  if (out.firstLetter.printed === "not") out.gazetted = out.gazetted.filter((g) => !/off the Breton coast, 1796$/.test(g));
  if (e.insisted) { out.ended = LETTER_ENDED; out.path = []; }
  return out;
}

// ---------------------------------------------------------------- what is drawn, and what is read

/** What stands in the room. Everything here is something he can see. */
export interface RoomShows {
  hole: boolean;
  ensign: boolean;
  /** One, whether one escort was boarded or both: the words tell of the other. */
  sword: boolean;
  stove: boolean;
  /** The pumps going, heard and not seen. */
  pumps: boolean;
  /** The morning the answer comes, in harbour. */
  day: boolean;
}
export interface Thing { id: string; name: string; words: string }

export interface EveningFrame {
  beat: Beat;
  place: string;
  lines: string[];
  room: RoomShows;
  things: Thing[];
  /** The surgeon's list, as he wrote it. */
  list: string[];
  sheet: Paragraph[];
  question?: string;
  choices?: string[];
  /** The first of the choices names officers: whom, what each did that day, and how many at most. Sent back as "1" and their roles; "1" alone names the first two. */
  officers?: { role: Role; name: string; did: string }[];
  most?: number;
  /** The choices are whole wordings for the paper, and he may change one or write his own (sent back as "=" and the text). */
  own?: boolean;
  /** The matter in hand goes before sheet[at]; `now`: the words to begin from, when he comes back to it. */
  asks?: { at: number; now?: string };
  /** Whose hand the sheet is in: the captain's until it is copied. */
  hand?: "captain" | "clerk";
  /** The clerk will not write what he said: it stays open to be mended. The same words again, and he insists. */
  stop?: string;
  answer?: Paragraph[];
  /** The sealing, a step at a time: what he does, and what is seen when he has done it. */
  steps?: { act: string; words: string }[];
  /** How the letter is directed, on its outside. */
  cover?: string[];
}

export function eveningFrame(e: Evening): EveningFrame {
  const d = e.day, ashby = person(e.career, "first-lieutenant").short, late = e.beat === "answer" || e.beat === "done", { sheet, at } = letterOf(e);
  const f: EveningFrame = {
    beat: e.beat, place: late ? `The ${d.ship}, Hamoaze, ${HOME}` : `The ${d.ship}, ${d.ended === "port" ? "standing in for Plymouth" : "off Ushant"}, the evening of ${FOUGHT}`,
    lines: [], room: { hole: !!d.through, ensign: d.boarded.length > 0, sword: d.boarded.length > 0, stove: !d.heavy, pumps: d.leaks > 0 && !late, day: late },
    things: late ? [] : thingsOf(e), list: listOf(d), sheet, hand: late || e.beat === "seal" ? "clerk" : "captain",
  };
  switch (e.beat) {
    case "below":
      f.lines = [d.heavy ? `By seven the last of the wounded has been got below, and as ${ashby} will not hear of being relieved, you leave him the deck and go down to your cabin, where the steward has lit the candle and cleared the table.`
        : `The ${d.ended === "fog" ? "fog has come down again" : "daylight has gone"}, and as there is nothing more to be done tonight you set the watch, give ${ashby} his course, and go below to your cabin, where the steward has the stove alight and the table cleared.`,
      "The letter to Sir Edmund must be written tonight. He will know little of this day but what you tell him, and by it he will judge what you did and whom he has to thank. If he thinks well of it, it will go on to the Admiralty and be printed in the Gazette, where every officer in the service will look to see who is named."];
      break;
    case "about": f.lines = ["Mr Kitto, your clerk, has laid out paper and ink, and waits in the gunroom until he is called. The letter goes by the first boat that can be sent in with it."]; break;
    case "letter": {
      const m = matterOf(e), now = e.stopped ?? (e.mending !== undefined ? e.said[e.mending]!.words : "");
      f.question = (e.notice ? `${KITTO_NOTICES[e.notice]} ` : "") + kittoAsks(m, d, e.career, e.own);
      f.choices = wordingsOf(m, d, e.career).map((w) => w.words || `(${w.gist})`);
      if (m === "credit") { f.officers = officersOf(d, e.career).map(({ role, name, did }) => ({ role, name, did })); f.most = NAMED_MOST; }
      f.own = e.own;
      f.asks = { at, ...(now ? { now } : {}) };
      if (e.stopped) f.stop = e.query ?? KITTO_REFUSES;
      if (e.yielded) f.lines = [KITTO_YIELDS];
      break;
    }
    case "whole":
      f.lines = [...(e.yielded ? [KITTO_YIELDS] : e.notice ? [KITTO_NOTICES[e.notice]] : []), "It is written. Read it over once before Mr Kitto copies it fair."];
      f.choices = ["(Let him copy it.)", ...e.said.map((x) => `(${MENDS[x.matter]})`)];
      break;
    case "seal": 
      f.lines = ["In half an hour Mr Kitto brings back the fair copy, and you must sign it and seal it before the boat goes, for Sir Edmund will hold you to every word of it."];
      f.steps = [
        { act: "Fold it", words: "You fold it in three, and turn in the ends." },
        { act: "Melt the wax", words: "You hold the stick to the candle, and let the wax run on the fold." },
        { act: "Put your seal to it", words: easy(d) ? "You had the seal cut at Plymouth in the week you were given the sloop, and have used it since to ask the dockyard for cordage." : "You had the seal cut at Plymouth in the week you were given the sloop." },
        { act: "Turn it over, and direct it", words: "" },
      ];
      f.cover = ["To", "Admiral Sir Edmund Carrow, K.B.", "Plymouth"];
      break;
    case "answer": f.lines = [
      `You bring her into the Hamoaze on the forenoon of Friday the 21st, and she is hardly fast to her moorings when a boat comes alongside from the ${FLAGSHIP}, the flagship, with a midshipman in it, and a letter in the midshipman's hat.${d.through ? " The carpenter has made good the bulkhead of your cabin in new deal, which is still to be painted." : ""}`,
      "Your own letter was in two days before you, and this is Sir Edmund's answer. You have carried it below and shut the door, and have read the outside of it three times over. He has your name right, and the sloop's, but the outside of a letter does not say whether a man is made or ruined, and you sit idling with your knife and let the wax alone a minute longer, while it may still be either."]; f.answer = answerOf(e); break;
    case "done": f.answer = answerOf(e); f.lines = [e.insisted || d.falseColours ? "You put it away with your papers." : "You put it away with your papers. An admiral who names the hour means it, and you send your steward to see what can be done with your best coat before ten tomorrow."]; break;
  }
  return f;
}

/** What he may go back to, once it is all written. */
const MENDS: Record<Matter, string> = { telling: "Mend how it is told.", credit: "Mend to whom it is owing.", fault: "Mend what went wrong.", dead: "Mend what is said of the dead.", ask: "Mend what is asked for." };

const listOf = (d: Rigged) => ["A List of Killed and Wounded", `on board His Majesty's Sloop ${d.ship}`, `Killed, ${d.killed}`, `Wounded, ${d.wounded}`, `Total, ${d.killed + d.wounded}`, "Alexr Rennie, Surgeon"];

function thingsOf(e: Evening): Thing[] {
  const d = e.day, out: Thing[] = [], rennie = person(e.career, "surgeon").short, brand = person(e.career, "coxswain").short;
  const down = d.killed + d.wounded;
  out.push({ id: "list", name: "the surgeon's list", words: down ? `${rennie}'s list, in a fine clear hand. ${cap(num(d.killed))} killed, ${num(d.wounded)} wounded.` : `${rennie}'s list, with nobody on it. He has signed it all the same.` });
  if (d.through) out.push({ id: "ball", name: "a round shot", words: `A French ${numberWords(d.through.pounder)}-pounder's ball.${d.through.length ? ` It came in at the stern and went the length of her. ${brand}, your coxswain, found it right forward, and thought you would like to have it.` : ` ${brand}, your coxswain, found it, and thought you would like to have it.`}` });
  if (d.through) out.push({ id: "hole", name: "the shot hole", words: `The ${d.through.by} did that. The ball came in through the bread-room and passed over your table, at about the height of a man's head as he sits writing.` });
  if (d.boarded.length) out.push({ id: "ensign", name: "an ensign", words: `The ${d.boarded[0]}'s colours${d.boarded[1] ? `, with the ${d.boarded[1]}'s under them` : ""}. It is good bunting, and smells of smoke.` });
  if (d.boarded.length) out.push({ id: "sword", name: "a sword", words: `${d.boarded[1] ? `The ${d.boarded[0]}'s captain's` : "Her captain's"}. It was offered properly, hilt first, and you did not know what to say, and took it.${d.boarded[1] ? ` The ${d.boarded[1]}'s captain had put his over the side before the boat came, and begged your pardon for it.` : ""}` });
  out.push({ id: "stove", name: "the stove", words: d.heavy ? "It was put out when she cleared for action. Nobody has thought of lighting it." : "It was put out when she cleared for action. The steward has it going again." });
  out.push({ id: "wine", name: "a glass of madeira", words: d.heavy ? "Your steward poured it before he went forward to help the surgeon." : "Your steward poured it when he had seen to the stove." });
  out.push({ id: "watch", name: "your watch", words: "A quarter past seven. You had taken it for midnight." });
  out.push({ id: "hat", name: "your hat", words: d.heavy ? "Your second-best hat. It was the best until this morning." : "Your second-best hat. The best is in its box." });
  out.push({ id: "spyglass", name: "your glass", words: "You first made out the convoy with it, at daybreak." });
  out.push({ id: "log", name: "the log", words: `The deck log, in ${person(e.career, "first-lieutenant").short}'s writing from ${d.heavy ? "the first shot onward" : "daybreak to dusk"}. The letter must agree with it.` });
  return out;
}

/** The evening read without a picture: everything the page draws that has words. */
export function eveningText(e: Evening): string[] {
  const f = eveningFrame(e), out = [f.place, ...(f.lines.length ? ["", ...prose(...f.lines)] : [])];
  if (f.beat === "about") for (const t of f.things) out.push("", ...prose(`${cap(t.name)}. ${t.words}`));
  const paper = (ps: Paragraph[]) => ps.flatMap((p) => ["", ...prose(p.words).map((l) => `  ${l}`)]);
  if (f.sheet.length && f.beat !== "answer" && f.beat !== "done") out.push("", f.hand === "clerk" ? "The fair copy:" : "Your letter:", ...paper(f.sheet));
  if (f.beat === "answer") out.push("", "The Admiral's answer:", ...paper(f.answer!));
  if (f.cover) out.push("", ...prose("Folded in three, sealed with your own seal, and directed on the outside:"), "", ...f.cover.map((l) => `  ${l}`));
  if (f.stop) out.push("", ...prose(`You said: ${e.stopped}`, f.stop));
  if (f.question) out.push("", ...prose(f.question));
  if (f.beat === "letter") {
    out.push("");
    for (const [i, w] of wordingsOf(matterOf(e), e.day, e.career).entries()) out.push(...wrap(`${i + 1}. ${w.gist}`, "   ", ""), ...(w.words ? wrap(w.words, "      ", "      ") : []));
    if (f.officers && !f.stop) out.push("", ...prose("1 alone names those two. To name one or two others, put them after it, as in: 1 penhallow rennie"), "", ...f.officers.flatMap((o) => wrap(`${o.name}. ${o.did}`, "      ", "   ")));
    if (f.asks!.now && !f.stop) out.push("", ...prose(`As it stands: ${f.asks!.now}`));
    out.push("", ...prose(f.stop ? `(Say it another way, choose 1 to ${f.choices!.length}, or type = alone to let it stand.)` : f.own ? `(Choose 1 to ${f.choices!.length}, or write your own words.)` : `(Choose 1 to ${f.choices!.length}. )`));
  } else if (f.choices) {
    out.push("", ...f.choices.map((c, i) => `${i + 1}. ${c.replace(/^\((.*)\)$/, "$1")}`), "", `(Choose 1 to ${f.choices.length}.)`);
  } else if (f.beat !== "done") out.push("", "(Enter to go on.)");
  return out;
}

/** A line typed at the terminal, as the page would send it: words are his own, marked "="; "=" alone gives again the words the clerk would not write. */
export function typed(e: Evening, line: string): string {
  const s = line.trim();
  if (e.beat !== "letter" || !s || /^\d+$/.test(s)) return line;
  if (matterOf(e) === "credit" && namedBy(s, e.day, e.career)) return s;
  if (s === "=") return e.stopped ? `=${e.stopped}` : line;
  return s.startsWith("=") ? line : `=${s}`;
}
