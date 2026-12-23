/**
 * A paragraph that can be changed by keyboard on the sheet (docs/design/in-your-own-words.md, W3). Pure: edit.ts gives it the keys and
 * draws what it lays out.
 *
 * The pen (pen.ts) draws its small chances one after another, so that one letter changed would have every later word written anew. Here
 * each word has its own seed, and its own place in the life of a dip of ink, both given when it is first written and kept
 * after: a word already on the paper stays as it was written, though it may move along to make room.
 */
import { breakLines, rolls, write, type Hand, type Place, type StrokeFont, type Written } from "./pen.ts";

export interface Word {
  readonly text: string;
  readonly seed: number;
  /** Ems of line since the pen was dipped, when this word was begun; 0 if it was dipped for it. */
  readonly since: number;
}
export interface Draft {
  readonly text: string;
  readonly words: readonly Word[];
  /** How many words have been begun, each new one having the next seed. */
  readonly begun: number;
}
export const blank: Draft = { text: "", words: [], begun: 0 };

const written = new WeakMap<Word, Written>();
/** A word's own strokes, from its first letter's place on its line. A word belongs to one font and one hand. */
function inked(f: StrokeFont, h: Hand, w: Word): Written {
  let s = written.get(w);
  if (!s) written.set(w, (s = write(f, h, w.text, { left: 0, right: 1e9, y: 0 }, w.seed * 7919 + 13, 0, w.since)));
  return s;
}

/** The draft once its text has become `text`: the words before and after the change are the same words. */
export function retype(f: StrokeFont, h: Hand, d: Draft, text: string): Draft {
  const now = text.split(" ").filter(Boolean), was = d.words, most = Math.min(now.length, was.length);
  let a = 0, b = 0;
  while (a < most && was[a]!.text === now[a]) a++;
  while (b < most - a && was[was.length - 1 - b]!.text === now[now.length - 1 - b]) b++;
  const old = was.slice(a, was.length - b), words = was.slice(0, a);
  let begun = d.begun;
  for (const [i, t] of now.slice(a, now.length - b).entries()) {
    const o = old[i], last = words.at(-1);
    // A word that grows, or loses its end, is the same word: its letters stay as they are.
    if (o && o.text[0] === t[0]) { words.push({ ...o, text: t }); continue; }
    const run = last ? inked(f, h, last).since : 0;
    words.push({ text: t, seed: ++begun, since: run > h.dip ? 0 : run });
  }
  return { text, words: [...words, ...was.slice(was.length - b)], begun };
}

export interface Spot { x: number; y: number; line: number }
export interface LaidWord { word: Word; text: string; since: number; written: Written; x: number; y: number; line: number; start: number }
export interface LaidDraft {
  words: LaidWord[];
  /** Where the caret stands before each letter and after the last. */
  spots: Spot[];
  /** The next baseline below. */
  end: number;
  /** From one line to the next, and the size of the hand, in widths of the sheet. */
  line: number;
  size: number;
}

/** The draft on its lines, broken where the letter would break them. */
export function layDraft(f: StrokeFont, h: Hand, d: Draft, p: Place): LaidDraft {
  const words: LaidWord[] = [], spots: Spot[] = [], step = h.leading * h.size, first = p.left + (p.indent ?? 0);
  const counts = breakLines(f, h, d.text, p).map((l) => l.split(" ").length);
  let line = 0, on = 0, x = first, i = 0;
  const spot = () => spots.push({ x, y: p.y + line * step, line });
  for (let o = 0; o < d.text.length;) {
    if (d.text[o] === " ") { spot(); x += h.space * h.size; o++; continue; }
    const word = d.words[i++]!, w = inked(f, h, word);
    if (on === counts[line]) { line++; on = 0; x = p.left; }
    on++;
    // Not quite level with its neighbours: a line written by hand never is.
    const y = p.y + line * step, r = rolls(word.seed), off = (r() * 2 - 1) * 0.012 * h.loose * h.size;
    words.push({ word, text: word.text, since: word.since, written: w, x, y: y + off, line, start: o });
    for (let k = 0; k < word.text.length; k++) spots.push({ x: x + w.at[k]! - w.at[0]!, y, line });
    x += w.at.at(-1)! - w.at[0]!;
    o += word.text.length;
  }
  spot();
  return { words, spots, end: p.y + (line + 1) * step, line: step, size: h.size };
}

/** The place in the text nearest to a point on the sheet. */
export function offsetAt(l: LaidDraft, x: number, y: number): number {
  const top = l.spots[0]!, last = l.spots.at(-1)!;
  // A line is pointed at by its small letters, which stand above its baseline.
  const line = Math.round((y + l.size * 0.2 - top.y) / l.line);
  return line < 0 ? 0 : line > last.line ? l.spots.length - 1 : nearest(l, line, x);
}
function nearest(l: LaidDraft, line: number, x: number): number {
  let best = -1;
  l.spots.forEach((s, i) => { if (s.line === line && (best < 0 || Math.abs(s.x - x) < Math.abs(l.spots[best]!.x - x))) best = i; });
  return best;
}
/** The caret moved up or down by lines, keeping to `x` across; off the top is the beginning, and off the foot is the end. */
export function moved(l: LaidDraft, offset: number, by: number, x: number): number {
  const line = l.spots[offset]!.line + by;
  return line < 0 ? 0 : line > l.spots.at(-1)!.line ? l.spots.length - 1 : nearest(l, line, x);
}

/** What the pen can write of what was typed or pasted: a paragraph is one line of text, and a letter it was never taught is left out. */
export function clean(f: StrokeFont, text: string): string {
  const s = text.replace(/\s/g, " ").replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/…/g, "...");
  return [...s].filter((c) => c === " " || "’‘—–".includes(c) || f.glyphs[c] || f.glyphs[c.normalize("NFD")[0]!]).join("");
}
