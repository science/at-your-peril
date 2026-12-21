/**
 * Jev-only orders (jev-only-orders.md, T148): with the model frozen behind a flag, what Jev escalated is mended in
 * code. (b) the words a value reader left unread are read, or asked about; (a) a question back from Jev's top two
 * when it is unsure; (c) questions answered by code; (d) a confirming question for a sure verb under a negation or
 * several orders. With stubbed answers: the live ones are in the commands fixture's recordings.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { decide } from "../../src/command/decide.ts";
import { VERBS, type JevAnswers, type Verb } from "../../src/command/jev.ts";
import { normalise } from "../../src/command/normalise.ts";

const CTX: ParseContext = {
  presets: ["topsails", "plain sail"],
  marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }, { id: "lugger", name: "the lugger", aliases: ["lugger"] }],
  vessels: ["hoy", "lugger"],
};
/** Jev's answer: one verb at p, a second at q if named, the rest spread thin; flags low unless given. */
const jev = (verb: Verb, opts: { p?: number; second?: Verb; q?: number; question?: number; negated?: number; multi?: number } = {}): JevAnswers => {
  const p = opts.p ?? 0.99, q = opts.second ? (opts.q ?? 0) : 0, rest = Math.max(0, 1 - p - q) / (VERBS.length - (opts.second ? 2 : 1));
  return {
    verb: { choice: verb, probabilities: Object.fromEntries(VERBS.map((v) => [v, v === verb ? p : v === opts.second ? q : rest])) as Record<Verb, number> },
    question: opts.question ?? 0.01, negated: opts.negated ?? 0.01, offTopic: 0.01, multi: opts.multi ?? 0.01,
  };
};
const read = (line: string, a: JevAnswers) => decide(normalise(line).text, a, CTX, { single: true });
const exact = (intent: unknown) => ({ status: "exact", intent });

describe("(b) the words a value reader left unread", () => {
  it("reads a half knot, half knot and a quarter knot over or under her speed (the journals)", () => {
    expect(read("set speed a half knot faster than the hoy", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "match", gainKn: 0.5 }));
    expect(read("set speed half knot slower than the hoy", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "match", gainKn: -0.5 }));
    expect(read("set speed 1/4 knot faster than the hoy", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "match", gainKn: 0.25 }));
  });

  it("does not take the yards or a knot tied as a measure", () => {
    // Every yard aback is the quick stop (laying-aback.md, L5), as the lexicon reads "lay all aback".
    expect(read("lay the yards aback", jev("back_sails"))).toEqual(exact({ kind: "trim-sail", work: "stop" }));
    // The mast kept drawing is not backed.
    expect(read("get the main and mizzen yards round aback, and keep the fore drawing", jev("back_sails"))).toEqual(exact({ kind: "trim-sail", work: "back", groups: ["main", "mizzen"] }));
    expect(read("get the bosun's mates aloft to knot and splice what's been cut away", jev("repair"))).toMatchObject({ status: "exact", intent: { kind: "repair" } });
  });

  it("still takes a number of yards as a measure", () => {
    expect(read("lay the yards aback 200 yards off the hoy", jev("back_sails"))).not.toMatchObject({ status: "exact" });
  });

  it("reads a couple of miles as two", () => {
    expect(read("hold her on 330 for a couple of miles", jev("steer_course"))).toEqual(exact({ kind: "steer", course: { kind: "absolute", deg: 330 }, distanceNm: 2 }));
  });

  it("reads a station's distance behind her, off her, short of her and between us", () => {
    expect(read("tuck in behind the hoy, a couple of cables back", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "astern", range: 370.4 } }));
    expect(read("get us two cables off the hoy and sail along parallel to her", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "beam", range: 370.4 } }));
    expect(read("Mr Hale, bring us up two cables off the hoy and keep pace beside her", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "beam", range: 370.4 } }));
    expect(read("creep up on the hoy, a knot quicker than she goes, and stop gaining a cable short of her", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "close", rateKn: 1, until: 185.2 }));
    expect(read("let the hoy draw ahead of us, a knot or so, till there's three cables between us", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "separate", rateKn: 1, until: 555.6 }));
  });

  it("takes the time a ruse is to buy as no value of it", () => {
    expect(read("pretend the halyard's jammed, anything to buy us a few minutes", jev("gain_time"))).toMatchObject({ status: "exact", intent: { kind: "signal", what: "stall" } });
  });

  it("asks about a measure it still cannot place, naming the order and the words", () => {
    const steer = read("steer 330 at 4 knots", jev("steer_course"));
    expect(steer).toMatchObject({ status: "clarify", verb: "steer" });
    expect((steer as { question: string }).question).toMatch(/4 knots/);
    expect(read("steer ESE for twenty minutes", jev("steer_course"))).toMatchObject({ status: "clarify", verb: "steer" });
    expect(read("shadow that lugger off the bow, a cable or so astern of her", jev("keep_station"))).toMatchObject({ status: "clarify", verb: "keep-station" });
  });
});

describe("(a) a question back from Jev's top two when it is unsure", () => {
  it("asks between the two when the second is near enough the first", () => {
    const r = read("let her fall off a little", jev("bear_away", { p: 0.21, second: "keep_station", q: 0.14 }));
    expect(r).toMatchObject({ status: "clarify" });
    expect((r as { question: string }).question).toBe("Beg pardon, sir: bear away, or keep station on her?");
    expect(read("slip the hawser now", jev("tow", { p: 0.44, second: "slip_cable", q: 0.32 }))).toMatchObject({ status: "clarify", options: ["tow", "anchor"] });
  });

  it("asks whether the one order is meant when the second is far behind, with the order kept for a yes", () => {
    expect(read("sound from both sides of the ship", jev("lead_both", { p: 0.66, second: "fire_broadside", q: 0.11 })))
      .toMatchObject({ status: "clarify", verb: "lead", question: "Beg pardon, sir: put a man in each chains?", confirm: { kind: "lead" } });
  });

  it("still sends up a line it barely places", () => {
    expect(read("x1x", jev("steer_course", { p: 0.11, second: "tack", q: 0.05 }))).toMatchObject({ status: "escalate" });
  });
});

describe("(d) a confirming question for a sure verb under a negation or several orders", () => {
  it("asks whether the order it is sure of is meant, the order kept for a yes", () => {
    expect(read("no more firing", jev("cease_fire", { p: 1, negated: 0.92 }))).toMatchObject({ status: "clarify", question: "Beg pardon, sir: cease firing?", confirm: { kind: "cease-fire" } });
    expect(read("not a glimmer to show from this ship tonight", jev("darken_ship", { p: 0.97 }))).toMatchObject({ status: "clarify", confirm: { kind: "lights" } });
    expect(read("open the ports and run the guns out", jev("run_out_guns", { p: 1, multi: 0.81 }))).toMatchObject({ status: "clarify", confirm: { kind: "guns", work: "run-out" } });
  });

  it("sends up a negation it is not sure of", () => {
    expect(read("don't waste shot beyond effective range", jev("fire_as_they_bear", { p: 0.88, second: "cease_fire", q: 0.05 }))).toMatchObject({ status: "escalate" });
  });
});

describe("(c) questions answered by code", () => {
  it("answers a question Jev places among its question verbs at 0.4 or more", () => {
    expect(read("have we touched bottom", jev("ask_aground", { p: 0.6, second: "ask_depth", q: 0.16, question: 0.96 }))).toEqual(exact({ kind: "ask", about: "aground" }));
    expect(read("how much water does the ship need under her", jev("ask_draught", { p: 0.53, second: "ask_depth", q: 0.43, question: 0.96 }))).toEqual(exact({ kind: "ask", about: "draught" }));
    expect(read("how would you handle her now?", jev("ask_advice", { p: 0.6, second: "ask_intentions", q: 0.1, question: 0.94 }))).toEqual(exact({ kind: "ask", about: "advice" }));
  });

  it("still sends up a question it barely places, or one whose top verb is an order", () => {
    expect(read("who have you taken off their quarters, and what for", jev("ask_work", { p: 0.17, second: "beat_to_quarters", q: 0.14, question: 0.96 }))).toMatchObject({ status: "escalate" });
    expect(read("are we at quarters yet", jev("beat_to_quarters", { p: 0.93, question: 0.95 }))).toMatchObject({ status: "escalate" });
  });
});

describe("(a) not for a word alone", () => {
  it("leaves a single word not understood: a game control mistyped ('unpause', 'resme') is no order to ask about", () => {
    expect(read("unpause", jev("belay", { p: 0.42, second: "under_way", q: 0.05 }))).toMatchObject({ status: "escalate" });
    expect(read("resumes", jev("make_sail", { p: 0.54, second: "handle_sail", q: 0.2 }))).toMatchObject({ status: "escalate" });
  });
});
