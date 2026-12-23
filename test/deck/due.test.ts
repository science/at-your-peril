import { describe, expect, it } from "vitest";
import { Due } from "../../tools/deck/src/due.ts";

describe("what the game has told and the picture has not come to (T188)", () => {
  it("is done when the picture comes to its moment, in order, and once", () => {
    const d = new Due(), done: number[] = [];
    d.at(10, () => done.push(10)); d.at(10.5, () => done.push(10.5)); d.at(11, () => done.push(11));
    d.upTo(9.9); expect(done).toEqual([]);
    d.upTo(10.6); expect(done).toEqual([10, 10.5]);
    d.upTo(12); d.upTo(13); expect(done).toEqual([10, 10.5, 11]);
  });
  it("is forgotten when another game begins", () => {
    const d = new Due(); let n = 0; d.at(10, () => n++); d.clear(); d.upTo(20); expect(n).toBe(0);
  });
});
