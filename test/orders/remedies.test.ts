/**
 * The captain's remedies (T111, K3; docs/design/the-remedies.md), behind --nerve: the hatches laid with a guard, a
 * cheer, the colours declared to stay, an officer sent to steady a group, and the captain's own example; and the
 * captain struck down as the worst shock of all.
 */
import { describe, expect, it } from "vitest";
import { stepRulings } from "../../src/orders/rulings.ts";
import { BOARD_REFUSED_AT, brokenShare, liftNerve, nerveNow, wearOf } from "../../src/orders/nerve.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { CHEER_LIFT, CHEER_S, COLOURS_LIFT, BELOW_COST, GUARD, groupsNamed, OFFICER_SLOWS, orderRally, STEADY_WITH } from "../../src/orders/remedies.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { CAPTAIN_AT, captainDown } from "../../src/orders/wounded.ts";
import { ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { companyFor, CORE } from "../../src/crew/company.ts";
import { engaged, sail } from "./support.ts";

/** At quarters with the ship's company in action, her nerve begun, and every group strained to half. */
function strained(o: { belief?: number } = {}): World {
  const w = engaged({ south: 300 });
  w.damage = "real";
  w.nerve = true;
  if (o.belief !== undefined) ours(w).company = companyFor(ours(w).cls, { belief: o.belief });
  stepWorld(w);
  liftNerve(w, ours(w), "all", -0.5);
  stepWorld(w);
  return w;
}

const nerveOf = (w: World, id: string) => nerveNow(w, ours(w), id);
const ids = (v: Vessel) => Object.keys(v.nerve!.groups);
/** Men struck at a group, as the rulings record them. */
function struck(w: World, group: string, men: number): void {
  const r = rulingsOf(ours(w));
  r.out[group] = (r.out[group] ?? 0) + men;
}

describe("the captain's remedies (--nerve)", () => {
  it("the hatches: a guard at the hatchways holds half a breaking group at its work", () => {
    const w = strained();
    expect(orderRally(w, { kind: "rally", how: "hatches" })).toMatch(/midshipman at every ladder/);
    expect(ours(w).nerve!.guard).toBe(GUARD);
  });

  it("the hatches laid before her nerve has begun: the guard is posted when it does", () => {
    const w = engaged({ south: 300 });
    w.nerve = true;
    expect(ours(w).nerve).toBeUndefined();
    orderRally(w, { kind: "rally", how: "hatches" });
    stepWorld(w);
    expect(ours(w).nerve!.guard).toBe(GUARD);
  });

  it("a cheer lifts every group a little, for a few minutes; a second cheer soon after lifts half as much", () => {
    const w = strained(), g = ids(ours(w))[0]!, before = nerveOf(w, g);
    orderRally(w, { kind: "rally", how: "cheer" });
    expect(nerveOf(w, g) - before).toBeCloseTo(CHEER_LIFT, 5);
    sail(w, CHEER_S + 1);
    const after = nerveOf(w, g);
    orderRally(w, { kind: "rally", how: "cheer" });
    expect(nerveOf(w, g) - after).toBeCloseTo(CHEER_LIFT / 2, 5);
  });

  it("an officer sent to the after guns halves the wear they take while he is there, and not the forward guns'", () => {
    const w = strained(), v = ours(w), aft = groupsNamed(v, "after guns")[0]!, fwd = groupsNamed(v, "forward guns")[0]!;
    goTo(w, "below"); // the captain's own example out of it
    sail(w, 30);
    expect(orderRally(w, { kind: "rally", how: "officer", to: "after guns", who: "lieutenant" })).toMatch(/after guns/);
    expect(Object.values(v.nerve!.officerAt ?? {})).toContain("second-lieutenant");
    stepWorld(w);
    const a0 = nerveOf(w, aft), f0 = nerveOf(w, fwd), wore0 = wearOf(w, v, aft);
    struck(w, aft, 3); struck(w, fwd, 3);
    stepWorld(w);
    const fell = { aft: a0 - nerveOf(w, aft), fwd: f0 - nerveOf(w, fwd) };
    expect(fell.fwd).toBeGreaterThan(0.05);
    // The after guns feel half the rise in their own wear (on K2's saturating curve the two groups, starting from
    // different wear, rise by different amounts for the same men struck).
    expect(fell.aft).toBeCloseTo((wearOf(w, v, aft) - wore0) * OFFICER_SLOWS, 2);
    // Sent elsewhere, what he saved them stays; what comes after is felt in full.
    orderRally(w, { kind: "rally", how: "officer", to: "forward guns", who: "lieutenant" });
    stepWorld(w);
    expect(nerveOf(w, aft)).toBeCloseTo(a0 - fell.aft, 2);
  });

  it("with an officer there, a flagging group holds again at a lower bar", () => {
    const w = strained(), v = ours(w), aft = groupsNamed(v, "after guns")[0]!, fwd = groupsNamed(v, "forward guns")[0]!;
    goTo(w, "below");
    sail(w, 30);
    liftNerve(w, v, "all", (STEADY_WITH + 0.05) - nerveOf(w, aft)); // between the lower bar and K2's STEADY
    stepWorld(w);
    expect(v.nerve!.groups[aft]!.state).toBe("flagging");
    orderRally(w, { kind: "rally", how: "officer", to: "after guns" });
    stepWorld(w);
    expect(v.nerve!.groups[aft]!.state).toBe("holding");
    expect(v.nerve!.groups[fwd]!.state).toBe("flagging");
  });

  it("men turned back at the hatches can steady again: a broken group, guarded, rallies at the lower bar", () => {
    const run = (hatches: boolean) => {
      const w = strained(), v = ours(w), g = ids(v)[0]!;
      liftNerve(w, v, "all", (STEADY_WITH + 0.05) - nerveOf(w, g));
      v.nerve!.groups[g]!.state = "broken";
      if (hatches) orderRally(w, { kind: "rally", how: "hatches" });
      stepWorld(w);
      return v.nerve!.groups[g]!.state;
    };
    expect(run(false)).toBe("broken");
    expect(run(true)).toBe("flagging");
  });

  it("the master has the con, and the surgeon his work: neither is sent", () => {
    const w = strained();
    expect(orderRally(w, { kind: "rally", how: "officer", to: "after guns", who: "master" })).toMatch(/con/);
    expect(ours(w).nerve!.officerAt ?? {}).toEqual({});
  });

  it("the colours nailed lift a crew that believes in him, and not one that does not", () => {
    const loved = strained({ belief: 3 }), hated = strained({ belief: -1 });
    const g = ids(ours(loved))[0]!;
    const l0 = nerveOf(loved, g), h0 = nerveOf(hated, g);
    orderRally(loved, { kind: "rally", how: "colours" });
    orderRally(hated, { kind: "rally", how: "colours" });
    expect(nerveOf(loved, g) - l0).toBeCloseTo(COLOURS_LIFT, 5);
    expect(nerveOf(hated, g) - h0).toBeCloseTo(0, 5);
    // A second time does nothing more.
    const l1 = nerveOf(loved, g);
    expect(orderRally(loved, { kind: "rally", how: "colours" })).toMatch(/nailed/);
    expect(nerveOf(loved, g)).toBeCloseTo(l1, 5);
  });

  it("his example: on deck at quarters is K2's baseline; below at the chart in action every group feels it", () => {
    const deck = strained(), below = strained(), fwd = groupsNamed(ours(deck), "forward guns")[0]!;
    goTo(below, "below");
    sail(below, 30); sail(deck, 30);
    expect(nerveOf(deck, fwd) - nerveOf(below, fwd)).toBeCloseTo(BELOW_COST, 2);
  });

  it("the captain struck down is a shock to every group", () => {
    const w = strained();
    const at = CAPTAIN_AT * ours(w).cls.hull.lwl, t = w.ships.find((x) => x.id === "target")!;
    const said: GameEvent[] = [];
    for (let i = 0; i < 400 && !captainDown(w); i++) {
      said.push(...stepRulings(w, [{ t: w.t, type: "ShotStruck", significance: 0, data: { by: "target", gun: "upper-larboard-7", target: ours(w).id, shot: "grape", notional: false, speed: 400, from: { x: t.ship.x, y: t.ship.y }, pellets: 9, part: "deck", u: at } }]).ours);
    }
    expect(captainDown(w)).toBe(true);
    expect(ours(w).nerve!.shocks.map((s) => s.kind)).toContain("captain-down");
  });

  it("with --nerve off, a remedy is answered and changes nothing", () => {
    const w = engaged({ south: 300 });
    expect(orderRally(w, { kind: "rally", how: "cheer" })).toMatch(/Aye aye/);
    expect(ours(w).nerve).toBeUndefined();
  });
});

describe("the officer's answer names the group as the first lieutenant names it", () => {
  it("'the guns in the waist', whatever words the order used", () => {
    const w = strained();
    expect(orderRally(w, { kind: "rally", how: "officer", to: "guns in waist" })).toMatch(/to the guns in the waist\./);
  });
});

describe("the men the hatches hold at their guns are standing (the coordinator, 2026-12-19)", () => {
  it("a broken crew counts as gone below in full without the hatches, and less the men held with them", () => {
    const w = strained(), v = ours(w), all = ids(v);
    for (const id of all.slice(0, Math.ceil(all.length * 0.6))) v.nerve!.groups[id]!.state = "broken";
    const without = brokenShare(v);
    orderRally(w, { kind: "rally", how: "hatches" });
    const held = brokenShare(v);
    expect(held).toBeCloseTo(without * (1 - (1 - CORE) * GUARD), 5);
    // Enough held that she is no longer given up for her people's nerve.
    expect(without).toBeGreaterThanOrEqual(BOARD_REFUSED_AT);
    expect(held).toBeLessThan(BOARD_REFUSED_AT);
  });
});
