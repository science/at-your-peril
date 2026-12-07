import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { GUN_KINDS, portSillAt, type GunSpec } from "../../src/ship/guns.ts";

const count = (guns: readonly GunSpec[], kind: string, deck?: string) => guns.filter((g) => g.kind === kind && (!deck || g.deck === deck)).length;

describe("the guns (gunnery.md, model 1; D2)", () => {
  it("knows each kind of gun: its shot, its crew, and how far its carriage lets it be raised and lowered", () => {
    for (const id of ["long-18", "long-12", "long-9", "carronade-32", "carronade-24"]) {
      const k = GUN_KINDS[id]!;
      expect(k.shotLb).toBeGreaterThan(0);
      expect(k.crew).toBeGreaterThanOrEqual(4);
      expect(k.elevation.up).toBeGreaterThan(0);
      expect(k.elevation.down).toBeGreaterThan(0);
      expect(k.train).toBeGreaterThan(0);
    }
    expect(GUN_KINDS["long-18"]!.crew).toBeGreaterThan(GUN_KINDS["long-12"]!.crew);
    expect(GUN_KINDS["carronade-32"]!.crew).toBeLessThan(GUN_KINDS["long-12"]!.crew);
  });

  it("arms the Apollo as built: 26 long 18-pounders, 4 long 9-pounders and 14 32-pounder carronades", () => {
    const guns = APOLLO.armament!;
    expect(count(guns, "long-18", "upper")).toBe(26);
    expect(count(guns, "long-9", "quarterdeck")).toBe(2);
    expect(count(guns, "long-9", "forecastle")).toBe(2);
    expect(count(guns, "carronade-32", "quarterdeck")).toBe(10);
    expect(count(guns, "carronade-32", "forecastle")).toBe(4);
    expect(guns).toHaveLength(44);
  });

  it("puts half on each side, numbered from forward on each deck, and every one a pair with its fellow across the deck", () => {
    const guns = APOLLO.armament!;
    expect(guns.filter((g) => g.side === "starboard")).toHaveLength(22);
    for (const g of guns) {
      const fellow = guns.find((o) => o.side !== g.side && o.deck === g.deck && o.number === g.number)!;
      expect(fellow.kind).toBe(g.kind);
      expect(fellow.x).toBe(g.x);
    }
    const upper = guns.filter((g) => g.side === "starboard" && g.deck === "upper").sort((a, b) => a.number - b.number);
    expect(upper.map((g) => g.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    for (let i = 1; i < upper.length; i++) expect(upper[i]!.x).toBeLessThan(upper[i - 1]!.x); // number 1 is forward
  });

  it("lays every port within her length, the upper deck's lower than the quarterdeck's and forecastle's", () => {
    const half = APOLLO.hull.lwl / 2 + 2;
    for (const g of APOLLO.armament!) {
      expect(Math.abs(g.x)).toBeLessThan(half);
      expect(g.sill).toBeGreaterThan(1);
    }
    const upper = APOLLO.armament!.find((g) => g.deck === "upper")!.sill;
    expect(APOLLO.armament!.find((g) => g.deck === "quarterdeck")!.sill).toBeGreaterThan(upper);
  });

  it("brings a port's sill down toward the water as she lists toward its side, and up as she lists away", () => {
    const g = APOLLO.armament!.find((x) => x.deck === "upper" && x.side === "starboard")!;
    const beam = APOLLO.hull.beam;
    expect(portSillAt(g, 0, beam)).toBeCloseTo(g.sill, 6);
    expect(portSillAt(g, 10, beam)).toBeLessThan(g.sill); // + is a list to starboard
    expect(portSillAt(g, -10, beam)).toBeGreaterThan(g.sill);
    // under at about 21 degrees for a frigate's upper deck, upright in a smooth sea (gunnery.md, model 3)
    expect(portSillAt(g, 15, beam)).toBeGreaterThan(0);
    expect(portSillAt(g, 25, beam)).toBeLessThan(0);
  });
});
