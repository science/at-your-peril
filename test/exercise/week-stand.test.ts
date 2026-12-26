/**
 * The passage of a day and a night (docs/design/the-council.md, "As built"; T227, C3): on a morning when a place is out of reach, she may
 * stand for it out of sight of the land, and be off it at daylight. And what a man ashore says that is not so, which is kept as such in the week.
 */
import { describe, expect, it } from "vitest";
import { choiceLabel, weekChart } from "../../src/exercise/week-chart.ts";
import { createWeek, weekDays, type Week } from "../../src/exercise/week.ts";
import { dayDone, morningChoices, reportDay } from "../../src/exercise/week-day.ts";
import { REST } from "../../src/exercise/week-attention.ts";

/** From Saint-Cast, with a gale of wind in the west: Bréhat is eleven and a half hours to windward. */
function far(): Week {
  const w = createWeek(1);
  w.weather = w.weather.map(() => ({ from: 270, force: 6 }));
  w.temptations = []; w.station = "saint-cast";
  return w;
}
const STAND = { kind: "stand", district: "brehat" } as const;

describe("a place she cannot be off by the evening", () => {
  it("may be stood for all day and all night, to be off it at daylight; and one she can reach is not", () => {
    const cs = morningChoices(far());
    expect(cs).toContainEqual(STAND);
    expect(cs).not.toContainEqual({ kind: "stand", district: "erquy" });
    expect(choiceLabel(far(), STAND)).toBe("Stand for Bréhat all day and all night, and be off it at daylight tomorrow.");
    expect(weekChart(far()).places[0]).toMatchObject({ reach: false, things: [{ choice: STAND }] });
  });

  it("is not offered on the last morning, nor with the wind blowing onto the land, nor when the night is not long enough", () => {
    const last = far(); last.day = weekDays(last);
    const lee = far(); lee.weather[0] = { from: 350, force: 2 };
    const calm = far(); calm.weather[0] = { from: 280, force: 2 };
    for (const w of [last, lee, calm]) expect(morningChoices(w).some((c) => c.kind === "stand" && c.district === "brehat")).toBe(false);
  });

  it("costs the day, is seen by nobody, and has her off it the next morning", () => {
    const w = far(); w.wounded = 2;
    const r = reportDay(w, STAND);
    expect(r.outcome).toBe("stood");
    expect(r.words).toMatch(/^First lieutenant: We kept the sea all day.*Bréhat.*daylight/);
    expect(w.station).toBe("brehat");
    expect(Object.values(w.attention)).toEqual(Object.values(w.attention).map(() => REST));
    expect(w.wounded, "nobody mends beating to windward").toBe(2);
    expect(dayDone(w.log[0]!, w)).toBe("stood for Bréhat through the day and the night");
    const c = weekChart(w);
    expect(c.places[0]!.hoursWords).toBe("she lies off it now");
    expect(c.places[0]!.known, "nothing was learned there").toHaveLength(1);
  });

  it("does not bring the corvette after her", () => {
    const w = far(); w.corvette = { from: 1, searching: "erquy" };
    reportDay(w, STAND);
    expect(w.corvette.searching).toBe("erquy");
  });
});

describe("a fisherman who says what is not so", () => {
  /** What the fisherman said, over many weeks of a coast at its ordinary watch. */
  const said = Array.from({ length: 200 }, (_, i) => {
    const w = createWeek(i + 1); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); w.temptations = [];
    reportDay(w, { kind: "look", district: "saint-brieuc", harbour: "le-legue" });
    return w.known.find((k) => k.how === "fisherman");
  }).filter((k) => !!k);

  it("sometimes has soldiers where there are none, and the week says that it is false", () => {
    const lies = said.filter((k) => k.false);
    expect(lies.length).toBeGreaterThan(5); expect(lies.length).toBeLessThan(said.length / 2);
    for (const k of lies) { expect(k.about).toBeTruthy(); expect(k.text).toMatch(/soldiers/); }
  });
  it("never says that a coast is quiet when it is roused, which might cost men", () => {
    for (let s = 1; s < 80; s++) {
      const w = createWeek(s); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); w.attention["saint-quay"] = 0.8;
      reportDay(w, { kind: "look", district: "saint-brieuc", harbour: "le-legue" });
      for (const k of w.known.filter((x) => x.how === "fisherman")) expect(k).toMatchObject({ about: "saint-quay" });
    }
  });
});
