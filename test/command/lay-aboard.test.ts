/**
 * "Lay her aboard" (docs/design/the-hoy.md, H5), read offline. Its own context, with the hoy in
 * sight and the quarry named: the commands fixture's context is left as it is, because the
 * recorded Jev and Claude answers are filed under it.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { parseClause } from "../../src/command/lexicon.ts";
import { normalise } from "../../src/command/normalise.ts";

const CTX: ParseContext = {
  presets: ["topsails", "plain sail"],
  marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }, { id: "buoy", name: "the hoy's buoy", aliases: ["mooring buoy"] }],
  quarry: "hoy",
};
const parse = (line: string, ctx: ParseContext = CTX) => parseClause(normalise(line).text, ctx);

describe("lay her aboard, offline", () => {
  for (const line of ["lay her aboard", "lay her alongside", "range up alongside her", "bring her alongside", "lay the hoy aboard",
    "lay aboard the hoy", "lay her alongside the hoy", "go alongside the hoy", "run alongside her"]) {
    it(`"${line}": the quarry, on whichever side the master chooses`, () => {
      expect(parse(line)).toEqual({ status: "exact", intent: { kind: "lay-aboard", target: "hoy" } });
    });
  }

  it("\"lay her aboard, starboard side to\": our starboard side to her, so we lie on her larboard side", () => {
    expect(parse("lay her aboard starboard side to")).toEqual({ status: "exact", intent: { kind: "lay-aboard", target: "hoy", side: "larboard" } });
    expect(parse("lay her alongside port side to")).toEqual({ status: "exact", intent: { kind: "lay-aboard", target: "hoy", side: "starboard" } });
  });

  it("with no quarry in hand, \"lay her aboard\" asks which vessel", () => {
    const r = parse("lay her aboard", { ...CTX, quarry: undefined });
    expect(r).toMatchObject({ status: "clarify", verb: "lay-aboard" });
  });

  it("\"lay a course for the hoy\" is still a make-for", () => {
    expect(parse("lay a course for the hoy")).toEqual({ status: "exact", intent: { kind: "make-for", target: "hoy" } });
  });
});
