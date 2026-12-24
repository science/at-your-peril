/**
 * The letter in the captain's own hand on the painted paper, all of it there at once, to be read over and changed (the user, 2026-12-24); the clerk's fair copy of it, and the
 * admiral's answer. Nobody is seen to write it, and no pen is heard. A paragraph is changed on the paper by keyboard and pointer, with the editor of the old desk (../edit.ts).
 * What is written goes into the painting itself (../album.ts), so that it lies on the paper however the painting is moved.
 */
import * as THREE from "three";
import admiralFont from "../../fonts/Society.json";
import captainFont from "../../fonts/HersheyScript.json";
import clerkFont from "../../fonts/DecorousScript.json";
import type { Album, Written } from "../album.ts";
import { blank, clean, retype, type Draft } from "../draft.ts";
import { Editing } from "../edit.ts";
import { HANDS, layLetter, layOut, sides, type Laid, type Part, type Penman } from "../hands.ts";
import { Ink } from "../ink.ts";
import type { StrokeFont } from "../pen.ts";
import { CORNERS, put, RATIO, toPainting, turned } from "./sheet.ts";

/** A paragraph of the letter; `mend`: the choice that goes back to it. */
export type Paragraph = Part & { mend?: number };
const FONTS = { captain: captainFont, clerk: clerkFont, admiral: admiralFont } as unknown as Record<"captain" | "clerk" | "admiral", StrokeFont>;
/** The first baseline, and what is kept clear at the foot, in widths of the sheet. */
const TOP = 0.10, FOOT = 0.05, SMALLEST = 0.024, GLOW = 512;
/** The admiral writes clear of his broken seal. */
const ADMIRAL: Penman = { ...HANDS.admiral, size: 0.054, right: 0.905 };
const NOTHING = new THREE.DataTexture(new Uint8Array(4), 1, 1); NOTHING.needsUpdate = true;

export class Paper {
  private readonly ink = new Ink(2048, RATIO);
  private readonly glow = document.createElement("canvas");
  private readonly glowing: THREE.CanvasTexture;
  private editing: Editing | null = null;
  private kept = new Map<string, Draft>();
  private man: Penman = HANDS.captain;
  /** Each paragraph that may be gone back to, from its top to its foot. */
  private lies: { mend: number; from: number; to: number }[] = [];
  private under: number | null = null;
  private pages: Part[][] = [];
  private last = 0;
  /** What is being changed: the whole sheet, and which of it. */
  private at: { parts: Paragraph[]; i: number } | null = null;
  constructor(private readonly album: Album, room: HTMLElement, private readonly on: { pick(mend: number): void; changed(text: string): void; full(): void; done(): void }) {
    this.glow.width = GLOW; this.glow.height = GLOW * RATIO; this.glowing = new THREE.CanvasTexture(this.glow); this.glowing.flipY = false; this.glowing.premultiplyAlpha = false;
    // Before the painting takes hold of it to be drawn along (../album.ts).
    const over = (e: Event) => e.target instanceof Node && room.contains(e.target);
    addEventListener("pointerdown", (e) => { const p = over(e) && e.button === 0 ? this.place(e) : null; if (!p || !this.changing || !this.inHand(p.y)) return; e.preventDefault(); this.editing!.press(p.x, p.y, e.detail || 1, e.shiftKey); }, true);
    addEventListener("mousedown", (e) => { const p = over(e) ? this.place(e) : null; if (p && this.changing) { e.preventDefault(); if (e.detail > 1 && this.inHand(p.y)) this.editing!.press(p.x, p.y, e.detail, e.shiftKey); } }, true);
    addEventListener("pointermove", (e) => {
      const p = over(e) ? this.place(e) : null; if (this.changing) { if (e.buttons & 1 && p) this.editing!.drag(p.x, p.y); document.body.classList.toggle("writes", !!p && this.inHand(p.y)); return; }
      this.light(p && !album.hauling ? this.lies.find((l) => p.y >= l.from && p.y <= l.to)?.mend ?? null : null);
    });
    addEventListener("pointerup", () => this.editing?.release());
    room.addEventListener("click", () => { if (this.under !== null && !this.changing && this.up) on.pick(this.under); });
    const tick = (ms: number) => { const dt = Math.min(0.1, (ms - this.last) / 1000); this.last = ms; if (this.changing && this.up) { this.editing!.tick(dt); this.album.redraw(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  }

  get up(): boolean { return (this.album.showing ?? "") in CORNERS; }
  get changing(): boolean { return !!this.at; }
  get text(): string { return this.editing?.text.trim() ?? ""; }
  /** What lies on the sheet, for the album: his ink, what he is changing, and what is marked. */
  get written(): Written { return { layers: [this.ink.texture, this.editing && this.at ? this.editing.ink : NOTHING, this.editing && this.at ? this.editing.marks : this.glowing], onto: (name) => turned(toPainting(CORNERS[name]!)) }; }

  /** Where the pointer is on the sheet, in widths of it. */
  private place(e: MouseEvent): { x: number; y: number } | null {
    const p = this.up ? this.album.inPicture(e.clientX, e.clientY) : null; if (!p) return null;
    const s = put(turned(toPainting(CORNERS[this.album.showing!]!)), p); return s.x > 0 && s.x < 1 && s.y > 0 && s.y < 1 ? { x: s.x, y: s.y * RATIO } : null;
  }
  private inHand(y: number): boolean { return !!this.editing && y > this.begins - this.man.size * 1.1 && y < this.editing.bottom + this.man.size; }
  private begins = 0;
  /** The paragraph as it was when he came back to it, as his own hand has it. */
  first = "";
  private light(mend: number | null): void {
    if (mend === this.under) return; this.under = mend; const c = this.glow.getContext("2d")!, l = this.lies.find((x) => x.mend === mend); c.clearRect(0, 0, GLOW, GLOW * RATIO); document.body.classList.toggle("mends", !!l);
    if (l) { c.fillStyle = "rgba(196, 140, 66, .30)"; c.fillRect((this.man.left - 0.02) * GLOW, l.from * GLOW, (this.man.right - this.man.left + 0.04) * GLOW, (l.to - l.from) * GLOW); } this.glowing.needsUpdate = true; this.album.redraw();
  }

  // ---------------------------------------------------------------- what is written

  /** So small a hand that all of it goes on the sheet, with `spare` lines over. */
  private sized(font: StrokeFont, man: Penman, parts: readonly Part[], spare = 0): Penman {
    let h = man; const deep = () => layLetter(font, h, parts, 3, TOP, new Map()).end + spare * h.leading * h.size; while (deep() > RATIO - FOOT && h.size > SMALLEST) h = { ...h, size: h.size * 0.96 }; return h;
  }
  /** The letter as it stands, in his own hand. */
  letter(parts: readonly Paragraph[]): void {
    this.shut(); const man = this.sized(FONTS.captain, HANDS.captain, parts); if (man.size !== this.man.size) { this.man = man; this.kept = new Map(); }
    const l = layLetter(FONTS.captain, this.man, parts, 3, TOP, this.kept); this.draw(l, this.man); this.marked(l, parts);
  }
  private marked(l: Laid, parts: readonly Paragraph[]): void { const pad = 0.42 * this.man.size; this.lies = l.parts.flatMap((w, i) => { const m = parts[i]!.mend, ys = w.strokes.flat().map((d) => d.y); return m && ys.length ? [{ mend: m, from: Math.min(...ys) - pad, to: Math.max(...ys) + pad }] : []; }); }
  private draw(l: Laid, man: Penman): void { this.ink.begin(l, l.parts.length, man); this.album.redraw(); }

  /** The clerk's copy of it; and, when he has signed it, his own name at the foot. */
  fair(parts: readonly Part[], signed: boolean): void {
    this.shut(); this.lies = []; const all = parts.filter((p) => p.kind !== "sign"), man = this.sized(FONTS.clerk, HANDS.clerk, parts), l = layLetter(FONTS.clerk, man, all, 5, TOP, new Map()); this.draw(l, man); if (!signed) return;
    const own = layOut(FONTS.captain, HANDS.captain, parts.filter((p) => p.kind === "sign"), 3, l.end); for (const p of own.parts) this.ink.over(p.strokes, HANDS.captain); this.album.redraw();
  }
  /** The admiral's answer, by the sides of its paper: how many there are. */
  answer(parts: readonly Part[]): number { this.shut(); this.lies = []; this.pages = sides(FONTS.admiral, ADMIRAL, parts, RATIO - FOOT, 8, 0.12); this.side(0); return this.pages.length; }
  side(n: number): void { this.draw(layOut(FONTS.admiral, ADMIRAL, this.pages[n]!, 8 + n, 0.12), ADMIRAL); }

  // ---------------------------------------------------------------- changing it

  /** He goes back to a paragraph: it lies among the rest as it was, and may be changed there. `parts` has it, at `i`. */
  change(parts: readonly Paragraph[], i: number, caret: number | null = null): void {
    if (caret === null) this.first = clean(FONTS.captain, parts[i]!.words).replace(/\s+/g, " ").trim();
    const man = this.sized(FONTS.captain, HANDS.captain, parts, 3); if (man.size !== this.man.size) { this.man = man; this.kept = new Map(); }
    const lay = (ps: readonly Part[], top: number, seed: number) => layLetter(FONTS.captain, this.man, ps, seed, top, this.kept), above = lay(parts.slice(0, i), TOP, 3), below = lay(parts.slice(i + 1), 0, 17), now = clean(FONTS.captain, parts[i]!.words);
    this.editing?.field.remove(); const e = (this.editing = new Editing(FONTS.captain, this.man, RATIO, { changed: (t) => this.changed(t), full: () => this.on.full(), done: () => this.on.done() }, true)); document.body.append(e.field);
    this.light(null); this.draw(above, this.man); this.begins = above.end; this.at = { parts: [...parts], i }; this.lies = [];
    e.start(above.end, below, retype(FONTS.captain, this.man, blank, now)); e.again(); if (caret !== null) e.field.setSelectionRange(caret, caret); this.album.write(this.written);
  }
  private changed(text: string): void {
    // Before the sheet is full the whole of it is written a little smaller.
    if (this.at && this.editing!.room < 1 && this.man.size > SMALLEST) { const { parts, i } = this.at, caret = this.editing!.field.selectionEnd; this.change(parts.map((p, k) => (k === i ? { ...p, words: text } : p)), i, caret); }
    this.on.changed(text);
  }
  again(): void { this.editing?.again(); }
  /** What was changed is let be: it lies in the letter with the rest. */
  shut(): void { if (this.at) { this.editing!.shut(); this.at = null; document.body.classList.remove("writes"); } this.light(null); }
}
