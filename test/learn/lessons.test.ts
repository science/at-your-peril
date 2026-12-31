/** Every lesson sailed to its end by a captain who does what the book says and nothing else (learning-the-ropes.md, "It must never be wrong"): from its beginning, and from where he has spoilt it. */
import { describe, expect, it } from "vitest";
import { execute, tick, type Session } from "../../src/cli/session.ts";
import { rangeTo } from "../../src/core/relative.ts";
import { CABLE } from "../../src/core/units.ts";
import { knownOf } from "../../src/orders/known.ts";
import { ours } from "../../src/orders/world.ts";
import { perceive } from "../../src/present/view.ts";
import { pageOf } from "../../src/cli/learning.ts";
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

describe("the strange sail, by one who does it in his own order (docs/review/lessons-stranger.md)", () => {
  const met = (s: Session) => [...s.learn!.met];
  /** On at twenty times till it is so, or a quarter of an hour of his has gone. */
  const till = (s: Session, so: () => boolean) => { for (let i = 0; i < 400 && !so(); i++) { if (s.clock.paused) execute(s, "x20"); tick(s, 1); } };
  const her = (s: Session) => s.clock.world.ships.find((v) => v.id === "stranger")!;
  it("asked before anything is in sight, it is still to be asked", () => {
    const s = lesson("strange");
    execute(s, "what do you see?"); execute(s, "x20");
    till(s, () => !!knownOf(ours(s.clock.world), "stranger"));
    expect(met(s)).toEqual([]);
    execute(s, "what do you make of her?");
    expect(met(s)).toEqual(["ask"]);
  });
  it.each([1, 2, 3, 4])("his colours shown two miles off, she answers them all the same (seed %i)", (seed) => {
    const s = lesson("strange", seed);
    execute(s, "x20");
    till(s, () => !!knownOf(ours(s.clock.world), "stranger"));
    execute(s, "what do you make of her?"); execute(s, "make for her");
    till(s, () => rangeTo(ours(s.clock.world).ship, her(s).ship) < 17 * CABLE);
    execute(s, "show our flag");
    till(s, () => s.learn!.over);
    expect(met(s)).toEqual(["ask", "ours", "hers"]);
  });
});

describe("what the lessons tell is so (docs/review/lessons-stranger.md)", () => {
  const say = (s: Session) => { const p = pageOf(s.learn!, s.clock); return [p.say, p.more ?? ""].join(" "); };
  it("the first time that he is told to hurry the clock, he is told what x20 is", () => {
    const s = lesson("talk"); execute(s, "what do I do now?"); execute(s, "get her under way");
    expect(pageOf(s.learn!, s.clock)).toMatchObject({ line: "x20", say: expect.stringMatching(/twenty seconds of hers/) });
  });
  it("a cable is said to be two hundred yards where it is first met", () => expect(LESSONS.find((l) => l.id === "buoy")!.aims.map((a) => a.words).join()).toContain("two hundred yards"));
  it("sail enough set to be seen is no longer called three small sails", () => {
    const s = lesson("sail");
    expect(say(s)).toContain("three small sails");
    execute(s, "set reefed topsails"); execute(s, "x20");
    for (let i = 0; i < 60 && pageOf(s.learn!, s.clock).line !== "set plain sail"; i++) { if (s.clock.paused) execute(s, "x20"); tick(s, 1); }
    expect(pageOf(s.learn!, s.clock).line).toBe("set plain sail");
    expect(say(s)).not.toContain("three small sails");
  });
  it("she is not said to be upright with the sail off her in a strong breeze, for she leans still", () => {
    const s = lesson("sail"); byTheBook(s);
    expect(Math.abs(ours(s.clock.world).ship.heel)).toBeGreaterThan(5);
    expect(s.learn!.lesson!.ending.join(" ")).not.toContain("upright");
  });
});
