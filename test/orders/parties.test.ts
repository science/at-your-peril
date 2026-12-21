/**
 * Work parties (src/orders/parties.ts): men drawn off their stations to a piece of work, shared by the pumps
 * and the bending of sails (balance-and-spares.md, S2).
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { ensureGuns, gunPace } from "../../src/orders/guns.ts";
import { drawInOrder, drawParty, menAway, partyOf, releaseParty } from "../../src/orders/parties.ts";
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
    drawInOrder(w, us, "rigging", 30); // nobody left to make up the guns but the idlers (T138)
    drawParty(w, us, "idlers", 4, "trimmers");
    us.parties!.find((p) => p.id === "idlers")!.from = { idlers: 4 };
    drawParty(w, us, "pumps", 16, "guns"); // every crew but the foremost down to its working half
    drawParty(w, us, "bend:jib", 4, "guns"); // the foremost's two above half, then the aftmost emptied
    expect(Object.values(partyOf(us, "bend:jib")!.from).reduce((a, b) => a + b, 0)).toBe(4);
    enforce(w, us);
    const aft = [...us.cls.armament!].sort((a, b) => b.number - a.number);
    expect(gunPace(us, ensureGuns(us), aft[0]!)).toBeNull();
  });

  it("from the guns, the men above each crew's working half go first, aftmost first: four men empty no crew (T131)", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    beatToQuarters(w);
    expect(drawParty(w, us, "pumps", 4, "guns")).toMatchObject({ ok: true, men: 4, from: "guns", silenced: 0 });
    expect(partyOf(us, "pumps")!.from).toEqual({ "upper-9": 2, "upper-8": 2 });
  });

  it("a draw names only the pairs it leaves without a crew, not those left so before it (T131)", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    beatToQuarters(w);
    drawInOrder(w, us, "rigging", 26); // the hands to spare gone; the four idlers make up the first four (T138)
    expect(drawParty(w, us, "pumps", 22, "guns")).toMatchObject({ men: 22, silenced: 0 }); // every crew at its working half
    enforce(w, us); // the idlers put in
    expect(drawParty(w, us, "pumps", 4, "guns")).toMatchObject({ men: 4, silenced: 2 }); // the two aftmost emptied
    expect(drawParty(w, us, "pumps", 2, "guns")).toMatchObject({ men: 2, silenced: 1 }); // one more, not three
  });

  it("in order: the hands to spare, then the sail trimmers down to half of them; what is left over is short, and no gun crew is touched (T131)", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    beatToQuarters(w);
    expect(drawInOrder(w, us, "pumps", 30)).toEqual({ spare: 17, trimmers: 9, short: 4 });
    expect(menAway(us, "sail-trimmers")).toBe(9);
    expect(us.cls.armament!.length).toBeGreaterThan(0);
    for (const g of ["upper-1", "upper-9"]) expect(menAway(us, g)).toBe(0);
    expect(drawInOrder(w, us, "rigging", 3)).toEqual({ spare: 0, trimmers: 0, short: 3 });
  });

  it("not at quarters the watch does the work, and nothing is thinned", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    expect(drawParty(w, us, "bend:jib", 4, "topmen-of:fore")).toMatchObject({ ok: true, from: "watch" });
    stepRulings(w, []);
    expect(us.ship.crew.hands).toBeUndefined();
  });
});
