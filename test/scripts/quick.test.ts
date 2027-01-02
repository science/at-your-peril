import { describe, expect, it } from "vitest";
import type { Near } from "../../scripts/near.ts";
import { choose } from "../../scripts/quick.ts";

const TIMES = new Map([["slow", 40], ["quick", 0.4], ["at-the-mark", 3], ["just-over", 3.1], ["long", 90]]);
const near = (...of: [string, number][]): Near[] => of.map(([file, n]) => ({ file, near: n, seconds: TIMES.get(file) ?? 2 }));

describe("what the staged run takes of the tests a batch can have broken", () => {
  it("first those of three seconds or less, in their order, and any never timed, for it is new", () => {
    expect(choose(["slow", "new", "quick", "at-the-mark", "just-over"], [], TIMES, new Set(), 0)).toMatchObject({ first: ["new", "quick", "at-the-mark"], then: [], left: ["just-over", "slow"] });
  });

  it("then the slower ones, the nearest first, while they fit the budget; the rest are left and named", () => {
    expect(choose(["long", "slow", "just-over"], near(["slow", 2], ["long", 1]), TIMES, new Set(), 50)).toEqual({ first: [], then: ["slow", "just-over"], left: ["long"], known: [] });
  });

  it("where none is near, the shortest", () => {
    expect(choose(["long", "slow", "just-over"], [], TIMES, new Set(), 50).then).toEqual(["just-over", "slow"]);
  });

  it("a test changed itself is run whatever it takes, and takes nothing from the budget", () => {
    expect(choose(["long", "slow"], near(["long", Infinity], ["slow", 1]), TIMES, new Set(), 40)).toMatchObject({ then: ["long", "slow"], left: [] });
  });

  // It would fail for every batch, and coord would eject the first landing in it, whose fault it is not.
  it("a test that fails on main already is not run, unless it is changed", () => {
    expect(choose(["quick", "slow", "long"], near(["long", Infinity], ["slow", 1]), TIMES, new Set(["quick", "slow", "long"]))).toEqual({ first: [], then: ["long"], left: [], known: ["quick", "slow"] });
  });

  it("with no times kept at all there is nothing to choose by, and all is run at once", () => {
    expect(choose(["one", "two"], [], new Map())).toMatchObject({ first: [], then: ["one", "two"], left: [] });
  });
});
