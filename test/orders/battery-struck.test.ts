/**
 * The battery struck, and the ship against it (batteries.md, model 3; BA2): the parapet stops round shot and grape, a
 * ball over it dismounts a gun or strikes down gunners, the gunners driven off by a hot fire, the battery silenced
 * when no gun can be served. Height and works decide it: an exposed gun is silenced by a sloop in a quarter of an
 * hour; the battery on the cliff is hardly touched in an hour.
 */
import { describe, expect, it } from "vitest";
import { elevationTo } from "../../src/ballistics/table.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { batteryOf, placeBattery, stepBatteries } from "../../src/orders/battery.ts";
import { loose, stepShot } from "../../src/orders/shot.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { CLIFF, engagingTheBattery, underTheBattery } from "./battery-support.ts";
import { hold } from "./support.ts";

/** Fly every shot for `seconds`, the ships lying still, and let the batteries take their strikes; the events. */
function fly(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let s = 0; s < seconds; s += 0.5) {
    w.t += 0.5;
    const shot = stepShot(w, 0.5);
    out.push(...shot, ...stepBatteries(w, shot));
  }
  return out;
}

/**
 * Loose one ball at the battery from `from` (m, with its height), laid to meet the point `z` m above the water over its
 * middle (or `east` m east of it), or `beyond` m further.
 */
function ballAt(w: World, from: { x: number; y: number; z: number }, z: number, kind = "long-18", shot: "round" | "grape" = "round", beyond = 0, east = 0) {
  const b = batteryOf(w, "battery")!, to = { x: b.x + east, y: b.y };
  const range = Math.hypot(to.x - from.x, to.y - from.y) + beyond;
  const azimuth = (Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI;
  return loose(w, "albatross", {
    gun: "x", side: "larboard", deck: "upper", target: "battery", rigging: false, aimHeight: z, laid: null, origin: { x: from.x, y: from.y },
    kind, shot, notional: false, at: from, azimuth, elevation: elevationTo(GUN_KINDS[kind]!, shot, range, z - from.z), carrier: { east: 0, north: 0 }, velocity: 1,
  });
}

describe("the battery struck (BA2)", () => {
  it("the parapet stops a ball: no gun or man the worse", () => {
    const w = underTheBattery({ south: 600 });
    const b = batteryOf(w, "battery")!;
    ballAt(w, { x: 0, y: -600, z: 2 }, CLIFF.top + 1); // into the parapet's face
    const struck = fly(w, 4).filter((e) => e.type === "BatteryStruck");
    expect(struck.map((e) => e.data!.part)).toEqual(["parapet"]);
    expect(b.guns.every((g) => g.state === "served")).toBe(true);
    expect(b.gunners).toBe(22);
  });

  it("a ball plunging over the parapet, from higher ground: among the guns it dismounts some and strikes men down", () => {
    let dismounted = 0, down = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const w = underTheBattery({ south: 600, seed });
      const b = batteryOf(w, "battery")!;
      // From 30 m above the guns, 250 m off: down over the crest into the platform behind it, laid on a gun (5 m east or
      // west of the middle) or between them, at a point 6 m behind the battery's middle (the bank is 6 m thick and flat).
      const east = ((seed % 3) - 1) * 5;
      ballAt(w, { x: east, y: -230, z: CLIFF.top + 30 }, CLIFF.top + 1.2, "french-long-24", "round", 6, east);
      fly(w, 3);
      dismounted += b.guns.filter((g) => g.state === "dismounted").length;
      down += 22 - b.gunners;
    }
    expect(dismounted).toBeGreaterThan(0);
    expect(down).toBeGreaterThan(0);
  });

  it("an exposed gun on low ground is silenced by the sloop's fire within twenty minutes, firing back", () => {
    // (A quarter of an hour, 8 to 11 minutes at seeds 1 to 4, until the battery fired back (BA3): its shot puts some of
    // her gunners out of action, and the duel takes 12 to 17 minutes. Smith's frigate silenced Erquy's gun in eleven.)
    const w = engagingTheBattery({ south: 450 });
    w.batteries = [];
    placeBattery(w, { id: "battery", name: "the gun on the point", x: 0, y: 20, platform: 8, facing: 180, arc: 60, works: "none", guns: [{ id: "g1", kind: "french-long-24", along: 0 }], gunners: 11 });
    // A low point: the land under the gun at 8 m, not the 45 m cliff.
    for (let i = 0; i < w.coast!.depth.length; i++) if (w.coast!.depth[i]! < 0) w.coast!.depth[i] = -80;
    const events = hold(w, 20 * 60);
    expect(events.some((e) => e.type === "BatterySilenced")).toBe(true);
  });

  it("the battery on the cliff, its parapet before it, is hardly touched by an hour of the sloop's fire", () => {
    const w = engagingTheBattery({ south: 500 });
    const b = batteryOf(w, "battery")!;
    const events = hold(w, 60 * 60);
    expect(events.filter((e) => e.type === "BatteryStruck").length).toBeGreaterThan(0);
    expect(events.some((e) => e.type === "BatterySilenced")).toBe(false);
    expect(b.guns.filter((g) => g.state === "served").length).toBe(2);
    expect(b.gunners).toBeGreaterThanOrEqual(18);
    expect(ours(w).guns!.state).toBeTruthy();
  });

  it("a hot fire drives the gunners under cover for a while: the battery slackens", () => {
    const w = underTheBattery({ south: 600 });
    const b = batteryOf(w, "battery")!;
    const events: GameEvent[] = [];
    for (let i = 0; i < 5; i++) { ballAt(w, { x: (i - 2) * 20, y: -600, z: 2 }, CLIFF.top + 1); events.push(...fly(w, 3)); }
    expect(events.some((e) => e.type === "BatterySlackened")).toBe(true);
    expect(b.slackUntil).toBeGreaterThan(w.t);
  });
});
