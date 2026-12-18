/**
 * Making for a place by his reckoning (the landing at the chart): the master stands on only while the lead gives
 * water. At seven fathoms or less he puts her about, with her way still on her, and stands back the way she came
 * (found in play: hove to there with no way, she could neither tack nor wear clear of the point, and struck).
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { shoalStop } from "../../src/orders/shoal-stop.ts";
import { ours } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { GameEvent } from "../../src/orders/types.ts";

const sounding = (fathoms: number): GameEvent => ({ t: 0, type: "Sounding", significance: 1, data: { fathoms } });

describe("the master making for a place by the lead", () => {
  it("at seven fathoms puts her about to stand back the way she came, and says what the lead gives", () => {
    const w = landingLevel(6), heading = ours(w).ship.heading;
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    expect(shoalStop(w, [sounding(9)])).toEqual([]);
    const [said] = shoalStop(w, [sounding(7)]);
    expect(said).toMatchObject({ type: "MasterStandsOff", significance: 3 });
    const spec = ours(w).order?.spec;
    expect(spec?.kind).toBe("steer");
    expect(Math.abs(((spec as { heading: number }).heading - heading + 540) % 360 - 180)).toBeGreaterThan(150);
    expect(describeEvent(said!, w)).toMatch(/^Master: Seven fathoms, sir, and I'll stand in no closer by the lead without a sight of the cove: my reckoning may be out\. I'm putting her about to stand back the way we came\.$/);
  });

  it("leaves any other order to the captain", () => {
    const w = landingLevel(6);
    issueOrder(w, { kind: "steer", heading: 180 });
    expect(shoalStop(w, [sounding(5)])).toEqual([]);
  });
});
