/**
 * The pickup played from the career is the career's day (J6, the agent's UAT of mission 2: the levels it plays drew
 * their own seed and kept their own weather). The pickup is the seventh night, the evening after the week's last
 * morning, so the wind is that morning's, the sea at least what that wind raises, and the seed is drawn from the
 * week's own, as for the raid. Away from the career the level keeps its own light westerly.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pickupOptionsFor } from "../../src/cli/career-day.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { COVE_FETCH, pickupLevel } from "../../src/cli/landing-level.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { createWeek, WEEK_DAYS } from "../../src/exercise/week.ts";
import { forceToKnots } from "../../src/weather/beaufort.ts";
import { windSea } from "../../src/weather/sea-state.ts";
import { SURF_MOST } from "../../src/orders/landing.ts";

function atPickup(): Career {
  const week = createWeek(3);
  week.day = WEEK_DAYS + 1;
  return { ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "pickup", landed: "landed", week } };
}

describe("the pickup played from the career", () => {
  it("takes the week's last morning's wind and the sea it raises", () => {
    const c = atPickup(), last = c.service!.week!.weather[WEEK_DAYS - 1]!, kn = forceToKnots(last.force);
    const o = pickupOptionsFor(c)!;
    expect(o.wind).toEqual({ from: last.from, kn });
    const w = pickupLevel(1, 6, o);
    expect(w.wind.meanDir).toBeCloseTo(last.from, 6);
    expect(w.sea.waveHeight).toBeGreaterThanOrEqual(windSea(kn, last.from, COVE_FETCH) - 1e-9);
    expect(pickupOptionsFor(newCareer("No Week"))).toBeNull();
  });

  it("the wind goes on changing over the four nights, and some night of them the boat can go in (T218: a gale on all four, played twice)", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const c = atPickup(), week = createWeek(seed);
      week.day = WEEK_DAYS + 1;
      week.weather[WEEK_DAYS - 1] = { from: 247, force: 6 };
      const nights = ([6, 7, 8, 9] as const).map((pickupNight) => pickupOptionsFor({ service: { ...c.service!, week, pickupNight } })!.wind!);
      expect(new Set(nights.map((n) => `${n.from} ${n.kn}`)).size, `seed ${seed}`).toBeGreaterThan(1);
      expect(Math.min(...nights.map((n) => windSea(n.kn, n.from, COVE_FETCH))), `seed ${seed}`).toBeLessThan(SURF_MOST);
    }
  });

  // Its seed is the career's for the level (careerLevelSeed, j6-more), given by the caller; only a raid taken from the
  // week's morning keeps the week's.
  it("from the career's store, the week's wind, with the seed it is given", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-pickup-"));
    const c = atPickup();
    careerStore("hale", dir).save(c);
    const r = startLevel("pickup", { seed: 99, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    expect(r.session.meta.seed).toBe(99);
    const w = r.session.clock.world, last = c.service!.week!.weather[WEEK_DAYS - 1]!;
    expect(w.wind.meanDir).toBeCloseTo(last.from, 6);
    expect(r.session.meta.pickup).toMatchObject({ wind: { from: last.from } });
  });

  it("away from the career keeps the level's own light westerly", () => {
    expect(pickupLevel(1, 6).wind.meanDir).toBeCloseTo(270, 6);
  });
});
