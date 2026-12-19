/**
 * The company in groups (the-ships-company-plan.md, K1): every group of the quarter bill carries a hidden quality,
 * confidence and belief in the captain; par is ordinary in all three, and how far each group will go before it breaks
 * follows from them (the research's figures, belief weighing about one band: the user, 2026-12-18).
 */
import { describe, expect, it } from "vitest";
import { bandOf, breakShare, companyFor, standingOf, PAR_TEMPER } from "../../src/crew/company.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";

describe("the company in groups (K1)", () => {
  it("has a temper for every group of her quarter bill, ordinary at par", () => {
    const c = companyFor(APOLLO);
    expect(Object.keys(c.groups).sort()).toEqual(billFor(APOLLO).groups.map((g) => g.id).sort());
    for (const t of Object.values(c.groups)) expect(t).toEqual(PAR_TEMPER);
    expect(bandOf(PAR_TEMPER)).toBe("ordinary");
  });

  it("takes a temper given for the whole company: the career's spirits as belief", () => {
    const c = companyFor(APOLLO, { belief: 2 });
    for (const t of Object.values(c.groups)) expect(t!.belief).toBe(2);
  });

  it("bands by quality, with belief worth about one band at its height", () => {
    expect(bandOf({ quality: -2, confidence: 0, belief: 0 })).toBe("poor");
    expect(bandOf({ quality: 2, confidence: 0, belief: 0 })).toBe("good");
    // A believed-in captain's ordinary crew is good; a hated captain's is poor.
    expect(bandOf({ quality: 0, confidence: 0, belief: 3 })).toBe("good");
    expect(bandOf({ quality: 0, confidence: 0, belief: -3 })).toBe("poor");
    // Belief alone at a little either way leaves it ordinary.
    expect(bandOf({ quality: 0, confidence: 0, belief: 1 })).toBe("ordinary");
    expect(standingOf({ quality: 0, confidence: 0, belief: 3 })).toBeCloseTo(standingOf({ quality: 2, confidence: 0, belief: 0 }));
  });

  it("breaks at the research's shares of its men struck: poor 5 to 25%, ordinary 25 to 40%, good 40 to 60%", () => {
    const at = (quality: number) => breakShare({ quality, confidence: 0, belief: 0 });
    expect(at(-2)).toBeGreaterThanOrEqual(0.05);
    expect(at(-2)).toBeLessThanOrEqual(0.25);
    expect(at(0)).toBeGreaterThanOrEqual(0.25);
    expect(at(0)).toBeLessThanOrEqual(0.4);
    expect(at(2)).toBeGreaterThanOrEqual(0.4);
    expect(at(2)).toBeLessThanOrEqual(0.6);
    expect(at(-1)).toBeLessThan(at(0));
    expect(at(1)).toBeGreaterThan(at(0));
  });
});
