import { describe, expect, it } from "vitest";
import { BOTTOM_HOLD, angleFactor, cableAngle, holdingOf, letGo, tackleOf } from "../../src/orders/anchors.ts";
import { describeEvent } from "../../src/present/text.ts";
import { bandX, moved, rideFor, riding, sloopOnTheAnchorage } from "./support.ts";

describe("the anchor's hold (anchoring.md, M4)", () => {
  it("is its weight times the bottom's factor, cut by the angle at which the cable leaves the bottom", () => {
    expect(BOTTOM_HOLD.sand / BOTTOM_HOLD.rock).toBe(5);
    expect(BOTTOM_HOLD.unknown).toBe(BOTTOM_HOLD.sand);
    expect(cableAngle(15, 7 * 15)).toBeCloseTo((Math.asin(18 / 105) * 180) / Math.PI, 6);
    expect(angleFactor(0)).toBe(1);
    expect(angleFactor(cableAngle(15, 105))).toBeGreaterThan(angleFactor(cableAngle(15, 45)));
    expect(angleFactor(30)).toBe(0);
    const { w, v, a } = riding({ scope: 7 });
    // A 24 cwt bower on sand, seven times the depth out: about 45 kN, four and a half tonnes.
    expect(holdingOf(w, v, a) / 1000).toBeGreaterThan(40);
    expect(holdingOf(w, v, a) / 1000).toBeLessThan(50);
  });
});

describe("letting go and riding (anchoring.md, A2)", () => {
  it("an unbent cable cannot be let go", () => {
    const w = sloopOnTheAnchorage();
    expect(letGo(w, w.ships[0]!, "best-bower", 100)).toEqual({ ok: false, why: "not bent" });
  });

  it("on sand with seven times the depth, in a fresh breeze, she brings up and rides: the anchor bites and stays", () => {
    const { w, v, a, from } = riding({ windKn: 20, scope: 7 });
    const events = rideFor(w, 20);
    expect(events.some((e) => e.type === "AnchorBitten")).toBe(true);
    expect(events.some((e) => e.type === "AnchorDragging")).toBe(false);
    expect(a.bitten).toBe(true);
    expect(a.dragging).toBe(false);
    expect(moved(a, from)).toBeLessThan(10);
    // She lies to leeward of it, about her scope away, held by her cable.
    expect(v.ship.x).toBeGreaterThan(a.at!.x + 50);
    expect(Math.hypot(v.ship.x - a.at!.x, v.ship.y - a.at!.y)).toBeLessThan(a.out + 20);
    expect(v.ship.pulls?.some((p) => p.from === "cable")).toBe(true);
  });

  it("in the same strong breeze she holds on sand and drags on gravel", () => {
    const sand = riding({ bottom: "sand", windKn: 25, scope: 7 }), gravel = riding({ bottom: "gravel", windKn: 25, scope: 7 });
    rideFor(sand.w, 20);
    rideFor(gravel.w, 20);
    expect(moved(sand.a, sand.from)).toBeLessThan(10);
    // Gravel holds three fifths of what sand does: the anchor slides some way before it first bites.
    expect(moved(gravel.a, gravel.from)).toBeGreaterThan(30);
  });

  it("a short scope drags where a long one holds", () => {
    const short = riding({ windKn: 20, scope: 3 }), long = riding({ windKn: 20, scope: 7 });
    rideFor(short.w, 20);
    rideFor(long.w, 20);
    expect(moved(short.a, short.from)).toBeGreaterThan(100);
    expect(moved(long.a, long.from)).toBeLessThan(10);
  });

  it("each time she is told an anchor drags, it is counted for the day's record (the week reads it)", () => {
    const short = riding({ windKn: 20, scope: 3 }), long = riding({ windKn: 20, scope: 7 });
    const told = rideFor(short.w, 20).filter((e) => e.type === "AnchorDragging").length;
    rideFor(long.w, 20);
    expect(told).toBeGreaterThan(0);
    expect(short.a.drags).toBe(told);
    expect(long.a.drags).toBeUndefined();
  });

  it("in a gale one bower on sand will not hold her, even at seven times the depth", () => {
    const { w, a, from } = riding({ windKn: 40, scope: 7 });
    rideFor(w, 20);
    expect(a.dragging).toBe(true);
    expect(moved(a, from)).toBeGreaterThan(100);
  });

  it("a heavy sea snatches a short cable harder than a long one, and a chafed short cable parts", () => {
    const short = riding({ windKn: 45, scope: 3, sea: 7 }), long = riding({ windKn: 45, scope: 7, sea: 7 });
    rideFor(short.w, 20);
    rideFor(long.w, 20);
    expect(short.a.peak! - long.a.peak!).toBeGreaterThan(30_000);
    const worn = (scope: number) => {
      const r = riding({ windKn: 45, scope, sea: 7 });
      r.a.wear = 0.45;
      return { ...r, events: rideFor(r.w, 20) };
    };
    const ws = worn(3), wl = worn(7);
    expect(ws.events.some((e) => e.type === "CableParted")).toBe(true);
    expect(ws.a.where).toBe("lost");
    expect(ws.v.ship.pulls?.some((p) => p.from === "cable") ?? false).toBe(false);
    expect(wl.a.where).toBe("down");
  });
});

describe("the dice at anchor (the user, 2026-12-16: effectively none on sand with a long scope)", () => {
  it("on sand at seven times the depth in a strong breeze, over eight seeds and an hour each, she never drags", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const { w, a, from } = riding({ windKn: 25, scope: 7, seed });
      const events = rideFor(w, 60);
      expect(events.some((e) => e.type === "AnchorDragging"), `seed ${seed}`).toBe(false);
      expect(moved(a, from), `seed ${seed}`).toBeLessThan(10);
    }
  });

  it("the sand band is where the riding tests put her", () => {
    const { v } = riding();
    expect(v.ship.x).toBe(bandX("sand"));
    expect(tackleOf(v)[0]!.where).toBe("down");
  });
});

describe("what is said at anchor (A2's words; A9 adds the depth and the ground)", () => {
  it("the master reports her brought up, and driving; the first lieutenant a parted cable", () => {
    const { w } = riding();
    const say = (type: string) => describeEvent({ t: 0, type, significance: 2, data: { anchor: "best-bower" } } as never, w);
    expect(say("AnchorBitten")).toBe("Master: Brought up, sir: the best bower is holding.");
    expect(say("AnchorDragging")).toBe("Master: She's dragging her anchor, sir: the best bower isn't holding, and she's drifting with it. (It may bite again of itself; veer more cable, if it goes on.)");
    expect(say("AnchorHolding")).toBe("Master: The best bower is holding again, sir.");
    expect(say("CableParted")).toBe("First lieutenant: The cable has parted, sir! The best bower is gone.");
  });
});
