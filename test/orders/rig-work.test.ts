/**
 * The rigging's repair times (docs/design/balance-and-spares.md, C3; the user's answer to Q15): the
 * research's ranges, placed by the crew's training, slowed by the wind, a fifth quicker hove to.
 */
import { describe, expect, it } from "vitest";
import { rigWorkSeconds } from "../../src/orders/rig-work.ts";
import { rulingsOf, stepRulings } from "../../src/orders/rulings.ts";
import { ours } from "../../src/orders/world.ts";
import { AVERAGE_CREW } from "../../src/ship/types.ts";
import { frigateAtSea } from "./support.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";

function withCrew(training: number, speedKn = 6) {
  const w = frigateAtSea({ preset: "topsails", heading: 270, windKn: 13, speedKn });
  const v = ours(w);
  v.ship.crew = { ...AVERAGE_CREW, training };
  return { w, v };
}

describe("the rigging's repair times (C3)", () => {
  it("a brace rove anew in 5 to 10 minutes, a stay knotted in 15 to 30, a preventer in 2 to 5: the crack crew at the low end", () => {
    const min = (training: number, kind: "brace" | "stay" | "preventer") => rigWorkSeconds(withCrew(training).v, kind, 13) / 60;
    expect(min(1, "brace")).toBeCloseTo(5, 6);
    expect(min(0.5, "brace")).toBeCloseTo(7.5, 6);
    expect(min(0, "brace")).toBeCloseTo(10, 6);
    expect(min(1, "stay")).toBeCloseTo(15, 6);
    expect(min(0, "stay")).toBeCloseTo(30, 6);
    expect(min(1, "preventer")).toBeCloseTo(2, 6);
    expect(min(0, "preventer")).toBeCloseTo(5, 6);
  });

  it("slower in a gale, a fifth quicker hove to, and divided by a party's factor", () => {
    const { v } = withCrew(0.5);
    const base = rigWorkSeconds(v, "brace", 13);
    expect(rigWorkSeconds(v, "brace", 40)).toBeGreaterThan(base * 1.3);
    expect(rigWorkSeconds(v, "brace", 13, 2)).toBeCloseTo(base / 2, 6);
    expect(rigWorkSeconds(withCrew(0.5, 0).v, "brace", 13)).toBeCloseTo(base * 0.8, 6);
  });

  it("the boatswain's mates knot a cut brace in the time for her crew", () => {
    const { w, v } = withCrew(0.5);
    rulingsOf(v).cut = [{ group: "main", done: 0 }];
    let t = 0;
    for (; t < 3600 && v.rulings!.cut.length; t += 0.5) { w.t += 0.5; stepRulings(w, []); }
    expect(t / 60).toBeGreaterThan(7);
    expect(t / 60).toBeLessThan(8);
  });

  it("a stay cut: the preventer up in about three and a half minutes, then the stay knotted in about 22 more", () => {
    const { w, v } = withCrew(0.5);
    rulingsOf(v).stays = [{ mast: "fore", done: 0, at: w.t }];
    let up = 0, t = 0;
    for (; t < 7200 && v.rulings!.stays!.length; t += 0.5) {
      w.t += 0.5; stepRulings(w, []);
      if (!up && !v.ship.unstayed?.fore) up = t;
    }
    expect(up / 60).toBeGreaterThan(3);
    expect(up / 60).toBeLessThan(4);
    expect((t - up) / 60).toBeGreaterThan(21);
    expect((t - up) / 60).toBeLessThan(24);
  });
});

describe("the boatswain's pace follows his men (T65)", () => {
  it("a stay begun with the trimmers away is knotted in the full time once they are back, not ten times it", () => {
    const { w, v } = withCrew(0.5);
    const men = billFor(v.cls).groups.find((g) => g.id === "sail-trimmers")!.men;
    rulingsOf(v).out["sail-trimmers"] = men - Math.ceil(men / 10);
    w.t += 0.5; stepRulings(w, []);
    rulingsOf(v).stays = [{ mast: "fore", done: 0, at: w.t }];
    for (let t = 0; t < 10 * 60; t += 0.5) { w.t += 0.5; stepRulings(w, []); }
    expect(v.ship.crew.hands).toBeLessThan(0.15);
    rulingsOf(v).out["sail-trimmers"] = 0;
    let t = 0;
    for (; t < 4 * 3600 && v.rulings!.stays!.length; t += 0.5) { w.t += 0.5; stepRulings(w, []); }
    // The preventer pulled in to its own time (about 3.5 minutes), then the stay's 22.5.
    expect(t / 60).toBeLessThan(27);
  });
});
