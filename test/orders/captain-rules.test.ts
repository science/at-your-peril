import { describe, expect, it } from "vitest";
import { captainOf, createCaptain, lookOf } from "../../src/orders/captain.ts";
import { CABLE } from "../../src/core/units.ts";
import { CLOSE, TOO_CLOSE } from "../../src/orders/tactics.ts";
import { bestRange, ENGAGE_OUTSIDE, GRAPE_RANGE, GREAT_PART, losing, winning, CHASE_GAIN, CHASE_LONG, CHASE_WINDOW, codedAnswer, DOCTRINE, givesUpChase, pressesHome, oddsOf, planOn, rangeFor, reflexOn, rulesAnswer, ruleFactsOf, strategyOn, wantsClose, weighedAnswer, type Leaning, type RuleFacts } from "../../src/orders/captain-rules.ts";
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
    expect(rangeFor({ odds: RANGER, temperament: "eager", reach: 1100, out: { mine: 0.04, hers: 0.1 } })).toBeCloseTo(GRAPE_RANGE); // T67
  });

  it("not before: under a tenth, or not twice as hurt as he is", () => {
    expect(planOn(facts({ ...o, out: { mine: 0, hers: 0.08 } }))).toBe("engage-abeam");
    expect(planOn(facts({ ...o, out: { mine: 0.06, hers: 0.1 } }))).toBe("engage-abeam");
    expect(planOn(facts({ ...o, band: "carronade", range: 2.5 * CABLE, out: { mine: 0.06, hers: 0.1 } }))).toBe("haul-off");
    expect(rangeFor({ odds: RANGER, temperament: "eager", reach: 1100, out: { mine: 0.06, hers: 0.1 } })).toBeCloseTo(3.5 * CABLE);
  });
});

describe("a captain winning the exchange goes in to grape range to finish her; one losing it does not (T67)", () => {
  const ALL = ["close", "engage-abeam", "stand-off", "weather-gauge", "haul-off"];
  const o = { options: ALL, odds: RANGER, strategy: "weather-gauge" as const };
  const ranging = (r: RuleFacts) => rangeFor({ odds: r.odds, temperament: r.temperament, reach: r.reach, out: r.out, exchange: r.exchange, goingIn: r.goingIn });

  it("going in, he closes inside a cable and a half, where grape is loaded, and well outside the half-cable limit's margin", () => {
    expect(GRAPE_RANGE).toBeLessThan(CLOSE);
    expect(GRAPE_RANGE).toBeGreaterThanOrEqual(TOO_CLOSE + 0.5 * CABLE);
  });

  it("winning the exchange lately (she lost twice his share in ten minutes, and three in a hundred), his men in hand, he goes in before a tenth of hers are out", () => {
    const r = facts({ ...o, out: { mine: 0.02, hers: 0.05 }, exchange: { mine: 0.01, hers: 0.04, herFire: null } });
    expect(winning(r)).toBe(true);
    expect(planOn(r)).toBe("close");
    expect(ranging(r)).toBeCloseTo(GRAPE_RANGE);
    // A closer goes nearer than her own close range too.
    expect(ranging({ ...r, odds: CLOSER })).toBeCloseTo(GRAPE_RANGE);
  });

  it("her fire slackened to half of what it was while he holds his own, he goes in", () => {
    expect(winning(facts({ ...o, exchange: { mine: 0.01, hers: 0.01, herFire: 0.4 } }))).toBe(true);
    // Neither touched lately: her fire fell because she was out of reach or her guns did not bear (seed 15 went in so at 25 minutes).
    expect(winning(facts({ ...o, exchange: { mine: 0, hers: 0, herFire: 0 } }))).toBe(false);
    expect(winning(facts({ ...o, exchange: { mine: 0.01, hers: 0.01, herFire: 0.8 } }))).toBe(false);
    expect(winning(facts({ ...o, exchange: { mine: 0.03, hers: 0.01, herFire: 0.4 } }))).toBe(false); // he is taking the worse of it
  });

  it("losing the exchange lately, he does not go in, though she is the worse hurt over the fight", () => {
    const r = facts({ ...o, out: { mine: 0.04, hers: 0.12 }, exchange: { mine: 0.05, hers: 0.01, herFire: 1 } });
    expect(losing(r)).toBe(true);
    expect(winning(r)).toBe(false);
    expect(planOn(r)).toBe("engage-abeam");
    expect(ranging(r)).toBeCloseTo(ENGAGE_OUTSIDE);
    expect(ranging({ ...r, odds: CLOSER })).toBeCloseTo(1.75 * CABLE); // a closer keeps her own close range
  });

  it("a great part of his own people out, he does not go in, however hurt she is", () => {
    const r = facts({ ...o, out: { mine: GREAT_PART, hers: 0.45 } });
    expect(winning(r)).toBe(false);
    expect(ranging(r)).toBeCloseTo(ENGAGE_OUTSIDE);
  });

  it("gone in, he keeps to it while nothing tells against it: an even exchange does not turn him back, losing it does", () => {
    expect(winning(facts({ ...o, goingIn: true, exchange: { mine: 0.01, hers: 0.01, herFire: 1 } }))).toBe(true);
    expect(winning(facts({ ...o, goingIn: true, exchange: { mine: 0.04, hers: 0.01, herFire: 1 } }))).toBe(false);
    expect(winning(facts({ ...o, goingIn: true, out: { mine: 0.06, hers: 0.05 }, exchange: { mine: 0.01, hers: 0.01, herFire: 1 } }))).toBe(false); // he is now the worse hurt
  });

  it("with no record of the exchange (the labelled situations), he goes in as before, by the harm over the fight", () => {
    expect(winning(facts({ ...o, out: { mine: 0.04, hers: 0.1 } }))).toBe(true);
    expect(winning(facts({ ...o, out: { mine: 0.06, hers: 0.1 } }))).toBe(false);
  });
});

describe("the coded rules answer with weights (captain-by-the-labels.md, V2 and V3)", () => {
  const PLAIN: Leaning = { doctrine: DOCTRINE, hold: 0, crossings: 0, raked: { bow: false, stern: false } };
  const top = (probs: Record<string, number>) => Object.entries(probs).sort((a, b) => b[1] - a[1])[0]![0];
  const total = (probs: Record<string, number>) => Object.values(probs).reduce((a, b) => a + b, 0);

  it("the rules' choice carries about three in four; the other sound plans share the rest", () => {
    const r = facts({ odds: CLOSER }); // a closer at long range: the rules say close
    const a = weighedAnswer(r, PLAIN);
    expect(a.by).toBe("rules");
    expect(top(a.probs)).toBe(planOn(r));
    expect(a.probs.close! / total(a.probs)).toBeCloseTo(0.75);
    expect(a.probs["engage-abeam"]).toBeGreaterThan(0);
  });

  it("a ship that closes never stands off by choice (her raw crew can hardly hit at long range); one that keeps the range may close or stand off", () => {
    expect(weighedAnswer(facts({ odds: CLOSER }), PLAIN).probs["stand-off"] ?? 0).toBe(0);
    const ranger = weighedAnswer(facts({ odds: RANGER }), PLAIN); // the rules: engage abeam
    expect(ranger.probs["engage-abeam"]! / total(ranger.probs)).toBeCloseTo(0.75);
    expect(ranger.probs["stand-off"]).toBeGreaterThan(0);
    expect(ranger.probs.close).toBeGreaterThan(0);
  });

  it("unsound options carry none: no weather-gauge plan, and no hauling off when he is unhurt and has no cause", () => {
    const a = weighedAnswer(facts({ odds: CLOSER }), PLAIN);
    expect(a.probs["weather-gauge"] ?? 0).toBe(0);
    expect(a.probs["haul-off"] ?? 0).toBe(0);
    const hurt = weighedAnswer(facts({ odds: CLOSER, out: { mine: 0.1, hers: 0.05 } }), PLAIN);
    expect(hurt.probs["haul-off"]).toBeGreaterThan(0);
  });

  it("the reflexes are certain for every captain: too close, a raking chance, raked", () => {
    const cases = [
      facts({ band: "too-close", range: 0.5 * CABLE }),
      facts({ iRake: true, options: ["close", "engage-abeam", "stand-off", "rake", "haul-off"] }),
      facts({ sheWillRake: true, options: ["close", "engage-abeam", "stand-off", "bring-to-bear", "haul-off"] }),
    ];
    for (const r of cases) {
      expect(reflexOn(r)).toBe(true);
      expect(weighedAnswer(r, PLAIN)).toEqual(rulesAnswer(r));
    }
    expect(reflexOn(facts())).toBe(false);
  });

  it("his strategy varies too: the rules' choice three in four", () => {
    const r = facts({ about: "strategy", why: "start", options: ["weather-gauge", "leeward", "close"], odds: CLOSER });
    const a = weighedAnswer(r, PLAIN);
    expect(a.probs.close! / total(a.probs)).toBeCloseTo(0.75);
    expect(a.probs.leeward).toBeGreaterThan(0);
  });

  it("V3: on a routine review the plan in hand carries extra weight; on an alarm none", () => {
    const held = facts({ odds: CLOSER, held: "engage-abeam" });
    const review = weighedAnswer(held, { ...PLAIN, hold: 1 });
    expect(top(review.probs)).toBe("engage-abeam");
    const alarm = weighedAnswer({ ...held, why: "she-altered" }, { ...PLAIN, hold: 1 });
    expect(top(alarm.probs)).toBe("close");
  });

  it("V3: the plan holds only while nothing has changed: once the rules choose otherwise than when he took it, it gains nothing", () => {
    const held = facts({ odds: CLOSER, held: "engage-abeam" }); // the rules now say close
    expect(top(weighedAnswer(held, { ...PLAIN, hold: 1, then: "close" }).probs)).toBe("engage-abeam"); // they said close then too
    expect(top(weighedAnswer(held, { ...PLAIN, hold: 1, then: "engage-abeam" }).probs)).toBe("close"); // they have changed
  });

  it("V5: having watched her stand to cross him, he leans to keeping his broadside on her", () => {
    const r = facts({ odds: CLOSER, out: { mine: 0.1, hers: 0.05 } }); // the rules: close; engaging abeam and hauling off share the rest
    const once = weighedAnswer(r, PLAIN), thrice = weighedAnswer(r, { ...PLAIN, crossings: 3 });
    expect(thrice.probs["engage-abeam"]! / total(thrice.probs)).toBeGreaterThan(once.probs["engage-abeam"]! / total(once.probs));
    expect(thrice.probs.close! / total(thrice.probs)).toBeCloseTo(0.75); // the rules' choice keeps its share
  });

  it("V5: raked at the stern lately, he does not turn it to her by choice; raked at the bow, he does not close bows-on", () => {
    const r = facts({ odds: CLOSER, out: { mine: 0.1, hers: 0.05 }, band: "close", range: 1.2 * CABLE }); // rules: engage-abeam
    const stern = weighedAnswer(r, { ...PLAIN, raked: { bow: false, stern: true } });
    expect(weighedAnswer(r, PLAIN).probs["haul-off"]).toBeGreaterThan(0);
    expect(stern.probs["haul-off"] ?? 0).toBe(0);
    const bow = weighedAnswer(r, { ...PLAIN, raked: { bow: true, stern: false } });
    expect(bow.probs.close ?? 0).toBe(0);
  });
});

describe("a chase that does not gain (T66)", () => {
  const chase = (seconds: number, gained: number | null, crowded: number | null) => facts({ odds: CLOSER, range: 7 * CABLE, chase: { seconds, gained, crowded } });

  it("closing on her beyond his reach ten minutes and more without gaining a cable in ten, he presses home under all the sail he can carry", () => {
    expect(pressesHome(chase(CHASE_LONG, 0.5 * CHASE_GAIN, null))).toBe(true);
    expect(pressesHome(chase(CHASE_LONG - 60, 0.5 * CHASE_GAIN, null))).toBe(false); // not yet a long chase
    expect(pressesHome(chase(CHASE_LONG, 2 * CHASE_GAIN, null))).toBe(false); // gaining
    expect(pressesHome(chase(CHASE_LONG, 0.5 * CHASE_GAIN, 60))).toBe(false); // already crowding sail
    expect(pressesHome(facts({ odds: CLOSER }))).toBe(false); // no chase in hand: the labelled situations
  });

  it("crowding sail ten minutes and still not gaining, he gives it up; not while he presses a beaten enemy", () => {
    expect(givesUpChase(chase(CHASE_LONG + CHASE_WINDOW, 0.5 * CHASE_GAIN, CHASE_WINDOW))).toBe(true);
    expect(givesUpChase(chase(CHASE_LONG + CHASE_WINDOW, 0.5 * CHASE_GAIN, CHASE_WINDOW - 60))).toBe(false); // not yet ten minutes under it
    expect(givesUpChase(chase(CHASE_LONG + CHASE_WINDOW, 2 * CHASE_GAIN, CHASE_WINDOW))).toBe(false); // gaining now
    expect(givesUpChase(chase(CHASE_LONG + CHASE_WINDOW, 0.5 * CHASE_GAIN, null))).toBe(false); // he has not yet pressed her
    expect(givesUpChase({ ...chase(CHASE_LONG + CHASE_WINDOW, 0.5 * CHASE_GAIN, CHASE_WINDOW), pressing: true })).toBe(false);
  });
});
