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
import { BOTTOMS, depthAt, type Coast } from "../../src/coast/coast.ts";
import { letGo, tackleOf } from "../../src/orders/anchors.ts";
import { issueOrder } from "../../src/orders/orders.ts";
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

/**
 * A channel 300 m wide running east and west between two reefs of rock that dry a metre, each edged by a ledge with
 * 0.3 m over it, in deep water: the ship to
 * windward at its western end, the wind west. The straight line between them is clear; a boat beating up it tacks
 * onto the reefs (4b, raid-night seed 1: the cutter tacked off the clear line onto the rock west of the cape).
 */
function reefChannel(): Coast {
  const c = testCoast();
  for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
    const x = c.x0 + (i + 0.5) * c.cell, y = c.y0 + (j + 0.5) * c.cell, k = j * c.cols + i;
    const reef = Math.abs(y) > 150 && Math.abs(y) < 450 && x > -350 && x < 750, ledge = reef && Math.abs(y) < 200;
    c.depth[k] = ledge ? 3 : reef ? -10 : 200;
    c.bottom[k] = BOTTOMS.indexOf(reef ? "rock" : "sand");
  }
  c.dangers = [];
  return c;
}

/** The frigate at the windward end of the channel under bare poles, her cutter recalled from its leeward end. */
function cutterToLeeward(at = { x: 850, y: 0, heading: 270 }): World {
  const w = createWorld({
    cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 0, speedKn: 0, wind: { from: 270, kn: 8.5 }, seed: 1,
    weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: reefChannel(),
  });
  Object.assign(ours(w).ship, { x: -900, y: 0 });
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
  Object.assign(ours(w).ship, { x: -900, y: 0, u: 0, v: 0, r: 0 });
  ours(w).boatRope = null;
  Object.assign(boatVessel(w)!.ship, { ...at, u: 0, v: 0, r: 0 });
  obeyRecall(w, boatVessel(w)!, officerOf(w)!, null);
  return w;
}

/** Runs until she is home or the time is up: whether she came home, the least water under her, and if she touched. */
function homeward(w: World, seconds: number): { home: boolean; least: number; touched: boolean } {
  const boat = boatVessel(w)!;
  let least = Infinity, home = false, touched = false;
  for (let i = 0; i < seconds * 2 && !home; i++) {
    const ev = stepWorld(w);
    const b = boatVessel(w);
    if (b) { least = Math.min(least, depthAt(w, b.ship)); touched ||= !!b.ship.aground; }
    home = ev.some((e) => e.type === "BoatAlongside" || e.type === "BoatHoistedIn") || !officerOf(w);
  }
  void boat;
  return { home, least, touched };
}

describe("beating home on a coast (NB20, 4b's raid-night)", () => {
  it("the straight line up the channel is clear, and the reefs either side are dry", () => {
    const w = cutterToLeeward();
    expect(depthAt(w, { x: 0, y: 300 })).toBeLessThan(0);
    expect(depthAt(w, { x: 0, y: 0 })).toBeGreaterThan(15);
  });

  it("with the ship to windward and rock near the tack she would sail, she pulls up the clear water and comes alongside", () => {
    const w = cutterToLeeward();
    const run = homeward(w, 3 * 3600);
    expect(run.touched).toBe(false);
    expect(run.home).toBe(true);
  }, 600_000);

  it("touching, and short of a little water, her people shove her off into deeper water", () => {
    const w = cutterToLeeward({ x: 0, y: 175, heading: 0 });
    const boat = boatVessel(w)!;
    for (let i = 0; i < 20 && !boat.ship.aground; i++) stepWorld(w);
    expect(boat.ship.aground?.lacking).toBeLessThan(0.5);
    for (let i = 0; i < 2 * 300 && boat.ship.aground; i++) stepWorld(w);
    expect(boat.ship.aground ?? null).toBeNull();
    expect(officerOf(w)?.wrecked).toBeUndefined();
  }, 600_000);
});

describe("held aground, and coming back to a ship at anchor (NB21, 4b's raid-night anchored)", () => {
  /** The reef channel with its southern reef made a bar of sand drying a metre right across, the cutter put on it. */
  function onTheBar(): World {
    const w = cutterToLeeward({ x: 0, y: 0, heading: 270 });
    const c = w.coast!;
    for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
      const x = c.x0 + (i + 0.5) * c.cell, y = c.y0 + (j + 0.5) * c.cell, k = j * c.cols + i;
      if (Math.abs(x) < 150 && Math.abs(y) < 300) { c.depth[k] = -1; c.bottom[k] = BOTTOMS.indexOf("sand"); }
    }
    for (let i = 0; i < 4; i++) stepWorld(w);
    return w;
  }

  it("held more than half a metre short, she lies where she is until the water rises", () => {
    const w = onTheBar(), boat = boatVessel(w)!;
    expect(boat.ship.aground?.lacking).toBeGreaterThan(0.5);
    const at = { x: boat.ship.x, y: boat.ship.y };
    for (let i = 0; i < 2 * 60; i++) stepWorld(w);
    expect(Math.hypot(boat.ship.x - at.x, boat.ship.y - at.y)).toBeLessThan(1);
  });

  it("held there, a game minute costs no more than one with her afloat: she does not look for a way home each step", () => {
    const timed = (w: World) => { const t0 = performance.now(); for (let i = 0; i < 2 * 60; i++) stepWorld(w); return performance.now() - t0; };
    const afloat = cutterToLeeward({ x: 600, y: 0, heading: 270 });
    timed(afloat);
    const free = timed(afloat), held = timed(onTheBar());
    expect(held).toBeLessThan(3 * free + 100);
  });

  it("with the ship riding to her anchor, neither officer offers to heave to or take the way off her for the boat coming back", () => {
    const w = cutterToLeeward({ x: 600, y: 0, heading: 270 }), me = ours(w);
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    tackleOf(me)[0]!.bent = true;
    expect(letGo(w, me, tackleOf(me)[0]!.id, 300).ok).toBe(true);
    const said: string[] = [];
    for (let i = 0; i < 2 * 600 && officerOf(w); i++) said.push(...stepWorld(w).map((e) => String(e.data?.kind)));
    expect(said).not.toContain("boat-coming-back");
    expect(said).not.toContain("way-on-for-boat");
  });
});

describe("coming back to a ship riding head to wind (T141: the landing's 28th, played from the anchor)", () => {
  /** Open water ten fathoms and more deep, a fresh breeze from the west, the frigate riding to her anchor, her cutter recalled `to` leeward of her. */
  function toTheRidingShip(seed: number, to: { x: number; y: number }): World {
    const c = testCoast();
    c.depth.fill(200);
    c.dangers = [];
    const w = createWorld({
      cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 270, speedKn: 0, wind: { from: 270, kn: 16 }, seed,
      weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: c,
    });
    const me = ours(w);
    Object.assign(me.ship, { x: 0, y: 0, u: 0, v: 0, r: 0 });
    tackleOf(me)[0]!.bent = true;
    if (!letGo(w, me, tackleOf(me)[0]!.id, 200).ok) throw new Error("the anchor would not let go");
    for (let i = 0; i < 2 * 600; i++) stepWorld(w); // she brings up and lies head to wind
    if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
    sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
    if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
    me.boatRope = null; // cast off
    Object.assign(boatVessel(w)!.ship, { x: me.ship.x + to.x, y: me.ship.y + to.y, heading: 0, u: 0, v: 0, r: 0 });
    obeyRecall(w, boatVessel(w)!, officerOf(w)!, null);
    return w;
  }

  it.each([[1, 400, 0], [2, 400, 150], [3, 300, -150]])("dead to leeward of her, she pulls the last of it and is alongside within a quarter of an hour (seed %i)", (seed, x, y) => {
    const w = toTheRidingShip(seed, { x, y });
    expect(homeward(w, 900).home).toBe(true);
    expect(ours(w).boats.boats[boatVessel(w)!.id]?.stage).toBe("afloat");
  }, 600_000);

  it.each([[1, 2750, 0], [2, 2700, -600]])("a mile and a half to leeward, as far as she is pulled in to a landing, she is pulled home (about an hour and a half dead to windward in force 4; under sail, not in three) (seed %i)", (seed, x, y) => {
    expect(homeward(toTheRidingShip(seed, { x, y }), 2 * 3600).home).toBe(true);
  }, 600_000);

  // T180: beating up, she crosses the line of the ship's keel on every board, and was told each time to bear away as if
  // she were close under her stern: three hours and no nearer.
  it.each([[2, 5600, 0], [3, 5600, 0]])("from further than she is pulled, she beats up under her lugs: more than half a mile nearer in forty minutes (seed %i)", (seed, x, y) => {
    const w = toTheRidingShip(seed, { x, y }), off = () => Math.hypot(boatVessel(w)!.ship.x - ours(w).ship.x, boatVessel(w)!.ship.y - ours(w).ship.y);
    const from = off();
    homeward(w, 2400);
    expect(officerOf(w)!.oars ?? false).toBe(false);
    expect(from - off()).toBeGreaterThan(926);
  }, 600_000);

  it("and is home within two hours and a half, pulling the last two miles", () => {
    expect(homeward(toTheRidingShip(1, { x: 4260, y: 0 }), 2.5 * 3600).home).toBe(true);
  }, 600_000);
});

describe("coming back round the ground to a ship riding to her anchor (T218: the pickup's cutter lost on the rocks)", () => {
  // Her sails struck to pull home, a reef in the way, the end of it well off the wind, and open water on both tacks: nobody pulled, no sail was set, and the ebb took her.
  it("she is pulled round a reef lying between, and is home within two hours", () => {
    const c = testCoast();
    for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
      const x = c.x0 + (i + 0.5) * c.cell, y = c.y0 + (j + 0.5) * c.cell;
      c.depth[j * c.cols + i] = Math.abs(x) < 150 && Math.abs(y) < 900 ? -20 : 200;
    }
    c.dangers = [];
    const w = createWorld({
      cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 90, speedKn: 0, wind: { from: 90, kn: 8 }, seed: 1,
      weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: c,
    });
    const me = ours(w);
    Object.assign(me.ship, { x: 900, y: 0, u: 0, v: 0, r: 0 });
    tackleOf(me)[0]!.bent = true;
    if (!letGo(w, me, tackleOf(me)[0]!.id, 200).ok) throw new Error("the anchor would not let go");
    for (let i = 0; i < 2 * 600; i++) stepWorld(w);
    if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
    sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
    if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
    me.boatRope = null; // cast off
    const boat = boatVessel(w)!;
    Object.assign(boat.ship, { x: 250, y: 0, heading: 90, u: 0, v: 0, r: 0 });
    obeyRecall(w, boat, officerOf(w)!, null);
    for (let i = 0; i < 2 * 60; i++) stepWorld(w); // under oars already, for the ship to windward
    expect(officerOf(w)!.oars).toBe(true);
    Object.assign(boat.ship, { x: -700, y: 0, heading: 90, u: 0, v: 0, r: 0 });
    expect(homeward(w, 2 * 3600).home).toBe(true);
  }, 600_000);
});

describe("no way round to be found (mission 2's agent UAT, 2026-12-18)", () => {
  /** The cape made a wall of rock right across the bay: there is no way round it. */
  function walledOff(): World {
    const w = cutterBehindTheCape(), c = w.coast!;
    for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
      const x = c.x0 + (i + 0.5) * c.cell;
      if (Math.abs(x) < 100) c.depth[j * c.cols + i] = -20;
    }
    return w;
  }

  it("she goes straight, and looks again for a way round only as often as with one laid, not every step", () => {
    const w = walledOff(), boat = boatVessel(w)!, o = officerOf(w)!;
    obeyRecall(w, boat, o, null);
    for (let i = 0; i < 2 * 120 && !o.round; i++) stepWorld(w);
    expect(o.round?.points).toEqual([]);
    const looked = o.round!.looked;
    for (let i = 0; i < 2 * 10; i++) stepWorld(w);
    expect(o.round!.looked).toBe(looked);
    for (let i = 0; i < 2 * 10; i++) stepWorld(w);
    expect(o.round!.looked).toBeGreaterThan(looked);
  });
});
