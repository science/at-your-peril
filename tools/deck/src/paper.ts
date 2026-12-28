/**
 * The sheet of paper laid over the deck or the chart, for whatever is to be read and is not said aboard (docs/design/all-on-the-page.md, P1 and P2): his
 * written orders, help and its topics, letters, his papers, a report, how a level ended, and between levels the menu and the career's pages. One sheet at
 * a time; the one it was opened from is a "Back" away. A button on it sends the line that would have been typed, and nothing else. Closed with Escape or
 * its own button. It stops no clock: while the clock runs it says so, with a button that stops it.
 */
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
    if (!p) { put(lines[i]!); continue; }
    const { at, n, open, ...rest } = p, paper: Paper = { ...rest, lines: lines.slice(at, at + n) };
    papers.push({ paper, open: !!open });
    if (!folds(paper.lines)) { put(lines[i]!); continue; }
    put(paper.title, paper);
    i += n - 1;
  }
  return { entries, papers };
}

/** A line without what the terminal's player is to type, where the paper has the button for it. */
export function withoutTyped(line: string, p: Pick<Paper, "buttons">): string {
  if (!p.buttons?.some((b) => b.line === "quit")) return line;
  return line.replace(/ ?Quit to leave it, and (\w)/, (_, c: string) => ` ${c.toUpperCase()}`).replace(/ Quit to leave it\./, "");
}

/** Told between levels: it asks him something, or is a page to be turned, and lies there until the next. */
export const between = (p: Paper | null): boolean => p?.choose === "" || !!p?.on;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls?: string): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };

export class Sheet {
  private now: Paper | null = null;
  private under: Paper[] = [];
  private paused = true;
  constructor(private readonly box: HTMLElement, private readonly o: { send: (line: string) => void; closed: () => void }) {}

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
    const blocks = p.made ? [] : blocksOf((p.menu ? p.lines.slice(0, p.menuAt) : p.lines).map((l) => withoutTyped(l, p)), p.topics), headed = blocks[0]?.kind === "head" && !p.menu ? blocks.shift()! : null;
    // Its own title is not told again within it.
    const again = headed ? -1 : blocks.findIndex((b) => b.kind === "head" && b.text === p.title);
    if (again >= 0) blocks.splice(again, 1);
    const text = el("div", undefined, "text"), foot = el("div", undefined, "foot"), shut = el("button", "×", "shut");
    shut.type = "button"; shut.title = "Close (Esc)"; shut.setAttribute("aria-label", "Close");
    shut.addEventListener("click", () => this.close());
    text.append(...(p.made ? p.made() : this.set(blocks, p)), ...(p.menu ? [this.menu(p.menu)] : []), ...(p.field ? [this.field(p.field)] : []));
    const button = (words: string, press: () => void, cls?: string) => { const b = el("button", words, cls); b.type = "button"; b.addEventListener("click", press); foot.append(b); };
    const back = this.under.at(-1);
    if (back) button("Back", () => { this.under.pop(); this.lay(back); }, "back");
    for (const b of p.buttons ?? []) button(b.words, () => this.o.send(b.line));
    if (p.also) button(p.also.words, p.also.act);
    foot.append(el("span", undefined, "clock"));
    button(p.on?.words ?? "Close", () => this.close(), p.on ? undefined : "close");
    this.box.replaceChildren(shut, el("h3", headed?.text ?? p.title), text, foot);
    this.box.setAttribute("aria-label", p.title);
    this.box.classList.toggle("wide", !!p.menu);
    this.box.hidden = false;
    this.tellClock();
    text.scrollTop = 0;
    text.querySelector<HTMLInputElement>("form input")?.focus();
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
      const b = el("button", undefined, l.done ? "level done" : "level"), what = el("span", undefined, "what");
      b.type = "button";
      what.append(el("b", l.name), ...(l.about ? [el("span", ` ${l.about}`, "about")] : []), ...(l.how ? [el("span", ` ${l.how}`, "how")] : []));
      b.append(el("span", `${l.n}`, "n"), what, ...(l.done ? [el("span", "✓ done", "tick")] : []));
      b.addEventListener("click", () => this.o.send(`${l.n}`));
      return b;
    };
    for (const s of [...sections].sort((a, b) => Number(b.kind === "career") - Number(a.kind === "career"))) {
      const counted = s.levels.filter((l) => l.done !== undefined), box = el("section", undefined, s.kind), head = el("h4", s.heading);
      if (counted.length > 1) head.append(el("span", `${counted.filter((l) => l.done).length} of ${counted.length} done`, "count"));
      // His own career comes before a mission of it played by itself.
      box.append(head, ...(s.kind === "career" ? [...s.levels].reverse() : s.levels).map(row));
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
