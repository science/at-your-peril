import { describe, expect, it } from "vitest";
import { codedMatch, liveMatch, matchLines, onlyFor } from "../../src/cli/match.ts";
import type { CaptainMind } from "../../src/cli/captain-desk.ts";

describe("matches between the captains (the-opposing-captain.md, P8)", () => {
  const a = codedMatch({ seed: 1 });

  it("plays the coded pairing to its end, with no fouls, and the same each time", () => {
    expect(a.pairing).toBe("coded Apollo v coded Circe");
    expect(a.ended).not.toBe("unfinished");
    expect(a.fouls).toBe(0);
    expect(a.touches).toBe(0);
    expect(a.sides.every((s) => s.decisions > 0)).toBe(true);
    const b = codedMatch({ seed: 1 });
    expect(b).toEqual(a);
  }, 600_000);

  it("reports each captain's plans, how long each ran, and how often he changed his mind", () => {
    for (const s of a.sides) {
      const total = s.plans.reduce((t, p) => t + p.seconds, 0);
      expect(total, s.id).toBeGreaterThan(0);
      expect(total, s.id).toBeLessThanOrEqual(a.t + 1);
      expect(s.changes, s.id).toBeLessThanOrEqual(s.plans.length);
      expect(s.by.rules, s.id).toBe(s.decisions); // all coded
    }
    const text = matchLines(a).join("\n");
    expect(text).toMatch(/^Seed 1: coded Apollo v coded Circe/);
    expect(text).toMatch(/Circe: \d+ of \d+ men out of action/);
  });

  it("gives a live mind only the ships it is to command", async () => {
    const asked: string[] = [];
    const mind: CaptainMind = { decide: async (r) => { asked.push(r.vessel.id); return { probs: { [r.decision.options[0]!]: 1 }, by: "jev" }; } };
    const r = await liveMatch({ seed: 1, circe: "live", seconds: 600 }, onlyFor(mind, ["circe"]));
    expect(r.pairing).toBe("coded Apollo v live Circe");
    expect(asked.length).toBeGreaterThan(0);
    expect(new Set(asked)).toEqual(new Set(["circe"]));
    const circe = r.sides.find((s) => s.id === "circe")!, apollo = r.sides.find((s) => s.id === "apollo")!;
    expect(circe.by.jev).toBeGreaterThan(0);
    expect(apollo.by.jev).toBe(0);
  }, 600_000);
});

describe("the coded Apollo never loses (captain-by-the-labels.md, L5; the user, 2026-12-08)", () => {
  // Over twenty seeds she won all twenty, in 58 minutes on average; eight are kept here, one test each.
  for (let seed = 1; seed <= 8; seed++) {
    it(`beats the coded Circe at seed ${seed}, with no fouls, inside two hours`, () => {
      const r = codedMatch({ seed });
      expect(r.ended).toBe("circe beaten");
      expect(r.fouls).toBe(0);
      expect(r.t).toBeLessThan(2 * 3600);
    }, 600_000);
  }
});
