import { describe, expect, it } from "vitest";
import { captainOf, createCaptain, lookOf } from "../../src/orders/captain.ts";
import { CABLE } from "../../src/core/units.ts";
import { bestRange, codedAnswer, oddsOf, planOn, rangeFor, rulesAnswer, ruleFactsOf, strategyOn, wantsClose, type RuleFacts } from "../../src/orders/captain-rules.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { shamFight } from "./support.ts";

describe("the coded rules on a plain record of the facts (captain-by-the-labels.md, L1)", () => {
  it("answer every decision of a fight the same from the record as from his whole look", () => {
    const { w, circe } = shamFight();
    const me = ours(w);
    me.officer = createCaptain("circe", { believes: "raw", temperament: "careful" });
    let n = 0;
    for (const end = w.t + 1200; w.t < end;) {
      stepWorld(w);
      for (const v of [circe, me]) {
        const c = captainOf(v), d = c?.pending;
        if (!c || !d) continue;
        const l = lookOf(w, v, c)!;
        const rf = ruleFactsOf(l, d);
        expect(JSON.parse(JSON.stringify(rf))).toEqual(rf); // a plain record, kept as JSON
        expect(rulesAnswer(rf)).toEqual(codedAnswer(l, d));
        n++;
      }
    }
    expect(n).toBeGreaterThan(20);
  });
});

describe("whether to fight close, by the odds at long range (captain-by-the-labels.md, L2)", () => {
  it("the Circe closes against the Apollo, whatever she believes of the Apollo's people: she is the worse off at long range", () => {
    for (const believes of ["smart", "raw", "unknown"] as const) {
      const { w, circe, captain } = shamFight({ captain: { believes } });
      const l = lookOf(w, circe, captain)!;
      expect(oddsOf(l).long, believes).toBeLessThan(1);
      expect(wantsClose(l), believes).toBe(true);
    }
  });

  it("the Apollo keeps the range, believing the Circe's people smart or raw: she is the better off at long range", () => {
    for (const believes of ["smart", "raw"] as const) {
      const { w } = shamFight();
      const me = ours(w);
      me.officer = createCaptain("circe", { believes });
      const l = lookOf(w, me, captainOf(me)!)!;
      expect(oddsOf(l).long, believes).toBeGreaterThanOrEqual(1);
      expect(wantsClose(l), believes).toBe(false);
      expect(bestRange(l), believes).toBeGreaterThan(3 * CABLE);
    }
  });

  it("two equal ships keep the range", () => {
    const { w, circe } = shamFight();
    circe.cls = APOLLO;
    circe.ship.crew = { ...ours(w).ship.crew };
    const me = ours(w);
    me.officer = createCaptain("circe", { believes: "unknown" });
    const l = lookOf(w, me, captainOf(me)!)!;
    l.skill = { ...l.skill, gunnery: 0.5 };
    expect(oddsOf(l).long).toBeCloseTo(1, 5);
    expect(wantsClose(l)).toBe(false);
  });

  it("a ship that closes means to fight close in, nearer if eager; one that keeps the range, within her long guns' reach", () => {
    const { w, circe, captain } = shamFight();
    expect(bestRange(lookOf(w, circe, captain)!)).toBeCloseTo(1.75 * CABLE);
    captain.temperament = "careful";
    expect(bestRange(lookOf(w, circe, captain)!)).toBeCloseTo(3 * CABLE);
  });
});

/** A record of the facts for a test: the Circe against the Apollo, at long range, unhurt, neither raking. */
function facts(o: Partial<RuleFacts> = {}): RuleFacts {
  return {
    about: "plan", why: "review", options: ["close", "engage-abeam", "stand-off", "weather-gauge", "haul-off"], held: null, strategy: "close", temperament: "eager",
    range: 6 * CABLE, band: "long", gauge: "hers", cpa: { inSeconds: -1, distance: 6 * CABLE }, iRake: false, iWillRake: false, sheRakes: false, sheWillRake: false,
    odds: { long: 0.3, close: 0.6 }, reach: 1100, out: { mine: 0, hers: 0 }, ...o,
  };
}
const CLOSER = { long: 0.3, close: 0.6 }, RANGER = { long: 1.3, close: 1.4 };

describe("his strategy (captain-by-the-labels.md, L3)", () => {
  it("a ship that closes takes close, whatever her temperament or the gauge", () => {
    for (const temperament of ["eager", "careful"] as const) for (const gauge of ["mine", "hers", "even"] as const) {
      expect(strategyOn(facts({ about: "strategy", odds: CLOSER, temperament, gauge })), `${temperament} ${gauge}`).toBe("close");
    }
  });

  it("a ship that keeps the range takes the weather gauge when she holds it, and fights from leeward when she does not", () => {
    for (const temperament of ["eager", "careful"] as const) {
      expect(strategyOn(facts({ about: "strategy", odds: RANGER, temperament, gauge: "mine" }))).toBe("weather-gauge");
      expect(strategyOn(facts({ about: "strategy", odds: RANGER, temperament, gauge: "hers" }))).toBe("leeward");
      expect(strategyOn(facts({ about: "strategy", odds: RANGER, temperament, gauge: "even" }))).toBe("leeward");
    }
  });
});

describe("his plan by the seven rules (captain-by-the-labels.md, L4)", () => {
  const ALL = ["close", "engage-abeam", "stand-off", "weather-gauge", "rake", "bring-to-bear", "haul-off"];

  it("1. too close, or about to be inside the half-cable limit: haul off", () => {
    expect(planOn(facts({ options: ALL, band: "too-close", range: 0.6 * CABLE }))).toBe("haul-off");
    expect(planOn(facts({ options: ALL, band: "close", range: 1.2 * CABLE, cpa: { inSeconds: 40, distance: 0.5 * CABLE } }))).toBe("haul-off");
  });

  it("2. a raking chance, by the facts or by why he was asked: rake", () => {
    expect(planOn(facts({ options: ALL, iWillRake: true }))).toBe("rake");
    expect(planOn(facts({ options: ALL, why: "rake-chance" }))).toBe("rake");
    expect(planOn(facts({ options: ALL, odds: RANGER, why: "rake-chance", band: "carronade", range: 2.5 * CABLE }))).toBe("rake");
  });

  it("3. she rakes him or is about to, by the facts or by why he was asked: bring the broadside to bear, else haul off", () => {
    expect(planOn(facts({ options: ALL, sheWillRake: true }))).toBe("bring-to-bear");
    expect(planOn(facts({ options: ALL, why: "raked" }))).toBe("bring-to-bear");
    expect(planOn(facts({ options: ALL.filter((o) => o !== "bring-to-bear"), why: "raked" }))).toBe("haul-off");
  });

  it("4. whether he closes is by the odds at long range: the same facts, a closer closes and a ranger does not", () => {
    expect(planOn(facts({ options: ALL, odds: CLOSER }))).toBe("close");
    expect(planOn(facts({ options: ALL, odds: RANGER }))).not.toBe("close");
  });

  it("5. a ship that closes: badly hurt with her hardly touched, haul off; within carronade range, engage abeam; else close", () => {
    const o = { options: ALL, odds: CLOSER };
    expect(planOn(facts({ ...o, out: { mine: 0.22, hers: 0.05 } }))).toBe("haul-off");
    expect(planOn(facts({ ...o, out: { mine: 0.22, hers: 0.1 } }))).toBe("close");
    expect(planOn(facts({ ...o, band: "carronade", range: 2.5 * CABLE }))).toBe("engage-abeam");
    expect(planOn(facts({ ...o, band: "close", range: 1.3 * CABLE }))).toBe("engage-abeam");
    for (const temperament of ["eager", "careful"] as const) expect(planOn(facts({ ...o, temperament, strategy: "weather-gauge" }))).toBe("close");
  });

  it("6. a ship that keeps the range: within carronade range, haul off unless she is nearly beaten; else eager engages abeam, careful stands off", () => {
    const o = { options: ALL, odds: RANGER, strategy: "weather-gauge" as const };
    expect(planOn(facts({ ...o, band: "carronade", range: 2.5 * CABLE }))).toBe("haul-off");
    expect(planOn(facts({ ...o, band: "close", range: 1.3 * CABLE, out: { mine: 0.05, hers: 0.21 } }))).toBe("engage-abeam");
    expect(planOn(facts({ ...o, temperament: "eager" }))).toBe("engage-abeam");
    expect(planOn(facts({ ...o, temperament: "careful" }))).toBe("stand-off");
    expect(planOn(facts({ ...o, temperament: "careful", gauge: "hers", strategy: "leeward" }))).toBe("stand-off");
  });

  it("7. never the weather-gauge plan: he keeps the gauge he has by his strategy, and does not work to win it", () => {
    for (const odds of [CLOSER, RANGER]) for (const temperament of ["eager", "careful"] as const) {
      expect(planOn(facts({ options: ALL, odds, temperament, gauge: "hers", strategy: "weather-gauge" }))).not.toBe("weather-gauge");
    }
  });
});

describe("going in to finish her (captain-by-the-labels.md, the user's choice 2026-12-08)", () => {
  const ALL = ["close", "engage-abeam", "stand-off", "weather-gauge", "haul-off"];
  const o = { options: ALL, odds: RANGER, strategy: "weather-gauge" as const };

  it("a ship that keeps the range closes once she has a tenth of her people out and twice his share", () => {
    expect(planOn(facts({ ...o, out: { mine: 0.04, hers: 0.1 } }))).toBe("close");
    expect(planOn(facts({ ...o, temperament: "careful", out: { mine: 0, hers: 0.12 } }))).toBe("close");
    expect(planOn(facts({ ...o, band: "carronade", range: 2.5 * CABLE, out: { mine: 0.04, hers: 0.1 } }))).toBe("engage-abeam");
    expect(rangeFor({ odds: RANGER, temperament: "eager", reach: 1100, out: { mine: 0.04, hers: 0.1 } })).toBeCloseTo(1.75 * CABLE);
  });

  it("not before: under a tenth, or not twice as hurt as he is", () => {
    expect(planOn(facts({ ...o, out: { mine: 0, hers: 0.08 } }))).toBe("engage-abeam");
    expect(planOn(facts({ ...o, out: { mine: 0.06, hers: 0.1 } }))).toBe("engage-abeam");
    expect(planOn(facts({ ...o, band: "carronade", range: 2.5 * CABLE, out: { mine: 0.06, hers: 0.1 } }))).toBe("haul-off");
    expect(rangeFor({ odds: RANGER, temperament: "eager", reach: 1100, out: { mine: 0.06, hers: 0.1 } })).toBeCloseTo(3.5 * CABLE);
  });
});
