/** The pen (tools/scene/src/pen.ts): a hand and not a font, the same each time, on the sheet, and forward in time. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newCareer } from "../../src/exercise/career.ts";
import { answerOf, dayOf, letterOf, sayEvening, startEvening } from "../../src/exercise/evening.ts";
import { HANDS, layOut, type Laid } from "../../tools/scene/src/hands.ts";
import { write, type StrokeFont } from "../../tools/scene/src/pen.ts";

const font = (n: string): StrokeFont => JSON.parse(readFileSync(new URL(`../../tools/scene/fonts/${n}.json`, import.meta.url), "utf8"));
const place = { left: 0.1, right: 0.9, y: 0.1 };
const hand = HANDS.captain;
const S = "Sir, I have the honour to acquaint you that His Majesty's sloop fell in with a French convoy.";

describe("the pen", () => {
  it("writes the same words the same way from the same seed, and otherwise from another", () => {
    const f = font(hand.font);
    expect(write(f, hand, S, place, 4)).toEqual(write(f, hand, S, place, 4));
    expect(write(f, hand, S, place, 4)).not.toEqual(write(f, hand, S, place, 5));
  });
  it("keeps every line within its place", () => {
    const w = write(font(hand.font), hand, S, place, 4);
    expect(w.lines.length).toBeGreaterThan(1);
    for (const s of w.strokes) for (const d of s) { expect(d.x).toBeGreaterThan(0.07); expect(d.x).toBeLessThan(0.945); }
  });
  it("goes forward in time, and to the ink before it is dry", () => {
    const w = write(font(hand.font), hand, `${S} ${S} ${S}`, place, 4), ts = w.strokes.flat().map((d) => d.t);
    for (let i = 1; i < ts.length; i++) expect(ts[i]!).toBeGreaterThanOrEqual(ts[i - 1]!);
    expect(w.dips.length).toBeGreaterThan(1);
    expect(Math.min(...w.strokes.flat().map((d) => d.ink))).toBeGreaterThan(0.45);
  });
  it("makes a hyphen shorter than a letter, and a dash longer", () => {
    const f = font(hand.font), long = (c: string) => { const xs = write(f, hand, c, place, 1).strokes.flat().map((d) => d.x); return (Math.max(...xs) - Math.min(...xs)) / hand.size; };
    expect(long("-")).toBeLessThan(0.35);
    expect(long("—")).toBeGreaterThan(long("-") * 1.6);
  });
  it("writes every character the letters use, the apostrophe and the accents with them", () => {
    for (const h of Object.values(HANDS)) for (const c of "ABCDEFGHIJLMNOPRSTVWY abcdefghijklmnopqrstuvwxyz0123456789.,;:'é-") {
      if (c === " ") continue;
      expect(write(font(h.font), h, c, place, 1).strokes.length, `${h.font} ${c}`).toBeGreaterThan(0);
    }
  });
});

describe("a letter on its sheet", () => {
  const fits = (l: Laid) => l.end;
  it("fits the paper at its longest", () => {
    for (const name of ["costly", "clean"]) for (const k of ["1", "2", "3"]) for (const fault of ["1", "2"]) {
      const day = dayOf(JSON.parse(readFileSync(new URL(`../../tools/scene/days/${name}.json`, import.meta.url), "utf8")).world)!;
      let e = startEvening(newCareer("James Darrow", "parson"), day);
      for (const l of ["", ""]) e = sayEvening(e, l);
      for (let i = 0; e.beat === "letter"; i++) e = sayEvening(e, ["2", k, name === "costly" ? fault : "2", "2", "3"][i]!);
      e = sayEvening(sayEvening(e, "1"), "");
      expect(fits(layOut(font(HANDS.captain.font), HANDS.captain, letterOf(e).sheet, 1)), `${name} ${k} ${fault}`).toBeLessThan(1.57);
      // Sir Edmund's answers, laid together from parts, are longer than they were: two in five run past the paper (1.57) at this size of hand, the longest
      // to 2.3 with his summons at the end (2026-12-24). The page turns the sheet over (hands.ts); here only that none is longer than it was told to expect.
      expect(fits(layOut(font(HANDS.admiral.font), HANDS.admiral, answerOf(e), 2))).toBeLessThan(2.4);
    }
  });
  it("adds to what is written without moving it", () => {
    const f = font(HANDS.captain.font), ps = [{ kind: "salute" as const, words: "Sir," }, { kind: "body" as const, words: S }];
    const one = layOut(f, HANDS.captain, ps.slice(0, 1), 1), two = layOut(f, HANDS.captain, ps, 1);
    expect(two.parts[0]).toEqual(one.parts[0]);
  });
});
