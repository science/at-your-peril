/**
 * Keeping station (docs/design/keeping-station.md, K6), read offline: match her speed, keep station
 * on her, close on her, separate from her, with rates, distances and "until". Its own context, with
 * the hoy in sight, as for laying aboard: the commands fixture's context is the one the recorded
 * answers are filed under.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { parseClause } from "../../src/command/lexicon.ts";
import { normalise } from "../../src/command/normalise.ts";
import { findStationDistance } from "../../src/command/slots.ts";

const CTX: ParseContext = {
  presets: ["topsails", "plain sail", "close-reefed topsails"],
  marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }, { id: "buoy", name: "the hoy's buoy", aliases: ["mooring buoy"] }],
  vessels: ["hoy"],
};
const parse = (line: string, ctx: ParseContext = CTX) => parseClause(normalise(line).text, ctx);
const exact = (intent: Record<string, unknown>) => ({ status: "exact", intent: { kind: "keep-station", target: "hoy", ...intent } });
const cables = (n: number) => Math.round(n * 185.2 * 10) / 10;

describe("distances as the period gave them, in metres", () => {
  const cases: [string, number][] = [
    ["a cable", 185.2], ["2 cables", 370.4], ["half a cable", 92.6], ["a quarter of a cable", 46.3], ["a quarter cable", 46.3],
    ["200 yards", 182.9], ["half a mile", 926], ["pistol shot", 40], ["half pistol shot", 20], ["musket shot", 180],
    ["half musket shot", 90], ["hail", 150], ["point blank", 275], ["gunshot", 750],
  ];
  for (const [text, m] of cases) it(`"${text}" is ${m} m`, () => expect(findStationDistance(text)?.m).toBe(m));
});

describe("match her speed", () => {
  for (const line of ["match speed with the hoy", "match the hoy's speed", "match her speed", "match speed",
    "set sails to match speed with the hoy", "keep pace with the hoy", "keep company with her", "match the hoy"]) {
    it(`"${line}"`, () => expect(parse(line)).toEqual(exact({ mode: "match" })));
  }
});

describe("follow her motions: the officer of the watch keeps her wake", () => {
  const cases: [string, Record<string, unknown>][] = [
    ["follow her motions", { mode: "station", follow: true }],
    ["follow the hoy's motions", { mode: "station", follow: true }],
    ["follow the motions of the hoy", { mode: "station", follow: true }],
    ["follow the hoy's motions, two cables astern", { mode: "station", follow: true, position: { part: "astern", range: cables(2) } }],
    ["follow her motions a cable astern of her", { mode: "station", follow: true, position: { part: "astern", range: cables(1) } }],
  ];
  for (const [line, intent] of cases) it(`"${line}"`, () => expect(parse(line)).toEqual(exact(intent)));

  it("without the word it is the master's station astern of her, two cables if no distance is given (the user's decision)", () => {
    const astern = (range: number) => exact({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "astern", range } });
    expect(parse("follow the hoy two cables astern")).toEqual(astern(370.4));
    expect(parse("follow the hoy")).toEqual(astern(370.4));
    expect(parse("follow her a cable astern")).toEqual(astern(185.2));
    expect(parse("follow in her wake")).toEqual(astern(370.4));
    expect(parse("follow the hoy on her lee beam").status).not.toBe("exact");
    expect(parse("follow the buoy").status).not.toBe("exact");
  });
  it("a station anywhere but astern is no following of her motions", () => {
    expect(parse("follow her motions on her lee beam").status).not.toBe("exact");
  });
});

describe("keep station on her", () => {
  const cases: [string, Record<string, unknown>][] = [
    ["keep station on the hoy", { mode: "station" }],
    ["keep station on her", { mode: "station" }],
    ["keep station two cables astern of the hoy", { mode: "station", position: { part: "astern", range: cables(2) } }],
    ["take station astern of the hoy", { mode: "station", position: { part: "astern" } }],
    ["take up station a cable astern of her", { mode: "station", position: { part: "astern", range: cables(1) } }],
    ["keep station on her lee beam, half a cable off", { mode: "station", position: { part: "beam", side: "lee", range: cables(0.5) } }],
    ["keep station on the hoy's weather quarter", { mode: "station", position: { part: "quarter", side: "weather" } }],
    ["keep station a cable on her starboard bow", { mode: "station", position: { part: "bow", side: "starboard", range: cables(1) } }],
    ["keep station abeam of the hoy", { mode: "station", position: { part: "beam" } }],
    ["keep station on her port beam at pistol shot", { mode: "station", position: { part: "beam", side: "larboard", range: 40 } }],
  ];
  for (const [line, intent] of cases) it(`"${line}"`, () => expect(parse(line)).toEqual(exact(intent)));
});

describe("close on her", () => {
  const cases: [string, Record<string, unknown>][] = [
    ["close on the hoy at 1 knot until 1 cable distant", { mode: "close", rateKn: 1, until: cables(1) }],
    ["close on the hoy at one knot until we are a cable off", { mode: "close", rateKn: 1, until: cables(1) }],
    ["close the hoy", { mode: "close" }],
    ["close with the hoy", { mode: "close" }],
    ["close her to half musket shot", { mode: "close", until: 90 }],
    ["chase the hoy", { mode: "close" }],
    ["give chase", { mode: "close" }],
    ["close up on her to 200 yards", { mode: "close", until: 182.9 }],
    ["close on the hoy at half a knot until a quarter cable off", { mode: "close", rateKn: 0.5, until: cables(0.25) }],
    ["close to within hail of the hoy", { mode: "close", until: 150 }],
    ["close the distance to the hoy at 2 knots", { mode: "close", rateKn: 2 }],
    ["run down on the hoy", { mode: "close" }],
  ];
  for (const [line, intent] of cases) it(`"${line}"`, () => expect(parse(line)).toEqual(exact(intent)));
});

describe("separate from her", () => {
  const cases: [string, Record<string, unknown>][] = [
    ["separate from the hoy at 1 knot until 3 cables off", { mode: "separate", rateKn: 1, until: cables(3) }],
    ["separate from the hoy until we are 3 cables off", { mode: "separate", until: cables(3) }],
    ["open the distance from the hoy", { mode: "separate" }],
    ["draw off from her", { mode: "separate" }],
    ["haul off from the hoy to 3 cables", { mode: "separate", until: cables(3) }],
    ["stand off from the hoy at 2 knots", { mode: "separate", rateKn: 2 }],
    ["drop back from her", { mode: "separate" }],
    ["open the range to a mile", { mode: "separate", until: 1852 }],
  ];
  for (const [line, intent] of cases) it(`"${line}"`, () => expect(parse(line)).toEqual(exact(intent)));
});

describe("which vessel", () => {
  it("\"her\" is the quarry first, then the vessel kept station on, then the only vessel in sight", () => {
    const two: ParseContext = { ...CTX, marks: [...CTX.marks, { id: "cutter", name: "the cutter", aliases: ["cutter"] }], vessels: ["hoy", "cutter"] };
    expect(parse("match her speed", two)).toMatchObject({ status: "clarify", verb: "keep-station" });
    expect(parse("match her speed", { ...two, kept: "cutter" })).toEqual({ status: "exact", intent: { kind: "keep-station", target: "cutter", mode: "match" } });
    expect(parse("match her speed", { ...two, kept: "cutter", quarry: "hoy" })).toEqual(exact({ mode: "match" }));
  });

  describe("when the vessel is not plain, the master names those in sight", () => {
    const two: ParseContext = { ...CTX, marks: [...CTX.marks, { id: "cutter", name: "the cutter", aliases: ["cutter"] }], vessels: ["hoy", "cutter"] };
    const three: ParseContext = { ...two, marks: [...two.marks, { id: "ketch", name: "the ketch", aliases: ["ketch"] }], vessels: ["hoy", "cutter", "ketch"] };
    const asked = (line: string, ctx: ParseContext, verb = "keep-station") => {
      const r = parse(line, ctx);
      expect(r, line).toMatchObject({ status: "clarify", verb });
      return (r as { question: string }).question;
    };

    it("\"her\", two vessels in sight: \"Which vessel, sir, the hoy or the cutter?\"", () => {
      expect(asked("close on her", two)).toBe("Which vessel, sir, the hoy or the cutter?");
      expect(asked("match her speed", two)).toBe("Which vessel, sir, the hoy or the cutter?");
      expect(asked("keep station on her lee beam", two)).toBe("Which vessel, sir, the hoy or the cutter?");
      expect(asked("lay her aboard", two, "lay-aboard")).toBe("Which vessel, sir, the hoy or the cutter?");
    });

    it("three in sight: all three named", () => {
      expect(asked("chase her", three)).toBe("Which vessel, sir, the hoy, the cutter or the ketch?");
    });

    it("a vessel named that is not in sight: the same question", () => {
      expect(asked("close on the ketch", two)).toBe("Which vessel, sir, the hoy or the cutter?");
      expect(asked("separate from the brig at 1 knot", two)).toBe("Which vessel, sir, the hoy or the cutter?");
      expect(asked("lay the ketch aboard", two, "lay-aboard")).toBe("Which vessel, sir, the hoy or the cutter?");
      expect(asked("lay aboard the ketch", two, "lay-aboard")).toBe("Which vessel, sir, the hoy or the cutter?");
    });

    it("one in sight: \"her\" is she; a name not in sight is asked about, naming her", () => {
      expect(parse("close on her")).toEqual(exact({ mode: "close" }));
      expect(asked("close on the ketch", CTX)).toBe("Which vessel, sir? I see only the hoy.");
    });

    it("none in sight: he says so", () => {
      const none: ParseContext = { presets: CTX.presets, marks: [{ id: "1", name: "No. 1", aliases: [] }] };
      expect(asked("close on her", none)).toBe("I see no vessel hereabouts, sir.");
      expect(asked("close on the ketch", none)).toBe("I see no vessel hereabouts, sir.");
    });

    it("words that are not a vessel's name are not taken for one", () => {
      expect(parse("close hauled").status).toBe("exact");
      expect(parse("close the range").status).toBe("exact"); // "her", the only vessel
      expect(parse("close her up to the wind")).not.toMatchObject({ status: "clarify", verb: "keep-station" });
    });
  });

  it("words the order cannot hold are not guessed at", () => {
    expect(parse("close on the hoy and fire")).not.toMatchObject({ status: "exact" });
    expect(parse("keep station on the hoy at 2 knots").status).not.toBe("exact"); // a station holds no rate
    expect(parse("match the hoy until a cable off").status).not.toBe("exact");
  });

  it("other orders keep their meaning", () => {
    expect(parse("close hauled")).toEqual({ status: "exact", intent: { kind: "full-and-by" } });
    expect(parse("close reef the topsails")).toEqual({ status: "exact", intent: { kind: "make-sail", preset: "close-reefed topsails" } });
    expect(parse("make for the hoy")).toEqual({ status: "exact", intent: { kind: "make-for", target: "hoy" } });
    expect(parse("set course for the hoy")).toEqual({ status: "exact", intent: { kind: "make-for", target: "hoy" } });
    expect(parse("set course to the hoy")).toEqual({ status: "exact", intent: { kind: "make-for", target: "hoy" } });
    expect(parse("increase sail")).toEqual({ status: "exact", intent: { kind: "shift-sail", by: "more" } });
    expect(parse("increase sails")).toEqual({ status: "exact", intent: { kind: "shift-sail", by: "more" } });
  });
});

describe("close and run parallel to her, so far off: a station on her beam (the user's UAT, 2026-12-18)", () => {
  // "close with vigilante to 1.5 cables running parallel to her" was asked back: her course, or a station on her? Both:
  // her beam, on the side we are, at the distance said; with none, the close's own, a cable.
  const beam = (range?: number) => exact({ mode: "station", position: { part: "beam", ...(range === undefined ? {} : { range }) } });
  const cases: [string, ReturnType<typeof beam>][] = [
    ["close with the hoy to 1.5 cables running parallel to her", beam(cables(1.5))],
    ["close with the hoy to a cable and a half, running parallel to her", beam(cables(1.5))],
    ["close the hoy and run parallel to her at 2 cables", beam(cables(2))],
    ["close with the hoy running parallel to her", beam()],
    ["run alongside her at 2 cables", beam(cables(2))],
    ["run alongside the hoy at half a cable", beam(cables(0.5))],
    ["lie parallel to her at a cable and a half", beam(cables(1.5))],
    ["sail parallel to the hoy at 2 cables", beam(cables(2))],
    ["range up abeam of her at 2 cables", beam(cables(2))],
    ["range up abeam of the hoy", beam()],
  ];
  for (const [line, want] of cases) it(`"${line}"`, () => expect(parse(line)).toEqual(want));

  it("leaves her course alone without a distance, and laying her alongside without one", () => {
    expect(parse("run parallel to the hoy")).toEqual({ status: "exact", intent: { kind: "match-course", target: "hoy" } });
    expect(parse("run alongside the hoy")).toMatchObject({ status: "exact", intent: { kind: "lay-aboard", target: "hoy" } });
  });
});
