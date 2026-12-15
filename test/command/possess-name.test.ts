/**
 * T60 (the user's UAT, 2026-12-14): an order to take possession keeps the vessel's name. "Send a boarding
 * party in the cutter to take possession of Marie-jeanne", "send the cutter to take the ship Marie-jeanne"
 * and the like were read as possession by the cutter, but with no vessel, so the first lieutenant asked
 * "Which of them, sir? Name her". Jev read them (take_possession, sure of it); the words then named two
 * marks, our cutter in the water and the Marie-Jeanne, and the vessel was lost.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { decide } from "../../src/command/decide.ts";
import { interpret, interpretOffline } from "../../src/command/interpret.ts";
import type { JevAnswers } from "../../src/command/jev.ts";
import { toReply, type ModelInterpreter, type ModelOutput } from "../../src/command/model.ts";
import { normalise } from "../../src/command/normalise.ts";

/** The first command's context with two vessels struck and our cutter in the water, as contextFor gives it. */
const ctx: ParseContext = {
  presets: ["plain sail"],
  marks: [
    { id: "first-cutter", name: "cutter", aliases: [] },
    { id: "marie-jeanne", name: "Marie-Jeanne", aliases: ["Marie-Jeanne"] },
    { id: "deux-freres", name: "Deux Frères", aliases: ["Deux Frères"] },
    { id: "vigilante", name: "Vigilante", aliases: ["Vigilante"] },
  ],
  vessels: ["first-cutter", "marie-jeanne", "deux-freres", "vigilante"],
  watch: { names: { "marie-jeanne": "marie-jeanne", "deux frères": "deux-freres", vigilante: "vigilante" } },
  ours: { boats: ["first-cutter"], prizes: [] },
};
const toHer = { kind: "boat", what: "possess", boat: "first-cutter", vessel: "marie-jeanne" };
const intentOf = (r: { reply: unknown }) => (r.reply as { directive?: { intent: unknown } }).directive?.intent;

/** The user's lines, and the same order said in the other ways the ticket names. */
const LINES = [
  "send a boarding party in the cutter to take possession of Marie-jeanne",
  "send a boarding party in the cutter to take possession of the ship Marie-jeanne",
  "send the cutter to take possession of the ship Marie-jeanne",
  "send the cutter to take the ship Marie-jeanne",
  "send the cutter to the marie-jeanne",
  "send the cutter to take possession of the brig Marie-Jeanne",
  "send the cutter to take possession of the lugger marie jeanne",
  "SEND THE CUTTER TO TAKE THE SHIP MARIE-JEANNE",
  "send a party in the cutter to the Marie-Jeanne",
  "send a prize crew in a boat to the Marie-Jeanne",
  "send a boarding party in a boat to take the Marie-Jeanne",
  "signal the cutter to take the ship Marie-Jeanne",
];

describe("a possession order keeps the vessel's name (T60)", () => {
  it.each(LINES)("the lexicon reads '%s' as the cutter sent to the Marie-Jeanne", (line) => {
    const r = interpretOffline(line, ctx);
    expect(r.tier, line).toBe("lexicon");
    expect(intentOf(r), line).toEqual(toHer);
  });

  it("the Deux Frères is named without her accent, and after her kind", () => {
    expect(intentOf(interpretOffline("send the cutter to take possession of the ship deux freres", ctx))).toEqual({ ...toHer, vessel: "deux-freres" });
  });

  it.each(LINES.slice(0, 4))("Jev's take_possession keeps the vessel named in '%s', with our cutter in the water", (line) => {
    const a = { verb: { choice: "take_possession", probabilities: { take_possession: 1 } }, question: 0, negated: 0, offTopic: 0, multi: 0 } as unknown as JevAnswers;
    expect(decide(normalise(line).text, a, ctx, { single: true })).toEqual({ status: "exact", intent: toHer });
  });

  it("Jev's take_possession finds a name said without its accent or hyphen", () => {
    const a = { verb: { choice: "take_possession", probabilities: { take_possession: 1 } }, question: 0, negated: 0, offTopic: 0, multi: 0 } as unknown as JevAnswers;
    expect(decide("have mr lisle take the cutter across to the deux freres and put some hands in her", a, ctx, { single: true })).toEqual({ status: "exact", intent: { ...toHer, vessel: "deux-freres" } });
  });

  /** A model that reads every line as possession, with the mark it is given. */
  const model = (mark: string | null): ModelInterpreter => ({
    interpret: async () => toReply({ kind: "directive", orders: [{
      kind: "take-possession", course_kind: null, degrees: null, tack: null, preset: null, sail_work: null, sails: null, bearing: null, distance_nm: null,
      mark, side: null, station_mode: null, rate_kn: null, until_words: null, station_part: null, station_side: null, station_range_words: null, with_speed: false, detail_words: "the cutter",
    }], clarify_about: null, reason: "none", words: "" } as ModelOutput, ctx),
  });
  const LONG = "the marie-jeanne has struck, so get mr lisle and some good hands across to her directly";

  it("the model's possession with no mark keeps the vessel the line names", async () => {
    expect(intentOf(await interpret(LONG, ctx, { model: model(null) }))).toEqual(toHer);
  });

  it("the model's possession naming her by her name rather than her id keeps her", async () => {
    expect(intentOf(await interpret(LONG, ctx, { model: model("Marie-Jeanne") }))).toEqual(toHer);
  });

  it("a vessel named that none answers to is kept as the captain's words, for the first lieutenant to say he does not know her", () => {
    expect(intentOf(interpretOffline("send the cutter to take possession of the Belle Poule", ctx))).toEqual({ kind: "boat", what: "possess", boat: "first-cutter", named: "belle poule" });
    expect(intentOf(interpretOffline("put a prize crew aboard the ship belle poule", ctx))).toEqual({ kind: "boat", what: "possess", boat: "first-cutter", named: "belle poule" });
  });

  it("the cutter sent to take soundings, or to her, is still no possession of a vessel unknown", () => {
    expect(intentOf(interpretOffline("send the cutter to take possession of her", ctx))).toEqual({ kind: "boat", what: "possess", boat: "first-cutter" });
    expect((intentOf(interpretOffline("send the cutter to take soundings", ctx)) as { named?: string } | undefined)?.named).toBeUndefined();
  });
});
