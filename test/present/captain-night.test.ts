/**
 * The captain's view at night (night-and-boats.md, model 10): the captain's frame carries the sky and the lights
 * the deck sees, in a level on a real date, and nothing new elsewhere.
 */
import { describe, expect, it } from "vitest";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { addVessel, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { lanternLit } from "../../src/orders/lanterns.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

const runTo = (w: World, hour: number) => { while (w.t < (hour - 8) * 3600) stepWorld(w); };

describe("the captain's frame at night", () => {
  it("has no sky and no lights in a level with no date", () => {
    const f = captainFrame(demo(1));
    expect(f).not.toHaveProperty("sky");
    expect(f).not.toHaveProperty("lights");
  });

  it("carries the sky: the sun up at four, down and the moon dark at nine", () => {
    const w = landingLevel(1);
    expect(captainFrame(w).sky!.sun.altitude).toBeGreaterThan(0);
    runTo(w, 21);
    const sky = captainFrame(w).sky!;
    expect(sky.sun.altitude).toBeLessThan(-18);
    expect(sky.lux).toBeLessThan(0.01);
    expect(sky.moon.lit).toBeLessThan(0.05);
  });

  it("shows a ship's lights a mile off in the dark as a point, and none by day or once she is darkened", () => {
    const w = landingLevel(1);
    const me = ours(w).ship;
    const her = addVessel(w, { id: "brig", cls: ALBATROSS, name: "Brig", preset: "topsails", heading: 90, speedKn: 0, x: me.x + 1852, y: me.y, weatherliness: 0.5 } as never);
    expect(captainFrame(w).lights).toBeUndefined();
    runTo(w, 21);
    her.ship.x = ours(w).ship.x + 1852; her.ship.y = ours(w).ship.y;
    const l = captainFrame(w).lights!.find((x) => x.kind === "ship")!;
    expect(l.dx).toBeCloseTo(1852, -1);
    expect(l.clarity).toBeGreaterThan(0);
    her.lights = "darkened";
    expect(captainFrame(w).lights?.some((x) => x.kind === "ship") ?? false).toBe(false);
  });

  it("shows the lantern ashore while it flashes, within its range", () => {
    const w = landingLevel(1);
    runTo(w, 20);
    ours(w).ship.y = 1852; // a mile off the cove
    while (!lanternLit(w.lanterns![0]!, w.t)) stepWorld(w);
    ours(w).ship.y = 1852;
    const l = captainFrame(w).lights!.find((x) => x.kind === "lantern")!;
    expect(l.height).toBe(12);
    expect(l.dy).toBeLessThan(-2000);
  });
});
