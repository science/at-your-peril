/** The book beside a trial (learning-the-ropes.md): a captain who does what it says and nothing else brings every one of them to its end, and it never sends him wrong. */
import { describe, expect, it } from "vitest";
import { pageOf } from "../../src/cli/learning.ts";
import { execute, tick } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { byTheBook, level } from "./by-the-book.ts";

const OFFERED = ["out-and-back", "windward-leeward", "triangle", "narrows", "bring-to", "out-and-back-tide", "hoy", "boat", "great-guns", "sham-fight"];

describe("a trial by the book", () => {
  for (const name of OFFERED) it(name, () => {
    const s = level(name), r = byTheBook(s, { turns: 700, pace: 20, done: () => !!s.clock.world.exercise!.result });
    expect(r.unread).toEqual([]);
    expect(r.over, [...new Set(r.lines)].join(" | ")).toBe(true);
    // The fight too: ten seeds of ten were won by it (2026-12-30).
    expect(s.clock.world.exercise!.result!.accomplished, s.clock.world.exercise!.result!.reason ?? "").toBe(true);
  });
});

describe("Board the hoy, by one who has chased her and waits (docs/review/lessons-stranger.md: the book had nothing for him till his time ran out)", () => {
  it("closed to a cable of her, he is told to lay her aboard, by the book and by the master", () => {
    const s = level("hoy"), page = () => pageOf(s.learn!, s.clock);
    byTheBook(s, { turns: 60, pace: 20, done: () => page().line === "lay the hoy aboard" });
    execute(s, "chase the hoy");
    expect(page().line, "while he is closing her").not.toBe("lay the hoy aboard");
    for (let i = 0; i < 400 && !ours(s.clock.world).crew.station?.reported; i++) { if (s.clock.paused) execute(s, "x20"); tick(s, 1); }
    expect(page().line).toBe("lay the hoy aboard");
    expect(execute(s, "what do I do now?").join()).toContain("lay the hoy aboard");
  });
});
