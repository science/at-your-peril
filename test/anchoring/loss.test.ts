/**
 * A13: an anchor lost, written with its circumstances (anchoring.md, M9). Slipped and not recovered, cut, or lost
 * with its cable parted, each is judged as it happens, of necessity, by neglect or by accident, from what the game
 * knows then; the mission's close writes the anchors still lost into the vessel's book (expended.ts), and a
 * recovered anchor is not written.
 */
import { describe, expect, it } from "vitest";
import { addVessel } from "../../src/orders/world.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { cut, recover, slip, tackleOf } from "../../src/orders/anchors.ts";
import { bookAtClose, bookLostAnchors } from "../../src/orders/anchor-loss.ts";
import { expendedOf, expendedSentence } from "../../src/orders/expended.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { rideFor, riding } from "./support.ts";

describe("an anchor lost, judged as it goes (A13)", () => {
  it("slipped with an enemy in sight and not recovered: of necessity, written at the close", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    const french = addVessel(w, { id: "french", cls: CHASSE_MAREE, name: "Espérance", preset: "plain sail", heading: 0, speedKn: 4, x: v.ship.x, y: v.ship.y + 3000, weatherliness: estimateWeatherliness(CHASSE_MAREE, "plain sail", 12) });
    french.nation = "french";
    rideFor(w, 2);
    expect(slip(w, v, "best-bower").ok).toBe(true);
    rideFor(w, 3);
    expect(expendedOf(v)).toEqual([]);
    bookLostAnchors(w, v);
    expect(expendedOf(v).map(expendedSentence)).toEqual(["The best bower was slipped with the enemy in sight, and not recovered."]);
    expect(expendedOf(v)[0]!.why).toBe("necessity");
  });

  it("slipped in moderate weather with no enemy, and not recovered: by neglect", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 2);
    slip(w, v, "best-bower");
    rideFor(w, 3);
    bookLostAnchors(w, v);
    expect(expendedOf(v)).toMatchObject([{ kind: "anchor:best-bower", why: "neglect", what: "slipped with no enemy in sight and the weather moderate, and not recovered" }]);
  });

  it("cut in a gale: of necessity", () => {
    const { w, v } = riding({ windKn: 38, scope: 7 });
    rideFor(w, 1);
    cut(w, v, "best-bower");
    bookLostAnchors(w, v);
    expect(expendedOf(v)).toMatchObject([{ why: "necessity", what: "cut in a gale, and not recovered" }]);
  });

  it("slipped and then recovered by its buoy: nothing written", () => {
    const { w, v } = riding({ windKn: 8, scope: 5 });
    rideFor(w, 2);
    slip(w, v, "best-bower");
    rideFor(w, 3);
    expect(recover(w, v, "best-bower").ok).toBe(true);
    rideFor(w, 60);
    expect(tackleOf(v).find((a) => a.id === "best-bower")!.where).not.toBe("slipped");
    bookLostAnchors(w, v);
    expect(expendedOf(v)).toEqual([]);
  });

  it("the close writes each loss once, however often it is called", () => {
    const { w, v } = riding({ windKn: 38, scope: 7 });
    rideFor(w, 1);
    cut(w, v, "best-bower");
    bookLostAnchors(w, v);
    bookLostAnchors(w, v);
    expect(expendedOf(v)).toHaveLength(1);
    expect(expendedOf(v)[0]!.count).toBe(1);
  });

  it("parted in a gale with the master's advice to veer not taken: by neglect", () => {
    const { w, v, a } = riding({ windKn: 36, scope: 3, sea: 3 });
    w.officers.memory["best-bower"] = { kind: "riding-hard", nature: "harm", raises: 1, at: w.t, level: 0, goneSince: null };
    // The cable worn nearly through: it parts in the next snatch.
    a.wear = 0.9;
    const parted = rideFor(w, 60).some((e) => e.type === "CableParted");
    expect(parted).toBe(true);
    bookLostAnchors(w, v);
    expect(expendedOf(v)).toMatchObject([{ kind: "anchor:best-bower", why: "neglect", what: "lost when its cable parted in a gale, the master's advice not taken" }]);
  });

  it("parted in a gale with no advice refused: of necessity", () => {
    const { w, v, a } = riding({ windKn: 36, scope: 3, sea: 3 });
    a.wear = 0.9;
    expect(rideFor(w, 60).some((e) => e.type === "CableParted")).toBe(true);
    bookLostAnchors(w, v);
    expect(expendedOf(v), JSON.stringify(expendedOf(v))).toMatchObject([{ why: "necessity", what: "lost when its cable parted in a gale" }]);
  });
});

describe("the book at the close (A13)", () => {
  it("reads the anchors still lost without writing them", () => {
    const { w, v } = riding({ windKn: 38, scope: 7 });
    rideFor(w, 1);
    cut(w, v, "best-bower");
    expect(bookAtClose(w, v).map(expendedSentence)).toEqual(["The best bower was cut in a gale, and not recovered."]);
    expect(expendedOf(v)).toEqual([]);
    bookLostAnchors(w, v);
    expect(bookAtClose(w, v)).toHaveLength(1);
  });
});
