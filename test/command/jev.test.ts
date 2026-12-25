import { describe, expect, it } from "vitest";
import { interpret } from "../../src/command/interpret.ts";
import { jevQuestions, VERBS, type Classifier, type JevAnswers, type Verb } from "../../src/command/jev.ts";
import { loadCorpus } from "./corpus.ts";

const ctx = loadCorpus().context;

/** A classifier that gives fixed answers and counts its calls. */
function stub(verb: Partial<Record<Verb, number>>, extra: Partial<JevAnswers> = {}) {
  const calls: string[] = [];
  const probabilities = Object.fromEntries(VERBS.map((v) => [v, verb[v] ?? 0])) as Record<Verb, number>;
  const choice = (Object.entries(probabilities).sort((a, b) => b[1] - a[1])[0]![0]) as Verb;
  const c: Classifier = {
    async classify(clause) {
      calls.push(clause);
      return { verb: { choice, probabilities }, question: 0.1, negated: 0.1, offTopic: 0.1, multi: 0.1, ...extra };
    },
  };
  return { c, calls };
}

describe("the Jev questions", () => {
  it("ask for the verb, whether it is an order at all, whether there are several, and the mark and sail plan", () => {
    const q = jevQuestions(ctx);
    expect(Object.keys(q.verb.criteria)).toEqual([...VERBS]);
    for (const k of ["question", "negated", "offTopic"] as const) expect(q[k].type).toBe("noul");
    expect(q.multi.type).toBe("noul");
    expect(Object.keys(q.mark!.criteria)).toEqual(["none", "mark:boat", "mark:pin", "mark:1", "mark:2", "mark:3", "mark:hoy"]);
    expect(Object.keys(q.preset!.criteria)).toEqual(["none", ...ctx.presets]);
  });
});

describe("the layered parse with a classifier", () => {
  it("does not ask Jev when the lexicon is exact", async () => {
    const { c, calls } = stub({ tack: 1 });
    const r = await interpret("steer 330", ctx, { jev: c });
    expect(r.tier).toBe("lexicon");
    expect(calls).toEqual([]);
  });

  it("takes the standing order to carry all the sail she can, which names no sail plan", async () => {
    const { c } = stub({ carry_sail: 0.9 });
    const r = await interpret("let her have as much sail as she'll stand", ctx, { jev: c });
    expect(r.reply).toEqual({ kind: "directive", directive: { intent: { kind: "carry-sail" } } });
  });

  it("takes Jev's verb and reads the course in code", async () => {
    const { c, calls } = stub({ steer_course: 0.95 });
    const r = await interpret("steeer 330", ctx, { jev: c });
    expect(calls).toEqual(["steeer 330"]);
    expect(r.tier).toBe("jev");
    expect(r.reply).toEqual({ kind: "directive", directive: { intent: { kind: "steer", course: { kind: "absolute", deg: 330 } } } });
  });

  it("reads a relative turn, a luff and a mark once the verb is known", async () => {
    const turn = await interpret("swing her 2 points to starboard", ctx, { jev: stub({ alter_course: 0.9 }).c });
    expect(turn.reply).toMatchObject({ directive: { intent: { course: { kind: "relative", deg: 22.5 } } } });
    const luff = await interpret("edge her up a point", ctx, { jev: stub({ luff: 0.9 }).c });
    expect(luff.reply).toMatchObject({ directive: { intent: { course: { kind: "wind", deg: 11.25 } } } });
    const round = await interpret("take no 1 on our larboard hand", ctx, { jev: stub({ round_mark: 0.9 }).c });
    expect(round.reply).toMatchObject({ directive: { intent: { kind: "round", mark: "1", side: "larboard" } } });
  });

  it("asks which of two orders was meant when Jev is torn between them", async () => {
    const r = await interpret("put her round", ctx, { jev: stub({ tack: 0.5, wear: 0.4 }).c });
    expect(r.reply).toMatchObject({ kind: "clarify", options: ["tack", "wear"] });
    expect((r.reply as { question: string }).question).toMatch(/tack, or wear/i);
  });

  it("names one kind of order once when Jev is torn between two ways of steering", async () => {
    const r = await interpret("let her fall off a little", ctx, { jev: stub({ bear_away: 0.62, luff: 0.26 }).c });
    expect(r.reply).toEqual({ kind: "clarify", verb: "steer", question: "Beg pardon, sir: bear away, or luff?" });
  });

  it("leaves the line unresolved when Jev hears a question, a negated order, or something not about sailing", async () => {
    expect((await interpret("splice the mainbrace", ctx, { jev: stub({ tack: 0.7 }, { offTopic: 0.9 }).c })).unresolved).toBe(true);
    expect((await interpret("how's the pudding", ctx, { jev: stub({ full_and_by: 0.7 }, { question: 0.9 }).c })).unresolved).toBe(true);
    expect((await interpret("don't tack", ctx, { jev: stub({ tack: 0.7 }, { negated: 0.9 }).c })).unresolved).toBe(true);
  });

  it("takes a cancellation as belay even though it reads as negated", async () => {
    const r = await interpret("forget that last order", ctx, { jev: stub({ belay: 0.95 }, { negated: 0.8 }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { kind: "belay" } } });
  });

  it("leaves a line holding several orders to the model", async () => {
    const r = await interpret("go about and once she's round head for no 1", ctx, { jev: stub({ tack: 0.8 }, { multi: 0.9 }).c });
    expect(r.unresolved).toBe(true);
  });

  it("prefers Jev's sail plan when it is confident, over a shorter plan named in the words", async () => {
    const preset = { choice: "all plain sail", probabilities: { "all plain sail": 0.9, "plain sail": 0.1 } };
    const r = await interpret("every stitch of plain sail she'll carry", ctx, { jev: stub({ make_sail: 0.9 }, { preset }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { kind: "make-sail", preset: "all plain sail" } } });
  });

  it("sends up a line with a negation word in it, whatever Jev says", async () => {
    const r = await interpret("do not tack", ctx, { jev: stub({ tack: 0.9 }, { negated: 0.2 }).c });
    expect(r.unresolved).toBe(true);
  });

  it("does not take Jev's middling 'negated' as a negation when no negation word is there", async () => {
    const r = await interpret("hold her right there", ctx, { jev: stub({ steady: 0.9 }, { negated: 0.75 }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { course: { kind: "relative", deg: 0 } } } });
  });

  it("needs Jev to be sure before it calls a line not about sailing", async () => {
    const r = await interpret("scratch that", ctx, { jev: stub({ belay: 0.95 }, { offTopic: 0.72 }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { kind: "belay" } } });
  });

  it("asks which sail plan when the words name one Jev does not rank among its top two", async () => {
    const preset = { choice: "reefed topsails", probabilities: { "reefed topsails": 0.57, "close-reefed topsails": 0.32, topsails: 0.02 } };
    const r = await interpret("reef the topsails right down", ctx, { jev: stub({ make_sail: 1 }, { preset }).c });
    expect(r.reply).toMatchObject({ kind: "clarify", verb: "make-sail" });
    expect((r.reply as { question: string }).question).toMatch(/reefed topsails, or close-reefed topsails/i);
  });

  it("takes the sail plan from the words when Jev ranks it among its top two", async () => {
    const preset = { choice: "reefed topsails", probabilities: { "reefed topsails": 0.39, topsails: 0.24 } };
    const r = await interpret("get her down to topsails", ctx, { jev: stub({ make_sail: 1 }, { preset }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { kind: "make-sail", preset: "topsails" } } });
  });

  it("reads a step of sail when the words name no plan, whatever plan Jev guesses", async () => {
    const preset = { choice: "reefed topsails", probabilities: { "reefed topsails": 0.8, topsails: 0.1 } };
    const r = await interpret("she's labouring, shorten sail a touch", ctx, { jev: stub({ make_sail: 1 }, { preset }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { kind: "shift-sail", by: "less" } } });
    const more = await interpret("we want more canvas on her", ctx, { jev: stub({ make_sail: 1 }).c });
    expect(more.reply).toMatchObject({ directive: { intent: { kind: "shift-sail", by: "more" } } });
  });

  it("takes a lone bare number in a turn as degrees, not a point", async () => {
    const r = await interpret("ease her off the wind 7", ctx, { jev: stub({ bear_away: 1 }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { kind: "steer", course: { kind: "wind", deg: -7 } } } });
  });

  it("asks rather than take an order Jev gives less than 0.7", async () => {
    const r = await interpret("stop by the mark boat", ctx, { jev: stub({ make_for: 0.61, bring_to: 0.36 }).c });
    expect(r.reply).toMatchObject({ kind: "clarify", options: ["make-for", "bring-to"] });
  });

  it("reads the distance to run with the course", async () => {
    const r = await interpret("run 9.3 cables east south east", ctx, { jev: stub({ steer_course: 0.95 }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { course: { kind: "absolute", deg: 112.5 }, distanceNm: 0.93 } } });
    const turn = await interpret("swing her 2 points to starboard for 3 cables", ctx, { jev: stub({ alter_course: 0.95 }).c });
    expect(turn.reply).toMatchObject({ directive: { intent: { course: { kind: "relative", deg: 22.5 }, distanceNm: 0.3 } } });
    const beat = await interpret("work her up five cables to the nor'east", ctx, { jev: stub({ beat_to: 0.95 }).c });
    expect(beat.reply).toMatchObject({ directive: { intent: { kind: "beat-to", bearing: 45, distanceNm: 0.5 } } });
  });

  it.each([
    ["steer 330 at 4 knots", "steer_course", "4 knots"],
    ["keep her on ese for twenty minutes", "steer_course", "20 minutes"],
    ["luff a point for 2 cables", "luff", "2 cables"],
    ["tack in 3 cables", "tack", "3 cables"],
  ] as const)("does not drop a measure the order cannot hold, but asks about it (T148): %s", async (line, verb, said) => {
    const r = await interpret(line, ctx, { jev: stub({ [verb]: 0.95 }).c });
    expect(r.reply.kind).toBe("clarify");
    expect((r.reply as { question: string }).question).toContain(said);
  });

  it("reads a couple of miles as two (T148)", async () => {
    const r = await interpret("hold her on 330 for a couple of miles", ctx, { jev: stub({ steer_course: 0.95 }).c });
    expect(r.reply).toMatchObject({ directive: { intent: { course: { kind: "absolute", deg: 330 }, distanceNm: 2 } } });
  });

  it("asks for the course when Jev hears a steering order with none in it", async () => {
    const r = await interpret("give her a new course", ctx, { jev: stub({ steer_course: 0.9 }).c });
    expect(r.reply).toMatchObject({ kind: "clarify", verb: "steer" });
  });
});

describe("work on named sails, after Jev", () => {
  it("takes the work and the sails from the words when Jev is sure of the verb", async () => {
    const { c } = stub({ handle_sail: 0.9 });
    const r = await interpret("get the t'gallants clewed up smartly now", ctx, { jev: c });
    expect(r.reply).toEqual({ kind: "directive", directive: { intent: { kind: "handle-sail", work: "clew-up", sails: "topgallants" } } });
  });

  it("asks which sails when the words name none", async () => {
    const { c } = stub({ handle_sail: 0.9 });
    const r = await interpret("douse them quick", ctx, { jev: c });
    expect(r.reply).toMatchObject({ kind: "clarify", verb: "handle-sail" });
  });
});

describe("keeping station and laying aboard, after Jev", () => {
  const directive = (intent: Record<string, unknown>) => ({ kind: "directive", directive: { intent } });

  it("reads the kind of station, the rate and the distance from the words", async () => {
    const jev = stub({ keep_station: 0.9 }).c;
    expect((await interpret("gain on the hoy at a knot till we're a cable off", ctx, { jev })).reply)
      .toEqual(directive({ kind: "keep-station", target: "hoy", mode: "close", rateKn: 1, until: 185.2 }));
    expect((await interpret("pull away from the hoy at one knot till 3 cables off", ctx, { jev })).reply)
      .toEqual(directive({ kind: "keep-station", target: "hoy", mode: "separate", rateKn: 1, until: 555.6 }));
    expect((await interpret("follow the hoy two cables astern", ctx, { jev })).reply)
      .toEqual(directive({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "astern", range: 370.4 } }));
    expect((await interpret("pace the hoy", ctx, { jev })).reply).toEqual(directive({ kind: "keep-station", target: "hoy", mode: "match" }));
  });

  it("asks which it is when the words do not say", async () => {
    const r = await interpret("do the business with the hoy", ctx, { jev: stub({ keep_station: 0.9 }).c });
    expect(r.reply).toMatchObject({ kind: "clarify", verb: "keep-station" });
  });

  it("making for a vessel is closing on her", async () => {
    const r = await interpret("run over towards the hoy", ctx, { jev: stub({ make_for: 0.9 }).c });
    expect(r.reply).toEqual(directive({ kind: "keep-station", target: "hoy", mode: "close" }));
  });

  it("making for a point given from a mark: the distance and direction read from the words (J6's UAT)", async () => {
    const r = await interpret("take us up to two cables to the east of the pin", ctx, { jev: stub({ make_for: 0.9 }).c });
    expect(r.reply).toEqual(directive({ kind: "make-for", target: "pin", off: { bearing: 90, nm: 0.2 } }));
  });

  it("torn between making for her and keeping station, a vessel named settles it", async () => {
    const r = await interpret("get after the hoy", ctx, { jev: stub({ make_for: 0.5, keep_station: 0.4 }).c });
    expect(r.reply).toEqual(directive({ kind: "keep-station", target: "hoy", mode: "close" }));
  });

  it("the vessel not plain: he names those in sight", async () => {
    const two = { ...ctx, marks: [...ctx.marks, { id: "cutter", name: "the cutter", aliases: ["cutter"] }], vessels: ["hoy", "cutter"] };
    const question = async (line: string, verb: Verb, c = ctx) => {
      const r = (await interpret(line, c, { jev: stub({ [verb]: 0.9 }).c })).reply;
      expect(r, line).toMatchObject({ kind: "clarify" });
      return (r as { question: string }).question;
    };
    expect(await question("go after her", "keep_station", two)).toBe("Which vessel, sir, the hoy or the cutter?");
    expect(await question("go after the ketch", "keep_station")).toBe("Which vessel, sir? I see only the hoy.");
    expect(await question("put us alongside the brig", "lay_aboard", two)).toBe("Which vessel, sir, the hoy or the cutter?");
    expect(await question("tag along behind the pin buoy", "keep_station")).toBe("The pin buoy is no vessel, sir. Which vessel? I see only the hoy.");
    expect((await interpret("go after her", ctx, { jev: stub({ keep_station: 0.9 }).c })).reply)
      .toEqual(directive({ kind: "keep-station", target: "hoy", mode: "close" }));
  });

  it("lays her aboard, our side to her as said", async () => {
    const jev = stub({ lay_aboard: 0.9 }).c;
    expect((await interpret("lay alonside the hoy", ctx, { jev })).reply).toEqual(directive({ kind: "lay-aboard", target: "hoy" }));
    expect((await interpret("put us alongside the hoy starboard side to", ctx, { jev })).reply)
      .toEqual(directive({ kind: "lay-aboard", target: "hoy", side: "larboard" }));
  });
});
