/**
 * Ticket T28 (the playtest, seed 1 10:55 and seed 3): all sail, studding sails and all, carried on a
 * mainmast the carpenter says "wants fishing before she carries much sail". The master judged his sail by
 * tables made for a sound ship.
 *
 * T97 (the user's fair fight, 2026-12-18): sparing a wounded mast by forbidding everything above its topsail,
 * whatever the wind, held the Pelican to reefed topsails for fifty minutes in force 2, where a topgallant puts
 * next to no strain on a mast. Now he spares the mast by its load: with a mast wounded and not yet fished he
 * carries no plan whose busiest spar would bear more than half its limit at the top of the force
 * (`SPARED_STRAIN`). In light airs that is every plan; in a breeze, less than a sound ship would carry.
 */
import { describe, expect, it } from "vitest";
import { recommendSail, SPARED_STRAIN } from "../../src/orders/judgement.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours } from "../../src/orders/world.ts";
import { presetArea, presetPlan } from "../../src/ship/ship.ts";
import { frigateAtSea, sail } from "./support.ts";

/** Whether a plan sets anything above the topsail, or a studding sail, on the mainmast. */
function heavyOnMain(w: ReturnType<typeof frigateAtSea>, preset: string): boolean {
  const { cls } = ours(w), plan = presetPlan(cls, preset);
  return cls.sails.some((s) => plan[s.id]?.set && s.mast === "main" && (s.studding || (cls.sections.find((x) => x.id === s.section)?.level ?? 0) >= 2));
}

/** The plan he would carry, its sail area and the strain the judgement gives it. */
function judged(w: ReturnType<typeof frigateAtSea>) {
  const j = recommendSail(w);
  return { preset: j.preset, area: presetArea(ours(w).cls, j.preset), strain: j.maxStress };
}

describe("a wounded mast spared by its load (T28, T97)", () => {
  it("in a light air on the quarter, the mainmast wounded, he still carries all the sail he would sound: the strain is slight", () => {
    const w = frigateAtSea({ preset: "all plain sail", heading: 0, windFrom: 210, windKn: 7, speedKn: 4 });
    const sound = judged(w);
    expect(heavyOnMain(w, sound.preset)).toBe(true);
    ours(w).ship.wounded = { "main-lower": 0.5 };
    expect(judged(w).preset).toBe(sound.preset);
  });

  it("in a breeze, the mainmast wounded, he carries less sail, at no more than half its limit; fished, as much as sound again", () => {
    const w = frigateAtSea({ preset: "reefed topsails", heading: 0, windFrom: 210, windKn: 19, speedKn: 8 });
    const sound = judged(w);
    expect(sound.strain).toBeGreaterThan(SPARED_STRAIN);
    ours(w).ship.wounded = { "main-lower": 0.5 };
    const spared = judged(w);
    expect(spared.strain).toBeLessThanOrEqual(SPARED_STRAIN);
    expect(spared.area).toBeLessThan(sound.area);
    ours(w).repairs = { ...(ours(w).repairs ?? {}), fished: ["main-lower"] } as never;
    expect(judged(w).preset).toBe(sound.preset);
  });

  it("under all the sail she'll bear in a breeze, a mast wounded is a change he judges the sail again for", () => {
    const w = frigateAtSea({ preset: "reefed topsails", heading: 0, windFrom: 210, windKn: 19, speedKn: 8 });
    issueOrder(w, { kind: "carry-sail" });
    sail(w, 10 * 60);
    const before = judged(w);
    expect(before.strain).toBeGreaterThan(SPARED_STRAIN);
    ours(w).ship.wounded = { "main-lower": 0.5 };
    sail(w, 10 * 60);
    expect(judged(w).strain).toBeLessThanOrEqual(SPARED_STRAIN);
    expect(judged(w).area).toBeLessThan(before.area);
  });
});
