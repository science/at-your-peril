/**
 * Par at the mark is one number for the trial (the-mark-scored.md, K3): the 90th percentile of the
 * master and gunner's own way on the cask, over days and dice. This fires their way over eight days
 * with five throws of the dice each and fails if par, or the pass mark, has moved from what they do.
 */
import { describe, expect, it } from "vitest";
import { MARK_PAR_HITS } from "../../src/exercise/exercise.ts";
import { normalWay, sailBy } from "../../src/exercise/par.ts";
import { MARK_PASS } from "../../src/exercise/result.ts";
import { createTrial } from "../../src/exercise/trials.ts";

describe("par at the mark, against the master and gunner's own way", () => {
  it("is reached in about one run in ten of theirs; and every one of their runs passes", () => {
    const runs: { hits: number; effective: number }[] = [];
    for (let seed = 1; seed <= 8; seed++) {
      const w = createTrial("great-guns", seed, { par: false });
      for (let again = 0; again < 5; again++) {
        const s = sailBy(w, normalWay(w.exercise!), again);
        if (s.time === null) continue; // the last rounds left in the guns, the cask no longer bearing
        runs.push({ hits: s.hits!, effective: s.effective! });
      }
    }
    expect(runs.length).toBeGreaterThanOrEqual(36);
    const reach = runs.filter((r) => r.hits >= MARK_PAR_HITS).length / runs.length;
    expect(reach).toBeGreaterThanOrEqual(0.04);
    expect(reach).toBeLessThanOrEqual(0.25);
    expect(Math.min(...runs.map((r) => r.effective))).toBeGreaterThanOrEqual(MARK_PASS);
  });
});
