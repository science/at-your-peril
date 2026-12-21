import { describe, expect, it } from "vitest";
import { gameLine, gameTasks, playGames, playTask, summary, type Game } from "../../scripts/escorts.ts";

// T173 part 4: the fight measure's games shared among worker processes. A game is its seed's and nothing else's, so
// played in another process, or in another order, it must come out the same to the last figure.
describe("the fight measure's games shared among worker processes", () => {
  // Workers are TypeScript run by node: under vitest the loader is named, as tsx would give it.
  const loader = { execArgv: ["--import", "tsx"] };
  // The first seventy minutes of each game by the straight plan (our colours, firing as they bear): the guns have
  // been firing for ten minutes and more by then, so the comparison is of a fight and its dice, not only the approach.
  const o = { limit: 70 };

  it("lists a measure's games in the order they are printed: by plan, damage and escorts, then by seed", () => {
    const tasks = gameTasks(["ruse", "straight"], [1, 2], ["umpires", "real"], ["coordinated"], o);
    expect(tasks.map((k) => `${k.plan} ${k.damage} ${k.escorts} ${k.seed}`)).toEqual([
      "ruse umpires coordinated 1", "ruse umpires coordinated 2", "ruse real coordinated 1", "ruse real coordinated 2",
      "straight umpires coordinated 1", "straight umpires coordinated 2", "straight real coordinated 1", "straight real coordinated 2",
    ]);
    expect(tasks[0]!.o).toEqual(o);
  });

  it("plays the same games in worker processes as in turn: every line and every group's sum", async () => {
    const tasks = gameTasks(["straight"], [1, 2], ["real"], ["coordinated"], o);
    const inTurn = tasks.map(playTask);
    expect(inTurn.every((g) => g.fight !== null && g.fight > 5)).toBe(true);
    const shared: Game[] = [];
    await playGames(tasks, 2, (i, g) => { shared[i] = g; }, loader);
    expect(shared.map(gameLine)).toEqual(inTurn.map(gameLine));
    expect(summary(shared)).toBe(summary(inTurn));
    expect(shared).toEqual(inTurn);
  }, 240_000);

  it("plays them in this process when given one job", async () => {
    const tasks = gameTasks(["ruse"], [1], ["umpires"], ["coordinated"], { limit: 5 });
    const got: Game[] = [];
    await playGames(tasks, 1, (i, g) => { got[i] = g; });
    expect(got.map(gameLine)).toEqual(tasks.map(playTask).map(gameLine));
  }, 120_000);
});
