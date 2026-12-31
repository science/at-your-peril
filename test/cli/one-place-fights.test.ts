/**
 * A man is in one place, held over whole fights in real damage (T297; one-place.test.ts has the rule by itself): at every step, for every ship, the killed, the
 * wounded and the fit are the company she began with. At these seeds men were struck twice before it was mended: in the first command by the demo's orders (4)
 * and by the coded captain's rules (2; at 5, which takes too long to play here, the Vigilante had ninety struck of eighty), and in the sham fight (5).
 */
import { describe, expect, it } from "vitest";
import { fightOne, type FightName } from "../../scripts/struck.ts";
import { musterWrong } from "../orders/muster.ts";

describe("the killed, the wounded and the fit are the company she began with, at every step", () => {
  for (const [fight, seed] of [["demo", 4], ["coded", 2], ["sham", 5]] as [FightName, number][]) {
    it(`${fight}, seed ${seed}`, () => {
      const wrong: string[] = [];
      let steps = 0;
      const end = fightOne(fight, seed, (w) => {
        steps++;
        if (wrong.length < 5) for (const v of w.ships) { const x = musterWrong(w, v); if (x) wrong.push(x); }
      });
      expect(wrong).toEqual([]);
      expect(steps).toBeGreaterThan(1000);
      expect(Object.values(end.sides).reduce((n, s) => n + s.out, 0)).toBeGreaterThan(20);
    });
  }
});
