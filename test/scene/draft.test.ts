/** A paragraph changed by keyboard on the sheet (tools/scene/src/draft.ts): what is written stays as it was written, and the caret is where the ink is. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blank, clean, layDraft, moved, offsetAt, retype, type Draft } from "../../tools/scene/src/draft.ts";
import { HANDS } from "../../tools/scene/src/hands.ts";
import { breakLines, write, type StrokeFont } from "../../tools/scene/src/pen.ts";

const f: StrokeFont = JSON.parse(readFileSync(new URL("../../tools/scene/fonts/HersheyScript.json", import.meta.url), "utf8"));
const h = HANDS.captain, place = { left: h.left, right: h.right, y: 0.5, indent: 0.07 };
const S = "That the Furet is not in my hands also is my own fault. I make no excuse for it, and I will not have it said that any other man was to blame.";
const typed = (...texts: string[]): Draft => texts.reduce((d, t) => retype(f, h, d, t), blank);
const strokes = (d: Draft, k: number) => layDraft(f, h, d, place).words[k]!.written.strokes;

describe("the pen, one word at a time", () => {
  it("says where each letter begins and the last one ends", () => {
    const w = write(f, h, "fault", { left: 0, right: 9, y: 0 }, 3);
    expect(w.at).toHaveLength(6);
    for (let i = 1; i < 6; i++) expect(w.at[i]!).toBeGreaterThan(w.at[i - 1]!);
  });
  it("goes on as dry as the pen was", () => {
    const wet = write(f, h, "fault", { left: 0, right: 9, y: 0 }, 3), dry = write(f, h, "fault", { left: 0, right: 9, y: 0 }, 3, 0, h.dip * 0.9);
    const ink = (w: typeof wet) => { const xs = w.strokes.flat().map((d) => d.ink); return xs.reduce((a, b) => a + b, 0) / xs.length; };
    expect(ink(dry)).toBeLessThan(ink(wet) - 0.1);
    expect(dry.since).toBeGreaterThan(h.dip * 0.9);
  });
});

describe("a wording changed", () => {
  it("keeps every other word as it was written when one is changed, put in or taken out", () => {
    const was = typed(S);
    for (const now of [S.replace("Furet", "lugger"), S.replace("not in my hands", "not now in my hands"), S.replace("also ", "")]) {
      const d = retype(f, h, was, now), kept = d.words.filter((w) => was.words.includes(w));
      expect(d.words.map((w) => w.text)).toEqual(now.split(" "));
      expect(kept.length).toBeGreaterThanOrEqual(was.words.length - 1);
    }
  });
  it("keeps the letters of a word while it grows", () => {
    const short = strokes(typed("hon"), 0), long = strokes(typed("hon", "hono", "honour"), 0);
    expect(long.slice(0, short.length)).toEqual(short);
    expect(long.length).toBeGreaterThan(short.length);
  });
  it("writes the same word differently in two places", () => {
    const d = typed("fault fault");
    expect(strokes(d, 0)).not.toEqual(strokes(d, 1));
  });
  it("goes to the ink when the pen is dry, and not before", () => {
    const d = typed(`${S} ${S}`), wet = d.words.filter((w) => w.since === 0).length;
    expect(wet).toBeGreaterThan(1);
    expect(wet).toBeLessThan(d.words.length / 4);
  });
});

describe("the wording on its lines", () => {
  it("breaks as the letter does", () => {
    const l = layDraft(f, h, typed(S), place), lines: string[] = [];
    for (const w of l.words) lines[w.line] = lines[w.line] ? `${lines[w.line]} ${w.text}` : w.text;
    expect(lines).toEqual(breakLines(f, h, S, place));
    expect(l.end).toBeCloseTo(place.y + lines.length * h.leading * h.size);
  });
  it("has a place for the caret before every letter and after the last, that of an empty sheet too", () => {
    const text = `${S} `, l = layDraft(f, h, typed(text), place);
    expect(l.spots).toHaveLength(text.length + 1);
    for (let i = 1; i < l.spots.length; i++) {
      const [a, b] = [l.spots[i - 1]!, l.spots[i]!];
      if (a.line === b.line) expect(b.x).toBeGreaterThan(a.x); else expect(b.line).toBe(a.line + 1);
    }
    expect(layDraft(f, h, blank, place).spots).toEqual([{ x: place.left + 0.07, y: place.y, line: 0 }]);
  });
  it("finds the letter that is pointed at", () => {
    const l = layDraft(f, h, typed(S), place);
    l.spots.forEach((s, i) => expect(offsetAt(l, s.x, s.y - h.size * 0.2)).toBe(i));
    expect(offsetAt(l, 0, 0)).toBe(0);
    expect(offsetAt(l, 1, 9)).toBe(S.length);
  });
  it("goes up and down by the lines on the sheet, holding its place across", () => {
    const l = layDraft(f, h, typed(S), place), o = 60, x = l.spots[o]!.x, down = moved(l, o, 1, x);
    expect(l.spots[down]!.line).toBe(l.spots[o]!.line + 1);
    expect(Math.abs(l.spots[down]!.x - x)).toBeLessThan(h.size);
    expect(moved(l, down, -1, x)).toBe(o);
    expect(moved(l, 3, -1, x)).toBe(0);
    expect(moved(l, S.length - 1, 1, x)).toBe(S.length);
  });
});

it("takes what the pen can write, and nothing else", () => {
  expect(clean(f, "a “fair” action:\nthe œuvre 漢 of £5")).toBe("a “fair” action: the oeuvre  of £5");
});
