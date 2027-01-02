/**
 * Plays any scene that has a book (src/exercise/books): `scene.html?book=flagship&day=notable`, as a trial of it; or `?career`, the scene that the game has open now
 * (src/cli/scene-server.ts), where what is said is said in the career. Where the book hears the captain's own words, and there is somebody to read them, there is a field for them (own.ts). What it does with each thing is in docs/design/the-lightbox.md.
 */
import { BOOKS } from "../../../../src/exercise/books/index.ts";
import { bookNamed } from "../../../../src/exercise/council-trials.ts";
import { begin, frameOf, paintingsAt, play as playSaid, type Book, type Drawn, type Play, type Said } from "../../../../src/exercise/lightbox.ts";
import { deck, goOn } from "../../../deck/src/follow.ts";
import { wordsFor } from "../../../deck/src/site.ts";
import { Bay } from "./bay.ts";
import { OwnWords } from "./own.ts";
import { opening, picks, type Up } from "./pictures.ts";
import { $, query, Stage } from "./stage.ts";

const stage = new Stage(), { album } = stage, career = query.has("career");
interface At { book: string; facts: Record<string, string>; names: Record<string, string>; said: Said[]; own?: true; made?: Book }
/** Where the game's scene stands; null, when none is open or the game is not there. */
const asked = async (): Promise<At | null> => { try { const r = await fetch("at", { cache: "no-store" }); return r.ok ? ((await r.json()) as At) : null; } catch { return null; } };
const at0 = career ? await asked() : null, book = at0?.made ?? bookNamed(at0?.book ?? query.get("book") ?? "", { morning: query.get("morning") }) ?? Object.values(BOOKS)[0]!, facts = at0?.facts ?? Object.fromEntries(Object.keys(book.facts).map((f) => [f, query.get(f)]));
/** Somebody can read what he says for himself: the game says so, or, for a scene tried by itself, its server. */
const reads = career ? !!at0?.own : await fetch("scene/read").then(async (r) => r.ok && ((await r.json()) as { own?: boolean }).own === true).catch(() => false);
/** What has been said: from the game, if the scene was begun before the page was opened. */
let said = at0?.said ?? [];
/** Every painting of it. */
const all = [...new Set(Object.values(book.gallery).flat())];
const from = (all: readonly Said[]): Play => playSaid(begin(book, facts, at0?.names), all);
let play: Play = from(said);
/** A scene that is held on the chart has it in the painting's place while they talk (bay.ts). */
const bay = book.chart ? new Bay(book.chart, $("room"), "stills", (n) => void choose(n)) : null;
const NOT_NOW = "No scene is open in the game just now. When you come to one, the game says so, and this page plays it.", GOES_ON = wordsFor("Go back to the terminal: the game goes on there.", "Load this page again, and the game will go on.");
const closed = (words: string) => { $("card").classList.remove("gone"); $("begin").hidden = true; $("days").replaceChildren(); $("notice").textContent = words; };

/** The scene is over in the game: on to wherever he is now. */
const over = async (): Promise<void> => { if (!(await goOn())) closed(GOES_ON); };

/** The nth thing said, or his own words: here, or, in the career, by the game, which may have been told something else in the meantime. */
let sending = false;
const post = (to: string, body: unknown) => fetch(to, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const note = (words: string) => { $("lines").querySelector(".note")?.remove(); $("lines").append(stage.el("p", words, "told note")); };
async function choose(it: number | string): Promise<void> {
  if (sending) return;
  // The place that he has chosen has the glass at once, and then somebody answers him.
  const on = bay?.up && typeof it === "number" ? frameOf(play).says[it - 1]?.on : undefined; if (on) bay!.lay(on); bay?.offer([]);
  if (!career && typeof it === "number") { caught([...said, it]); return; }
  sending = true; field.waits(typeof it === "string");
  try {
    const r = await (career ? post("say", { ...(typeof it === "string" ? { words: it } : { n: it }), after: said.length, book: at0?.book }) : post("scene/read", { book: book.id, facts: play.facts, said, words: it }));
    if (r.status === 503) note("That could not be read just now, and nothing has been said. Say it again, or choose.");
    else if (r.status === 404) await over(); else if (!career && r.ok) caught([...said, (await r.json()) as Said]); else if (r.ok || r.status === 409) await stands((await r.json()) as At);
  } catch { note("The game does not answer. If it is still running, say it again."); }
  finally { sending = false; field.waits(false); }
}
const field = new OwnWords((words) => void choose(words));
/** Brought up to what has been said in the game: shown from the last thing of it. */
function caught(now: readonly Said[]): void {
  if (now.length <= said.length) return;
  said = [...now]; play = from(said); void show(his(said.length - 1));
}
/** Where the game has got to: in this scene, or in another that has followed it, which is played on a page of its own. */
async function stands(now: At): Promise<void> { if (now.book === at0?.book && now.said.length >= said.length) caught(now.said); else await over(); }
/** Something may be typed at the terminal while the page waits: it is looked at now and then. The last thing said closes the scene there, and it is not known what it was. */
if (at0) setInterval(() => void (async () => { if (sending || play.end || !$("choices").children.length) return; const now = await asked(); if (sending || play.end) return; if (now) await stands(now); else await over(); })(), 1500);

const cls = (l: Drawn) => (l.words.includes("\"") ? "" : "told");
/** What he said, and what he is told, of the nth thing said: his words, or what he did. */
const his = (n: number): { words: string; told?: string } => { const s = said[n]!; return typeof s === "number" ? frameOf(from(said.slice(0, n))).says[s - 1]! : { words: s.words }; };
const putHis = (mine: { words: string; told?: string }) => stage.line(mine.told ?? mine.words, mine.told ? "mine told" : "mine");
/** Everything up to the last thing said, put there at once when the page is opened in the middle of a scene: it can be read again by going up. */
function before(): void {
  for (let n = 0; n < said.length; n++) { const f = frameOf(from(said.slice(0, n))); if (n) { putHis(his(n - 1)); if (f.answer) stage.line(f.answer.words, cls(f.answer)); } for (const l of f.lines) stage.line(l.words, cls(l)); bay?.known([...(f.answer && n ? [f.answer] : []), ...f.lines]); }
}
async function show(mine?: { words: string; told?: string }): Promise<void> {
  const f = frameOf(play), at = play.at, asked = play.waits ? at : play.said.at(-1)?.moment ?? at, offered = () => [...f.says.map((s, i) => { const b = stage.button(s.words, () => void choose(i + 1), i + 1); if (bay && s.on) for (const [e, is] of [["pointerenter", true], ["focus", true], ["pointerleave", false], ["blur", false]] as const) b.addEventListener(e, () => bay.point(is ? s.on : undefined)); return b; }), ...(f.own && reads ? [field.fresh()] : [])];
  $("lines").querySelector(".note")?.remove(); for (const p of $("lines").children) p.classList.add("past");
  $("choices").replaceChildren(); stage.onward(null); stage.keep(() => (f.end ? { choices: [], on: f.leave } : { choices: offered() }));
  if (mine) putHis(mine);
  // The answer first, and time to read it and see how he takes it, before he goes on.
  const all = picks(f, { same: asked === at, begun: !!(f.answer || mine), here: paintingsAt(book, at) }), up = entered ? all : opening(all, !!f.answer).up, ends = !!f.end, put = (p: Up, seconds?: number) => { const name = p(album.had); if (name) void album.show(name, seconds); };
  entered = true;
  const chartUp = async () => { bay!.show(true); await stage.wait(0.9); album.aside(true); };
  /** Told over the chart: the glass, then the man, then his words, and when they have been read what is to be noted of them. False, if it is told over a painting. */
  const onChart = async (l: Drawn, share: number, last: boolean, over = false): Promise<boolean> => {
    if (!bay?.tells(l, over)) { if (bay?.up) { album.aside(false); bay.show(false); } return false; }
    if (!bay.up) await chartUp(); const s = bay.turnTo(l); if (s) await stage.wait(s); bay.speaks(l);
    stage.line(l.words, cls(l)); await stage.read(l.words, share, last); bay.heard(l, last && !stage.playing ? 0.6 * Stage.time(l.words) : 0); return true;
  };
  bay?.offer([]);
  if (f.answer && !(await onChart(f.answer, 1, !f.lines.length))) { put(up.answer); await stage.wait(0.5); stage.line(f.answer.words, cls(f.answer)); await stage.read(f.answer.words, 1, !f.lines.length); }
  for (const [i, l] of f.lines.entries()) {
    if (await onChart(l, 0.8, i === f.lines.length - 1, ends)) continue;
    put(up.lines[i]!, l.shows && i ? 2.2 : undefined);
    if (l.toward) { const { seconds, ...view } = l.toward; album.glide(view, seconds); }
    stage.line(l.words, cls(l)); await stage.read(l.words, 0.8, i === f.lines.length - 1);
  }
  if (f.end) { stage.onward(f.leave, () => (career ? void over() : location.reload())); return; }
  if (bay && !bay.up && said.length) await chartUp();
  offer = () => { $("choices").replaceChildren(...offered()); bay?.offer(f.says); }; offer();
}
/** What may be said now, put before him (again, for a check). */
let offer = (): void => {};
for (const id of ["room", "lines"]) $(id).addEventListener("click", () => stage.hurry());

/** Under the title is the picture that the scene begins with, and it stays as he goes in; the book's own, if it begins with none, or with one not painted yet. */
let entered = false;
async function opensOn(): Promise<void> {
  const f = frameOf(play), at = play.at, asked = play.waits ? at : play.said.at(-1)?.moment ?? at;
  const { first } = opening(picks(f, { same: asked === at, begun: said.length > 0, here: paintingsAt(book, at) }), !!f.answer);
  if (first === null || !(await album.show(first, 0.01))) await album.show(book.opens, 0.01);
}
async function open(): Promise<void> {
  if (career && !at0) { $("cardline").textContent = ""; if (!(await goOn())) closed(NOT_NOW); return; }
  if (career) { const a = document.createElement("a"); a.href = deck(true); a.textContent = "In words"; a.title = "The same, in words on the deck's page"; $("tools").prepend(a); }
  document.title = `At Your Peril: ${book.title}`; await opensOn();
  stage.title(book.title, book.enter, (career ? [] : book.trials).map((t) => ({ words: t.words, query: { book: book.id, ...t.facts }, here: Object.entries(t.facts).every(([k, v]) => play.facts[k] === v) })), () => { stage.sound.place({ day: true, pumps: false }); before(); void show(said.length ? his(said.length - 1) : undefined); });
  album.ready([...new Set([...all, ...Object.values(book.moments).flatMap((m) => m.lines.flatMap((l) => (typeof l.shows === "object" ? l.shows : []))), ...Object.values(book.acts).flatMap((a) => a.answers.flatMap((l) => (typeof l.shows === "object" ? l.shows : [])))])]);
}
open().catch((e: unknown) => { $("notice").textContent = `It will not open: ${String(e)}`; console.error(e); });
Object.assign(window, { scene: { album, bay, book, offer: () => offer(), get play() { return play; }, get frame() { return frameOf(play); } } });
