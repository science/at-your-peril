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
