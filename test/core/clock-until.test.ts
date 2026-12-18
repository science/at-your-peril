/** A time of day as the captain names it, and how long until it comes round (J7 5: "call me at eight"). */
import { describe, expect, it } from "vitest";
import { secondsUntil } from "../../src/core/clock.ts";

/** Game time at a time of day on the first day (the game opens at 08:00). */
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;

describe("secondsUntil", () => {
  it("an hour in words or figures is the next time it comes round, morning or evening", () => {
    expect(secondsUntil(at(18, 10), "eight")).toBe(110 * 60);
    expect(secondsUntil(at(18, 10), "eight o'clock")).toBe(110 * 60);
    expect(secondsUntil(at(18, 10), "8")).toBe(110 * 60);
    expect(secondsUntil(at(21, 0), "eight")).toBe(11 * 3600);
  });

  it("the twenty-four hour clock, with or without the colon", () => {
    expect(secondsUntil(at(18, 10), "20:00")).toBe(110 * 60);
    expect(secondsUntil(at(18, 10), "2000")).toBe(110 * 60);
    expect(secondsUntil(at(18, 10), "08:00")).toBe(13 * 3600 + 50 * 60);
    expect(secondsUntil(at(18, 10), "19:45")).toBe(95 * 60);
  });

  it("the part of the day, halves and quarters, noon and midnight", () => {
    expect(secondsUntil(at(18, 10), "eight in the morning")).toBe(13 * 3600 + 50 * 60);
    expect(secondsUntil(at(9, 0), "eight in the evening")).toBe(11 * 3600);
    expect(secondsUntil(at(18, 10), "half past seven")).toBe(80 * 60);
    expect(secondsUntil(at(18, 10), "a quarter to eight")).toBe(95 * 60);
    expect(secondsUntil(at(18, 10), "midnight")).toBe(5 * 3600 + 50 * 60);
    expect(secondsUntil(at(9, 0), "noon")).toBe(3 * 3600);
  });

  it("nothing for words that are no time", () => {
    expect(secondsUntil(0, "the morning watch")).toBeNull();
    expect(secondsUntil(0, "25:00")).toBeNull();
    expect(secondsUntil(0, "thirteen")).toBeNull();
  });
});
