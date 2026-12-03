import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli/args.ts";

describe("command-line arguments", () => {
  it("defaults to the demo, seed 1, auto-pause on, no viewer", () => {
    expect(parseArgs([])).toEqual({ scenario: "demo", seed: 1, autoPause: true, dev: false, viz: null, replay: null });
  });

  it("reads the scenario, seed and flags in any order", () => {
    expect(parseArgs(["--seed", "7", "demo", "--no-autopause", "--dev"]))
      .toEqual({ scenario: "demo", seed: 7, autoPause: false, dev: true, viz: null, replay: null });
  });

  it("starts the visualizer on the default port, or the one given", () => {
    expect(parseArgs(["--viz"]).viz).toEqual({ port: 5174 });
    expect(parseArgs(["--viz", "6000", "demo"])).toMatchObject({ viz: { port: 6000 }, scenario: "demo" });
  });

  it("replays a recording", () => {
    expect(parseArgs(["--replay", "bug.jsonl", "--viz"])).toMatchObject({ replay: "bug.jsonl", viz: { port: 5174 } });
  });
});
