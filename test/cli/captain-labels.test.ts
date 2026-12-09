import { describe, expect, it } from "vitest";
import { readLabelled, score } from "../../src/cli/captain-corpus.ts";

/** How many of the labels the coded rules must agree with: raised as the rules are rewritten by them (captain-by-the-labels.md). */
const FLOOR = 363;

describe("the coded rules against the user's labels (captain-by-the-labels.md, L1)", () => {
  const labelled = readLabelled();

  it("keeps every labelled situation with its facts, the label one of its options", () => {
    expect(labelled.length).toBeGreaterThanOrEqual(364);
    expect(new Set(labelled.map((s) => s.id)).size).toBe(labelled.length);
    for (const s of labelled) {
      expect(s.options).toContain(s.label);
      expect([...s.facts.options].sort()).toEqual([...s.options].sort());
    }
  });

  it(`agrees with at least ${FLOOR} of them`, () => {
    const r = score(labelled);
    expect(r.n).toBe(labelled.length);
    expect(r.agree, r.misses.slice(0, 20).map((m) => `${m.id}: ${m.coded}, labelled ${m.label}`).join("\n")).toBeGreaterThanOrEqual(FLOOR);
  });
});
