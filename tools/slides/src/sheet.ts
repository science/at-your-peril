/**
 * A sheet of paper being written on (tools/slides): the scene's own pen and editor (tools/scene/src), drawn on canvases that the stage
 * lays into the photograph of the paper. What is written stays in the shapes it was written in, while more is added or some of it is changed.
 */
import surgeonFont from "../../scene/fonts/Invite.json" with { type: "json" };
import admiralFont from "../../scene/fonts/Society.json" with { type: "json" };
import captainFont from "../../scene/fonts/HersheyScript.json" with { type: "json" };
import clerkFont from "../../scene/fonts/DecorousScript.json" with { type: "json" };
import { blank, clean, retype, type Draft } from "../../scene/src/draft.ts";
import { Editing } from "../../scene/src/edit.ts";
import { HANDS, layLetter, layOut, onward, sides, type Laid, type Part, type Penman } from "../../scene/src/hands.ts";
import { touch } from "../../scene/src/ink.ts";
import { write, type Dot, type StrokeFont } from "../../scene/src/pen.ts";
import { onto, quadToUnit } from "./quad.ts";
import type { Papers } from "./stage.ts";
import { evened } from "./turning.ts";

export type Who = "captain" | "clerk" | "admiral" | "cover";
const PX = 2048;

/**
 * These fonts give an apostrophe the width of a letter, and it stands off from its neighbours: it is let in between them by so much before
 * and after. And their hyphen is a hairline that is lost between two letters: it is drawn here, there and back, `high` above the line, and `back` nearer to the letter before it, with the next let in `close` after it.
 */
function taught(f: unknown, before: number, after: number, high: number, back = 0, close = 0): StrokeFont {
  const font = f as StrokeFont, [wide, ...strokes] = font.glyphs["'"]!, dash = font.glyphs["-"]!;
  // The pen writes a hyphen as so much of a dash (pen.ts), and this is made up beforehand.
  const h = (x: number) => (x - back) / 0.42;
  return { ...font, glyphs: { ...font.glyphs, "—": dash, "–": dash, "-": [h(360 - back / 3 - close), [h(70), high, h(180), high + 14, h(300), high + 8], [h(300), high - 8, h(180), high - 4, h(70), high - 16], [h(75), high - 30, h(180), high - 22, h(290), high - 26]],
    "'": [wide - before - after, ...strokes.map((s) => s.map((v, i) => (i % 2 ? v : v - before)))] } };
}
const CAPTAIN = taught(captainFont, 70, 50, 250), CLERK = taught(clerkFont, 0, 0, 235, 0, 80), ADMIRAL = taught(admiralFont, 175, 130, 175, 90);

const MEN: Record<Who, { font: StrokeFont; hand: Penman; top: number; seed: number }> = {
  // Of a size that the whole of any of the days goes on the sheet in the longest of the clerk's wordings: it is not changed after.
  captain: { font: CAPTAIN, hand: { ...HANDS.captain, size: 0.032, leading: 1.03, left: 0.075, right: 0.945 }, top: 0.07, seed: 3 },
  // A copying clerk's round hand: as even as a man can make it, and the ink never let run dry.
  clerk: { font: CLERK, hand: { ...HANDS.captain, font: "DecorousScript", size: 0.036, leading: 1.08, slant: 0, stretch: 0.94, loose: 0.16, hair: 0.04, full: 0.075, pale: 0.2, left: 0.085, right: 0.94 }, top: 0.075, seed: 5 },
  admiral: { font: ADMIRAL, hand: { ...HANDS.admiral, size: 0.05, left: 0.085, right: 0.94 }, top: 0.105, seed: 8 },
  cover: { font: CAPTAIN, hand: { ...HANDS.captain, size: 0.055, leading: 2, left: 0.12, right: 0.93, speed: 9 }, top: 0.2, seed: 11 },
};
/** What of the sheet's foot is left bare. */
const FOOT = 0.03;
/** The lines kept for each matter that he has not come to yet: what one commonly takes. If it should take more, the hand can still come down for it. */
const EACH = 2;
/** His name under the clerk's copy, which he writes himself. */
const SIGNS: Penman = { ...MEN.captain.hand, size: 0.036, speed: 7 };
const signed = (words: string, y: number): Laid => layLetter(CAPTAIN, SIGNS, [{ kind: "sign", words }], 6, y, new Map());

/** How small he will write, in parts of his own size, by steps: once is enough for nearly anything. And below that, only if he will have it so. */
const SMALLER = [1, 0.84, 0.7], SMALLEST = [0.58, 0.48, 0.4];
/**
 * The size of his hand that lets these `words` go on the sheet between what is above and what is below them, with room kept for `more` matters that he
 * has not come to: never larger than it is now. Null, if there is no room for them however small; unless they must stand (`must`).
 */
export function handFor(above: readonly Part[], words: string, below: readonly Part[], more: number, ratio: number, now = MEN.captain.hand.size, must = false): number | null {
  const { font, hand, top } = MEN.captain, all: Part[] = [...above, { kind: "body", words: clean(font, words) }, ...below];
  const sizes = [...SMALLER, ...(must ? SMALLEST : [])].map((m) => m * hand.size).filter((z) => z < now - 1e-6);
  for (const size of [now, ...sizes]) {
    let y = top;
    for (const p of all) y = layLetter(font, { ...hand, size }, [p], 1, y, new Map()).end;
    if (y - 0.5 * size + more * EACH * hand.leading * size <= ratio - FOOT) return size;
  }
  return must ? Math.min(now, SMALLEST.at(-1)! * hand.size) : null;
}

/** The largest the clerk's hand may be, down from its own size, that the whole of it goes on the sheet. */
function fitted(who: Who, parts: readonly Part[], ratio: number): Penman {
  // Room for his name.
  if (who === "clerk") ratio -= signed("James", 0).end;
  const { font, hand, top, seed } = MEN[who];
  for (let size = hand.size; ; size *= 0.97) { const h = { ...hand, size }; if (size < hand.size * 0.35 || layOut(font, h, parts, seed, top).end - 0.5 * size < ratio - FOOT) return h; }
}

/** His letter by the sides of his paper, in his hand at its own size. */
export function sidesOf(who: Who, parts: readonly Part[], ratio: number): Part[][] {
  const { font, hand, top, seed } = MEN[who], room = ratio - FOOT + 0.5 * hand.size;
  return evened(sides(font, hand, parts, room, seed, top), (ps) => layOut(font, hand, ps, seed, top).end, room);
}

const canvas = (ratio: number) => { const el = document.createElement("canvas"); el.width = PX; el.height = Math.round(PX * ratio); const c = el.getContext("2d")!; c.lineCap = "round"; return { el, c }; };
const same = (a: Part, b: Part) => a.kind === b.kind && a.words === b.words;

export interface Says { changed(text: string): void; done(): void; key(e: KeyboardEvent): void }

export class Sheet {
  readonly papers: Papers;
  private readonly c: CanvasRenderingContext2D;
  private parts: Part[] = [];
  private queue: Dot[][] = [];
  private s = 0;
  private i = 1;
  private t = 0;
  private pace = 1;
  private hand: Penman;
  /** Whose pen is writing, and where the last of the letter comes to. */
  private nib: Penman;
  private foot = 0;
  private freshAt = -1;
  private marksAt = -1;
  private pen: Editing | null = null;
  private says: Says | null = null;
  /** The part of the letter that is being written: its place among the others, and those of them that are on the sheet. */
  private at: { above: Part[]; below: Part[]; more: number } | null = null;
  /** The paragraphs he wrote, in the shapes he wrote them in, by their words. */
  private readonly kept = new Map<string, Draft>();

  /** `ratio`: its height over its width. */
  constructor(readonly who: Who, private readonly ratio: number) {
    const { el, c } = canvas(ratio);
    this.c = c; this.nib = this.hand = MEN[who].hand;
    this.papers = { ink: el, fresh: null, marks: null, changed: { ink: true, fresh: true, marks: true } };
  }

  /** The letter laid out. His own is laid paragraph by paragraph, each with dice of its own: one that is changed alters none of the others. */
  private lay(parts: readonly Part[], top = MEN[this.who].top): Laid {
    const { font, seed } = MEN[this.who];
    if (this.who !== "captain") return layOut(font, this.hand, parts, seed, top);
    const out: Laid = { parts: [], end: top, seconds: 0 };
    for (const p of parts) {
      const own = { head: 3, salute: 4, body: 7 + [...p.words].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 0), close: 5, sign: 6 }[p.kind], l = layLetter(font, this.hand, [p], own, out.end, this.kept);
      out.parts.push(...l.parts); out.end = l.end;
    }
    return out;
  }

  /** What is on it now, and what is to be written: in so many seconds, or at once. What lies on it already lies there still. */
  put(parts: readonly Part[], within: number): void {
    this.away();
    if (this.who === "clerk") this.hand = fitted(this.who, parts, this.ratio);
    const run = this.parts.every((p, i) => parts[i] && same(p, parts[i])), old = parts.map((p, i) => (this.who === "captain" ? this.parts.some((q) => same(p, q)) : run && i < this.parts.length));
    const { laid, there } = onward(this.lay(parts), old);
    this.nib = this.hand; this.foot = laid.end;
    this.c.clearRect(0, 0, PX, this.papers.ink.height);
    for (const p of laid.parts.slice(0, there)) for (const st of p.strokes) for (let i = 1; i < st.length; i++) touch(this.c, PX, this.hand, st[i - 1]!, st[i]!);
    this.parts = [...parts]; this.queue = laid.parts.slice(there).flatMap((p) => p.strokes); this.s = 0; this.i = 1;
    this.t = -0.2; this.pace = Math.max(1, laid.seconds / Math.max(0.01, within));
    this.papers.changed.ink = true;
    if (!within) this.run(1e9);
  }

  /** He puts his name to what somebody else has written, stroke by stroke; or it is there. */
  sign(words: string, now = false): void {
    this.queue = signed(words, this.foot).parts.flatMap((p) => p.strokes); this.s = 0; this.i = 1; this.t = -0.5; this.pace = 1; this.nib = SIGNS;
    if (now) this.run(1e9);
  }

  get blank(): boolean { return !this.parts.length; }
  get writing(): boolean { return this.s < this.queue.length || !!this.at && !!this.pen?.writing; }
  /** The part he is at, for the keys: null when nothing on the sheet is open to be written. */
  get open(): Editing | null { return this.at && this.pen; }
  get text(): string { return this.open?.text.trim() ?? ""; }
  finish(): void { this.run(1e9); if (this.at) this.pen?.tick(1e6); }
  /** What a pen can write of these words. */
  clean(words: string): string { return clean(MEN[this.who].font, words); }

  private run(dt: number): void {
    if (this.s >= this.queue.length) return;
    this.t += dt * this.pace;
    for (; this.s < this.queue.length; this.s++, this.i = 1) {
      const st = this.queue[this.s]!;
      if (st[0]!.t > this.t) return;
      for (; this.i < st.length && st[this.i]!.t <= this.t; this.i++) touch(this.c, PX, this.nib, st[this.i - 1]!, st[this.i]!);
      this.papers.changed.ink = true;
      if (this.i < st.length) return;
    }
  }

  tick(dt: number): void {
    this.run(dt);
    const e = this.pen;
    if (!e) return;
    if (this.at) e.tick(dt);
    if (e.ink.version !== this.freshAt) { this.freshAt = e.ink.version; this.papers.changed.fresh = true; }
    if (e.marks.version !== this.marksAt) { this.marksAt = e.marks.version; this.papers.changed.marks = true; }
  }

  /** One paragraph to be written, at its place among the others, or to be changed (`now`, its words). Room is kept for `more` matters that he has not come to. */
  ask(parts: readonly Part[], at: number, now: string | undefined, more: number, says: Says): void {
    this.says = says;
    this.begin(parts.slice(0, at), parts.slice(at), more, now === undefined ? blank : this.kept.get(now) ?? this.drafted(now));
  }
  private drafted(words: string): Draft { return retype(MEN[this.who].font, this.hand, blank, this.clean(words)); }
  private begin(above: Part[], below: Part[], more: number, was: Draft): void {
    this.put(above, 0);
    if (!this.pen) {
      this.pen = new Editing(MEN[this.who].font, this.hand, this.ratio, { changed: (t) => this.says?.changed(t), full: () => {}, done: () => this.says?.done() });
      this.pen.field.setAttribute("aria-label", "This part of your letter");
      this.pen.field.addEventListener("keydown", (e) => this.says?.key(e));
      document.body.append(this.pen.field);
      this.papers.fresh = this.pen.ink.image as HTMLCanvasElement; this.papers.marks = this.pen.marks.image as HTMLCanvasElement;
    }
    this.at = { above, below, more };
    // The pen never stops him for want of room (the last figure): it is seen to when he has done.
    this.pen.start(this.lay(above).end, this.lay(below, 0), was, -99);
  }

  get size(): number { return this.hand.size; }
  /** The size that all of it would go on the sheet in, with what he has written here; null, if there is none. */
  needs(must = false): number | null { return this.at && handFor(this.at.above, this.text, this.at.below, this.at.more, this.ratio, this.hand.size, must); }
  /** He has written down to the foot of the paper. */
  get low(): boolean { const e = this.open; return !!e && e.spot(e.text.length).y > this.ratio - FOOT; }
  /** The size that lets him write on where he is, whatever is to come after. */
  onwards(): number { return handFor(this.at!.above, `${this.text} ${"and so on ".repeat(20)}`, [], 0, this.ratio, this.hand.size, true)!; }
  /** The whole of the letter in a smaller hand, with the paragraph he is at as open as it was. */
  smaller(size: number): void {
    const e = this.open;
    if (!e || !this.at || size >= this.hand.size) return;
    const { above, below, more } = this.at, words = e.text, active = e.active, { selectionStart: a, selectionEnd: b } = e.field;
    this.at = null; this.pen = null; this.parts = []; this.freshAt = this.marksAt = -1; e.field.remove();
    this.hand = { ...this.hand, size }; this.kept.clear();
    this.begin(above, below, more, this.drafted(words));
    if (active) { this.pen!.again(); this.pen!.field.setSelectionRange(a, b); }
  }

  /** What was written becomes part of the letter, known by the words it comes back in; or nothing of it does. */
  settle(words: string | null): void {
    if (!this.at || !this.pen) return;
    const { above, below } = this.at, part: Part[] = words ? [{ kind: "body", words }] : [];
    this.pen.tick(1e6);
    if (words) this.kept.set(words, this.pen.written);
    this.parts = [...above, ...part, ...below];
    this.put(this.parts, 0);
  }
  private away(): void { if (!this.at) return; this.at = null; this.pen!.shut(); this.pen!.wipe(); }
}

/**
 * The surgeon's list where it lies on the cabin's table, written on already: `lines` as the game gives them, the first two its heading and the last his
 * name. `quad` is the paper's place in the picture, and `hides` whatever lies on it there, a circle in heights of the picture.
 */
export function slip(lines: readonly string[], quad: [number, number][], aspect: number, hides?: { x: number; y: number; r: number }): Papers {
  const ratio = 1.05, { el, c } = canvas(ratio), font = taught(surgeonFont, 0, 0, 235), hand: Penman = { ...HANDS.surgeon, size: 0.072, hair: 0.05, full: 0.11, pale: 0.25 };
  let y = 0.17;
  for (const [i, l] of lines.entries()) {
    const last = i === lines.length - 1;
    if (last) y += 0.06;
    const w = write(font, hand, l, { left: i > 1 && !last ? 0.22 : 0.07, right: 0.93, y, align: i < 2 ? "centre" : last ? "right" : "left" }, 40 + i);
    for (const st of w.strokes) for (let k = 1; k < st.length; k++) touch(c, PX, hand, st[k - 1]!, st[k]!);
    y = w.y + (i === 1 ? 0.045 : 0);
  }
  if (hides) {
    const m = quadToUnit(quad);
    c.globalCompositeOperation = "destination-out"; c.beginPath();
    for (let a = 0; a < 40; a++) { const t = (a * Math.PI) / 20, [u, v] = onto(m, hides.x + (hides.r * Math.cos(t)) / aspect, hides.y + hides.r * Math.sin(t)); if (a) c.lineTo(u * PX, v * PX * ratio); else c.moveTo(u * PX, v * PX * ratio); }
    c.fill();
  }
  return { ink: el, fresh: null, marks: null, changed: { ink: true, fresh: true, marks: true } };
}
