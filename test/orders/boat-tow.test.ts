/**
 * Our own boat taken in tow (towing.md Q6; the user, 2026-12-11): "take the cutter in tow" veers her astern on
 * her painter, as the boat officer's boat is towed astern of a prize (boat-officer.ts, `holdInTow`); "recall
 * the cutter" or "hoist in the cutter" hauls her up alongside again.
 */
import { describe, expect, it } from "vitest";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { worldToBody } from "../../src/ship/outline.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { boatAlongside, boatVessel, boatsReport, FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

function manned(): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90, seed: 1 });
  expect(hoistOut(w).ok).toBe(true);
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  expect(boatAlongside(w)).toBe(FIRST_CUTTER);
  return w;
}

describe("our boat taken in tow", () => {
  it("alongside, she is veered astern on her painter and follows us under sail", () => {
    const w = manned();
    const said = carryOutDeck(w, { kind: "tow", what: "take", vessel: FIRST_CUTTER }).join("\n");
    expect(said).toContain("First lieutenant: Veer the cutter astern, aye aye, sir: she'll tow on her painter.");
    expect(boatAlongside(w)).toBeNull();
    expect(officerOf(w)?.duty).toBe("in-tow");
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    sail(w, 600);
    const at = worldToBody(ours(w).ship, boatVessel(w)!.ship);
    expect(at.x).toBeLessThan(-ours(w).cls.hull.lwl / 2);
    expect(Math.abs(at.y)).toBeLessThan(1);
    expect(boatsReport(w, () => "")).toContain("The cutter is in tow astern of us");
  });

  it("recalled, she is hauled up alongside again", () => {
    const w = manned();
    carryOutDeck(w, { kind: "tow", what: "take", vessel: FIRST_CUTTER });
    sail(w, 30);
    carryOutDeck(w, { kind: "boat", what: "recall", boat: FIRST_CUTTER });
    sail(w, 300, (t) => t.includes("BoatAlongside"));
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
  });

  it("away and far off, she must be recalled first", () => {
    const w = manned();
    const b = boatVessel(w)!;
    carryOutDeck(w, { kind: "tow", what: "take", vessel: FIRST_CUTTER });
    b.officer = null;
    w.ships[0]!.boatRope = null;
    b.ship.x += 1000;
    const said = carryOutDeck(w, { kind: "tow", what: "take", vessel: FIRST_CUTTER }).join("\n");
    expect(said).toContain("recall her first");
  });
});
