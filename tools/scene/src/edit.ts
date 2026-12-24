/**
 * Writing on the sheet by keyboard (docs/design/in-your-own-words.md, W3). A text field that nobody sees holds the words, so that
 * typing, selecting, copying and undoing are the browser's own; this draws them on the paper in his hand (draft.ts), with the caret
 * and what is selected, and takes the arrows up and down by the lines on the sheet, which are not the field's.
 */
import * as THREE from "three";
import { blank, clean, layDraft, moved, offsetAt, retype, type Draft, type LaidDraft, type LaidWord, type Word } from "./draft.ts";
import { bodyAt, layLetter, type Laid, type Penman } from "./hands.ts";
import { sheetTexture, touch } from "./ink.ts";
import { Undo, type State } from "./undo.ts";
import { write, type Dot, type Place, type StrokeFont } from "./pen.ts";

const PX = 2048, MARKS = 1024;

export class Editing {
  readonly ink: THREE.CanvasTexture;
  readonly marks: THREE.CanvasTexture;
  readonly field = document.createElement("textarea");
  private readonly c: CanvasRenderingContext2D;
  private readonly m: CanvasRenderingContext2D;
  private place: Place;
  private draft: Draft = blank;
  private laid: LaidDraft;
  private below: Laid;
  private belowPicture: OffscreenCanvas | null = null;
  /** How far each word is written, in its own seconds; one that is not here is written whole. */
  private toWrite = new Map<Word, number>();
  private pace = 1;
  private goal: number | null = null;
  private since = 0;
  private lastMarks = "";
  private open = false;
  /** How much of the sheet's foot is wanted for what will be written there at the last, in widths of it. */
  private spare = 0;
  /** The sheet would not hold the last thing put on it; until something is taken out, or the pen moved, it takes nothing more. */
  private refused = false;
  private readonly undo = new Undo();
  /** Milliseconds the last change took to lay out and draw. */
  took = 0;

  constructor(private readonly f: StrokeFont, private readonly h: Penman, private readonly ratio: number,
    private readonly say: { changed(text: string): void; full(): void; done(): void },
    /** It is all there as soon as it is typed, and no pen is seen to write it. */ private readonly atOnce = false) {
    this.place = bodyAt(h, 0);
    const canvas = (w: number) => { const el = document.createElement("canvas"); el.width = w; el.height = Math.round(w * ratio); return el; };
    const a = canvas(PX), b = canvas(MARKS);
    this.c = a.getContext("2d")!; this.m = b.getContext("2d")!;
    this.c.lineCap = this.m.lineCap = "round";
    this.ink = sheetTexture(a); this.marks = sheetTexture(b);
    this.laid = layDraft(f, h, this.draft, this.place);
    this.below = layLetter(f, h, [], 1, 0, new Map());
    this.keys();
  }

  /** Another matter: its first baseline, what is written below it already, and the paragraph as it stands, if it does. */
  start(y: number, below: Laid, now: Draft = blank, spare = 0): void {
    this.spare = spare; this.refused = false; this.undo.clear({ text: now.text, from: now.text.length, to: now.text.length });
    this.place = bodyAt(this.h, y); this.below = below; this.belowPicture = null;
    this.draft = now; this.laid = layDraft(this.f, this.h, now, this.place); this.toWrite = new Map(); this.open = false;
    this.field.value = now.text;
    this.drawAll(); this.mark();
  }
  /** What he wrote, in the shapes he wrote it in. */
  get written(): Draft { return this.draft; }
  /** Nothing of his on the sheet: it lies in the letter itself now. */
  wipe(): void { this.start(this.place.y, layLetter(this.f, this.h, [], 1, 0, new Map())); }

  get text(): string { return this.draft.text; }
  get active(): boolean { return this.open; }
  get writing(): boolean { return this.toWrite.size > 0; }
  /** How far down the sheet the caret is, in widths of it. */
  get caretY(): number { return this.laid.spots[this.focus]!.y; }
  /** For the trial's own checks: the line a place in the text is on, where it is on the sheet, and where the letter ends. */
  lineOf(o: number): number { return this.laid.spots[o]!.line; }
  spot(o: number): { x: number; y: number } { return this.laid.spots[o]!; }
  get bottom(): number { return this.foot(this.laid); }
  private get focus(): number { const t = this.field; return Math.min(this.laid.spots.length - 1, t.selectionDirection === "backward" ? t.selectionStart : t.selectionEnd); }
  private get anchor(): number { const t = this.field; return t.selectionDirection === "backward" ? t.selectionEnd : t.selectionStart; }

  /** A wording put on the sheet, in place of what is there, and the pen left at the end of it. */
  take(words: string): void {
    this.open = true;
    this.field.value = "";
    this.set(clean(this.f, words), 2.6, { ...blank, begun: this.draft.begun });
    this.field.value = this.draft.text; this.refused = false;
    this.select(this.draft.text.length); this.undo.change(this.state);
    this.field.focus({ preventScroll: true });
  }
  private get state(): State { return { text: this.draft.text, from: this.field.selectionStart, to: this.field.selectionEnd }; }
  /** Back to how it was before the last thing done to it, or on again. */
  private step(s: State | null): void {
    if (!s) return;
    this.set(s.text, 0.2, this.draft, true); this.refused = false;
    this.field.value = s.text; this.field.setSelectionRange(s.from, s.to); this.since = 0;
    this.say.changed(s.text);
  }
  /** Lines yet to be had on the sheet. */
  get room(): number { return Math.floor((this.ratio - 0.03 - this.foot(this.laid)) / this.laid.line); }
  shut(): void { this.open = false; this.field.blur(); this.mark(); }
  again(): void { this.open = true; this.field.focus({ preventScroll: true }); this.select(this.field.value.length); }

  /** The words are now these, and the pen is to have caught up in `within` seconds. */
  private set(text: string, within: number, from = this.draft, always = false): boolean {
    const t0 = performance.now(), was = new Map(from.words.map((w) => [w.seed, w]));
    const draft = retype(this.f, this.h, from, text), laid = layDraft(this.f, this.h, draft, this.place);
    if (!always && this.foot(laid) > this.ratio - 0.03 && text.length > this.draft.text.length) return false;
    const next = new Map<Word, number>();
    for (const w of draft.words) {
      const old = was.get(w.seed);
      if (old === w) { if (this.toWrite.has(w)) next.set(w, this.toWrite.get(w)!); continue; }
      if (!old) { next.set(w, 0); continue; }
      // The letters it had are there already. What was taken out of it needs no pen.
      if (w.text.length < old.text.length) continue;
      let k = 0;
      while (k < old.text.length && old.text[k] === w.text[k]) k++;
      const had = k ? write(this.f, this.h, w.text.slice(0, k), { left: 0, right: 1e9, y: 0 }, w.seed * 7919 + 13, 0, w.since).strokes.at(-1)?.at(-1)?.t ?? 0 : 0;
      next.set(w, Math.min(had, this.toWrite.get(old) ?? Infinity));
    }
    this.draft = draft; this.laid = laid; this.toWrite = this.atOnce ? new Map() : next; this.since = 0;
    let left = 0;
    for (const w of laid.words) if (this.toWrite.has(w.word)) left += w.written.seconds - this.toWrite.get(w.word)!;
    this.pace = Math.max(1.5, left / within);
    this.drawAll();
    this.took = performance.now() - t0;
    return true;
  }

  /** Where the last of the letter comes to. */
  private foot(l: LaidDraft): number { return this.spare + this.belowAt(l) + (this.below.parts.length ? this.below.end - 0.6 * this.laid.line : -0.6 * this.laid.line); }
  private belowAt(l: LaidDraft): number { return this.draftless(l) ? this.place.y : l.end + 0.008; }
  private draftless(l: LaidDraft): boolean { return !l.words.length && !this.open; }

  // ---------------------------------------------------------------- the drawing

  private drawAll(): void {
    const { c } = this;
    c.clearRect(0, 0, PX, PX * this.ratio);
    for (const w of this.laid.words) {
      const t = this.toWrite.get(w.word);
      if (t === undefined) this.stamp(w); else this.strokes(w, -1, t);
    }
    if (this.below.parts.length) {
      const up = this.h.size * 1.6;
      if (!this.belowPicture) {
        this.belowPicture = new OffscreenCanvas(PX, Math.ceil((this.below.end + 2 * up) * PX));
        const b = this.belowPicture.getContext("2d")!;
        b.lineCap = "round";
        for (const p of this.below.parts) for (const s of p.strokes) for (let i = 1; i < s.length; i++) touch(b, PX, this.h, s[i - 1]!, s[i]!, 0, up);
      }
      c.drawImage(this.belowPicture, 0, Math.round((this.belowAt(this.laid) - up) * PX));
    }
    this.ink.needsUpdate = true;
  }

  private readonly pictures = new WeakMap<Word, { el: OffscreenCanvas; x: number; y: number }>();
  /** A word written whole, drawn once and then only put in its place. */
  private stamp(w: LaidWord): void {
    let p = this.pictures.get(w.word);
    if (!p) {
      const dots = w.written.strokes.flat(), edge = 6;
      if (!dots.length) return;
      const span = (g: (d: Dot) => number) => [Math.min(...dots.map(g)), Math.max(...dots.map(g))] as const;
      const [x0, x1] = span((d) => d.x), [y0, y1] = span((d) => d.y), x = Math.floor(x0 * PX) - edge, y = Math.floor(y0 * PX) - edge;
      p = { el: new OffscreenCanvas(Math.ceil(x1 * PX) + edge - x, Math.ceil(y1 * PX) + edge - y), x, y };
      const b = p.el.getContext("2d")!;
      b.lineCap = "round";
      for (const s of w.written.strokes) for (let i = 1; i < s.length; i++) touch(b, PX, this.h, s[i - 1]!, s[i]!, -x / PX, -y / PX);
      this.pictures.set(w.word, p);
    }
    this.c.drawImage(p.el, Math.round((w.x - w.written.at[0]!) * PX) + p.x, Math.round(w.y * PX) + p.y);
  }

  /** What the pen does of a word between two of its moments; says where the nib is. */
  private strokes(w: LaidWord, from: number, to: number): { down: boolean } {
    const x = Math.round((w.x - w.written.at[0]!) * PX) / PX, y = Math.round(w.y * PX) / PX;
    let down = false;
    for (const s of w.written.strokes) {
      if (s[0]!.t > to) break;
      if (s.at(-1)!.t <= from) continue;
      for (let i = 1; i < s.length && s[i]!.t <= to; i++) if (s[i]!.t > from) { touch(this.c, PX, this.h, s[i - 1]!, s[i]!, x, y); down = true; }
    }
    return { down };
  }

  /** The pen goes on by `dt` seconds, and the caret is drawn. Says whether the nib is on the paper. */
  tick(dt: number): boolean {
    let time = dt * this.pace, down = false;
    for (const w of this.laid.words) {
      if (time <= 0) break;
      const at = this.toWrite.get(w.word);
      if (at === undefined) continue;
      const to = Math.min(w.written.seconds, at + time);
      time -= to - at;
      down = this.strokes(w, at || -1, to).down || down;
      if (to >= w.written.seconds) this.toWrite.delete(w.word); else this.toWrite.set(w.word, to);
      this.ink.needsUpdate = true;
    }
    this.since += dt;
    this.mark();
    return down;
  }

  private mark(): void {
    const { m } = this, a = Math.min(this.field.selectionStart, this.laid.spots.length - 1), b = Math.min(this.field.selectionEnd, this.laid.spots.length - 1), here = document.activeElement === this.field;
    // It stands still while he is writing, and then comes and goes a little less than once a second.
    const lit = this.open && !this.writing && (!here || this.since % 1.1 < 0.65), key = `${this.open} ${a} ${b} ${lit} ${here} ${this.laid.end} ${this.draft.text.length}`;
    if (key === this.lastMarks) return;
    this.lastMarks = key;
    m.clearRect(0, 0, MARKS, MARKS * this.ratio);
    const { spots, size } = this.laid;
    if (this.open && b > a) {
      m.fillStyle = `rgba(196, 150, 84, ${here ? 0.62 : 0.3})`;
      for (let l = spots[a]!.line; l <= spots[b]!.line; l++) {
        const on = spots.slice(a, b + 1).filter((s) => s.line === l), x0 = on[0]!.x, x1 = on.at(-1)!.x + (l < spots[b]!.line ? this.h.space * size : 0);
        m.fillRect(x0 * MARKS, (on[0]!.y - size * 0.72) * MARKS, Math.max(2, (x1 - x0) * MARKS), size * 1.0 * MARKS);
      }
    } else if (lit) {
      const s = spots[this.focus]!, lean = 0.22 * size;
      m.strokeStyle = here ? "rgba(96, 22, 8, .92)" : "rgba(96, 22, 8, .35)"; m.lineWidth = 0.0030 * MARKS;
      // A little clear of the letter before it, and further from the last, where there is nothing after it to touch.
      const x = s.x + (this.focus === spots.length - 1 ? 0.16 : 0.02) * size;
      m.beginPath(); m.moveTo((x - lean * 0.35) * MARKS, (s.y + size * 0.26) * MARKS); m.lineTo((x + lean) * MARKS, (s.y - size * 0.72) * MARKS); m.stroke();
    }
    this.marks.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the keys and the pointer

  private select(focus: number, anchor = focus): void {
    this.field.setSelectionRange(Math.min(focus, anchor), Math.max(focus, anchor), focus < anchor ? "backward" : "forward");
    this.since = 0;
  }

  private keys(): void {
    const t = this.field;
    t.id = "field"; t.spellcheck = false; t.autocomplete = "off"; t.setAttribute("autocapitalize", "off");
    t.addEventListener("beforeinput", (e) => { if (/^history/.test(e.inputType)) { e.preventDefault(); this.step(e.inputType === "historyRedo" ? this.undo.redo() : this.undo.undo()); } else this.undo.moved(t.selectionStart, t.selectionEnd); });
    t.addEventListener("input", (e) => {
      const at = t.selectionStart, typed = t.value, text = (e as InputEvent).isComposing ? typed : clean(this.f, typed), was = this.draft.text;
      this.goal = null;
      if (text.length < was.length) this.refused = false;
      if (!this.refused && this.set(text, 0.16)) {
        if (text !== typed) { t.value = text; this.select(clean(this.f, typed.slice(0, at)).length); }
        this.undo.change(this.state);
        this.say.changed(text);
        return;
      }
      // No room for it: the sheet stays as it was, and takes no odd letters after it that would have gone in.
      this.refused = true;
      const more = typed.length - was.length;
      t.value = was;
      this.select(Math.max(0, Math.min(was.length, at - more)));
      this.say.full();
    });
    t.addEventListener("keydown", (e) => {
      const across = this.goal;
      this.goal = null; this.since = 0;
      if (e.key === "Enter") { e.preventDefault(); if (!e.isComposing) this.say.done(); return; }
      if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) { e.preventDefault(); this.step(/y/i.test(e.key) || e.shiftKey ? this.undo.redo() : this.undo.undo()); return; }
      if (/^(Arrow|Home|End|Page)/.test(e.key)) this.refused = false;
      const by = { ArrowUp: -1, ArrowDown: 1 }[e.key], here = this.laid.spots[this.focus]!, whole = e.ctrlKey || e.metaKey;
      let to: number;
      if (by) { this.goal = across ?? here.x; to = whole ? (by < 0 ? 0 : t.value.length) : moved(this.laid, this.focus, by, this.goal); }
      else if (!whole && (e.key === "Home" || e.key === "End")) {
        const on = this.laid.spots.map((s, i) => [s, i] as const).filter(([s]) => s.line === here.line);
        to = (e.key === "Home" ? on[0] : on.at(-1))![1];
      } else return;
      e.preventDefault();
      this.select(to, e.shiftKey ? this.anchor : to);
    });
  }

  private pressed: number | null = null;
  /** The sheet pointed at, in widths of it. */
  press(x: number, y: number, times: number, more: boolean): void {
    const o = offsetAt(this.laid, x, y), s = this.field.value;
    this.goal = null; this.refused = false;
    this.field.focus({ preventScroll: true });
    if (times >= 3) this.select(s.length, 0);
    else if (times === 2) { let a = o, b = o; while (a > 0 && s[a - 1] !== " ") a--; while (b < s.length && s[b] !== " ") b++; this.select(b, a); }
    else { this.pressed = more ? this.anchor : o; this.select(o, this.pressed); }
  }
  drag(x: number, y: number): void { if (this.pressed !== null) this.select(offsetAt(this.laid, x, y), this.pressed); }
  release(): void { this.pressed = null; }
}
