/**
 * The scrap of paper that a man's sketch is on (docs/design/the-council.md, "On the chart"; T321): heavy drawing paper of the time, made of rag on a woven mould and with no lines in it, torn off a larger sheet and put down on the chart as if
 * somebody at the table had drawn him there. It is torn on every side, as paper of that weight tears: the face of it parts along one line and what is under the face along another, which stands out beyond the first in pale flaps (after a torn
 * sheet that the user gave as the pattern, 2027-01-02). Each man has his own, always the same one. All of it is drawn by code from his name.
 */
import { rolls } from "../pen.ts";

/** One side of it, going round with the clock from the upper left: how far in from the straight the face of the paper ends at each step, and the paper under it, in shares of the scrap's width. */
export interface Side { face: readonly number[]; under: readonly number[] }
/** `tilt`: how it lies, in radians with the clock. `lifts`: the corner that does not lie flat (0, the upper left, and so round). `shade`: how dark this piece is, 0 to 1. */
export interface Scrap { tilt: number; sides: readonly [Side, Side, Side, Side]; lifts: number; shade: number; seed: number }

/** So many steps to a side. */
const STEPS = 256;
/** How high it is for its width. */
export const TALL = 1.08;
/** Where the drawing is on it, in shares of the scrap's width and height: clear of the deepest tear. */
export const DRAWN = { x0: 0.08, y0: 0.07, x1: 0.92, y1: 0.955 };

const hash = (s: string): number => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (t: number) => t * t * (3 - 2 * t), clamp = (v: number) => Math.min(1, Math.max(0, v));

/** A line that wanders, 0 to 1: long sweeps with smaller ones on them, the longest of them `each` steps, and each size `fine` of the one before. */
function ragged(roll: () => number, each: number, fine: number): number[] {
  const out = new Array<number>(STEPS + 1).fill(0); let size = 1, all = 0;
  for (; each >= 1; each /= 2, size *= fine) { const at = Array.from({ length: STEPS / each + 2 }, () => roll()); all += size; for (let i = 0; i <= STEPS; i++) { const k = i / each, j = Math.floor(k); out[i]! += size * mix(at[j]!, at[j + 1]!, ease(k - j)); } }
  return out.map((v) => v / all);
}

/** This man's scrap. */
export function scrapOf(man: string): Scrap {
  const seed = hash(`scrap 8547 ${man}`), roll = rolls(seed); for (let i = 0; i < 4; i++) roll();
  const sides = [0, 1, 2, 3].map((): Side => {
    const from = roll(), to = roll(), run = ragged(roll, 64, 0.5), nicks = ragged(roll, 8, 0.66), flaps = ragged(roll, 32, 0.5), face = run.map((v, k) => 0.03 + 0.006 * mix(from, to, k / STEPS) + 0.01 * v + 0.007 * (nicks[k]! - 0.5));
    // A flap is where the under paper held on longest: three or four to a side, and between them it parted with the face.
    const least = Math.min(...flaps), most = Math.max(...flaps), deep = mix(0.022, 0.031, roll());
    return { face, under: face.map((v, k) => v - deep * clamp(((flaps[k]! - least) / (most - least) - 0.25) / 0.75) ** 1.2) };
  }) as unknown as Scrap["sides"];
  return { tilt: (roll() < 0.5 ? -1 : 1) * mix(1.3, 3.4, roll()) * (Math.PI / 180), sides, lifts: Math.floor(roll() * 4), shade: roll(), seed };
}

/** Chance by place, the same at every size of the screen. */
function noise(seed: number): (x: number, y: number) => number {
  const at = (x: number, y: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v) - 0.5; };
}

/** The face of the paper, a shade colder and paler than the chart's, which is old and has been handled; and what is under its face, where it was torn. */
const FACE = [[244, 238, 226], [237, 230, 215]] as const, UNDER = [229, 226, 220] as const;

/**
 * The paper by itself, `wide` by `high` pixels of r, g, b and a; `k`: pixels to one of the page. It is modelled as a relief, the face lying on the paper under it, and lit from the upper left, as the chart's other things are; so the edge of
 * the face shows bright on the one side of the scrap and throws a thin shadow on the other.
 */
export function paperOf(s: Scrap, wide: number, high: number, k: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(wide * high * 4), n = noise(s.seed), w = wide / k, h = high / k, up = new Float32Array(wide * high), on = new Float32Array(wide * high), there = new Float32Array(wide * high);
  const along = (line: readonly number[], t: number) => { const a = clamp(t) * STEPS, i = Math.min(STEPS - 1, Math.floor(a)); return mix(line[i]!, line[i + 1]!, a - i) * w; }, [top, right, foot, left] = s.sides;
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    const x = (i + 0.5) / k, y = (j + 0.5) / k, at = j * wide + i, edge = Math.min(x, y, w - x, h - y) < 0.09 * w;
    let inFace = 9, inUnder = 9;
    if (edge) {
      const inside = (of: "face" | "under") => Math.min(y - along(top[of], x / w), w - x - along(right[of], y / h), h - y - along(foot[of], 1 - x / w), x - along(left[of], 1 - y / h));
      // The fibres make both edges rough in little, and overhang.
      const rough = 1.4 * n(x / 2.1, y / 2.1) + 0.8 * n(x / 0.9 + 40, y / 0.9);
      inFace = inside("face") + rough; inUnder = Math.max(inFace, inside("under") + 1.3 * rough);
    }
    // The grain: the felt's, long slanting lumps, with finer ones on them. Under the face it is rougher.
    const a = (x + y) * 0.7071, b = (x - y) * 0.7071, grain = n(a / 3.2, b / 6.4) + 0.55 * n(a / 1.7 + 90, b / 3) + 0.3 * n(x / 0.9, y / 0.9 + 70), f = clamp(inFace / 1.1 + 0.5);
    on[at] = f; there[at] = clamp(inUnder * k + 0.5);
    up[at] = mix(1.1 * n(x / 2.6 + 300, y / 2.6) + 0.9 * n(x / 1.1 + 200, y / 1.1), 1.5 + 0.85 * grain, f) * clamp(inUnder / 1.2 + 0.3);
  }
  const low = s.shade * 0.45, px = Math.max(1, Math.round(k));
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    const at = j * wide + i; if (!there[at]) continue;
    const x = i / wide, y = j / high, before = up[Math.max(0, j - px) * wide + Math.max(0, i - px)]!, after = up[Math.min(high - 1, j + px) * wide + Math.min(wide - 1, i + px)]!, slope = after - before;
    // What faces the light is a little brighter, and what is turned from it a good deal darker.
    const lit = slope > 0 ? Math.min(9, 6.5 * slope) : Math.max(-46, 9.5 * slope), dim = low + 0.3 * (0.5 * x + 0.5 * y) + 0.5 * n(x * 2.3 + 11, y * 2.3);
    for (let c = 0; c < 3; c++) out[4 * at + c] = mix(UNDER[c]! + 16 * n(x * w / 3 + 500, y * h / 3), mix(FACE[0][c]!, FACE[1][c]!, clamp(dim)), on[at]!) + lit;
    out[4 * at + 3] = 255 * there[at]!;
  }
  return out;
}

/** Room about it on its canvas, for its shadow. */
export const ROUND = 20;

/** Draws it, `w` wide and lying straight, with its upper left corner at (ROUND, ROUND). `k`: pixels of the canvas to one of the page. */
export function drawScrap(g: CanvasRenderingContext2D, s: Scrap, w: number, k: number): void {
  const wide = Math.round(w * k), high = Math.round(w * TALL * k), own = document.createElement("canvas"), at = Math.round(ROUND * k); own.width = wide; own.height = high;
  own.getContext("2d")!.putImageData(new ImageData(paperOf(s, wide, high, k), wide, high), 0, 0);
  const shadow = (colour: string, blur: number, dx: number, dy: number) => { g.shadowColor = colour; g.shadowBlur = blur * k; g.shadowOffsetX = dx * k; g.shadowOffsetY = dy * k; g.drawImage(own, at, at); };
  g.save();
  // Its shadow: wide and soft under the corner that stands off the chart, and close under it everywhere.
  const right = s.lifts === 1 || s.lifts === 2, low = s.lifts > 1;
  shadow("rgba(58, 38, 14, .34)", 10, right ? 5 : 2, low ? 7 : 3); shadow("rgba(50, 32, 12, .45)", 2.5, 0.9, 1.2);
  g.restore();
}
