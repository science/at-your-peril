import { describe, expect, it } from "vitest";
import { expend, expendedOf } from "../../src/orders/expended.ts";
import { frigateAtSea } from "./support.ts";

describe("stores expended in the service (anchoring.md, M9; the-coast.md, lightening)", () => {
  it("none until something is expended", () => {
    const w = frigateAtSea();
    expect(expendedOf(w.ships[0]!)).toEqual([]);
  });

  it("each is written with what it was, how many, why and when", () => {
    const w = frigateAtSea();
    const v = w.ships[0]!;
    w.t = 120;
    expend(w, v, { kind: "anchor:best-bower", count: 1, why: "necessity", what: "cut, the enemy in sight" });
    expect(expendedOf(v)).toEqual([{ kind: "anchor:best-bower", count: 1, why: "necessity", what: "cut, the enemy in sight", t: 120 }]);
  });

  it("the same thing expended for the same cause is one entry, counted: a gun at a time over the side", () => {
    const w = frigateAtSea();
    const v = w.ships[0]!;
    const gun = { kind: "carronade-32", count: 1, why: "necessity", what: "thrown overboard to lighten her, aground" } as const;
    for (let i = 0; i < 6; i++) { w.t = 60 * i; expend(w, v, gun); }
    expend(w, v, { ...gun, what: "thrown overboard in chase" });
    expect(expendedOf(v)).toEqual([
      { ...gun, count: 6, t: 0 },
      { ...gun, what: "thrown overboard in chase", t: 300 },
    ]);
  });
});
