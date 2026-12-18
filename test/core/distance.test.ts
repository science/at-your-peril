import { describe, expect, it } from "vitest";
import { byEye, distanceWords, findDistance, parseDistance, rangeWords } from "../../src/core/distance.ts";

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

describe("a range judged by eye (the-captains-view.md, range by eye)", () => {
  it("is rounded the coarser the further off: half cables inside five, cables inside two miles, half miles inside five, miles beyond", () => {
    expect(byEye(0.23)).toBe(0.25);
    expect(byEye(0.47)).toBe(0.45);
    expect(byEye(0.74)).toBe(0.7);
    expect(byEye(1.96)).toBe(2);
    expect(byEye(2.3)).toBe(2.5);
    expect(byEye(4.6)).toBe(4.5);
    expect(byEye(15.7)).toBe(16);
  });

  it("is said as an officer says it, in words and never a decimal: yards, half a cable, a cable; half cables to five, whole cables to two miles, then miles (the deck worker's play, 2026-12-18)", () => {
    expect(rangeWords(0.002)).toBe("ten yards");
    expect(rangeWords(0.02)).toBe("forty yards");
    expect(rangeWords(0.038)).toBe("half a cable");
    expect(rangeWords(0.05)).toBe("half a cable");
    expect(rangeWords(0.1)).toBe("a cable");
    expect(rangeWords(0.125)).toBe("a cable and a half");
    expect(rangeWords(0.2)).toBe("two cables");
    expect(rangeWords(0.45)).toBe("four and a half cables");
    expect(rangeWords(0.74)).toBe("seven cables");
    expect(rangeWords(1.2)).toBe("twelve cables");
    expect(rangeWords(1.98)).toBe("two miles");
    expect(rangeWords(2.3)).toBe("two and a half miles");
    expect(rangeWords(2.5)).toBe("two and a half miles");
    expect(rangeWords(16)).toBe("sixteen miles");
    for (const nm of [0.0123, 0.038, 0.125, 0.4567, 1.234, 3.33, 7.77]) expect(rangeWords(nm)).not.toMatch(/\d/);
  });
});
