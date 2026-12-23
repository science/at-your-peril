/** The four hands of the scene, and how a letter is laid out on its sheet. Pure; the page draws it (ink.ts). */
import { write, type Hand, type Place, type StrokeFont, type Written } from "./pen.ts";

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
  captain: { ...base, font: "HersheyScript", left: 0.115, right: 0.945, ink: [0.022, 0.014, 0.010], pale: 0.55 },
  admiral: { ...base, font: "Society", size: 0.060, leading: 1.08, stretch: 1, loose: 0.85, full: 0.105, hair: 0.034, tuck: 0.14, left: 0.10, right: 0.94, ink: [0.012, 0.008, 0.007], pale: 0.28 },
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
    if (p.kind === "sign") { at.align = "right"; at.y += 0.012; at.right = h.right - 0.04; }
    const hand = p.kind === "sign" ? { ...h, size: h.size * 1.28 } : p.kind === "head" ? { ...h, size: h.size * 0.9 } : h;
    const w = write(f, hand, p.words, at, seed * 101 + i * 7, t);
    out.push(w);
    y = w.y + (p.kind === "head" ? 0.016 : p.kind === "salute" ? 0.004 : 0.008);
    t += w.seconds + 0.5;
  }
  return { parts: out, end: y, seconds: t };
}
