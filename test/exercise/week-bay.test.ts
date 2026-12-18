/**
 * The bay as the week sees it (docs/design/the-week.md, model 2; WK2): districts, stations and passages.
 */
import { describe, expect, it } from "vitest";
import { DISTRICTS, OFFING, passageHours, passageLine, reachable, stationAt, DAY_HOURS } from "../../src/exercise/week-bay.ts";
import { place } from "../../src/coast/places.ts";
import { USUAL_VISIBILITY } from "../../src/weather/visibility.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

describe("the bay's districts", () => {
  it("are six, west to east, the cove's (Erquy's) among them, each with its post and its station off it", () => {
    expect(DISTRICTS.map((d) => d.id)).toEqual(["brehat", "saint-quay", "saint-brieuc", "erquy", "frehel", "saint-cast"]);
    for (const d of DISTRICTS) {
      expect(place(d.post).kind).toBe("post");
      for (const h of d.harbours) expect(() => place(h)).not.toThrow();
    }
    const lons = DISTRICTS.map((d) => place(d.post).lon);
    expect([...lons].sort((a, b) => a - b)).toEqual(lons);
  });

  it("puts the offing out of sight of the land: over fifteen miles from every post, beyond the usual air's reach", () => {
    for (const d of DISTRICTS) {
      const nm = passageLine(OFFING, place(d.post)).nm;
      expect(nm).toBeGreaterThan(15);
      expect(nm * NAUTICAL_MILE).toBeGreaterThan(3 * USUAL_VISIBILITY);
    }
  });
});

describe("a day's passage, by the master's reckoning", () => {
  const westerly = { from: 270, force: 4 };

  it("is quicker with the wind free than to windward", () => {
    // From off Erquy, Saint-Cast lies to leeward (east) and Saint-Quay to windward (west), about as far.
    const lee = passageLine(stationAt("erquy"), stationAt("saint-cast")).nm, wind = passageLine(stationAt("erquy"), stationAt("saint-quay")).nm;
    expect(passageHours("erquy", "saint-cast", westerly) / lee).toBeLessThan(passageHours("erquy", "saint-quay", westerly) / wind);
  });

  it("takes a forenoon from the offing to Bréhat with an easterly, and most of the day beating to it in a westerly", () => {
    expect(passageHours("offing", "brehat", { from: 90, force: 4 })).toBeLessThan(4);
    const beat = passageHours("offing", "brehat", { from: 270, force: 4 });
    expect(beat).toBeGreaterThan(6);
    expect(beat).toBeLessThan(DAY_HOURS);
  });

  it("brings her in from the offing to any district within the day in a moderate breeze across the bay", () => {
    expect(reachable("offing", { from: 270, force: 4 }).length).toBe(7);
  });

  it("leaves Bréhat out of reach from Saint-Cast in a hard westerly: dead to windward, too far for the day", () => {
    const hard = { from: 270, force: 6 };
    expect(passageHours("saint-cast", "brehat", hard)).toBeGreaterThan(DAY_HOURS);
    expect(reachable("saint-cast", hard)).not.toContain("brehat");
    expect(reachable("saint-cast", hard)).toContain("saint-cast");
  });
});
