/**
 * A mast is weaker against a load from ahead (docs/design/laying-aback.md, L2): a square sail
 * aback counts against its sections at a share of their strength, and one function says which
 * sails would have to come in before a mast is laid aback.
 */
import { describe, expect, it } from "vitest";
import { ABACK_SAFE, abackStress, sailsToTakeIn } from "../../src/sailing/rig-loads.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { env, frigate, run } from "./support.ts";

/** The same frigate with masts as strong from ahead as from astern. */
const EVEN: ShipClass = { ...APOLLO, sections: APOLLO.sections.map(({ fromAhead: _, ...s }) => s) };

/** Close-hauled on the starboard tack, her main yards laid aback, her heading held. */
function mainAback(cls: ShipClass, preset: string, windKn: number) {
  const ship = frigate(preset, 0, 4);
  const e = env(60, windKn);
  run(ship, e, 60, { holdHeading: true, cls });
  ship.trim.main.mode = "aback";
  return run(ship, e, 40, { holdHeading: true, cls });
}

describe("a mast's strength from ahead", () => {
  it("is a share of its strength, less the higher the section", () => {
    const share = (id: string) => APOLLO.sections.find((s) => s.id === id)!.fromAhead!;
    expect(share("main-lower")).toBeLessThan(1);
    expect(share("main-top")).toBeLessThan(share("main-lower"));
    expect(share("main-topgallant")).toBeLessThan(share("main-top"));
    expect(APOLLO.sections.find((s) => s.id === "bowsprit")!.fromAhead).toBeUndefined();
  });

  it("counts a sail aback against it, and leaves a mast whose sails draw as it was", () => {
    const even = mainAback(EVEN, "plain sail", 13), weak = mainAback(APOLLO, "plain sail", 13);
    expect(weak.sailForces["main-topsail"]!.x).toBeLessThan(0);
    const share = APOLLO.sections.find((s) => s.id === "main-topgallant")!.fromAhead!;
    expect(weak.sectionStress["main-topgallant"]!).toBeCloseTo(even.sectionStress["main-topgallant"]! / share, 2);
    expect(weak.sectionStress["main-top"]!).toBeGreaterThan(even.sectionStress["main-top"]! * 1.05);
    expect(weak.sectionStress["fore-topgallant"]!).toBeCloseTo(even.sectionStress["fore-topgallant"]!, 3);
  });

  it("is not counted while she is being tacked or worn: her sails caught aback in stays press her as they always did", () => {
    const inStays = (cls: ShipClass) => {
      const ship = frigate("plain sail", 0, 4);
      const e = env(60, 13);
      run(ship, e, 60, { holdHeading: true, cls });
      ship.trim.main.mode = "aback";
      ship.inStays = true;
      return run(ship, e, 40, { holdHeading: true, cls });
    };
    const even = inStays(EVEN), weak = inStays(APOLLO);
    expect(weak.sailForces["main-topsail"]!.x).toBeLessThan(0);
    expect(weak.sectionStress["main-topgallant"]!).toBeCloseTo(even.sectionStress["main-topgallant"]!, 3);
  });

  it("does not make the canvas any likelier to split", () => {
    const even = mainAback(EVEN, "plain sail", 13), weak = mainAback(APOLLO, "plain sail", 13);
    expect(weak.canvas["main-topsail"]!.ratio).toBeCloseTo(even.canvas["main-topsail"]!.ratio, 3);
  });
});

describe("what must come in before a mast is laid aback", () => {
  const AFTER = ["main", "mizzen"] as const;

  it("nothing under plain sail in the middle of force 4", () => {
    const ship = frigate("plain sail", 0, 4);
    expect(sailsToTakeIn(APOLLO, ship, env(60, 13), [...AFTER])).toEqual({ sails: [], over: [] });
  });

  it("the topgallants under plain sail in force 5 with way on her (Luce)", () => {
    const ship = frigate("plain sail", 0, 6);
    const e = env(60, 19);
    const stress = abackStress(APOLLO, ship, e, [...AFTER]);
    expect(stress["main-topgallant"]!).toBeGreaterThan(1);
    const r = sailsToTakeIn(APOLLO, ship, e, [...AFTER]);
    expect(r.sails.sort()).toEqual(["main-topgallant", "mizzen-topgallant"]);
    expect(r.over).toEqual([]);
    const after = abackStress(APOLLO, ship, e, [...AFTER], r.sails);
    for (const id of ["main-lower", "main-top", "mizzen-lower", "mizzen-top"]) expect(after[id]!, id).toBeLessThanOrEqual(ABACK_SAFE);
  });

  it("only the mast that is to be backed is looked at", () => {
    const ship = frigate("plain sail", 0, 6);
    expect(sailsToTakeIn(APOLLO, ship, env(60, 19), ["mizzen"]).sails).toEqual(["mizzen-topgallant"]);
  });

  it("nothing under topsails in force 5", () => {
    const ship = frigate("topsails", 0, 4);
    expect(sailsToTakeIn(APOLLO, ship, env(60, 19), [...AFTER])).toEqual({ sails: [], over: [] });
  });

  it("under whole topsails in the top of force 6 the topmasts will not stand it, whatever comes in", () => {
    const ship = frigate("topsails", 0, 4);
    const r = sailsToTakeIn(APOLLO, ship, env(60, 27), [...AFTER]);
    expect(r.sails).toEqual([]);
    expect(r.over.sort()).toEqual(["main-top", "mizzen-top"]);
  });

  it("agrees with what the step then finds", () => {
    const ship = frigate("plain sail", 0, 4);
    const e = env(60, 13);
    run(ship, e, 60, { holdHeading: true });
    const said = abackStress(APOLLO, ship, e, ["main"])["main-topgallant"]!;
    ship.trim.main.mode = "aback";
    let most = 0;
    run(ship, e, 40, { holdHeading: true, each: (_, tel) => { most = Math.max(most, tel.sectionStress["main-topgallant"]!); } });
    expect(said).toBeGreaterThanOrEqual(most * 0.95);
    expect(said).toBeLessThan(most * 1.6);
  });
});
