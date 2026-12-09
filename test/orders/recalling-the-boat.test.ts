/**
 * Recalling the boat (docs/design/recalling-the-boat.md, R4 to R6), from the user's recovery of
 * 2026-12-08: the ship hove to with the cutter lying 11 m off her lee side, the recall made by
 * flag, the ship drifting onto her before it was read, a gentle touch counted as running foul of
 * her, and the boat sailing round a 120 m loop before she took the line.
 *
 * R4: within a cable the recall is a hail, answered at once. R5: a boat already within a heaving
 * line's throw of the lee side takes a line, without making sail. R6: once the recall is ordered,
 * she is meant to be close, and a touch short of a hard blow is not running foul of her.
 */
import { describe, expect, it } from "vitest";
import { officerOf, recallBoat } from "../../src/orders/boat-officer.ts";
import { boatAlongside, boatVessel, FIRST_CUTTER } from "../../src/orders/boats.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import { meantVessels, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { isSet } from "../../src/ship/ship.ts";
import { cutterLyingBy as boatAt, sail } from "./support.ts";

const recallFlying = (w: World) => hoistsOf(ours(w)).some((h) => h.kind === "recall" && h.down === undefined);
const sailSet = (w: World) => Object.values(boatVessel(w)!.ship.sails).some((s) => isSet(s));

describe("R4: within a cable the recall is a hail", () => {
  it("a boat 100 m off is hailed, answers at once and comes back: no flag goes up", () => {
    const w = boatAt(-40, 90);
    expect(recallBoat(w)).toEqual({ ok: true, hailed: true });
    expect(recallFlying(w)).toBe(false);
    expect(officerOf(w)!.duty).toBe("returning");
    sail(w, 1200, (t) => t.includes("BoatAlongside"));
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
  });

  it("beyond a cable the flag goes up as before, and she obeys only when her officer has read it", () => {
    const w = boatAt(0, 300);
    expect(recallBoat(w)).toEqual({ ok: true });
    expect(recallFlying(w)).toBe(true);
    expect(officerOf(w)!.duty).toBe("lying-to");
  });
});

describe("R5: a boat already in place takes a line", () => {
  it("lying 11 m off the lee side abreast the main mast, she is hauled in without making sail", () => {
    const w = boatAt(0, 6 + 1 + 11);
    expect(recallBoat(w)).toEqual({ ok: true, hailed: true });
    let sailed = false;
    for (let i = 0; i < 120 && boatAlongside(w) !== FIRST_CUTTER; i++) { stepWorld(w); sailed ||= sailSet(w); }
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
    expect(sailed).toBe(false);
  });

  it("on the weather side she does not: she sails round to the lee", () => {
    const w = boatAt(0, -20);
    expect(recallBoat(w)).toEqual({ ok: true, hailed: true });
    sail(w, 30);
    expect(boatAlongside(w)).toBeNull();
    expect(officerOf(w)!.duty).toBe("returning");
  });
});

describe("R6: once the recall is ordered she is meant to be close", () => {
  it("from the order, before her officer has read the flag", () => {
    const w = boatAt(0, 300);
    expect(meantVessels(w).has(FIRST_CUTTER)).toBe(false);
    recallBoat(w);
    expect(officerOf(w)!.duty).toBe("lying-to");
    expect(meantVessels(w).has(FIRST_CUTTER)).toBe(true);
  });
});
