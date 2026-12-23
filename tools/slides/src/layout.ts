/**
 * Where the picture and the words go in a window of any shape (tools/slides). Pure. The picture is laid as large as it can be
 * with what matters in it whole and the words clear of it; where it stops short of the window's edge it fades there, and the page
 * goes on in the picture's own colours, out of focus and dark (stage.ts).
 */
import type { Picture } from "./pictures.ts";

export interface Box { x: number; y: number; w: number; h: number }
export interface Layout {
  pic: Box;
  words: Box;
  /** The words beside the picture and not below it. */
  beside: boolean;
  /** Two columns of words, his and the captain's, as on facing pages. */
  columns: 1 | 2;
  /** How the width is shared between them, his and the captain's. */
  split: [number, number];
  /** The size of the letters (px). */
  font: number;
  /** How far in from each edge the picture fades, as a part of it; 0 where the edge is out of the window. */
  fade: { l: number; t: number; r: number; b: number };
}

/** A line of words, in sizes of its letters. */
export const LINE = 1.42;
/** How much larger the picture grows as it drifts: a sheet with writing on it hardly at all. */
const GROWS = { below: 0.03, right: 0.008 };
const TURN = 170;

/** `lines`: how many lines of words there must be room for, if more than the picture's own number. */
export function layout(W: number, H: number, p: Picture, lines = p.lines): Layout {
  const font = Math.max(17, H * 0.0154, Math.min(H * 0.023, W * 0.0135)), pad = 1.8 * font, k = p.keep;
  const done = (pic: Box, words: Box, beside: boolean, columns: 1 | 2): Layout => ({
    pic, words, beside, columns, font, split: [1.2, 1],
    fade: {
      l: pic.x > 0.5 ? 0.07 : 0, r: pic.x + pic.w < W - 0.5 ? (beside && p.words === "below" ? 0.11 : 0.07) : 0,
      t: pic.y > 0.5 ? 0.05 : 0, b: pic.y + pic.h < H - 0.5 ? Math.max(0.05, 1 - k.b + 0.015) : 0,
    },
  });
  if (p.words === "right") {
    const crop = Math.max(0, k.l - 0.014), least = 17.6 * font, most = 27 * font;
    const h = Math.min(H, (W - pad - least) / (p.aspect * (p.from - crop))), w = h * p.aspect;
    // In a wide window the sheet and the words beside it stand together in the middle.
    const x = Math.max(-crop * w, (W - p.from * w - most) / 2), left = x + p.from * w;
    return done({ x, y: (H - h) / 2, w, h }, { x: left, y: H * 0.05, w: Math.min(most, W - pad - left), h: H * 0.9 }, true, 1);
  }
  const side = W - k.r * H * p.aspect;
  if (side >= 24 * font + pad) {
    const w = H * p.aspect, left = k.r * w + font;
    return done({ x: 0, y: 0, w, h: H }, { x: left, y: H * 0.06, w: Math.min(34 * font, W - pad - left), h: H * 0.88 }, true, 1);
  }
  const band = lines * LINE * font + 2.4 * font, h = Math.min(W / p.aspect, (H - band) / (k.b - k.t + 0.032)), w = h * p.aspect;
  const y = Math.min(0, H - band - k.b * h), top = y + k.b * h + 1.1 * font, wide = Math.min(W - 2 * pad, 75 * font);
  return done({ x: (W - w) / 2, y, w, h }, { x: (W - wide) / 2, y: top, w: wide, h: H - top - 1.1 * font }, false, W - 2 * pad >= 52 * font ? 2 : 1);
}

/** The picture brought nearer until this part of it (left, top, right, bottom) fills what the words leave of the window; `most`: no wider than this, or it goes soft. */
export function nearer(l: Layout, W: number, H: number, p: Picture, at: { l: number; t: number; r: number; b: number }, most = 3000): Layout {
  const rw = l.beside ? l.words.x - l.font : W, rh = l.beside ? H : l.words.y - 0.9 * l.font, bw = at.r - at.l, bh = at.b - at.t;
  const h = Math.max(l.pic.h, Math.min(rh / bh, rw / (p.aspect * bw), most / p.aspect)), w = h * p.aspect;
  const x = Math.min(0, Math.max(rw - w, rw / 2 - ((at.l + at.r) / 2) * w)), y = Math.min(0, rh / 2 - ((at.t + at.b) / 2) * h);
  return { ...l, pic: { x, y, w, h }, fade: { l: x > 0.5 ? 0.07 : 0, t: 0, r: x + w < W - 0.5 ? 0.07 : 0, b: y + h < H - 0.5 ? 0.07 : 0 } };
}

/** The picture a while after it was laid: a little larger, and back again, about the edge nearest the words. */
export function drift(l: Layout, p: Picture, seconds: number): Box {
  const s = 1 + GROWS[p.words] * (1 - Math.cos((2 * Math.PI * seconds) / TURN)) / 2, { x, y, w, h } = l.pic;
  const [u, v] = l.beside ? [p.keep.r, 0.5] : [0.5, p.keep.b];
  return { x: x - (s - 1) * w * u, y: y - (s - 1) * h * v, w: w * s, h: h * s };
}
