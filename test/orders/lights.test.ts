/**
 * Lights (docs/design/night-and-boats.md, models 3 and 4): a ship's lights are seen far off in the dark, a ship
 * darkened shows none, a light shows nothing of the ship behind it, and lights are not seen by day.
 */
import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";
import { canMakeOut } from "../../src/orders/stages.ts";
import { clarity, LANTERN_RANGE, seeing, showsLights, vesselTarget } from "../../src/orders/clarity.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const miles = (n: number) => n * NAUTICAL_MILE;
const ERQUY = { lat: 48.636, lon: -2.47 };
const HOUR = 3600;

/** Our frigate hove to off Erquy on the night of the new moon, 29 November 1796, the ship's clock at `hour`. */
function darkNight(hour = 22): World {
  const w = frigateAtSea({ speedKn: 0, preset: "bare poles", windKn: 8 });
  w.origin = { ...ERQUY };
  w.epoch = Date.UTC(1796, 10, 29, 8, 10);
  w.t = (hour - 8) * HOUR;
  return w;
}

function frigateNorth(w: World, nm: number) {
  const me = ours(w).ship;
  return addVessel(w, { id: "circe", cls: APOLLO, name: "Circe", preset: "plain sail", heading: 270, speedKn: 0, x: me.x, y: me.y + miles(nm), weatherliness: F5_WEATHERLINESS });
}

describe("lights in the dark", () => {
  it("a ship shows her lights unless darkened; a boat shows none", () => {
    const w = darkNight();
    const v = frigateNorth(w, 2);
    expect(showsLights(v)).toBe(true);
    v.lights = "darkened";
    expect(showsLights(v)).toBe(false);
    expect(LANTERN_RANGE).toBeCloseTo(miles(2.5), 0);
  });

  it("her lights are seen two miles off on a dark night, though she is not", () => {
    const w = darkNight();
    const v = frigateNorth(w, 2);
    const s = seeing(w, ours(w), "deck", vesselTarget(v));
    expect(s.light).toBeGreaterThan(0);
    expect(s.clarity).toBeGreaterThan(0);
    expect(s.air).toBe(0);
  });

  it("darkened, she is not seen at all", () => {
    const w = darkNight();
    const v = frigateNorth(w, 2);
    v.lights = "darkened";
    expect(clarity(w, ours(w), "deck", vesselTarget(v))).toBe(0);
  });

  it("her lights are lost beyond two and a half miles", () => {
    const w = darkNight();
    const v = frigateNorth(w, 2.7);
    expect(seeing(w, ours(w), "deck", vesselTarget(v)).light).toBe(0);
  });

  it("lights count for nothing by day", () => {
    const w = darkNight(12);
    const v = frigateNorth(w, 4.2);
    expect(seeing(w, ours(w), "deck", vesselTarget(v)).light).toBe(0);
    expect(clarity(w, ours(w), "deck", vesselTarget(v))).toBe(0);
  });

  it("a light shows nothing of the ship behind it: neither her rig nor her colours", () => {
    const w = darkNight();
    const v = frigateNorth(w, 1);
    v.ship.heading = 0;
    expect(canMakeOut(w, ours(w), "deck", v, "rig")).toBe(false);
  });

  it("the watch reports a light, not a sail", () => {
    const w = darkNight();
    sail(w, 30);
    frigateNorth(w, 2);
    const seen = sail(w, 600).filter((e) => e.type === "Sighted");
    expect(seen).toHaveLength(1);
    expect(describeEvent(seen[0]!, w)).toMatch(/^(Officer of the watch: A light, sir, |Lookout: Deck there! A light, )/);
  });
});

describe("darken ship and show lights (night-and-boats.md, model 4)", () => {
  it("darken ship puts our lights out, and the first lieutenant says so", () => {
    const w = darkNight();
    expect(carryOutDeck(w, { kind: "lights", on: false })).toEqual(["First lieutenant: Darken ship, aye aye, sir: every light out, and the binnacle screened."]);
    expect(showsLights(ours(w))).toBe(false);
    expect(carryOutDeck(w, { kind: "lights", on: false })).toEqual(["First lieutenant: The ship is darkened, sir."]);
  });

  it("show lights lights them again", () => {
    const w = darkNight();
    expect(carryOutDeck(w, { kind: "lights", on: true })).toEqual(["First lieutenant: Our lights are showing, sir."]);
    carryOutDeck(w, { kind: "lights", on: false });
    expect(carryOutDeck(w, { kind: "lights", on: true })).toEqual(["First lieutenant: Show lights, aye aye, sir."]);
    expect(showsLights(ours(w))).toBe(true);
  });

  it("another ship's watch sees our lights, and does not see us darkened", () => {
    const w = darkNight();
    const v = frigateNorth(w, 2);
    const us = vesselTarget(ours(w));
    expect(clarity(w, v, "deck", us)).toBeGreaterThan(0);
    carryOutDeck(w, { kind: "lights", on: false });
    expect(clarity(w, v, "deck", vesselTarget(ours(w)))).toBe(0);
  });
});
