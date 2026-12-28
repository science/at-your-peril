/** What a check runs of the files named to it: a minute of them, and the rest left to staging (scripts/check.ts). */
import { describe, expect, it } from "vitest";
import { minuteOf } from "../../scripts/check.ts";

const TIMES: Record<string, number> = { "a.test.ts": 5, "b.test.ts": 20, "c.test.ts": 45, "game.test.ts": 150, "game-two.test.ts": 90 };
const seconds = (f: string) => TIMES[f] ?? 2;
const none = () => [];

describe("the minute of a check", () => {
  it("runs every file named when they fit in it", () => {
    expect(minuteOf(["b.test.ts", "a.test.ts", "new.test.ts"], seconds, none)).toEqual({ run: ["b.test.ts", "a.test.ts", "new.test.ts"], part: [], left: [] });
  });

  it("takes the shortest first, and leaves to staging what does not fit", () => {
    expect(minuteOf(["game.test.ts", "c.test.ts", "b.test.ts", "a.test.ts"], seconds, none)).toEqual({ run: ["b.test.ts", "a.test.ts"], part: [], left: ["c.test.ts", "game.test.ts"] });
  });

  it("of a file that does not fit, runs the tests written or changed on this branch, alone", () => {
    const own = (f: string) => (f === "game.test.ts" ? [12, 40] : []);
    expect(minuteOf(["game.test.ts", "a.test.ts"], seconds, own)).toEqual({ run: ["a.test.ts", "game.test.ts:12", "game.test.ts:40"], part: ["game.test.ts"], left: [] });
  });

  it("runs a file named by itself whole, whatever it takes: it was asked for by name", () => {
    expect(minuteOf(["game.test.ts"], seconds, () => [12]).run).toEqual(["game.test.ts"]);
  });

  it("runs the shortest when none fits, and never nothing", () => {
    expect(minuteOf(["game.test.ts", "game-two.test.ts"], seconds, none)).toEqual({ run: ["game-two.test.ts"], part: [], left: ["game.test.ts"] });
  });
});
