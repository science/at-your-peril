/**
 * "Match course with the hoy" (docs/design/alongside-by-hand.md, A5), read offline: steer the
 * vessel's course, and with "and speed" match her speed as well. Its own context, with the hoy in
 * sight, as the lay-aboard words have: the commands fixture's context is left as it is, because
 * the recorded Jev and Claude answers are filed under it.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { parseClause } from "../../src/command/lexicon.ts";
import { normalise } from "../../src/command/normalise.ts";

const CTX: ParseContext = {
  presets: ["topsails", "plain sail"],
  marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }, { id: "buoy", name: "the hoy's buoy", aliases: ["mooring buoy"] }],
  vessels: ["hoy"],
  quarry: "hoy",
};
const TWO: ParseContext = {
  presets: CTX.presets,
  marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }, { id: "cutter", name: "the cutter", aliases: ["cutter"] }],
  vessels: ["hoy", "cutter"],
};
const parse = (line: string, ctx: ParseContext = CTX) => parseClause(normalise(line).text, ctx);

describe("steer her course, offline", () => {
  for (const line of ["match course with the hoy", "match courses with the hoy", "match the hoy's course", "match her course", "match course with her",
    "match our course to the hoy's", "match heading with the hoy", "match the course of the hoy", "steer her course", "steer the hoy's course",
    "steer the same course as the hoy", "steer the same course as her", "steer as she steers", "steer as the hoy steers", "sail parallel to the hoy",
    "run parallel with her", "follow her course", "follow the hoy's course", "conform to her course", "match course"]) {
    it(`"${line}": the hoy's course, the sail left as it is`, () => {
      expect(parse(line)).toEqual({ status: "exact", intent: { kind: "match-course", target: "hoy" } });
    });
  }

  for (const line of ["match course and speed with the hoy", "match speed and course with the hoy", "match her course and speed", "match the hoy's course and speed",
    "match course and speed with her", "match the hoy's heading and speed", "steer her course at her speed", "match course and speed"]) {
    it(`"${line}": her course, and her speed as well`, () => {
      expect(parse(line)).toEqual({ status: "exact", intent: { kind: "match-course", target: "hoy", speed: true } });
    });
  }

  it("with several vessels in sight, the one named; \"her\" alone asks which", () => {
    expect(parse("match course with the cutter", TWO)).toEqual({ status: "exact", intent: { kind: "match-course", target: "cutter" } });
    expect(parse("match her course", TWO)).toMatchObject({ status: "clarify", verb: "match-course", question: "Which vessel, sir, the hoy or the cutter?" });
    expect(parse("match course with the ketch", TWO)).toMatchObject({ status: "clarify", verb: "match-course" });
  });

  it("a buoy has no course to match", () => {
    expect(parse("match course with the mooring buoy").status).not.toBe("exact");
  });

  it("the orders it sits beside are read as before", () => {
    expect(parse("match speed with the hoy")).toEqual({ status: "exact", intent: { kind: "keep-station", target: "hoy", mode: "match" } });
    expect(parse("match her speed")).toEqual({ status: "exact", intent: { kind: "keep-station", target: "hoy", mode: "match" } });
    expect(parse("steer 285")).toEqual({ status: "exact", intent: { kind: "steer", course: { kind: "absolute", deg: 285 } } });
    expect(parse("course 285")).toEqual({ status: "exact", intent: { kind: "steer", course: { kind: "absolute", deg: 285 } } });
    expect(parse("steady as she goes")).toEqual({ status: "exact", intent: { kind: "steer", course: { kind: "relative", deg: 0 } } });
    expect(parse("follow her motions")).toMatchObject({ status: "exact", intent: { kind: "keep-station", follow: true } });
    expect(parse("sail the course")).toEqual({ status: "exact", intent: { kind: "sail-course" } });
  });

  it("a line it cannot read is asked about as before: its stems are other orders' words too", () => {
    expect(parse("steer nowhere")).toEqual({ status: "partial", verbs: ["steer"] });
    expect(parse("match")).toEqual({ status: "exact", intent: { kind: "keep-station", target: "hoy", mode: "match" } });
    for (const line of ["follow", "follow the leader", "match the tide", "steer as close as she will lie", "conform"]) {
      const r = parse(line);
      expect(r.status === "partial" && r.verbs.includes("match-course"), line).toBe(false);
    }
  });

  it("a course in other words is not taken for a vessel's", () => {
    for (const line of ["steer course east", "steer a course 280", "follow the course", "steer course", "hold your course"]) {
      const r = parse(line);
      expect(r.status === "exact" && r.intent.kind === "match-course", line).toBe(false);
      expect(r.status === "clarify" && r.verb === "match-course", line).toBe(false);
    }
  });
});
