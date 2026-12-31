/** Every lesson sailed to its end by a captain who does what the book says and nothing else (learning-the-ropes.md, "It must never be wrong"): from its beginning, and from where he has spoilt it. */
import { describe, expect, it } from "vitest";
import { execute, tick } from "../../src/cli/session.ts";
import { perceive } from "../../src/present/view.ts";
import { LESSONS } from "../../src/learn/lessons.ts";
import { byTheBook, lesson } from "./by-the-book.ts";

/** What he did first, and how long he left it so (s of his own time). */
const SPOILT: Record<string, [string[], number]> = {
  "gone the wrong way": [["steer west", "x20"], 25],
  "stopped, with every sail spilled": [["stop the ship"], 120],
  "hove to": [["heave to", "x20"], 15],
  "on the other tack": [["wear", "x20"], 20],
  "no sail on her": [["take in all sail", "x20"], 20],
  "a line that nobody follows": [["wibble the grockle"], 1],
};

describe("by the book alone", () => {
  for (const l of LESSONS) {
    for (const seed of [1, 2, 3]) it(`${l.id}, seed ${seed}`, () => {
      const s = lesson(l.id, seed), r = byTheBook(s);
      expect(r.unread).toEqual([]);
      expect(r.over, r.lines.join(" | ")).toBe(true);
      expect(r.amiss, "nothing went amiss").toEqual([]);
      expect(r.wallS, "minutes of his").toBeLessThan(8 * 60);
      expect(perceive(s.clock.world).damage, "nothing carried away").toEqual([]);
    });
    for (const pace of [3, 30]) it(`${l.id}, by one who ${pace < 10 ? "does not stop to read" : "reads slowly"}`, () => {
      const r = byTheBook(lesson(l.id, 4), { pace });
      expect(r.over, r.lines.join(" | ")).toBe(true);
      expect(r.unread).toEqual([]);
    });
    for (const [how, [lines, wait]] of Object.entries(SPOILT)) it(`${l.id}, ${how}`, () => {
      const s = lesson(l.id, 1);
      for (const x of lines) execute(s, x);
      for (let i = 0; i < wait; i++) tick(s, 1);
      const r = byTheBook(s, { turns: 90 });
      expect(r.unread).toEqual([]);
      expect(r.over, r.lines.join(" | ")).toBe(true);
    });
  }
});
