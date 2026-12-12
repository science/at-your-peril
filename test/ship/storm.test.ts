/**
 * Storm canvas (docs/design/balance-and-spares.md, C8; the user's answer to Q5): the places that take it in
 * each class, the canvas it spreads, and its strength in a hurricane.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { effectiveSailArea } from "../../src/ship/ship.ts";
import { STORM_AREA, STORM_HAZARD, stormName, stormPlaces } from "../../src/ship/storm.ts";
import { env, frigate, run } from "../sailing/support.ts";

describe("the places that take storm canvas (C8)", () => {
  it("a ship: two storm staysails and a storm mizzen; a brig: a storm jib, a fore storm staysail and a main trysail; a lugger none", () => {
    const named = (cls: typeof APOLLO) => stormPlaces(cls).map((id) => stormName(cls.sails.find((s) => s.id === id)!, cls));
    expect(named(APOLLO)).toEqual(["fore storm staysail", "main storm staysail", "storm mizzen"]);
    expect(named(ALBATROSS)).toEqual(["storm jib", "fore storm staysail", "main trysail"]);
    expect(named(GUN_BRIG)).toEqual(["storm jib", "fore storm staysail", "main trysail"]);
    expect(stormPlaces(LUGGER)).toEqual([]);
  });

  it("a storm sail spreads its share of the ordinary sail's canvas", () => {
    const spec = APOLLO.sails.find((s) => s.id === "main-staysail")!, spanker = APOLLO.sails.find((s) => s.id === "spanker")!;
    const set = { stage: "set" as const, reef: 0, lost: false, split: false };
    expect(effectiveSailArea(spec, { ...set, storm: true })).toBeCloseTo(spec.area * STORM_AREA.staysail);
    expect(effectiveSailArea(spanker, { ...set, storm: true })).toBeCloseTo(spanker.area * STORM_AREA.trysail);
    expect(effectiveSailArea(spec, set)).toBeCloseTo(spec.area);
  });
});

describe("storm canvas in a hurricane (C8)", () => {
  /** Hove to under the storm staysails for an hour at force 12: the worst hazard of splitting (per second) in the storm places. */
  function worst(storm: boolean, seed: number): number {
    const ship = frigate("storm staysails", 50);
    for (const id of stormPlaces(APOLLO)) if (storm) ship.sails[id]!.storm = true;
    let rate = 0;
    run(ship, env(0, 70, 8), 3600, { seed, each: (_t, tel) => { for (const id of stormPlaces(APOLLO)) rate = Math.max(rate, tel.canvas?.[id]?.rate ?? 0); } });
    return rate;
  }

  it("the ordinary staysails strain to splitting; storm canvas hardly at all", () => {
    for (const seed of [1, 2]) {
      const ordinary = worst(false, seed);
      expect(ordinary).toBeGreaterThan(0);
      expect(worst(true, seed)).toBeLessThan(ordinary * STORM_HAZARD);
    }
  });
});
