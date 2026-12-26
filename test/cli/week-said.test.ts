/** What is typed at the week's chart: places, and the day's choice outright (docs/design/the-council.md, C1). */
import { describe, expect, it } from "vitest";
import { readWeek } from "../../src/cli/week-said.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";

function week(change: (w: Week) => void = () => {}): Week {
  const w = createWeek(1);
  w.weather = w.weather.map(() => ({ from: 270, force: 4 }));
  w.temptations = [];
  change(w);
  return w;
}
/** What is read of a line: the choice in short, or the place it opens, with why. */
function read(line: string, w = week()): string | null {
  const s = readWeek(weekChart(w), line, w);
  if (!s) return null;
  if ("told" in s) return s.told;
  if ("place" in s) return `at ${s.place.id}${s.why ? `: ${s.why}` : ""}`;
  return Object.values(s.thing.choice).join(" ");
}

describe("a line typed at the chart of the bay", () => {
  it("reads every choice in the words it is offered in", () => {
    const w = week((x) => {
      x.temptations = [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", known: 1, state: "there" }, { id: "convoy", kind: "convoy", district: "erquy", harbour: "erquy", known: 1, state: "there" }];
      x.weather[0] = { from: 270, force: 6, blow: true };
    });
    const c = weekChart(w);
    for (const t of [...c.apart, ...c.places.flatMap((p) => p.things)]) expect(readWeek(c, t.label, w)).toEqual({ thing: t });
  });

  it("opens a place by its name, with or without its accents, and by what is marked in it", () => {
    expect(["Bréhat", "brehat", "saint quay", "St Quay", "binic", "cap d'erquy", "Fort-la-Latte", "saint-brieuc"].map((l) => read(l))).toEqual(
      ["at brehat", "at brehat", "at saint-quay", "at saint-quay", "at saint-quay", "at erquy", "at frehel", "at saint-brieuc"]);
  });

  it("takes the day's choice outright", () => {
    expect(read("raid erquy")).toBe("raid erquy erquy");
    expect(read("raid the pointe du roselier")).toBe("raid saint-brieuc roselier");
    expect(read("raid fort la latte")).toBe("raid frehel la-latte");
    expect(read("look into binic")).toBe("look saint-quay binic");
    expect(read("look into saint-quay")).toBe("look saint-quay saint-quay");
    expect(read("look into saint-brieuc")).toBe("look saint-brieuc le-legue");
    expect(read("show her off fréhel, please")).toBe("show frehel");
    expect(read("lie in the offing")).toBe("offing");
  });

  it("cuts out the vessel named, if she is known of", () => {
    const w = week((x) => { x.temptations = [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", known: 1, state: "there" }]; });
    expect(read("cut out the privateer", w)).toBe("take saint-quay privateer");
    expect(read("cut out the lugger in Saint-Quay", w)).toBe("take saint-quay privateer");
    expect(read("cut out the privateer")).toBeNull();
  });

  it("says why, at the place, when it cannot be done there", () => {
    expect(read("raid saint-cast")).toBe("at saint-cast: The chart gives no battery at Saint-Cast.");
    expect(read("look into fréhel")).toBe("at frehel: The chart gives no harbour at Fréhel to look into.");
    expect(read("raid bréhat", week((x) => { x.targets.brehat = "destroyed"; }))).toBe("at brehat: The battery at Bréhat is destroyed already.");
    expect(read("raid bréhat", week((x) => { x.station = "saint-cast"; x.weather[0] = { from: 270, force: 6 }; }))).toBe("at brehat");
  });

  it("does not guess at anything else", () => {
    for (const l of ["", "the battery", "raid", "look about", "hello", "ride out the blow", "tack ship"]) expect(read(l), l).toBeNull();
  });
});
