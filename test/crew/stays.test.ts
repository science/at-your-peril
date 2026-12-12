/**
 * Will she stay? The master's judgement of a tack before he orders the helm down (out-of-irons.md,
 * the user's input): he sails her through it in his head, in the mean wind and his own guess at the
 * sea, and says whether she will come round or miss stays.
 */
import { describe, expect, it } from "vitest";
import { chanceOfStaying, goAbout, startTack, willStay } from "../../src/crew/manoeuvres.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CLOSE_HAULED, closeHauled, crippled, envOf, runScenario, type Scenario } from "./support.ts";

const judge = (s: Scenario, seed = 1) => willStay(s.ship, s.helm, APOLLO, envOf(s), CLOSE_HAULED, seed);
const missesInFact = (s: Scenario) => {
  const m = startTack(s.ship, envOf(s), CLOSE_HAULED);
  const { events } = runScenario(s, 900, { manoeuvre: m, until: (es) => es.some((e) => e.type === "MissedStays" || (e.type === "ManoeuvrePhase" && e.phase === "let go and haul")) });
  return events.some((e) => e.type === "MissedStays");
};

describe("the master's judgement whether she will stay", () => {
  it("in a fresh breeze under plain sail: she will", () => {
    for (let seed = 1; seed <= 4; seed++) expect(judge(closeHauled({ preset: "plain sail", windKn: 19, seed })), `seed ${seed}`).toBe(true);
  });

  it("with her fore topsail and jib split, in a light air and a swell: she will not", () => {
    for (let seed = 1; seed <= 6; seed++) expect(judge(crippled({ seed })), `seed ${seed}`).toBe(false);
  });

  it("his chance of her staying: certain in a fresh breeze, nothing with her canvas forward gone", () => {
    const fresh = closeHauled({ preset: "plain sail", windKn: 19 });
    expect(chanceOfStaying(fresh.ship, fresh.helm, APOLLO, envOf(fresh), CLOSE_HAULED, 1)).toBe(1);
    const s = crippled();
    expect(chanceOfStaying(s.ship, s.helm, APOLLO, envOf(s), CLOSE_HAULED, 1)).toBe(0);
  });

  it("touches nothing: the ship, her helm and the scenario's random stream are as they were", () => {
    const s = crippled();
    const before = structuredClone({ ship: s.ship, helm: s.helm, rng: s.rng });
    judge(s);
    expect({ ship: s.ship, helm: s.helm, rng: s.rng }).toEqual(before);
  });

  it("in a light air and a lumpy sea under all plain sail, where she misses now and then, he is mostly right", () => {
    let right = 0;
    const n = 10;
    for (let seed = 1; seed <= n; seed++) {
      const said = judge(closeHauled({ preset: "all plain sail", windKn: 5, waveHeight: 3, seed }), seed);
      right += Number(said === !missesInFact(closeHauled({ preset: "all plain sail", windKn: 5, waveHeight: 3, seed })));
    }
    expect(right).toBeGreaterThanOrEqual(7);
  }, 60_000);

  // A heavy swell left by a gale in a light breeze (the-first-command.md, "Missing stays"): the frigate
  // misses about one tack in two, half of them from a gust or a shift of wind as her head nears it. In
  // the mean wind he thinks her nearly certain; allowing for the wind's gusts and shifts, as he knows
  // them, his chance is near the truth.
  it("in a fluky wind he allows for its gusts and shifts, and his chance comes near what happens", () => {
    const n = 16, mean = { wind: { dir: 0, speed: 0 }, waveHeight: 3, current: { east: 0, north: 0 } };
    let steady = 0, fluky = 0, stayed = 0;
    for (let seed = 1; seed <= n; seed++) {
      const s = closeHauled({ preset: "plain sail", windKn: 10, waveHeight: 3, seed });
      const env = { ...mean, wind: { dir: s.wind.meanDir, speed: s.wind.meanSpeed } };
      steady += chanceOfStaying(s.ship, s.helm, APOLLO, env, CLOSE_HAULED, seed);
      fluky += chanceOfStaying(s.ship, s.helm, APOLLO, env, CLOSE_HAULED, seed, false, { wind: s.wind.params, samples: 10 });
      stayed += Number(!missesInFact(s));
    }
    expect(steady / n - stayed / n).toBeGreaterThan(0.15);
    // 0.2 since the rudder's drag (rudder-and-pitch.md): his forecast reads some 15 points high, 0.59 against 0.44 stayed.
    expect(Math.abs(fluky / n - stayed / n)).toBeLessThan(0.2);
  }, 120_000);
});

describe("the master's own tacks (goAbout)", () => {
  it("in a fresh breeze he tacks", () => {
    const s = closeHauled({ preset: "plain sail", windKn: 19 });
    const m = goAbout(s.ship, s.helm, APOLLO, envOf(s), CLOSE_HAULED);
    expect(m.kind).toBe("tack");
    expect(m.insteadOfTack).toBeUndefined();
  });

  it("with her canvas forward gone in a light air he wears instead, and the wear says so as it begins", () => {
    const s = crippled();
    const m = goAbout(s.ship, s.helm, APOLLO, envOf(s), CLOSE_HAULED);
    expect(m).toMatchObject({ kind: "wear", phase: "up helm", insteadOfTack: true });
    const { events } = runScenario(s, 1, { manoeuvre: m });
    expect(events[0]).toEqual({ type: "WearsInstead" });
  });

  it("with no class to judge by, he tacks", () => {
    const s = crippled();
    expect(goAbout(s.ship, s.helm, undefined, envOf(s), CLOSE_HAULED).kind).toBe("tack");
  });
});
