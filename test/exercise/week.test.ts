/**
 * The week (docs/design/the-week.md, WK1): its state, its days' dates and its weather, drawn by its seed.
 */
import { describe, expect, it } from "vitest";
import { createWeek, dayEpoch, isLeeShore, WEEK_DAYS } from "../../src/exercise/week.ts";

describe("the week's state", () => {
  it("is six days, the first the morning after the landing, 30 November 1796 at Erquy's eight o'clock", () => {
    const w = createWeek(1);
    expect(WEEK_DAYS).toBe(6);
    expect(w.day).toBe(1);
    expect(w.weather).toHaveLength(6);
    expect(new Date(dayEpoch(1)).toISOString()).toBe("1796-11-30T08:10:00.000Z");
    expect(new Date(dayEpoch(6)).toISOString()).toBe("1796-12-05T08:10:00.000Z");
  });

  it("draws the same week from the same seed, and another from another", () => {
    expect(createWeek(7)).toEqual(createWeek(7));
    expect(createWeek(7).weather).not.toEqual(createWeek(8).weather);
  });
});

describe("the week's weather", () => {
  const weeks = Array.from({ length: 200 }, (_, i) => createWeek(i + 1));

  it("blows from about west-south-west on the first day, a moderate breeze or less", () => {
    for (const w of weeks) {
      const d = w.weather[0]!;
      expect(Math.abs(((d.from - 247.5 + 540) % 360) - 180)).toBeLessThanOrEqual(22.5);
      expect(d.force).toBeGreaterThanOrEqual(3);
      expect(d.force).toBeLessThanOrEqual(4);
    }
  });

  it("holds its force between 2 and 6, changing by a step at most from one day to the next", () => {
    for (const w of weeks) for (let i = 0; i < w.weather.length; i++) {
      const f = w.weather[i]!.force;
      expect(f).toBeGreaterThanOrEqual(2);
      expect(f).toBeLessThanOrEqual(6);
      if (i > 0 && !w.weather[i]!.blow && !w.weather[i - 1]!.blow) expect(Math.abs(f - w.weather[i - 1]!.force)).toBeLessThanOrEqual(1);
    }
  });

  it("brings a lee shore (north-west to north-east) on one day at most, a blow, in about half the weeks", () => {
    let blows = 0;
    for (const w of weeks) {
      const lee = w.weather.filter((d) => isLeeShore(d.from));
      expect(lee.length).toBeLessThanOrEqual(1);
      if (lee.length) {
        expect(lee[0]!.blow).toBe(true);
        expect(lee[0]!.force).toBe(6);
        blows++;
      }
    }
    expect(blows).toBeGreaterThan(70);
    expect(blows).toBeLessThan(130);
  });

  it("names a lee shore by the wind's quarter", () => {
    expect(isLeeShore(0)).toBe(true);
    expect(isLeeShore(315)).toBe(true);
    expect(isLeeShore(45)).toBe(true);
    expect(isLeeShore(270)).toBe(false);
    expect(isLeeShore(90)).toBe(false);
  });
});
