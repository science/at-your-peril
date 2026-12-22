/**
 * The escorts together, the rules (tickets.md, T71; docs/design/the-escorts-together.md, E3): under the commodore's
 * orders the brig holds the enemy's broadside at long shot, outside her carronades, and closes to draw her when she
 * turns on the lugger; the lugger rakes from her quarter at long shot, and hauls off when the broadside is turned on
 * her. Written on the record of the facts (`RuleFacts.consort`), absent as now and in every labelled situation.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { DRAW_RANGE, GRAPE_RANGE, HOLD_RANGE, planOn, RAKE_RANGE, rangeFor, weighedAnswer, type Leaning, type RuleFacts } from "../../src/orders/captain-rules.ts";

import { planOptions } from "../../src/orders/captain.ts";
import type { Facts } from "../../src/orders/tactics.ts";

/** The brig or the lugger against the sloop, at long range, unhurt, neither raking. */
function facts(o: Partial<RuleFacts> = {}): RuleFacts {
  return {
    about: "plan", why: "review", options: ["close", "engage-abeam", "stand-off", "weather-gauge", "haul-off", "rake", "bring-to-bear"], held: null,
    strategy: "leeward", temperament: "careful", range: 6 * CABLE, band: "long", gauge: "even", cpa: { inSeconds: -1, distance: 6 * CABLE },
    iRake: false, iWillRake: false, sheRakes: false, sheWillRake: false, odds: { long: 1.3, close: 0.6 }, reach: 985, out: { mine: 0, hers: 0 }, ...o,
  };
}
const HOLD = { role: "hold", onMe: false, onConsort: false } as const, RAKE = { role: "rake", onMe: false, onConsort: false } as const;
const CLOSER = { long: 0.3, close: 0.6 };

describe("the range under the commodore's orders (T71)", () => {
  it("the holder keeps long shot, outside her carronades; the raker likewise, on her quarter", () => {
    expect(HOLD_RANGE).toBeGreaterThan(3 * CABLE); // the sloop's carronades reach about three cables
    expect(HOLD_RANGE).toBeLessThan(985);
    expect(rangeFor({ ...facts(), consort: HOLD })).toBeCloseTo(HOLD_RANGE);
    expect(rangeFor({ ...facts({ odds: CLOSER, temperament: "eager" }), consort: HOLD })).toBeCloseTo(HOLD_RANGE); // a closer by the odds, held off by his orders
    expect(rangeFor({ ...facts(), consort: RAKE })).toBeCloseTo(RAKE_RANGE);
  });

  it("she turns her broadside on the lugger: the brig closes to draw her back", () => {
    expect(DRAW_RANGE).toBeLessThan(3 * CABLE);
    expect(rangeFor({ ...facts(), consort: { ...HOLD, onConsort: true } })).toBeCloseTo(DRAW_RANGE);
  });

  it("pressing a beaten sloop and winning the exchange come first, as now; without orders, as now", () => {
    expect(rangeFor({ ...facts(), pressing: true, consort: RAKE })).toBeCloseTo(1.75 * CABLE);
    expect(rangeFor({ ...facts({ out: { mine: 0, hers: 0.15 } }), consort: HOLD })).toBeCloseTo(GRAPE_RANGE);
    expect(rangeFor(facts())).toBeCloseTo(Math.min(5 * CABLE, 0.85 * 985));
  });

  it("no longer than his own guns reach", () => {
    expect(rangeFor({ ...facts({ reach: 500 }), consort: HOLD })).toBeLessThanOrEqual(0.85 * 500 + 1e-6);
  });
});

describe("the raker supports the holder (T171, 1)", () => {
  const PRESSED = { ...RAKE, pressed: true } as const;
  it("the sloop pressing the brig, she comes down to rake her, her broadside turned on her or not", () => {
    expect(planOn(facts({ consort: PRESSED }))).toBe("rake");
    expect(planOn(facts({ consort: { ...PRESSED, onMe: true } }))).toBe("rake");
  });

  it("not with a fifth of her own people out: then she hauls off as before", () => {
    expect(planOn(facts({ out: { mine: 0.2, hers: 0 }, consort: { ...PRESSED, onMe: true } }))).toBe("haul-off");
  });

  it("too close, or raked, her reflexes come first", () => {
    expect(planOn(facts({ band: "too-close", range: 0.5 * CABLE, consort: PRESSED }))).toBe("haul-off");
    expect(planOn(facts({ sheRakes: true, consort: PRESSED }))).toBe("bring-to-bear");
  });

  it("raking is open to her then, whether or not a chance is foreseen", () => {
    const f = { range: 4 * CABLE, band: "long", gauge: "mine", mySide: "starboard", iRake: null, iWillRake: null, sheRakes: null, sheWillRake: null } as unknown as Facts;
    expect(planOptions(f)).not.toContain("rake");
    expect(planOptions(f, true)).toContain("rake");
  });
});

describe("the plan under the commodore's orders (T71)", () => {
  it("the holder engages abeam, closer or ranger, eager or careful", () => {
    for (const odds of [CLOSER, { long: 1.3, close: 1.4 }]) for (const temperament of ["eager", "careful"] as const) {
      expect(planOn(facts({ odds, temperament, consort: HOLD })), `${odds.long} ${temperament}`).toBe("engage-abeam");
    }
  });

  it("the raker takes her station on the quarter (engage-abeam, at the quarter's bearing), and hauls off when the broadside is on her", () => {
    expect(planOn(facts({ consort: RAKE }))).toBe("engage-abeam");
    expect(planOn(facts({ odds: CLOSER, consort: RAKE }))).toBe("engage-abeam");
    expect(planOn(facts({ consort: { ...RAKE, onMe: true } }))).toBe("haul-off");
  });

  it("the reflexes come first: a raking chance is taken, raked he brings his broadside to bear, too close he hauls off", () => {
    expect(planOn(facts({ iRake: true, consort: RAKE }))).toBe("rake");
    expect(planOn(facts({ sheRakes: true, consort: HOLD }))).toBe("bring-to-bear");
    expect(planOn(facts({ band: "too-close", range: 0.5 * CABLE, consort: RAKE }))).toBe("haul-off");
  });

  it("the raker does not haul off from a beaten sloop he presses", () => {
    expect(planOn(facts({ pressing: true, consort: { ...RAKE, onMe: true } }))).not.toBe("haul-off");
  });

  it("a captain who varies keeps to his orders: the rules' choice, never closing, standing off or hauling off by whim", () => {
    const lean: Leaning = { doctrine: 0.75, hold: 0, crossings: 0, raked: { bow: false, stern: false } };
    for (const consort of [HOLD, RAKE]) {
      const p = weighedAnswer(facts({ consort }), lean).probs;
      expect(p.close ?? 0, consort.role).toBe(0);
      expect(p["stand-off"] ?? 0, consort.role).toBe(0);
      expect(p["haul-off"] ?? 0, consort.role).toBe(0);
      expect(p["engage-abeam"]).toBe(1);
    }
  });
});
