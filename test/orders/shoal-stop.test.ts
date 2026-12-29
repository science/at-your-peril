/**
 * Making for a place by his reckoning (the landing at the chart): the master stands on only while the lead gives
 * water. At five fathoms or less at low water (the depth called, less the tide) he puts her about, with her way still on her, and stands back the way she came
 * (found in play: hove to there with no way, she could neither tack nor wear clear of the point, and struck).
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { beginReckoning } from "../../src/orders/dead-reckoning.ts";
import { placeInSight } from "../../src/orders/land-watch.ts";
import { orderedPlace } from "../../src/orders/level-orders.ts";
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
    w.t += 3 * 3600; // dark, and the lead all he has: by day he goes in by the land (below)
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

/** Turned back twice "for want of a sight of the strand" at two of a clear afternoon (the week played, 2026-12-28). */
describe("the master making for a place by day, with the land in plain sight", () => {
  const off = (e: number, n: number) => {
    const w = raidLevel(1), c = w.shorePlaces!.find((p) => p.id === "strand")!, me = ours(w);
    Object.assign(me.ship, { x: c.x + e * 1852, y: c.y + n * 1852, heading: 135, u: 2 });
    beginReckoning(w);
    issueOrder(w, { kind: "make-for", target: "strand", name: "the strand" });
    return w;
  };
  const low = (w: ReturnType<typeof off>, fm: number) => sounding(Math.round((fm + tideHeight(w, w.t, ours(w).ship) / FATHOM) * 4) / 4);

  it("sees the strand, and stands on over five fathoms at low water and four", () => {
    const w = off(-1.5, -0.2);
    expect(placeInSight(w, orderedPlace(w, "strand")!)).toBe(true);
    for (const fm of [5, 4.5, 4]) expect(shoalStop(w, [low(w, fm)])).toEqual([]);
  });

  it("turns back from water that would not float her at the bottom of the tide, and says that and not that he wants a sight of it", () => {
    const w = off(-1.5, -0.2), [e] = shoalStop(w, [low(w, 2.5)]);
    expect(e).toMatchObject({ type: "MasterStandsOff" });
    expect(describeEvent(e!, w)).toMatch(/no water for her as near in as this\. I know where we are/);
    expect(describeEvent(e!, w)).not.toMatch(/without a sight/);
  });

  it("in the dark he keeps his five fathoms", () => {
    const w = raidLevel(1, { night: true });
    issueOrder(w, { kind: "make-for", target: "strand", name: "the strand" });
    expect(placeInSight(w, orderedPlace(w, "strand")!)).toBe(false);
    expect(shoalStop(w, [low(w, 4.5)])).toHaveLength(1);
  });
});
