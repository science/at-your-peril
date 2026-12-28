/**
 * What the pages are given of the false lights (docs/design/the-false-lights.md, "On the pages"): the signals as our deck sees them,
 * the lamps told apart, what the ships did, the slate; and nothing of what a French captain thinks, nor of a cask or a flash out of sight.
 */
import { describe, expect, it } from "vitest";
import { falseLightsLevel } from "../../src/cli/false-lights-level.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { makeSignal, nightShipOf } from "../../src/orders/night-fleet.ts";
import { addGuns, caskOver, counterfeit } from "../../src/orders/night-signals.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { nightSeen } from "../../src/present/night-seen.ts";

const run = (w: World, s: number) => { for (let i = 0; i < s * 2; i++) stepWorld(w); };
/** The level with the admiral silent, so that a test makes his signals. */
const quiet = () => { const w = falseLightsLevel(1); nightShipOf(w.ships.find((v) => v.id === w.nightFleet!.flagship)!)!.plan = []; return w; };

describe("the false lights as the pages are given them", () => {
  it("is in the captain's frame in this level and in no other", () => {
    expect(captainFrame(demo(1))).not.toHaveProperty("night");
    expect(chartFrame(demo(1))).not.toHaveProperty("night");
    expect(captainFrame(quiet()).night).toBeDefined();
  });

  it("gives a rocket and the guns after it where they were made, for a minute", () => {
    const w = quiet(), n = w.nightFleet!;
    makeSignal(w, n.flagship, "rocket", 2);
    run(w, 25);
    const f = nightSeen(w)!.flashes;
    expect(f.map((x) => x.what)).toEqual(["rocket", "gun", "gun"]);
    expect(f[0]!.of).toBe("admiral");
    const a = w.ships.find((v) => v.id === n.flagship)!.ship, me = ours(w).ship;
    expect(Math.hypot(f[2]!.dx - (a.x - me.x), f[2]!.dy - (a.y - me.y))).toBeLessThan(80);
    run(w, 70);
    expect(nightSeen(w)!.flashes).toEqual([]);
  });

  it("shows our own, and no light of theirs too far off; a gun too far to be seen is heard, on a bearing to the point and with no place", () => {
    const w = quiet(), n = w.nightFleet!, a = w.ships.find((v) => v.id === n.flagship)!.ship, me = ours(w).ship;
    counterfeit(w, { call: "rocket", guns: 1 });
    run(w, 20);
    expect(nightSeen(w)!.flashes.map((x) => [x.what, x.of])).toEqual([["rocket", "ours"], ["gun", "ours"]]);
    run(w, 90);
    a.x = me.x + 5 * NAUTICAL_MILE; a.y = me.y;
    makeSignal(w, n.flagship, "lanterns", 1);
    run(w, 11);
    const f = nightSeen(w)!.flashes;
    expect(f.map((x) => x.what)).toEqual(["gun"]);
    expect(f[0]!.heard).toBe(true);
    expect(f[0]!.of).toBeUndefined();
    const b = ((Math.atan2(f[0]!.dx, f[0]!.dy) * 180) / Math.PI + 360) % 360;
    expect(b / 11.25).toBeCloseTo(Math.round(b / 11.25), 6);
  });

  it("tells the admiral's three lanterns and the corvette's two within a mile of us, and one light beyond", () => {
    const w = quiet(), n = w.nightFleet!, a = w.ships.find((v) => v.id === n.flagship)!.ship, c = w.ships.find((v) => v.id === n.corvette)!.ship, me = ours(w).ship;
    a.x = me.x + 0.8 * NAUTICAL_MILE; a.y = me.y; c.x = me.x; c.y = me.y + 0.8 * NAUTICAL_MILE;
    expect(nightSeen(w)!.lamps).toEqual({ [n.flagship]: "three", [n.corvette]: "two" });
    a.x = me.x + 1.6 * NAUTICAL_MILE; c.y = me.y + 1.6 * NAUTICAL_MILE;
    expect(nightSeen(w)!.lamps).toEqual({});
  });

  it("gives our cask while it burns and is in sight, and the slate as it stands", () => {
    const w = quiet(), n = w.nightFleet!;
    caskOver(w);
    run(w, 60);
    expect(nightSeen(w)!.casks).toHaveLength(1);
    n.casks[0]!.x += 6 * NAUTICAL_MILE;
    expect(nightSeen(w)!.casks).toEqual([]);
    const s = nightSeen(w)!.slate!;
    expect(s.casks).toBe(2);
    expect(s.rockets).toBe(8);
    expect(s.numbers).toEqual([]);
    expect(s.minutes).toBeGreaterThan(60);
  });

  it("puts on each ship what she did after the last signal, and on the slate what the number means once it is learned", () => {
    const w = quiet(), n = w.nightFleet!;
    makeSignal(w, n.flagship, "rocket", n.code.starboard);
    run(w, 60);
    expect(nightSeen(w)!.slate!.numbers).toEqual([{ guns: n.code.starboard, means: null }]);
    run(w, 240);
    const s = nightSeen(w)!;
    expect(s.slate!.numbers).toEqual([{ guns: n.code.starboard, means: "starboard" }]);
    expect(Object.values(s.did).filter((d) => d === "starboard").length).toBeGreaterThan(5);
    const l = s.slate!.signals.at(-1)!;
    expect([l.by, l.call, l.guns, l.added]).toEqual(["admiral", "rocket", n.code.starboard, 0]);
    expect(l.starboard).toBeGreaterThan(5);
  });

  it("marks our gun put in on the tail of his as ours", () => {
    const w = quiet(), n = w.nightFleet!;
    makeSignal(w, n.flagship, "rocket", 1);
    run(w, 14);
    addGuns(w, 1);
    run(w, 10);
    expect(nightSeen(w)!.slate!.signals.at(-1)).toMatchObject({ by: "admiral", guns: 2, added: 1 });
  });

  it("holds nothing of what the French captains think: their minds altered, it is the same", () => {
    const w = quiet();
    run(w, 30);
    const before = JSON.stringify([captainFrame(w).night, chartFrame(w).night]);
    for (const v of w.ships) { const c = nightShipOf(v); if (c) { c.flag.x += 3000; c.course = 10; c.doubt = { t: w.t, meaning: null, bearing: 0, does: "asks" }; } }
    expect(JSON.stringify([captainFrame(w).night, chartFrame(w).night])).toBe(before);
  });
});
