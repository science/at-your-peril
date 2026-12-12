/**
 * Ticket T28 (the playtest, seed 1 10:55 and seed 3): all sail, studding sails and all, carried on a
 * mainmast the carpenter says "wants fishing before she carries much sail". The master judged his sail by
 * tables made for a sound ship. With a mast wounded and not yet fished he sets nothing above its topsail
 * and no studding sail from it; fished, he may again.
 */
import { describe, expect, it } from "vitest";
import { recommendSail } from "../../src/orders/judgement.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours } from "../../src/orders/world.ts";
import { presetPlan } from "../../src/ship/ship.ts";
import { frigateAtSea, sail } from "./support.ts";

/** Whether a plan sets anything above the topsail, or a studding sail, on the mainmast. */
function heavyOnMain(w: ReturnType<typeof frigateAtSea>, preset: string): boolean {
  const { cls } = ours(w), plan = presetPlan(cls, preset);
  return cls.sails.some((s) => plan[s.id]?.set && s.mast === "main" && (s.studding || (cls.sections.find((x) => x.id === s.section)?.level ?? 0) >= 2));
}

describe("a wounded mast spared (T28)", () => {
  it("in a light air on the quarter he would carry all sail; with the mainmast wounded, nothing above its topsail and no studding sails on it; fished, all sail again", () => {
    const w = frigateAtSea({ preset: "all plain sail", heading: 0, windFrom: 210, windKn: 7, speedKn: 4 });
    expect(heavyOnMain(w, recommendSail(w).preset)).toBe(true);
    ours(w).ship.wounded = { "main-lower": 0.5 };
    expect(heavyOnMain(w, recommendSail(w).preset)).toBe(false);
    ours(w).repairs = { ...(ours(w).repairs ?? {}), fished: ["main-lower"] } as never;
    expect(heavyOnMain(w, recommendSail(w).preset)).toBe(true);
  });

  it("under all the sail she'll bear, a mast wounded is a change he judges the sail again for", () => {
    const w = frigateAtSea({ preset: "all plain sail", heading: 0, windFrom: 210, windKn: 7, speedKn: 4 });
    issueOrder(w, { kind: "carry-sail" });
    sail(w, 10 * 60);
    expect(heavyOnMain(w, recommendSail(w).preset)).toBe(true);
    const set = () => ours(w).cls.sails.filter((s) => ours(w).ship.sails[s.id]!.stage === "set" && s.mast === "main" && (s.studding || (ours(w).cls.sections.find((x) => x.id === s.section)?.level ?? 0) >= 2)).map((s) => s.id);
    expect(set().length).toBeGreaterThan(0);
    ours(w).ship.wounded = { "main-lower": 0.5 };
    sail(w, 10 * 60);
    expect(set()).toEqual([]);
  });
});
