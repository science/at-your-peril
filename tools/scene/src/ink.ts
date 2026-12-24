/** Ink drawn on a sheet as it is written, from the pen's points (pen.ts), and where the nib is just now. */
import * as THREE from "three";
import type { Laid, Penman } from "./hands.ts";
import type { Dot } from "./pen.ts";

type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Man = Pick<Penman, "ink" | "pale">;

/** One short piece of a stroke, `k` points to the sheet's width, from `x`, `y`. */
export function touch(c: Brush, k: number, man: Man, a: Dot, b: Dot, x = 0, y = 0): void {
  // Paler where the pen runs dry, as a colour and not as a transparency, or every joint of the line would show.
  c.strokeStyle = `rgb(${man.ink.map((v) => Math.round(255 * (v + (1 - v) * man.pale * (1 - b.ink)))).join()})`;
  c.lineWidth = Math.max(0.9, b.w * k);
  c.beginPath(); c.moveTo((a.x + x) * k, (a.y + y) * k); c.lineTo((b.x + x) * k, (b.y + y) * k); c.stroke();
}

/** A canvas for a sheet, as the picture's paper wants it. */
export function sheetTexture(el: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(el);
  t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.anisotropy = 16;
  return t;
}

export class Ink {
  readonly texture: THREE.CanvasTexture;
  private readonly c: CanvasRenderingContext2D;
  private strokes: Dot[][] = [];
  private s = 0;
  private i = 1;
  /** Seconds written, of how many. */
  t = 0;
  end = 0;
  dips: number[] = [];
  /** Where the nib last was, in widths of the sheet. */
  readonly at = { x: 0, y: 0 };

  /** `ratio` is the sheet's height over its width. */
  constructor(private readonly px: number, readonly ratio: number) {
    const el = document.createElement("canvas");
    el.width = px; el.height = Math.round(px * ratio);
    this.c = el.getContext("2d")!;
    this.c.lineCap = "round";
    this.texture = sheetTexture(el);
  }

  clear(): void {
    this.c.clearRect(0, 0, this.c.canvas.width, this.c.canvas.height);
    this.strokes = []; this.s = 0; this.i = 1; this.t = this.end = 0; this.dips = []; this.at.x = this.at.y = 0;
    this.texture.needsUpdate = true;
  }

  /** What is to be written; what has been written already stays. */
  set(l: Laid): void {
    this.strokes = l.parts.flatMap((p) => p.strokes);
    this.dips = l.parts.flatMap((p) => p.dips);
    this.end = l.seconds;
  }

  /** A letter whose first `n` parts lie there already, and the rest to be written after them. */
  begin(l: Laid, n: number, man: Man): void {
    this.clear();
    this.set({ parts: l.parts.slice(0, n), end: 0, seconds: 0 });
    this.write(1e6, man);
    const there = this.strokes.length;
    this.set(l);
    this.s = there; this.i = 1; this.t = this.strokes[there]?.[0]?.t ?? this.end;
  }

  get done(): boolean { return this.s >= this.strokes.length; }

  /** Writes on by `dt` seconds of the pen's own time; says where the nib is, and whether it is on the paper. */
  write(dt: number, man: Man): { x: number; y: number; down: boolean } | null {
    if (this.done) return null;
    this.t += dt;
    const { c } = this, k = this.px, was = [this.s, this.i];
    let at: { x: number; y: number; down: boolean } | null = null;
    for (; this.s < this.strokes.length; this.s++, this.i = 1) {
      const st = this.strokes[this.s]!;
      if (st[0]!.t > this.t) { at = { x: st[0]!.x, y: st[0]!.y, down: false }; break; }
      for (; this.i < st.length && st[this.i]!.t <= this.t; this.i++) touch(c, k, man, st[this.i - 1]!, st[this.i]!);
      if (this.i < st.length) { const b = st[this.i]!; at = { x: b.x, y: b.y, down: true }; break; }
    }
    if (at) { this.at.x = at.x; this.at.y = at.y; } else if (this.strokes.length) { const d = this.strokes.at(-1)!.at(-1)!; this.at.x = d.x; this.at.y = d.y; }
    if (was[0] !== this.s || was[1] !== this.i) this.texture.needsUpdate = true;
    return at;
  }

  /** Drawn at once over what is there. */
  over(strokes: readonly Dot[][], man: Man): void { for (const s of strokes) for (let i = 1; i < s.length; i++) touch(this.c, this.px, man, s[i - 1]!, s[i]!); this.texture.needsUpdate = true; }
  finish(man: Man): void { this.write(1e6, man); this.t = this.end; }
}
