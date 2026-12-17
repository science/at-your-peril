/**
 * The garrison's laying (batteries.md, "Decided here" 9; BA9): as a ship's gun captain lays, with the range judged by
 * eye and corrected from his falls, the roll apart: no source gives a battery's hits, so a steady platform is its only
 * advantage. About three hits in ten on a sloop lying still at 800 m.
 */
import { describe, expect, it } from "vitest";
import { batteryOf } from "../../src/orders/battery.ts";
import { ours } from "../../src/orders/world.ts";
import { underTheBattery } from "./battery-support.ts";
import { hold } from "./support.ts";

describe("the garrison's laying (BA9)", () => {
  it("lays for the range as judged, and corrects it from the falls", () => {
    const w = underTheBattery({ south: 800, still: true });
    hold(w, 8 * 60);
    const g = batteryOf(w, "battery")!.guns[0]!;
    expect(g.estimate!.target).toBe(ours(w).id);
    expect(g.estimate!.seen).toBeGreaterThan(0);
  });

  it("hits a sloop lying still at 800 m about three shot in ten", () => {
    let fired = 0, hits = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = underTheBattery({ south: 800, seed, still: true });
      batteryOf(w, "battery")!.gunners = 400; // never driven from the guns
      fired += hold(w, 40 * 60).filter((e) => e.type === "BatteryFired").length;
      hits += (ours(w).rulings?.log ?? []).filter((r) => r.by === "battery" && ["through", "lodged", "glanced"].includes(r.kind)).length;
    }
    expect(hits / fired).toBeGreaterThan(0.2);
    expect(hits / fired).toBeLessThan(0.42); // 0.56 when he laid for the true range
  });
});
