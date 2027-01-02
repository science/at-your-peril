/**
 * The chart of the whole bay (docs/design/the-council.md, C1; T227): what the sheet shows on a morning of the week, and
 * what it never shows.
 */
import { describe, expect, it } from "vitest";
import { hoursWords, weekChart, type WeekChart } from "../../src/exercise/week-chart.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";
import { morningChoices, raidPlayed, reportDay } from "../../src/exercise/week-day.ts";
import { BATTERY_PLACES, COVE_AT, coveOf, DISTRICTS, passageHours, passageLine, stationAt } from "../../src/exercise/week-bay.ts";
import { chartedDepth } from "../../src/coast/coast.ts";
import { place } from "../../src/coast/places.ts";
import { loadCoast } from "../../src/cli/coast-file.ts";
import { fromLatLon } from "../../src/core/geo.ts";
import { companyOf, councilFacts } from "../../src/exercise/council-facts.ts";
import { isFar } from "../../src/exercise/council-plans.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";

/** A week whose every day is a moderate westerly, with nothing lying in its harbours but what is put there. */
function westerly(seed = 1, temptations: Week["temptations"] = []): Week {
  const w = createWeek(seed);
  w.weather = w.weather.map(() => ({ from: 270, force: 4 }));
  w.temptations = temptations;
  return w;
}
const at = (c: WeekChart, id: string) => c.places.find((p) => p.id === id)!;
const facts = (c: WeekChart, id: string) => at(c, id).known.map((f) => `${f.date ?? f.from}: ${f.words}`).join("\n");

describe("the chart of the bay on the first morning", () => {
  it("lays out the six places west to east, numbered, with miles and direction from the cove", () => {
    const c = weekChart(westerly());
    expect(c.places.map((p) => [p.n, p.name])).toEqual([[1, "Bréhat"], [2, "Saint-Quay"], [3, "Saint-Brieuc"], [4, "Erquy"], [5, "Fréhel"], [6, "Saint-Cast"]]);
    expect(at(c, "brehat").fromCove.words).toBe("24 miles northwest by west of the cove");
    expect(at(c, "erquy").fromCove.words).toBe("1 mile east-southeast of the cove");
    expect(at(c, "saint-cast").fromCove.words).toBe("9 miles east of the cove");
  });

  it("has her in the offing, the cove, and the night she goes back to it", () => {
    const c = weekChart(westerly());
    expect(c.ship).toMatchObject({ at: stationAt("offing"), words: "in the offing" });
    expect(c.cove.pickup).toBe("the night of Tuesday 6 December");
    expect(c.offing).toEqual(stationAt("offing"));
    for (const p of c.places) expect(p.off).toEqual(stationAt(p.id));
  });

  it("gives the master's hours to each place in this morning's wind, and says when she must beat for it", () => {
    const w = westerly(), c = weekChart(w);
    for (const p of c.places) expect(p.hours).toBeCloseTo(passageHours("offing", p.id, w.weather[0]!), 9);
    expect(at(c, "brehat").hoursWords).toBe("about seven and a half hours, beating to windward");
    expect(at(c, "erquy").hoursWords).toBe("about four hours");
  });

  it("offers at each place what the morning offers there, and the offing apart: together, exactly the morning's choices", () => {
    const w = westerly(), c = weekChart(w), all = [...c.apart, ...c.places.flatMap((p) => p.things)].map((t) => JSON.stringify(t.choice));
    expect(all.sort()).toEqual(morningChoices(w).map((x) => JSON.stringify(x)).sort());
    expect(c.apart.map((t) => t.label)).toEqual(["Lie in the offing, out of sight of the land."]);
    expect(at(c, "erquy").things.map((t) => t.label)).toEqual(["Show her off Erquy.", "Look into Erquy.", "Look into Dahouët.", "Raid the battery on the Cap d'Erquy."]);
  });

  it("says by the chart what is there, and what has not been looked into", () => {
    const c = weekChart(westerly());
    expect(facts(c, "erquy")).toBe("chart: A lookout post and a battery on the Cap d'Erquy, and the harbours of Erquy and Dahouët.");
    expect(["brehat", "saint-quay", "frehel", "saint-cast"].map((id) => at(c, id).known[0]!.words)).toEqual(["A lookout post, a battery, and a harbour.",
      "A lookout post on the Pointe de Plouézec, a battery at Saint-Quay, and the harbours of Saint-Quay and Binic.", "A lookout post on Cap Fréhel, and the guns of Fort-la-Latte.", "A lookout post and a harbour."]);
    expect(at(c, "erquy").unseen).toBe("Nobody has looked into the harbours of Erquy and Dahouët yet.");
    expect(at(c, "saint-brieuc").unseen).toBe("Nobody has looked into the harbour of Le Légué yet.");
    expect(at(c, "frehel").unseen).toBeUndefined();
  });
});

describe("a place she cannot reach by the evening", () => {
  it("stays on the chart with the master's reason, and nothing to do there today but stand for it through the night (T227)", () => {
    const w = westerly();
    w.station = "saint-cast";
    w.weather[0] = { from: 270, force: 6 };
    const p = at(weekChart(w), "brehat");
    expect(p).toMatchObject({ reach: false, things: [{ choice: { kind: "stand", district: "brehat" } }] });
    expect(p.why).toMatch(/^Master: About eleven and a half hours' beating to windward, sir/);
  });

  it("in a light wind, the reason is the wind", () => {
    const w = westerly();
    w.station = "saint-cast";
    w.weather[0] = { from: 90, force: 2 };
    expect(at(weekChart(w), "brehat").why).toMatch(/^Master: .*with no more wind than this/);
  });
});

describe("what is pencilled on it as it is learned", () => {
  it("what was seen in a harbour, and on what day; and where she has been", () => {
    const w = westerly(1, [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "there" }]);
    reportDay(w, { kind: "look", district: "saint-quay", harbour: "saint-quay" });
    reportDay(w, { kind: "look", district: "saint-quay", harbour: "binic" });
    const c = weekChart(w);
    expect(facts(c, "saint-quay")).toMatch(/Wednesday 30 November: We looked into Saint-Quay: a privateer lugger at anchor\./);
    expect(facts(c, "saint-quay")).toMatch(/Thursday 1 December: We looked into Binic: fishing boats, and seven Newfoundland ships laid up on the sand [^.]*\. A chasse-marée lay outside it\./);
    expect(at(c, "saint-quay").unseen).toBeUndefined();
    expect(at(c, "saint-quay").things.map((t) => t.label)).toContain("Cut out the privateer lugger in Saint-Quay.");
    expect(at(c, "saint-quay").hoursWords).toBe("she lies off it now");
    expect(c.track.map((t) => [t.date, t.station])).toEqual([["Wednesday 30 November", "saint-quay"], ["Thursday 1 December", "saint-quay"]]);
  });

  it("a battery blown up is struck through, and a vessel cut out is gone", () => {
    const w = westerly();
    raidPlayed(w, { kind: "raid", district: "erquy", battery: "erquy" }, { ended: "back", state: "destroyed", killed: 0, wounded: 1, missing: 0 });
    const c = weekChart(w), p = at(c, "erquy");
    expect(p.marks.find((m) => m.battery === "erquy")).toMatchObject({ destroyed: true });
    expect(facts(c, "erquy")).toMatch(/Wednesday 30 November: We destroyed the battery on the Cap d'Erquy\./);
    expect(p.things.some((t) => t.choice.kind === "raid")).toBe(false);
  });

  it("that he had seen no soldiers is told once with the evening, stands on the chart for the two mornings after, and is then old news", () => {
    const w = westerly(), quiet = { day: 1, how: "fisherman" as const, text: "A fisherman we stopped has seen no soldiers this week, sir: the coast is as it was." };
    w.known.push({ ...quiet });
    const on = (day: number) => { w.day = day; return weekChart(w).told.map((k) => k.day); };
    expect([2, 3, 4, 5].map(on)).toEqual([[], [1], [1], []]);
    w.known.push({ ...quiet, day: 2 });
    expect(on(4)).toEqual([2]);
  });

  it("what a fisherman said, on the place he spoke of", () => {
    // The first seed whose fisherman speaks of a place, by the week's own dice.
    for (let seed = 1; seed < 60; seed++) {
      const w = westerly(seed);
      w.attention["saint-quay"] = 0.9;
      reportDay(w, { kind: "look", district: "saint-brieuc", harbour: "le-legue" });
      const told = w.known.find((k) => k.how === "fisherman");
      if (!told) continue;
      expect(told.about).toBe("saint-quay");
      expect(at(weekChart(w), "saint-quay").known).toContainEqual({ from: "fisherman", day: 1, date: "Wednesday 30 November", words: told.text });
      return;
    }
    throw new Error("no fisherman in sixty weeks");
  });

  it("the craft that came out, and the corvette she kept away from", () => {
    const w = westerly();
    w.patrols.frehel = ["chasse-maree", "lugger"];
    reportDay(w, { kind: "show", district: "frehel" });
    w.corvette = { from: 1, searching: "erquy" };
    reportDay(w, { kind: "show", district: "erquy" });
    const c = weekChart(w);
    expect(facts(c, "frehel")).toMatch(/We showed her off Fréhel\. A chasse-marée and a lugger came out\./);
    expect(facts(c, "erquy")).toMatch(/Thursday 1 December: We kept away from the corvette off Erquy\./);
  });
});

describe("what is pencilled beside a harbour", () => {
  const seen = (w: Week, id: string) => weekChart(w).places.flatMap((p) => p.marks).find((m) => m.id === id)!.seen;

  it("the vessel seen there, or nothing armed, and the day; nothing beside a harbour not looked into", () => {
    const w = westerly(1, [{ id: "gun-boat", kind: "gun-boat", district: "erquy", harbour: "erquy", state: "there" }]);
    expect(seen(w, "erquy")).toBeUndefined();
    reportDay(w, { kind: "look", district: "erquy", harbour: "erquy" });
    reportDay(w, { kind: "look", district: "saint-quay", harbour: "binic" });
    expect(seen(w, "erquy")).toEqual({ words: "a gun-boat", date: "Wednesday 30 November" });
    expect(seen(w, "binic")).toEqual({ words: "nothing armed", date: "Thursday 1 December" });
    expect(seen(w, "dahouet")).toBeUndefined();
  });
  it("where her hull was hidden by the land, her masts and no more; and not made out, where the captain came down without it (T312)", () => {
    const w = westerly(1, []); reportDay(w, { kind: "look", district: "saint-quay", harbour: "binic" }); const l = w.log.at(-1)!;
    Object.assign(l, { missed: true, masts: "Two masts over the land. Her hull was not seen." }); expect(seen(w, "binic")).toEqual({ words: "masts, and no hull seen", date: "Wednesday 30 November" });
    delete l.masts; expect(seen(w, "binic")).toEqual({ words: "not made out", date: "Wednesday 30 November" });
  });
});

describe("what is never on it", () => {
  /** The week with everything changed that the captain has not been told. */
  function otherwise(w: Week): Week {
    const o = structuredClone(w);
    for (const d of DISTRICTS) { o.attention[d.id] = 1 - o.attention[d.id]; o.patrols[d.id] = ["gun-brig"]; }
    o.seed += 1000;
    o.corvette = { from: 1, searching: "erquy" };
    o.frigate = { from: 1 };
    o.temptations = [...o.temptations.filter((t) => t.known !== undefined), { id: "convoy", kind: "convoy", district: "erquy", harbour: "erquy", state: "there" }];
    for (let d = o.day; d < o.weather.length; d++) o.weather[d] = { from: 0, force: 6, blow: true };
    return o;
  }

  it("the French attention, what lies unseen, the warships, their craft, or tomorrow's weather: the chart is the same whatever they are", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = createWeek(seed);
      for (let day = 1; day <= 5; day++) {
        // Known temptations keep their ids: a convoy already known is left as it is.
        const o = otherwise(w);
        if (w.temptations.some((t) => t.kind === "convoy" && t.known !== undefined)) o.temptations.pop();
        expect(weekChart(o), `seed ${seed}, day ${day}`).toEqual(weekChart(w));
        const cs = morningChoices(w), looks = cs.filter((c) => c.kind === "look");
        reportDay(w, looks[(seed + day) % Math.max(1, looks.length)] ?? cs[0]!);
      }
    }
  });
});

describe("the master's hours in words", () => {
  it("are to the half hour", () => {
    expect([0, 0.3, 0.8, 1.4, 4.1, 7.3, 8.6].map((h) => hoursWords(h))).toEqual(["she lies off it now", "about half an hour", "about an hour", "about an hour and a half", "about four hours", "about seven and a half hours", "about eight and a half hours"]);
  });
});

describe("the cove, after the pilot's channel (T279)", () => {
  const channel = () => { const w = westerly(); w.royalists = royalistsOf(60); return w; };
  it("lies on the empty shore between Dahouët and Erquy, three miles from the guns there and farther from every other, and the older one where it was", () => {
    const c = weekChart(channel()), old = weekChart(westerly()), d = place("dahouet"), e = place("erquy");
    expect(old.cove).toMatchObject({ at: COVE_AT, where: "under the Cap d'Erquy" }); expect(c.cove.where).toBe("on the empty shore between Dahouët and Erquy");
    expect(c.cove.at.lon).toBeGreaterThan(d.lon); expect(c.cove.at.lon).toBeLessThan(e.lon);
    for (const [id, at] of Object.entries(BATTERY_PLACES)) { const { nm } = passageLine(c.cove.at, place(at)); if (id === "erquy") expect(Math.round(nm)).toBe(3); else expect(nm, id).toBeGreaterThan(7); }
    expect(c.places.map((p) => p.fromCove.words)).toEqual(["24 miles northwest by west of the cove", "12 miles west by north of the cove", "9 miles west-southwest of the cove", "3 miles northeast by east of the cove", "10 miles northeast by east of the cove", "11 miles east by north of the cove"]);
  });
  it("where a noise draws the soldiers off is still farther from it than where it brings them", () => {
    const miles = (far: boolean) => weekChart(channel()).places.filter((p) => isFar(p.id) === far).map((p) => p.fromCove.miles); expect(Math.min(...miles(true))).toBeGreaterThan(Math.max(...miles(false)));
  });
  it("is on the beach, by the survey: dry sand below it and land behind it", () => {
    const coast = loadCoast(), w = { origin: coast.origin, coast, t: 0 }, { lat, lon } = coveOf(channel()).at, deep = (by: number) => chartedDepth(w, fromLatLon(coast.origin, { lat: lat + by, lon }));
    expect(deep(0)).toBeLessThan(0); expect(deep(0)).toBeGreaterThan(-14); expect(deep(-0.006)).toBeLessThan(-14); expect(deep(0.01)).toBeGreaterThan(2);
  });
  it("is no place to anchor in a blow: she lies under the land, and nobody calls that the cove", () => {
    const w = channel(); w.weather[0] = { from: 270, force: 6, blow: true }; const c = weekChart(w); expect(c.apart.map((t) => t.label)).toContain("Ride out the blow at anchor close under the land.");
    expect(c.report.join(" ")).toMatch(/ride it out at anchor close under the land/); expect(reportDay(w, { kind: "anchorage" }).words).toMatch(/rode out the blow at anchor under the land/);
    expect(JSON.stringify([councilFacts(w, companyOf(null, w)), w.log])).not.toMatch(/(in|and) the cove/);
  });
});
