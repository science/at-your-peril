/**
 * The treatment ledger (the-ships-company-plan.md, "K5 revised", K5a; T140): what was done to the people and what they
 * saw, each with its cause and its weight on their belief, and the company's spirits as its view, an entry's weight
 * halved for each mission finished since it was written.
 */
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { finishedMissions, spiritsOf, treated, TREATMENT_HALVES } from "../../src/exercise/treatment.ts";

const done = (c: Career, n: number): Career => {
  const out = structuredClone(c);
  const ids = ["first-command", "a-particular-service"] as const;
  for (let i = 0; i < n; i++) out.missions[ids[i]!] = { attempts: 1, honest: true, outcome: "gazetted" };
  return out;
};

describe("the treatment ledger (K5a)", () => {
  it("a new career has none, and its spirits are ordinary", () => {
    const c = newCareer("Thomas Hale");
    expect(c.treatment ?? []).toEqual([]);
    expect(spiritsOf(c)).toBe(0);
  });

  it("an entry is written with its cause and the missions finished when it was", () => {
    const c = treated(done(newCareer("A"), 1), { kind: "kindness", cause: "he paid them their share", by: 1 });
    expect(c.treatment).toEqual([{ kind: "kindness", cause: "he paid them their share", by: 1, at: 1 }]);
    expect(spiritsOf(c)).toBe(1);
  });

  it("an entry weighs half as much for each mission finished since, and is forgotten in time", () => {
    expect(TREATMENT_HALVES).toBe(0.5);
    const c = treated(newCareer("A"), { kind: "defeat", cause: "the sloop lost", by: -2 });
    expect(finishedMissions(c)).toBe(0);
    expect(spiritsOf(c)).toBe(-2);
    expect(spiritsOf(done(c, 1))).toBe(-1);
    expect(spiritsOf(done(c, 2))).toBe(-1); // -0.5, as heavy either side of nothing
  });

  it("the spirits the career began with are kept beneath it, and the view held within three either way", () => {
    let c: Career = { ...newCareer("A"), spirits: 2 };
    for (let i = 0; i < 4; i++) c = treated(c, { kind: "victory", cause: `the day ${i}`, by: 1 });
    expect(spiritsOf(c)).toBe(3);
  });

  it("a scene's effect writes to the ledger, with its cause", () => {
    const c = applyEffects(newCareer("A"), [{ treatment: { kind: "victuals", cause: "the beef condemned", by: 1 } }], "dockyard");
    expect(c.treatment).toEqual([{ kind: "victuals", cause: "the beef condemned", by: 1, at: 0 }]);
    expect(spiritsOf(c)).toBe(1);
  });

  it("the sloop lost is written to it, once the mission is counted, so it begins to fade at the next", () => {
    const c = recordOutcome(newCareer("A"), "first-command", "lost", {});
    expect(c.treatment).toEqual([{ kind: "defeat", cause: "the sloop lost to the French", by: -1, at: 1 }]);
    expect(c.spirits).toBe(0);
    expect(spiritsOf(c)).toBe(-1);
  });
});
