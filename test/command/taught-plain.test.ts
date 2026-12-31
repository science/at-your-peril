/**
 * Plain wordings put to Jev at the re-record of 2026-12-31, before mission 2's playtest (docs/review/rerecord-queue.md): what newcomers typed in the first command, the lessons and the
 * pilot's channel. Jev names the order and the words give its values, with stubbed answers; his own answers are in the commands fixture's recordings.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { decide } from "../../src/command/decide.ts";
import { interpret, interpretOffline } from "../../src/command/interpret.ts";
import { VERBS, type Classifier, type JevAnswers, type Verb } from "../../src/command/jev.ts";
import { normalise } from "../../src/command/normalise.ts";

const SEA: ParseContext = { presets: ["topsails"], marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }], vessels: ["hoy"] };
const TWO: ParseContext = { presets: ["topsails"], marks: [{ id: "brig", name: "the brig", aliases: ["brig"] }, { id: "lugger", name: "the lugger", aliases: ["lugger"] }], vessels: ["brig", "lugger"], quarry: "brig" };
const NIGHT: ParseContext = { presets: ["topsails"], marks: [{ id: "cove", name: "the cove", aliases: [], place: true }, { id: "entry", name: "the entry", aliases: [], place: true }], service: "land", soldiers: true };
const answer = (verb: Verb, question = 0.01): JevAnswers => ({
  verb: { choice: verb, probabilities: Object.fromEntries(VERBS.map((v) => [v, v === verb ? 0.96 : 0.04 / (VERBS.length - 1)])) as Record<Verb, number> },
  question, negated: 0.01, offTopic: 0.01, multi: 0.01,
});
const read = (line: string, verb: Verb, ctx = SEA, question = 0.01) => decide(normalise(line).text, answer(verb, question), ctx, { single: true });
const exact = (intent: unknown) => ({ status: "exact", intent });

describe("the six plain lines, once Jev has the order", () => {
  it.each<[string, Verb, unknown]>([
    ["hold her here till she's lost her way", "wait_for", { kind: "wait-for", what: "way" }],
    ["give me a shout as the two marks line up", "wait_for_angle", { kind: "measure", what: "wait" }],
    ["give me a shout as the two marks line up", "ask_marks", { kind: "measure", what: "wait" }],
    ["speak that stranger for me", "hail_for_boat", { kind: "hail-boat", vessel: "hoy", only: true }],
    ["give the cutter a shout", "hail_for_boat", { kind: "hail-boat", only: true, boat: "first-cutter" }],
    ["get that ship to show us who she is", "make_of", { kind: "make-of", vessel: "hoy", flag: true, asked: true }],
    ["get that ship to show us her flag", "hoist_colours", { kind: "make-of", vessel: "hoy", flag: true, asked: true }],
    ["have the hoy put up her colours for us", "hail_for_boat", { kind: "make-of", vessel: "hoy", flag: true, asked: true }],
  ])("%s (%s)", (line, verb, intent) => expect(read(line, verb)).toEqual(exact(intent)));

  it("asked, and not ordered", () => {
    expect(read("what's to be said back to them?", "ask_signal", SEA, 0.97)).toEqual(exact({ kind: "ask", about: "signal", of: "answer" }));
    expect(read("what's to be said back to them?", "answer_signal", SEA, 0.97)).toEqual(exact({ kind: "ask", about: "signal", of: "answer" }));
    expect(read("remind me what the hoy signalled", "ask_signal", SEA, 0.97)).toEqual(exact({ kind: "ask", about: "signal" }));
    expect(read("whose colours is the hoy wearing", "make_of", SEA, 0.97)).toEqual(exact({ kind: "make-of", vessel: "hoy", flag: true }));
  });

  it("a boat sent for is hailed for as before, and an order to a boat of ours is none for a stranger", () => {
    expect(read("sing out to her to lower her own boat and send it across", "hail_for_boat")).toEqual(exact({ kind: "hail-boat" }));
    expect(read("call across to the hoy for her papers", "hail_for_boat")).toEqual(exact({ kind: "hail-boat", vessel: "hoy" }));
    expect(read("sing out to the jolly boat", "hail_for_boat")).toEqual(exact({ kind: "hail-boat", only: true, boat: "jolly-boat" }));
  });

  it("our own colours are hoisted still", () => {
    expect(read("let them see our colours", "hoist_colours")).toEqual(exact({ kind: "colours", show: "own" }));
    expect(read("get the French flag up", "hoist_colours")).toEqual(exact({ kind: "colours", show: "french" }));
  });
});

describe("her berth shifted", () => {
  it.each<[string, Verb]>([
    ["find her a better berth than this", "shift_berth"],
    ["she's too close to the sand, anchor her somewhere better", "come_to_anchor"],
    ["she's too close to the sand, anchor her somewhere better", "weigh_anchor"],
  ])("%s (%s)", (line, verb) => expect(read(line, verb, NIGHT)).toEqual(exact({ kind: "anchor", what: "shift" })));
  it("a berth outside the sands is an anchorage still", () => {
    expect(read("find us a berth clear of the banks and let the boats see to it", "come_to_anchor", NIGHT)).toEqual(exact({ kind: "anchor", what: "come-to", outside: true }));
  });
});

describe("a newcomer's fight", () => {
  it.each<[string, Verb, unknown]>([
    ["hold off shooting till we're right on top of her", "cease_fire", { kind: "fire", how: "as-they-bear", within: "effective" }],
    ["hold off shooting till we're right on top of her", "fire_as_they_bear", { kind: "fire", how: "as-they-bear", within: "effective" }],
    ["stop shooting", "cease_fire", { kind: "cease-fire" }],
    ["get everyone to the cannons", "man_guns", { kind: "man-guns", from: "work" }],
    ["get everyone to the cannons", "beat_to_quarters", { kind: "man-guns", from: "work" }],
    ["how bad is the damage to the hoy", "ask_damage", { kind: "make-of", vessel: "hoy" }],
  ])("%s (%s)", (line, verb, intent) => expect(read(line, verb, SEA, line.startsWith("how") ? 0.97 : 0.01)).toEqual(exact(intent)));

  it("ramming is asked about: no ship of the time is laid aboard bows first", () => {
    for (const verb of ["lay_aboard", "engage", "keep_station", "make_for"] as const)
      expect(read("ram the hoy", verb)).toMatchObject({ status: "clarify", verb: "lay-aboard", confirm: { kind: "lay-aboard", target: "hoy" } });
  });

  it("a side named with a broadside is asked about: neither the turn nor the side is dropped", () => {
    for (const verb of ["fire_broadside", "yaw_to_fire", "alter_course"] as const)
      expect(read("turn to starboard and give her a broadside", verb)).toMatchObject({ status: "clarify", verb: "yaw", confirm: { kind: "yaw" } });
  });

  it("a vessel told by where she lies, or by her size, is asked for when the words settle none of several", () => {
    for (const [line, verb] of [["chase the weathermost lug-rigged sail", "keep_station"], ["sail towards the sail on the right", "make_for"], ["go in and fight the smaller of the two", "engage"]] as const)
      expect(read(line, verb, TWO)).toMatchObject({ status: "clarify", question: expect.stringMatching(/^Which vessel, sir/) });
    // With her named, or one in sight, there is nothing to ask.
    expect(read("get after the brig on the right", "keep_station", TWO)).toEqual(exact({ kind: "keep-station", target: "brig", mode: "close" }));
  });
});

describe("told to somebody else, or of no use in the ship", () => {
  it("an officer told to wait for a hand held up is no order to lie to", () => {
    expect(read("tell him to wait for Mademoiselle Corlay's hand", "wait_for", NIGHT).status).toBe("clarify");
  });
  it.each(["make for the beach", "make for the shore", "steer for the land"])("%s, off a coast by day or night: the master stands in, and names no mark", (line) => {
    const r = interpretOffline(line, NIGHT);
    expect(r.reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "stand-in" } } });
  });
});

describe("orders joined by then, each read by Jev", () => {
  const by = (said: Record<string, Verb>): Classifier => ({ classify: (clause) => { const v = said[clause]; if (!v) throw new Error(`asked of "${clause}"`); return Promise.resolve(answer(v)); } });
  it("each is put in its turn, in the captain's own words", async () => {
    const jev = by({ "get the hook up": "weigh_anchor", "give me a shout as the 2 marks line up": "wait_for_angle" });
    const r = await interpret("Get the hook up, then pull her a cable to the north, then drop the hook again", SEA, { jev });
    expect(r.reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "anchor", what: "weigh" }, then: { intent: { kind: "steer", distanceNm: 0.1 }, then: { intent: { kind: "anchor", what: "let-go" }, turn: "drop the hook again" } } } });
  });
  it("one of them doubtful, he is asked of that one, and nothing is begun", async () => {
    const doubtful: Classifier = { classify: () => { const a = answer("weigh_anchor"); a.verb.probabilities.weigh_anchor = 0.5; a.verb.probabilities.heave_in_cable = 0.4; return Promise.resolve(a); } };
    const r = await interpret("get the hook up, then steer north", SEA, { jev: doubtful });
    expect(r.reply).toMatchObject({ kind: "clarify" });
  });
});
