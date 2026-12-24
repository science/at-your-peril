/** Plays any scene that has a book (src/exercise/books): `scene.html?book=flagship&day=notable`. What it does with each thing is in docs/design/the-lightbox.md. */
import { BOOKS } from "../../../../src/exercise/books/index.ts";
import { begin, frameOf, say, type Drawn, type Play } from "../../../../src/exercise/lightbox.ts";
import { fresh } from "../stills.ts";
import { $, query, Stage } from "./stage.ts";

const stage = new Stage(), { album } = stage, book = BOOKS[query.get("book") ?? ""] ?? Object.values(BOOKS)[0]!, facts = Object.fromEntries(Object.keys(book.facts).map((f) => [f, query.get(f)]));
/** Every painting that will do for some mood of it, for when those of one mood have all been up lately. */
const all = [...new Set(Object.values(book.gallery).flat())], next = (want: readonly string[]) => fresh(want, album.had, all);
let play: Play = begin(book, facts);

async function show(mine?: { words: string; told?: string }): Promise<void> {
  const f = frameOf(play), cls = (l: Drawn) => (l.words.includes("\"") ? "" : "told"); $("choices").replaceChildren(); $("lines").replaceChildren(); stage.onward(null);
  if (mine) stage.line(mine.told ?? mine.words, mine.told ? "mine told" : "mine");
  // The answer first, and time to read it and see how he takes it, before he goes on.
  if (f.answer) { if (f.answer.shows) void album.show(next(f.answer.shows)); await stage.wait(0.5); stage.line(f.answer.words, cls(f.answer)); await stage.wait(Stage.read(f.answer.words)); }
  for (const [i, l] of f.lines.entries()) {
    if (l.shows) void album.show(next(l.shows), i ? 2.2 : undefined); else if (i === 0 && (f.answer || mine) && !f.end) void album.show(next(f.shows));
    if (l.toward) { const { seconds, ...view } = l.toward; album.glide(view, seconds); }
    stage.line(l.words, cls(l)); await stage.wait(Stage.read(l.words) * 0.8);
  }
  if (f.end) { stage.onward(f.leave, () => location.reload()); return; }
  $("choices").replaceChildren(...f.says.map((s, i) => stage.button(s.words, () => { play = say(play, i + 1); void show(s); }, i + 1)));
}
$("room").addEventListener("click", () => stage.hurry());

async function open(): Promise<void> {
  document.title = `At Your Peril: ${book.title}`; await album.show(book.opens, 0.01);
  stage.title(book.title, book.enter, book.trials.map((t) => ({ words: t.words, query: { book: book.id, ...t.facts }, here: Object.entries(t.facts).every(([k, v]) => play.facts[k] === v) })), () => { stage.sound.place({ day: true, pumps: false }); void show(); });
  album.ready([...new Set([...all, ...Object.values(book.moments).flatMap((m) => m.lines.flatMap((l) => (typeof l.shows === "object" ? l.shows : []))), ...Object.values(book.acts).flatMap((a) => a.answers.flatMap((l) => (typeof l.shows === "object" ? l.shows : [])))])]);
}
open().catch((e: unknown) => { $("notice").textContent = `It will not open: ${String(e)}`; console.error(e); });
Object.assign(window, { scene: { album, book, get play() { return play; }, get frame() { return frameOf(play); } } });
