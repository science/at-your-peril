/** How she lies when a night ends (mission-2-joined.md, J7 1): the career's stranding read from the world. */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { strandedAt } from "../../src/orders/landing.ts";
import { ours } from "../../src/orders/world.ts";
import { tideHeight } from "../../src/coast/coast.ts";

function aground(lacking: number, bottom: "rock" | "sand", bilged?: number) {
  const w = landingLevel(3), s = ours(w).ship;
  s.aground = { since: w.t, at: "forefoot", lacking, borne: 0.5, bottom, ...(bilged !== undefined ? { bilged } : {}) };
  return w;
}

describe("how she lies at the night's end", () => {
  it("afloat: nothing", () => {
    expect(strandedAt(landingLevel(3))).toBeNull();
  });

  it("aground on rock wanting a little water: the flood floats her", () => {
    expect(strandedAt(aground(0.3, "rock"))).toMatchObject({ rock: true, floats: true });
  });

  it("wanting more water than the tide will give, or bilged: it does not", () => {
    expect(strandedAt(aground(30, "sand"))).toMatchObject({ rock: false, floats: false });
    expect(strandedAt(aground(0.3, "rock", 1))).toMatchObject({ floats: false, bilged: true });
  });

  it("is seen when the water to float her comes only after first light", () => {
    const w = aground(0.3, "sand");
    // Find how far the tide will rise before seven the next morning; wanting more than that, she lies till daylight.
    let before = -Infinity;
    for (let t = w.t; t <= 23 * 3600; t += 300) before = Math.max(before, tideHeight(w, t, ours(w).ship) - tideHeight(w, w.t, ours(w).ship));
    expect(strandedAt(aground(Math.max(0.1, before - 0.2), "sand"))!.seen).toBe(false);
    const late = strandedAt(aground(before + 0.2, "sand"))!;
    if (late.floats) expect(late.seen).toBe(true);
  });
});
