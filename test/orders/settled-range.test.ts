/**
 * The range he means, settled (docs/review/vigilante-fight-analysis.md, item 1): the rules weigh it each look, and in
 * the user's fight the escorts' draw switched it between four cables and two six times in two minutes. He changes it
 * only once the rules have given the new figure for RANGE_SETTLE times his hold figure.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { RANGE_SETTLE, settledRange } from "../../src/orders/routines.ts";

function captain(react: number | undefined, hold = 3) {
  const world = { t: 0 } as { t: number };
  const c = { plan: { kind: "engage-abeam", range: undefined as number | undefined }, character: { hold, ...(react !== undefined ? { react } : {}) } };
  const look = { world, c } as never;
  /** One look at time t, the rules giving R: the range he means, kept in the plan as runRoutine keeps it. */
  const at = (t: number, R: number) => { world.t = t; c.plan.range = settledRange(look, R); return c.plan.range; };
  return { at };
}

describe("the range he means, settled", () => {
  it("takes the plan's first figure at once", () => {
    expect(captain(10).at(0, 4 * CABLE)).toBe(4 * CABLE);
  });

  it("a flicker between two figures never moves it", () => {
    const { at } = captain(10, 3);
    at(0, 4 * CABLE);
    for (let t = 2; t < 600; t += 2) expect(at(t, Math.floor(t / 20) % 2 ? 2 * CABLE : 4 * CABLE)).toBe(4 * CABLE);
  });

  it("a new figure held RANGE_SETTLE times his hold is taken", () => {
    const { at } = captain(10, 3);
    at(0, 4 * CABLE);
    let t = 2;
    for (; t < 2 + RANGE_SETTLE * 3 - 2; t += 2) expect(at(t, 2 * CABLE)).toBe(4 * CABLE);
    expect(at(2 + RANGE_SETTLE * 3, 2 * CABLE)).toBe(2 * CABLE);
  });

  it("a captain without the imperfect figures takes the rules' figure each look", () => {
    const { at } = captain(undefined);
    at(0, 4 * CABLE);
    expect(at(2, 2 * CABLE)).toBe(2 * CABLE);
  });
});
