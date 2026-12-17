/**
 * The battery's commander (batteries.md, model 4; BA3): alarmed by a ship of war standing in (two miles by day, the
 * dark nearer), by French colours only close aboard, or by shot falling about him; the guns manned some minutes after;
 * then firing on the nearest enemy in his arc and reach, each gun reloading in about two minutes; none while his
 * gunners are under cover.
 */
import { describe, expect, it } from "vitest";
import { elevationTo } from "../../src/ballistics/table.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { batteryOf } from "../../src/orders/battery.ts";
import { showColours } from "../../src/orders/colours.ts";
import { loose } from "../../src/orders/shot.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { CLIFF, underTheBattery } from "./battery-support.ts";
import { hold } from "./support.ts";

/** The sloop lying still `south` m off the battery's cliff. */
const lying = (south: number, seed = 1) => underTheBattery({ south, seed, still: true });
const types = (events: GameEvent[]) => events.map((e) => e.type);

describe("the battery's commander (BA3)", () => {
  it("quiet while she lies three miles off; alarmed when she is within two, by day", () => {
    const w = lying(3 * NAUTICAL_MILE);
    expect(types(hold(w, 120))).not.toContain("BatteryAlarmed");
    expect(batteryOf(w, "battery")!.alarm).toBeUndefined();
    ours(w).ship.y = -1.8 * NAUTICAL_MILE;
    const events = hold(w, 30);
    expect(types(events)).toContain("BatteryAlarmed");
    expect(batteryOf(w, "battery")!.alarm!.why).toBe("ship");
  });

  it("alarmed, his guns are manned in a few minutes and open on her; each fires about once in two minutes", () => {
    const w = lying(1852);
    const events = hold(w, 12 * 60);
    const opened = events.find((e) => e.type === "BatteryOpened")!;
    expect(opened).toBeTruthy();
    expect(opened.t).toBeGreaterThan(60);
    expect(opened.t).toBeLessThan(6 * 60);
    const shots = events.filter((e) => e.type === "BatteryFired");
    // Two guns, about one round each in two minutes, after the first.
    const minutes = (w.t - opened.t) / 60;
    expect(shots.length).toBeGreaterThanOrEqual(Math.floor(minutes * 0.7));
    expect(shots.length).toBeLessThanOrEqual(Math.ceil(minutes * 1.3) + 2);
  });

  it("under French colours he lets her stand in to a mile unalarmed, but not within three cables", () => {
    const w = lying(NAUTICAL_MILE);
    showColours(ours(w), "french");
    expect(types(hold(w, 180))).not.toContain("BatteryAlarmed");
    ours(w).ship.y = -500;
    expect(types(hold(w, 30))).toContain("BatteryAlarmed");
  });

  it("in the dark of the moon, darkened, she is not seen at a mile and a half", () => {
    const w = lying(1.5 * NAUTICAL_MILE);
    w.epoch = Date.UTC(1796, 10, 29, 21, 10); // about 21:00 local at the test origin, the moon long set
    ours(w).lights = "darkened"; // her lights would be seen at two and a half miles (T77, NB3)
    expect(types(hold(w, 180))).not.toContain("BatteryAlarmed");
  });

  it("shot falling about him alarms him, whatever her colours", () => {
    const w = lying(3 * NAUTICAL_MILE);
    loose(w, "albatross", {
      gun: "x", side: "larboard", deck: "upper", target: "battery", rigging: false, aimHeight: CLIFF.top, laid: null, origin: { x: 0, y: -400 },
      kind: "long-6", shot: "round", notional: false, at: { x: 0, y: -400, z: 3 }, azimuth: 0,
      elevation: elevationTo(GUN_KINDS["long-6"]!, "round", 420, CLIFF.top + 1 - 3), carrier: { east: 0, north: 0 }, velocity: 1,
    });
    const events = hold(w, 10);
    expect(types(events)).toContain("BatteryAlarmed");
    expect(batteryOf(w, "battery")!.alarm!.why).toBe("fired-on");
  });

  it("he does not fire on her beyond his reach, nor beyond his traverse", () => {
    const far = lying(1.8 * NAUTICAL_MILE);
    batteryOf(far, "battery")!.guns.forEach((g) => (g.kind = "french-long-24"));
    ours(far).ship.y = -1.8 * NAUTICAL_MILE;
    // Alarmed at 1.8 miles, but his reach is a mile and a half.
    expect(types(hold(far, 6 * 60))).not.toContain("BatteryOpened");
    const along = lying(1852);
    ours(along).ship.x = 3000;
    ours(along).ship.y = -200; // along the coast, past 60 degrees from his facing
    expect(types(hold(along, 6 * 60))).not.toContain("BatteryOpened");
  });

  it("while his gunners are under cover he does not fire", () => {
    const w = lying(1852);
    hold(w, 8 * 60);
    const b = batteryOf(w, "battery")!;
    b.slackUntil = w.t + 180;
    expect(types(hold(w, 170))).not.toContain("BatteryFired");
    expect(types(hold(w, 150))).toContain("BatteryFired");
  });
});
