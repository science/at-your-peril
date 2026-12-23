import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { blank, layDraft, retype, type Draft } from "../../tools/scene/src/draft.ts";
import { HANDS, known, layLetter, onward, type Part } from "../../tools/scene/src/hands.ts";
import type { StrokeFont } from "../../tools/scene/src/pen.ts";

const f: StrokeFont = JSON.parse(readFileSync(new URL("../../tools/scene/fonts/HersheyScript.json", import.meta.url), "utf8"));
const h = HANDS.captain;
const parts: Part[] = [{ kind: "salute", words: "Sir," }, { kind: "body", words: "I have the honour to acquaint you that the enemy struck at noon." }, { kind: "body", words: "The fault is my own." }];

describe("a letter whose paragraphs may be changed by hand", () => {
  it("keeps the very shapes a paragraph was written in while it was changed", () => {
    const kept = new Map<string, Draft>(), words = "The fault is mine, and no other man's.", draft = retype(f, h, retype(f, h, blank, "The fault is my own."), words);
    kept.set(words, draft);
    const l = layLetter(f, h, [parts[0]!, { kind: "body", words }], 3, 0.085, kept), y = layLetter(f, h, [parts[0]!], 3, 0.085, kept).end;
    const alone = layDraft(f, h, draft, { left: h.left, right: h.right, y, indent: 0.07 });
    const a = l.parts[1]!.strokes.flat(), b = alone.words.flatMap((w) => w.written.strokes.flat().map((d) => ({ x: d.x + w.x - w.written.at[0]!, y: d.y + w.y })));
    expect(a.length).toBe(b.length);
    a.forEach((d, i) => { expect(d.x).toBeCloseTo(b[i]!.x, 9); expect(d.y).toBeCloseTo(b[i]!.y, 9); });
  });
  it("is written in order, one stroke after another", () => {
    const l = layLetter(f, h, parts, 3, 0.085, new Map()), t = l.parts.flatMap((p) => p.strokes.flat().map((d) => d.t));
    for (let i = 1; i < t.length; i++) expect(t[i]!).toBeGreaterThanOrEqual(t[i - 1]!);
    expect(l.seconds).toBeGreaterThan(t.at(-1)!);
  });
  it("goes from one new piece to the next with no waiting for what lies between them already", () => {
    const l = layLetter(f, h, [...parts, { kind: "close", words: "Your humble servant," }], 3, 0.085, new Map()), { laid, there } = onward(l, [true, false, true, false]);
    expect(there).toBe(2);
    expect(laid.parts.slice(0, 2)).toEqual([l.parts[0], l.parts[2]]);
    const t = laid.parts.slice(2).flatMap((p) => p.strokes.flat().map((d) => d.t)), gaps = t.slice(1).map((x, i) => x - t[i]!);
    expect(t[0]).toBe(0);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...gaps)).toBeLessThan(2);
    expect(laid.seconds).toBeGreaterThan(t.at(-1)!);
  });
  it("does not move what is written when more is added", () => {
    const kept = new Map<string, Draft>(), a = layLetter(f, h, parts.slice(0, 2), 3, 0.085, kept), b = layLetter(f, h, parts, 3, 0.085, kept);
    expect(b.parts.slice(0, 2)).toEqual(a.parts);
  });
  it("knows how much of a new letter lies there already", () => {
    expect(known(parts, parts.slice(0, 2))).toBe(2);
    expect(known(parts, [])).toBe(0);
    expect(known([parts[0]!, parts[2]!], parts)).toBe(1);
  });
});
