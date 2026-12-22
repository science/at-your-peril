/**
 * The ladders of spilled sails in the master's table (docs/design/the-con.md, K2): how one state of
 * the sails is measured, how a ladder is picked from all the states, and how it is written down.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { decodeLadder, encodeLadder, measureSpilled, pickLadder, spillCombos, type Spilled } from "../../src/trials/spill.ts";

const st = (speedKn: number, helm: number, trim: Spilled["trim"] = {}): Spilled => ({ trim, speedKn, helm });

describe("one state of the sails, measured with a helmsman steering", () => {
  it("under topsails with the wind on the quarter: all drawing she makes six knots and more with little helm; the fore topsail shivered costs her over 20 degrees of it", () => {
    const all = measureSpilled(APOLLO, { preset: "topsails", twa: 123.75, windKn: 13, trim: {} });
    expect(all.speedKn).toBeGreaterThan(5.8);
    expect(all.speedKn).toBeLessThan(6.8);
    expect(Math.abs(all.helm)).toBeLessThan(8);
    const fore = measureSpilled(APOLLO, { preset: "topsails", twa: 123.75, windKn: 13, trim: { mizzen: "aback", main: "luff", spanker: "luff", fore: "luff" } });
    expect(fore.speedKn).toBeLessThan(all.speedKn - 2);
    expect(Math.abs(fore.helm)).toBeGreaterThan(15);
  });

  it("gives the same figures however fast she was going when the trial began", () => {
    const slow = measureSpilled(APOLLO, { preset: "topsails", twa: 90, windKn: 13, trim: { mizzen: "luff" }, initialKn: 2 });
    const fast = measureSpilled(APOLLO, { preset: "topsails", twa: 90, windKn: 13, trim: { mizzen: "luff" }, initialKn: 8 });
    expect(Math.abs(slow.speedKn - fast.speedKn)).toBeLessThan(0.1);
    expect(Math.abs(slow.helm - fast.helm)).toBeLessThan(2);
  });

  it("a state she cannot hold her course in is marked as such, whatever the rudder's mean", () => {
    // Headsails let fly with the after sails drawing: she flies up into the wind.
    const r = measureSpilled(APOLLO, { preset: "topsails", twa: 90, windKn: 13, trim: { head: "luff" } });
    expect(r.offCourse || Math.abs(r.helm) > 10).toBe(true);
  });
});

describe("the states to try", () => {
  it("the frigate under topsails: each square topsail drawing or shivered, the main and mizzen aback as well, the spanker and the headsails drawing or spilled", () => {
    const combos = spillCombos(APOLLO, "topsails");
    // fore 2 x main 3 x mizzen 3 x head 2 x spanker 2 (no staysail is set under topsails but the fore topmast staysail, a headsail)
    expect(combos.length).toBe(72);
    expect(combos[0]).toEqual({});
    expect(combos.some((c) => c.fore === "aback")).toBe(false);
  });

  it("the cutter under both lugs: each lug drawing or spilled", () => {
    expect(spillCombos(CUTTER, "both lugs")).toEqual([{}, { spanker: "luff" }, { head: "luff" }, { head: "luff", spanker: "luff" }]);
    expect(spillCombos(CUTTER, "double-reefed fore lug")).toEqual([{}, { head: "luff" }]);
    expect(spillCombos(CUTTER, "bare poles")).toEqual([{}]);
  });
});

describe("the ladder picked from them", () => {
  it("begins with every sail drawing, and goes down by steps of 0.3 to 0.7 knots", () => {
    const ladder = pickLadder([st(6.3, 2), st(6.1, 2, { mizzen: "luff" }), st(5.8, 3, { mizzen: "aback" }), st(5.2, 4, { main: "luff" }), st(4.9, 4, { main: "luff", mizzen: "luff" }), st(4.4, 5, { main: "luff", mizzen: "aback" })]);
    expect(ladder.map((s) => s.speedKn)).toEqual([6.3, 5.8, 5.2, 4.9, 4.4]);
  });

  it("leaves out every state that needs more than ten degrees of helm, that she cannot hold her course in, or that leaves her under a knot", () => {
    const ladder = pickLadder([st(6, 2), st(5.5, 14, { fore: "luff" }), st(5.4, 3, { mizzen: "luff" }), { ...st(4.9, 1, { head: "luff" }), offCourse: true }, st(4.8, -9, { main: "luff" }), st(0.8, 0, { main: "luff", fore: "luff" })]);
    expect(ladder.map((s) => s.speedKn)).toEqual([6, 5.4, 4.8]);
  });

  it("of the states in reach of a step, takes the one that changes the fewest sails from the step before; and of those, the least helm", () => {
    const ladder = pickLadder([st(6, 2), st(5.5, 3, { main: "luff", mizzen: "aback" }), st(5.4, 6, { mizzen: "luff" }), st(5.6, 4, { spanker: "luff" })]);
    expect(ladder[1]).toMatchObject({ speedKn: 5.6, trim: { spanker: "luff" } });
  });

  it("with no state within a step, takes the next slower one", () => {
    const ladder = pickLadder([st(6, 2), st(4.5, 3, { main: "luff" }), st(4.4, 3, { main: "aback" })]);
    expect(ladder.map((s) => s.speedKn)).toEqual([6, 4.5]);
  });

  it("keeps every sail drawing as the first step even when that carries more than ten degrees of helm", () => {
    expect(pickLadder([st(6, 13), st(5.5, 4, { spanker: "luff" })]).map((s) => s.speedKn)).toEqual([6, 5.5]);
  });

  it("no ladder where she cannot hold the course with every sail drawing: her speed in that trial is of a freer course (T136)", () => {
    // The frigate in force 7 at 50.6 degrees under double-reefed topsails: the wheel hard over, she lay twenty degrees off
    // the course and made 5.29 knots, for 3.24 with her head held there. The master took her for two knots faster.
    expect(pickLadder([{ ...st(5.29, 35), offCourse: true }, st(3, 4, { main: "luff" })])).toEqual([]);
  });

  it("a step must leave her steerable half a point either side: one that is heavy or off her course there is left out", () => {
    // Found in the build: a state with seven degrees of helm at 144 degrees carried thirty and fell off her course at 138.
    const here = [st(6, 2), st(5.5, 3, { mizzen: "luff" }), st(5, 7, { main: "luff" }), st(4.5, 4, { head: "luff" }), st(4, 4, { spanker: "luff" })];
    const closer = [st(5.8, 2), st(5.3, 4, { mizzen: "luff" }), st(4.7, 22, { main: "luff" }), { ...st(4, 9, { head: "luff" }), offCourse: true }, st(3.8, -15, { spanker: "luff" })];
    const freer = [st(6.1, 2), st(5.6, 3, { mizzen: "luff" }), st(5.2, 5, { main: "luff" }), st(4.6, 3, { head: "luff" }), st(4.1, 2, { spanker: "luff" })];
    expect(pickLadder(here).map((s) => s.speedKn)).toEqual([6, 5.5, 5, 4.5, 4]);
    expect(pickLadder(here, [closer, freer]).map((s) => s.speedKn)).toEqual([6, 5.5, 4]);
    // A point beside on which she cannot be steered even with every sail drawing (closer to the wind than she lies)
    // is no point she will be sailed on: it rules nothing out.
    const pinching = [{ ...st(3, 35), offCourse: true }, { ...st(2.5, 35, { mizzen: "luff" }), offCourse: true }, { ...st(2, 35, { main: "luff" }), offCourse: true }];
    expect(pickLadder(here, [pinching, freer]).map((s) => s.speedKn)).toEqual([6, 5.5, 5, 4.5, 4]);
    // The first step is every sail drawing whatever lies beside it.
    expect(pickLadder(here, [[st(5, 3)]]).map((s) => s.speedKn)).toEqual([6]);
  });
});

describe("written down", () => {
  it("a ladder is one short string, and reads back as it was to a hundredth of a knot and a degree of helm", () => {
    const ladder = [st(6.31, 2), st(5.82, -3, { mizzen: "aback" }), st(5.2, 4, { mizzen: "aback", main: "luff", spanker: "luff" })];
    const text = encodeLadder(ladder);
    expect(text).toBe("aaaaaa6.31/2 aabaaa5.82/-3 albaal5.2/4");
    expect(decodeLadder(text)).toEqual(ladder);
    expect(decodeLadder("")).toEqual([]);
  });
});
