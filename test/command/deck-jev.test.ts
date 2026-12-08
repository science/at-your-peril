/**
 * The orders on deck in Jev's tier (every-order-understood.md, O4): Jev names the order, code reads
 * its values with the deck reader's slot finders (decide.ts), and between two orders of one family
 * the words settle which. With stubbed answers: the live answers are in the commands fixture's
 * recordings.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { decide } from "../../src/command/decide.ts";
import { VERBS, type JevAnswers, type Verb } from "../../src/command/jev.ts";
import { normalise } from "../../src/command/normalise.ts";

const CTX: ParseContext = {
  presets: ["topsails", "plain sail"],
  marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }, { id: "cask", name: "the cask", aliases: ["mark"] }],
  vessels: ["hoy"],
};
/** Jev sure of one order (or torn between two), and that it is an order. */
const jev = (verb: Verb, opts: { second?: Verb; p?: number; question?: number } = {}): JevAnswers => {
  const p = opts.p ?? 0.96, rest = opts.second ? 0.96 - p : 0;
  return {
    verb: { choice: verb, probabilities: Object.fromEntries(VERBS.map((v) => [v, v === verb ? p : v === opts.second ? rest : 0.04 / (VERBS.length - 2)])) as Record<Verb, number> },
    question: opts.question ?? 0.01, negated: 0.01, offTopic: 0.01, multi: 0.01,
  };
};
const read = (line: string, a: JevAnswers) => decide(normalise(line).text, a, CTX, { single: true });
const exact = (intent: unknown) => ({ status: "exact", intent });

describe("the orders on deck, Jev naming them", () => {
  it("reads a side, a shot and fresh powder from the words", () => {
    expect(read("get the starboard guns out", jev("run_out_guns"))).toEqual(exact({ kind: "guns", work: "run-out", side: "starboard" }));
    expect(read("put grape in the larboard guns", jev("load_guns"))).toEqual(exact({ kind: "load", shot: "grape", side: "larboard" }));
    expect(read("the powder in the guns is damp, reload them", jev("load_guns"))).toEqual(exact({ kind: "load", fresh: true }));
  });

  it("reads the target named, and the boat, the cutter if none is named", () => {
    expect(read("engage the hoy with the guns as they bear", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "as-they-bear", target: "hoy" }));
    expect(read("put the launch in the water", jev("hoist_out_boat"))).toEqual(exact({ kind: "hoist", way: "out", boat: "launch" }));
    expect(read("get her back aboard", jev("hoist_in_boat"))).toEqual(exact({ kind: "hoist", way: "in", boat: "first-cutter" }));
  });

  it("settles a family by the words, whichever of the two Jev ranks first", () => {
    expect(read("send the hands to their quarters", jev("beat_retreat"))).toEqual(exact({ kind: "quarters", beat: "to" }));
    expect(read("stand the men down from their quarters", jev("beat_to_quarters"))).toEqual(exact({ kind: "quarters", beat: "retreat" }));
    expect(read("get the boarders ready to go over", jev("boarders_away"))).toEqual(exact({ kind: "boarders", what: "muster" }));
    expect(read("let her have the full broadside", jev("fire_as_they_bear", { second: "fire_broadside", p: 0.5 }))).toEqual(exact({ kind: "fire", how: "broadside" }));
  });

  it("sends quarters with no word of it up the tiers, and asks which kind of firing when the words do not say", () => {
    expect(read("pipe the hands to dinner", jev("beat_to_quarters", { second: "beat_retreat", p: 0.5 })).status).toBe("escalate");
    expect(read("fire", jev("fire_broadside", { second: "fire_as_they_bear", p: 0.5 }))).toMatchObject({ status: "clarify", verb: "fire" });
  });

  it("takes a question about a vessel as the order make_of, not as a reason to send it up", () => {
    expect(read("how is the hoy getting on?", jev("make_of", { question: 0.98 }))).toEqual(exact({ kind: "make-of", vessel: "hoy" }));
    expect(read("how is the hoy getting on?", jev("tack", { question: 0.98 })).status).toBe("escalate");
  });

  it("asks which topsail to back, and which sail to shiver, when none is named", () => {
    expect(read("lay the main topsail to the mast", jev("back_sails"))).toEqual(exact({ kind: "trim-sail", work: "back", groups: ["main"] }));
    expect(read("back them", jev("back_sails")).status).toBe("clarify");
    expect(read("let them lift", jev("shiver_sails")).status).toBe("clarify");
    expect(read("let her sails draw again", jev("fill_sails"))).toEqual(exact({ kind: "trim-sail", work: "fill" }));
  });
});
