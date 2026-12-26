/**
 * The night and the beach in the god view's frame (docs/design/night-and-boats.md, model 10; NB9): the light of
 * the sky as a band with the sun and the moon, the shore's lanterns, each vessel's lights, the water's edge and the
 * surf line at each landing place, the tide (in T74's `coast` field, its shape agreed), and a boat's errand.
 * Levels with no date and no coast carry none of it, so their frames are as they were.
 */
import { describe, expect, it } from "vitest";
import { snapshot } from "../../src/inspect/frame.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { lanternLit } from "../../src/orders/lanterns.ts";
import { sendToLand } from "../../src/orders/landing.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { keptWorld } from "../support/kept.ts";

const runTo = (w: World, hour: number) => { while (w.t < (hour - 8) * 3600) stepWorld(w); };

/** The landing's evening run once from four o'clock, each hour from the one before it, and each test given its own copy. */
const from = (w: World, hour: number) => { runTo(w, hour); return w; };
const six = keptWorld(() => from(landingLevel(1), 18)), eight = keptWorld(() => from(six(), 20)), nine = keptWorld(() => from(eight(), 21));

describe("the night in the god view's frame", () => {
  it("carries nothing new in a level with no date and no coast", () => {
    const f = snapshot(demo(1));
    expect(f).not.toHaveProperty("sky");
    expect(f).not.toHaveProperty("lanterns");
    expect(f).not.toHaveProperty("beaches");
    expect(f).not.toHaveProperty("coast");
    expect(f.ships[0]).not.toHaveProperty("lit");
  });

  it("gives the sky's band: day at four, dark at nine on the dark of the moon, with the sun and moon placed", () => {
    const day = snapshot(landingLevel(1)).sky!;
    expect(day.band).toBe("day");
    expect(day.sun.altitude).toBeGreaterThan(0);
    const night = snapshot(nine()).sky!;
    expect(night.band).toBe("dark");
    expect(night.lux).toBeLessThan(0.01);
    expect(night.moon.altitude).toBeLessThan(0);
    expect(night.moon.lit).toBeLessThan(0.05);
  });

  it("says whether each vessel shows her lights: shown at night until she is darkened", () => {
    expect(snapshot(landingLevel(1)).ships[0]!.lit).toBe(false); // by day nothing shows
    const w = six();
    expect(snapshot(w).ships[0]!.lit).toBe(true);
    ours(w).lights = "darkened";
    expect(snapshot(w).ships[0]!.lit).toBe(false);
  });

  it("puts the shore's lantern where it is, lit while it flashes, and answered once answered", () => {
    const w = eight();
    while (!lanternLit(w.lanterns![0]!, w.t)) stepWorld(w);
    const l = snapshot(w).lanterns![0]!;
    expect(l).toMatchObject({ id: "friends", x: 0, y: -700, lit: true, answered: false });
  });

  it("draws the water's edge and the surf line across the cove's beach, and the tide in coast.tide", () => {
    const w = landingLevel(1);
    w.sea.waveHeight = 1;
    const f = snapshot(w);
    const b = f.beaches!.find((x) => x.id === "cove")!;
    expect(b.edge.length).toBeGreaterThan(5);
    expect(b.surf!.length).toBeGreaterThan(5);
    // The surf breaks to seaward (north) of the water's edge, on the same lines across the beach.
    const mid = (ps: { y: number }[]) => ps[Math.floor(ps.length / 2)]!.y;
    expect(mid(b.surf!)).toBeGreaterThan(mid(b.edge));
    expect(f.coast!.tide.height).toBeGreaterThan(0);
    expect(typeof f.coast!.tide.rising).toBe("boolean");
  });

  it("names a boat's errand and its stage while she is on it", () => {
    const w = landingLevel(1);
    expect(hoistOut(w).ok).toBe(true);
    for (let i = 0; i < 3600 && !stepWorld(w).some((e) => e.type === "BoatHoistedOut"); i++);
    const boat = w.ships.find((v) => v !== ours(w))!;
    expect(sendToLand(w, "land", boat.id, "passengers", "cove")).toMatchObject({ ok: true });
    stepWorld(w);
    const bf = snapshot(w).ships.find((s) => s.id === boat.id)!;
    expect(bf.errand).toMatchObject({ how: "land", place: "the cove", party: "the passengers" });
    expect(["embarking", "clearing", "pulling"]).toContain(bf.errand!.stage);
  });
});
