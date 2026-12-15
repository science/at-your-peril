import { describe, expect, it } from "vitest";
import { codedMatch } from "../../src/cli/match.ts";

/**
 * T57, the coded captains' steering in close action: since the rudder's drag (T50) the coded Apollo was ruled
 * unmanageable at seeds 6 and 12, at 28 minutes each, turned hard one way and then the other as her plan changed
 * and raked while she lay slow. A rake or a broadside brought to bear now runs to its own end whatever her course,
 * and passing on a counter-course he keeps his broadside on her: she wins both.
 */
describe("the coded Apollo steadier in close action (T57: seeds 6 and 12)", () => {
  for (const seed of [6, 12]) {
    it(`beats the coded Circe at seed ${seed}, with no fouls, inside two hours`, () => {
      const r = codedMatch({ seed });
      expect(r.ended).toBe("circe beaten");
      expect(r.fouls).toBe(0);
      expect(r.t).toBeLessThan(2 * 3600);
    }, 600_000);
  }
});
