/**
 * A speed relative to a vessel's, and a speed of our own (docs/design/alongside-by-hand.md, A10;
 * the user's decision 7: "give us one knot on the hoy", in many phrasings), read offline. Its own
 * context with the hoy in sight, as the other vessel orders have.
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
const gain = (gainKn: number, target = "hoy") => ({ status: "exact", intent: { kind: "keep-station", target, mode: "match", gainKn } });

describe("a speed over hers, offline", () => {
  const over: [string, number][] = [
    ["give us a knot on the hoy", 1], ["give us one knot on the hoy", 1], ["give me half a knot on her", 0.5], ["give us two knots over the hoy", 2],
    ["a knot more than the hoy", 1], ["a knot faster than her", 1], ["make a knot more than the hoy", 1], ["keep half a knot faster than the hoy", 0.5],
    ["1.5 knots faster than the hoy", 1.5], ["a knot over the hoy's speed", 1], ["half a knot above her speed", 0.5],
    ["gain on the hoy at a knot", 1], ["gain a knot on her", 1], ["gain on her by half a knot", 0.5], ["draw ahead of her at half a knot", 0.5],
    ["forereach on her by a knot", 1], ["fore-reach on the hoy at half a knot", 0.5], ["her speed and a knot over", 1], ["the hoy's speed and half a knot more", 0.5],
    ["the hoy's speed plus a knot", 1], ["a quarter of a knot faster than the hoy", 0.25],
  ];
  for (const [line, kn] of over) it(`"${line}": ${kn} over her speed`, () => expect(parse(line)).toEqual(gain(kn)));
});

describe("a speed under hers, offline", () => {
  const under: [string, number][] = [
    ["give the hoy a knot on us", 1], ["give her half a knot on us", 0.5], ["a knot less than the hoy", 1], ["half a knot slower than her", 0.5],
    ["make half a knot less than the hoy", 0.5], ["a knot under the hoy's speed", 1], ["half a knot below her speed", 0.5],
    ["let her gain half a knot on us", 0.5], ["let the hoy gain on us at a knot", 1], ["drop astern of her at a knot", 1],
    ["fall astern of the hoy at half a knot", 0.5], ["her speed less half a knot", 0.5], ["the hoy's speed minus a knot", 1],
  ];
  for (const [line, kn] of under) it(`"${line}": ${kn} under her speed`, () => expect(parse(line)).toEqual(gain(-kn)));
});

describe("which vessel", () => {
  it("the one named, with several in sight; \"her\" alone asks which", () => {
    expect(parse("give us a knot on the cutter", TWO)).toEqual(gain(1, "cutter"));
    expect(parse("a knot faster than her", TWO)).toMatchObject({ status: "clarify", verb: "keep-station", question: "Which vessel, sir, the hoy or the cutter?" });
  });
  it("a buoy has no speed to gain on", () => {
    expect(parse("give us a knot on the mooring buoy").status).not.toBe("exact");
  });
  it("orders that keep their meaning", () => {
    expect(parse("close on the hoy at a knot")).toMatchObject({ status: "exact", intent: { kind: "keep-station", mode: "close", rateKn: 1 } });
    expect(parse("match her speed")).toEqual({ status: "exact", intent: { kind: "keep-station", target: "hoy", mode: "match" } });
    expect(parse("drop back from the hoy at a knot")).toMatchObject({ status: "exact", intent: { kind: "keep-station", mode: "separate", rateKn: 1 } });
  });
});

describe("a speed of our own, offline", () => {
  const own: [string, number][] = [
    ["make four knots", 4], ["make 4 knots", 4], ["give me five knots", 5], ["hold six knots", 6], ["keep her at four knots", 4],
    ["hold her at 3.5 knots", 3.5], ["bring her to four knots", 4], ["slow to three knots", 3], ["slow her to 3 knots", 3], ["ease her to four knots", 4],
    ["reduce speed to four knots", 4], ["maintain five knots", 5], ["keep a speed of four knots", 4], ["make four and a half knots", 4.5],
    ["work her up to eight knots", 8], ["give us seven knots", 7],
  ];
  for (const [line, kn] of own) it(`"${line}": ${kn} knots`, () => expect(parse(line)).toEqual({ status: "exact", intent: { kind: "keep-speed", kn } }));

  it("a speed said alone is an order for it (T223, the user's play)", () => {
    for (const [line, kn] of [["four knots", 4], ["4 knots", 4], ["1 knot speed", 1], ["a speed of three knots", 3]] as const) expect(parse(line), line).toMatchObject({ status: "exact", intent: { kind: "keep-speed", kn } });
  });

  it("not a speed: a rate with no order, a knot too many, sail by name", () => {
    expect(parse("half a knot more").status).not.toBe("exact");
    expect(parse("forty knots").status).not.toBe("exact");
    expect(parse("make forty knots").status).not.toBe("exact");
    expect(parse("make topsails")).toMatchObject({ status: "exact", intent: { kind: "make-sail" } });
  });
});
