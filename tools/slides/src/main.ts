/**
 * The slideshow (tools/slides): the captain's letter and Mr Ashby's talk told in still pictures and words. The server holds the scene;
 * this page draws the frames it is sent and posts back what a player could type (src/cli/evening.ts). It opens at `?day=...` for the
 * letter and `?talk=...` for the talk. `?quick` leaves out the fades and the waiting, for pictures of the page.
 */
import type { EveningFrame, Thing } from "../../../src/exercise/evening.ts";
import type { Part } from "../../scene/src/hands.ts";
import { layout, type Layout } from "./layout.ts";
import { PICTURES, pictureOf, wayTo, type Outline, type Shown } from "./pictures.ts";
import { onto, quadToUnit } from "./quad.ts";
import { Sheet, sidesOf, slip, type Who } from "./sheet.ts";
import { Stage } from "./stage.ts";
import { answerLine, curly, inOrder, isAct, leaves, MOST, type Told } from "./turning.ts";

/** What the server sends: the evening's frame, and what the letter in open text and the talk add to it. */
export interface Frame extends Omit<EveningFrame, "beat" | "sheet" | "answer" | "room">, Omit<Shown, "things"> {
  sheet: Part[];
  answer?: Part[];
  speaker?: string;
  said?: string[];
  /** All that is new, his words and what the room does, in the order it is told. */
  told?: Told[];
  log?: { who: string; words: string }[];
  own?: boolean;
  asks?: { at: number; now?: string };
  stop?: string;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const query = new URLSearchParams(location.search), quick = query.has("quick"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.body.classList.toggle("quick", quick);
const stage = new Stage($<HTMLCanvasElement>("stage"), calm, quick), his = $("his"), mine = $("mine"), words = $("words");

// ---------------------------------------------------------------- waiting, and not waiting

/** The waits that are under way: each is ended by calling it. */
const waits = new Set<() => void>();
const wait = (s: number) => new Promise<void>((r) => {
  const end = () => { waits.delete(end); clearTimeout(t); r(); }, t = setTimeout(end, quick || stage.hurried ? 0 : s * 1000);
  waits.add(end);
});
/** When what stands on the page came there. A key struck twice does not go by what he has not seen. */
let came = 0;
const SEEN = quick ? 0 : 900, seen = () => performance.now() - came >= SEEN;
new MutationObserver(() => { came = performance.now(); }).observe(mine, { childList: true });
/** The words that have not begun to show yet. */
const rising = () => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === "rise" && a.playState === "running" && Number(a.currentTime ?? 0) < Number(a.effect?.getTiming().delay ?? 0));
/** He will not wait: the fades, the pen and the words that are coming come now. Says whether there was anything to hurry. */
function hurry(): boolean {
  const late = rising(), pen = !!sheet?.writing && !sheet.open;
  for (const a of late) a.finish();
  if (late.length || busy) came = performance.now();
  if (pen) sheet!.finish();
  if (busy) { stage.hurried = true; for (const end of [...waits]) end(); }
  return late.length > 0 || pen || busy;
}
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = curly(text); return e; };

/** Whether anybody reads what he writes himself: the server says so when nobody does. */
let live = true;
let id = "", frame!: Frame, there: string[] = [], step = 0, sheet: Sheet | null = null, busy = true;
/** What he has written himself for the matter in hand, the last of it last, till it is sent and taken; and the lines of words the picture has made room for. */
let owns: string[] = [], rows: number | undefined;
/** What Enter does when no button has it, what a number does, and what Escape goes back to. */
let onward: (() => void) | null = null, number: ((n: number) => void) | null = null, back: (() => void) | null = null, tab: (() => void) | null = null;

async function ask(path: string, line = ""): Promise<void> {
  const r = await fetch(path, { method: "POST", body: line });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  ({ id, frame, live = true } = (await r.json()) as { id: string; frame: Frame; live?: boolean });
}

// ---------------------------------------------------------------- where things are

const laid = (pic: string): Layout => layout(innerWidth, innerHeight, PICTURES[pic]!, rows);
let place!: Layout;
function lay(pic: string): void {
  place = laid(pic);
  const { words: w, font } = place, alone = frame && frame.where !== "inn";
  document.documentElement.style.setProperty("--size", `${font.toFixed(2)}px`);
  Object.assign(words.style, { left: `${w.x}px`, top: `${w.y}px`, width: `${w.w}px`, height: `${w.h}px` });
  words.className = `${words.classList.contains("quiet") ? "quiet " : ""}${place.beside || place.columns === 1 ? "side" : alone ? "alone" : "two"}`;
}
addEventListener("resize", () => { if (!stage.id) return; stage.lay(laid); lay(stage.id); });

// ---------------------------------------------------------------- his words

interface Line { text: string; cls?: string }
function put(...ls: Line[]): void {
  his.replaceChildren(...ls.filter((l) => l.text).map((l, i) => { const p = el("p", l.cls ?? "", l.text); p.style.setProperty("--n", String(i)); return p; }));
}

/** Whether these paragraphs go on his page at one time, with what the captain may answer under them if they share it. */
function holds(ps: readonly string[], before: Line[]): boolean {
  const m = el("section"), room = words.classList.contains("side") ? words.clientHeight - 12.5 * place.font : words.clientHeight;
  m.id = "his"; m.style.cssText = `position:fixed;visibility:hidden;width:${his.clientWidth}px`;
  m.append(...before.map((l) => el("p", l.cls ?? "", l.text)), ...ps.map((t) => el("p", "", t)));
  document.body.append(m);
  const ok = m.offsetHeight <= room + 2;
  m.remove();
  return ok;
}

/** Everything he says, all of it in sight at once: the picture gives way for it if it must, and only then is a page turned. */
async function read(paragraphs: string[], me: Line[] = []): Promise<void> {
  const least = PICTURES[stage.id]!.lines, was = place.pic.w;
  let first = me;
  his.replaceChildren(); mine.replaceChildren();
  find: for (const [f, most] of [[me, 12], [[], 13]] as [Line[], number][]) for (rows = least; rows <= most; rows += 0.5) { lay(stage.id); first = f; if (holds(paragraphs, f)) break find; }
  stage.lay(laid, false);
  if (Math.abs(place.pic.w - was) > 8) await wait(0.7);
  const pages = leaves(paragraphs, (ps) => holds(ps, first));
  if (!pages.length) put(...first);
  for (const [i, page] of pages.entries()) {
    put(...(i ? [] : first), ...page.map((text) => ({ text })));
    if (i < pages.length - 1) await onwards("Go on");
  }
}
/** He has read it, and goes on: `after` so many lines have come up. */
async function onwards(what: string, after = 2): Promise<void> {
  stage.hurried = false; came = performance.now();
  await new Promise<void>((r) => { only(what, r); (mine.firstElementChild as HTMLElement).style.setProperty("--n", String(after)); });
  clear(); mine.replaceChildren();
}

// ---------------------------------------------------------------- the captain's side

function deed(what: string, act: () => void, key = ""): HTMLButtonElement {
  const b = el("button", "do", what);
  if (key) b.append(el("kbd", "", key));
  b.onclick = act;
  return b;
}
const hint = (text: string, cls = "hint"): HTMLParagraphElement => el("p", cls, text);
/** His three wordings gone, and nothing under the captain's hand. */
function clear(): void { onward = number = back = tab = null; mine.className = ""; }
/** What he has written is kept, whatever he looks at next. */
function keep(text: string): void {
  const t = text.trim();
  if (t && !(frame.choices ?? []).some((c) => (sheet?.clean(c) ?? c).trim() === t)) owns = [...owns.filter((o) => o !== t), t];
}
/** Ways back to what he wrote himself, the last of it first. */
const kept = (but: string, go: (text: string) => void): HTMLButtonElement[] =>
  owns.filter((o) => o !== but.trim()).slice(-2).reverse().map((o) => { const b = el("button", "own", `Go back to “${o.length > 44 ? `${o.slice(0, 42).replace(/\s+\S*$/, "")} ...` : o}”`); b.onclick = () => go(o); return b; });
function own(what: string, act: () => void, key = "Enter"): HTMLButtonElement { const b = el("button", "own", what); if (key) b.append(el("kbd", "", key)); b.onclick = act; return b; }
/** One thing to do, and Enter does it. */
function only(what: string, act: () => void = () => void say(""), more = ""): void {
  clear();
  mine.replaceChildren(deed(what, act, "Enter"), ...(more ? [hint(more)] : []));
  onward = act;
}
function list(choices: readonly string[], act: (n: number) => void): { ol: HTMLOListElement; bs: HTMLButtonElement[] } {
  const ol = el("ol"), bs = choices.map((c, i) => {
    const li = el("li"), b = el("button", "say");
    b.append(el("i", "", String(i + 1)), el("span", "", isAct(c) ? c.trim().slice(1, -1) : c));
    if (isAct(c)) (b.lastChild as HTMLElement).style.fontStyle = "italic";
    b.onclick = () => act(i + 1);
    li.append(b); ol.append(li);
    return b;
  });
  number = (n) => { if (n >= 1 && n <= choices.length) act(n); };
  return { ol, bs };
}

/** The three things he might say, one of them marked before it is said; or his own. */
function sayings(): void {
  const cs = frame.choices ?? [], last = owns.at(-1);
  let marked = 0;
  const { ol, bs } = list(cs, mark), mineOwn = !frame.own ? [] : [own(last ? "Go on with what you were going to say." : "Or say it in your own words.", () => field(last ?? "")), ...kept(last ?? "", field)];
  onward = frame.own ? () => field(last ?? "") : null; back = tab = null;
  mine.className = ""; mine.replaceChildren(...(frame.stop ? [hint(frame.stop, "hint stop")] : []), ol, ...mineOwn);
  function mark(n: number): void {
    const words = cs[n - 1]!;
    if (isAct(words) || !frame.own) { void say(String(n)); return; }
    if (marked === n) { void say(String(n), words); return; }
    marked = n;
    ol.querySelector(".deeds")?.remove();
    mine.classList.add("has");
    bs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n - 1)));
    const d = el("div", "deeds");
    d.append(deed("Say it", () => void say(String(n), words), "Enter"), deed("Change it first", () => field(words), "Tab"));
    bs[n - 1]!.after(d);
    bs[n - 1]!.focus({ preventScroll: true });
    onward = () => void say(String(n), words);
    tab = () => field(words); back = () => sayings();
  }
}

/** His own words, or a wording of the three made his own. */
function field(from: string): void {
  const t = el("textarea", "said"), note = hint("");
  t.maxLength = MOST; t.value = from; t.spellcheck = true; t.placeholder = "Say it as you would say it to him."; t.setAttribute("aria-label", "What you say to him");
  const d = el("div"), line = el("div", "line"), send = () => {
    const s = answerLine(t.value, frame.choices ?? []);
    if (s === "=") { note.textContent = "You have not said anything yet."; return; }
    keep(t.value); void say(s, t.value);
  };
  d.append(deed("Say it", send, "Enter"), deed("Go back", leave, "Esc"));
  function leave(): void { keep(t.value); sayings(); }
  clear(); mine.replaceChildren(t, line, d, note);
  t.addEventListener("input", () => { note.textContent = t.value.length >= MOST ? "He will not sit through more than this at one time. Something must come out before more goes in." : ""; });
  t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) send(); } });
  back = leave;
  t.focus({ preventScroll: true }); t.setSelectionRange(from.length, from.length);
}

// ---------------------------------------------------------------- the letter

const HINT = "Change what you like of it on the paper.", EMPTY = "Write it on the paper.", FULL = "The sheet will take no more here. Something must come out before more goes in.", REST = "The sheet will take no more here, with the rest of the letter still to come. Something must come out before more goes in.";
/** The part of the letter he is at, taken up where the pen left it: by a touch of the paper, too. */
let takeUp: (() => void) | null = null;
/** One matter of the letter: the clerk's three wordings, any of which goes on the paper and can be changed there; or his own. */
function matter(): void {
  const s = sheet!, cs = frame.choices ?? [], { at, now } = frame.asks!;
  let insist = now !== undefined && !!frame.stop, given = now ?? "", taken = 0;
  s.ask(frame.sheet, at, now, now === undefined ? Math.max(0, 7 - at) : 0, cs.filter((c) => !isAct(c)), { changed: () => { if (insist) document.getElementById("stand")!.firstChild!.textContent = "Let it stand"; insist = false; note(); }, full: () => note(now === undefined && at < 6 ? REST : FULL), done: stand });
  takeUp = () => { if (!s.open!.active) upon(); };
  if (now) { given = s.text; upon(); } else offer();
  function offer(): void {
    keep(s.text); s.open!.shut();
    const { ol } = list(cs, choose);
    mine.className = "";
    mine.replaceChildren(ol, ...(frame.own ? [own(s.text ? "Go on with what is on the paper." : "Or write it yourself.", () => upon()), ...kept(s.text, upon)] : []));
    onward = frame.own ? () => upon() : null; back = s.text ? () => upon() : null; tab = null;
  }
  function choose(n: number): void {
    const c = cs[n - 1];
    if (c === undefined) return;
    if (isAct(c) || !frame.own) void say(String(n)); else { keep(s.text); upon(c); }
  }
  /** At the paper: with these words put on it, or with what is on it already. */
  function upon(text?: string): void {
    const e = s.open!, had = s.text;
    taken = performance.now();
    if (text !== undefined) {
      e.take(text);
      // It is not begun if it cannot be ended.
      if (s.text !== s.clean(text).trim()) { offer(); mine.prepend(hint("There is no room left on the sheet for that one.", "hint stop")); return; }
    } else if (had) e.again(); else e.take("");
    clear(); mine.replaceChildren(Object.assign(deed(insist ? "Let it stand as it is" : "Let it stand", stand, "Enter"), { id: "stand" }), deed("See the wordings again", offer, "Esc"), Object.assign(hint(""), { id: "note" }));
    note(text && had && owns.includes(had) && had !== s.text ? "What you had written is kept: see the wordings again, or Ctrl+Z." : undefined);
    onward = stand; back = offer;
  }
  function note(text?: string): void {
    const p = document.getElementById("note"), left = s.open?.room ?? 9;
    if (p) p.textContent = text ?? (!s.text ? EMPTY : left < 1 && !cs.some((c) => s.clean(c).trim() === s.text) ? "The sheet is nearly full: there must be room for the rest of it." : HINT);
  }
  function stand(): void {
    if (!s.open || busy) return;
    // A key struck twice: he has not seen yet what the first did.
    if (performance.now() - taken < 350) return;
    if (!s.text) { note("There is nothing on the paper yet."); return; }
    // A bare figure is no passage of a letter: it was meant for the wordings.
    const n = /^[1-9]$/.test(s.text) ? Number(s.text) : 0;
    if (n && n <= cs.length) { choose(n); return; }
    keep(s.text);
    const line = answerLine(s.text, cs.map((c) => s.clean(c)), insist && s.text === given);
    s.finish();
    void say(line);
  }
  // The key that chose a wording, struck twice, is not for the paper; nor is a number struck as soon as an empty paper is before him.
  document.getElementById("field")!.onkeydown = (e) => {
    if (!/^[1-9]$/.test(e.key) || e.ctrlKey || e.altKey || performance.now() - taken > (s.text ? 700 : 1500)) return;
    e.preventDefault(); e.stopPropagation();
    if (!s.text && !e.repeat) choose(Number(e.key));
  };
}

/** A paper's height over its width, as it lies in its picture. */
function ratioOf(who: Who): number {
  const p = PICTURES[who === "cover" ? "cabin-cover" : who === "admiral" ? "cabin-answer" : "cabin-paper"]!, q = p.sheet!, len = (a: number, b: number) => Math.hypot((q[b]![0] - q[a]![0]) * p.aspect, q[b]![1] - q[a]![1]);
  return (len(0, 3) + len(1, 2)) / (len(0, 1) + len(3, 2));
}
/** The sheet as this frame has it, written on by whoever's hand it is in. */
function paper(who: Who, parts: Part[], within: number): void {
  if (sheet?.who !== who) sheet = new Sheet(who, ratioOf(who));
  sheet.put(parts, quick || calm ? 0 : within);
  stage.papers = sheet.papers;
}
/** Until the pen stops; Enter or a click hurries it. */
async function written(): Promise<void> { while (sheet!.writing) await new Promise((r) => setTimeout(r, 60)); }

/** Another paper in the place of this one, while nobody is looking. */
async function changed(put: () => void): Promise<void> {
  stage.dim = 0; words.classList.add("quiet");
  await wait(1.3);
  put();
  stage.dim = 1; await wait(0.9);
  words.classList.remove("quiet");
}
/** What was on its way has come, and he may go on. */
function ready(): void { busy = false; stage.hurried = false; }
/** His letter lies folded on the table until he opens it. */
function sealed(open: () => Promise<void>): void { only("Open it", () => { if (!busy) void open(); }); }

/** How many sides of the admiral's letter have been read: they are not written again. */
let reached = 0;
/** His letter a side at a time: his hand keeps its size, and the paper is turned over. */
async function answered(ss: Part[][], k: number): Promise<void> {
  paper("admiral", ss[k]!, k < reached ? 0 : k ? 9 : 16);
  reached = Math.max(reached, k + 1);
  await written();
  ready();
  if (k < ss.length - 1) { only("Turn it over", () => void over(k + 1)); return; }
  only(DONE.answer!);
  if (!k) return;
  const b = own("Read the other side again.", () => void over(k - 1), "Esc");
  back = () => void over(k - 1); mine.append(b);
  async function over(to: number): Promise<void> {
    if (busy) return;
    clear(); mine.replaceChildren(); busy = true;
    await turn(to % 2 ? "cabin-answer-over" : "cabin-answer", () => paper("admiral", to < reached ? ss[to]! : [], 0));
    await answered(ss, to);
  }
}

/** The sealing, a step at a time. */
function sealing(k: number): void {
  const steps = frame.steps ?? [], next = steps[k];
  if (!next) { only("Let it go"); return; }
  only(next.act, () => void (async () => {
    if (busy) return;
    clear(); mine.replaceChildren(); step = k + 1; busy = true;
    const last = k === steps.length - 1, to = pictureOf(frame, there, step), move = to !== stage.id;
    if (move && wayTo(stage.id, to).dark) { put(); await turn(to, () => { if (last) paper("cover", [], 0); }); }
    else if (move) await stage.show(to, laid(to));
    put({ text: next.words });
    if (last && PICTURES[to]!.sheet && frame.cover) { paper("cover", frame.cover.map((words, i) => ({ kind: i === 2 ? "sign" as const : "salute" as const, words })), 5); await written(); }
    else if (last && frame.cover) put({ text: frame.cover.join(" ") });
    else if (move) await wait(1.2);
    ready();
    sealing(k + 1);
  })());
}

// ---------------------------------------------------------------- what can be looked at

const around = (at: Outline) => { const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; };
/** Each has its own outline in the picture, to be pointed at; its name stands outside of that, or the outline would cut it. */
function things(on: boolean): void {
  const at = PICTURES[stage.id]?.things ?? {}, seen = on ? (frame.things ?? []).filter((t) => at[t.id]) : [];
  looked = "";
  $("things").replaceChildren(...seen.map((t) => {
    const d = el("div"), b = el("button"), { x, y, w, h } = around(at[t.id]!);
    // The smaller lies over the larger.
    d.style.zIndex = String(Math.round(100 - 90 * Math.min(1, w * h * 3))); d.dataset.id = t.id;
    b.style.clipPath = `polygon(${at[t.id]!.map(([u, v]) => `${(((u - x) / w) * 100).toFixed(1)}% ${(((v - y) / h) * 100).toFixed(1)}%`).join()})`;
    b.setAttribute("aria-label", t.name); b.onclick = () => look(t);
    d.append(b, el("span", "", t.name));
    return d;
  }));
  aim();
}
function aim(): void {
  const b = stage.box(), at = PICTURES[stage.id]?.things;
  if (!b || !at) return;
  for (const d of [...$("things").children] as HTMLElement[]) {
    const { x, y, w, h } = around(at[d.dataset.id!]!);
    Object.assign(d.style, { left: `${b.x + x * b.w}px`, top: `${b.y + y * b.h}px`, width: `${w * b.w}px`, height: `${h * b.h}px` });
  }
}
let looking: (() => void) | null = null, looked = "";
/** The words about a thing stand where the other's were, until he looks away. */
function look(t: Thing): void {
  if (!looking) { const kept = [...his.childNodes]; looking = () => { his.replaceChildren(...kept); looking = null; looked = ""; keys(); }; }
  looked = t.id; keys();
  put({ text: t.words });
}

// ---------------------------------------------------------------- one frame after another

async function say(line: string, spoken = ""): Promise<void> {
  if (busy) return;
  busy = true; clear(); looking?.(); takeUp = null;
  things(false); past(false);
  if (frame.where === "inn" && spoken) mine.replaceChildren(el("p", "spoken wait", spoken.trim())); else if (line[0] === "=") mine.replaceChildren(el("p", "spoken wait")); else mine.replaceChildren();
  const text = sheet?.text ?? "";
  sheet?.open?.shut();
  try { await ask(`/evening/say?id=${id}`, line); } catch { lost(line, spoken); return; }
  if (!frame.stop) owns = [];
  if (sheet?.open && !frame.stop) {
    // It is known again by the words it comes back in.
    const back = text && line[0] !== "(" ? frame.sheet.find((p) => p.kind === "body" && sheet!.clean(p.words).replace(/\s+/g, " ").trim() === text.replace(/\s+/g, " ")) : undefined;
    sheet.settle(back?.words ?? null);
  }
  await play();
}
function lost(line: string, spoken: string): void {
  busy = false;
  mine.replaceChildren(hint("The page has lost its server, and nothing you wrote has gone.", "hint stop"), deed("Try again", () => void say(line, spoken), "Enter"));
  onward = () => void say(line, spoken);
}

/** Goes to another picture with the words away, and back with them laid for it. */
async function turn(to: string, hidden: () => void = () => {}): Promise<void> {
  const dark = wayTo(stage.id, to).dark;
  if (dark) words.classList.add("quiet");
  await stage.show(to, laid(to), () => { his.replaceChildren(); mine.replaceChildren(); lay(to); hidden(); });
  words.classList.remove("quiet");
}

const DONE: Record<string, string> = { below: "Sit down", about: "Take up the pen", answer: "Put it away with your papers" };

async function play(): Promise<void> {
  busy = true; stage.hurried = false; step = 0; stage.dim = 1;
  // His words could not be taken, and why: everything stands as it was, and he may say it otherwise.
  if (frame.where === "inn" && frame.stop && his.childElementCount) { ready(); sayings(); things(true); return; }
  const to = pictureOf(frame, there), inn = frame.where === "inn", who: Who = frame.answer ? "admiral" : frame.hand ?? "captain";
  const mending = frame.asks?.now !== undefined, parts = frame.answer ?? (frame.asks && !mending ? frame.sheet.filter((p, i) => i < frame.asks!.at || p.kind === "body") : frame.sheet), dark = to !== stage.id && wayTo(stage.id, to).dark, hand = !inn && PICTURES[to]!.sheet;
  if (dark) rows = undefined;
  const lying = PICTURES[to]!.slip;
  if (lying && frame.list.length && !stage.id) stage.papers = slip(frame.list, lying.at, PICTURES[to]!.aspect, lying.shot);
  const upon = () => { if (hand) paper(who, dark || sheet?.who !== who ? [] : parts, 0); };
  if (to !== stage.id) await (dark ? turn(to, upon) : stage.show(to, laid(to)));
  else if (hand && sheet?.who !== who) await changed(() => paper(who, who === "clerk" ? parts : [], 0));
  lay(to);
  $("back").hidden = !frame.log?.length;
  const lines = frame.lines, over = frame.beat === "done";
  if (inn) {
    const me = frame.log?.at(-1), { now, after } = inOrder(frame);
    await read(now, me && me.who && me.who !== frame.speaker ? [{ text: me.words, cls: "me" }] : []);
    // What came of it is told days after, and the room goes down before that.
    if (after.length) {
      await onwards("Go on", 8);
      words.classList.add("quiet"); stage.dim = 0.1; await wait(2.2);
      his.replaceChildren(); words.classList.remove("quiet"); await read(after);
    }
    await wait(0.9);
    ready();
    things(true);
    if (frame.choices) sayings(); else if (over) again(); else only("Go on");
    return;
  }
  if (!hand) await read(lines); else put(...lines.map((text) => ({ text })), { text: frame.stop ?? "" }, { text: frame.stop ? "" : frame.question ?? "", cls: "asks" });
  if (frame.beat === "answer") {
    const ss = sidesOf("admiral", parts, ratioOf("admiral")), open = async () => { busy = true; clear(); mine.replaceChildren(); reached = 0; await answered(ss, 0); };
    if (hand) { await open(); return; }
    await wait(1); ready();
    sealed(async () => { busy = true; clear(); mine.replaceChildren(); step = 1; const at = pictureOf(frame, there, 1); rows = undefined; await turn(at, () => paper("admiral", [], 0)); await open(); });
    return;
  }
  if (hand && !mending) { paper(who, parts, who === "clerk" || !sheet!.blank ? 0 : 6); await written(); } else if (!hand) await wait(1);
  ready();
  if (frame.steps) sealing(0);
  else if (frame.asks) matter();
  else if (frame.choices) { const { ol } = list(frame.choices, (n) => void say(String(n))); mine.replaceChildren(ol); }
  else if (!over) only(DONE[frame.beat] ?? "Go on", undefined, frame.beat === "about" ? "Or look about you first: point at a thing, or press Tab." : "");
  else again();
  things(frame.beat === "about");
  if (frame.beat === "about") tab = () => $("things").querySelector("button")?.focus();
}
function again(): void { clear(); only("From the beginning", () => location.reload()); (mine.firstElementChild as HTMLElement).style.setProperty("--n", "9"); }

// ---------------------------------------------------------------- all that has passed

function past(on: boolean): void {
  const p = $("past");
  if (p.hidden === !on) return;
  p.hidden = !on; document.body.classList.toggle("reading", on);
  $("back").replaceChildren(on ? "Go back to him" : "All that has been said", ...(on ? [el("kbd", "", "Esc")] : []));
  if (!on) return;
  p.firstElementChild!.replaceChildren(...[...(frame.log ?? []), ...inOrder(frame).now.map((words) => ({ who: "", words }))].map((l) => el("p", l.who === frame.speaker || !l.who ? "" : "me", l.words)));
  p.scrollTop = p.scrollHeight; p.focus();
}
$("back").onclick = () => past($("past").hidden);

/** While a button of its own has the keys, Enter is that button's, and no other says that it is; but a thing already looked at has done with it. */
const spent = (at: Element | null) => at?.getAttribute("aria-pressed") === "true" || !!looked && (at?.parentElement?.dataset.id === looked);
function keys(): void { const at = document.activeElement; document.body.classList.toggle("keys", at instanceof HTMLButtonElement && at.matches(":focus-visible") && !spent(at)); }
addEventListener("focusin", keys); addEventListener("focusout", () => setTimeout(keys));
// A button pressed with the mouse does not keep the keys afterwards.
addEventListener("mousedown", (e) => { if ((e.target as Element).closest?.("button")) e.preventDefault(); });

addEventListener("keydown", (e) => {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  const at = document.activeElement, typing = at instanceof HTMLTextAreaElement;
  if (e.key === "Escape") { if (!$("past").hidden) past(false); else if (looking) looking(); else back?.(); e.preventDefault(); return; }
  if (!$("past").hidden) return;
  if (!typing && /^[1-9]$/.test(e.key)) { e.preventDefault(); if (!e.repeat) number?.(Number(e.key)); return; }
  if (e.key === "Tab" && !e.shiftKey && tab && (at === document.body || at?.getAttribute("aria-pressed") === "true")) { e.preventDefault(); tab(); return; }
  if (/^Arrow(Up|Down)$/.test(e.key) && !typing) {
    const bs = [...mine.querySelectorAll("button")], i = bs.indexOf(at as HTMLButtonElement), up = e.key === "ArrowUp";
    if (bs.length > 1) { e.preventDefault(); bs[i < 0 ? (up ? bs.length - 1 : 0) : (i + (up ? -1 : 1) + bs.length) % bs.length]!.focus({ preventScroll: true }); }
    return;
  }
  // What Enter does already needs no going to: Tab goes to the first of the others.
  if (e.key === "Tab" && !e.shiftKey && at === document.body && onward) { const b = [...mine.querySelectorAll("button")].find((b) => b.querySelector("kbd")?.textContent !== "Enter"); if (b) { e.preventDefault(); b.focus({ preventScroll: true }); } return; }
  if (e.key !== "Enter" || typing) return;
  if (e.repeat) { e.preventDefault(); return; }
  // Enter does what stands next, unless a button of its own has the keys; a wording that is marked is said by it. While he waits, it ends the waiting.
  if (at instanceof HTMLButtonElement && !spent(at) && !busy) return;
  e.preventDefault();
  if (rising().length || sheet?.writing && !sheet.open || !onward) hurry(); else if (seen()) onward();
});
/** The paper under the pointer, while a part of the letter is being written: in widths of it. */
function onPaper(e: PointerEvent): { x: number; y: number } | null {
  const b = stage.box(), q = PICTURES[stage.id]?.sheet;
  if (!b || !q || !sheet?.open || busy) return null;
  const [u, v] = onto(quadToUnit(q), (e.clientX - b.x) / b.w, (e.clientY - b.y) / b.h);
  return u < 0 || v < 0 || u > 1 || v > 1 ? null : { x: u, y: v * ratioOf(sheet.who) };
}
addEventListener("pointerdown", (e) => {
  if (e.button || (e.target as Element).closest?.("button, textarea, #past")) return;
  const p = onPaper(e);
  if (p && frame.own) { e.preventDefault(); takeUp?.(); sheet!.open!.press(p.x, p.y, e.detail, e.shiftKey); return; }
  // Nothing is there: what is on its way is hurried, and the words about a thing are put away.
  if (!hurry() && !p) looking?.();
});
// The field that has the letter's keys keeps them, wherever on the page he presses.
addEventListener("mousedown", (e) => { if (sheet?.open?.active && !(e.target as Element).closest?.("button")) e.preventDefault(); });
addEventListener("pointermove", (e) => { const p = onPaper(e); $("stage").style.cursor = p ? "text" : ""; if (p && e.buttons) sheet!.open!.drag(p.x, p.y); });
addEventListener("pointerup", () => sheet?.open?.release());

// ---------------------------------------------------------------- the clock, and the beginning

let last = performance.now(), aimed = 0;
function draw(now: number): void {
  requestAnimationFrame(draw);
  // Thirty pictures a second are enough for a candle; the pen and the fades have all there are.
  if (now - last < 30 && !stage.moving && !sheet?.writing) return;
  const gone = (now - last) / 1000;
  last = now;
  // The pen keeps its time on a slow machine; the candle only slows.
  sheet?.tick(Math.min(1, gone)); stage.draw(Math.min(0.1, gone));
  if (now - aimed > 200) { aimed = now; aim(); }
}

const JEV = "What you write in your own words is sent to Jev, a service that reads it, so that it can be answered. The wordings you are offered are sent to nobody.";
const NOBODY = "There is nobody here to read words of your own, so you will choose from what you are offered each time you speak.";
async function begin(): Promise<void> {
  there = (await (await fetch("./pictures/there.json")).json()) as string[];
  await document.fonts.load("20px Fell"); await document.fonts.load("italic 20px Fell");
  const which = new URLSearchParams([...query].filter(([k]) => k !== "quick"));
  await ask(`/evening/new?${which}`);
  requestAnimationFrame(draw);
  const inn = frame.where === "inn", first = pictureOf(frame, there), title = $("title"), [where, ...when] = frame.place.split(/, (?=an? |[A-Z][a-z]+ \d)/);
  void stage.fetch(first);
  document.title = `At Your Peril: ${where}`;
  let go = () => {};
  const begun = new Promise<void>((r) => (go = r)), notice = live ? JEV : inn ? NOBODY : "";
  title.append(el("h1", "", where!), el("p", "when", when.join(", ")), ...(notice ? [el("p", "notice", notice)] : []), deed("Begin", () => go(), "Enter"), el("p", "notice", "Whenever you would sooner not wait, Enter or a click brings what is coming."));
  // The street first, for the talk; for the letter his cabin comes up out of the dark.
  if (inn && there.includes("inn-outside")) { lay("inn-outside"); title.classList.add("over"); title.classList.add("shown"); void stage.show("inn-outside", place); }
  else { place = laid(first); document.documentElement.style.setProperty("--size", `${place.font}px`); title.classList.add("shown"); }
  onward = go;
  await begun;
  onward = null;
  title.classList.remove("shown");
  title.addEventListener("transitionend", () => title.remove()); if (quick) title.remove();
  // What comes next is fetched while he reads.
  for (const p of there) if (inn ? p.startsWith("inn") : ["cabin-paper", "cabin-answer", "cabin-answer-over"].includes(p)) void stage.fetch(p);
  if (!inn) for (const n of [1, 2, 3, 4]) void stage.fetch(pictureOf({ ...frame, beat: "seal" }, there, n));
  await play();
}
Object.assign(window, { slides: { stage, get frame() { return frame; }, get busy() { return busy; }, get writing() { return !!sheet?.writing; }, get sheet() { return sheet; } } });
void begin().catch((e: unknown) => { put({ text: `The page could not begin: ${e instanceof Error ? e.message : String(e)}` }); Object.assign(words.style, { left: "10vw", top: "40vh", width: "80vw" }); });
