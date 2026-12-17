/**
 * "When is high water?" (the-coast.md, section 5, "His answers"; CS7): the master reckons the tide's turns
 * by the establishment of the port and the moon's age, within half an hour, and says them by the clock.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type World } from "../../src/orders/world.ts";
import { tideTurns, type Coast } from "../../src/coast/coast.ts";
import { aboutTimeWords } from "../../src/core/clock.ts";
import { masterTides, tideAnswer } from "../../src/orders/pilotage.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";
import { TEST_ORIGIN, testCoast } from "./support.ts";

const HOUR = 3600;

function tided(range: number): Coast {
  const terms: Record<string, { H: number; g: number }> = range ? { M2: { H: range / 2, g: 0 } } : {};
  return { ...testCoast(), tide: { port: "test", constants: { z0: 0, terms }, minutes: 0, ratio: 1, z0: 3 } };
}

function sloop(coast?: Coast): World {
  return createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 0, speedKn: 0, wind: { from: 90, kn: 3 },
    seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, ...(coast ? { coast } : {}),
  });
}

describe("the time of day as the master says it", () => {
  it("to the nearest quarter of an hour, by the part of the day", () => {
    expect(aboutTimeWords(0)).toBe("eight o'clock in the morning"); // the game opens at 08:00
    expect(aboutTimeWords(6.5 * HOUR)).toBe("half past two in the afternoon");
    expect(aboutTimeWords(6.25 * HOUR + 200)).toBe("a quarter past two in the afternoon");
    expect(aboutTimeWords(2.75 * HOUR)).toBe("a quarter to eleven in the forenoon");
    expect(aboutTimeWords(4 * HOUR)).toBe("noon");
    expect(aboutTimeWords(16 * HOUR)).toBe("midnight");
    expect(aboutTimeWords(12 * HOUR)).toBe("eight o'clock in the evening");
    expect(aboutTimeWords(19 * HOUR)).toBe("three o'clock in the morning");
  });
});

describe("the tide's turns", () => {
  it("finds the next high and low water, about six hours apart", () => {
    const w = sloop(tided(4));
    const turns = tideTurns(w, 0, 13 * HOUR);
    const high = turns.find((x) => x.kind === "high")!, low = turns.find((x) => x.kind === "low")!;
    expect(high.height).toBeCloseTo(5, 1);
    expect(low.height).toBeCloseTo(1, 1);
    expect(Math.abs(high.t - low.t)).toBeGreaterThan(5.8 * HOUR);
    expect(Math.abs(high.t - low.t)).toBeLessThan(6.6 * HOUR);
  });

  it("finds none on a coast without a tide", () => {
    expect(tideTurns(sloop(tided(0)), 0, 13 * HOUR)).toEqual([]);
  });
});

describe("'when is high water?'", () => {
  it("the master's reckoning is within half an hour of the truth", () => {
    const w = sloop(tided(4));
    const truth = tideTurns(w, w.t, 13 * HOUR), his = masterTides(w)!;
    for (const kind of ["high", "low"] as const) {
      expect(Math.abs(his[kind] - truth.find((x) => x.kind === kind)!.t)).toBeLessThanOrEqual(1800);
    }
  });

  it("says whether the tide makes or ebbs, and the next high and low water by the clock", () => {
    expect(tideAnswer(sloop(tided(4)))).toMatch(/^The tide's (making|ebbing), sir: (high|low) water about [a-z' ]+, and (low|high) water about [a-z' ]+\.$/);
  });

  it("has none to give on a coast without a tide, or on open water", () => {
    expect(tideAnswer(sloop(tided(0)))).toBe("There's no tide to speak of here, sir.");
    expect(tideAnswer(sloop())).toBe("There's no tide to speak of here, sir.");
  });

  it("is understood and answered on deck", () => {
    const s = createSession(sloop(tided(4)), { autoPause: "off" });
    expect(execute(s, "when is high water?").join("\n")).toMatch(/^Master: The tide's (making|ebbing), sir: /);
    expect(execute(s, "how much water have we?").join("\n")).toMatch(/^Master: We've had no cast this while, sir/);
  });
});
