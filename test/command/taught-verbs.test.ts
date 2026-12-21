/**
 * The orders Jev and the model were taught for alongside by hand (docs/design/alongside-by-hand.md,
 * A7): steering a vessel's course, a speed of our own, a speed over or under hers, following her,
 * and her side named by the wind. Jev names the order; code reads its values (decide.ts). The
 * model returns fields (model.ts). Both with stubbed answers: the live answers are in the
 * commands fixture's recordings.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { decide } from "../../src/command/decide.ts";
import { VERBS, type JevAnswers, type Verb } from "../../src/command/jev.ts";
import { ModelOutputSchema, toReply, type ModelOutput } from "../../src/command/model.ts";
import { normalise } from "../../src/command/normalise.ts";

const CTX: ParseContext = {
  presets: ["topsails", "plain sail"],
  marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }, { id: "buoy", name: "the hoy's buoy", aliases: ["mooring buoy"] }],
  vessels: ["hoy"],
  quarry: "hoy",
};
/** Jev sure of one order, and that it is an order about sailing. */
const sure = (verb: Verb): JevAnswers => ({
  verb: { choice: verb, probabilities: Object.fromEntries(VERBS.map((v) => [v, v === verb ? 0.96 : 0.04 / (VERBS.length - 1)])) as Record<Verb, number> },
  question: 0.01, negated: 0.01, offTopic: 0.01, multi: 0.01,
});
const read = (verb: Verb, line: string) => decide(normalise(line).text, sure(verb), CTX, { single: true });
const exact = (intent: unknown) => ({ status: "exact", intent });

describe("Jev names the order, code reads its values", () => {
  it("steer her course, with her speed if the words say so", () => {
    expect(read("match_course", "get on the same heading as the hoy")).toEqual(exact({ kind: "match-course", target: "hoy" }));
    expect(read("match_course", "go the way she goes")).toEqual(exact({ kind: "match-course", target: "hoy" }));
    expect(read("match_course", "do as the hoy does for course and speed")).toEqual(exact({ kind: "match-course", target: "hoy", speed: true }));
  });
  it("a buoy is no vessel to steer the course of: he asks which vessel", () => {
    expect(read("match_course", "steer as the mooring buoy does")).toMatchObject({ status: "clarify" });
  });

  it("a speed of our own", () => {
    expect(read("keep_speed", "i want four knots out of her")).toEqual(exact({ kind: "keep-speed", kn: 4 }));
    expect(read("keep_speed", "let her run at 5.5 knots and no more")).toEqual(exact({ kind: "keep-speed", kn: 5.5 }));
    expect(read("keep_speed", "hold a steady speed")).toMatchObject({ status: "clarify", question: "What speed, sir?" });
    expect(read("keep_speed", "forty knots").status).not.toBe("exact"); // no frigate makes forty: up a tier
  });
  it("a speed of our own with a distance in the words is asked about, not read short (T148)", () => {
    expect(read("keep_speed", "make four knots for two miles")).toMatchObject({ status: "clarify", verb: "keep-speed" });
  });

  it("so many knots over her speed, or under it", () => {
    const gain = (gainKn: number) => exact({ kind: "keep-station", target: "hoy", mode: "match", gainKn });
    expect(read("keep_station", "keep us half a knot quicker than the hoy")).toEqual(gain(0.5));
    expect(read("keep_station", "i want a knot in hand over the hoy")).toEqual(gain(1));
    expect(read("keep_station", "stay a knot slower than her")).toEqual(gain(-1));
    expect(read("keep_station", "let the hoy gain half a knot on us")).toEqual(gain(-0.5));
  });
  it("closing at a rate is still closing, and matching her speed still matching", () => {
    expect(read("keep_station", "close on the hoy at a knot")).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "close", rateKn: 1 }));
    expect(read("keep_station", "keep pace with the hoy")).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "match" }));
  });

  it("follow her: the master's station two cables astern", () => {
    const astern = exact({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "astern", range: 370.4 } });
    expect(read("keep_station", "trail the hoy")).toEqual(astern);
    expect(read("keep_station", "just follow the hoy wherever she goes")).toEqual(astern);
    expect(read("keep_station", "tag along behind the hoy")).toEqual(astern);
    expect(read("keep_station", "follow the hoy a cable astern")).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "astern", range: 185.2 } }));
  });

  it("lay her aboard on a side of her named by the wind, or by name", () => {
    expect(read("lay_aboard", "put us against the hoy's weather side")).toEqual(exact({ kind: "lay-aboard", target: "hoy", of: "weather" }));
    expect(read("lay_aboard", "bring us up against her to leeward")).toEqual(exact({ kind: "lay-aboard", target: "hoy", of: "lee" }));
    expect(read("lay_aboard", "take her on her starboard side")).toEqual(exact({ kind: "lay-aboard", target: "hoy", side: "starboard" }));
    expect(read("lay_aboard", "run us in against the hoy, starboard side to")).toEqual(exact({ kind: "lay-aboard", target: "hoy", side: "larboard" }));
    expect(read("lay_aboard", "run us in against the hoy")).toEqual(exact({ kind: "lay-aboard", target: "hoy" }));
  });
});

describe("the model's fields for the same orders", () => {
  // The API refuses a schema with more than 16 fields of a union type. It counted 15 in this
  // schema as it stood with 17 fields that may be null, and 19 (refused) with four more. So no
  // more may be added: a new order shares a field, or its field is not nullable.
  it("the schema has no more fields that may be null than the API accepted", () => {
    const order = ModelOutputSchema.shape.orders.element.shape, top = ModelOutputSchema.shape;
    const nullable = [...Object.values(order), ...Object.values(top)].filter((f) => f.safeParse(null).success).length;
    expect(nullable).toBeLessThanOrEqual(17);
  });

  const blank = { course_kind: null, degrees: null, tack: null, preset: null, sail_work: null, sails: null, bearing: null, distance_nm: null, mark: null, side: null,
    station_mode: null, rate_kn: null, until_words: null, station_part: null, station_side: null, station_range_words: null,
    with_speed: false, detail_words: "" };
  const one = (o: Partial<ModelOutput["orders"][number]> & { kind: ModelOutput["orders"][number]["kind"] }) =>
    toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, ...o }] });
  const intent = (i: unknown) => ({ kind: "directive", directive: { intent: i } });

  it("match-course, keep-speed, a gain, her side by the wind", () => {
    expect(one({ kind: "match-course", mark: "hoy" })).toEqual(intent({ kind: "match-course", target: "hoy" }));
    expect(one({ kind: "match-course", mark: "hoy", with_speed: true })).toEqual(intent({ kind: "match-course", target: "hoy", speed: true }));
    expect(one({ kind: "keep-speed", rate_kn: 4 })).toEqual(intent({ kind: "keep-speed", kn: 4 }));
    expect(one({ kind: "keep-station", mark: "hoy", station_mode: "match", rate_kn: -0.5 })).toEqual(intent({ kind: "keep-station", target: "hoy", mode: "match", gainKn: -0.5 }));
    expect(one({ kind: "keep-station", mark: "hoy", station_mode: "match", rate_kn: 0 })).toEqual(intent({ kind: "keep-station", target: "hoy", mode: "match" }));
    expect(one({ kind: "keep-station", mark: "hoy", station_mode: "match" })).toEqual(intent({ kind: "keep-station", target: "hoy", mode: "match" }));
    expect(one({ kind: "lay-aboard", mark: "hoy", station_side: "weather" })).toEqual(intent({ kind: "lay-aboard", target: "hoy", of: "weather" }));
    expect(one({ kind: "lay-aboard", mark: "hoy", side: "starboard", station_side: "lee" })).toEqual(intent({ kind: "lay-aboard", target: "hoy", side: "starboard" }));
    expect(one({ kind: "lay-aboard", mark: "hoy", station_side: "larboard" })).toEqual(intent({ kind: "lay-aboard", target: "hoy" }));
  });
  it("an order with its value missing is a question back about that order", () => {
    expect(one({ kind: "keep-speed" })).toMatchObject({ kind: "clarify", verb: "keep-speed" });
    expect(one({ kind: "match-course" })).toMatchObject({ kind: "clarify", verb: "match-course" });
  });
});
