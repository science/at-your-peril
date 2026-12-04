import { describe, expect, it } from "vitest";
import { distanceWords, findDistance, parseDistance } from "../../src/core/distance.ts";

describe("distances in cables and miles", () => {
  it.each([
    ["9.3 cables", 0.93], ["1 cable", 0.1], ["a cable", 0.1], ["half a cable", 0.05], ["5 cables", 0.5],
    ["2 miles", 2], ["1 mile", 1], ["a mile", 1], ["half a mile", 0.5], ["1.5 miles", 1.5], ["3 nm", 3],
    ["9.3 Cables", 0.93],
  ])("reads %s as %s nautical miles", (text, nm) => expect(parseDistance(text)).toBeCloseTo(nm, 9));

  it.each([["9.3"], ["cables"], ["9.3 fathoms"], ["0 cables"], ["steer 9.3 cables"]])("does not read %s", (text) =>
    expect(parseDistance(text)).toBeNull());

  it("finds a distance inside a longer order, with the words it took", () => {
    expect(findDistance("ese for 9.3 cables")).toEqual({ nm: 0.93, text: "9.3 cables", index: 8 });
    expect(findDistance("run half a mile on ese")).toMatchObject({ nm: 0.5, text: "half a mile" });
    expect(findDistance("steer 330")).toBeNull();
  });

  it("says a distance as a seaman would: cables under a mile, miles from a mile up", () => {
    expect(distanceWords(0.93)).toBe("9.3 cables");
    expect(distanceWords(0.1)).toBe("1 cable");
    expect(distanceWords(0.05)).toBe("half a cable");
    expect(distanceWords(1)).toBe("1 mile");
    expect(distanceWords(2)).toBe("2 miles");
    expect(distanceWords(1.25)).toBe("1.25 miles");
  });
});
