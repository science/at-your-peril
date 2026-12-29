/**
 * Her place by the master's reckoning, on the chart between one plotted position and the next (the user's UAT, 2026-12-28: "there's no dead
 * reckoning positions given as the ship is under way").
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { CABLE } from "../../src/core/units.ts";
import { chartOf } from "../../src/orders/chart.ts";
import { doubtOf, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { fixByMarks } from "../../src/orders/departure.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { byAccount } from "../../src/present/by-account.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";

const run = (w: World, seconds: number) => { for (const end = w.t + seconds; w.t < end - 1e-9;) stepWorld(w); return w; };
const lastPlace = (w: World) => chartOf(w).marks.filter((m) => m.kind === "position").at(-1)!;

describe("her place by account", () => {
  it("after a fix it is not shown till she has run out of the fix's own circle, and then moves with her reckoning", () => {
    const w = run(pilotsLevel(1), 60);
    fixByMarks(w, { ...reckonedOf(w) });
    expect(byAccount(w)).toBeNull();
    run(w, 30); // at five knots, not yet a cable
    expect(byAccount(w)).toBeNull();
    run(w, 240);
    const a = byAccount(w)!, ll = chartFrame(w).pencil.filter((m) => m.kind === "position").at(-1)!;
    expect(a.doubt).toBeCloseTo(doubtOf(w), -1);
    expect(a.lat).toBeGreaterThan((ll as { lat: number }).lat); // she stands to the north-west
    run(w, 60);
    expect(byAccount(w)!.lat).toBeGreaterThan(a.lat);
  });

  it("a fix by bearings puts the reckoning right, and the circle about it is the fix's own", () => {
    const w = run(pilotsLevel(1), 1500), was = doubtOf(w), true_ = ours(w).ship;
    expect(byAccount(w)).not.toBeNull();
    fixByMarks(w, { x: true_.x, y: true_.y });
    expect(byAccount(w)).toBeNull();
    const m = lastPlace(w) as { doubt?: number; fixed?: boolean };
    expect(m.fixed).toBe(true);
    expect(m.doubt).toBeLessThan(was / 2);
    expect(m.doubt).toBeLessThanOrEqual(1.1 * CABLE);
  });

  it("is kept in the open sea too, and is where he reckons her, not where she is", () => {
    const w = run(SCENARIOS["first-command"]!.create(1), 1200), a = byAccount(w)!;
    expect(a).not.toBeNull();
    expect(a.doubt).toBeGreaterThan(0);
    ours(w).ship.x += 3000;
    expect(byAccount(w)).toEqual(a);
  });
});
