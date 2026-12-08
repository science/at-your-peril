import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli/args.ts";

describe("command-line arguments", () => {
  it("with no level named, none (the level menu), seed 1, auto-pause on, no viewer", () => {
    expect(parseArgs([])).toEqual({ scenario: null, seed: 1, autoPause: "normal", dev: false, viz: null, replay: null, offline: false, journal: true, station: null, save: "captain", liveCaptain: false });
  });

  it("reads the scenario, seed and flags in any order", () => {
    expect(parseArgs(["--seed", "7", "demo", "--no-autopause", "--dev"]))
      .toEqual({ scenario: "demo", seed: 7, autoPause: "off", dev: true, viz: null, replay: null, offline: false, journal: true, station: null, save: "captain", liveCaptain: false });
  });

  it("starts the visualizer on the default port, or the one given", () => {
    expect(parseArgs(["--viz"]).viz).toEqual({ port: 5174 });
    expect(parseArgs(["--viz", "6000", "demo"])).toMatchObject({ viz: { port: 6000 }, scenario: "demo" });
  });

  it("--no-journal turns off the parse journal, which is on by default", () => {
    expect(parseArgs(["--no-journal"]).journal).toBe(false);
  });

  it("--offline keeps the order parser to what it knows without keys or network", () => {
    expect(parseArgs(["--offline"]).offline).toBe(true);
  });

  it("--live-captain has Jev and Claude command the other ship in the sham fight (off by default: paid, and gated on the corpus)", () => {
    expect(parseArgs(["sham-fight", "--live-captain"]).liveCaptain).toBe(true);
  });

  it("--save names the save working up keeps (default captain); --no-save keeps none", () => {
    expect(parseArgs(["working-up", "--save", "trial-run"]).save).toBe("trial-run");
    expect(parseArgs(["working-up", "--no-save"]).save).toBeNull();
  });

  it("--station starts the working-up board at an exercise's start (for UAT)", () => {
    expect(parseArgs(["working-up", "--station", "narrows"])).toMatchObject({ scenario: "working-up", station: "narrows" });
  });

  it("replays a recording", () => {
    expect(parseArgs(["--replay", "bug.jsonl", "--viz"])).toMatchObject({ replay: "bug.jsonl", viz: { port: 5174 } });
  });
  it("--autopause chooses the setting", () => {
    expect(parseArgs(["--autopause", "aggressive"]).autoPause).toBe("aggressive");
    expect(parseArgs(["--autopause", "off"]).autoPause).toBe("off");
    expect(() => parseArgs(["--autopause", "sometimes"])).toThrow(/normal, aggressive or off/);
  });
});
