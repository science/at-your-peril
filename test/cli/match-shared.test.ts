import { describe, expect, it } from "vitest";
import { codedMatch, matchLines, playMatches, summaryLines, type MatchReport, type MatchSetup } from "../../src/cli/match.ts";

// T173 part 4: the coded matches shared among worker processes. A match is its seed's, so it comes out the same in
// another process and in any order.
describe("coded matches shared among worker processes", () => {
  // Workers are TypeScript run by node: under vitest the loader is named, as tsx would give it.
  const loader = { execArgv: ["--import", "tsx"] };
  // The first twenty minutes of each sham fight: the ships have closed and the guns have spoken.
  const setups: MatchSetup[] = [1, 2, 3].map((seed) => ({ seed, seconds: 1200 }));

  it("plays the same matches in worker processes as in turn: every line and the sum", async () => {
    const inTurn = setups.map(codedMatch);
    const shared: MatchReport[] = [];
    await playMatches(setups, 2, (i, r) => { shared[i] = r; }, loader);
    expect(shared.flatMap(matchLines)).toEqual(inTurn.flatMap(matchLines));
    expect(summaryLines(shared)).toEqual(summaryLines(inTurn));
    expect(shared).toEqual(inTurn);
  }, 240_000);

  it("plays them in this process when given one job", async () => {
    const got: MatchReport[] = [];
    await playMatches(setups.slice(0, 1), 1, (i, r) => { got[i] = r; });
    expect(got).toEqual([codedMatch(setups[0]!)]);
  }, 120_000);
});
