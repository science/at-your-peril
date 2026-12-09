/**
 * The weight of the guns, and a class re-armed (docs/design/the-first-command.md, S8): a heavier
 * battery high on a small hull makes her less stiff, by the same physics as everything else.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { armament, armamentMass, CWT, GUN_KINDS, printedGraze } from "../../src/ship/guns.ts";
import { refit } from "../../src/ship/refit.ts";
import { validateClass } from "../../src/ship/validate.ts";

describe("the weight of the guns", () => {
  it("knows each kind's weight: the carronades from Adye, 17 and 13 hundredweight", () => {
    expect(GUN_KINDS["carronade-32"]!.weightCwt).toBe(17);
    expect(GUN_KINDS["carronade-24"]!.weightCwt).toBe(13);
    for (const k of Object.values(GUN_KINDS)) expect(k.weightCwt, k.id).toBeGreaterThan(0);
  });

  it("knows the long 6-pounder, a brig-sloop's bow chaser: Adye's 6 ft gun, Falconer's five men, Griffiths's ranges", () => {
    const six = GUN_KINDS["long-6"]!;
    expect(six.shotLb).toBe(6);
    expect(six.crew).toBe(5);
    expect(six.weightCwt).toBe(16.5);
    expect(printedGraze(six, "round", 0, 3) / 0.9144).toBeCloseTo(320, 0);
    expect(printedGraze(six, "round", 2, 3) / 0.9144).toBeCloseTo(985, 0);
  });

  it("weighs a battery in kilograms (a hundredweight is 112 lb)", () => {
    expect(CWT).toBeCloseTo(50.802, 3);
    const two = armament([{ deck: "upper", kind: "carronade-32", each: 1, fore: 0, aft: 0, sill: 2 }]);
    expect(armamentMass(two)).toBeCloseTo(2 * 17 * CWT, 6);
  });
});

describe("a class re-armed", () => {
  const lighter = APOLLO.armament!.map((g) => (g.kind === "carronade-32" ? { ...g, kind: "carronade-24" } : g));
  const heavier = THAMES.armament!.map((g) => (g.kind === "carronade-24" ? { ...g, kind: "carronade-32" } : g));

  it("with the same guns is the same class", () => {
    expect(refit(THAMES, THAMES.armament!, "as built")).toEqual(THAMES);
  });

  it("with heavier guns displaces more by their weight and is less stiff; with lighter, the other way", () => {
    const heavy = refit(THAMES, heavier, "32-pounder carronades");
    const added = armamentMass(heavier) - armamentMass(THAMES.armament!);
    expect(added).toBeCloseTo(12 * 4 * CWT, 6);
    expect(heavy.hull.displacement).toBeCloseTo(THAMES.hull.displacement + added, 6);
    expect(heavy.hull.gm).toBeLessThan(THAMES.hull.gm);
    const light = refit(APOLLO, lighter, "24-pounder carronades");
    expect(light.hull.displacement).toBeLessThan(APOLLO.hull.displacement);
    expect(light.hull.gm).toBeGreaterThan(APOLLO.hull.gm);
  });

  it("raises her centre of gravity by the added weight times its height over her new displacement", () => {
    const heavy = refit(THAMES, heavier, "32-pounder carronades");
    const w = armamentMass(heavier) - armamentMass(THAMES.armament!);
    const changed = heavier.filter((g) => g.kind === "carronade-32");
    const height = changed.reduce((s, g) => s + g.sill, 0) / changed.length + 0.3;
    expect(heavy.hull.gm).toBeCloseTo(THAMES.hull.gm - (w * height) / (THAMES.hull.displacement + w), 6);
  });

  it("carries the armament and says so in her name, and still passes the shipyard's checks", () => {
    const heavy = refit(THAMES, heavier, "32-pounder carronades");
    expect(heavy.armament).toBe(heavier);
    expect(heavy.name).toBe(`${THAMES.name}, with 32-pounder carronades`);
    expect(validateClass(heavy)).toEqual([]);
  });
});
