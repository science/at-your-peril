/** At every step of every lesson, one who does the plausible wrong thing, or the next thing first, or nothing, is brought on or told something true (docs/review/lessons-stranger.md). */
import { describe, expect, it } from "vitest";
import { pageOf } from "../../src/cli/learning.ts";
import { execute, tick } from "../../src/cli/session.ts";
import { LESSONS } from "../../src/learn/lessons.ts";
import { atStep, broughtOn, runOn, WRONG } from "./astray.ts";
import { lesson } from "./by-the-book.ts";

/** The most that he is to be left with nothing to do and nothing met (game min): at twenty times, under three minutes of his (she beats back two miles in it). */
const LEFT = 55;

describe("what a person might do instead", () => {
  for (const l of LESSONS) l.aims.forEach((a, n) => {
    for (const line of [null, ...WRONG[l.id]!]) it(`${l.id}, at “${a.words}”: ${line ?? "nothing, for a quarter of an hour"}`, () => {
      const s = atStep(l.id, n);
      if (line) execute(s, line);
      runOn(s, line ? 20 : 45);
      const r = broughtOn(s);
      expect(r.unread).toEqual([]);
      expect(r.over || r.again, `${r.page} (${[...new Set(r.lines)].join(" | ")})`).toBe(true);
      expect(r.stood / 60).toBeLessThan(LEFT);
    });
  });
});

describe("what the book says to it", () => {
  const page = (s: ReturnType<typeof lesson>) => pageOf(s.learn!, s.clock);
  it("the last thing done with the clock stopped, the lesson comes to its end all the same", () => {
    const s = atStep("talk", 1);
    execute(s, "steer north"); execute(s, "yes");
    broughtOn(s, 40);
    expect(s.learn!.over).toBe(true);
  });
  it("more sail set as it comes on to blow: he is not told that they are taking it in", () => {
    const s = atStep("sail", 2);
    while (page(s).line !== "set reefed topsails") { if (s.clock.paused) execute(s, "x20"); tick(s, 1); }
    execute(s, "set all sail");
    expect(page(s)).toMatchObject({ amiss: expect.stringMatching(/more sail/), line: "set reefed topsails" });
  });
  it("no sail left on her, he is told that she cannot do without", () => {
    const s = atStep("stop", 2);
    execute(s, "take in all sail");
    expect(page(s)).toMatchObject({ say: expect.stringMatching(/no sail/), line: "set topsails" });
  });
  it.each(["buoy", "tack", "stop", "guns"])("%s: the thing left miles behind, he may begin again, and nobody pretends that it is in sight", (id) => {
    const s = atStep(id, 0);
    execute(s, id === "buoy" ? "steer north west" : "steer south");
    runOn(s, 200);
    expect(page(s)).toMatchObject({ amiss: expect.stringMatching(/miles/), line: "begin again" });
  });
});
