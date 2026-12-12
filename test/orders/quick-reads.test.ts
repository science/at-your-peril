/**
 * Reads made each step that cost nothing while nothing has happened (T16): the guns of a ship that has
 * never worked them, and her damage aloft. Each gives what it gave before.
 */
import { describe, expect, it } from "vitest";
import { damageAloft } from "../../src/crew/balance.ts";
import { ensureGuns, gunsOf } from "../../src/orders/guns.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea } from "./support.ts";

describe("the guns of a ship that has never worked them", () => {
  it("are what ensureGuns would make her, kept for her class and frozen, so no reader can work them unseen", () => {
    const w = frigateAtSea(), me = ours(w);
    expect(me.guns).toBeUndefined();
    const read = gunsOf(me);
    expect(gunsOf(me)).toBe(read);
    expect(Object.isFrozen(read) && Object.isFrozen(read.state) && Object.values(read.state).every((s) => Object.isFrozen(s) && Object.isFrozen(s.loaded))).toBe(true);
    expect(me.guns).toBeUndefined(); // reading stores nothing
    const own = ensureGuns(me);
    expect(own).not.toBe(read);
    expect(own).toEqual(read);
    own.state[Object.keys(own.state)[0]!]!.stage = "run-out"; // her own, to work
    expect(gunsOf(me)).toBe(own);
  });
});

describe("her damage aloft", () => {
  it("is nothing for a sound ship, and each sail split or lost and each spar lost, in order, for a damaged one", () => {
    const w = frigateAtSea(), s = ours(w).ship;
    expect(damageAloft(s)).toBe("");
    s.sails["main-topsail"]!.split = true;
    s.sails["fore-course"]!.lost = true;
    const lost = Object.keys(s.sectionsLost)[2]!;
    s.sectionsLost[lost] = true;
    expect(damageAloft(s)).toBe(["fore-course!", "main-topsail", `#${lost}`].sort().join(","));
  });
});
