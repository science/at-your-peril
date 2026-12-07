/**
 * The master lays her aboard (docs/design/the-hoy.md, model 4): in the hoy trial, after the hoy
 * has slipped, "lay her aboard" chases her and brings the frigate alongside at her speed, gently,
 * whichever way she has gone.
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { alongsideOf } from "../../src/orders/grapnels.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { stepWorld, type GameEvent, type World, ours } from "../../src/orders/world.ts";

const hoyOf = (w: World) => w.objects.find((o) => o.kind === "hoy")!;
function run(w: World, seconds: number, until: (e: GameEvent) => boolean): GameEvent[] {
  const seen: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end; ) {
    const es = stepWorld(w);
    seen.push(...es);
    if (es.some(until)) break;
  }
  return seen;
}

/** The hoy trial with her course `offWind`, begun: across the line, the hoy slipped. Then lay her aboard. */
function chase(offWind: number, preset?: string) {
  const w = createTrial("hoy", 1, { par: false });
  const ex = w.exercise!;
  if (ex.kind !== "board") throw new Error("not a boarding");
  ex.boarding.offWind = offWind;
  if (preset) issueOrder(w, { kind: "make-sail", preset });
  issueOrder(w, { kind: "sail-course" });
  run(w, 900, (e) => e.type === "StartCrossed");
  issueOrder(w, { kind: "lay-aboard", target: "hoy", name: "the hoy" });
  return w;
}

describe("the master lays her aboard", () => {
  for (const offWind of [-150, -120, -90, -80, 80, 90, 120, 150]) {
    it(`the hoy ${offWind} degrees off the wind: alongside at her speed, without a hard blow`, () => {
      const w = chase(offWind);
      const seen = run(w, 3600, (e) => e.type === "OrderCompleted");
      const struck = seen.filter((e) => e.type === "Struck").map((e) => e.data!.how);
      expect(seen.some((e) => e.type === "OrderCompleted"), `alongside within the hour (t=${w.t})`).toBe(true);
      expect(struck).not.toContain("hard");
      expect(struck, "he closes her gently, never firmly").not.toContain("firm");
      // Nobody cries out at what the master does on purpose: neither close quarters with the hoy, nor taken aback when he backs a sail.
      expect(seen.filter((e) => e.type === "CloseQuarters" && e.data!.object === "hoy")).toEqual([]);
      expect(seen.filter((e) => e.type === "TakenAback")).toEqual([]);
      const a = alongsideOf(w, hoyOf(w));
      expect(a.gap).toBeLessThanOrEqual(8);
      expect(a.relKn).toBeLessThanOrEqual(1);
      expect(a.angle).toBeLessThanOrEqual(30);
    }, 60_000);
  }
});

describe("under plain sail, the jib and staysails drawing", () => {
  // The golden hoy run, 2026-12-06: once the frigate's fore-and-aft sails were sheeted to leeward,
  // her headsails drove her on with every topsail spilled, and she ran into the hoy's stern.
  for (const offWind of [-120, 120]) {
    it(`the hoy ${offWind} degrees off the wind: he slows her to the hoy's speed and lays her aboard without striking her`, () => {
      const w = chase(offWind, "plain sail");
      const seen = run(w, 3600, (e) => e.type === "OrderCompleted");
      expect(seen.filter((e) => e.type === "Struck").map((e) => e.data!.how)).not.toContain("firm");
      expect(seen.filter((e) => e.type === "Struck").map((e) => e.data!.how)).not.toContain("hard");
      expect(seen.some((e) => e.type === "OrderCompleted"), `alongside within the hour (t=${w.t})`).toBe(true);
    }, 60_000);
  }
});

describe("after the report", () => {
  it("he keeps her alongside after reporting it, though the order is done, until another order is given", () => {
    const w = chase(120);
    run(w, 3600, (e) => e.type === "OrderCompleted");
    expect(ours(w).order).toBeNull();
    run(w, 120, () => false);
    const a = alongsideOf(w, hoyOf(w));
    expect(a.gap).toBeLessThanOrEqual(8);
    expect(a.relKn).toBeLessThanOrEqual(1);
    expect(ours(w).crew.task?.kind).toBe("alongside");
  });

  it("another helm order ends it, and every sail he spilled draws again", () => {
    const w = chase(120);
    run(w, 3600, (e) => e.type === "OrderCompleted");
    const task = ours(w).crew.task;
    if (task?.kind !== "alongside") throw new Error("no task");
    for (const g of ["main", "mizzen"] as const) ours(w).ship.trim[g].mode = "luff"; // as he would have them, spilling
    issueOrder(w, { kind: "steer", heading: 90 });
    expect(ours(w).crew.task).toBeNull();
    expect(Object.values(ours(w).ship.trim).every((t) => t.mode === "auto")).toBe(true);
  });
});
