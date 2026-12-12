/**
 * Reads made each step that cost nothing while nothing has happened (T16): the guns of a ship that has
 * never worked them, and her damage aloft. Each gives what it gave before.
 */
import { describe, expect, it } from "vitest";
import { damageAloft } from "../../src/crew/balance.ts";
import { billFor, quarterBill } from "../../src/crew/quarter-bill.ts";
import { gunReach } from "../../src/orders/tactics.ts";
import { chasersFor } from "../../src/orders/chasers.ts";
import { carry } from "../../src/orders/gun-reports.ts";
import { ensureGuns, gunsOf } from "../../src/orders/guns.ts";
import { GUN_KINDS, printedGraze } from "../../src/ship/guns.ts";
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

describe("what every ship of a class has alike, kept for the class", () => {
  it("her chase guns for each port, frozen, and her carry: the same as worked out afresh, and a class a test builds has its own", () => {
    const w = frigateAtSea(), me = ours(w);
    for (const port of ["bow", "stern"] as const) {
      const arm = me.cls.armament ?? [];
      const fresh = (me.cls.chasers ?? []).filter((c) => c.port === port).map((c) => arm.find((g) => g.id === c.gun)!).filter((g) => g);
      expect(chasersFor(me, port)).toEqual(fresh);
      expect(chasersFor(me, port)).toBe(chasersFor(me, port));
      expect(Object.isFrozen(chasersFor(me, port))).toBe(true);
    }
    const reach = carry(me);
    expect(reach).toBe(Math.max(0, ...(me.cls.armament ?? []).map((g) => { const k = GUN_KINDS[g.kind]!; return printedGraze(k, "round", k.elevation.up, g.sill ?? 0); })));
    const unarmed = { ...me, cls: { ...me.cls, armament: [], chasers: [] } };
    expect(carry(unarmed)).toBe(0);
    expect(chasersFor(unarmed, "bow")).toEqual([]);
    expect(carry(me)).toBe(reach);
  });
});

describe("a class's quarter bill and a gun's reach, kept", () => {
  it("are what quarterBill and the range table give, frozen through, the same object each time", () => {
    const w = frigateAtSea(), cls = ours(w).cls;
    const bill = billFor(cls);
    expect(bill).toEqual(quarterBill(cls));
    expect(billFor(cls)).toBe(bill);
    expect(Object.isFrozen(bill) && Object.isFrozen(bill.groups) && Object.isFrozen(bill.crewOf) && bill.groups.every((g) => Object.isFrozen(g) && (!g.guns || Object.isFrozen(g.guns)))).toBe(true);
    expect(quarterBill(cls)).not.toBe(quarterBill(cls)); // still fresh for a caller that changes it
    for (const kind of Object.values(GUN_KINDS)) {
      expect(gunReach(kind)).toBe(printedGraze(kind, "round", kind.carronade ? 1 : 2, 0));
      expect(gunReach(kind)).toBe(gunReach(kind));
    }
  });
});
