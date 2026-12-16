/** The master beats to the windward gate by its lay lines (T64): seeds 9 to 16 (seeds 1 to 8 in lay-lines.test.ts). */
import { describe, expect, it } from "vitest";
import { cleanAtTheGate } from "./masters-run.ts";

describe("the master beats to the windward gate by its lay lines (T64)", () => {
  it("at seeds 9 to 16 he passes the gate both ways with no touch and no warning of its buoys", () => {
    expect(cleanAtTheGate([9, 10, 11, 12, 13, 14, 15, 16])).toEqual([]);
  });
});
