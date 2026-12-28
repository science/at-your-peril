/**
 * A boat sent in to a beach with rocks between it and the ship (T242, P7): at low water on the 29th, off the Cap d'Erquy, no straight way in to the strand was
 * clear, and she pulled over the rocks three miles short of it, took the ground there, and had landed the party, as the game had it; they stood on the strand
 * with no boat, and were lost.
 */
import { describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { obeyRecall, type BoatOfficer } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { errandBoat, partyOf, placeOf } from "../../src/orders/landing.ts";
import { beginRaid, RAIDERS } from "../../src/orders/raid-ashore.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

/** The sloop where a captain who does as he is told lies that afternoon, a gentle breeze from the west, her cutter alongside. */
function offTheCape(at: { x: number; y: number }, t = 22_900): World {
  const w = raidLevel(1, { day: 1, first: 29, orders: "service", wind: { from: 270, kn: 9 }, waveHeight: 0.37 });
  w.t = t; w.officers.enabled = false;
  const me = ours(w);
  const lie = () => Object.assign(me.ship, { ...at, u: 0, v: 0, r: 0 });
  lie();
  if (!hoistOut(w).ok) throw new Error("no boat");
  for (let i = 0; i < 2400 && !stepWorld(w).some((e) => e.type === "BoatHoistedOut"); i++) lie();
  return w;
}

describe("a boat sent in with rocks between her and the beach", () => {
  it.each([["before her", { x: 11_217, y: -878 }, 22_900], ["close under her as she puts off", { x: 11_062, y: -1_453 }, 22_900], ["on every side of her", { x: 11_965, y: -1_301 }, 21_800]])("with the rocks %s, lands the party on the beach she was sent to, and not on them", (_, at, t) => {
    const w = offTheCape(at, t), me = ours(w), strand = placeOf(w, "strand")!;
    expect(beginRaid(w, { battery: w.raidLevel!.battery, leader: "first-lieutenant", men: 28, marines: 12, boats: ["first-cutter"], place: "strand", work: "spike" })).toBeTruthy();
    const off = (p: { x: number; y: number }) => Math.hypot(p.x - strand.x, p.y - strand.y);
    for (let i = 0; i < 3 * 7200 && partyOf(w, RAIDERS)!.where !== "ashore"; i++) {
      Object.assign(me.ship, { ...at, u: 0, v: 0, r: 0 });
      stepWorld(w);
    }
    expect(partyOf(w, RAIDERS)!.where).toBe("ashore");
    expect(off(errandBoat(w)!.ship)).toBeLessThan(1500);
  });

  it("touching a rock on the way, she gets off it and goes on: ground away from the beach is no beach", () => {
    const at = { x: 11_062, y: -1_453 }, w = offTheCape(at), me = ours(w), strand = placeOf(w, "strand")!;
    beginRaid(w, { battery: w.raidLevel!.battery, leader: "first-lieutenant", men: 28, marines: 12, boats: ["first-cutter"], place: "strand", work: "spike" });
    const boat = () => errandBoat(w)!, stage = () => (boat().officer as BoatOfficer).landing?.stage;
    let set = false;
    for (let i = 0; i < 3 * 7200 && partyOf(w, RAIDERS)!.where !== "ashore"; i++) {
      Object.assign(me.ship, { ...at, u: 0, v: 0, r: 0 });
      if (!set && stage() === "pulling") { set = true; Object.assign(boat().ship, { x: 11_114.4, y: -1_647.1 }); }
      stepWorld(w);
    }
    expect(set).toBe(true);
    expect(partyOf(w, RAIDERS)!.where).toBe("ashore");
    expect(Math.hypot(boat().ship.x - strand.x, boat().ship.y - strand.y)).toBeLessThan(1500);
  });

  it("coming back, in too little water to find a way round from, she pulls to deeper water first, and does not go on and off the sand all night", () => {
    // Where the cutter lay from seven in the evening until midnight, on the edge of the flat as the tide left it.
    const at = { x: 10_610, y: -4_426 }, w = offTheCape(at, 38_600), me = ours(w);
    beginRaid(w, { battery: w.raidLevel!.battery, leader: "first-lieutenant", men: 28, marines: 12, boats: ["first-cutter"], place: "strand", work: "spike" });
    const boat = errandBoat(w)!, o = boat.officer as BoatOfficer;
    delete o.landing; o.oars = false;
    Object.assign(boat.ship, { x: 12_335, y: -6_879, u: 0, v: 0, r: 0 });
    me.boatRope = null;
    obeyRecall(w, boat, o, null);
    let aboard = false;
    for (let i = 0; i < 2 * 7200 && !aboard; i++) {
      Object.assign(me.ship, { ...at, u: 0, v: 0, r: 0 });
      stepWorld(w);
      aboard = me.boatRope !== null || Math.hypot(boat.ship.x - at.x, boat.ship.y - at.y) < 300;
    }
    expect(aboard).toBe(true);
  });

  it("coming back under sail in the dark, she keeps room between her and the rocks, and is not set down on them", () => {
    // The wind west: the tack that clears the rocks by a dozen metres sets her down on them.
    const at = { x: 10_807, y: -2_901 }, w = offTheCape(at, 31_000), me = ours(w);
    beginRaid(w, { battery: w.raidLevel!.battery, leader: "first-lieutenant", men: 28, marines: 12, boats: ["first-cutter"], place: "strand", work: "spike" });
    const boat = errandBoat(w)!, o = boat.officer as BoatOfficer;
    delete o.landing; o.oars = false;
    Object.assign(boat.ship, { x: 12_300, y: -7_100, u: 0, v: 0, r: 0 });
    me.boatRope = null;
    obeyRecall(w, boat, o, null);
    let aboard = false;
    for (let i = 0; i < 2 * 7200 && !aboard && o.wrecked === undefined; i++) {
      Object.assign(me.ship, { ...at, u: 0, v: 0, r: 0 });
      stepWorld(w);
      aboard = me.boatRope !== null || Math.hypot(boat.ship.x - at.x, boat.ship.y - at.y) < 300;
    }
    expect(o.wrecked).toBeUndefined();
    expect(aboard).toBe(true);
  });
});
