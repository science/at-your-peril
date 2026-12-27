/**
 * T170 step 3 (docs/design/the-jersey-nights.md): the week runs from the morning after the landing to the morning of
 * the 5th of December, the pickup's first night the 6th: seven days from a landing on the 28th, six from the 29th, five from the 30th.
 */
import { describe, expect, it } from "vitest";
import { createWeek, dayEpoch, weekDays } from "../../src/exercise/week.ts";
import { dayName } from "../../src/exercise/week-day.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { landingEnded, SERVICE } from "../../src/exercise/service.ts";

const atLanding = (night: 28 | 29 | 30): Career => ({ ...newCareer("Thomas Hale"), path: [SERVICE], service: { landingNight: night } });

describe("the week's length from the landing (T170)", () => {
  it("from the 29th's landing: six days, the 30th to the 5th, as before", () => {
    const w = createWeek(3);
    expect(weekDays(w)).toBe(6);
    expect(w.weather).toHaveLength(6);
    expect(dayName(1, false, w.first)).toBe("Wednesday 30 November");
    expect(new Date(dayEpoch(6, w.first)).getUTCDate()).toBe(5);
    expect(w.weather).toEqual(createWeek(3, 29).weather);
  });

  it("from the 28th's landing: seven days, the 29th to the 5th", () => {
    const w = createWeek(3, 28);
    expect(w.first).toBe(29);
    expect(weekDays(w)).toBe(7);
    expect(w.weather).toHaveLength(7);
    expect(dayName(1, false, w.first)).toBe("Tuesday 29 November");
    expect(new Date(dayEpoch(7, w.first)).getUTCDate()).toBe(5);
  });

  it("the career's week is made from the night landed", () => {
    expect(weekDays(landingEnded(atLanding(28), "landed", 3, null).service!.week!)).toBe(7);
    expect(weekDays(landingEnded(atLanding(29), "landed", 3, null).service!.week!)).toBe(6);
    const w = landingEnded(atLanding(30), "landed", 3, null).service!.week!;
    expect(weekDays(w)).toBe(5); expect(dayName(1, false, w.first)).toBe("Thursday 1 December"); expect(new Date(dayEpoch(5, w.first)).getUTCDate()).toBe(5);
  });

  it("an older week, saved with no first day, is the 30th's", () => {
    const { first: _none, ...old } = createWeek(3);
    expect(weekDays(old)).toBe(6);
  });
});

describe("the week's levels dated from its first morning (T170)", () => {
  it("the raid and the anchorage on the week's day: the 29th's week's day 2 is the 30th", async () => {
    const { raidOptionsFor } = await import("../../src/cli/raid-level.ts");
    const { anchorageOptionsFor } = await import("../../src/exercise/service.ts");
    const c = landingEnded(atLanding(28), "landed", 3, null);
    c.service!.week!.day = 2;
    const raid = raidOptionsFor(c);
    expect(new Date(dayEpoch(raid.day!, raid.first)).getUTCDate()).toBe(30);
    c.service!.pending = { choice: { kind: "anchorage" }, night: false } as never;
    const a = anchorageOptionsFor(c)!;
    expect(new Date(dayEpoch(a.day, a.first)).getUTCDate()).toBe(30);
  });
});
