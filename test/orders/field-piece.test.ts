/**
 * A field-piece as a battery of one gun on its wheels (docs/design/the-pilots-channel.md, "The field gun"): its lower velocity, its own reach and rate, and its
 * shooting in the dark, when she is hardly to be seen and no shot is seen to fall.
 */
import { describe, expect, it } from "vitest";
import { grazeOf } from "../../src/ballistics/flight.ts";
import { batteryOf, placeBattery } from "../../src/orders/battery.ts";
import { FIELD_PIECE } from "../../src/orders/field-gun.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { underTheBattery } from "./battery-support.ts";
import { hold } from "./support.ts";

/** The sloop lying still, darkened, `south` m from a field-piece on low ground, its gunners standing to it. */
function before(south: number, night: boolean): World {
  const w = underTheBattery({ south, seed: 3, still: true });
  if (night) { w.epoch = Date.UTC(1796, 10, 29, 21, 10); ours(w).lights = "darkened"; }
  w.batteries = []; w.damage = "real";
  const b = placeBattery(w, { ...FIELD_PIECE, x: 0, y: 0, platform: 12, facing: 180, arc: 90 });
  b.alarm = { t: w.t, why: "roused" }; b.mannedAt = w.t;
  return w;
}
const fired = (es: GameEvent[]) => es.filter((e) => e.type === "BatteryFired").length;

describe("a field-piece on the beach", () => {
  it("throws its ball less far than the ship's long gun of the same weight, and yet beyond every gun of a sloop's", () => {
    const far = (kind: string, up: number) => grazeOf(GUN_KINDS[kind]!, "round", up, 1.1);
    expect(far("french-field-8", 5)).toBeLessThan(far("french-long-8", 5));
    expect(far("french-field-8", 5)).toBeGreaterThan(far("carronade-32", 5));
  });

  it("is laid and fired about once a minute by day, and once in three in the dark", () => {
    const day = fired(hold(before(500, false), 1200)), night = fired(hold(before(500, true), 1200));
    expect(day).toBeGreaterThanOrEqual(15); expect(day).toBeLessThanOrEqual(24);
    expect(night).toBeGreaterThanOrEqual(6); expect(night).toBeLessThanOrEqual(10);
  });

  it("does not fire on what it cannot reach, nor on what it cannot see", () => {
    expect(fired(hold(before(1600, false), 300))).toBe(0);
    expect(fired(hold(before(1300, true), 300))).toBe(0);
  });

  it("strikes her far oftener by day, round for round, than in the dark", () => {
    const share = (night: boolean) => { const w = before(500, night); const n = fired(hold(w, night ? 3600 : 1200)); return (batteryOf(w, "field-piece")!.hits ?? 0) / n; };
    const day = share(false), night = share(true);
    expect(day).toBeGreaterThan(1.5 * night); expect(night).toBeGreaterThan(0.05);
  });
});
