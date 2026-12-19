/**
 * The captain's remedies (T111, K3; docs/design/the-remedies.md), behind --nerve: the hatches laid with a guard, a
 * cheer, the colours declared to stay, an officer sent to steady a group, and the captain's own example; and the
 * captain struck down as the worst shock of all.
 */
import { describe, expect, it } from "vitest";
import { stepRulings } from "../../src/orders/rulings.ts";
import { liftNerve, nerveNow } from "../../src/orders/nerve.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { CHEER_LIFT, CHEER_S, COLOURS_LIFT, EXAMPLE_LIFT, BELOW_COST, GUARD, groupsNamed, OFFICER_LIFT, orderRally } from "../../src/orders/remedies.ts";
import { CAPTAIN_AT, captainDown } from "../../src/orders/wounded.ts";
import { ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { companyFor } from "../../src/crew/company.ts";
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

  it("an officer sent to the after guns steadies them, and not the forward guns; sent elsewhere, the first place loses him", () => {
    const w = strained(), v = ours(w);
    const aft = groupsNamed(v, "after guns"), fwd = groupsNamed(v, "forward guns");
    expect(aft.length).toBeGreaterThan(0);
    expect(fwd.some((x) => aft.includes(x))).toBe(false);
    const a0 = nerveOf(w, aft[0]!), f0 = nerveOf(w, fwd[0]!);
    expect(orderRally(w, { kind: "rally", how: "officer", to: "after guns", who: "lieutenant" })).toMatch(/after guns/);
    expect(nerveOf(w, aft[0]!) - a0).toBeCloseTo(OFFICER_LIFT, 5);
    expect(nerveOf(w, fwd[0]!)).toBeCloseTo(f0, 5);
    expect(Object.values(v.nerve!.officerAt ?? {})).toContain("second-lieutenant");
    orderRally(w, { kind: "rally", how: "officer", to: "forward guns", who: "lieutenant" });
    stepWorld(w);
    expect(nerveOf(w, aft[0]!)).toBeCloseTo(a0, 2);
    expect(nerveOf(w, fwd[0]!) - f0).toBeCloseTo(OFFICER_LIFT, 2);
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

  it("his example: on deck at quarters every group is steadied; below at the chart in action they feel it", () => {
    const w = strained(), g = ids(ours(w))[0]!;
    const onDeck = nerveOf(w, g);
    goTo(w, "below");
    sail(w, 30);
    expect(onDeck - nerveOf(w, g)).toBeCloseTo(EXAMPLE_LIFT + BELOW_COST, 2);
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
