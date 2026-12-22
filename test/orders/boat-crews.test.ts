/**
 * T138 (the user, 2026-12-20): a boat's crew drawn as the period drew it, and the guns made up from the idlers.
 * "The boat loses crew but not all from the guns. And whatever crews are lost from the guns are replaced by idlers if
 * available."
 */
import { describe, expect, it } from "vitest";
import { hookOnWhen } from "../../src/crew/boats.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { boatParty, boatVessel, clearAway, FIRST_CUTTER, hoistOut, manPrize, putPrizeCrew } from "../../src/orders/boats.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { drawInOrder, drawParty, idlersLeft, madeUpWords, menAway, partyMen, partyOf, releaseParty } from "../../src/orders/parties.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { enforce } from "../../src/orders/rulings.ts";
import { manPumps, pumpsWords, takeFromGunsAsk } from "../../src/orders/water.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

/** The Albatross at quarters, her hands to spare and the sail trimmers she can spare already at other work. */
function sparesGone(): World {
  const w = createFirstCommand(1);
  beatToQuarters(w);
  ensureGuns(ours(w));
  expect(drawInOrder(w, ours(w), "rigging", 26)).toEqual({ spare: 17, trimmers: 9, short: 0 });
  enforce(w, ours(w));
  return w;
}

describe("the guns made up from the idlers (T138)", () => {
  it("the Albatross has four idlers to put to the guns: a third of her officers and idlers (ESTIMATE)", () => {
    const w = createFirstCommand(1);
    expect(idlersLeft(ours(w))).toBe(4);
  });

  it("a gun crew thinned by a party is made up from the idlers: the pairs keep full crews", () => {
    const w = sparesGone(), us = ours(w);
    expect(drawParty(w, us, "pumps", 4, "guns")).toMatchObject({ ok: true, men: 4, from: "guns", silenced: 0, filled: { idlers: 4, spare: 0 } });
    enforce(w, us);
    expect(menAway(us, "idlers")).toBe(4);
    expect(idlersLeft(us)).toBe(0);
    for (const g of ["upper-9", "upper-8"]) expect(menAway(us, g)).toBe(0);
    expect(ensureGuns(us).men?.["upper-9"]).toBeUndefined();
  });

  it("only when the idlers are gone does a pair go short", () => {
    const w = sparesGone(), us = ours(w);
    drawParty(w, us, "pumps", 4, "guns");
    enforce(w, us);
    expect(drawParty(w, us, "pumps", 18, "guns")).toMatchObject({ men: 18, silenced: 0, filled: { idlers: 0, spare: 0 } });
    expect(drawParty(w, us, "pumps", 4, "guns")).toMatchObject({ men: 4, silenced: 2 });
  });

  it("the idlers go first, then the hands to spare, the most wanted crews first: a pair that would fall silent keeps its crew", () => {
    const w = createFirstCommand(1), us = ours(w);
    beatToQuarters(w);
    ensureGuns(us);
    // Sixteen hands to spare left (one at other work) and four idlers: twenty men to make up the guns.
    drawInOrder(w, us, "rigging", 1);
    const r = drawParty(w, us, "sweeps", 8, "guns", undefined, { whole: true });
    expect(r).toMatchObject({ ok: true, men: 8, silenced: 0, filled: { idlers: 4, spare: 4 } });
    enforce(w, us);
    expect(menAway(us, "surplus")).toBe(5);
  });

  it("released, the party's men go back to their guns, and the idlers to their own work", () => {
    const w = sparesGone(), us = ours(w);
    drawParty(w, us, "pumps", 4, "guns");
    enforce(w, us);
    releaseParty(us, "pumps");
    enforce(w, us);
    expect(menAway(us, "idlers")).toBe(0);
    expect(partyOf(us, "made-up")?.from ?? {}).toEqual({});
  });

  it("not at quarters nothing is made up: the watch does the work", () => {
    const w = createFirstCommand(1), us = ours(w);
    drawParty(w, us, "pumps", 4, "guns");
    enforce(w, us);
    expect(menAway(us, "idlers")).toBe(0);
  });
});

describe("a boat's crew drawn as the period drew it (T138)", () => {
  it("cleared away at quarters (armed): two marines, two prime seamen from the tops, the rest of the hands to spare", () => {
    const w = createFirstCommand(1), us = ours(w);
    beatToQuarters(w);
    const r = clearAway(w, FIRST_CUTTER);
    expect(r.mustered).toMatchObject({ men: 10, marines: 2, prime: 2, spare: 6, trimmers: 0, guns: 0 });
    expect(partyOf(us, boatParty(FIRST_CUTTER))!.from).toEqual({ marines: 2, "sail-trimmers": 2, surplus: 6 });
  });

  it("the jolly boat's five: a marine and her cox'n", () => {
    const w = createFirstCommand(1);
    beatToQuarters(w);
    expect(clearAway(w, "jolly-boat").mustered).toMatchObject({ men: 5, marines: 1, prime: 1, spare: 3 });
  });

  it("her crew stay away from the ship while she is away: manned, they are in her, not back at their stations", () => {
    const w = createFirstCommand(1), us = ours(w);
    beatToQuarters(w);
    issueOrder(w, { kind: "heave-to" });
    clearAway(w, FIRST_CUTTER);
    until(w, () => us.boats.boats[FIRST_CUTTER]?.stage === "cleared away" && !us.boats.work && Math.abs(us.ship.u) < 0.3, 900);
    expect(hoistOut(w, FIRST_CUTTER).ok).toBe(true);
    until(w, () => !!boatVessel(w, FIRST_CUTTER) && !us.boats.work, 900);
    expect(boatVessel(w, FIRST_CUTTER)).not.toBeNull();
    expect(partyMen(partyOf(us, boatParty(FIRST_CUTTER)))).toBe(10);
  });

  it("hoisted out at quarters with no crew mustered, her crew are mustered as she is manned", () => {
    const w = createFirstCommand(1), us = ours(w);
    beatToQuarters(w);
    expect(hoistOut(w, FIRST_CUTTER).ok).toBe(true);
    hookOnWhen(us.boats, "now"); // under way, she would wait at the falls for the way to come off (T187, 5)
    until(w, () => !!boatVessel(w, FIRST_CUTTER) && !us.boats.work, 1200);
    expect(partyMen(partyOf(us, boatParty(FIRST_CUTTER)))).toBe(10);
    expect(partyOf(us, boatParty(FIRST_CUTTER))!.from["sail-trimmers"]).toBe(1); // her cox'n
  });

  it("a prize crew put aboard stays in the prize: the boat's men are five fewer, and five are away in the prize", () => {
    const w = createFirstCommand(1), us = ours(w);
    beatToQuarters(w);
    clearAway(w, FIRST_CUTTER);
    putPrizeCrew(w, us, FIRST_CUTTER, "brig", 5);
    expect(partyMen(partyOf(us, boatParty(FIRST_CUTTER)))).toBe(5);
    expect(partyOf(us, "prize:brig")!.from).toEqual({ marines: 2, "sail-trimmers": 1, surplus: 2 });
    releaseParty(us, boatParty(FIRST_CUTTER));
    expect(partyMen(partyOf(us, "prize:brig"))).toBe(5);
  });

  it("the ship's own prize crew, laid aboard or sent in the prize's boat, is drawn from the ship as a boat's going armed", () => {
    const w = createFirstCommand(1), us = ours(w);
    beatToQuarters(w);
    manPrize(w, "brig", 5);
    expect(partyOf(us, "prize:brig")!.from).toEqual({ marines: 1, "sail-trimmers": 1, surplus: 3 });
  });
});

/** Steps the world until `done`, up to `seconds`. */
function until(w: World, done: () => boolean, seconds: number): void {
  for (const end = w.t + seconds; w.t < end && !done(); ) stepWorld(w);
}

describe("the first lieutenant says the crews are made up (T138)", () => {
  it("men to the pumps from the guns: the after guns' crews made up from the idlers", () => {
    const w = sparesGone(), us = ours(w);
    expect(pumpsWords(manPumps(w, us, 4, "guns"))).toBe("Four men to the pumps, aye aye, sir, from the after guns' crews. The after guns' crews are made up from the idlers.");
  });

  it("past the idlers, as far as they go, and the pairs left without a crew", () => {
    const w = sparesGone(), us = ours(w);
    drawParty(w, us, "pumps", 18, "guns");
    expect(madeUpWords({ men: 8, filled: { idlers: 4, spare: 0 } })).toBe(" The after guns' crews are made up from the idlers as far as they go.");
    expect(takeFromGunsAsk(4, 0, 4)).toBe("Shall I take four from the after guns' crews? The idlers would make up their crews.");
    expect(takeFromGunsAsk(6, 1, 4)).toBe("Shall I take six from the after guns' crews? The idlers would make up their crews as far as they go. That would leave the aftermost pair of guns without a crew.");
  });
});
