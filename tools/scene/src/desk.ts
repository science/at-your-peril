/**
 * The letter written with the clerk (docs/design/in-your-own-words.md, W3): he asks one matter at a time, with three wordings. One is taken by
 * its number and written on the sheet by the captain's own pen, and changed there by keyboard, or he writes his own (edit.ts). When it will
 * stand it is sent, and lies in the letter in the shapes he wrote it in.
 */
import { retype, blank, clean, type Draft } from "./draft.ts";
import { Editing } from "./edit.ts";
import { actWords, curled, isAct, reply, type SceneFrame } from "./frame.ts";
import { layLetter, type Part, type Penman } from "./hands.ts";
import type { Ink } from "./ink.ts";
import type { StrokeFont } from "./pen.ts";

const TOP = 0.085, HINT = "Change what you like of it on the paper. The arrows, the mouse and Ctrl+Z do as they do anywhere. Enter when it will stand.";
export interface DeskPage {
  $<T extends HTMLElement>(id: string): T;
  button(words: string, act: () => void, number?: number): HTMLButtonElement;
  lines(...ps: string[]): void;
  onward(words: string | null, act?: () => void): void;
  say(line: string): Promise<void>;
}

export class Desk {
  readonly editing: Editing;
  private readonly kept = new Map<string, Draft>();
  private paper: Part[] = [];
  private hand = "";
  private frame: SceneFrame | null = null;
  private sent = "";
  constructor(private readonly font: StrokeFont, private readonly man: Penman, private readonly ink: Ink, private readonly p: DeskPage) {
    this.editing = new Editing(font, man, ink.ratio, { changed: () => this.changing(), full: () => p.lines("There is no more room on the sheet."), done: () => this.stand() });
    document.body.append(this.editing.field);
  }
  /** The matter in question is being written, or may be. */
  get asking(): boolean { return !!this.frame?.own && this.editing.active; }

  /** The sheet as this frame has it: what lies there already lies there, and what is new is written. */
  sheet(f: SceneFrame): void {
    const at = f.asks?.at ?? f.sheet.length, above = f.sheet.slice(0, at) as Part[], below = f.sheet.slice(at) as Part[];
    // The clerk would not have it: what he wrote stays on the sheet, to be mended.
    if (f.stop && this.frame?.own) { this.frame = f; return; }
    const lay = (ps: readonly Part[], seed: number, top: number) => layLetter(this.font, this.man, ps, seed, top, this.kept), whole = lay(above, 3, TOP);
    // What was on the sheet lies there, wherever it was put; only what is new is written.
    const old = above.map((q) => this.hand === "captain" && this.paper.some((w) => w.words === q.words)), of = (is: boolean) => whole.parts.filter((_, i) => old[i] === is);
    this.ink.begin({ ...whole, parts: [...of(true), ...of(false)] }, of(true).length, this.man);
    this.paper = [...above, ...below]; this.hand = "captain"; this.frame = f;
    if (f.asks) this.editing.start(whole.end, lay(below, 17, 0), this.kept.get(f.asks?.now ?? "") ?? (f.asks?.now ? retype(this.font, this.man, blank, clean(this.font, f.asks.now)) : blank));
    else this.editing.wipe();
  }
  /** The whole letter in another's hand, written already: the clerk's fair copy. */
  fair(f: SceneFrame, font: StrokeFont, man: Penman): void {
    this.editing.wipe(); this.hand = f.hand ?? "clerk"; this.frame = f; this.paper = [];
    // The clerk writes all but the name, small enough for the sheet to hold it; the name is the captain's to write.
    const all = f.sheet as Part[], words = all.filter((q) => q.kind !== "sign"), name = all.filter((q) => q.kind === "sign");
    let hand = man, l = layLetter(font, hand, words, 5, TOP, new Map());
    while (l.end > this.ink.ratio - 0.17 && hand.size > 0.02) { hand = { ...hand, size: hand.size * 0.95 }; l = layLetter(font, hand, words, 5, TOP, new Map()); }
    const own = layLetter(this.font, this.man, name, 3, l.end, new Map());
    this.ink.begin({ parts: [...l.parts, ...own.parts], end: own.end, seconds: own.seconds }, l.parts.length, hand);
  }

  /** The clerk's question, and his wordings. */
  ask(): void {
    const f = this.frame!, p = this.p, words = f.choices ?? [];
    this.editing.shut();
    if (f.stop) { p.lines(f.stop); this.editing.again(); p.onward("Let it stand as it is", () => this.stand()); return; }
    p.lines(...f.lines); p.$("question").textContent = curled(f.question ?? "");
    p.$("choices").replaceChildren(...words.map((c, i) => p.button(isAct(c) ? actWords(c) : `“${curled(c)}”`, () => this.take(i + 1), i + 1)), ...(!f.own ? [this.unread()] : [p.button(f.asks?.now ? "Change it yourself." : "Write it yourself.", () => this.take(words.length + 1), words.length + 1)]));
    p.onward(null);
  }
  /** Why he may not write his own: there is nobody here to read them. */
  private unread(): HTMLElement { const e = document.createElement("p"); e.className = "unread"; e.textContent = "Your own words want somebody to read them: a key for Jev (see the README)."; return e; }
  take(n: number): void {
    const f = this.frame, words = f?.choices ?? [], c = words[n - 1];
    if (!f?.asks || n < 1 || n > words.length + (f.own ? 1 : 0)) return;
    // With nobody to read what he might change, the clerk's wording is taken as it stands.
    if (c && (isAct(c) || !f.own)) { void this.p.say(String(n)); return; }
    if (c === undefined && this.editing.text && f.asks?.now) this.editing.again(); else this.editing.take(c ?? "");
    this.p.$("question").textContent = curled(f.question ?? "");
    this.p.$("choices").replaceChildren(this.p.button("See the clerk's wordings again", () => this.ask()));
    this.changing();
  }
  private changing(): void { this.p.lines(HINT); this.p.onward("Let it stand", () => this.stand()); }
  private stand(): void {
    const f = this.frame!, given = (f.choices ?? []).map((c) => (isAct(c) ? c : clean(this.font, c))), text = this.editing.text.trim();
    if (!text) { this.p.lines("There is nothing written. Take one of the clerk's wordings, or write your own."); return; }
    const line = reply(text, given), n = line[0] === "=" ? 0 : Number(line);
    // It is known again by the words it comes back in.
    for (const w of [text, n ? f.choices![n - 1]! : line.slice(1)]) this.kept.set(w, this.editing.written);
    this.paper = [...this.paper, { kind: "body", words: n ? f.choices![n - 1]! : line.slice(1) }];
    this.editing.shut(); this.sent = line;
    void this.p.say(line);
  }
  /** For the checks: what was sent last. */
  get last(): string { return this.sent; }
}
