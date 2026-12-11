/**
 * An order addressed to another vessel ("signal the cutter to heave to", "signal the Marie-Jeanne to
 * steer 150") is never carried out by our own ship (UAT, 2026-12-11: Jev read "signal cutter to heave
 * to" as heave-to, and the master hove the sloop to). Only an order meant for her (a boat sent or
 * recalled, one of our own signals) passes; otherwise the answer says what can be done.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { interpret, interpretOffline } from "../../src/command/interpret.ts";
import type { Classifier, JevAnswers } from "../../src/command/jev.ts";
import { lexiconWords } from "../../src/command/lexicon.ts";
import { correctSlips } from "../../src/command/slips.ts";

const ctx: ParseContext = {
  presets: ["plain sail"],
  marks: [
    { id: "first-cutter", name: "cutter", aliases: [] },
    { id: "marie-jeanne", name: "Marie-Jeanne", aliases: [] },
    { id: "deux-freres", name: "Deux Frères", aliases: [] },
    { id: "vigilante", name: "Vigilante", aliases: [] },
  ],
  vessels: ["first-cutter", "marie-jeanne", "deux-freres", "vigilante"],
  ours: { boats: ["first-cutter"], prizes: ["marie-jeanne", "deux-freres"] },
};

/** A Jev that is sure of one verb, whatever it is told. */
function sure(verb: string): Classifier {
  const answers = { verb: { choice: verb, probabilities: { [verb]: 0.95 } }, question: 0.01, negated: 0.01, offTopic: 0.01, multi: 0.01 } as unknown as JevAnswers;
  return { classify: async () => answers };
}
const message = (r: { reply: { kind: string } }) => (r.reply as { message?: string }).message;

describe("an order addressed to another vessel", () => {
  it("'signal the cutter to heave to', read by Jev as heave-to, is not an order to our ship: there is no such signal to her", async () => {
    const r = await interpret("signal cutter to heave to", ctx, { jev: sure("heave_to") });
    expect(r.reply.kind).toBe("no-order");
    expect(message(r)).toBe("We've no signal to the cutter for that, sir. She can be sent to take possession of a struck vessel, or recalled.");
  });

  it("'signal the Deux Frères to take course 150' is not a course for our ship: it is a signal to her prize master", async () => {
    const r = await interpret("signal deux freres to take course 150", ctx, { jev: sure("steer_course") });
    expect(r.reply.kind).toBe("directive");
    expect(JSON.stringify(r.reply)).toContain("signal-vessel");
    expect(JSON.stringify(r.reply)).toMatch(/"intent":\{"kind":"signal-vessel"/);
  });

  it("a prize asked for what she has no signal for: the answer lists her signals", async () => {
    const r = await interpret("signal deux freres to make more sail", ctx, { jev: sure("handle_sail") });
    expect(r.reply.kind).toBe("no-order");
    expect(message(r)).toBe("We've no signal the Deux Frères's prize crew could read for that, sir: her orders have signals to heave to, close, follow, steer a course, make for port and keep her distance.");
  });

  it("an enemy vessel is not ours to order", async () => {
    const r = await interpret("tell the vigilante to heave to", ctx, { jev: sure("heave_to") });
    expect(message(r)).toBe("The Vigilante is not ours to order, sir.");
  });

  it("offline, a line nothing places is left unresolved for slips to be mended (the session's) and the paid tiers to try", () => {
    expect(interpretOffline("signal the cutter to heave to", ctx).unresolved).toBe(true);
  });

  it("orders meant for the boat still pass, and plain orders to our ship are untouched", () => {
    expect(interpretOffline("signal the cutter to take possession of the marie jeanne", ctx).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "boat", what: "possess" } } });
    expect(interpretOffline("recall the cutter", ctx).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "boat", what: "recall" } } });
    expect(interpretOffline("heave to", ctx).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "heave-to" } } });
    expect(interpretOffline("tell the master to heave to", ctx).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "heave-to" } } });
  });
});

describe("possession and the warning shot, as the player said them (UAT, 2026-12-11)", () => {
  it("a misspelt prize is never our own cutter", async () => {
    const r = await interpret("send the cutter to take possession of duex freres", ctx, { jev: sure("send_boat_away") });
    expect(r.reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "boat", what: "possess", boat: "first-cutter" } } });
    expect((r.reply as { directive: { intent: { vessel?: string } } }).directive.intent.vessel).toBeUndefined();
  });

  it("'posession' is mended; 'over her bow' and 'give her a warning shot' are warning shots", () => {
    const fixed = correctSlips("signal the cutter to take posession of the deux freres", new Set([...lexiconWords(), "cutter", "deux", "freres"]))!;
    expect(fixed.text).toBe("signal the cutter to take possession of the deux freres");
    expect(interpretOffline(fixed.text, ctx).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "boat", what: "possess", vessel: "deux-freres" } } });
    expect(interpretOffline("put a shot over deux freres bow", ctx).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "fire", how: "warning", target: "deux-freres" } } });
    expect(interpretOffline("give deux freres a warning shot", ctx).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "fire", how: "warning", target: "deux-freres" } } });
  });
});
