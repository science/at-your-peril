/**
 * Work parties (src/orders/parties.ts): men drawn off their stations to a piece of work, shared by the pumps
 * and the bending of sails (balance-and-spares.md, S2).
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { ensureGuns, gunPace } from "../../src/orders/guns.ts";
import { drawParty, menAway, partyOf, releaseParty } from "../../src/orders/parties.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { enforce, stepRulings } from "../../src/orders/rulings.ts";
import { ours } from "../../src/orders/world.ts";

describe("work parties", () => {
  it("a ship with no party has none: v.parties is absent", () => {
    const w = createFirstCommand(1);
    expect(ours(w).parties).toBeUndefined();
    stepRulings(w, []);
    expect(ours(w).parties).toBeUndefined();
  });

  it("topmen of a mast are drawn from the sail trimmers, which slows her sail handling; released, they come back with no rulings at all", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    beatToQuarters(w);
    expect(drawParty(w, us, "bend:fore-topsail", 6, "topmen-of:fore")).toMatchObject({ ok: true, men: 6, from: "trimmers" });
    expect(menAway(us, "sail-trimmers")).toBe(6);
    expect(us.rulings).toBeUndefined();
    stepRulings(w, []);
    expect(us.ship.crew.hands).toBeLessThan(1);
    expect(releaseParty(us, "bend:fore-topsail")).toBe(6);
    stepRulings(w, []);
    expect(us.ship.crew.hands).toBeUndefined();
    expect(us.parties).toEqual([]);
  });

  it("two parties draw on the same crews without taking a man twice", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    beatToQuarters(w);
    ensureGuns(us);
    drawParty(w, us, "pumps", 8, "guns");
    drawParty(w, us, "bend:jib", 4, "guns");
    expect(Object.values(partyOf(us, "bend:jib")!.from).reduce((a, b) => a + b, 0)).toBe(4);
    enforce(w, us);
    const aft = [...us.cls.armament!].sort((a, b) => b.number - a.number);
    expect(gunPace(us, ensureGuns(us), aft[0]!)).toBeNull();
  });

  it("not at quarters the watch does the work, and nothing is thinned", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    expect(drawParty(w, us, "bend:jib", 4, "topmen-of:fore")).toMatchObject({ ok: true, from: "watch" });
    stepRulings(w, []);
    expect(us.ship.crew.hands).toBeUndefined();
  });
});
