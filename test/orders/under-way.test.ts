/**
 * "Get her under way" (docs/design/under-way.md, U1 and U2): the master takes the ship, gets her
 * under command by the means he judges, and gives her back.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { toKnots } from "../../src/core/units.ts";
import { conOf } from "../../src/orders/con.ts";
import { wayAtLowering } from "../../src/orders/officers.ts";
import { isSet } from "../../src/ship/ship.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { brigInTheWind, frigateAtSea, sail } from "./support.ts";

/** Head to wind with sternway, the captain conning her: ordered to steer into the wind's eye, and taken aback. */
function inIrons(opts: { windKn?: number; seed?: number; jibGone?: boolean } = {}): World {
  const w = frigateAtSea({ preset: "topsails", heading: 4, windKn: opts.windKn ?? 13, speedKn: 0, seed: opts.seed ?? 1 });
  const me = ours(w);
  if (opts.jibGone) { me.ship.sails.jib!.split = true; me.ship.sails.jib!.stage = "furled"; }
  issueOrder(w, { kind: "steer", heading: 0 });
  me.ship.u = -0.5;
  sail(w, 30);
  return w;
}

/** The wind's angle on her bow: + on the starboard side. */
const twa = (w: World) => norm180(w.wind.meanDir - ours(w).ship.heading);
const kn = (w: World) => toKnots(ours(w).ship.u);
const done = (types: string[]) => types.includes("OrderCompleted");

describe("get her under way: from in irons", () => {
  for (const seed of [1, 2, 3, 4]) for (const windKn of [9, 18]) {
    it(`head to wind with sternway, she is close-hauled with headway within seven minutes (seed ${seed}, ${windKn} kn)`, () => {
      const w = inIrons({ seed, windKn });
      issueOrder(w, { kind: "under-way" });
      expect(conOf(w).helm).toBe("master");
      expect(conOf(w).sails).toBe("master");
      const events = sail(w, 420, done);
      const end = events.find((e) => e.type === "OrderCompleted");
      expect(end?.data?.kind).toBe("under-way");
      expect(end?.significance).toBe(2);
      expect(Math.abs(twa(w))).toBeGreaterThan(40);
      expect(kn(w)).toBeGreaterThan(1.4);
      expect(conOf(w).helm).toBe("captain");
      expect(conOf(w).sails).toBe("captain");
      expect(ours(w).crew.helm.order.kind).toBe("wind");
    });
  }

  it("on the tack named, though her head was falling toward the other", () => {
    for (const tack of ["starboard", "larboard"] as const) {
      const w = inIrons();
      issueOrder(w, { kind: "under-way", tack });
      sail(w, 600, done);
      expect(ours(w).crew.underWay).toBeNull();
      expect(Math.sign(twa(w))).toBe(tack === "starboard" ? 1 : -1);
      expect(kn(w)).toBeGreaterThan(1.4);
    }
  });

  it("onto the course given with it, and she is left steering it", () => {
    const w = inIrons();
    issueOrder(w, { kind: "under-way", heading: 280 });
    sail(w, 420, done);
    const helm = ours(w).crew.helm.order;
    expect(helm).toEqual({ kind: "course", heading: 280 });
    expect(Math.abs(norm180(ours(w).ship.heading - 280))).toBeLessThan(10);
  });
});

describe("with her jib gone and hard pressed (U5)", () => {
  // Found 2026-12-08 (out-of-irons.md, the last section): she gripes up into the wind within a minute
  // of coming to, is boxed off, and does it again. The master eases her by the helm she carries.
  for (const [seed, windKn] of [[1, 24], [2, 26], [3, 26], [4, 22]] as const) {
    it(`she is got under command, the helm not hard over, within ten minutes (seed ${seed}, ${windKn} kn)`, () => {
      const w = inIrons({ seed, windKn, jibGone: true });
      issueOrder(w, { kind: "under-way" });
      const events = sail(w, 660, done);
      const end = events.find((e) => e.type === "OrderCompleted");
      expect(end?.data?.failed).toBeUndefined();
      expect(kn(w)).toBeGreaterThan(1.4);
      expect(-ours(w).ship.rudder * Math.sign(twa(w))).toBeLessThan(18);
    });
  }

  it("the spanker is brailed up while she carries much weather helm", () => {
    const w = inIrons({ seed: 2, windKn: 26, jibGone: true });
    issueOrder(w, { kind: "under-way" });
    let brailed = false;
    for (let t = 0; t < 600 && ours(w).crew.underWay; t += 5) {
      sail(w, 5);
      if (!ours(w).crew.manoeuvre && ours(w).ship.trim.spanker.mode === "luff") brailed = true;
    }
    expect(brailed).toBe(true);
  });
});

describe("a course ordered while she is in irons (the user, 2026-12-08)", () => {
  it("the master takes the ship to put her on it, and gives it back steering it", () => {
    const w = inIrons();
    const o = issueOrders(w, [{ kind: "steer", heading: 280 }]);
    expect(o.spec).toEqual({ kind: "under-way", heading: 280 });
    expect(conOf(w).helm).toBe("master");
    sail(w, 420, done);
    expect(ours(w).crew.helm.order).toEqual({ kind: "course", heading: 280 });
    expect(conOf(w).helm).toBe("captain");
  });

  it("a course she cannot lie is steered as ordered: that is a question for the master first (U4)", () => {
    const w = inIrons();
    const o = issueOrders(w, [{ kind: "steer", heading: 10 }]);
    expect(o.spec.kind).toBe("steer");
  });

  it("under way, then a course: one order, on that course's tack", () => {
    const w = inIrons();
    const o = issueOrders(w, [{ kind: "under-way" }, { kind: "steer", heading: 280 }]);
    expect(o.spec).toEqual({ kind: "under-way", heading: 280 });
    expect(ours(w).queue).toBeNull();
  });
});

describe("get her under way: the other cases", () => {
  it("hove to, she fills away close-hauled on the tack she lies on", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
    issueOrder(w, { kind: "heave-to" });
    sail(w, 400);
    expect(ours(w).crew.manoeuvre?.done).toBe(true);
    issueOrder(w, { kind: "under-way" });
    sail(w, 300, done);
    expect(ours(w).crew.manoeuvre).toBeNull();
    expect(twa(w)).toBeLessThan(-40);
    expect(kn(w)).toBeGreaterThan(1.4);
  });

  it("with no canvas to drive her, he sets the topsails first", () => {
    const w = frigateAtSea({ preset: "bare poles", heading: 30, windKn: 13, speedKn: 0 });
    issueOrder(w, { kind: "under-way" });
    expect(ours(w).crew.underWay?.madeSail).toBe("topsails");
    sail(w, 600, done);
    expect(ours(w).ship.sails["main-topsail"]!.stage).toBe("set");
    expect(kn(w)).toBeGreaterThan(1.4);
    expect(conOf(w).sails).toBe("captain");
  });

  it("already under command, the order is done at once and nothing is taken", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 90, windKn: 13, speedKn: 5 });
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 60);
    const o = issueOrder(w, { kind: "under-way" });
    expect(o.status).toBe("completed");
    expect(o.why).toBe("under-command");
    expect(conOf(w).helm).toBe("captain");
  });

  it("in a calm, nothing is done: there is no wind to fill her", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 4, windKn: 0.5, speedKn: 0 });
    const o = issueOrder(w, { kind: "under-way" });
    expect(o.status).toBe("completed");
    expect(o.why).toBe("calm");
    expect(conOf(w).helm).toBe("captain");
  });

  it("another order of the captain's takes the ship back", () => {
    const w = inIrons();
    issueOrder(w, { kind: "under-way" });
    sail(w, 20);
    issueOrder(w, { kind: "steer", heading: 90 });
    expect(ours(w).crew.underWay).toBeNull();
    expect(conOf(w).helm).toBe("captain");
  });
});

describe("get her under way: to go about, with no way to tack (J7 4's measure, the landing at seed 7)", () => {
  // Filled on her own tack to gather way for a tack, under topsails in a light air she never had it, and sailed on
  // full and by for ten minutes onto the shore ahead. With no tacking way in three minutes he box-hauls her round.
  it("box-hauls her round onto the other tack rather than sailing on for way she will not get", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 290, windKn: 9, speedKn: 0.8, seed: 1 });
    const me = ours(w), x0 = me.ship.x, y0 = me.ship.y;
    issueOrder(w, { kind: "under-way", heading: 70, about: true });
    sail(w, 240);
    expect(me.crew.underWay?.boxHauled ?? true).toBe(true);
    expect(sail(w, 900, done).some((e) => e.type === "OrderCompleted")).toBe(true);
    // How far she ran on along her first heading (west-north-west).
    const ran = (me.ship.x - x0) * Math.sin((290 * Math.PI) / 180) + (me.ship.y - y0) * Math.cos((290 * Math.PI) / 180);
    expect(ran).toBeLessThan(400);
    expect(norm180(w.wind.meanDir - me.ship.heading)).toBeLessThan(0);
  });
});

describe("get her under way: standing off a danger, darkened, under the night's topsails (the landing at seeds 1, 2 and 7)", () => {
  // Darkened, the master no longer offers more sail (the night's officers, 2026-12-18), so she came in under topsails.
  // Told to fill and stand off a shoal she was setting down on, she would not come round under them: "She'll not come
  // round under the canvas she has", and he gave her back heading for the shoal. Clawing off, he makes the sail she
  // will bear, darkened or not.
  it("makes the sail she will bear to claw off, though she is darkened", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 290, windKn: 9, speedKn: 0.8, seed: 1 });
    const me = ours(w);
    me.lights = "darkened";
    issueOrder(w, { kind: "under-way", heading: 70, about: true, standOff: true });
    sail(w, 300);
    expect(isSet(me.ship.sails["main-course"]!) || isSet(me.ship.sails["fore-course"]!)).toBe(true);
  });

  it("gets her under way under the sail she has, when not standing off a danger", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 290, windKn: 9, speedKn: 0.8, seed: 1 });
    const me = ours(w);
    issueOrder(w, { kind: "under-way", heading: 70, about: true });
    sail(w, 300);
    expect(isSet(me.ship.sails["main-course"]!) || isSet(me.ship.sails["fore-course"]!)).toBe(false);
  });
});

describe("standing off a danger, a boat to be lowered (75's wayAtLowering)", () => {
  it("the master does not ask to heave to for the boat while he stands her off; with no danger he asks", () => {
    for (const standOff of [true, false]) {
      const w = frigateAtSea({ preset: "topsails", heading: 290, windKn: 9, speedKn: 0.8, seed: 1 });
      w.officers.enabled = true;
      issueOrder(w, { kind: "under-way", heading: 70, about: true, ...(standOff ? { standOff } : {}) });
      expect(ours(w).crew.underWay).not.toBeNull();
      ours(w).ship.u = 2 * 0.5144;
      expect(wayAtLowering(w, "first-cutter", "cutter")).toBe(!standOff);
    }
  });
});

describe("a passage ordered under bare poles while the master is casting her already", () => {
  it("is put in hand, and does not send him round for ever (an evening off the pilot's entry, 2026-12-28)", () => {
    const w = brigInTheWind({ off: 5 }), me = ours(w);
    for (const s of Object.values(me.ship.sails)) s.stage = "furled";
    me.crew.manoeuvre = { kind: "tack", phase: "in irons", done: false, inIrons: w.t } as never;
    expect(issueOrders(w, [{ kind: "beat-to", heading: 90 } as never]).spec.kind).toBe("beat-to");
  });
});
