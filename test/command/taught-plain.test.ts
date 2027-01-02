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
    const r = await interpret("have the bottom let go of us, then steer north", SEA, { jev: doubtful });
    expect(r.reply).toMatchObject({ kind: "clarify" });
  });
});

/** Jev's own shares, as the live run of 2026-12-31 gave them: what a plain word in the line settles against them. */
describe("mended in the words after the live run", () => {
  const torn = (line: string, shares: Partial<Record<Verb, number>>, more: Partial<JevAnswers> = {}, ctx = SEA) => {
    const verb = Object.entries(shares).sort((x, y) => y[1] - x[1])[0]![0] as Verb;
    const a: JevAnswers = { verb: { choice: verb, probabilities: { ...Object.fromEntries(VERBS.map((v) => [v, 0])), ...shares } as Record<Verb, number> }, question: 0.03, negated: 0.1, offTopic: 0.05, multi: 0.2, ...more };
    return decide(normalise(line).text, a, ctx, { single: true });
  };
  it("a word across the water is a hail, and no call for her boat", () => {
    expect(torn("have a word across the water with the hoy", { hail_for_boat: 0.93 })).toEqual(exact({ kind: "hail-boat", vessel: "hoy", only: true }));
    expect(torn("have her come across to us", { hail_for_boat: 0.93 })).toEqual(exact({ kind: "hail-boat" }));
  });
  it("fire held is an order, however much it sounds like a refusal", () => {
    expect(torn("hold off shooting till we're right on top of her", { fire_as_they_bear: 0.54, cease_fire: 0.29 }, { negated: 0.97 })).toEqual(exact({ kind: "fire", how: "as-they-bear", within: "effective" }));
    expect(torn("have the guns ready and wait for my word to fire", { fire_broadside: 0.78, wait_for: 0.05 }, { negated: 0.9 })).toEqual(exact({ kind: "fire", how: "held" }));
    // An order whose reading has no room for the holding is never carried out for one that has: she would fire at once.
    for (const v of ["fire_broadside", "fire_chasers", "engage"] as const) expect(torn("hold off till we're close to the hoy", { [v]: 0.97 }, { negated: 0.95 }).status, v).not.toBe("exact");
    // Nor is the word turned about: told to wait for nobody, they are not held.
    for (const line of ["don't wait for my word, fire", "never mind waiting for my word", "don't cease fire until we're close"]) for (const v of ["fire_as_they_bear", "cease_fire", "fire_broadside"] as const) expect(torn(line, { [v]: 0.97 }, { negated: 0.95 }).status, `${line}: ${v}`).not.toBe("exact");
    // With "don't" in it Jev may be as sure of firing: it is never carried out unasked.
    expect(torn("don't fire till we're close", { fire_as_they_bear: 0.97 }, { negated: 0.97 }).status).toBe("clarify");
  });
  it("turned till the guns bear is to fire, and not the other tack", () => {
    expect(torn("wheel her round till we can hit the hoy with the guns", { yaw_to_fire: 0.5, wear: 0.42 })).toEqual(exact({ kind: "yaw", target: "hoy" }));
    expect(torn("wheel her round till we can hit the hoy with the guns", { wear: 0.5, yaw_to_fire: 0.42 })).toEqual(exact({ kind: "yaw", target: "hoy" }));
    expect(torn("wear her round", { wear: 0.9 })).toEqual(exact({ kind: "wear" }));
  });
  it("a berth clear of the banks is outside them, unless she is too near one", () => {
    expect(torn("find us a berth clear of the banks and let the boats see to it", { shift_berth: 0.49, come_to_anchor: 0.47 }, {}, NIGHT)).toEqual(exact({ kind: "anchor", what: "come-to", outside: true }));
    expect(torn("we're too near, find us a berth clear of the bank", { shift_berth: 0.9 }, {}, NIGHT)).toEqual(exact({ kind: "anchor", what: "shift" }));
  });
  it("a sail chased is a vessel, and no canvas of ours", () => {
    expect(torn("chase the weathermost lug-rigged sail", { handle_sail: 0.78, keep_station: 0.05 }, {}, TWO)).toMatchObject({ status: "clarify", question: expect.stringMatching(/^Which vessel, sir/) });
  });
});

describe("read with nobody to ask, of the lines that Jev was unsure of", () => {
  it.each<[string, unknown]>([
    ["get the hook up", { kind: "anchor", what: "weigh" }],
    ["swing her bows through the wind", { kind: "tack" }],
    ["haul in some of the sails", { kind: "shift-sail", by: "less" }],
    ["catch that hoy up", { kind: "keep-station", target: "hoy", mode: "close" }],
  ])("%s", (line, intent) => expect(interpretOffline(line, SEA).reply).toMatchObject({ kind: "directive", directive: { intent } }));
});

describe("to be told of the marks is an order of its own, and no aside to the officer", () => {
  const marks = { classify: () => { const a = answer("wait_for_angle"); return Promise.resolve(a); } } satisfies Classifier;
  it.each(["weigh anchor, then give me a shout as the two marks line up"])("%s", async (line) => {
    // Nobody to ask: he does not understand, and never does the half of it in silence.
    expect(interpretOffline(line, SEA).unresolved).toBe(true);
    expect((await interpret(line, SEA, { jev: marks })).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "anchor", what: "weigh" }, then: { intent: { kind: "measure", what: "wait" } } } });
  });
  it("and is read with nobody to ask, where it is said as the lexicon says it (2027-01-01)", () => {
    expect(interpretOffline("get the hook up, then sing out as the marks come in line", SEA).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "anchor", what: "weigh" }, then: { intent: { kind: "measure", what: "wait" } } } });
  });
  it("a word to the officer about the order itself is still let go", () => {
    expect(interpretOffline("weigh anchor, and give me a shout when it's done", SEA).reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "anchor", what: "weigh" } } });
  });
});
