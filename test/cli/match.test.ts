import { describe, expect, it } from "vitest";
import { codedMatch, liveMatch, matchLines, matchWorld, onlyFor } from "../../src/cli/match.ts";
import type { CaptainMind } from "../../src/cli/captain-desk.ts";

describe("matches between the captains (the-opposing-captain.md, P8)", () => {
  const a = codedMatch({ seed: 1 });

  it("plays the coded pairing to its end, with no fouls, and the same each time", () => {
    expect(a.pairing).toBe("coded Apollo v coded Circe");
    expect(a.ended).toBe("circe beaten"); // the coded Apollo never loses: seeds 2 to 8 in match-seeds-*.test.ts
    expect(a.fouls).toBe(0);
    expect(a.touches).toBe(0);
    expect(a.sides.every((s) => s.decisions > 0)).toBe(true);
    const b = codedMatch({ seed: 1 });
    expect(b).toEqual(a);
  }, 600_000);

  // Nobody hears the officers in a match, and the first lieutenant's reckoning, a copy of the world sailed six minutes
  // ahead, was four fifths of its time (decisions.md, 2026-12-17). Par switches them off for the same reason.
  it("is fought with the officers off, and comes out as it would with them on", () => {
    expect(matchWorld({ seed: 1 }).officers.enabled).toBe(false);
    expect(codedMatch({ seed: 1, seconds: 900 })).toEqual(codedMatch({ seed: 1, seconds: 900, officers: true }));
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
