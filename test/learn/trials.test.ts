/** The book beside a trial (learning-the-ropes.md): a captain who does what it says and nothing else brings every one of them to its end, and it never sends him wrong. */
import { describe, expect, it } from "vitest";
import { byTheBook, level } from "./by-the-book.ts";

const OFFERED = ["out-and-back", "windward-leeward", "triangle", "narrows", "bring-to", "out-and-back-tide", "hoy", "boat", "great-guns", "sham-fight"];

describe("a trial by the book", () => {
  for (const name of OFFERED) it(name, () => {
    const s = level(name), r = byTheBook(s, { turns: 400, pace: 20, done: () => !!s.clock.world.exercise!.result });
    expect(r.unread).toEqual([]);
    expect(r.over, [...new Set(r.lines)].join(" | ")).toBe(true);
    // The fight is another captain's as well: the book brings him through it, and does not promise it him.
    if (name !== "sham-fight") expect(s.clock.world.exercise!.result!.accomplished, s.clock.world.exercise!.result!.reason ?? "").toBe(true);
  });
});
