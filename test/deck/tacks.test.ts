/** Working to windward on the chart (docs/design/the-chart-instruments.md, I2): where to go about, by the wind, the log and the set. */
import { describe, expect, it } from "vitest";
import { beatTo, beatWords, type Beat } from "../../tools/deck/src/tacks.ts";

/** Wind at north, five points and a leeway made good, four knots, no tide. */
const B: Beat = { wind: 0, made: 70, kn: 4, tack: "starboard", when: "14:30" };
const MILE = 1852;

describe("two boards to a place to windward", () => {
  it("dead to windward they are equal, the first on the tack she is on, and the second the other way round", () => {
    const [a, b] = beatTo(B, { x: 0, y: MILE }).ways;
    // On the starboard tack the wind is on her right hand: she goes west of it.
    expect(a!.map((l) => [l.tack, Math.round(l.bearing)])).toEqual([["starboard", 290], ["larboard", 70]]);
    expect(b!.map((l) => l.tack)).toEqual(["larboard", "starboard"]);
    expect(a![0]!.miles).toBeCloseTo(a![1]!.miles, 5);
    expect(a![0]!.miles).toBeCloseTo(1 / (2 * Math.cos((70 * Math.PI) / 180)), 5);
    // Four knots: a mile in a quarter of an hour.
    expect(a![0]!.minutes).toBeCloseTo(a![0]!.miles * 15, 5);
    expect(a![0]!.to.x).toBeLessThan(0);
    expect(a![1]!.to).toMatchObject({ x: expect.closeTo(0, 3), y: expect.closeTo(MILE, 3) });
  });
  it("on the larboard tack already, she begins on that", () => {
    expect(beatTo({ ...B, tack: "larboard" }, { x: 0, y: MILE }).ways[0]![0]!.tack).toBe("larboard");
  });
  it("off to one side, the board on that side is the longer", () => {
    const at = (40 * Math.PI) / 180, [a] = beatTo(B, { x: MILE * Math.sin(at), y: MILE * Math.cos(at) }).ways;
    expect(a!.find((l) => l.tack === "larboard")!.miles).toBeGreaterThan(a!.find((l) => l.tack === "starboard")!.miles * 1.5);
  });
  it("a place she can lie wants no tack", () => {
    expect(beatTo(B, { x: MILE, y: 0 })).toEqual({ lies: true, ways: [] });
    expect(beatTo(B, { x: 0, y: -MILE }).lies).toBe(true);
  });
});

describe("with a set of the tide", () => {
  it("across the wind, the board against it is the longer in time, and the two still come to the place", () => {
    const r = beatTo({ ...B, set: { toward: 90, kn: 1.5 } }, { x: 0, y: MILE }), [a] = r.ways;
    const west = a!.find((l) => l.tack === "starboard")!, east = a!.find((l) => l.tack === "larboard")!;
    expect(west.minutes).toBeGreaterThan(east.minutes);
    expect(a![1]!.to.x).toBeCloseTo(0, 3); expect(a![1]!.to.y).toBeCloseTo(MILE, 3);
    // Over the ground she goes higher on the one tack and lower on the other than through the water.
    expect(west.bearing).toBeGreaterThan(290);
  });
  it("too strong against her, there is no way", () => {
    expect(beatTo({ ...B, set: { toward: 180, kn: 3 } }, { x: 0, y: MILE })).toEqual({ lies: false, ways: [] });
  });
  it("carried up by it, what lay inside the wedge may be lain", () => {
    const place = { x: MILE * Math.sin((65 * Math.PI) / 180), y: MILE * Math.cos((65 * Math.PI) / 180) };
    expect(beatTo(B, place).lies).toBe(false);
    expect(beatTo({ ...B, set: { toward: 0, kn: 1 } }, place).lies).toBe(true);
  });
});

describe("the words by the pointer", () => {
  it("each board, where to go about, and what it is worked from", () => {
    expect(beatWords(B, beatTo(B, { x: 0, y: MILE }), 0)).toEqual([
      "Full and by, starboard tack: WNW, 1.5 miles, 22 minutes", "Go about. Larboard tack: ENE, 1.5 miles, 22 minutes", "By the wind at N, 14:30, and about 4 knots"]);
  });
  it("says when her place was pencilled that they are worked from: she has sailed on since (a play from the page, 2026-12-28)", () => {
    expect(beatWords(B, beatTo(B, { x: 0, y: MILE }), 0, "15:15").at(-1)).toBe("From her place at 15:15, by the wind at N, 14:30, and about 4 knots");
  });
  it("says when a set is in it, when she can lie it, and when there is no way", () => {
    const g: Beat = { ...B, when: null, set: { toward: 90, kn: 1.5 } };
    expect(beatWords(g, beatTo(g, { x: 0, y: MILE }), 1).at(-1)).toBe("By the wind at N, about 4 knots, and a set of 1½ knots to the E");
    expect(beatWords(B, beatTo(B, { x: MILE, y: 0 }), 0)[0]).toBe("She can lie it: no need to tack");
    const s: Beat = { ...B, set: { toward: 180, kn: 3 } };
    expect(beatWords(s, beatTo(s, { x: 0, y: MILE }), 0)[0]).toBe("She'll not get there against this set");
  });
});
