/**
 * Spare sails: the locker, bending a new sail in place of a split one, and the sailmaker
 * (docs/design/balance-and-spares.md, S1 to S3).
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { createShip } from "../../src/ship/ship.ts";
import { KNOT } from "../../src/core/units.ts";
import { bendTimes, createBending, orderBend, orderRouse, sparesBelow, sparesOf, stepBending, type BendEvent, type Bending } from "../../src/crew/bending.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { AVERAGE_CREW, type ShipState } from "../../src/ship/types.ts";

function frigate(kn = 6): ShipState {
  return createShip(APOLLO, { name: "Apollo", preset: "plain sail", heading: 90, speed: kn * KNOT });
}

/** Step until `until` sees an event, or `seconds` pass; the time taken and the events. */
function work(b: Bending, ship: ShipState, seconds: number, until?: (e: BendEvent) => boolean) {
  const events: BendEvent[] = [];
  let t = 0;
  for (; t < seconds; t += 0.5) {
    const ev = stepBending(b, ship, APOLLO, 0.5);
    events.push(...ev);
    if (until && ev.some(until)) break;
  }
  return { t, events };
}

describe("the locker (S1)", () => {
  it("one spare of every sail but the royals and studding sails, until one is drawn", () => {
    const ship = frigate();
    expect(sparesOf(APOLLO, ship, "fore-topsail")).toBe(1);
    expect(sparesOf(APOLLO, ship, "jib")).toBe(1);
    expect(sparesOf(APOLLO, ship, "fore-royal")).toBe(0);
    expect(ship.locker).toBeUndefined();
    outOfAction(ship, ["fore-topsail"]);
    expect(orderBend(createBending(), ship, APOLLO, "fore-topsail", 9, true)).toBeNull();
    expect(sparesOf(APOLLO, ship, "fore-topsail")).toBe(0);
    expect(ship.locker).toEqual({ "fore-topsail": 0 });
  });

  it("the lugger and chasse-marée carry fewer: a spare of the jib, the lug topsails and the mizzen lug, none of the fore and main lugs (C2)", () => {
    for (const cls of [LUGGER, CHASSE_MAREE]) {
      const ship = createShip(cls, { name: "x", preset: cls.sailLadder[0]!, heading: 90, speed: 3 });
      const spared = cls.sails.filter((s) => sparesOf(cls, ship, s.id) > 0).map((s) => s.id).sort();
      expect(spared).toEqual(["fore-lug-topsail", "jib", "main-lug-topsail", "mizzen-lug"]);
    }
  });

  it("refuses a sound sail, one carried away, one already in hand, and one with no spare", () => {
    const ship = frigate(), b = createBending();
    expect(orderBend(b, ship, APOLLO, "jib", 9, true)).toBe("sound");
    outOfAction(ship, ["jib", "fore-royal"]);
    outOfAction(ship, ["spanker"], "lost");
    expect(orderBend(b, ship, APOLLO, "spanker", 9, true)).toBe("lost");
    expect(orderBend(b, ship, APOLLO, "fore-royal", 9, true)).toBe("no-spare");
    expect(orderBend(b, ship, APOLLO, "jib", 9, true)).toBeNull();
    expect(orderBend(b, ship, APOLLO, "jib", 9, true)).toBe("in-hand");
  });
});

describe("bending by the crew's training (C1, the user's answer to Q7)", () => {
  const shift = (training: number) => {
    const ship = frigate();
    ship.crew = { ...AVERAGE_CREW, training };
    const b = createBending();
    outOfAction(ship, ["fore-topsail"]);
    orderBend(b, ship, APOLLO, "fore-topsail", 9, false);
    return work(b, ship, 7200, (e) => e.type === "SailBent").t / 60;
  };

  it("a crack crew shifts a topsail in about 8 minutes, an average one in about 17, a raw one in about half an hour", () => {
    expect(shift(1)).toBeGreaterThan(7);
    expect(shift(1)).toBeLessThan(9);
    expect(shift(0.5)).toBeGreaterThan(16);
    expect(shift(0.5)).toBeLessThan(18);
    expect(shift(0.15)).toBeGreaterThan(26);
    expect(shift(0.15)).toBeLessThan(32);
  });
});

describe("the spare topsails got up before action (C5, the user's answer to Q13)", () => {
  it("roused up from the sail room into the tops in the rouse time, together; then a topsail shifted starts at unbending", () => {
    const ship = frigate(), b = createBending();
    expect(sparesBelow(APOLLO, ship, b).sort()).toEqual(["fore-topsail", "main-topsail", "mizzen-topsail"]);
    expect(orderRouse(b, ship, APOLLO, 9).sort()).toEqual(["fore-topsail", "main-topsail", "mizzen-topsail"]);
    expect(sparesBelow(APOLLO, ship, b)).toEqual([]);
    const { t, events } = work(b, ship, 3600, () => !b.rousing?.length);
    expect(events.filter((e) => e.type === "SpareRoused").map((e) => e.sail).sort()).toEqual(["fore-topsail", "main-topsail", "mizzen-topsail"]);
    const rouse = bendTimes(APOLLO.sails.find((s) => s.id === "fore-topsail")!, APOLLO, ship, 9).rouse;
    expect(Math.abs(t - rouse)).toBeLessThan(2);
    expect(ship.roused).toEqual({ "fore-topsail": true, "main-topsail": true, "mizzen-topsail": true });

    // Split now: the spare is in the top, so only unbending and bending are left.
    outOfAction(ship, ["fore-topsail"]);
    orderBend(b, ship, APOLLO, "fore-topsail", 9, false);
    const tt = bendTimes(APOLLO.sails.find((s) => s.id === "fore-topsail")!, APOLLO, ship, 9);
    const shifted = work(b, ship, 3600, (e) => e.type === "SailBent").t;
    expect(Math.abs(shifted - (tt.unbend + tt.bend))).toBeLessThan(2);
    expect(ship.roused!["fore-topsail"]).toBeUndefined();
  });
});

describe("bending a new sail (S2)", () => {
  it("a topsail under way in a moderate breeze: roused up and the old one sent down together, then bent; about 17 minutes", () => {
    const ship = frigate(), b = createBending();
    outOfAction(ship, ["fore-topsail"]);
    orderBend(b, ship, APOLLO, "fore-topsail", 9, true);
    const { t, events } = work(b, ship, 3600, (e) => e.type === "SailBent");
    expect(t / 60).toBeGreaterThan(14);
    expect(t / 60).toBeLessThan(22);
    expect(events.find((e) => e.type === "SailBent")).toEqual({ type: "SailBent", sail: "fore-topsail", set: true });
    expect(ship.sails["fore-topsail"]).toMatchObject({ split: false, stage: "furled", holes: 0 });
  });

  it("hove to the work aloft goes a fifth quicker", () => {
    const run = (kn: number) => {
      const ship = frigate(kn), b = createBending();
      outOfAction(ship, ["main-topsail"]);
      orderBend(b, ship, APOLLO, "main-topsail", 9, false);
      return work(b, ship, 3600, (e) => e.type === "SailBent").t;
    };
    const under = run(6), still = run(0);
    expect(still).toBeLessThan(under * 0.9);
    expect(still).toBeGreaterThan(under * 0.7);
  });

  it("the topmen of a mast bend one sail at a time; another mast's work goes on alongside", () => {
    const ship = frigate(), b = createBending();
    outOfAction(ship, ["fore-topsail", "fore-topgallant", "main-topsail"]);
    for (const id of ["fore-topsail", "fore-topgallant", "main-topsail"]) orderBend(b, ship, APOLLO, id, 9, true);
    const { events } = work(b, ship, 3 * 3600);
    const order = events.filter((e) => e.type === "SailBent").map((e) => e.sail);
    expect(order.slice(0, 2).sort()).toEqual(["fore-topsail", "main-topsail"]);
    expect(order[2]).toBe("fore-topgallant");
  });

  it("a course takes longer than a topsail, a jib less, and a strong wind slows them all", () => {
    const at = (id: string, kn = 9) => { const t = bendTimes(APOLLO.sails.find((s) => s.id === id)!, APOLLO, frigate(), kn); return Math.max(t.rouse, t.unbend) + t.bend; };
    expect(at("main-course")).toBeGreaterThan(at("main-topsail"));
    expect(at("jib")).toBeLessThan(at("main-topsail"));
    expect(at("main-topsail", 30)).toBeGreaterThan(at("main-topsail") * 1.2);
  });

  it("a brig-sloop's boom mainsail can be shifted", () => {
    const ship = createShip(ALBATROSS, { name: "Pelican", preset: "plain sail", heading: 90, speed: 4 * KNOT }), b = createBending();
    outOfAction(ship, ["spanker"]);
    expect(orderBend(b, ship, ALBATROSS, "spanker", 9, true)).toBeNull();
  });
});

describe("the sailmaker (S3)", () => {
  it("repairs the split sail sent down, and it goes back in the locker as a spare", () => {
    const ship = frigate(), b = createBending();
    outOfAction(ship, ["fore-topsail"]);
    orderBend(b, ship, APOLLO, "fore-topsail", 9, true);
    const { t, events } = work(b, ship, 10 * 3600, (e) => e.type === "SailRepaired");
    expect(events.at(-1)).toEqual({ type: "SailRepaired", sail: "fore-topsail" });
    expect(t / 3600).toBeGreaterThan(5);
    expect(t / 3600).toBeLessThan(7);
    expect(sparesOf(APOLLO, ship, "fore-topsail")).toBe(1);
  });
});
