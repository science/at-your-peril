import { describe, expect, it } from "vitest";
import { chartedDepth, depthAt } from "../../src/coast/coast.ts";
import { COMMON_SCOPE, LONG_SCOPE, comeTo, hawseOf, plannedScope, swingFoul, tackleOf } from "../../src/orders/anchors.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { envOf, ours, stepWorld } from "../../src/orders/world.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { orderManoeuvre } from "../../src/crew/master.ts";
import type { GameEvent } from "../../src/orders/types.ts";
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

  it("hove to she still forereaches (six points, a fresh breeze): he lays her yards aback, and lets go as her way comes off", () => {
    // (T141: hove to at six points in a fresh breeze the sloop carries a knot through the water, and the anchor waited
    // for her way to come off for as long as she lay there.)
    const { w, v } = standingIn({ windKn: 24 });
    comeTo(w, v, {});
    rideFor(w, 6);
    expect(tackleOf(v)[0]!.where).toBe("down");
  });

  it("hove to by the master himself while he kept her at five knots, he lets go within five minutes, and never runs on", () => {
    // (T218, the pickup of week 62: his keeping of the speed ended only at the order to anchor, and filled the spanker of
    // a ship lying to. She ran a mile and a half at five knots, the lead shoaling from eighteen fathoms to two, and struck.)
    const { w, v } = standingIn({ windKn: 19, y: 600 });
    issueOrder(w, { kind: "keep-speed", kn: 5 });
    rideFor(w, 3);
    orderManoeuvre(v.crew, v.ship, envOf(w), "heave-to");
    rideFor(w, 8);
    expect(v.crew.speed, "hove to, he keeps no speed").toBeNull();
    const from = { x: v.ship.x, y: v.ship.y };
    comeTo(w, v, {});
    rideFor(w, 5);
    expect(tackleOf(v)[0]!.where).toBe("down");
    expect(Math.hypot(v.ship.x - from.x, v.ship.y - from.y)).toBeLessThan(300);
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

// The coordinator (2026-12-18), from the seed 3 play: brought up in nine fathoms with the long service veered in the
// gale, her swing reached ground that dries on rock, and she struck and bilged. He weighs the circle first, by the chart.
describe("the master weighs her swinging room before he brings her up", () => {
  /** The bad run's berth: the anchorage at seed 3, the ship where she brought up, the westerly as it stood. */
  function atTheBadBerth(galeLooked: boolean) {
    const w = anchorageLevel(3, { stranger: false });
    if (!galeLooked) delete w.levelOrders!.galeLooked;
    const v = ours(w);
    v.ship.x = 692.9; v.ship.y = 384.4; v.ship.heading = 188.3; v.ship.u = 1; v.ship.v = 0;
    for (const a of tackleOf(v)) if (a.id === "best-bower" || a.id === "small-bower") { a.bent = true; a.where = "cock-billed"; }
    return { w, v };
  }

  it("there, with a gale looked for, the long service's circle is foul: ground that dries at low water", () => {
    const { w, v } = atTheBadBerth(true);
    expect(swingFoul(w, v, hawseOf(v), plannedScope(w))).toBe("drying");
  });

  it("with no gale looked for and a moderate breeze, he plans for the common scope", () => {
    const { w } = atTheBadBerth(false);
    expect(plannedScope(w)).toBe(COMMON_SCOPE);
  });

  it("asked for nine fathoms there, he says why and brings her up further out, where the circle is clear", () => {
    const { w, v } = atTheBadBerth(true);
    const told: GameEvent[] = [];
    expect(comeTo(w, v, { depth: depthAt(w, hawseOf(v)) })).toEqual({ ok: true });
    for (let i = 0; i < 60 * 120 && !told.some((e) => e.type === "BroughtUp"); i++) told.push(...stepWorld(w));
    const moved = told.find((e) => e.type === "BerthMoved");
    expect(moved && describeEvent(moved, w)).toMatch(/^Master: I'll bring her up [a-z-]+ (?:cables?|a cable) further out, sir: she'd swing onto ground that dries at low water at this scope\.$/);
    expect(told.some((e) => e.type === "BroughtUp")).toBe(true);
    const a = tackleOf(v).find((x) => x.where === "down")!;
    expect(swingFoul(w, v, a.at!, LONG_SCOPE)).toBeNull();
  });
});
