/**
 * The raid played from the career is the career's day (J6, the agent's UAT of mission 2, finding 4): the career's
 * ship and her name, the week's day for its date, d'Auvergne's orders rather than Smith's, the day's wind and sea,
 * Erquy roused if the week has roused it, and a seed drawn from the week's own, so the same day played again is the
 * same night. Away from the career the level keeps its own day, on which par and the demos are measured.
 */
import { describe, expect, it } from "vitest";
import { careerDaySeed, raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { createWeek, dayEpoch } from "../../src/exercise/week.ts";
import { REST } from "../../src/exercise/week-attention.ts";
import { ours } from "../../src/orders/world.ts";
import { raidLetter } from "../../src/present/raid-words.ts";
import { forceToKnots } from "../../src/weather/beaufort.ts";
import { windSea } from "../../src/weather/sea-state.ts";
import { COVE_FETCH } from "../../src/cli/landing-level.ts";

/** A career on the week's `day`, Erquy's attention at `erquy` (the ordinary watch if not given). */
function inTheWeek(day: number, erquy = REST): Career {
  const week = createWeek(3);
  week.day = day;
  week.attention.erquy = erquy;
  const c = newCareer("Thomas Hale");
  return { ...c, ship: { ...c.ship, name: "Vesper" }, path: ["a-particular-service"], service: { part: "week", landed: "landed", week } };
}

describe("the raid played from the career", () => {
  it("takes the career's ship, the week's day, the day's wind and sea, and d'Auvergne's orders", () => {
    const c = inTheWeek(2), day = c.service!.week!.weather[1]!;
    const o = raidOptionsFor(c, { night: true });
    expect(o).toMatchObject({ night: true, ship: "Vesper", day: 2, orders: "service" });
    expect(o.wind).toEqual({ from: day.from, kn: forceToKnots(day.force) });
    expect(o.waveHeight).toBeCloseTo(windSea(forceToKnots(day.force), day.from, COVE_FETCH), 6);
    expect(o.roused).toBeUndefined();

    const w = raidLevel(1, o);
    expect(ours(w).ship.name).toBe("Vesper");
    expect(w.epoch).toBe(dayEpoch(2));
    expect(w.wind.meanDir).toBeCloseTo(day.from, 6);
    expect(w.levelOrders!.from).toMatch(/d'Auvergne/);
    expect(w.levelOrders!.lines.join(" ")).not.toMatch(/convoy/);
    // The letter at the end goes to him, dated the day.
    const letter = raidLetter(w);
    expect(letter[0]).toBe("Your letter to Captain d'Auvergne:");
    expect(letter.join(" ")).toMatch(/His Majesty's Sloop Vesper, off the Cap d'Erquy, 1 December 1796\./);
    expect(raidLetter(raidLevel(1, { night: true }))[0]).toBe("Your letter to the admiral:");
  });

  it("finds Erquy roused when the week has its attention half way above the ordinary watch (ESTIMATE)", () => {
    expect(raidOptionsFor(inTheWeek(3, REST + 0.6 * (1 - REST))).roused).toBe(true);
    expect(raidOptionsFor(inTheWeek(3, REST + 0.3 * (1 - REST))).roused).toBeUndefined();
  });

  it("the royalist soldiers fit to go are aboard for it, and in a week without any nothing is said of them", () => {
    const c = inTheWeek(3, REST);
    expect(raidOptionsFor(c)).not.toHaveProperty("royalists");
    c.service!.week!.royalists = { came: 90, fit: 71, wounded: 12, dead: 7, missing: 0, left: 30 };
    expect(raidOptionsFor(c).royalists).toBe(71);
    expect(raidLevel(1, raidOptionsFor(c)).raidGround!.royalists).toBe(71);
    c.service!.week!.royalists!.fit = 0;
    expect(raidOptionsFor(c)).not.toHaveProperty("royalists");
  });

  it("draws its seed from the week: the same day the same night, another day or level another", () => {
    const a = inTheWeek(2), b = inTheWeek(2), c = inTheWeek(4);
    expect(careerDaySeed(a, "raid-night")).toBe(careerDaySeed(b, "raid-night"));
    expect(careerDaySeed(a, "raid-night")).not.toBe(careerDaySeed(c, "raid-night"));
    expect(careerDaySeed(a, "raid-night")).not.toBe(careerDaySeed(a, "raid"));
    expect(careerDaySeed(newCareer("No Week"), "raid")).toBeNull();
  });

  it("away from the career keeps the level's own day", () => {
    const c = newCareer("Test");
    expect(raidOptionsFor(c, { night: true })).toEqual({ night: true });
    const w = raidLevel(1, { night: true });
    expect(ours(w).ship.name).toBe("Albatross");
    expect(w.levelOrders!.from).toMatch(/Sidney Smith/);
  });
});
