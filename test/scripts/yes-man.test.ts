/** The measure of offers that undo each other (scripts/yes-man.ts): what it calls a loop, and what it does not. */
import { describe, expect, it } from "vitest";
import { loopsIn, repeatsIn, type Taken } from "../../scripts/yes-man.ts";

const at = (minute: number, key: string, does = key): Taken => ({ t: minute * 60, key, does });

describe("offers taken by turns", () => {
  it("is a loop when each is taken three times within half an hour, the one after the other", () => {
    expect(loopsIn([at(0, "a"), at(3, "b"), at(6, "a"), at(9, "b"), at(12, "a"), at(15, "b")])).toEqual([{ from: 0, to: 900, keys: ["a", "b"], times: 6 }]);
  });
  it("is found with a third offer among them", () => {
    expect(loopsIn([at(0, "a"), at(1, "c"), at(3, "b"), at(6, "a"), at(9, "b"), at(12, "a"), at(15, "b")]).map((l) => l.keys)).toEqual([["a", "b"]]);
  });
  it("is none over a longer time, nor of two offers of one thing", () => {
    expect(loopsIn([at(0, "a"), at(10, "b"), at(20, "a"), at(30, "b"), at(40, "a"), at(50, "b")])).toEqual([]);
    expect(loopsIn([at(0, "a", "x"), at(3, "b", "x"), at(6, "a", "x"), at(9, "b", "x"), at(12, "a", "x"), at(15, "b", "x")])).toEqual([]);
  });
  it("one offer taken four times in half an hour is a repeat, and three times is not", () => {
    expect(repeatsIn([at(0, "a"), at(5, "a"), at(10, "a")])).toEqual([]);
    expect(repeatsIn([at(0, "a"), at(5, "a"), at(10, "a"), at(15, "a")])).toEqual([{ from: 0, to: 900, keys: ["a"], times: 4 }]);
  });
});
