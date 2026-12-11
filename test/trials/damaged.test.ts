/**
 * Sails out of action in a test, and the trial of a damaged ship under a helmsman
 * (docs/design/balance-and-spares.md, B1).
 */
import { describe, expect, it } from "vitest";
import { measureDamaged, outOfAction } from "../../src/trials/damaged.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createShip } from "../../src/ship/ship.ts";

const PELICAN = ["fore-course", "main-course", "spanker"];

describe("sails out of action", () => {
  it("leaves each sail named split and drawing nothing, the rest as they were", () => {
    const ship = createShip(ALBATROSS, { name: "t", preset: "all plain sail" });
    outOfAction(ship, ["jib", "spanker"]);
    expect(ship.sails.jib!.split).toBe(true);
    expect(ship.sails.spanker!.split).toBe(true);
    expect(ship.sails["fore-topsail"]!.split).toBe(false);
    expect(ship.sails["fore-topsail"]!.stage).toBe("set");
  });

  it("carries a sail away with `lost`", () => {
    const ship = createShip(ALBATROSS, { name: "t", preset: "all plain sail" });
    outOfAction(ship, ["jib"], "lost");
    expect(ship.sails.jib!.lost).toBe(true);
  });

  it("throws on a sail the class does not have", () => {
    const ship = createShip(ALBATROSS, { name: "t", preset: "all plain sail" });
    expect(() => outOfAction(ship, ["mizzen-topsail"])).toThrow(/mizzen-topsail/);
  });
});

describe("a damaged ship steered on a course", () => {
  it("the undamaged brig holds 55 degrees off the wind with little helm", () => {
    const r = measureDamaged(ALBATROSS, { preset: "all plain sail", out: [], twa: 55, windKn: 9 });
    expect(r.held).toBe(true);
    expect(Math.abs(r.leeHelm)).toBeLessThan(5);
    expect(r.vmgKn).toBeGreaterThan(1.6);
  });

  it("with her courses and boom mainsail split she cannot hold 55 degrees: her helm is hard a-lee", () => {
    const r = measureDamaged(ALBATROSS, { preset: "all plain sail", out: PELICAN, twa: 55, windKn: 9 });
    expect(r.held).toBe(false);
    expect(r.leeHelm).toBeGreaterThan(25); // lee helm: + is the rudder turning her toward the wind
  });

  it("at 70 degrees she holds it, with much lee helm and less ground made", () => {
    const r = measureDamaged(ALBATROSS, { preset: "all plain sail", out: PELICAN, twa: 70, windKn: 9 });
    expect(r.held).toBe(true);
    expect(r.leeHelm).toBeGreaterThan(15);
    expect(r.vmgKn).toBeLessThan(1.3);
  });

  it("the wind on the larboard side gives the same figures, mirrored", () => {
    const s = measureDamaged(ALBATROSS, { preset: "all plain sail", out: PELICAN, twa: 70, windKn: 9 });
    const p = measureDamaged(ALBATROSS, { preset: "all plain sail", out: PELICAN, twa: -70, windKn: 9 });
    expect(p.held).toBe(s.held);
    expect(p.leeHelm).toBeCloseTo(s.leeHelm, 0);
    expect(p.vmgKn).toBeCloseTo(s.vmgKn, 1);
  });
});
