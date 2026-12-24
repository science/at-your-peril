/** The four hands of the scene, and how a letter is laid out on its sheet. Pure; the page draws it (ink.ts). */
import { blank, layDraft, retype, type Draft } from "./draft.ts";
import { write, type Dot, type Hand, type Place, type StrokeFont, type Written } from "./pen.ts";

export interface Penman extends Hand {
  /** Which font he was taught by (tools/scene/fonts). */
  font: string;
  /** The left and right margins, in widths of the sheet. */
  left: number;
  right: number;
  ink: [number, number, number];
  /** How far his ink pales as the pen runs dry: 0 not at all, 1 to nothing. */
  pale: number;
}

const base: Hand = { size: 0.042, leading: 1.02, slant: 0.04, stretch: 0.96, space: 0.30, hair: 0.021, full: 0.082, loose: 0.9, speed: 13, dip: 95 };

export const HANDS = {
  captain: { ...base, speed: 19, font: "HersheyScript", hair: 0.027, left: 0.115, right: 0.945, ink: [0.022, 0.014, 0.010], pale: 0.36 },
  admiral: { ...base, font: "Society", size: 0.060, leading: 1.08, stretch: 1, loose: 0.85, full: 0.105, hair: 0.034, tuck: 0.14, left: 0.10, right: 0.94, ink: [0.012, 0.008, 0.007], pale: 0.28 },
  /** The clerk's fair copy: a round copperplate, even and unhurried, and the pen always wet. */
  clerk: { ...base, font: "DecorousScript", size: 0.0425, leading: 1.0, slant: 0.06, stretch: 1, space: 0.34, hair: 0.034, full: 0.092, loose: 0.16, left: 0.115, right: 0.945, ink: [0.030, 0.018, 0.012], pale: 0.10 },
  surgeon: { ...base, font: "Invite", size: 0.060, leading: 1.35, slant: -0.03, loose: 0.55, left: 0.09, right: 0.93, ink: [0.05, 0.04, 0.035], pale: 0.55 },
} satisfies Record<string, Penman>;

export interface Part { kind: "head" | "salute" | "body" | "close" | "sign"; words: string }
export interface Laid { parts: Written[]; end: number; seconds: number }

/** Each paragraph written after the last. What is already written does not move when more is added. */
export function layOut(f: StrokeFont, h: Penman, parts: readonly Part[], seed: number, top = 0.10): Laid {
  const out: Written[] = [];
  let y = top, t = 0;
  for (const [i, p] of parts.entries()) {
    const at: Place = { left: h.left, right: h.right, y };
    if (p.kind === "head") at.align = "right";
    if (p.kind === "body") at.indent = 0.07;
    if (p.kind === "close") { at.left = h.left + 0.20; at.y += 0.010; }
    if (p.kind === "sign") { at.align = "right"; at.y += 0.012 + 0.34 * h.size; at.right = h.right - 0.04; }
    const hand = p.kind === "sign" ? { ...h, size: h.size * 1.28 } : p.kind === "head" ? { ...h, size: h.size * 0.9 } : h;
    const w = write(f, hand, p.words, at, seed * 101 + i * 7, t);
    out.push(w);
    y = w.y + (p.kind === "head" ? 0.016 : p.kind === "salute" ? 0.004 : 0.008);
    t += w.seconds + 0.5;
  }
  return { parts: out, end: y, seconds: t };
}

/**
 * A letter by the sides of its paper, `room` deep: one, if it goes on one. The close, the name and whatever is written after them keep together, and
 * have some of the letter above them, so that nobody turns over to a name alone.
 */
export function sides(f: StrokeFont, h: Penman, parts: readonly Part[], room: number, seed: number, top: number): Part[][] {
  const fits = (ps: readonly Part[]) => layOut(f, h, ps, seed, top).end <= room;
  if (fits(parts)) return [[...parts]];
  const close = parts.findIndex((p) => p.kind === "close"), tail = close < 0 ? parts.length : Math.max(1, close - 1), out: Part[][] = [[]];
  for (const p of [...parts.slice(0, tail).map((p) => [p]), ...(tail < parts.length ? [parts.slice(tail)] : [])]) {
    const on = out.at(-1)!;
    if (!on.length || fits([...on, ...p])) on.push(...p); else out.push([...p]);
  }
  return out;
}

/** A paragraph's place on the sheet: from this baseline. */
export const bodyAt = (h: Penman, y: number): Place => ({ left: h.left, right: h.right, y, indent: 0.07 });

/**
 * A letter whose paragraphs may be changed by hand. Each is laid from its own draft (draft.ts), kept by its words in `kept`, so that one
 * he has altered on the sheet stays in the shapes it was altered in; the rest of the letter is written as `layOut` writes it.
 */
export function layLetter(f: StrokeFont, h: Penman, parts: readonly Part[], seed: number, top: number, kept: Map<string, Draft>): Laid {
  const out: Written[] = [];
  let y = top, t = 0;
  for (const [i, p] of parts.entries()) {
    if (p.kind !== "body") {
      const l = layOut(f, h, [p], seed + i, y), w = l.parts[0]!;
      out.push({ ...w, strokes: w.strokes.map((s) => s.map((d) => ({ ...d, t: d.t + t }))) });
      y = l.end; t += l.seconds;
      continue;
    }
    let d = kept.get(p.words);
    if (!d) kept.set(p.words, (d = retype(f, h, { ...blank, begun: seed * 1000 + i * 100 }, p.words)));
    const l = layDraft(f, h, d, bodyAt(h, y)), strokes: Dot[][] = [];
    let s = t;
    for (const w of l.words) {
      const x = w.x - w.written.at[0]!;
      for (const k of w.written.strokes) strokes.push(k.map((q) => ({ ...q, x: q.x + x, y: q.y + w.y, t: q.t + s })));
      s += w.written.seconds;
    }
    out.push({ strokes, lines: [], dips: [], at: [], since: 0, y: l.end, seconds: s - t });
    y = l.end + 0.008; t = s + 0.5;
  }
  return { parts: out, end: y, seconds: t };
}

/**
 * Some of a letter lies on the sheet already, wherever in it that is, and the rest is written now: first what lies there, and then the new pieces
 * one after another, with no waiting for what lies between them.
 */
export function onward(l: Laid, old: readonly boolean[]): { laid: Laid; there: number } {
  const lies = l.parts.filter((_, i) => old[i]), fresh: Written[] = [];
  let t = 0;
  for (const p of l.parts.filter((_, i) => !old[i])) {
    const first = p.strokes[0]?.[0]?.t ?? 0, by = t - first;
    fresh.push({ ...p, strokes: p.strokes.map((s) => s.map((d) => ({ ...d, t: d.t + by }))), dips: p.dips.map((d) => d + by) });
    t = (p.strokes.at(-1)?.at(-1)?.t ?? first) + by + 0.5;
  }
  return { laid: { parts: [...lies, ...fresh], end: l.end, seconds: t }, there: lies.length };
}

/** How many of the parts of a letter lie on the sheet already, from the top. */
export function known(now: readonly Part[], was: readonly Part[]): number {
  let n = 0;
  while (n < now.length && n < was.length && now[n]!.kind === was[n]!.kind && now[n]!.words === was[n]!.words) n++;
  return n;
}
