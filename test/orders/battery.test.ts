/**
 * The battery as a gun platform, and the land stopping shot (batteries.md, models 1 and 2; BA1).
 */
import { describe, expect, it } from "vitest";
import { advance, launch } from "../../src/ballistics/flight.ts";
import { elevationTo, gunnersElevation } from "../../src/ballistics/table.ts";
import { GUN_KINDS, nominalLb, printedGraze } from "../../src/ship/guns.ts";
import { batteryBears, batteryOf, fireBatteryGun, gunOf, muzzleOf } from "../../src/orders/battery.ts";
import { loose, stepShot } from "../../src/orders/shot.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import type { World } from "../../src/orders/world.ts";
import { underTheBattery } from "./battery-support.ts";

/** Fly every shot in the world for `seconds`, the ships lying still; the events. */
function fly(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let s = 0; s < seconds; s += 0.5) { w.t += 0.5; out.push(...stepShot(w, 0.5)); }
  return out;
}

/** The height a ball laid at `elevation` from `z0` stands at `range` m out (m). */
function heightAt(kind: string, elevation: number, z0: number, range: number): number {
  const f = launch(GUN_KINDS[kind]!, "round", { x: 0, y: 0, z: z0 }, 90, elevation);
  while (f.x < range && f.z > -500) advance(f, 0.02);
  return f.z;
}

describe("the battery's guns (BA1)", () => {
  it("the French long 24-pounder: a ball of 24 livres, about 26 English pounds, and a crew of eleven", () => {
    const k = GUN_KINDS["french-long-24"]!;
    expect(k.shotLb).toBeCloseTo(25.9, 1);
    expect(nominalLb(k)).toBe(24);
    expect(k.crew).toBe(11);
    expect(k.carronade).toBe(false);
    expect(printedGraze(k, "round", 4, 3)).toBeGreaterThan(printedGraze(GUN_KINDS["long-18"]!, "round", 4, 3));
  });

  it("elevationTo lays a ball to meet a point above or below the muzzle at a range", () => {
    // Level with the target, it agrees with the gunner's table from the water.
    expect(elevationTo(GUN_KINDS["long-18"]!, "round", 1000, 0)).toBeCloseTo(gunnersElevation(GUN_KINDS["long-18"]!, "round", 1000, 0.05), 0);
    // From 47 m up to a ship's side a mile off: the ball laid so meets her within half a metre of the point.
    const down = elevationTo(GUN_KINDS["french-long-24"]!, "round", 1852, -46);
    expect(Math.abs(heightAt("french-long-24", down, 47, 1852) - 1)).toBeLessThan(0.5);
    // From the sea up at a battery 45 m high, 300 m off, a carronade must be raised past its carriage's 9 degrees.
    expect(elevationTo(GUN_KINDS["carronade-32"]!, "round", 300, 45)).toBeGreaterThan(GUN_KINDS["carronade-32"]!.elevation.up);
  });

  it("placed on the headland: its guns' muzzles over the parapet, its arc to seaward", () => {
    const w = underTheBattery();
    const b = batteryOf(w, "battery")!;
    const m = muzzleOf(w, b, b.guns[0]!);
    expect(m.z).toBeGreaterThan(45);
    expect(m.z).toBeLessThan(49);
    expect(m.x).toBeGreaterThan(0); // g1 is on the battery's left as it faces south: east of its middle
    expect(batteryBears(b, { x: 0, y: -1852 })).toBe(true);
    expect(batteryBears(b, { x: 2000, y: 0 })).toBe(false); // along the coast, beyond its traverse
    expect(gunOf(w, "battery", "g1")).toBe(GUN_KINDS["french-long-24"]);
    expect(gunOf(w, "albatross", w.ships[0]!.cls.armament![0]!.id)).toBe(GUN_KINDS[w.ships[0]!.cls.armament![0]!.kind]);
  });

  it("a 24-pounder on the cliff strikes the sloop a mile off", () => {
    const w = underTheBattery();
    const b = batteryOf(w, "battery")!;
    const shot = fireBatteryGun(w, b, "g1", "albatross");
    expect(shot).not.toBeNull();
    const struck = fly(w, 8).filter((e) => e.type === "ShotStruck");
    expect(struck.length).toBe(1);
    expect(struck[0]!.data).toMatchObject({ by: "battery", gun: "g1", target: "albatross", part: "hull" });
  });

  it("the land stops a ball: the sloop's shot into the cliff goes no further", () => {
    const w = underTheBattery({ south: 300 });
    const { flight: f } = loose(w, "albatross", {
      gun: "x", side: "larboard", deck: "upper", target: "battery", rigging: false, aimHeight: 45, laid: null, origin: { x: 0, y: -300 },
      kind: "carronade-32", shot: "round", notional: false, at: { x: 0, y: -300, z: 2 }, azimuth: 0, elevation: 2, carrier: { east: 0, north: 0 }, velocity: 1,
    });
    const events = fly(w, 4);
    expect(f.alive).toBe(false);
    expect(f.y).toBeGreaterThan(-12.5); // the sand cell below the cliff blends up to it from its centre
    expect(f.y).toBeLessThan(30);
    expect(w.gunnery!.effects.some((e) => e.kind === "earth")).toBe(true);
    // Its first fall is told as short of the battery.
    const fell = events.find((e) => e.type === "ShotFell")!;
    expect(fell.data!.along).toBeLessThan(0);
  });
});
