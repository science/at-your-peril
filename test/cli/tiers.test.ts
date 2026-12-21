/**
 * Jev-only orders by default (jev-only-orders.md, T148): with keys, the lines the lexicon cannot place go to Jev; Claude
 * reads orders only with --model. --offline uses neither.
 */
import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli/args.ts";
import { orderTiers } from "../../src/cli/tiers.ts";

const both = { typesafe: true, anthropic: true };

describe("the paid tiers of the order parser", () => {
  it("are Jev's alone by default, with both keys", () => {
    expect(orderTiers(both, { offline: false, model: false })).toEqual({ jev: true, model: false, line: "Orders: in your own words; what the lexicon can't place goes to Jev." });
  });

  it("take in Claude with --model", () => {
    expect(parseArgs(["boat", "--model"]).model).toBe(true);
    expect(parseArgs(["boat"]).model).toBe(false);
    expect(orderTiers(both, { offline: false, model: true })).toEqual({ jev: true, model: true, line: "Orders: in your own words; what the lexicon can't place goes to Jev and Claude (--model)." });
  });

  it("are none offline, or with no keys", () => {
    expect(orderTiers(both, { offline: true, model: true })).toEqual({ jev: false, model: false, line: "Orders: understood offline (--offline)." });
    expect(orderTiers({ typesafe: false, anthropic: true }, { offline: false, model: false })).toEqual({ jev: false, model: false, line: "Orders: understood offline (no key for Jev)." });
  });
});
