/**
 * A scene told in paintings and played by what the captain says (docs/design/the-lightbox.md): the engine for any of them. The scene itself is a `Book`, which is data and
 * nothing else: its moments, what may be said in each, how it is answered, which paintings go with it, what is kept count of, what is to be won, and what follows in the
 * career. A new scene is a new book (src/exercise/books) and its paintings. Pure: the page draws `frameOf` (tools/scene/src/lightbox), and `faultsOf` reads a book through
 * by every way there is, for its test (test/exercise/books.test.ts).
 */
import type { CouncilNote, Noting } from "./council-notes.ts";
import type { WeekChart } from "./week-chart.ts";
import type { Background, Career, Role, Service } from "./career.ts";
import { accountsTo, happened, tell, type CareerEvent, type How } from "./career-log.ts";
import type { MissionId, Outcome, SceneId } from "./missions.ts";
import { settlePromises } from "./promises.ts";
import { applyEffects, type Effect } from "./scenes.ts";
import { aboutTimeWords } from "../core/clock.ts";

/** Whether something is so just now: a count within bounds, or a fact of how the scene was come to. */
export type When = { count: string; least?: number; most?: number } | { fact: string; is: string | readonly string[] } | { all: readonly When[] } | { any: readonly When[] } | { not: When };
/** Where on the chart a line is about: a place of the week (week-bay.ts, a district), and if it names one, the very spot (coast/places.ts; or "cove"). */
export interface Whereabouts { place?: string; spot?: string }
/** What is to be pencilled on the chart once a line has been heard: a note (council-notes.ts), by the man who said it. */
export type Jot = Omit<Noting, "from">;
/** Told or said. In its words {captain} and the other names stand for who they are. `shows`: a painting, or the paintings to choose from, or a mood from the gallery. */
export interface Line {
  words: string; shows?: string | readonly string[]; when?: When;
  /** The painting that is up is gone over to this place in it, 0 to 1 across and down and so near, in so many seconds. */
  toward?: { x: number; y: number; z: number; seconds: number };
  /** In a scene that is held on the chart (`Book.chart`): where it is about, who says it, and the notes that it leaves (docs/design/the-council.md, "On the chart"). */
  on?: Whereabouts; by?: string; jots?: readonly Jot[];
}
/**
 * What the career must hold for a scene to be come to in one way: how a mission came out; how he was born; that somebody has been given an account of a kind of event
 * (of any event, if none is named), told in one of these ways, though it were only that it was left out; or that an event was written, with this among its facts, or so
 * many seconds into its day; or how a thing was arranged for the service (`Career.service`); or that a post is held by another man than the one named.
 */
export type Known = { mission: MissionId; came: Outcome | readonly Outcome[] } | { born: Background } | { given: string; of?: string; how: readonly How[] } | { event: string; has?: Readonly<Record<string, string>>; after?: number } | { service: keyof Service; is: string } | { post: Role; not: string };
export interface Change { count: string; by: number; when?: When }
export interface Consequence { effect: Effect; when?: When }
/** What a kind of thing said does: the first of its answers that fits, and all of the rest that do, as things stood before it was said. */
export interface Act {
  /** To whom it is said, who alone hears it, where that is not whom the scene is with. */
  with?: string;
  answers: readonly Line[]; changes?: readonly Change[]; effects?: readonly Consequence[]; accounts?: Accounts;
  /** Said a second time in the scene, it is answered so, and moves nothing and nobody again. */
  again?: Line;
  /** A question that is answered where he stands: the moment waits, and nothing in it is told over again. */
  stays?: true;
}
/** By saying it he gives whom the scene is with an account of every event of these kinds that he had left out to him, or denied. */
export interface Accounts { of: readonly string[]; how: How }
/** Something the captain may say, or, in round brackets, do. `told`: how what he did is told afterwards. */
export interface Saying { act: string; words: string; told?: string; when?: When; /** Where on the chart it is about. */ on?: Whereabouts }
/** Something he may be taken to mean when he speaks for himself: what it does, how it is described to whoever reads him, and how sure that must be before it is done (own-words.ts, `barOf`, if it is not said). */
export interface Meaning {
  act: string; meant: string; when?: When; sure?: number;
  /** Said to him when he seems to mean it and it is not certain, before anything is done: something that he may answer with yes or no. */
  check?: Line;
}
/**
 * A moment where the captain may say his own words (the-lightbox.md, "In his own words"). Whatever is written there to be said must be among the meanings, and there may be others that are
 * reached in no other way. Said to him when it cannot be told what he means, and when it is sense but nothing that was foreseen: the first time, the second, and the last from then on. Neither
 * grants anything or moves anybody.
 */
export interface Own { matter: string; means: readonly Meaning[]; unsure: readonly Line[]; beside: readonly Line[] }
/** His own words, and what they were taken to mean: an act of the book, or nothing; `beside`, if they were sense and nobody foresaw them; `seems`, if they were likely enough to mean this for him to be asked outright. */
export interface Heard { words: string; act: string | null; beside?: true; seems?: string }
/** One thing said in a scene: the number of what was written there, or his own words as they were read. So a scene is played again with nobody asked. */
export type Said = number | Heard;
export interface Moment {
  lines: readonly Line[];
  /** What is seen as it is told, until a line shows something else. */
  shows: string | readonly string[];
  /** Kept count of as it is come to. */
  enters?: readonly Change[];
  says?: readonly Saying[];
  own?: Own;
  /** What he may ask here besides, in plain words that the terminal reads by itself (council-flow.ts): it is written nowhere, and whoever reads his own words is not told of it. Each is answered, and the moment waits. */
  asides?: readonly string[];
  /** The first of these that fits is what follows. A moment with nothing to say and nothing to follow is the end. */
  next?: readonly { to: string; when?: When }[];
}
export interface Count { from: number | readonly { is: number; when?: When }[]; least?: number; most?: number }
export interface Book {
  id: string; title: string; place: string;
  /** The chart that it is held over, if it is: this morning's, and what has been noted on it before (docs/design/the-council.md, "On the chart"). */
  chart?: { week: WeekChart; notes: readonly CouncilNote[] };
  /** The button that begins it, and the one that ends it. */
  enter: string; /** What the button says at the end: where he goes from here, the first whose condition holds. */ leave: string | readonly { words: string; when?: When }[];
  /** The painting it opens on, and the moods: for each, the paintings that will do, the likeliest first. */
  opens: string; gallery: Readonly<Record<string, readonly string[]>>;
  names: Readonly<Record<string, string>>;
  /** The ways it may be come to, as they are offered when it is tried by itself. */
  trials: readonly { words: string; facts: Readonly<Record<string, string>> }[];
  /** How it was come to: each fact, and what it may be; the first is what it is if nobody says. */
  facts: Readonly<Record<string, readonly string[]>>;
  /** Whom it is with: who hears what is said in it. */
  with: string;
  /** How the career says it was come to: for each fact, the first of these that is so. Else the fact is the first of what it may be. */
  known?: Readonly<Record<string, readonly { is: string; when: Known }[]>>;
  /** Names found in the log: a fact of the first event of a kind, or the hour that it happened; or the man who holds a post. Else they are the book's own. */
  called?: Readonly<Record<string, { event: string; fact?: string } | { post: Role }>>;
  /** Who is seen in the pictures, by the post he holds: they are painted with one man, and another who has the place is seen in his own versions of them. Where nobody has painted him, others that he is not in. */
  cast?: { post: Role; painted: string; as: Readonly<Record<string, Readonly<Record<string, string>>>>; else: Readonly<Record<string, string>> };
  counts: Readonly<Record<string, Count>>;
  first: string; moments: Readonly<Record<string, Moment>>; acts: Readonly<Record<string, Act>>;
  /** Broken off from anywhere, when this is so: straight to that moment, with this said first. */
  cut?: { when: When; to: string; lines: readonly Line[] };
  /** What the captain may come away with. */
  goals: readonly { id: string; words: string; when: When; /** Something to be had only where the scene is come to so. */ only?: When }[];
  /** How it may end: the first that fits, its last words, and what is written to his career then. */
  ends: readonly { id: string; when?: When; lines: readonly Line[] }[];
  after: readonly Consequence[];
}

export interface Play {
  book: Book; names: Record<string, string>; facts: Record<string, string>; counts: Record<string, number>;
  at: string; passed: string[]; answer: Line | null; cut: boolean; end?: string;
  /** Everything he has said, with where, and what it does; and what the scene does by how it ended. */
  said: { moment: string; act: string; words: string; own?: true; effects: Effect[]; accounts?: Accounts; with?: string }[]; after: Effect[];
  /** What he said last has been answered, and the moment waits: it was a question, or his own words came to nothing. And how often they have here, by how he was answered. */
  waits?: true; /** What he was asked outright, just now, whether he meant. */ checked?: string; missed?: Partial<Record<"unsure" | "beside", number>>;
}

const holds = (p: Pick<Play, "facts" | "counts">, w: When | undefined): boolean => {
  if (!w) return true;
  if ("count" in w) { const n = p.counts[w.count] ?? 0; return n >= (w.least ?? -Infinity) && n <= (w.most ?? Infinity); }
  if ("fact" in w) return [w.is].flat().includes(p.facts[w.fact]!);
  return "all" in w ? w.all.every((x) => holds(p, x)) : "any" in w ? w.any.some((x) => holds(p, x)) : !holds(p, w.not);
};
const fill = (p: Pick<Play, "names">, s: string): string => s.replace(/\{(\w+)\}/g, (all, n: string) => p.names[n] ?? all);
/** The names put into everything that has words in it: an entry of the ledger as well as a line. */
const filled = <T>(p: Pick<Play, "names">, x: T): T => (typeof x === "string" ? fill(p, x) : Array.isArray(x) ? x.map((y) => filled(p, y)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, filled(p, v)])) : x) as T;
function changed(p: Play, changes: readonly Change[] | undefined): Record<string, number> {
  const to = { ...p.counts };
  for (const c of changes ?? []) if (holds(p, c.when)) { const { least = -Infinity, most = Infinity } = p.book.counts[c.count]!; to[c.count] = Math.max(least, Math.min(most, to[c.count]! + c.by)); }
  return to;
}
const gained = (p: Play, from: readonly Consequence[] | undefined): Effect[] => (from ?? []).filter((c) => holds(p, c.when)).map((c) => filled(p, c.effect));

/** Come to a moment; and if it is the last, to how it ends. */
function come(p: Play, at: string): Play {
  const m = p.book.moments[at]!, { waits: _w, checked: _c, missed, ...rest } = p, now: Play = { ...rest, ...(at === p.at && missed ? { missed } : {}), at, passed: [...p.passed, at] }, next = { ...now, counts: changed(now, m.enters) };
  if (m.says) return next;
  return { ...next, end: p.book.ends.find((e) => holds(next, e.when))!.id, after: gained(next, p.book.after) };
}

/** The scene begun, as it was come to; `names` over the book's own. A fact that the book has not heard of is passed over. */
export function begin(book: Book, facts: Record<string, string | null | undefined> = {}, names: Record<string, string> = {}): Play {
  const known = Object.fromEntries(Object.entries(book.facts).map(([f, of]) => [f, of.find((v) => v === facts[f]) ?? of[0]!])), bare = { facts: known, counts: {} as Record<string, number> };
  for (const [n, c] of Object.entries(book.counts)) bare.counts[n] = typeof c.from === "number" ? c.from : c.from.find((x) => holds(bare, x.when))!.is;
  return come({ book, names: { ...book.names, ...names }, ...bare, at: "", passed: [], answer: null, cut: false, said: [], after: [] }, book.first);
}

const eventsOf = (c: Career, kind: string): CareerEvent[] => c.log.events.filter((e) => e.kind === kind);
function isKnown(c: Career, k: Known): boolean {
  if ("mission" in k) return [k.came].flat().includes(c.missions[k.mission]?.outcome as Outcome);
  if ("born" in k) return c.background === k.born;
  if ("post" in k) return c.people.some((x) => x.role === k.post && x.short !== k.not);
  if ("service" in k) return String(c.service?.[k.service]) === k.is;
  if ("given" in k) return (k.of ? eventsOf(c, k.of) : c.log.events).some((e) => accountsTo(c, k.given, e.id).some((a) => k.how.includes(a.how)));
  return eventsOf(c, k.event).some((e) => (k.after === undefined || (e.t ?? -1) >= k.after) && Object.entries(k.has ?? {}).every(([f, v]) => [e.facts?.[f]].flat().includes(v)));
}
/** How the scene is come to in this career, and what everything in it is called. */
export function howCome(book: Book, c: Career): { facts: Record<string, string>; names: Record<string, string> } {
  const facts = Object.fromEntries(Object.entries(book.known ?? {}).flatMap(([f, ways]) => { const w = ways.find((x) => isKnown(c, x.when)); return w ? [[f, w.is]] : []; }));
  const found = Object.fromEntries(Object.entries(book.called ?? {}).flatMap(([n, by]) => {
    if ("post" in by) { const man = c.people.find((x) => x.role === by.post); return man ? [[n, man.short]] : []; }
    const { event, fact } = by, e = eventsOf(c, event)[0], v = !e ? undefined : fact ? e.facts?.[fact] : e.t === undefined ? undefined : aboutTimeWords(e.t);
    return v === undefined ? [] : [[n, String(v)]];
  }));
  return { facts, names: { ...found, captain: c.name.split(" ").at(-1)!, ship: c.ship.name } };
}
/** The book with the pictures of whoever holds the post now. */
function castFor(book: Book, c: Career): Book {
  const { cast } = book, man = cast && c.people.find((p) => p.role === cast.post)?.short; if (!cast || man === cast.painted) return book;
  const by = cast.as[man ?? ""] ?? cast.else, own = (s: string) => by[s] ?? s;
  const recast = (x: unknown, key = ""): unknown => Array.isArray(x) ? x.map((y) => recast(y, key)) : typeof x === "string" ? (key === "shows" || key === "opens" ? own(x) : x)
    : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, recast(y, k)])) : x;
  return { ...(recast({ ...book, gallery: {} }) as Book), gallery: Object.fromEntries(Object.entries(book.gallery).map(([k, all]) => [k, [...new Set(all.map(own))]])), cast };
}
/** The scene begun as the career has come to it. */
export const beginIn = (book: Book, c: Career): Play => { const { facts, names } = howCome(book, c); return begin(castFor(book, c), facts, names); };

export const sayingsOf = (p: Play): Saying[] => (p.book.moments[p.at]!.says ?? []).filter((s) => holds(p, s.when)).map((s) => filled(p, s));

/** He says the nth of what he may say, from 1. Anything else leaves it as it was. */
export function say(p: Play, n: number): Play { const s = sayingsOf(p)[n - 1]; return s ? said(p, s) : p; }

/** Where the captain may speak for himself just now, and what he may be taken to mean there; null, if he may not. */
export function ownOf(p: Play): Own | null { const own = p.end ? undefined : p.book.moments[p.at]!.own; return own ? { ...own, means: own.means.filter((m) => holds(p, m.when)) } : null; }

/** He says his own words, which have been read. What was meant is done; if nobody could tell, or nobody foresaw it, he is answered and nothing else comes of it. */
export function hear(p: Play, h: Heard): Play {
  if (h.act && !p.end && p.book.moments[p.at]!.asides?.includes(h.act)) return said(p, { act: h.act, words: h.words }, true);
  const own = ownOf(p); if (!own) return p;
  if (h.act && own.means.some((m) => m.act === h.act)) return said(p, { act: h.act, words: h.words }, true);
  const { checked: _c, ...was } = p, check = own.means.find((m) => m.act === h.seems)?.check; if (check) return { ...was, answer: check, waits: true, checked: h.seems! };
  const how = h.beside ? "beside" : "unsure", lines = own[how].filter((l) => holds(p, l.when)), n = p.missed?.[how] ?? 0;
  return { ...was, answer: lines[Math.min(n, lines.length - 1)] ?? null, waits: true, missed: { ...p.missed, [how]: n + 1 } };
}
/** Everything that was said, said again. */
export const play = (p: Play, all: readonly Said[]): Play => all.reduce<Play>((now, x) => (typeof x === "number" ? say(now, x) : hear(now, x)), p);

function said(p: Play, s: Pick<Saying, "act" | "words">, own = false): Play {
  const act = p.book.acts[s.act]!, over = act.again && p.said.some((x) => x.act === s.act) ? act.again : null, answer = over ?? act.answers.find((a) => holds(p, a.when)) ?? null;
  const now: Play = { ...p, answer, counts: over ? p.counts : changed(p, act.changes), said: [...p.said, { moment: p.at, act: s.act, words: s.words, ...(own ? { own: true as const } : {}), effects: over ? [] : gained(p, act.effects), ...(act.with ? { with: act.with } : {}), ...(act.accounts && !over ? { accounts: act.accounts } : {}) }] };
  if (act.stays) { const { checked: _c, ...stands } = now; return { ...stands, waits: true }; }
  const to = p.book.moments[p.at]!.next!.find((x) => holds(now, x.when))!.to, { cut } = p.book;
  return cut && to !== cut.to && holds(now, cut.when) ? come({ ...now, cut: true }, cut.to) : come(now, to);
}

/** Every painting that belongs to a moment: what is shown as it is told, and as anything said in it is answered. */
export function paintingsAt(book: Book, at: string): string[] {
  const m = book.moments[at]; if (!m) return [];
  const of = (s: string | readonly string[] | undefined): readonly string[] => (s === undefined ? [] : typeof s === "string" ? book.gallery[s] ?? [s] : s);
  return [...new Set([...of(m.shows), ...m.lines.flatMap((l) => of(l.shows)), ...[...new Set([...(m.says ?? []), ...(m.own?.means ?? [])].map((s) => s.act))].flatMap((a) => [...book.acts[a]!.answers, ...(book.acts[a]!.again ? [book.acts[a]!.again!] : [])].flatMap((l) => of(l.shows))), ...[...(m.own?.unsure ?? []), ...(m.own?.beside ?? []), ...(m.own?.means ?? []).flatMap((x) => x.check ?? [])].flatMap((l) => of(l.shows))])];
}

/** What is drawn. `shows` is always a list, the likeliest first: the page takes one that has not lately been up. */
export interface Drawn extends Pick<Line, "toward" | "on" | "by" | "jots"> { words: string; shows?: readonly string[] }
export interface PlayFrame {
  title: string; place: string; at: string;
  /** The answer to what was said last, if there was one; then what is told and said in this moment. */
  answer?: Drawn; lines: Drawn[]; shows: readonly string[];
  says: { /** What it is, in a scene that is held on the chart. */ act?: string; words: string; told?: string; on?: Whereabouts }[]; end?: string; leave: string;
  /** He may say his own words here, if there is anybody to read them. */
  own?: true;
  goals: { id: string; words: string; won: boolean }[];
}
export function frameOf(p: Play): PlayFrame {
  const { book } = p, m = book.moments[p.at]!, all = (s: string | readonly string[]): readonly string[] => (typeof s === "string" ? book.gallery[s] ?? [s] : s);
  const drawn = (l: Line): Drawn => ({ words: fill(p, l.words), ...(l.shows ? { shows: all(l.shows) } : {}), ...(l.toward ? { toward: l.toward } : {}), ...(l.on ? { on: l.on } : {}), ...(l.by ? { by: l.by } : {}), ...(l.jots ? { jots: l.jots } : {}) }), told = (ls: readonly Line[]) => ls.filter((l) => holds(p, l.when)).map(drawn);
  return { title: book.title, place: fill(p, book.place), at: p.at, ...(p.answer ? { answer: drawn(p.answer) } : {}), lines: p.waits ? [] : [...(p.cut ? told(book.cut!.lines) : []), ...told(m.lines), ...(p.end ? told(book.ends.find((e) => e.id === p.end)!.lines) : [])],
    shows: all(m.shows), says: sayingsOf(p).map(({ act, words, told: t, on }) => ({ ...(book.chart ? { act } : {}), words, ...(t ? { told: t } : {}), ...(on ? { on } : {}) })), ...(p.end ? { end: p.end } : ownOf(p) ? { own: true as const } : {}), leave: typeof book.leave === "string" ? book.leave : book.leave.find((l) => holds(p, l.when))!.words, goals: goalsOf(p) };
}
const plainly = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** A choice said in the very words printed for it is that choice, and nobody is asked to read it (a playtest, 2026-12-26). */
export function choiceInItsWords(says: readonly { words: string }[], line: string): number | null {
  const said = plainly(line), i = said ? says.findIndex((x) => plainly(x.words) === said) : -1;
  return i < 0 ? null : i + 1;
}
/** What of the things that may be said here a typed line is, by its own printed words, or, if `part`, by some whole words of it that are in no other (a place's name): its number, or 0. It needs nobody to read it. */
export function typedSaying(p: Play, line: string, part = false): number {
  const { says } = frameOf(p), same = choiceInItsWords(says, line), said = plainly(line); if (same) return same;
  if (!part || said.length < 4) return 0;
  const having = says.flatMap((s, i) => (` ${plainly(s.words)} `.includes(` ${said} `) ? [i + 1] : [])); return having.length === 1 ? having[0]! : 0;
}

const goalsOf = (p: Play) => p.book.goals.filter((g) => holds(p, g.only)).map((g) => ({ id: g.id, words: fill(p, g.words), won: holds(p, g.when) }));

/** The career once it is over: each thing said in it an event of its own, heard by whom it was said to, and moving whom it moved; then how it ended. Nothing is, before then. */
export function careerAfter(p: Play, c: Career): Career {
  if (!p.end) return c;
  const what = [...p.said.map((s) => ({ kind: "said", choice: { moment: s.moment, taken: s.words }, facts: { act: s.act, ...(s.own ? { own: true } : {}) }, effects: s.effects, accounts: s.accounts, to: s.with ?? p.book.with })), { kind: "talk", facts: { end: p.end }, effects: p.after, accounts: undefined, to: p.book.with }];
  const after = what.reduce((now, { effects, accounts, to, ...e }) => {
    const out = structuredClone(now), id = happened(out, { when: p.book.id, who: [to], ...e });
    tell(out, id, to, "saw");
    const hid = (x: CareerEvent) => { const his = accountsTo(out, p.book.with, x.id); return his.length > 0 && his.every((a) => a.how === "leftout" || a.how === "denied"); };
    if (accounts) for (const x of out.log.events.filter((y) => accounts.of.includes(y.kind) && hid(y))) tell(out, x.id, p.book.with, accounts.how, { by: "captain" });
    return applyEffects(out, effects, p.book.id, { id });
  }, c);
  settlePromises(after, p.book.id as SceneId);
  return after;
}

/** Read through by every way there is: what in the book is wrong, in words; nothing, if nothing is. `paintings`: those there are. */
export function faultsOf(book: Book, paintings: ReadonlySet<string>): string[] {
  const out = new Set<string>(), been = { moments: new Set<string>(), sayings: new Set<string>(), acts: new Set<string>(), ends: new Set<string>(), won: new Set<string>() };
  const paint = (s: string | readonly string[] | undefined, where: string) => { for (const n of s === undefined ? [] : typeof s === "string" ? book.gallery[s] ?? [s] : s) if (!paintings.has(n)) out.add(`${where}: there is no painting ${n}`); };
  const asks = (w: When | undefined, where: string): void => { if (!w) return; if ("count" in w) { if (!book.counts[w.count]) out.add(`${where}: nothing keeps count of ${w.count}`); } else if ("fact" in w) { for (const v of [w.is].flat()) if (!book.facts[w.fact]?.includes(v)) out.add(`${where}: ${w.fact} is never ${v}`); } else for (const x of "all" in w ? w.all : "any" in w ? w.any : [w.not]) asks(x, where); };
  const line = (l: Line, where: string) => { asks(l.when, where); paint(l.shows, where); for (const [, n] of l.words.matchAll(/\{(\w+)\}/g)) if (!(n! in book.names)) out.add(`${where}: nobody is called {${n}}`); };
  const change = (c: Change, where: string) => { asks({ all: [{ count: c.count }, ...(c.when ? [c.when] : [])] }, where); };
  paint(book.opens, "the opening"); for (const [mood, of] of Object.entries(book.gallery)) paint(of, `the mood ${mood}`);
  for (const [id, m] of Object.entries(book.moments)) {
    paint(m.shows, id); for (const l of m.lines) line(l, id); for (const c of m.enters ?? []) change(c, id);
    for (const s of m.says ?? []) { line(s, id); if (!book.acts[s.act]) out.add(`${id}: nothing answers ${s.act}`); }
    for (const o of m.own ? [m.own] : []) {
      for (const x of o.means) { asks(x.when, id); if (!book.acts[x.act]) out.add(`${id}: nothing answers ${x.act}`); if (x.check) line(x.check, id); } for (const l of [...o.unsure, ...o.beside]) line(l, id); line({ words: o.matter }, id);
      for (const s of m.says ?? []) if (!o.means.some((x) => x.act === s.act)) out.add(`${id}: ${s.act} is written there, and may not be said in other words`);
      if (!o.unsure.length || o.unsure.at(-1)!.when) out.add(`${id}: he has nothing to say to what he cannot make out`); if (!o.beside.length || o.beside.at(-1)!.when) out.add(`${id}: he has nothing to say to what nobody foresaw`);
    }
    for (const a of m.asides ?? []) if (!book.acts[a]?.stays) out.add(`${id}: ${a} is asked by the way, and does not leave him where he was`);
    for (const n of m.next ?? []) { asks(n.when, id); if (!book.moments[n.to]) out.add(`${id}: there is no moment ${n.to}`); }
  }
  for (const [id, a] of Object.entries(book.acts)) { for (const l of [...a.answers, ...(a.again ? [a.again] : [])]) line(l, id); for (const c of a.changes ?? []) change(c, id); for (const c of a.effects ?? []) asks(c.when, id); }
  for (const e of book.ends) { asks(e.when, e.id); for (const l of e.lines) line(l, e.id); } for (const x of [...book.goals, ...book.after]) asks(x.when, "id" in x ? x.id : "after"); if (book.cut) { asks(book.cut.when, "the cut"); for (const l of book.cut.lines) line(l, "the cut"); }
  for (const [f, ways] of Object.entries(book.known ?? {})) for (const w of ways) asks({ fact: f, is: w.is }, `${f} in the career`);
  for (const n of Object.keys(book.called ?? {})) if (!(n in book.names)) out.add(`the names: nobody is called {${n}}`);
  for (const t of book.trials) for (const [f, v] of Object.entries(t.facts)) asks({ fact: f, is: v }, `the trial "${t.words}"`);
  if (out.size) return [...out];
  // From a moment on, two ways of having come to the scene are one way, if they differ only in what nothing there or after it asks about.
  const asked = (w: When | undefined): string[] => (!w || "count" in w ? [] : "fact" in w ? [w.fact] : "not" in w ? asked(w.not) : ("all" in w ? w.all : w.any).flatMap(asked)), of = (xs: readonly { when?: When }[] | undefined) => (xs ?? []).flatMap((x) => asked(x.when));
  const ofAct = (id: string) => { const a = book.acts[id]!; return [...of(a.answers), ...of(a.changes), ...of(a.effects)]; }, always = [...of(book.ends), ...of(book.goals), ...of(book.after), ...asked(book.cut?.when), ...of(book.cut?.lines)];
  const here = (m: Moment) => [...of(m.lines), ...of(m.enters), ...of(m.says), ...of(m.next), ...of(m.own?.means), ...of(m.own?.unsure), ...of(m.own?.beside), ...[...(m.says ?? []), ...(m.own?.means ?? [])].flatMap((x) => ofAct(x.act)), ...(m.asides ?? []).flatMap(ofAct)];
  const matter = Object.fromEntries(Object.keys(book.moments).map((id) => {
    const on = new Set([id, ...(book.cut ? [book.cut.to] : [])]); for (const at of on) for (const n of book.moments[at]!.next ?? []) on.add(n.to);
    return [id, [...new Set([...always, ...[...on].flatMap((at) => here(book.moments[at]!))])]];
  }));
  const seen = new Set<string>(), go = (p: Play, deep: number): void => {
    const key = JSON.stringify([matter[p.at]!.map((f) => p.facts[f]), p.counts, p.at, p.cut]); if (seen.has(key)) return; seen.add(key); been.moments.add(p.at);
    if (deep > 60) { out.add(`${p.at}: it goes round and round`); return; }
    if (p.end) { been.ends.add(p.end); for (const g of frameOf(p).goals) if (g.won) been.won.add(g.id); return; }
    const m = book.moments[p.at]!, says = sayingsOf(p); if (!says.length) out.add(`${p.at}: there is nothing to say`); if (!p.waits && !frameOf(p).lines.length) out.add(`${p.at}: nothing is told`);
    (m.says ?? []).forEach((s, i) => { if (holds(p, s.when)) { been.sayings.add(`${p.at} ${i + 1}`); been.acts.add(s.act); if (!book.acts[s.act]!.answers.some((a) => holds(p, a.when))) out.add(`${p.at}: ${s.act} is not answered`); } });
    says.forEach((_, i) => { try { go(say(p, i + 1), deep + 1); } catch { out.add(`${p.at}: nothing follows its number ${i + 1}`); } });
    for (const a of m.asides ?? []) { been.acts.add(a); if (!book.acts[a]!.answers.some((l) => holds(p, l.when))) out.add(`${p.at}: ${a} is not answered`); }
    for (const x of ownOf(p)?.means ?? []) { been.acts.add(x.act); if (!book.acts[x.act]!.answers.some((a) => holds(p, a.when))) out.add(`${p.at}: ${x.act} is not answered`); try { go(hear(p, { words: "-", act: x.act }), deep + 1); } catch { out.add(`${p.at}: nothing follows ${x.act}`); } }
  };
  const ways = Object.entries(book.facts).reduce<Record<string, string>[]>((all, [f, of]) => all.flatMap((w) => of.map((v) => ({ ...w, [f]: v }))), [{}]);
  for (const w of ways) try { go(begin(book, w), 0); } catch { out.add(`it cannot be begun with ${JSON.stringify(w)}`); }
  for (const id of Object.keys(book.moments)) if (!been.moments.has(id)) out.add(`${id}: nobody comes to it`);
  for (const [id, m] of Object.entries(book.moments)) (m.says ?? []).forEach((_, i) => { if (been.moments.has(id) && !been.sayings.has(`${id} ${i + 1}`)) out.add(`${id}: its number ${i + 1} is never to be said`); });
  for (const id of Object.keys(book.acts)) if (!been.acts.has(id)) out.add(`${id}: nobody does it`);
  for (const e of book.ends) if (!been.ends.has(e.id)) out.add(`${e.id}: it never ends so`); for (const g of book.goals) if (!been.won.has(g.id)) out.add(`${g.id}: it is not to be won`);
  return [...out];
}
