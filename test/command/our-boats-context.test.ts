/**
 * T155, item 1 (the user's UAT, journal 2026-12-21T04-28-56, seed 69910): with the cutter away after putting the Deux
 * Frères' prize crew aboard, "signal the cutter to head w for six cables" (t 3303.5) and "signal the cutter to follow
 * us" (t 3669) were answered "The cutter is not ours to order, sir." The parse context's list of our boats was always
 * empty: it asked `isOurs`, which is true only of our own ship. Our boats afloat are listed now.
 */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpret } from "../../src/command/interpret.ts";
import type { Classifier, JevAnswers } from "../../src/command/jev.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { cutterAway } from "../support/cutter-away.ts";

/** A Jev that is sure of one verb, whatever it is told. */
function sure(verb: string): Classifier {
  const answers = { verb: { choice: verb, probabilities: { [verb]: 0.95 } }, question: 0.01, negated: 0.01, offTopic: 0.01, multi: 0.01 } as unknown as JevAnswers;
  return { classify: async () => answers };
}
const message = (r: { reply: { kind: string } }) => (r.reply as { message?: string }).message ?? "";

describe("our boats in the parse context (T155, item 1)", () => {
  const w = cutterAway();

  it("the cutter away after taking a prize is one of our boats", () => {
    expect(w.convoy!.vessels.find((x) => x.id === "deux-freres")!.state).toBe("taken");
    expect(boatVessel(w)).not.toBeNull();
    expect(contextFor(w).ours?.boats).toContain("first-cutter");
  });

  it("t 3303.5: 'signal the cutter to head w for six cables' is a signal to our boat, not 'not ours to order'", async () => {
    const r = await interpret("signal the cutter to head w for six cables", contextFor(w), { jev: sure("steer_course") });
    expect(message(r)).not.toMatch(/not ours to order/);
    expect(JSON.stringify(r.reply)).toMatch(/"intent":\{"kind":"signal-vessel","to":\["first-cutter"\]/);
  });

  it("t 3669: 'signal the cutter to follow us' is answered as our boat's signals, not 'not ours to order'", async () => {
    const r = await interpret("signal the cutter to follow us", contextFor(w), { jev: sure("keep_station") });
    expect(message(r)).not.toMatch(/not ours to order/);
  });

  it("a plain 'signal the cutter to heave to' works with the boat away", () => {
    const s = createSession(w);
    expect(execute(s, "signal the cutter to heave to").join("\n")).toMatch(/Aye aye, sir: the cutter's pendant, and ninety-two, heave to\./);
    expect(officerOf(w)).toBeDefined();
  });
});
