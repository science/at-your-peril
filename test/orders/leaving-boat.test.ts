/**
 * The boat sent in, and the ship left to run (the week played, 2026-12-28): told to stand off a shoal as the cutter shoved off, she ran northeast at eight knots for an
 * hour and a half with nobody saying a word, and the boat was three hours late. The first lieutenant says it at once.
 */
import { describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { looksForHer } from "../../src/orders/leaving-boat.ts";
import { boatAwayStep } from "../../src/orders/landing-aims.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { carryOn, openCouncil } from "../../src/orders/raid-council.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { errandBoat } from "../../src/orders/landing.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { keptWorld } from "../support/kept.ts";

/** The raid's boat just shoved off for the cove, two miles and more off in clear water, and the ship hove to. */
const sent = keptWorld(() => {
  const w = raidLevel(1), c = w.shorePlaces!.find((p) => p.id === "cove")!, me = ours(w);
  Object.assign(me.ship, { x: c.x - 1.6 * NAUTICAL_MILE, y: c.y + 1.6 * NAUTICAL_MILE });
  hoistOut(w);
  for (let i = 0; i < 1200 && me.boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
  openCouncil(w); carryOn(w); w.raid!.plan.place = "cove";
  for (let i = 0; i < 1200 && !errandBoat(w); i++) stepWorld(w);
  return w;
});
const asks = (w: World) => (w.officers.inquiry?.kind === "leaving-boat" ? w.officers.inquiry : null);
const run = (w: World, s: number, until = () => false) => { const t = w.t; while (w.t - t < s && !until()) stepWorld(w); return w.t - t; };

describe("the ship running from her own boat", () => {
  it("full and by out to sea with the boat gone in: he says so within a quarter of an hour, and offers to heave to for her", () => {
    const w = sent();
    issueOrder(w, { kind: "full-and-by", tack: "larboard" });
    const from = { x: ours(w).ship.x, y: ours(w).ship.y };
    run(w, 900, () => !!asks(w));
    const q = asks(w)!;
    expect(q, "asked").toBeTruthy();
    expect(Math.hypot(ours(w).ship.x - from.x, ours(w).ship.y - from.y)).toBeLessThan(NAUTICAL_MILE);
    expect(q).toMatchObject({ role: "first-lieutenant", proposal: { kind: "heave-to" } });
    expect(inquiryWords(q, w)).toMatch(/^We're running away from our own boat, sir: .* knots? to the .*, and the cutter left us .* back\. They'll look for us where they left us\. Shall we heave to for her\?$/);
  });

  it("hove to, or making for the place, she is not running from her", () => {
    const w = sent();
    run(w, 1200);
    expect(asks(w)).toBeNull();
    issueOrders(w, [{ kind: "make-for", target: "cove", name: "the cove" }], ours(w));
    run(w, 600, () => !!asks(w));
    expect(asks(w)).toBeNull();
  });

  it("told no, he holds his tongue till she has run a good deal further", () => {
    const w = sent();
    issueOrder(w, { kind: "full-and-by", tack: "larboard" });
    run(w, 900, () => !!asks(w));
    answerInquiry(w, false);
    const at = { x: ours(w).ship.x, y: ours(w).ship.y }, gone = () => Math.hypot(ours(w).ship.x - at.x, ours(w).ship.y - at.y);
    run(w, 3600, () => !!asks(w));
    expect(gone()).toBeGreaterThan(4 * CABLE);
    expect(asks(w)).toBeTruthy();
  });
});

describe("standing in to look for a boat long overdue (the same night: 'stand in closer', 'heave to', by turns)", () => {
  it("told to stand in and look for her, nobody would have her hove to till she is seen", () => {
    const w = sent(), boat = errandBoat(w)!, o = boatOfficerOf(boat)!, me = ours(w);
    o.due = w.t - 3600; o.duty = "returning"; delete o.landing; w.landingsDue = [{ boat: boat.id }] as never;
    // Six miles from her: she is not to be seen.
    Object.assign(me.ship, { x: me.ship.x - 6 * NAUTICAL_MILE, u: 5 * KNOT }); me.crew.manoeuvre = null;
    expect(boatAwayStep(w, "with the party").remind).toMatch(/stand in closer, and look for her/);
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    expect(looksForHer(w, boat)).toBe(true);
    issueOrder(w, { kind: "heave-to" });
    expect(looksForHer(w, boat)).toBe(false);
  });
});
