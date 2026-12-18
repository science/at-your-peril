/**
 * The reckoning set right by a line of soundings (J7 4, the measure's finding, 2026-12-18): the landing and the pickup
 * open with the master's reckoning two miles or more astray, by design, and he cannot find the cove by his chart from
 * it. Standing in with the lead going, he matches the last casts, depth and bottom, against the chart around where he
 * reckons her; when they disagree with his reckoning and agree, unmistakably, with one place within his doubt, he moves
 * her there on the chart, and says so.
 */
import { describe, expect, it } from "vitest";
import { pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { beginReckoning, doubtOf, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { chartSays, depthAt, tideHeight } from "../../src/coast/coast.ts";
import { FATHOM, LINE_FATHOMS } from "../../src/orders/lead.ts";
import { ours, type World } from "../../src/orders/world.ts";

const error = (w: World) => { const s = ours(w).ship, r = reckonedOf(w); return Math.hypot(s.x - r.x, s.y - r.y); };

/** Stand in from her opening place toward the cove, the lead going, until the lead finds ten fathoms or less. */
function standIn(w: World): string[] {
  const s = createSession(w, { autoPause: "off" }), said: string[] = [];
  said.push(...execute(s, "steer south"));
  for (let i = 0; i < 60; i++) {
    said.push(...execute(s, "wait 1"));
    const cast = ours(w).casts?.at(-1);
    if (cast?.fathoms != null && cast.fathoms <= 10) break;
  }
  return said;
}

describe("the reckoning set right by the lead", () => {
  it("the pickup at seed 7: two miles out at the start, set within half a mile by the soundings before ten fathoms, and said", () => {
    const w = pickupLevel(7);
    expect(error(w)).toBeGreaterThan(2000);
    const said = standIn(w);
    expect(error(w)).toBeLessThan(900);
    expect(w.reckoned!.doubt!.by.kind).toBe("lead");
    expect(said.join("\n")).toMatch(/Master: The soundings put her .+ of where I reckoned her, sir/);
  });

  it("a reckoning already right is left where it is", () => {
    const w = pickupLevel(7), me = ours(w).ship;
    w.reckoned!.x = me.x; w.reckoned!.y = me.y;
    const said = standIn(w);
    expect(error(w)).toBeLessThan(600);
    expect(said.join("\n")).not.toMatch(/The soundings put her/);
    // A line agreeing with it, he is surer of it, and says so.
    expect(said.join("\n")).toMatch(/Master: The soundings agree with my reckoning, sir: I'd put her within .+ now\./);
  });
});

describe("the reckoning set right by the lead: no bottom where he has her ((c), the pickup at seed 3 played by 21)", () => {
  // At 19:47 he had her at the cove's drying line while she was 1.2 miles out in 36 m; every cast since 16:02 had
  // found no bottom at twenty fathoms. A cast of no bottom says "twenty fathoms at least, here".
  it("a run of no-bottom casts where he reckons shoal water moves her to the nearest water the lead allows, his doubt not lessened", () => {
    const w = pickupLevel(3), s = createSession(w, { autoPause: "off" }), me = ours(w).ship;
    const cove = w.shorePlaces!.find((p) => p.id === "cove")!;
    execute(s, "keep the lead going");
    execute(s, "steer east");
    beginReckoning(w);
    w.reckoned!.x = cove.x; w.reckoned!.y = cove.y;
    const doubt = doubtOf(w), said: string[] = [];
    expect(depthAt(w, me)).toBeGreaterThan(LINE_FATHOMS * FATHOM + 5);
    for (let i = 0; i < 15; i++) said.push(...execute(s, "wait 1"));
    const r = reckonedOf(w);
    // Out of the cove, in water the lead allows: not where he had her, at its drying line.
    expect(chartSays(w, r) + tideHeight(w, w.t, r)).toBeGreaterThan(15 * FATHOM);
    expect(doubtOf(w)).toBeGreaterThanOrEqual(doubt);
    expect(said.join("\n")).toMatch(/Master: The lead finds no bottom where I have her, sir: I've moved her .+ on the chart, to the nearest water it allows\./);
  });
});
