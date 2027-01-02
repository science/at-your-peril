/**
 * The sheet of paper laid over the deck or the chart, for whatever is to be read and is not said aboard (docs/design/all-on-the-page.md, P1 and P2): his
 * written orders, help and its topics, letters, his papers, a report, how a level ended, and between levels the menu and the career's pages. One sheet at
 * a time; the one it was opened from is a "Back" away. A button on it sends the line that would have been typed, and nothing else. Closed with Escape or
 * its own button. It stops no clock: while the clock runs it says so, with a button that stops it.
 */
import { onSite } from "../../../src/present/place.ts";
import { blocksOf, folds, type Block, type MenuLevel, type MenuSection, type Reading } from "../../../src/present/reading.ts";

export interface Paper extends Omit<Reading, "unasked"> {
  /** Made of the page's own things (the written orders), in place of the lines. */
  made?: () => HTMLElement[];
  /** Laid there as the level began: put away of itself when the clock first runs. */
  opening?: true;
  /** What follows when it has been read (P4): its button, Enter in the order line, and putting it away all do it. */
  on?: Way;
  /** Another way to go on with what it asks: on another page. */
  also?: Way;
}
export interface Way { words: string; act: () => void }

/** A reading as the server marks it among the lines of a message (viz-server.ts, SaidPaper). */
export interface SaidPaper extends Omit<Reading, "lines" | "unasked"> { at: number; n: number; open?: true }
/** A line for the officers' words: said aboard, or in place of a long reading, whose title it is, to be opened by a click. */
export interface Entry { text: string; kind?: string; paper?: Paper }

/** The lines for the officers' words with the long readings taken out, and the papers that were in them. */
export function withoutPapers(lines: readonly string[], kinds: readonly string[] | undefined, said: readonly SaidPaper[] = []): { entries: Entry[]; papers: { paper: Paper; open: boolean }[] } {
  const entries: Entry[] = [], papers: { paper: Paper; open: boolean }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const p = said.find((x) => x.at === i), kind = kinds?.[i], put = (text: string, paper?: Paper) => entries.push({ text, ...(kind ? { kind } : {}), ...(paper ? { paper } : {}) });
    if (!p) {
      // How the level ended, said after a letter that lies on the paper with the button: without the words too, and it brings that paper back.
      const last = papers.at(-1)?.paper, line = ofTheProgram(lines[i]!), text = last ? withoutTyped(line, last) : line;
      if (text === line) put(line); else put(text, last);
      continue;
    }
    const { at, n, open, ...rest } = p, paper: Paper = { ...rest, lines: lines.slice(at, at + n) };
    papers.push({ paper, open: !!open });
    if (folds(paper.lines)) put(calledFor(paper), paper);
    // A short one is said in the words too, without what its buttons do; where it has any, its first line opens it again.
    else for (let k = at, opens = !!paper.buttons?.length; k < at + n; k++) {
      const text = withoutTyped(lines[k]!, paper);
      entries.push({ text, ...(kinds?.[k] ? { kind: kinds[k] } : {}), ...(opens && text.trim() ? { paper } : {}) });
      if (text.trim()) opens = false;
    }
    i += n - 1;
  }
  return { entries, papers };
}

/** Without where the program keeps the save on the disk, and the switch that keeps none: they are the terminal's. */
const ofTheProgram = (line: string): string => (/^(?:Career|Progress): .*--no-save keeps none\)$/.test(line) ? "" : line.replace(/^Career: \S+ has gone past/, "Your career has gone past"));

/** What a long reading goes by among the words: its title, or, for a page of the career that has none of its own, what it asks. */
function calledFor(p: Paper): string {
  if (!between(p) || p.title !== "Your career") return p.title;
  return blocksOf(p.lines).filter((b) => b.kind === "para" && b.text.endsWith("?")).at(-1)?.text ?? p.title;
}

/** A line without what the terminal's player is to type, where the paper has the button for it. */
export function withoutTyped(line: string, p: Pick<Paper, "buttons">): string {
  if (!p.buttons?.some((b) => b.line === "quit")) return line;
  return line.replace(/ ?Quit to leave it, and (\w)/, (_, c: string) => ` ${c.toUpperCase()}`).replace(/ Quit to leave it\./, "");
}

/** What the terminal's prompt has in brackets, where the paper has a button for each thing in it: only what no button does is left. */
export function withoutPrompt(text: string): string {
  const inner = /^\((.*)\)$/.exec(text)?.[1];
  if (inner === undefined) return text;
  const left = inner.split(/(?<=\.)\s+/).map((s) => {
    const parts = s.replace(/\.$/, "").split("; "), kept = parts.filter((c) => !PROMPTED.test(c));
    return kept.length === parts.length ? s : kept.length ? `${kept.join("; ")}.` : "";
  }).filter((s) => s).join(" ");
  return left ? `(${left})` : "";
}
const PROMPTED = /^(?:Choose \d(?: to \d+| or \d|, \d or \d)?|Enter (?:to go on|to go on deck|for .+)|papers to read your papers|skip to go to sea|council to call the officers.*|back for the chart.*)$/;

/** Told between levels: it asks him something, or is a page to be turned, and lies there until the next. */
export const between = (p: Paper | null): boolean => p?.choose === "" || !!p?.on;

/** It asks him something, and there is nothing but the paper to answer on: it cannot be put away. */
export const waits = (p: Paper | null): boolean => p?.choose === "" && !p.on;

/** It has something to press that answers the game as it stands just now. */
export const asks = (p: Paper): boolean => p.choose === "" || !!p.buttons?.length || !!p.field;
/** The same only to be read, when the game has gone on from it. */
export function asRead(p: Paper): Paper { const { choose: _c, buttons: _b, field: _f, on: _o, also: _a, ...rest } = p; return rest; }

/** A paper as it is laid: its heading, what is under it, and, between levels, what came of his last choice, which is told before the next heading and stands above it. */
export function laidOut(p: Paper): { before: Block[]; head: string; blocks: Block[] } {
  // What one person says stands here without the hour that the log has before it.
  const lines = p.lines.filter((l) => l.trim()).length === 1 ? p.lines.map((l) => l.replace(/^\[\d\d:\d\d\] /, "")) : p.lines;
  const said = p.made ? [] : blocksOf((p.menu ? lines.slice(0, p.menuAt) : lines).map((l) => withoutTyped(l, p)), p.topics);
  const all = said.filter((b) => !(b.kind === "para" && /^More: docs\/player\//.test(b.text))); // the guide's page is a file, and not to be opened from here
  const blocks = waits(p) ? all.map((b) => (b.kind === "para" ? { ...b, text: withoutPrompt(b.text) } : b)).filter((b) => b.text) : all;
  if (p.menu) return { before: [], head: p.title, blocks };
  if (blocks[0]?.kind === "head") return { before: [], head: blocks[0].text, blocks: blocks.slice(1) };
  // Its own title is not told again within it.
  const at = blocks.findIndex((b) => b.kind === "head" && b.text.replace(/\s*\(.*\)$/, "") === p.title);
  if (at < 0) return { before: [], head: p.title, blocks };
  return between(p) ? { before: blocks.slice(0, at), head: blocks[at]!.text, blocks: blocks.slice(at + 1) } : { before: [], head: p.title, blocks: blocks.filter((_, i) => i !== at) };
}

/** Where its painting is, if it has one: the scenes' own, which the same server hands out. */
export const pictureOf = (p: Pick<Paper, "shows">): string | null => (p.shows && /^[\w-]+$/.test(p.shows) ? `/scene/stills/${p.shows}.webp` : null);

/** Lower than this a picture shows nothing (px). */
const LEAST_PICTURE = 120;
/** How high a picture may stand where the words under it want an answer: so much less that the whole of them is seen; 0, there is no room for it. `over`: how much of what is on the sheet is out of sight. */
export const pictureRoom = (high: number, over: number): number => (over <= 0 ? high : high - over >= LEAST_PICTURE ? high - over : 0);

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls?: string): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };

export class Sheet {
  private now: Paper | null = null;
  private under: Paper[] = [];
  private paused = true;
  constructor(private readonly box: HTMLElement, private readonly o: { send: (line: string) => void; closed: () => void }) { window.addEventListener("resize", () => this.fit()); }

  get shown(): Paper | null { return this.now; }
  /** Enter, with nothing typed, where he is to go on from it: true if that was what it waited for. */
  enter(): boolean { if (!this.now?.on) return false; this.close(); return true; }
  /** An empty line means something to it: the page is to be turned. */
  get takesEnter(): boolean { return between(this.now) && (!!this.now!.field || !!this.now!.buttons?.some((b) => b.line === "")); }

  open(p: Paper): void {
    // What he looks up from a paper has that paper under it; a page turned has not.
    if (between(p) || p.opening) this.under = [];
    else if (this.now && this.now !== p && this.now.title !== p.title) this.under.push(this.now);
    this.lay(p);
  }
  close(): void {
    // What waits for an answer lies there till it has it, and comes back from under what he looked up from it.
    const asked = this.under.filter(waits).at(-1);
    if (waits(this.now)) return;
    if (asked) { this.under = []; this.lay(asked); return; }
    const on = this.now?.on;
    this.clear();
    on?.act();
  }
  /** Put away by the game, and not by him: nothing follows of it. */
  clear(): void {
    if (!this.now) return;
    this.now = null;
    this.under = [];
    this.box.hidden = true;
    this.o.closed();
  }
  /** The clock as the last frame has it. */
  clock(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    if (!paused && this.now?.opening) this.close();
    else this.tellClock();
  }
  /** A line typed in the order line: what lay there has been read, unless it is a question that waits. */
  typed(): void { if (!between(this.now)) this.close(); }

  /** Its own keys while it lies there: Escape, and the keys that scroll, when nothing is being typed. True if it took the key. */
  key(e: KeyboardEvent, typing: boolean): boolean {
    if (!this.now) return false;
    if (e.key === "Escape") { e.preventDefault(); this.close(); return true; }
    if (e.altKey || e.ctrlKey || e.metaKey) return false;
    const text = this.box.querySelector<HTMLElement>(".text")!, page = text.clientHeight * 0.9;
    const by = e.key === "PageDown" ? page : e.key === "PageUp" ? -page : typing ? 0 : e.key === "ArrowDown" ? 40 : e.key === "ArrowUp" ? -40 : e.key === "End" ? 1e6 : e.key === "Home" ? -1e6 : 0;
    if (!by) return false;
    e.preventDefault();
    text.scrollBy({ top: by });
    return true;
  }

  private lay(p: Paper): void {
    this.now = p;
    const { before, head, blocks } = laidOut(p);
    const text = el("div", undefined, "text"), foot = el("div", undefined, "foot"), shut = el("button", "×", "shut");
    shut.type = "button"; shut.title = "Close (Esc)"; shut.setAttribute("aria-label", "Close");
    shut.addEventListener("click", () => this.close());
    // What came before the heading is read before it: the heading then stands among the rest.
    const title = el("h3", head);
    if (before.length) text.append(...this.set(before, p), title);
    text.append(...this.picture(p), ...(p.made ? p.made() : this.set(blocks, p)), ...(p.menu ? [this.menu(p.menu)] : []), ...(p.field ? [this.field(p.field)] : []));
    const button = (words: string, press: () => void, cls?: string) => { const b = el("button", words, cls); b.type = "button"; b.addEventListener("click", press); foot.append(b); };
    const back = this.under.at(-1);
    if (back) button("Back", () => { this.under.pop(); this.lay(back); }, "back");
    for (const b of p.buttons ?? []) button(b.words, () => { this.o.send(b.line); if (b.shuts) this.close(); });
    if (p.also) button(p.also.words, p.also.act);
    foot.append(el("span", undefined, "clock"));
    if (!waits(p)) button(p.on?.words ?? p.shut ?? "Close", () => this.close(), p.on || p.shut ? undefined : "close");
    this.box.replaceChildren(...(waits(p) ? [] : [shut]), ...(before.length ? [] : [title]), text, foot);
    this.box.setAttribute("aria-label", p.title);
    this.box.classList.toggle("wide", !!p.menu);
    this.box.hidden = false;
    this.tellClock();
    text.scrollTop = 0;
    text.querySelector<HTMLInputElement>("form input")?.focus();
  }

  /** The painting above the words. It takes no room until it has come, so that one not made yet leaves no hole. */
  private picture(p: Paper): HTMLElement[] {
    const still = pictureOf(p), at = still && onSite(still, location.pathname); if (!at) return [];
    const img = el("img", undefined, "picture");
    img.alt = ""; img.hidden = true;
    img.addEventListener("load", () => { img.hidden = false; this.fit(); });
    img.addEventListener("error", () => img.remove());
    img.src = at;
    return [img];
  }

  /** On a sheet that waits for an answer, by a button or by a numbered choice, the picture gives way to the words, for the question is at the end of them (Gorey by night had its choices out of sight under the painting, 2027-01-01). */
  private fit(): void {
    const img = this.box.querySelector<HTMLImageElement>(".picture"), text = this.box.querySelector<HTMLElement>(".text");
    if (!img?.complete || !text || !this.now || !asks(this.now)) return;
    img.style.maxHeight = ""; img.hidden = false;
    const high = img.offsetHeight, room = pictureRoom(high, text.scrollHeight - text.clientHeight);
    if (!room) img.hidden = true; else if (room < high) img.style.maxHeight = `${room}px`;
  }

  private tellClock(): void {
    const at = this.box.querySelector(".clock");
    if (!at) return;
    at.replaceChildren();
    if (this.paused || between(this.now)) return;
    const b = el("button", "Stop the clock");
    b.type = "button";
    b.addEventListener("click", () => this.o.send("pause"));
    at.append("The clock is running. ", b);
  }

  /** The levels to choose from: the career first, as it is the game; the sea trials beside the rest. */
  private menu(sections: readonly MenuSection[]): HTMLElement {
    const all = el("div", undefined, "levels");
    const row = (l: MenuLevel): HTMLElement => {
      const b = el("button", undefined, `level${l.done ? " done" : ""}${l.next ? " next" : ""}`), what = el("span", undefined, "what");
      b.type = "button";
      what.append(el("b", l.name), ...(l.about ? [el("span", ` ${l.about}`, "about")] : []), ...(l.how ? [el("span", ` ${l.how}`, "how")] : []));
      b.append(el("span", `${l.n}`, "n"), what, ...(l.done ? [el("span", "✓ done", "tick")] : []));
      b.addEventListener("click", () => this.o.send(`${l.n}`));
      return b;
    };
    // The players' edition says what each of its three ways is, and has them in its own order.
    const three = sections.some((s) => s.says);
    all.classList.toggle("ways", three);
    for (const s of three ? sections : [...sections].sort((a, b) => Number(b.kind === "career") - Number(a.kind === "career"))) {
      const counted = s.levels.filter((l) => l.done !== undefined), box = el("section", undefined, s.kind), head = el("h4", s.heading);
      if (counted.length > 1 && !three) head.append(el("span", `${counted.filter((l) => l.done).length} of ${counted.length} done`, "count"));
      // His own career comes before a mission of it played by itself.
      box.append(head, ...(s.says ? [el("p", s.says, "says")] : []), ...(s.kind === "career" ? [...s.levels].reverse() : s.levels).map(row));
      all.append(box);
    }
    return all;
  }

  /** A field for words of his own, sent as they are; with nothing written, what stands is sent as an empty line. */
  private field(f: NonNullable<Reading["field"]>): HTMLElement {
    const form = el("form"), input = el("input"), go = el("button", f.words);
    input.type = "text"; input.maxLength = 60; input.autocomplete = "off"; input.spellcheck = false; input.placeholder = f.empty; input.setAttribute("aria-label", f.label);
    form.append(input, go);
    form.addEventListener("submit", (e) => { e.preventDefault(); this.o.send(input.value.trim()); });
    // What is typed here is no key of the deck's; Escape is the sheet's still.
    input.addEventListener("keydown", (e) => { if (e.key !== "Escape") e.stopPropagation(); });
    return form;
  }

  /** The blocks as the paper has them: things to type and what is said of them in two columns, what may be chosen as buttons. */
  private set(blocks: readonly Block[], p: Paper): HTMLElement[] {
    const out: HTMLElement[] = [];
    let rows: HTMLElement | null = null;
    for (const b of blocks) {
      if (b.kind !== "row") rows = null;
      if (b.kind === "row") {
        if (!rows) out.push(rows = el("dl"));
        const term = el("dt"), told = el("dd");
        term.append(p.topics?.includes(b.term) ? this.link(b.term, `help ${b.term}`) : b.term);
        told.append(...this.linked(b.text, p.topics));
        rows.append(term, told);
      } else if (b.kind === "choice" && p.choose !== undefined) {
        const c = el("button", undefined, "choice"), done = /^\[([ x])\] /.exec(b.text);
        c.type = "button";
        c.append(el("b", `${b.n}`), el("span", done ? b.text.slice(4) : b.text), ...(done?.[1] === "x" ? [el("i", "done")] : []));
        c.addEventListener("click", () => this.o.send(`${p.choose}${b.n}`));
        out.push(c);
      } else {
        const e = el(b.kind === "head" ? "h4" : "p", undefined, b.kind === "item" || b.kind === "choice" ? "item" : /^\(.*\)$/.test(b.text) ? "note" : undefined);
        e.append(...(b.kind === "choice" ? [`${b.n}. `] : []), ...this.linked(b.text, p.topics));
        out.push(e);
      }
    }
    return out;
  }
  private link(words: string, line: string): HTMLElement {
    const a = el("button", words, "link");
    a.type = "button";
    a.addEventListener("click", () => this.o.send(line));
    return a;
  }
  /** The words with each "help <topic>" in them to be clicked. */
  private linked(text: string, topics: readonly string[] = []): (string | HTMLElement)[] {
    if (!topics.length) return [text];
    return text.split(/(\bhelp [a-z][a-z-]*)/).map((s, i) => (i % 2 && topics.includes(s.slice(5)) ? this.link(s, s) : s)).filter((s) => s !== "");
  }
}
