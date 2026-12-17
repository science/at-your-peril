/**
 * The furnace and heated shot (batteries.md, model 5; BA4): lit when the battery is alarmed, the first shot ready 20 to
 * 75 minutes after; heated shot fired at a ship within 1,000 m, cold beyond; the furnace's smoke seen from the sea by
 * day, and told once.
 */
import { describe, expect, it } from "vitest";
import { batteryOf } from "../../src/orders/battery.ts";
import { HOT_RANGE } from "../../src/orders/furnace.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { underTheBattery } from "./battery-support.ts";
import { hold } from "./support.ts";

const withFurnace = (south: number, seed = 1) => {
  const w = underTheBattery({ south, seed, still: true });
  batteryOf(w, "battery")!.furnace = {};
  return w;
};
const heated = (events: GameEvent[]) => events.filter((e) => e.type === "BatteryFired" && e.data!.heated);

describe("the furnace and heated shot (BA4)", () => {
  it("lit at the alarm, its first shot is ready between twenty minutes and an hour and a quarter after", () => {
    const after: number[] = [];
    for (let seed = 1; seed <= 6; seed++) {
      const w = withFurnace(900, seed);
      const events = hold(w, 80 * 60);
      const alarmed = events.find((e) => e.type === "BatteryAlarmed")!.t;
      const first = heated(events)[0];
      expect(first).toBeTruthy();
      after.push((first!.t - alarmed) / 60);
      // Before it, his shot was cold.
      expect(events.filter((e) => e.type === "BatteryFired" && e.t < first!.t).every((e) => !e.data!.heated)).toBe(true);
    }
    expect(Math.min(...after)).toBeGreaterThanOrEqual(20);
    expect(Math.max(...after)).toBeLessThanOrEqual(76);
    expect(Math.max(...after) - Math.min(...after)).toBeGreaterThan(10); // drawn, not fixed
  });

  it("he fires it only within a thousand metres; further off, cold shot", () => {
    const w = withFurnace(1500);
    const events = hold(w, 80 * 60);
    expect(heated(events)).toEqual([]);
    expect(events.some((e) => e.type === "BatteryFired")).toBe(true);
    expect(HOT_RANGE).toBe(1000);
  });

  it("a battery with no furnace never heats shot", () => {
    const w = underTheBattery({ south: 900, still: true });
    expect(heated(hold(w, 80 * 60))).toEqual([]);
  });

  it("by day our deck sees the furnace's smoke once it is lit, and says so once", () => {
    const w = withFurnace(1.5 * NAUTICAL_MILE);
    const events = hold(w, 10 * 60);
    expect(events.filter((e) => e.type === "FurnaceSmoke").length).toBe(1);
  });

  it("at night the smoke is not seen", () => {
    const w = withFurnace(900);
    w.epoch = Date.UTC(1796, 10, 29, 21, 10);
    ours(w).lights = "darkened";
    w.batteries![0]!.alarm = { t: 0, why: "coast" };
    w.batteries![0]!.mannedAt = 0;
    expect(hold(w, 10 * 60).some((e) => e.type === "FurnaceSmoke")).toBe(false);
  });
});
