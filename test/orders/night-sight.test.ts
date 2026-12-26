/**
 * Close sight by night (docs/design/the-patrol-lugger.md, "What can be seen"): the land behind a dark ship hides her,
 * furled sails show less than set ones, a boat is low, and the land shuts in a light. Only in a level that asks for it.
 */
import { describe, expect, it } from "vitest";
import { addVessel, createWorld, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { F5_WEATHERLINESS } from "./support.ts";
import { FIXTURE_ORIGIN, fixtureBay } from "../../src/coast/fixture-bay.ts";
import { seeing, seeingFrom, vesselTarget } from "../../src/orders/clarity.ts";
import { landShuts } from "../../src/orders/night-sight.ts";

const EPOCH = Date.UTC(1796, 10, 29, 8, 10);

/** The sloop at (x, y) on the night of the new moon, and the lugger at (lx, ly). */
function night(at: { x: number; y: number; lx: number; ly: number; preset?: string; close?: false }): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: at.preset ?? "bare poles", heading: 200, speedKn: 0, wind: { from: 200, kn: 9 }, seed: 1,
    weatherliness: F5_WEATHERLINESS, origin: FIXTURE_ORIGIN, coast: fixtureBay(), t: 11 * 3600, epoch: EPOCH, waveHeight: 0.3,
  });
  ours(w).ship.x = at.x;
  ours(w).ship.y = at.y;
  ours(w).lights = "darkened";
  addVessel(w, { id: "patrol", cls: LUGGER, name: "Courlis", preset: "reefed lugs", heading: 90, speedKn: 4, x: at.lx, y: at.ly, weatherliness: F5_WEATHERLINESS });
  if (at.close !== false) w.closeSight = true;
  return w;
}

/** The furthest the lugger, `bearing` degrees from the sloop, sees her hull (m, to 10). */
function seenAt(x: number, y: number, bearing: number, preset = "bare poles"): number {
  const w = night({ x, y, lx: 0, ly: 0, preset }), v = w.ships[1]!, b = (bearing * Math.PI) / 180;
  let far = 0;
  for (let d = 50; d <= 2000; d += 10) {
    v.ship.x = x + d * Math.sin(b);
    v.ship.y = y + d * Math.cos(b);
    if (seeing(w, v, "deck", vesselTarget(ours(w))).hull > 0) far = d;
  }
  return far;
}

describe("close sight by night", () => {
  it("is asked for by the level: without it a dark ship is seen at the night's range whatever is behind her", () => {
    const w = night({ x: 0, y: 1500, lx: 0, ly: 2500, close: false });
    expect(seeing(w, w.ships[1]!, "deck", vesselTarget(ours(w))).hull).toBeGreaterThan(0);
  });
  it("a ship under bare poles with the land close behind her is lost within three cables, and with the open sea behind her is not", () => {
    const inshore = seenAt(0, 700, 0), offshore = seenAt(0, 700, 180);
    expect(inshore).toBeGreaterThan(150);
    expect(inshore).toBeLessThan(550);
    expect(offshore).toBeGreaterThan(inshore * 1.5);
  });
  it("her sails set show her further than her bare poles", () => {
    expect(seenAt(0, 700, 0, "plain sail")).toBeGreaterThan(1.4 * seenAt(0, 700, 0));
  });
  it("a light behind the point is shut in by the land, and in the open is not", () => {
    const w = night({ x: 0, y: 1500, lx: 0, ly: 1500 });
    w.t = 14 * 3600; // ten at night, the tide well down: at high water the points stand hardly out of the water
    // From the water's edge in the cove to a lantern off the west shore: the west point lies between.
    expect(landShuts(w, { x: 0, y: -230, eye: 2 }, { x: -3000, y: 700, height: 2.4 })).toBe(true);
    expect(landShuts(w, { x: 0, y: -230, eye: 2 }, { x: 0, y: 1200, height: 6 })).toBe(false);
    const beach = { x: 0, y: -230, eye: 2 }, lugger = w.ships[1]!;
    lugger.ship.x = -3000; lugger.ship.y = 700;
    expect(seeingFrom(w, beach, vesselTarget(lugger)).light).toBe(0);
    lugger.ship.x = 0; lugger.ship.y = 1500;
    expect(seeingFrom(w, beach, vesselTarget(lugger)).light).toBeGreaterThan(0);
  });
});
