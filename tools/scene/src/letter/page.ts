/**
 * The evening after the first command, told in paintings (docs/design/the-stills.md, "The letter"): `letter.html?day=costly`, or `?career`, the career's own evening (career.ts). The server holds the evening
 * (src/exercise/evening.ts), as it does for the live room; here nothing is written stroke by stroke. Each thing the captain puts in his letter stands in words beside a
 * painting of the day that it brings back (memories.ts). When it is all written the letter itself is on the desk, in his own hand, to be read over
 * and changed on the paper (paper.ts).
 */
import { actWords, curled, isAct, LONGEST, reply, type SceneFrame } from "../frame.ts";
import { career, inWordsLink, keepWith, onFrom } from "../career.ts";
import { $, query, Stage } from "../lightbox/stage.ts";
import { CLOSING, MEMORIES, memoriesOf, PAPERS, roomOf, ROOMS, THINGS, thingIn } from "./memories.ts";
import { Paper, type Paragraph } from "./paper.ts";

const day = query.get("day") ?? "costly", stage = new Stage(keys), { album, sound } = stage, own = $<HTMLTextAreaElement>("own"); own.maxLength = LONGEST;
const { line, wait, button, pressed } = { line: stage.line.bind(stage), wait: stage.wait.bind(stage), button: stage.button.bind(stage), pressed: stage.pressed.bind(stage) };
const onward = (words: string | null, act: () => void = () => void say("")): void => stage.onward(words, act);

let id = "", frame!: SceneFrame, busy = false, live = false;
async function post(path: string, said = ""): Promise<void> {
  const r = await fetch(path, { method: "POST", body: said });
  // The game's own evening has gone on without this page: opened afresh where it is, or left.
  if (career && r.status === 409) { location.reload(); await new Promise(() => {}); }
  if (career && r.status === 404) { await onFrom((w) => { $("notice").textContent = w; line(w, "left"); }); await new Promise(() => {}); }
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  ({ id, frame, live = live } = (await r.json()) as { id: string; frame: SceneFrame; live?: boolean });
}

// ---------------------------------------------------------------- the letter on its paper

const paper = new Paper(album, $("room"), {
  pick: (mend) => { if (frame.beat === "whole" && !busy) void say(String(mend)); }, changed: (t) => { if (mending()) onward(t.trim() ? "Let it stand" : null, stand); },
  full: () => { $("hint").textContent = "There is no more room on the sheet. Something must come out before more goes in."; }, done: () => { if (!$("on").hidden) $("on").click(); },
});
/** He has gone back to a paragraph that he had put already. */
const mending = (): boolean => frame.beat === "letter" && frame.asks?.now !== undefined;
/** The same in plain type, beside it, for whoever would rather read it so. */
let typed = false;
function print(ps: readonly { kind: string; words: string }[]): void { type = ps; $("plain-type").hidden = !ps.length; $("sheet").replaceChildren(...ps.map((p) => stage.el("p", p.words, p.kind))); $("sheet").hidden = !typed || !ps.length; $("sheet").scrollTop = 0; }
let type: readonly { kind: string; words: string }[] = [];
const sheetUp = (seconds = 1.4): Promise<void> => album.show("letter-paper", seconds, paper.written);
function clear(): void { for (const i of ["lines", "question", "choices", "place", "hint"]) $(i).replaceChildren(); own.hidden = true; print([]); onward(null); label(null); }

// ---------------------------------------------------------------- what comes back to him

/** How long a painting is up before the next comes, and before he is asked anything more (s). */
const EACH = 6, LAST = 3;
async function remember(words: string, clerks: readonly string[]): Promise<void> {
  const all = memoriesOf(words, clerks), began = performance.now();
  for (const [i, n] of all.entries()) { await album.show(n, 2.4); await wait(i < all.length - 1 ? EACH : LAST); }
  const read = 1 + words.length * 0.035 - (performance.now() - began) / 1000; if (read > 0) await wait(read);
}
/** What he does when he puts nothing down. */
const LEFT: Record<string, string> = { "(Leave it out.)": "You leave it out.", "(Nothing.)": "You ask for nothing." };

/** What he has just put, and the clerk's wordings it was put instead of. With no words, he named officers, and the server has put them into words. */
let put: { words: string; clerks: readonly string[] } | null = null;
async function told(): Promise<void> { const p = put!; put = null; if (!p.words) { p.words = frame.sheet.filter((x) => x.kind === "body").at(-1)!.words; p.clerks = [p.words]; } line(LEFT[p.words] ?? p.words, LEFT[p.words] ? "left" : "put"); await remember(p.words, p.clerks); }
async function show(was: string | null): Promise<void> {
  const f = frame, room = roomOf(f.room); clear(); for (const b of ["about", "whole"]) document.body.classList.toggle(b, f.beat === b); looked = null; $("written").setAttribute("aria-pressed", "false"); $("written").hidden = f.beat !== "letter" || !f.sheet.length || mending();
  switch (f.beat) {
    case "below": $("place").textContent = f.place; for (const l of f.lines) line(l); await album.show(room); onward("Sit down"); return;
    case "about": for (const l of f.lines) line(l); line("Or look about you first: point to a thing, or go round them with the arrows.", "left"); onward("Take up the pen"); return;
    case "letter": {
      if (f.stop) { stopped(); return; }
      if (mending()) { put = null; change(); return; }
      if (was === "about") { const o = f.sheet.filter((p) => p.kind === "body")[0]!.words; line("Sir,", "put"); line(o, "put"); await remember(o, []); }
      else if (put) await told();
      for (const l of f.lines) line(l);
      ask(); return;
    }
    case "whole":
      if (put) { await told(); await pressed("Read it over"); clear(); }
      paper.letter(f.sheet as Paragraph[]); await sheetUp(); print(f.sheet); for (const l of f.lines) line(l); $("hint").textContent = "To change a part of it, point to it on the paper, or choose it here.";
      $("choices").replaceChildren(...(f.choices ?? []).map((c, i) => button(actWords(c), () => void say(String(i + 1)), i + 1))); return;
    case "seal": {
      const all = f.sheet as Paragraph[]; await album.dark(0.75, 0.5); paper.fair(all, false); await sheetUp(0.05); await album.dark(0, 0.7); print(all.filter((p) => p.kind !== "sign")); for (const l of f.lines) line(l);
      await pressed("Put your name to it"); paper.fair(all, true); $("lines").replaceChildren();
      for (const [i, s] of (f.steps ?? []).entries()) { await pressed(s.act); clear(); if (CLOSING[i] === "letter-seal") sound.knock(150, 0.16, 0.12); else sound.rustle(0.06, 2200, 0.5); await album.show(CLOSING[i]!, 1.6); await wait(1); line(s.words); }
      onward("Send it"); return;
    }
    case "answer":
      if (was !== "answer") { await album.dark(1, 1.4); await album.show(room, 0.05); sound.place({ day: true, pumps: false }); album.again(); $("place").textContent = f.place; for (const l of f.lines) line(l); await album.dark(0, 2.0); await pressed("Break the seal"); clear(); sound.rustle(0.09, 2300, 0.6); }
      { const ps = f.answer!, n = paper.answer(ps); await album.show(f.room.hole ? "letter-answer-hole" : "letter-answer-whole", 1.4, paper.written); print(ps); for (let i = 1; i < n; i++) { await pressed("Turn it over"); sound.rustle(0.06, 2300, 0.4); paper.side(i); } }
      onward("Put it away with your papers"); return;
    case "done": void album.show(room, 1.8); for (const l of f.lines) line(l); if (career) { onward("Go on", () => void onFrom((w) => line(w, "left"))); return; } onward("Another evening", () => { location.search = `?day=${f.room.hole ? "clean" : "costly"}`; });
  }
}

/** The clerk's question, and his wordings; and his own words. */
function ask(): void {
  const f = frame, words = f.choices ?? []; $("question").textContent = curled(f.question ?? ""); $("hint").replaceChildren(); own.hidden = true; onward(null);
  const mine: [string, () => void][] = f.own && !mending() ? [["Write it yourself.", write]] : mending() ? [["Leave it as it is.", leave]] : [];
  $("choices").replaceChildren(...(f.officers ? [officers()] : []), ...words.flatMap((c, i) => (f.officers && !i ? [] : [button(isAct(c) ? actWords(c) : `"${c}"`, () => { put = { words: c, clerks: words }; void say(String(i + 1)); }, i + 1)])), ...mine.map(([w, act], i) => button(w, act, words.length + 1 + i)));
}
/** Whom he will name for the day, by what each did in it: one of them, or two (the user, 2026-12-24). */
function officers(): HTMLElement {
  const f = frame, most = f.most ?? 2, box = document.createElement("fieldset"), of = f.officers!, give = button("", () => { const who = on(); if (!who.length) return; put = { words: "", clerks: [] }; void say(`1 ${who.map((b) => b.value).join(" ")}`); }, 1);
  const boxes = of.map((o) => { const l = document.createElement("label"), b = document.createElement("input"), d = stage.el("span", o.did); b.type = "checkbox"; b.value = o.role; b.onchange = set; l.append(b, stage.el("b", o.name), d); box.append(l); return b; }), on = () => boxes.filter((b) => b.checked);
  function set(): void { const who = on(); for (const b of boxes) b.disabled = !b.checked && who.length >= most; give.disabled = !who.length; give.lastChild!.textContent = who.length ? `Name ${who.map((b) => of.find((o) => o.role === b.value)!.name).join(" and ")}.` : "Name one of your officers, or two:"; }
  set(); const all = document.createElement("div"); all.className = "officers"; all.append(give, box); return all;
}
/** He reads his own words nowhere but here, and is told who does. */
const READ = (): string => (live ? "What you write yourself is sent to Jev to be read." : "There is no key for Jev here, so what you write yourself is read by rule, as the nearest of the clerk's wordings.");
function leave(): void { const now = frame.asks!.now!; paper.shut(); void say(reply(now, frame.choices ?? [])); }
function write(): void { $("choices").replaceChildren(); $("hint").textContent = READ(); own.hidden = false; own.value = ""; own.focus(); onward("Let it stand", stand); }
/** Gone back to: it is changed where it lies, on the paper, or another of the clerk's wordings is put in its place. */
function change(): void { const f = frame, ps = f.sheet as Paragraph[], at = f.asks!.at; paper.change([...ps.slice(0, at), { kind: "body", words: f.asks!.now! }, ...ps.slice(at)], at); void sheetUp(); ask(); line("Change what you like of it, on the paper."); $("hint").textContent = READ(); onward("Let it stand", stand); }
function stand(): void {
  const words = (mending() ? paper.text : own.value).replace(/\s+/g, " ").trim(), clerks = frame.choices ?? []; if (!words) { if (!mending()) ask(); return; }
  // As the captain's pen has it: a letter his hand was never taught is not a change of his.
  if (mending() && words === paper.first) { leave(); return; }
  if (!mending()) put = { words, clerks }; void say(reply(words, clerks));
}
/** The clerk will not write it: it stays open to be mended, or the same words are given again, and insisted on. */
function stopped(): void { line(frame.stop!); onward("Let it stand", stand); if (mending()) { paper.again(); return; } own.hidden = false; own.value = put?.words ?? ""; own.focus(); }

async function say(l: string): Promise<void> {
  if (busy) return; busy = true;
  try { const was = frame.beat; await post(`evening/say?id=${id}`, l); await show(was); } catch (e) { line(`(The page has lost the evening: ${String(e)})`, "left"); console.error(e); } finally { busy = false; }
}

// ---------------------------------------------------------------- what lies about him

let picked: string | null = null, over: string | null = null;
const looking = (): boolean => frame?.beat === "about" && ROOMS.includes(album.showing ?? "") && $("card").classList.contains("gone");
function label(thing: string | null): void {
  over = thing; const l = $("label"), t = frame?.things.find((x) => x.id === thing), b = t && THINGS(album.showing ?? "")[t.id], p = b && album.inWindow((b[0] + b[2]) / 2, b[1]); document.body.classList.toggle("pointing", !!t);
  l.style.opacity = p ? "1" : "0"; if (!t || !p) return; l.textContent = t.name; l.style.left = `${Math.max(90, Math.min(innerWidth - 90, p.x))}px`; l.style.top = `${Math.max(60, p.y + 24)}px`;
}
function tell(thing: string): void {
  const t = frame.things.find((x) => x.id === thing); if (!t) return;
  $("lines").replaceChildren(); $("sheet").hidden = true; if (thing === "list" && frame.list?.length) { $("sheet").replaceChildren(...frame.list.map((words, i) => stage.el("p", words, i < 2 ? "cover" : "body"))); $("sheet").hidden = false; } line(t.words); sound.rustle(0.03, 1500, 0.25);
  // The hole is gone nearer to.
  if (thing === "hole") { album.glide({ x: 0.34, y: 0.27, z: 2.0 }, 5); return; }
  // What lies behind the words, or below the window, is brought out into the clear.
  const b = THINGS(album.showing!)[thing]!, x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, at = album.inWindow(x, y); if (at && (at.x > innerWidth * 0.58 || at.x < 40 || at.y > innerHeight - 40 || at.y < 40)) album.glide({ x, y, z: 1.55 }, 2.6);
}
addEventListener("pointermove", (e) => { if (!looking() || album.hauling) return; const p = e.target instanceof Node && $("room").contains(e.target) ? album.inPicture(e.clientX, e.clientY) : null; picked = null; label(p && thingIn(album.showing!, frame.things, p)); });
$("room").addEventListener("click", () => { if (looking() && over) tell(over); else stage.hurry(); });
function step(by: number): void {
  const at = THINGS(album.showing!), all = frame.things.map((t) => t.id).filter((n) => at[n]).sort((a, b) => at[a]![0] + at[a]![2] - at[b]![0] - at[b]![2]); if (!all.length) return;
  const i = picked ? all.indexOf(picked) : by > 0 ? -1 : 0; picked = all[(i + by + all.length) % all.length]!; label(picked); tell(picked);
}

// The label stays by its thing while the picture moves.
function follow(): void { if (over && looking()) label(over); requestAnimationFrame(follow); }
requestAnimationFrame(follow);

// ---------------------------------------------------------------- the hand

/** While he is asked, the letter as far as it is written may be had up, and the painting that it was asked beside again. */
let looked: string | null = null;
$("written").onclick = () => {
  if (looked) { void album.show(looked, 0.9); looked = null; } else if (album.showing) { looked = album.showing; paper.letter(frame.sheet.filter((p) => p.kind !== "close" && p.kind !== "sign").map(({ kind, words }) => ({ kind, words }))); void sheetUp(0.9); }
  $("written").setAttribute("aria-pressed", String(!!looked));
};
$("plain-type").onclick = () => { typed = !typed; $("plain-type").setAttribute("aria-pressed", String(typed)); print(type); };
own.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!$("on").hidden) $("on").click(); } else if (e.key === "Escape" && !frame.stop) ask(); });
function keys(e: KeyboardEvent): boolean {
  if (e.key === "l" && !$("written").hidden) $("written").click(); else if (e.key === "p" && !$("plain-type").hidden) $("plain-type").click();
  else if (looking() && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); step(e.key === "ArrowLeft" ? -1 : 1); }
  else if (!$("sheet").hidden && (e.key === "ArrowDown" || e.key === "ArrowUp")) $("sheet").scrollBy({ top: e.key === "ArrowDown" ? 90 : -90, behavior: "smooth" }); else return false;
  return true;
}

// ---------------------------------------------------------------- beginning

const DAYS: Record<string, string> = { costly: "After a costly day", clean: "After a good one", unboarded: "With no prize taken", "unboarded-hole": "With no prize, and a hole in the cabin" };
async function open(): Promise<void> {
  await post(`evening/new?day=${day}`);
  if (career) { inWordsLink(); keepWith("letter", () => (busy || frame.beat === "done" ? null : id)); }
  await album.show(roomOf(frame.room), 0.01);
  stage.title("The evening after", "Go below", career ? [] : Object.entries(DAYS).map(([d, words]) => ({ words, query: { day: d }, here: d === day })), () => { sound.place({ day: false, pumps: frame.room.pumps }); void show(null); });
  album.ready([...MEMORIES, ...CLOSING, ...PAPERS.filter((p) => p === "letter-paper" || p.endsWith(frame.room.hole ? "-hole" : "-whole")), roomOf({ ...frame.room, day: true })]);
}
open().catch((e: unknown) => { $("notice").textContent = `The cabin will not open: ${String(e)}`; console.error(e); });
Object.assign(window, { scene: { album, paper, get frame() { return frame; }, get busy() { return busy; }, get over() { return over; } } });
