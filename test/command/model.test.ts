import { describe, expect, it } from "vitest";
import { modelRequestKey, toReply, type ModelOutput } from "../../src/command/model.ts";
import { loadCorpus } from "./corpus.ts";

const ctx = loadCorpus().context;
const blank = { course_kind: null, degrees: null, tack: null, preset: null, sail_work: null, sails: null, bearing: null, distance_nm: null, mark: null, side: null,
  station_mode: null, rate_kn: null, until_words: null, station_part: null, station_side: null, station_range_words: null,
  with_speed: false, detail_words: "" };

describe("the model's structured output as a reply", () => {
  it("chains a sequence of orders", () => {
    const out: ModelOutput = {
      kind: "directive", clarify_about: null, reason: "none", words: "Aye aye, sir.",
      orders: [{ ...blank, kind: "tack" }, { ...blank, kind: "make-for", mark: "1" }],
    };
    expect(toReply(out)).toEqual({
      kind: "directive", directive: { intent: { kind: "tack" }, then: { intent: { kind: "make-for", target: "1" } } },
    });
  });

  it("reads courses, sail plans and marks", () => {
    const one = (o: Partial<ModelOutput["orders"][number]>) =>
      toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, kind: "steer", ...o }] });
    expect(one({ course_kind: "absolute", degrees: 330 })).toMatchObject({ directive: { intent: { course: { kind: "absolute", deg: 330 } } } });
    expect(one({ kind: "make-sail", preset: "topsails" })).toMatchObject({ directive: { intent: { kind: "make-sail", preset: "topsails" } } });
    expect(one({ kind: "carry-sail" })).toEqual({ kind: "directive", directive: { intent: { kind: "carry-sail" } } });
    expect(one({ kind: "round", mark: "2", side: "starboard" })).toMatchObject({ directive: { intent: { kind: "round", mark: "2", side: "starboard" } } });
    expect(one({ course_kind: "absolute", degrees: 112.5, distance_nm: 0.93 }))
      .toMatchObject({ directive: { intent: { course: { kind: "absolute", deg: 112.5 }, distanceNm: 0.93 } } });
    expect(one({ kind: "handle-sail", sail_work: "clew-up", sails: "the top-gallants" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "handle-sail", work: "clew-up", sails: "topgallants" } } });
    expect(one({ kind: "handle-sail", sail_work: "set", sails: "the guns" })).toMatchObject({ kind: "clarify", verb: "handle-sail" });
    expect(one({ kind: "beat-to", bearing: 45, distance_nm: 5 })).toMatchObject({ directive: { intent: { kind: "beat-to", bearing: 45, distanceNm: 5 } } });
  });

  it("reads station orders, their distances given in the captain's words, and laying aboard", () => {
    const one = (o: Partial<ModelOutput["orders"][number]>) =>
      toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, ...o } as ModelOutput["orders"][number]] });
    const station = { station_mode: null, rate_kn: null, until_words: null, station_part: null, station_side: null, station_range_words: null };
    expect(one({ ...station, kind: "keep-station", mark: "hoy", station_mode: "close", rate_kn: 1, until_words: "a cable" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "keep-station", target: "hoy", mode: "close", rateKn: 1, until: 185.2 } } });
    expect(one({ ...station, kind: "keep-station", mark: "hoy", station_mode: "station", station_part: "astern", station_range_words: "a couple of cables" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "keep-station", target: "hoy", mode: "station", position: { part: "astern", range: 370.4 } } } });
    expect(one({ ...station, kind: "keep-station", mark: "hoy", station_mode: "station", station_part: "beam", station_side: "lee", station_range_words: "half musket shot" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "keep-station", target: "hoy", mode: "station", position: { part: "beam", side: "lee", range: 90 } } } });
    expect(one({ ...station, kind: "keep-station", mark: "hoy", station_mode: "separate", until_words: "out of sight" })).toMatchObject({ kind: "clarify", verb: "keep-station" });
    expect(one({ ...station, kind: "keep-station", mark: "hoy" })).toMatchObject({ kind: "clarify", verb: "keep-station" });
    expect(one({ ...station, kind: "lay-aboard", mark: "hoy", side: "larboard" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "lay-aboard", target: "hoy", side: "larboard" } } });
  });

  it("tells the model which marks are vessels, and who 'her' is", () => {
    expect(modelRequestKey("match her speed", ctx).situation).toContain('Vessels in sight: "hoy". "Her", with no vessel named, means "hoy".');
    const two = { ...ctx, vessels: ["hoy", "boat"] };
    expect(modelRequestKey("match her speed", two).situation).toContain('Vessels in sight: "hoy", "boat". "Her" alone names no one of them.');
    expect(modelRequestKey("match her speed", { ...ctx, vessels: undefined }).situation).toContain("Vessels in sight: none.");
    expect(modelRequestKey("close on her", ctx).system).toContain('"Which vessel, sir, the hoy or the cutter?"');
  });

  it("turns a missing value into a question rather than an order", () => {
    const r = toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, kind: "steer" }] });
    expect(r).toMatchObject({ kind: "clarify", verb: "steer" });
  });

  it("passes through questions and non-orders", () => {
    expect(toReply({ kind: "clarify", clarify_about: "round", reason: "none", words: "Which mark, sir?", orders: [] }))
      .toEqual({ kind: "clarify", verb: "round", question: "Which mark, sir?" });
    expect(toReply({ kind: "no-order", clarify_about: null, reason: "greeting", words: "Sir?", orders: [] })).toEqual({ kind: "no-order", message: "Sir?" });
  });

  it("keys a request by the line, the context and the prompt", () => {
    expect(modelRequestKey("tack", ctx)).not.toEqual(modelRequestKey("wear", ctx));
  });
});

/** The orders on deck from the model (every-order-understood.md, O5): one kind for each closed value, the rest in detail_words. */
describe("the orders on deck from the model", () => {
  const deck = (kind: ModelOutput["orders"][number]["kind"], detail = "", mark: string | null = null) =>
    toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, kind, detail_words: detail, mark }] });
  const intent = (i: unknown) => ({ kind: "directive", directive: { intent: i } });

  it("reads a side, a shot, fresh powder, a boat and the sails from the captain's words", () => {
    expect(deck("run-out-guns", "starboard")).toEqual(intent({ kind: "guns", work: "run-out", side: "starboard" }));
    expect(deck("load-guns", "grape shot")).toEqual(intent({ kind: "load", shot: "grape" }));
    expect(deck("load-guns", "fresh powder")).toEqual(intent({ kind: "load", fresh: true }));
    expect(deck("hoist-out-boat", "the launch")).toEqual(intent({ kind: "hoist", way: "out", boat: "launch" }));
    expect(deck("hoist-in-boat")).toEqual(intent({ kind: "hoist", way: "in", boat: "first-cutter" }));
    expect(deck("back-sails", "the main topsail")).toEqual(intent({ kind: "trim-sail", work: "back", groups: ["main"] }));
    expect(deck("fire-as-they-bear", "", "cask")).toEqual(intent({ kind: "fire", how: "as-they-bear", target: "cask" }));
  });

  it("backs several masts, lays all aback, and reads 'at once' (laying-aback.md, L5)", () => {
    expect(deck("back-sails", "the main and mizzen topsails")).toEqual(intent({ kind: "trim-sail", work: "back", groups: ["main", "mizzen"] }));
    expect(deck("back-sails", "the topsails")).toEqual(intent({ kind: "trim-sail", work: "back", groups: ["main", "mizzen"] }));
    expect(deck("back-sails", "the fore topsail, at once")).toEqual(intent({ kind: "trim-sail", work: "back", groups: ["fore"], atOnce: true }));
    expect(deck("back-sails", "all")).toEqual(intent({ kind: "trim-sail", work: "stop" }));
    expect(deck("back-sails", "everything, this instant")).toEqual(intent({ kind: "trim-sail", work: "stop", atOnce: true }));
  });

  it("takes the questions to the master about the con as orders (the-con.md)", () => {
    expect(deck("ask-con")).toEqual(intent({ kind: "ask", about: "con" }));
    expect(deck("ask-intentions")).toEqual(intent({ kind: "ask", about: "intentions" }));
  });

  it("asks when a value the order needs is not given, naming the order it is", () => {
    expect(deck("aim-guns")).toMatchObject({ kind: "clarify", verb: "aim" });
    expect(deck("back-sails", "")).toMatchObject({ kind: "clarify", verb: "trim-sail" });
    expect(deck("back-sails", "the spanker")).toMatchObject({ kind: "clarify", verb: "trim-sail" });
    expect(toReply({ kind: "clarify", clarify_about: "fire-broadside", reason: "none", words: "Which side, sir?", orders: [] })).toMatchObject({ verb: "fire" });
  });

  it("writes the officer's refusal in code from the reason, whatever words the model sends", () => {
    const no = (reason: ModelOutput["reason"], words: string) => toReply({ kind: "no-order", clarify_about: null, reason, words, orders: [] });
    expect(no("not-an-order", "The gunner says the starboard battery is foul, sir, and I'll see to it.")).toEqual({ kind: "no-order", message: "Begging your pardon, sir, that is not an order I can carry out from the quarterdeck." });
    expect(no("question", "We're making six knots, sir.")).toEqual({ kind: "no-order", message: "You'd best ask that of the officer who keeps that reckoning, sir." });
    expect(no("greeting", "Good morning, sir.")).toEqual({ kind: "no-order", message: "Good morning, sir." });
    expect(no("greeting", "Good morning, sir. The wind has backed two points and we're making 6 knots.")).toEqual({ kind: "no-order", message: "Sir." });
  });
});
