import { describe, expect, it } from "vitest";
import { modelRequestKey, toReply, type ModelOutput } from "../../src/command/model.ts";
import { loadCorpus } from "./corpus.ts";

const ctx = loadCorpus().context;
const blank = { course_kind: null, degrees: null, tack: null, preset: null, sail_work: null, sails: null, bearing: null, distance_nm: null, mark: null, side: null,
  station_mode: null, rate_kn: null, until_words: null, station_part: null, station_side: null, station_range_words: null,
  gain_kn: null, speed_kn: null, with_speed: null, side_by_wind: null };

describe("the model's structured output as a reply", () => {
  it("chains a sequence of orders", () => {
    const out: ModelOutput = {
      kind: "directive", clarify_about: null, words: "Aye aye, sir.",
      orders: [{ ...blank, kind: "tack" }, { ...blank, kind: "make-for", mark: "1" }],
    };
    expect(toReply(out)).toEqual({
      kind: "directive", directive: { intent: { kind: "tack" }, then: { intent: { kind: "make-for", target: "1" } } },
    });
  });

  it("reads courses, sail plans and marks", () => {
    const one = (o: Partial<ModelOutput["orders"][number]>) =>
      toReply({ kind: "directive", clarify_about: null, words: "", orders: [{ ...blank, kind: "steer", ...o }] });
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
      toReply({ kind: "directive", clarify_about: null, words: "", orders: [{ ...blank, ...o } as ModelOutput["orders"][number]] });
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
    const r = toReply({ kind: "directive", clarify_about: null, words: "", orders: [{ ...blank, kind: "steer" }] });
    expect(r).toMatchObject({ kind: "clarify", verb: "steer" });
  });

  it("passes through questions and non-orders", () => {
    expect(toReply({ kind: "clarify", clarify_about: "round", words: "Which mark, sir?", orders: [] }))
      .toEqual({ kind: "clarify", verb: "round", question: "Which mark, sir?" });
    expect(toReply({ kind: "no-order", clarify_about: null, words: "Sir?", orders: [] })).toEqual({ kind: "no-order", message: "Sir?" });
  });

  it("keys a request by the line, the context and the prompt", () => {
    expect(modelRequestKey("tack", ctx)).not.toEqual(modelRequestKey("wear", ctx));
  });
});
