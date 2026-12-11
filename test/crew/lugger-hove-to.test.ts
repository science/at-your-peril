/**
 * The lug-rigged vessels hove to (the-merchant-masters.md, MM2): the chasse-marée gathering at the
 * gun-brig heaved to on her station and sailed on at two knots, because heaving to backed the square
 * yards and a lugger has none. A fore-and-aft vessel lies to with her foresail backed to windward, her
 * mainsail let fly and her mizzen sheeted flat, the helm a-lee: the backed fore lug pushes her head off
 * the wind, the mizzen brings it back, and she lies a few points off it, nearly still, drifting to
 * leeward. The lugger escort (the Furet) is worked the same way.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { toKnots } from "../../src/core/units.ts";
import { startHeaveTo } from "../../src/crew/manoeuvres.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { currentWind } from "../../src/weather/wind.ts";
import { closeHauled, envOf, runScenario } from "./support.ts";

function hoveTo(cls: ShipClass, preset: string, windKn: number, seed: number) {
  const s = closeHauled({ cls, preset, windKn, seed });
  const m = startHeaveTo(s.ship, envOf(s), 56);
  runScenario(s, 300, { manoeuvre: m });
  const off: number[] = [], way: number[] = [];
  for (let i = 0; i < 12; i++) {
    runScenario(s, 30, { manoeuvre: m });
    off.push(Math.abs(norm180(s.ship.heading - currentWind(s.wind).dir)));
    way.push(toKnots(s.ship.u));
  }
  return { off, way, done: m.done };
}

describe("a lugger hove to", () => {
  for (const [cls, preset] of [[CHASSE_MAREE, "lugs"], [LUGGER, "plain sail"]] as const) {
    it(`the ${cls.name} lies three to eight points off the wind, nearly still`, () => {
      for (const windKn of [6, 9, 13]) {
        for (let seed = 1; seed <= 2; seed++) {
          const { off, way, done } = hoveTo(cls, preset, windKn, seed);
          const label = `${windKn} kn, seed ${seed}: off ${off.map((x) => x.toFixed(0)).join(" ")}; way ${way.map((x) => x.toFixed(1)).join(" ")}`;
          expect(done, label).toBe(true);
          const mean = way.reduce((a, b) => a + b, 0) / way.length;
          expect(mean, label).toBeLessThan(0.8);
          expect(mean, label).toBeGreaterThan(-0.4);
          for (const o of off) { expect(o, label).toBeGreaterThan(30); expect(o, label).toBeLessThan(95); }
        }
      }
    }, 120_000);
  }
});
