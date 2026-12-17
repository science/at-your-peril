/**
 * A boat coming back to the ship on a coast goes round the ground between them, not over it (night-and-boats.md,
 * NB14; T89 item 6, from T90's UAT: the raid's cutter, returning, steered straight for the drifted ship and bilged
 * on the Cap d'Erquy).
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { awayBoat, obeyRecall, officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { depthAt, type Coast } from "../../src/coast/coast.ts";
import { F5_WEATHERLINESS, sail } from "./support.ts";
import { TEST_ORIGIN, testCoast } from "../coast/support.ts";

/** The test bay with a cape of rock drying two metres, 200 m wide, running north from the shore to y = 600. */
function capeBay(): Coast {
  const c = testCoast();
  for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
    const x = c.x0 + (i + 0.5) * c.cell, y = c.y0 + (j + 0.5) * c.cell;
    if (Math.abs(x) < 100 && y < 600) c.depth[j * c.cols + i] = -20;
  }
  return c;
}

/**
 * The frigate under bare poles east of the cape, the wind off the land from the south, her cutter away and put
 * west of it: the straight line between them crosses the cape.
 */
function cutterBehindTheCape(): World {
  const w = createWorld({
    cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 90, speedKn: 0, wind: { from: 180, kn: 8.5 }, seed: 1,
    weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: capeBay(),
  });
  Object.assign(ours(w).ship, { x: 450, y: 250 });
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
  Object.assign(ours(w).ship, { x: 450, y: 250, u: 0, v: 0, r: 0 });
  ours(w).boatRope = null; // cast off
  Object.assign(boatVessel(w)!.ship, { x: -450, y: 250, heading: 0, u: 0, v: 0, r: 0 });
  return w;
}

describe("the way home on a coast (NB14)", () => {
  it("the straight line from the cutter to the ship crosses dry rock", () => {
    const w = cutterBehindTheCape();
    expect(depthAt(w, { x: 0, y: 250 })).toBeLessThan(0);
  });

  it("recalled behind a cape, she goes round it and comes alongside, never in less water than she draws", () => {
    const w = cutterBehindTheCape();
    const boat = boatVessel(w)!;
    obeyRecall(w, boat, officerOf(w)!, null);
    let least = Infinity, home = false;
    for (let i = 0; i < 2 * 3600 && !home; i++) {
      const ev = stepWorld(w);
      const b = boatVessel(w);
      if (b) least = Math.min(least, depthAt(w, b.ship));
      home = ev.some((e) => e.type === "BoatAlongside" || e.type === "BoatHoistedIn") || !officerOf(w);
    }
    expect(home).toBe(true);
    expect(boat.ship.aground ?? null).toBeNull();
    expect(least).toBeGreaterThan(boat.cls.hull.draught);
  }, 600_000);
});
