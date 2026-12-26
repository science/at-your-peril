/**
 * Plays any scene that has a book (src/exercise/books): `scene.html?book=flagship&day=notable`, as a trial of it; or `?career`, the scene that the game has open now
 * (src/cli/scene-server.ts), where what is said is said in the career. What it does with each thing is in docs/design/the-lightbox.md.
 */
import { BOOKS } from "../../../../src/exercise/books/index.ts";
import { begin, frameOf, paintingsAt, say, type Drawn, type Play } from "../../../../src/exercise/lightbox.ts";
import { freshHere } from "../stills.ts";
import { $, query, Stage } from "./stage.ts";

const stage = new Stage(), { album } = stage, career = query.has("career");
interface At { book: string; facts: Record<string, string>; names: Record<string, string>; said: number[] }
/** Where the game's scene stands; null, when none is open or the game is not there. */
const asked = async (): Promise<At | null> => { try { const r = await fetch("at", { cache: "no-store" }); return r.ok ? ((await r.json()) as At) : null; } catch { return null; } };
const at0 = career ? await asked() : null, book = BOOKS[at0?.book ?? query.get("book") ?? ""] ?? Object.values(BOOKS)[0]!, facts = at0?.facts ?? Object.fromEntries(Object.keys(book.facts).map((f) => [f, query.get(f)]));
/** What has been said, by its numbers: from the game, if the scene was begun before the page was opened. */
let said = at0?.said ?? [];
/** Every painting of it; and the next to be shown, which is of the moment `at` if those asked for have all been up lately. */
const all = [...new Set(Object.values(book.gallery).flat())], next = (want: readonly string[], at: string) => freshHere(want, album.had, paintingsAt(book, at));
const from = (numbers: readonly number[]): Play => numbers.reduce(say, begin(book, facts, at0?.names));
let play: Play = from(said);
const NOT_NOW = "No scene is open in the game just now. When you come to one, the game says so, and this page plays it.", GOES_ON = "Go back to the terminal: the game goes on there.";
const closed = (words: string) => { $("card").classList.remove("gone"); $("begin").hidden = true; $("days").replaceChildren(); $("notice").textContent = words; };

/** The nth thing said: here, or, in the career, by the game, which may have been told something else in the meantime. */
let sending = false;
async function choose(n: number): Promise<void> {
  if (sending) return;
  if (!career) { const s = frameOf(play).says[n - 1]!; play = say(play, n); void show(s); return; }
  sending = true;
  try {
    const r = await fetch("say", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ n, after: said.length }) });
    if (r.status === 404) closed(GOES_ON); else if (r.ok || r.status === 409) caught(((await r.json()) as At).said);
  } catch { $("choices").append(stage.el("p", "The game does not answer. If it is still running, say it again.", "told")); }
  finally { sending = false; }
}
/** Brought up to what has been said in the game: shown from the last thing of it. */
function caught(now: readonly number[]): void {
  if (now.length <= said.length) return;
  said = [...now]; const before = from(said.slice(0, -1)), mine = frameOf(before).says[said.at(-1)! - 1]!;
  play = from(said); void show(mine);
}
/** Something may be typed at the terminal while the page waits: it is looked at now and then. The last thing said closes the scene there, and it is not known what it was. */
if (at0) setInterval(() => void (async () => { if (sending || play.end || !$("choices").children.length) return; const now = await asked(); if (sending || play.end) return; if (now) caught(now.said); else closed(GOES_ON); })(), 1500);

async function show(mine?: { words: string; told?: string }): Promise<void> {
  const f = frameOf(play), at = play.at, asked = play.said.at(-1)?.moment ?? at, cls = (l: Drawn) => (l.words.includes("\"") ? "" : "told"); $("choices").replaceChildren(); $("lines").replaceChildren(); stage.onward(null);
  if (mine) stage.line(mine.told ?? mine.words, mine.told ? "mine told" : "mine");
  // The answer first, and time to read it and see how he takes it, before he goes on.
  if (f.answer) { if (f.answer.shows) void album.show(next(f.answer.shows, asked)); await stage.wait(0.5); stage.line(f.answer.words, cls(f.answer)); await stage.wait(Stage.read(f.answer.words)); }
  for (const [i, l] of f.lines.entries()) {
    if (l.shows) void album.show(next(l.shows, at), i ? 2.2 : undefined); else if (i === 0 && (f.answer || mine) && !f.end) void album.show(next(f.shows, at));
    if (l.toward) { const { seconds, ...view } = l.toward; album.glide(view, seconds); }
    stage.line(l.words, cls(l)); await stage.wait(Stage.read(l.words) * 0.8);
  }
  if (f.end) { stage.onward(f.leave, () => (career ? closed(GOES_ON) : location.reload())); return; }
  $("choices").replaceChildren(...f.says.map((s, i) => stage.button(s.words, () => void choose(i + 1), i + 1)));
}
$("room").addEventListener("click", () => stage.hurry());

async function open(): Promise<void> {
  if (career && !at0) { $("cardline").textContent = ""; closed(NOT_NOW); return; }
  document.title = `At Your Peril: ${book.title}`; await album.show(book.opens, 0.01);
  stage.title(book.title, book.enter, (career ? [] : book.trials).map((t) => ({ words: t.words, query: { book: book.id, ...t.facts }, here: Object.entries(t.facts).every(([k, v]) => play.facts[k] === v) })), () => { stage.sound.place({ day: true, pumps: false }); void show(); });
  album.ready([...new Set([...all, ...Object.values(book.moments).flatMap((m) => m.lines.flatMap((l) => (typeof l.shows === "object" ? l.shows : []))), ...Object.values(book.acts).flatMap((a) => a.answers.flatMap((l) => (typeof l.shows === "object" ? l.shows : [])))])]);
}
open().catch((e: unknown) => { $("notice").textContent = `It will not open: ${String(e)}`; console.error(e); });
Object.assign(window, { scene: { album, book, get play() { return play; }, get frame() { return frameOf(play); } } });
