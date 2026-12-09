import { describe, expect, it } from "vitest";
import { codedMatch } from "../../src/cli/match.ts";

/**
 * The coded Apollo never loses (captain-by-the-labels.md, L5; the user, 2026-12-08). Over twenty seeds
 * she won all twenty, in 58 minutes on average. Seed 1 is in match.test.ts; the rest are split across
 * files so that they run side by side, each fight taking ten to twenty seconds.
 */
describe("the coded Apollo never loses (seeds 2 to 5)", () => {
  for (const seed of [2, 3, 4, 5]) {
    it(`beats the coded Circe at seed ${seed}, with no fouls, inside two hours`, () => {
      const r = codedMatch({ seed });
      expect(r.ended).toBe("circe beaten");
      expect(r.fouls).toBe(0);
      expect(r.t).toBeLessThan(2 * 3600);
    }, 600_000);
  }
});
