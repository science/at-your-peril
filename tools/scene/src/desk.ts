/**
 * The letter written with the clerk (docs/design/in-your-own-words.md, W3): he asks one matter at a time, with three wordings. One is taken by
 * its number and written on the sheet by the captain's own pen, and changed there by keyboard, or he writes his own (edit.ts). When it will
 * stand it is sent, and lies in the letter in the shapes he wrote it in.
 */
import { retype, blank, clean, type Draft } from "./draft.ts";
import { Editing } from "./edit.ts";
import { actWords, curled, isAct, reply, type SceneFrame } from "./frame.ts";
import { layLetter, onward, type Part, type Penman } from "./hands.ts";
import type { Ink } from "./ink.ts";
import type { StrokeFont } from "./pen.ts";

const TOP = 0.085, HINT = "Change what you like of it, on the paper. Enter when it will stand.", OWN = "Write it on the paper as you would have it. Enter when it will stand.";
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
    this.editing = new Editing(font, man, ink.ratio, { changed: () => this.changing(), full: () => p.lines("There is no more room on the sheet. Something must come out before more goes in."), done: () => this.stand() });
    document.body.append(this.editing.field);
  }
  /** The matter in question is being written, or may be. */
  get asking(): boolean { return !!this.frame?.own && this.editing.active; }

  /** The sheet as this frame has it: what lies there already lies there, and what is new is written. */
  sheet(f: SceneFrame): void {
    const at = f.asks?.at ?? f.sheet.length, above = f.sheet.slice(0, at) as Part[], below = f.sheet.slice(at) as Part[];
    // The clerk would not have it: what he wrote stays on the sheet, to be mended.
    if (f.stop && this.frame?.own) { this.frame = f; return; }
    if (f.asks && this.frame?.beat !== "whole") this.matter = this.spoken.length;
    // How he ends it, and his name, he writes when all the rest is written; there is room kept for them.
    const lay = (ps: readonly Part[], seed: number, top: number) => layLetter(this.font, this.man, ps, seed, top, this.kept), whole = lay(above, 3, TOP), more = below.filter((q) => q.kind === "body"), last = below.filter((q) => q.kind !== "body");
    // What was on the sheet lies there, wherever it was put; only what is new is written.
    const old = above.map((q) => this.hand === "captain" && this.paper.some((w) => w.words === q.words)), { laid, there } = onward(whole, old);
    this.ink.begin(laid, there, this.man);
    const pad = 0.4 * this.man.size;
    this.lies = whole.parts.filter((_, i) => above[i]!.kind === "body").map((w) => { const ys = w.strokes.flat().map((d) => d.y); return [Math.min(...ys) - pad, Math.max(...ys) + pad]; });
    this.paper = f.asks ? [...above, ...more] : above; this.hand = "captain"; this.frame = f;
    if (f.asks) this.editing.start(whole.end, lay(more, 17, 0), this.kept.get(f.asks.now ?? "") ?? (f.asks.now ? retype(this.font, this.man, blank, clean(this.font, f.asks.now)) : blank), last.length ? lay(last, 17, 0).end : 0);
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
    this.fairly = () => this.ink.begin({ parts: [...l.parts, ...own.parts], end: own.end, seconds: own.seconds }, l.parts.length, hand);
    this.ink.begin(l, l.parts.length, hand);
  }
  private fairly: (() => void) | null = null;
  /** His own name put to the clerk's copy. */
  sign(): void { this.fairly?.(); }
  /** Where each paragraph of the letter lies, from its top to its foot. */
  private lies: [number, number][] = [];
  private get bodies(): number { return this.lies.length; }
  /** Which of the letter's matters he has put in words, in their order; and the one he is at. */
  private spoken: boolean[] = [];
  private matter = 0;
  /** He goes back to this matter. */
  mend(k: number): void { this.matter = k; }
  /** The matter a place on the sheet is about, or -1. The first paragraph the clerk had written already. */
  matterAt(y: number): number {
    const k = this.bodyAt(y), said = this.spoken.flatMap((s, i) => (s ? [i] : []));
    return k > 0 && said.length === this.bodies - 1 ? said[k - 1]! : -1;
  }
  private bodyAt(y: number): number { return this.lies.findIndex(([a, b]) => y >= a && y <= b); }

  /** The clerk's question, and his wordings. */
  ask(): void {
    const f = this.frame!, p = this.p, words = f.choices ?? [];
    this.editing.shut();
    if (f.stop) { p.lines(f.stop); this.editing.again(); p.onward("Let it stand as it is", () => this.stand()); return; }
    p.lines(...f.lines); p.$("question").textContent = curled(f.question ?? "");
    p.$("choices").replaceChildren(...words.map((c, i) => p.button(isAct(c) ? actWords(c) : `“${curled(c)}”`, () => this.take(i + 1), i + 1)), ...(!f.own ? [this.unread()] : [p.button(f.asks?.now ? "Change it yourself." : this.editing.text ? "Go on with what is on the paper." : "Write it yourself.", () => this.take(words.length + 1), words.length + 1)]), ...(f.asks?.now ? [p.button("Leave it as it is.", () => this.leave(), this.leaving)] : []));
    p.onward(null);
  }
  private get leaving(): number { return (this.frame?.choices?.length ?? 0) + (this.frame?.own ? 2 : 1); }
  /** Gone back to, and let be: it goes in again as it stands. */
  private leave(): void {
    const f = this.frame, now = f?.asks?.now;
    if (!now) return;
    const n = (f.choices ?? []).findIndex((c) => clean(this.font, c) === clean(this.font, now));
    this.paper = [...this.paper, { kind: "body", words: now }]; this.spoken[this.matter] = true;
    this.editing.shut(); this.sent = n < 0 ? `=${now}` : String(n + 1);
    void this.p.say(this.sent);
  }
  /** Escape: back from the paper to the clerk's wordings, and from them out of a matter he had gone back to. */
  back(): void { if (this.frame?.stop) return; if (this.asking) this.ask(); else if (this.frame?.asks?.now) this.leave(); }

  /** Why he may not write his own: there is nobody here to read them. */
  private unread(): HTMLElement { const e = document.createElement("p"); e.className = "unread"; e.textContent = "Your own words want somebody to read them: a key for Jev (see the README)."; return e; }
  take(n: number): void {
    const f = this.frame, words = f?.choices ?? [], c = words[n - 1];
    if (f?.asks?.now && n === this.leaving) { this.leave(); return; }
    if (!f?.asks || n < 1 || n > words.length + (f.own ? 1 : 0)) return;
    // With nobody to read what he might change, the clerk's wording is taken as it stands.
    if (c && (isAct(c) || !f.own)) { this.spoken[this.matter] = !isAct(c); void this.p.say(String(n)); return; }
    if (c === undefined && this.editing.text) this.editing.again(); else this.editing.take(c ?? "");
    // He has said what he had to say, and waits.
    this.p.$("question").textContent = "";
    this.p.$("choices").replaceChildren(this.p.button("See the clerk's wordings again", () => this.ask()));
    this.changing();
  }
  private changing(): void {
    const left = this.editing.room;
    this.p.lines(this.editing.text ? HINT : OWN, left < 3 && this.editing.text ? (left < 1 ? "This is the last line the sheet will hold." : "The sheet is nearly full.") : "");
    this.p.onward("Let it stand", () => this.stand());
  }
  private stand(): void {
    const f = this.frame!, given = (f.choices ?? []).map((c) => (isAct(c) ? c : clean(this.font, c))), text = this.editing.text.trim();
    if (!text) { this.p.lines("There is nothing written. Take one of the clerk's wordings, or write your own."); return; }
    const line = reply(text, given), n = line[0] === "=" ? 0 : Number(line);
    // It is known again by the words it comes back in.
    for (const w of [text, n ? f.choices![n - 1]! : line.slice(1)]) this.kept.set(w, this.editing.written);
    this.paper = [...this.paper, { kind: "body", words: n ? f.choices![n - 1]! : line.slice(1) }];
    this.spoken[this.matter] = true;
    this.editing.shut(); this.sent = line;
    void this.p.say(line);
  }
  /** For the checks: what was sent last. */
  get last(): string { return this.sent; }
}
