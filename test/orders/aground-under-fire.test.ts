/**
 * A ship on the ground under fire (docs/design/the-pilots-channel.md, "The field gun"): the tide has left her standing above the water, so that her bottom is bare
 * to the shot, her own guns stand as high, and a hole in her lets in nothing until the sea comes back to it.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { bodyOf, standsUp, strikes } from "../../src/ballistics/strike.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { stepWater, wellFeet } from "../../src/orders/water.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
/** In the pool, all furled, at low water. */
const dry = keptWorld(() => {
  const w = pilotsLevel(1), me = ours(w);
  Object.assign(me.ship, onTheLine(0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const s of Object.values(me.ship.sails)) s.stage = "furled";
  w.t = at(23, 30); stepWorld(w); return w;
});

describe("a ship that the tide has left", () => {
  it("stands as high above the sea as the water she lacks, and afloat no higher than ever", () => {
    const me = ours(dry());
    expect(standsUp(me.ship)).toBeCloseTo(me.ship.aground!.lacking); expect(standsUp(me.ship)).toBeGreaterThan(5);
    expect(standsUp({})).toBe(0);
  });

  it("is struck where she stands: a ball low over the sand goes into her bottom, and one at the height of the sea is under her", () => {
    const me = ours(dry()), body = bodyOf(me.cls, me.ship), up = standsUp(me.ship);
    const across = (z: number) => strikes(body, { x: me.ship.x - 40, y: me.ship.y, z }, { x: me.ship.x + 40, y: me.ship.y, z }, { radius: 0, pellets: 1 })[0];
    expect(across(up - 1)).toMatchObject({ part: "hull", below: true }); expect(across(up + 1)).toMatchObject({ part: "hull", below: false });
    expect(across(0.5)).toBeUndefined();
  });

  it("takes in no water by a hole in her bottom till the tide is up to it, and then fills no higher than the sea outside", () => {
    const w = dry(), me = ours(w); w.damage = "real";
    (rulingsOf(me).holes ??= []).push({ z: -1.5, side: "larboard", d: 0.3, at: w.t, unreachable: true });
    for (let i = 0; i < 7200; i++) stepWater(w, me, 0.5);
    expect(me.ship.water ?? 0).toBe(0);
    me.ship.aground!.lacking = 1; // two metres and more about her: the hole is half a metre under
    for (let i = 0; i < 40 * 7200; i++) stepWater(w, me, 0.5);
    expect(me.ship.water!).toBeGreaterThan(10_000); expect(wellFeet(me) * 0.3048).toBeLessThanOrEqual(me.cls.hull.draught - 1 + 0.01);
  });
});
