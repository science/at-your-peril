/** A letter too long for its paper is carried over the page, and not made smaller or cut. */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { HANDS, layOut, sides, type Part } from "../../tools/scene/src/hands.ts";
import type { StrokeFont } from "../../tools/scene/src/pen.ts";

const f: StrokeFont = JSON.parse(readFileSync(new URL("../../tools/scene/fonts/Society.json", import.meta.url), "utf8"));
const h = HANDS.admiral, TOP = 0.12, ROOM = 1.6;
const body = (n: number): Part => ({ kind: "body", words: "I have read your letter with attention, and I have sent it on. ".repeat(n).trim() });
const end: Part[] = [{ kind: "close", words: "I am, sir, your obedient humble servant," }, { kind: "sign", words: "E. Carrow" }];
const letter = (...ps: Part[]): Part[] => [{ kind: "salute", words: "Sir," }, ...ps, ...end];

describe("the sides of a letter", () => {
  it("is one, for one that has room", () => { const l = letter(body(2)); expect(sides(f, h, l, ROOM, 8, TOP)).toEqual([l]); });
  it("are as many as it needs, with every word on them in its order, and none past the foot", () => {
    const l = letter(body(4), body(4), body(4), body(3)), s = sides(f, h, l, ROOM, 8, TOP);
    expect(s.length).toBeGreaterThan(1);
    expect(s.flat()).toEqual(l);
    for (const p of s) expect(layOut(f, h, p, 8, TOP).end).toBeLessThanOrEqual(ROOM);
  });
  it("never leaves the close, the name or a postscript alone overleaf, or parts them", () => {
    for (let n = 1; n < 12; n++) {
      const l = [...letter(body(n), body(2)), { kind: "body", words: "P.S. My sister desires to be remembered to you." } as Part], s = sides(f, h, l, ROOM, 8, TOP), last = s.at(-1)!;
      expect(last.slice(-3).map((p) => p.kind)).toEqual(["close", "sign", "body"]);
      if (s.length > 1) expect(last.length).toBeGreaterThan(3);
    }
  });
});
