import { describe, expect, it } from "vitest";
import { landAt } from "../../src/coast/channel-land.ts";
import type { Sailing } from "../../src/core/passage.ts";
import { between, carryOut, overLand, portAt, toLondon, WEEK, windAt, type Blow } from "../../src/exercise/news-road.ts";
import { FIGHT } from "../../src/exercise/news.ts";

const BRIG: Sailing = { lies: 67.5, made: 71.3, speeds: [[67.5, 6.7], [90, 9.1], [112.5, 9.5], [135, 9.2], [180, 7.5]] };
const sails = () => BRIG;
const north: Blow[] = [{ at: 0, from: 0, kn: 16 }];
const PLYMOUTH = { lat: 50.33, lon: -4.15 }, GOREY = { lat: 49.19, lon: -2.0 };

describe("a passage carried out by the hour", () => {
  it("is as long as the boards of it in a steady wind, straight to windward", () => {
    const to = { lat: FIGHT.lat + 1, lon: FIGHT.lon }, r = carryOut(sails, FIGHT, [to], 0, north);
    expect(r.miles).toBeCloseTo(60 / Math.cos((71.3 * Math.PI) / 180), 0);
    expect(r.arrives).toBeCloseTo(r.miles / 6.7, 1);
    expect(between(r.at, to).miles).toBeLessThan(0.01);
    expect(r.about).toBeGreaterThan(0);
  });

  it("is sailed on one tack where she can lie it", () => {
    const r = carryOut(sails, FIGHT, [GOREY], 11, north);
    expect(r.about).toBe(0);
    expect(r.arrives - 11).toBeGreaterThan(21);
    expect(r.arrives - 11).toBeLessThan(26);
  });

  it("goes by the wind of each hour, and tells of it when it changes", () => {
    const r = carryOut(sails, FIGHT, [PLYMOUTH], 11, [...north, { at: 30, from: 225, kn: 18 }]);
    expect(r.log.some((l) => l.what === "wind" && l.wind.from === 225)).toBe(true);
    expect(r.arrives).toBeLessThan(carryOut(sails, FIGHT, [PLYMOUTH], 11, north).arrives - 10);
    expect(r.log.some((l) => l.what === "noon" && l.t === 12)).toBe(true);
  });

  it("never runs over the land as she beats", () => {
    const r = carryOut(sails, GOREY, [{ lat: 49.3, lon: -2.4 }, PLYMOUTH], 40, north);
    for (const p of r.track.slice(1)) expect(landAt(p)).toBeNull();
  });
});

describe("where a passage goes", () => {
  it("says what land a line runs over, and lets one pass that runs clear", () => {
    expect(overLand([FIGHT, { lat: 50.33, lon: -4.15 }])).toBeNull();
    expect(overLand([FIGHT, GOREY])).toBeNull();
    expect(overLand([{ lat: 48.0, lon: -5.5 }, GOREY])).toBe("the coast of France");
  });
  it("knows the ports", () => {
    expect(portAt({ lat: 50.365, lon: -4.14 })?.id).toBe("plymouth");
    expect(portAt({ lat: 49.18, lon: -2.115 })?.id).toBe("jersey");
    expect(portAt({ lat: 50.79, lon: -1.11 })?.id).toBe("portsmouth");
    expect(portAt(FIGHT)).toBeNull();
  });
});

describe("from the port to London", () => {
  it("is thirty hours by the road from Plymouth", () => expect(toLondon("plymouth", 50, () => true)).toEqual({ at: 80, by: "chaise" }));
  it("is a quarter of an hour by the telegraph, by daylight and in clear air", () => {
    expect(toLondon("portsmouth", 82, () => true)).toEqual({ at: 82.25, by: "telegraph" });
    expect(toLondon("portsmouth", 82, () => false)).toEqual({ at: 92, by: "chaise" });
  });
  it("waits for the light when that is sooner than a chaise by night", () => {
    expect(toLondon("portsmouth", 72 + 1, () => true)).toEqual({ at: 80.25, by: "telegraph" });
    expect(toLondon("portsmouth", 72 - 7, () => true)).toEqual({ at: 75, by: "chaise" });
  });
  it("is not to be had from an island", () => expect(toLondon("jersey", 50, () => true)).toBeNull());
});

describe("the week's wind", () => {
  it("is north for two days, and then the record's own", () => {
    for (let t = 8; t < 56; t += 4) expect(windAt(t, WEEK)).toMatchObject({ from: 0, kn: 16 });
    expect(windAt(80).from).toBe(225);
    expect(windAt(130).from).toBe(90);
  });
});
