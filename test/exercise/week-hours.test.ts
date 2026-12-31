/** The clock of a week that goes by hours (docs/design/the-weeks-plan-as-built.md; T290, WP1). */
import { describe, expect, it } from "vitest";
import { clockOf, dayOf, eightOn, endOf, highsIn, lightAt, moonsIn, nightOn, timeWords, waited } from "../../src/exercise/week-hours.ts";
import { createWeek } from "../../src/exercise/week.ts";

const week = createWeek(1, 28, { hours: true });

describe("the clock of the week", () => {
  it("counts from the midnight before the first day, and a day runs from eight to eight", () => {
    expect([dayOf(8), dayOf(31.9), dayOf(32)]).toEqual([1, 1, 2]);
    expect([eightOn(1), eightOn(3)]).toEqual([8, 56]);
    expect(clockOf(26)).toBe(26); expect(clockOf(24 + 20)).toBe(20);
    expect(timeWords(8)).toBe("eight o'clock in the morning"); expect(timeWords(24 + 20.5)).toBe("half past eight in the evening");
  });
  it("ends at six in the evening of the 6th of December, whichever the night of the landing was", () => {
    expect(endOf(week)).toBe(7 * 24 + 18); expect(endOf(createWeek(1, 29, { hours: true }))).toBe(6 * 24 + 18);
  });
  it("begins at eight on the first morning with nothing laid off; and an older week has no hour", () => {
    expect(week.hours).toEqual({ at: 8, legs: [] }); expect(week.three).toEqual({});
    expect(createWeek(1, 28, { three: true }).hours).toBeUndefined();
  });
  it("draws the same wind as a week of three choices, and gives the last morning the day before's", () => {
    const old = createWeek(1, 28, { three: true });
    expect(week.weather.slice(0, 7)).toEqual(old.weather); expect(week.weather[7]).toEqual(old.weather[6]); expect(week.temptations).toEqual(old.temptations);
  });
  it("has the sun of a Breton winter: down about four, dark by half past five, light again after six", () => {
    const n = nightOn(week, 1);
    expect(n.sunset).toBeGreaterThan(15.8); expect(n.sunset).toBeLessThan(16.4); expect(n.dusk).toBeGreaterThan(n.sunset + 0.4); expect(n.dark).toBeGreaterThan(17); expect(n.dark).toBeLessThan(17.6);
    expect(n.first).toBeGreaterThan(30); expect(n.first).toBeLessThan(30.7); expect(n.sunrise).toBeGreaterThan(31.3); expect(n.sunrise).toBeLessThan(32);
    expect([lightAt(week, 12), lightAt(week, n.dusk), lightAt(week, 23)]).toEqual(["day", "dusk", "dark"]);
  });
  it("waits for the light to go, for the dark, for the moon and for an hour; and not at all for what is come already", () => {
    const n = nightOn(week, 1);
    expect(waited(week, "dusk", 14)).toBeCloseTo(n.dusk, 1); expect(waited(week, "dark", 14)).toBeCloseTo(n.dark, 1);
    expect(waited(week, "dark", 22)).toBe(22); expect(waited(week, "dark", 8.5)).toBeCloseTo(n.dark, 1); expect(waited(week, "dark", 31.9)).toBeCloseTo(nightOn(week, 2).dark, 1);
    expect(waited(week, { at: 21 }, 14)).toBe(21); expect(waited(week, { at: 12 }, 14)).toBe(14);
  });
  it("has the moon in the evenings, and later each night, and two high waters in a day", () => {
    const evenings = moonsIn(week, 8, endOf(week)); expect(evenings.length).toBeGreaterThan(3);
    const last = evenings.at(-1)!, before = evenings.at(-2)!; expect(clockOf(last.from) - clockOf(before.from)).toBeLessThan(3);
    expect(waited(week, "moon", before.from + 1)).toBeCloseTo(before.to, 0);
    const highs = highsIn(week, 8, endOf(week)); expect(highs.length).toBeGreaterThan(13); highs.slice(1).forEach((h, i) => { expect(h - highs[i]!).toBeGreaterThan(11.5); expect(h - highs[i]!).toBeLessThan(13.5); });
  });
});
