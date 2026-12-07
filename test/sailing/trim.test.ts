import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { bestBrace, braceSide, cn } from "../../src/sailing/trim.ts";

const rig = APOLLO.rig;

describe("sail normal-force coefficient", () => {
  it("is odd in angle of attack and peaks well before 90°", () => {
    expect(cn(rig.cnSquare, 0)).toBe(0);
    expect(cn(rig.cnSquare, -27)).toBeCloseTo(-cn(rig.cnSquare, 27), 9);
    expect(cn(rig.cnSquare, 27)).toBeGreaterThan(cn(rig.cnSquare, 10));
  });
  it("treats wind from behind the chord like the same face pressed (mirror about 90°)", () => {
    expect(cn(rig.cnSquare, 150)).toBeCloseTo(cn(rig.cnSquare, 30), 9);
  });
});

describe("bracing for best drive", () => {
  it("squares the yards before the wind", () => {
    expect(bestBrace(rig, "square", 180)).toBeCloseTo(90, -1);
  });
  it("braces sharp up close-hauled, never inside the yard limit", () => {
    const b = bestBrace(rig, "square", 65);
    expect(b).toBeGreaterThanOrEqual(rig.squareLimit);
    expect(b).toBeLessThan(50);
  });
  it("mirrors on the other tack (yard line measured from the centreline, 0..180)", () => {
    expect(bestBrace(rig, "square", -65)).toBeCloseTo(180 - bestBrace(rig, "square", 65), 6);
  });
  it("sheets fore-and-aft sails to leeward, closer than square yards can go", () => {
    const b = bestBrace(rig, "fore-aft", 45);
    expect(b).toBeGreaterThanOrEqual(rig.foreAftLimit);
    expect(b).toBeLessThan(rig.squareLimit);
    expect(bestBrace(rig, "fore-aft", -45)).toBeCloseTo(-b, 6);
  });
});

describe("a rig whose fore-and-aft sails are trimmed to leeward only, as the cutter's is", () => {
  // The frigate's fore-and-aft sail curve, where the two sides tie over the widest band of winds.
  const boat = { ...APOLLO.rig, leeSheets: true };
  it("keeps a fore-and-aft sail to leeward on every point of sailing", () => {
    // Square off to larboard (+90) and square off to starboard (−90) are one position, and draw
    // alike. Chosen by drive alone, the sheet is hauled across the centreline and back as the
    // wind draws past eleven points on the quarter.
    for (let awa = 20; awa <= 178; awa += 1) {
      expect(bestBrace(boat, "fore-aft", awa), `wind ${awa}° on the starboard side`).toBeGreaterThan(0);
      expect(bestBrace(boat, "fore-aft", -awa), `wind ${awa}° on the larboard side`).toBeLessThan(0);
    }
  });
  it("eases the sheet steadily as the wind draws aft, with no leap", () => {
    for (let awa = 21; awa <= 178; awa += 1) {
      const eased = bestBrace(boat, "fore-aft", awa) - bestBrace(boat, "fore-aft", awa - 1);
      expect(Math.abs(eased), `between ${awa - 1}° and ${awa}°`).toBeLessThanOrEqual(3);
    }
  });
  it("trims as any rig does while the wind is before the beam", () => {
    for (const awa of [30, 45, 60, 75, 90]) expect(bestBrace(boat, "fore-aft", awa)).toBe(bestBrace({ ...boat, leeSheets: false }, "fore-aft", awa));
  });
  it("dead before the wind keeps the sail on the side it is on, until the wind is well round", () => {
    // Right aft, the wind's side changes with every yaw. Chosen by that alone she would gybe
    // at every step. A sail is carried by the lee for a point or so before it is gybed.
    expect(bestBrace(boat, "fore-aft", 180, 80)).toBeGreaterThan(0);
    expect(bestBrace(boat, "fore-aft", -175, 80)).toBeGreaterThan(0);
    expect(bestBrace(boat, "fore-aft", 175, -80)).toBeLessThan(0);
    // Well round, she gybes.
    expect(bestBrace(boat, "fore-aft", -150, 80)).toBeLessThan(0);
    expect(bestBrace(boat, "fore-aft", 150, -80)).toBeGreaterThan(0);
  });
  it("running dead before the wind her main lug draws steadily, and she makes her speed", async () => {
    const { stepShip } = await import("../../src/sailing/step.ts");
    const { createShip } = await import("../../src/ship/ship.ts");
    const { Rng } = await import("../../src/core/rng.ts");
    const { knots, toKnots } = await import("../../src/core/units.ts");
    const ship = createShip(CUTTER, { name: "t", preset: "both lugs", speed: knots(3) });
    const rng = new Rng(1);
    const env = { wind: { dir: 180, speed: knots(13.5) }, waveHeight: 1, current: { east: 0, north: 0 } };
    let gybes = 0, side = 0;
    for (let t = 0; t < 300; t += 0.5) {
      stepShip(ship, CUTTER, env, 0.5, rng);
      ship.heading = 0; ship.r = 0; ship.seaYawAmp = 0;
      if (t < 60) continue; // settling from the start
      const now = Math.sign(ship.trim.spanker.brace);
      if (side !== 0 && now !== side) gybes++;
      side = now;
    }
    expect(gybes).toBe(0);
    expect(toKnots(ship.u)).toBeGreaterThan(3);
  });
  it("on a broad reach her lugs draw steadily: the sheets do not hunt", async () => {
    const { stepShip } = await import("../../src/sailing/step.ts");
    const { createShip } = await import("../../src/ship/ship.ts");
    const { Rng } = await import("../../src/core/rng.ts");
    const { knots } = await import("../../src/core/units.ts");
    const ship = createShip(CUTTER, { name: "t", preset: "both lugs", speed: knots(3) });
    const rng = new Rng(1);
    const env = { wind: { dir: 135, speed: knots(13.5) }, waveHeight: 1, current: { east: 0, north: 0 } };
    let lo = Infinity, hi = -Infinity;
    for (let t = 0; t < 300; t += 0.5) {
      const tel = stepShip(ship, CUTTER, env, 0.5, rng);
      ship.heading = 0; ship.r = 0; ship.seaYawAmp = 0;
      if (t < 60) continue; // settling from the start
      lo = Math.min(lo, ship.trim.head.brace); hi = Math.max(hi, ship.trim.head.brace);
      expect(tel.sailForces["fore-lug"]!.x, `fore lug at ${t} s`).toBeGreaterThan(0);
      expect(tel.sailForces["main-lug"]!.x, `main lug at ${t} s`).toBeGreaterThan(0);
    }
    expect(hi - lo).toBeLessThan(5);
    expect(lo).toBeGreaterThan(60); // well eased, to leeward
  });
});

describe("trimming every group to the wind", () => {
  it("sets each group's brace to its best for the apparent wind", async () => {
    const { trimToWind, bestBrace, GROUP_KIND } = await import("../../src/sailing/trim.ts");
    const { APOLLO } = await import("../../src/ship/classes/apollo.ts");
    const { createShip } = await import("../../src/ship/ship.ts");
    const ship = createShip(APOLLO, { name: "t", preset: "plain sail" });
    trimToWind(ship, APOLLO, 70);
    for (const g of ["fore", "head", "spanker"] as const) {
      expect(ship.trim[g].brace).toBeCloseTo(bestBrace(APOLLO.rig, GROUP_KIND[g], 70), 6);
    }
  });
});

describe("what the best brace turns on beside the wind (the step searches once for every sail it is the same for)", () => {
  const lee = { ...APOLLO.rig, leeSheets: true }, either = { ...APOLLO.rig, leeSheets: false };
  it("nothing, for a square sail, or for a fore-and-aft sail on a rig that hauls them to either side", () => {
    for (const awa of [-170, -60, 0, 60, 170]) {
      expect(braceSide(lee, "square", awa, 40)).toBe(0);
      expect(braceSide(either, "fore-aft", awa, 40)).toBe(0);
    }
  });
  it("the lee side, for a fore-and-aft sail kept to leeward: to larboard with the wind on the starboard side", () => {
    expect(braceSide(lee, "fore-aft", 60, -40)).toBe(1);
    expect(braceSide(lee, "fore-aft", -60, 40)).toBe(-1);
    expect(braceSide(lee, "fore-aft", 60)).toBe(1);
  });
  it("the side it is on now, with the wind nearly dead aft", () => {
    expect(braceSide(lee, "fore-aft", 172, -40)).toBe(-1);
    expect(braceSide(lee, "fore-aft", 172, 40)).toBe(1);
    expect(braceSide(lee, "fore-aft", -172, 40)).toBe(1);
  });
  it("two sails of a kind with the same answer have the same best brace, wherever each lies now", () => {
    const lies = { square: [34, 60, 90, 120, 146], "fore-aft": [-90, -40, -12, 0, 12, 40, 90] } as const;
    for (const rig of [lee, either, CUTTER.rig]) {
      for (const kind of ["square", "fore-aft"] as const) {
        for (let awa = -180; awa <= 180; awa += 1.25) {
          const found = new Map<number, number>();
          for (const from of lies[kind]) {
            const side = braceSide(rig, kind, awa, from), best = bestBrace(rig, kind, awa, from);
            if (!found.has(side)) found.set(side, best);
            expect(best, `${kind}, wind ${awa}°, lying at ${from}°`).toBe(found.get(side));
          }
        }
      }
    }
  });
});
