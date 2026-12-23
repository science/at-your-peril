/**
 * A pen (docs/design/scenes-in-pictures.md, "The writing"). A font writes every e the same; a hand does not. This takes a
 * single-stroke font as the shapes a man was taught, and writes them: heavier on the way down, slower in the turns, each
 * letter a little different from the last, the line not quite level, and paler until the pen is dipped again.
 *
 * Pure: the same words, hand and seed give the same strokes. The page draws them (ink.ts).
 */

export interface StrokeFont {
  name: string;
  /** By character: its advance, then its strokes as x, y, x, y... in thousandths of an em, y upward. */
  glyphs: Record<string, [number, ...number[][]]>;
}

/** How a man writes. Lengths are in ems unless they say otherwise. */
export interface Hand {
  /** The em, in the paper's widths. */
  size: number;
  /** From one line to the next, in ems. */
  leading: number;
  /** Leaning beyond the font's own slope, and the widening of his letters and of the gaps between words. */
  slant: number;
  stretch: number;
  space: number;
  /** How far a stop or a comma is tucked in under the letter before it, in ems. */
  tuck?: number;
  /** The nib's hairline and its full width, in ems. */
  hair: number;
  full: number;
  /** How unsteady he is: 0 a copybook, 1 a tired man in a seaway. */
  loose: number;
  /** Ems of line written in a second. */
  speed: number;
  /** Ems of line to a dip of the pen. */
  dip: number;
}

/** A point of ink: where on the paper (in widths of it, y downward from the top), how wide, how dark, and when. */
export interface Dot {
  x: number;
  y: number;
  w: number;
  ink: number;
  t: number;
}

export interface Written {
  /** Each unbroken touch of the pen. */
  strokes: Dot[][];
  /** Seconds it takes to write. */
  seconds: number;
  /** The baseline after the last line, for what is written next. */
  y: number;
  /** When the pen goes to the ink. */
  dips: number[];
  /** The words as broken into lines, for the fair copy. */
  lines: string[];
  /** Where each letter and space begins, and last where the last one ends, in widths of the paper. */
  at: number[];
  /** Ems of line since the pen was last dipped, when it stops. */
  since: number;
}

/** Where on the paper to write, in widths of it. */
export interface Place {
  left: number;
  right: number;
  /** The first baseline. */
  y: number;
  indent?: number;
  align?: "left" | "right" | "centre";
}

/**
 * A small generator, so that a letter is written the same each time (never the game's own dice): Tommy Ettinger's mulberry32 (2017), which
 * he gave to the public domain (CC0, https://gist.github.com/tommyettinger/46a874533244883189143505d203312c).
 */
export function rolls(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const found = (f: StrokeFont, c: string) => f.glyphs[c] ?? f.glyphs[c === "’" || c === "‘" ? "'" : c === "—" || c === "–" ? "-" : c.normalize("NFD")[0]!] ?? f.glyphs[" "]!;
/** These fonts have one stroke for hyphen and dash, as long as a dash. A hyphen is the middle of it. */
const HYPHEN = 0.42;
const glyph = (f: StrokeFont, c: string): StrokeFont["glyphs"][string] => {
  const g = found(f, c);
  if (c !== "-") return g;
  const [wide, ...strokes] = g;
  return [wide * HYPHEN, ...strokes.map((s) => s.map((v, i) => (i % 2 ? v : v * HYPHEN)))];
};

const advance = (f: StrokeFont, h: Hand, c: string) => (c === " " ? h.space : (glyph(f, c)[0] / 1000) * h.stretch);

export const width = (f: StrokeFont, h: Hand, words: string): number => [...words].reduce((n, c) => n + advance(f, h, c), 0) * h.size;

/** The words broken into lines that fit the place. */
export function breakLines(f: StrokeFont, h: Hand, words: string, p: Place): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of words.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && width(f, h, next) > p.right - p.left - (out.length ? 0 : p.indent ?? 0)) { out.push(line); line = word; }
    else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** A rounded path through a font's few corners, at about `step` ems between points. */
function smooth(pts: [number, number][], step: number): [number, number][] {
  if (pts.length < 3) {
    const [a, b] = [pts[0]!, pts.at(-1)!], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  }
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i]!, p2 = pts[i + 1]!, p0 = pts[i - 1] ?? p1, p3 = pts[i + 2] ?? p2;
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const at = (j: 0 | 1) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3);
      out.push([at(0), at(1)]);
    }
  }
  out.push(pts.at(-1)!);
  return out;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** The words written: every touch of the pen, where, how heavy and when. `since` is how far it has gone already on its last dip (ems). */
export function write(f: StrokeFont, h: Hand, words: string, p: Place, seed = 1, from = 0, since = 0): Written {
  const r = rolls(seed), j = (a: number) => (r() * 2 - 1) * a * h.loose;
  const strokes: Dot[][] = [], dips: number[] = since ? [] : [from], lines = breakLines(f, h, words, p), at: number[] = [];
  let t = from, sinceDip = since, y = p.y, end = p.left, wander = r() * 6;
  for (const [k, line] of lines.entries()) {
    const wide = width(f, h, line), lead = k === 0 ? p.indent ?? 0 : 0;
    let x = p.align === "right" ? p.right - wide : p.align === "centre" ? (p.left + p.right - wide) / 2 : p.left + lead + j(0.12) * h.size;
    const climb = j(0.006), swell = 1 + j(0.02);
    for (const c of line) {
      at.push(x);
      if (c === " ") {
        x += h.space * h.size * (1 + j(0.18));
        t += 0.16 / h.speed;
        // The pen goes to the ink between words, once it is running dry.
        if (sinceDip > h.dip * (0.8 + 0.4 * r())) { t += 0.75; dips.push(t); sinceDip = 0; t += 0.35; }
        continue;
      }
      if (h.tuck && ".,;:".includes(c)) x -= h.tuck * h.size;
      const g = glyph(f, c), big = swell * (1 + j(0.045)), wideBy = 1 + j(0.06), lean = h.slant + j(0.045), off = j(0.022), bow = j(0.05), turn = r() * 6;
      wander += 0.35;
      for (const s of g.slice(1) as number[][]) {
        const raw: [number, number][] = [];
        for (let i = 0; i < s.length; i += 2) {
          const gy = (s[i + 1]! / 1000) * big, gx = (s[i]! / 1000) * h.stretch * wideBy;
          raw.push([gx + gy * lean + bow * 0.3 * Math.sin(gy * 5 + turn), gy + off + bow * 0.25 * Math.sin(gx * 6 + turn) + 0.02 * h.loose * Math.sin(wander)]);
        }
        const path = smooth(raw, 0.016), stroke: Dot[] = [];
        let press = 0.15, run = 0;
        for (let i = 0; i < path.length; i++) {
          const a = path[Math.max(0, i - 1)]!, b = path[i]!, d = path[Math.min(path.length - 1, i + 1)]!;
          const dx = d[0] - a[0], dy = d[1] - a[1], len = Math.hypot(dx, dy) || 1e-6, step = Math.hypot(b[0] - a[0], b[1] - a[1]);
          // Heavy on the way down, light on the way up and across; the pressure follows a little late.
          const want = clamp(-dy / len * 1.25 - 0.12) ** 1.3;
          press += (want - press) * clamp(step / 0.05);
          const bend = i > 1 && i < path.length - 2 ? Math.abs(Math.atan2(dx * (b[1] - a[1]) - dy * (b[0] - a[0]), dx * (b[0] - a[0]) + dy * (b[1] - a[1]))) : 0;
          run += step;
          const near = clamp(1 - Math.min(run, 0.06) / 0.06), dry = clamp(sinceDip / h.dip);
          sinceDip += step * 0.45;
          t += (step / h.speed) * 0.42 * (1 + 2.2 * clamp(bend * 3));
          stroke.push({
            x: x + b[0] * h.size, y: y + climb * (x - p.left) - b[1] * h.size,
            w: h.size * (h.hair + (h.full - h.hair) * press * (1 - 0.18 * dry) + h.hair * 0.5 * near * (1 - dry)),
            ink: clamp(0.97 - 0.36 * dry ** 1.6 + 0.12 * near - 0.12 * (1 - press) * dry), t,
          });
        }
        strokes.push(stroke);
        t += 0.045 / h.speed;
      }
      x += advance(f, h, c) * h.size * (1 + j(0.035));
    }
    end = x;
    y += h.leading * h.size;
    t += 0.28;
  }
  return { strokes, seconds: t - from, y, dips, lines, at: [...at, end], since: sinceDip };
}
