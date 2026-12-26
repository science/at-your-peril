/**
 * The captain's view at night (night-and-boats.md, model 10): the captain's frame carries the sky and the lights
 * the deck sees, in a level on a real date, and nothing new elsewhere.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { addVessel, cloneWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { lanternLit } from "../../src/orders/lanterns.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";

const runTo = (w: World, hour: number) => { while (w.t < (hour - 8) * 3600) stepWorld(w); };

describe("the captain's frame at night", () => {
  // The landing's evening is run once from four o'clock, and each test goes on from its own copy of eight or of nine.
  let eight: World, nine: World;
  beforeAll(() => {
    const w = landingLevel(1);
    runTo(w, 20);
    eight = cloneWorld(w);
    runTo(w, 21);
    nine = w;
  });

  it("has no sky and no lights in a level with no date", () => {
    const f = captainFrame(demo(1));
    expect(f).not.toHaveProperty("sky");
    expect(f).not.toHaveProperty("lights");
  });

  it("carries the sky: the sun up at four, down and the moon dark at nine", () => {
    expect(captainFrame(landingLevel(1)).sky!.sun.altitude).toBeGreaterThan(0);
    const sky = captainFrame(nine).sky!;
    expect(sky.sun.altitude).toBeLessThan(-18);
    expect(sky.lux).toBeLessThan(0.01);
    expect(sky.moon.lit).toBeLessThan(0.05);
  });

  it("shows a ship's lights a mile off in the dark as a point, and none by day or once she is darkened", () => {
    const brig = (w: World) => addVessel(w, { id: "brig", cls: ALBATROSS, name: "Brig", preset: "topsails", heading: 90, speedKn: 0, x: ours(w).ship.x + 1852, y: ours(w).ship.y, weatherliness: 0.5 } as never);
    const day = landingLevel(1);
    brig(day);
    expect(captainFrame(day).lights).toBeUndefined();
    const w = cloneWorld(nine), her = brig(w);
    stepWorld(w);
    her.ship.x = ours(w).ship.x + 1852; her.ship.y = ours(w).ship.y;
    const l = captainFrame(w).lights!.find((x) => x.kind === "ship")!;
    expect(l.dx).toBeCloseTo(1852, -1);
    expect(l.clarity).toBeGreaterThan(0);
    her.lights = "darkened";
    expect(captainFrame(w).lights?.some((x) => x.kind === "ship") ?? false).toBe(false);
  });

  it("names a ship's light by what the ship knows of her: by name when known, else 'a light' (the user's UAT, 2026-12-17)", () => {
    const w = cloneWorld(nine);
    const me = ours(w).ship;
    const her = addVessel(w, { id: "brig", cls: ALBATROSS, name: "Brig", preset: "topsails", heading: 90, speedKn: 0, x: me.x + 4000, y: me.y, weatherliness: 0.5 } as never);
    stepWorld(w);
    her.ship.x = ours(w).ship.x + 4000; her.ship.y = ours(w).ship.y;
    // A stranger, met in the dark: her light is all the deck has, and it is "a light".
    let l = captainFrame(w).lights!.find((x) => x.kind === "ship")!;
    expect(l.name).toBe("a light");
    expect(l).not.toHaveProperty("id");
    // Once the ship's book has her by name, her light is hers.
    const k = ours(w).known!.list.brig ?? (ours(w).known!.list.brig = { id: "brig", kind: "vessel", first: { t: w.t, by: "deck" }, last: { t: w.t, by: "deck", x: her.ship.x, y: her.ship.y, bearing: 90, range: 4000 }, deck: false, masthead: false, named: true });
    k.named = true;
    l = captainFrame(w).lights!.find((x) => x.kind === "ship")!;
    expect(l).toMatchObject({ id: "brig", name: "Brig" });
  });

  it("calls a stranger seen only by her light 'a light' on the picture, with her range as judged; by her hull, 'a strange sail'", () => {
    const w = cloneWorld(nine);
    const me = ours(w).ship;
    const her = addVessel(w, { id: "brig", cls: ALBATROSS, name: "Brig", preset: "topsails", heading: 90, speedKn: 0, x: me.x + 4000, y: me.y, weatherliness: 0.5 } as never);
    const t = captainFrame(w).things.find((x) => x.id === "brig")!;
    expect(t.name).toBe("a light");
    expect(t.range).not.toBeUndefined();
    her.ship.x = ours(w).ship.x + 150;
    expect(captainFrame(w).things.find((x) => x.id === "brig")!.name).toBe("a strange sail");
  });

  it("names the friends' light once our watch has counted its flashes, and not before", () => {
    const w = cloneWorld(eight);
    const lie = () => { ours(w).ship.x = 0; ours(w).ship.y = 1852; }; // where the stream has not carried her (T224)
    lie();
    while (!lanternLit(w.lanterns![0]!, w.t)) stepWorld(w);
    lie();
    const lantern = w.lanterns![0]!;
    delete lantern.watch;
    expect(captainFrame(w).lights!.find((x) => x.kind === "lantern")!.name).toBe("a light");
    lantern.watch = { group: 0, seen: 3, lit: true, reported: lantern.flashes, told: true };
    expect(captainFrame(w).lights!.find((x) => x.kind === "lantern")).toMatchObject({ id: "friends", name: "the light on the shore" });
  });

  it("gives, on a coast, where the master reckons she is, for the charted shore to be laid off from; none on the open sea", () => {
    expect(captainFrame(demo(1))).not.toHaveProperty("reckoned");
    const w = landingLevel(1);
    stepWorld(w);
    w.reckoned!.x += 500; // his reckoning out by a quarter mile east: the charted shore moves with it
    const r = captainFrame(w).reckoned!, at = toLatLon(w.coast!.origin, reckonedOf(w));
    expect(r.lat).toBeCloseTo(at.lat, 4);
    expect(r.lon).toBeCloseTo(at.lon, 4);
  });

  it("shows the lantern ashore while it flashes, within its range", () => {
    const w = cloneWorld(eight);
    const lie = () => { ours(w).ship.x = 0; ours(w).ship.y = 1852; }; // a mile off the cove, where the stream has not carried her (T224)
    lie();
    while (!lanternLit(w.lanterns![0]!, w.t)) stepWorld(w);
    lie();
    const l = captainFrame(w).lights!.find((x) => x.kind === "lantern")!;
    expect(l.height).toBe(12);
    expect(l.dy).toBeLessThan(-2000);
  });
});
