import { describe, expect, it } from "vitest";
import { chartedDepth } from "../../src/coast/coast.ts";
import { comeTo, tackleOf } from "../../src/orders/anchors.ts";
import { describeEvent } from "../../src/present/text.ts";
import { conOf } from "../../src/orders/con.ts";
import { intentions } from "../../src/present/con.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";
import { rideFor, sloopOnTheAnchorage } from "./support.ts";

/** The sloop under topsails standing north at four knots, the wind westerly, her bowers bent and cock-billed. */
function standingIn(o: { y?: number; windKn?: number } = {}) {
  const w = sloopOnTheAnchorage({ heading: 0, speedKn: 4, windKn: o.windKn ?? 12, windFrom: 270, preset: "topsails", y: o.y ?? 0 });
  const v = w.ships[0]!;
  for (const a of tackleOf(v)) if (a.id === "best-bower" || a.id === "small-bower") { a.bent = true; a.where = "cock-billed"; }
  return { w, v, start: { x: v.ship.x, y: v.ship.y } };
}

describe("coming to an anchor at the captain's spot (anchoring.md, M6 and A5; the user, 2026-12-16)", () => {
  it("'anchor here': the master rounds her to, lets go when her way is off, veers to five times the depth and reports", () => {
    const { w, v, start } = standingIn();
    expect(comeTo(w, v, {})).toEqual({ ok: true });
    const events = rideFor(w, 20);
    const up = events.find((e) => e.type === "BroughtUp");
    expect(up).toBeDefined();
    const a = tackleOf(v)[0]!;
    expect(a).toMatchObject({ where: "down", bitten: true });
    // Near where he was told: she runs on a little while she rounds to and loses her way.
    expect(Math.hypot(a.at!.x - start.x, a.at!.y - start.y)).toBeLessThan(300);
    const depth = chartedDepth(w, a.at!);
    expect(a.out / depth).toBeGreaterThan(4.5);
    expect(a.out / depth).toBeLessThan(6);
    expect(describeEvent(up!, w)).toMatch(/^Master: Brought up in [a-z-]+ fathoms, sir, sand, with [a-z-]+ fathoms veered\.$/);
    // The anchor's own "brought up" is not said a second time.
    expect(events.some((e) => e.type === "AnchorBitten")).toBe(false);
    expect(v.comingTo).toBeUndefined();
  });

  it("'anchor in twelve metres': he stands on with the lead going until it gives the depth, and anchors there", () => {
    const { w, v } = standingIn({ y: -1100 });
    const want = 12;
    expect(chartedDepth(w, v.ship)).toBeLessThan(want - 2);
    expect(comeTo(w, v, { depth: want })).toEqual({ ok: true });
    const events = rideFor(w, 30);
    expect(events.some((e) => e.type === "BroughtUp")).toBe(true);
    const a = tackleOf(v)[0]!;
    expect(chartedDepth(w, a.at!)).toBeGreaterThan(want - 1);
    expect(chartedDepth(w, a.at!)).toBeLessThan(want + 2.5);
  });

  it("in a strong breeze he veers to seven times the depth", () => {
    const { w, v } = standingIn({ windKn: 24 });
    comeTo(w, v, {});
    rideFor(w, 25);
    const a = tackleOf(v)[0]!;
    expect(a.out / chartedDepth(w, a.at!)).toBeGreaterThan(6.5);
  });

  it("with no cable bent he cannot: the first lieutenant says how long bending takes", () => {
    const w = sloopOnTheAnchorage({ heading: 0, speedKn: 4 });
    expect(comeTo(w, w.ships[0]!, {})).toEqual({ ok: false, why: "not bent", seconds: 600 });
  });

  it("the depth asked is kept in fathoms in his report", () => {
    const { w, v } = standingIn();
    comeTo(w, v, {});
    const up = rideFor(w, 20).find((e) => e.type === "BroughtUp")!;
    const a = tackleOf(v)[0]!;
    expect(up.data!.fathoms).toBe(Math.round(chartedDepth(w, a.at!) / FATHOM));
  });
});

describe("the con while he brings her to an anchor (the coordinator's playthrough, 2026-12-17)", () => {
  it("the helm and the sails are the master's until she is brought up, and he says what he means to do", () => {
    const { w, v } = standingIn({ y: -1100 });
    comeTo(w, v, { depth: 12 });
    expect(conOf(w)).toMatchObject({ helm: "master", sails: "master", helmWork: "anchoring" });
    expect(intentions(w)).toMatch(/bring her to an anchor in [a-z-]+ fathoms/);
    rideFor(w, 30);
    expect(v.comingTo).toBeUndefined();
    expect(conOf(w)).toMatchObject({ helm: "captain", sails: "captain" });
  });
});
