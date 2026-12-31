import { describe, expect, it } from "vitest";
import { drawSeed, gameSeed, npmKept, parseArgs, seedLine, soldiersOptions, SEED_MAX } from "../../src/cli/args.ts";

describe("command-line arguments", () => {
  it("with no level named, none (the level menu), no seed (each game draws one), auto-pause on, both pages served (T112)", () => {
    expect(parseArgs([])).toEqual({ scenario: null, seed: null, autoPause: "normal", dev: false, viz: { port: 5174 }, replay: null, offline: false, journal: true, station: null, save: "captain", liveCaptain: false, officersByJev: false, model: false, damage: null, escorts: "coordinated", calm: false, nerve: false, boarding: false });
  });

  it("--keep-day keeps a day at sea, to be taken up again (the site's); absent unless given", () => {
    expect(parseArgs(["--keep-day"])).toMatchObject({ keepDay: true, scenario: null });
    expect(parseArgs([])).not.toHaveProperty("keepDay");
  });

  it("reads the scenario, seed and flags in any order", () => {
    expect(parseArgs(["--seed", "7", "demo", "--no-autopause", "--dev"]))
      .toEqual({ scenario: "demo", seed: 7, autoPause: "off", dev: true, viz: { port: 5174 }, replay: null, offline: false, journal: true, station: null, save: "captain", liveCaptain: false, officersByJev: false, model: false, damage: null, escorts: "coordinated", calm: false, nerve: false, boarding: false });
  });

  it("serves the pages on the default port, or the one given; --no-viz is the terminal alone (T112)", () => {
    expect(parseArgs(["--viz"]).viz).toEqual({ port: 5174 });
    expect(parseArgs(["--viz", "6000", "demo"])).toMatchObject({ viz: { port: 6000 }, scenario: "demo" });
    expect(parseArgs(["demo", "--no-viz"]).viz).toBeNull();
    expect(parseArgs(["--no-viz", "--viz", "6000"]).viz).toEqual({ port: 6000 });
  });

  it("--no-journal turns off the parse journal, which is on by default", () => {
    expect(parseArgs(["--no-journal"]).journal).toBe(false);
  });

  it("--offline keeps the order parser to what it knows without keys or network", () => {
    expect(parseArgs(["--offline"]).offline).toBe(true);
  });

  it("--escorts as-now|coordinated: how the first command's escorts fight (T71); left out, together (T72)", () => {
    expect(parseArgs(["first-command", "--escorts", "coordinated"]).escorts).toBe("coordinated");
    expect(parseArgs(["first-command", "--escorts", "as-now"]).escorts).toBe("as-now");
    expect(parseArgs(["first-command"]).escorts).toBe("coordinated");
    expect(() => parseArgs(["--escorts", "together"])).toThrow("--escorts takes as-now or coordinated");
  });

  it("--damage umpires|real overrides the level's damage (real-damage.md, step 1); left out, the level's own", () => {
    expect(parseArgs(["sham-fight", "--damage", "real"]).damage).toBe("real");
    expect(parseArgs(["first-command", "--damage", "umpires"]).damage).toBe("umpires");
    expect(parseArgs(["first-command"]).damage).toBeNull();
    expect(() => parseArgs(["--damage", "fierce"])).toThrow("--damage takes umpires or real");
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

  it("--soldiers N and --her-soldiers N: soldiers aboard in a fight, ours and theirs, none to sixty (boarding-while-fighting.md, B8)", () => {
    expect(parseArgs(["hand-to-hand", "--soldiers", "60", "--her-soldiers", "30"])).toMatchObject({ scenario: "hand-to-hand", soldiers: 60, herSoldiers: 30 });
    const none = Object.keys(parseArgs(["hand-to-hand"])); expect(none).not.toContain("soldiers"); expect(none).not.toContain("herSoldiers");
    for (const bad of ["61", "-1", "2.5", "many"]) { expect(() => parseArgs(["hand-to-hand", "--soldiers", bad])).toThrow("--soldiers takes a whole number from 0 to 60"); expect(() => parseArgs(["hand-to-hand", "--her-soldiers", bad])).toThrow("--her-soldiers takes a whole number from 0 to 60"); }
    expect(soldiersOptions({ soldiers: 60, herSoldiers: 30 })).toBe(" --soldiers 60 --her-soldiers 30"); expect(soldiersOptions({})).toBe("");
    expect(npmKept({ npm_config_soldiers: "true" }, "hand-to-hand")).toMatch(/npm kept --soldiers for itself/);
  });
  it("--royalists N, and --alarmed: the week as a good or a poor landing night leaves it (the-royalists.md); neither, unless given", () => {
    expect(parseArgs(["the-week", "--royalists", "100"])).toMatchObject({ scenario: "the-week", royalists: 100 });
    expect(parseArgs(["the-week", "--royalists", "0", "--alarmed"])).toMatchObject({ royalists: 0, alarmed: true });
    expect(Object.keys(parseArgs(["the-week"]))).not.toEqual(expect.arrayContaining(["royalists"]));
    expect(parseArgs(["the-week"]).alarmed).toBeUndefined();
    for (const bad of ["121", "-1", "2.5", "many"]) expect(() => parseArgs(["the-week", "--royalists", bad])).toThrow("--royalists takes a whole number from 0 to 120");
    expect(() => parseArgs(["the-week", "--royalists"])).toThrow(/--royalists takes/);
  });

  it("they are in the line that plays the same week again", () => {
    expect(seedLine("the-week", 7, " --royalists 100 --alarmed")).toBe("Seed 7: npm start the-week -- --seed 7 --royalists 100 --alarmed plays this game again.");
    expect(npmKept({ npm_config_royalists: "true" }, "the-week")).toMatch(/npm kept --royalists for itself/);
  });

  it("--seed must be a whole number from 1 up", () => {
    expect(() => parseArgs(["--seed", "abc"])).toThrow(/--seed takes a whole number/);
    expect(() => parseArgs(["--seed"])).toThrow(/--seed takes a whole number/);
    expect(() => parseArgs(["--seed", "2.5"])).toThrow(/--seed takes a whole number/);
  });
});

describe("a new seed for every new game (captain-by-the-labels.md, V1; the user, 2026-12-08)", () => {
  it("a seed given is kept; with none, each game draws its own", () => {
    expect(gameSeed(7)).toEqual({ seed: 7, drawn: false });
    expect(gameSeed(null, () => 4242)).toEqual({ seed: 4242, drawn: true });
  });

  it("draws whole numbers from 1 to SEED_MAX, short enough to type, and not the same each time", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 50; i++) {
      const s = drawSeed();
      expect(Number.isInteger(s)).toBe(true);
      expect(s).toBeGreaterThanOrEqual(1);
      expect(s).toBeLessThanOrEqual(SEED_MAX);
      seen.add(s);
    }
    expect(seen.size).toBeGreaterThan(40);
    expect(SEED_MAX).toBeLessThan(1_000_000);
  });

  it("a drawn seed is shown, with how to play the same game again", () => {
    expect(seedLine("sham-fight", 4242)).toBe("Seed 4242: npm start sham-fight -- --seed 4242 plays this game again.");
  });

  it("names the game's options npm kept for itself when they came before --", () => {
    // npm start thick-weather --viz --seed 3: npm takes both, and hands the game only "thick-weather" and "3".
    expect(npmKept({ npm_config_viz: "true", npm_config_seed: "true", npm_config_cache: "/x" }, "thick-weather")).toBe(
      "npm kept --viz and --seed for itself, so the game did not get them. Put -- before the game's options: npm start -- thick-weather --viz",
    );
    expect(npmKept({ npm_config_viz: "true" }, null)).toMatch(/npm start -- <level> --viz$/);
    // npm start --no-viz: npm sets npm_config_viz to the empty string (T112).
    expect(npmKept({ npm_config_viz: "" }, null)).toBe(
      "npm kept --no-viz for itself, so the game did not get it. Put -- before the game's options: npm start -- <level> --no-viz",
    );
    expect(npmKept({ npm_config_cache: "/x" }, null)).toBeNull();
  });
});
