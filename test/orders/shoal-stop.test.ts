/**
 * Making for a place by his reckoning (the landing at the chart): the master stands on only while the lead gives
 * water. At five fathoms or less at low water (the depth called, less the tide) he puts her about, with her way still on her, and stands back the way she came
 * (found in play: hove to there with no way, she could neither tack nor wear clear of the point, and struck).
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { shoalStop } from "../../src/orders/shoal-stop.ts";
import { ours } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { tideHeight } from "../../src/coast/coast.ts";
import { FATHOM } from "../../src/orders/lead.ts";

const sounding = (fathoms: number): GameEvent => ({ t: 0, type: "Sounding", significance: 1, data: { fathoms } });

describe("the master making for a place by the lead", () => {
  it("at five fathoms at low water puts her about to stand back the way she came, and says what the lead gives", () => {
    const w = landingLevel(6), heading = 170;
    ours(w).ship.heading = heading; // standing in
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    // Five fathoms at chart datum: the depth called, less the tide standing above datum now.
    const tide = tideHeight(w, w.t, ours(w).ship) / FATHOM, at = (low: number) => Math.round((low + tide) * 4) / 4;
    expect(shoalStop(w, [sounding(at(5.75))])).toEqual([]);
    const [said] = shoalStop(w, [sounding(Math.floor((5 + tide) * 4) / 4)]);
    expect(said).toMatchObject({ type: "MasterStandsOff", significance: 3 });
    const spec = ours(w).order?.spec;
    expect(spec?.kind).toBe("steer");
    expect(Math.abs(((spec as { heading: number }).heading - heading + 540) % 360 - 180)).toBeGreaterThan(150);
    expect(describeEvent(said!, w)).toMatch(/^Master: [A-Z][a-z -]+ fathoms[a-z ]*, sir: (about )?(four|five) at low water, and I'll stand in no closer by the lead without a sight of the cove: my reckoning may be out\. I'm putting her about to stand back the way we came\.$/);
  });

  it("asked at that moment whether to put her about, he is no longer asking when he has done it (the newcomer's landing)", () => {
    const w = landingLevel(6);
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    const asked = { kind: "shoaling", role: "master", nature: "danger", facts: { back: "yes" }, proposal: { kind: "steer", heading: 350 }, at: w.t, matter: "shoaling" } as unknown as NonNullable<typeof w.officers.inquiry>;
    w.officers.inquiry = asked;
    expect(shoalStop(w, [sounding(5)])).toHaveLength(1);
    expect(w.officers.inquiry).toBeNull();
    // Another man's question stands.
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    w.officers.inquiry = { ...asked, facts: {} };
    expect(shoalStop(w, [sounding(5)])).toHaveLength(1);
    expect(w.officers.inquiry).not.toBeNull();
  });

  it("leaves any other order to the captain", () => {
    const w = landingLevel(6);
    issueOrder(w, { kind: "steer", heading: 180 });
    expect(shoalStop(w, [sounding(5)])).toEqual([]);
  });

  it("just gone about as the lead shoals, her head says nothing of the way she came: he stands her on to seaward", () => {
    const w = landingLevel(6), v = ours(w);
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    // She stood in to the southward, and has come round to the north-west: the reverse is the shore.
    Object.assign(v.ship, { x: 0, y: 900, heading: 312 });
    expect(shoalStop(w, [sounding(5)])).toHaveLength(1);
    const heading = (ours(w).order!.spec as { heading: number }).heading;
    expect(Math.cos((heading * Math.PI) / 180)).toBeGreaterThan(0.3);
  });
});
