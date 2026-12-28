/**
 * Going below and coming on deck in the text game (docs/design/the-chart-table.md, model 1, CT2):
 * the commands, what is said, `status` below, and a replay that puts him in the same places.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { onDeck, stationOf } from "../../src/orders/cabin.ts";
import { interrupts, runTo } from "../../src/time/controller.ts";
import { clockWithSeconds } from "../../src/core/clock.ts";

const run = (s: Session, seconds: number) => {
  const said: string[] = [];
  const end = s.clock.world.t + seconds;
  while (s.clock.world.t < end - 1e-9) { runTo(s.clock, Math.min(end, s.clock.world.t + 5)); said.push(...tick(s, 0)); }
  return said;
};
const stopped = () => createSession(SCENARIOS["out-and-back"]!.create(1), { scenario: "out-and-back", seed: 1, autoPause: "off" });
const fresh = () => { const s = stopped(); s.clock.paused = false; return s; };

describe("the log heard below (T153, the user's UAT: hove and sung out, the cabin hears it)", () => {
  it("each heave below is said with no stop; on deck nothing new is said", () => {
    const s = fresh();
    execute(s, "go below");
    run(s, 20);
    const said = run(s, 3700).join("\n");
    const hove = s.clock.world.reckoned!.log;
    expect(said).toMatch(/The log, sir: (?:\w+ knots?(?: and \w+ tenths?)?|\w+ tenths? of a knot)\./);
    // No stop for it, even with every report stopping the clock.
    expect(interrupts({ t: hove.t, type: "LogHove", significance: 0, data: { kn: hove.kn } }, 1, "aggressive")).toBe(false);
    expect(hove.t).toBeGreaterThan(20);
    const deck = fresh();
    expect(run(deck, 3700).join("\n")).not.toMatch(/The log, sir/);
  });
});

describe("with the clock stopped (T231, the user: \"it should tell the player: resume time first\")", () => {
  it("neither walk is begun, and he is told what to do first; resumed, he goes", () => {
    const s = stopped();
    expect(execute(s, "go below")).toEqual(["(The clock is stopped, and the walk takes time: resume first, then go below.)"]);
    expect(stationOf(s.clock.world)).toEqual({ at: "deck", moving: null });
    execute(s, "resume"); execute(s, "go below"); run(s, 19); expect(stationOf(s.clock.world).at).toBe("below");
    execute(s, "pause"); expect(execute(s, "go on deck")).toEqual(["(The clock is stopped, and the walk takes time: resume first, then go on deck.)"]);
    expect(execute(s, "go below")).toEqual(["(You are below.)"]);
  });

  it("stopped for an officer's question, that is what he is told", () => {
    const s = stopped(), w = s.clock.world; s.clock.autoPause = "aggressive";
    w.officers.inquiry = { kind: "could-carry-more", role: "master", nature: "advice", facts: { proposed: "topsails", gainKn: "1.0" }, proposal: { kind: "make-sail", preset: "topsails" }, at: w.t, matter: "could-carry-more" } as never;
    expect(execute(s, "go below").at(-1)).toMatch(/^\(The clock is stopped for the master's question: answer it first, then go below\.\)$/i);
  });
});

describe("going below and coming on deck", () => {
  it("'go below': the officer of the watch takes the deck, and the captain is at the chart in the frigate's 18 s", () => {
    const s = fresh();
    // The walk, with its time, said once (T152, the user's UAT: not a slow page, but time taken to get below).
    expect(execute(s, "go below")).toEqual(["Officer of the watch: Aye aye, sir. I have the deck.", "Walking from the deck to your cabin (2 seconds)..."]);
    expect(onDeck(s.clock.world)).toBe(false);
    const said = run(s, 19);
    expect(said.join("\n")).toContain("(Below, at the chart table.)");
    expect(stationOf(s.clock.world).at).toBe("below");
  });

  it("'go on deck' brings him up; 'below' and 'on deck' do the same", () => {
    const s = fresh();
    execute(s, "below");
    run(s, 19);
    expect(execute(s, "on deck")).toEqual(["Climbing from your cabin to the deck (2 seconds)..."]);
    expect(run(s, 19).join("\n")).toContain("(On deck.)");
    expect(onDeck(s.clock.world)).toBe(true);
    execute(s, "go below");
    run(s, 19);
    execute(s, "go on deck");
    run(s, 19);
    expect(onDeck(s.clock.world)).toBe(true);
  });

  it("says so when he is already there", () => {
    const s = fresh();
    expect(execute(s, "go on deck")).toEqual(["(You are on deck.)"]);
    execute(s, "go below");
    expect(execute(s, "go below")).toEqual(["(You are on your way below.)"]);
    run(s, 19);
    expect(execute(s, "go below")).toEqual(["(You are below.)"]);
  });

  it("'go' alone still resumes the clock", () => {
    const s = fresh();
    execute(s, "pause");
    expect(execute(s, "go")).toEqual([`Carry on (×${s.clock.rate}).`]);
  });

  it("status below gives only what the cabin knows: the tell-tale compass, the log, the orders he gave", () => {
    const s = fresh();
    execute(s, "steer south");
    run(s, 60);
    execute(s, "go below");
    run(s, 19);
    const lines = execute(s, "status");
    expect(lines[0]).toMatch(/^Below, at the chart table\. \d\d:\d\d\. Heading [A-Z][A-Za-z ]* by the tell-tale compass\. The log gave [\d.]+ knots at \d\d:\d\d\.$/);
    expect(lines.join("\n")).toMatch(/^Orders: steer S/m);
    expect(lines.join("\n")).not.toMatch(/leeway|heel|wind .* force/);
  });

  // 21's pickup at seed 3, played (2026-12-18): at 19:55 the status still said "The log gave 1.5 knots at 16:00". The
  // master heaves the log each hour, after a tack or wear, and on a change of speed; below, the cabin has his last.
  it("status below gives the log as the master last hove it, not as the captain left the deck", () => {
    const s = fresh();
    execute(s, "steer south");
    run(s, 60);
    execute(s, "go below");
    run(s, 2 * 3600);
    const heaved = s.clock.world.reckoned!.log;
    expect(heaved.t).toBeGreaterThan(3600);
    expect(execute(s, "status")[0]).toContain(`The log gave ${heaved.kn} knots at ${clockWithSeconds(heaved.t).slice(0, 5)}.`);
  });

  it("in a tack the log is sung out once below, and not at every knot she loses and gains again (the newcomer's pickup: eighteen times in one tack)", () => {
    const s = fresh();
    execute(s, "go below"); run(s, 19);
    execute(s, "steer north-west"); run(s, 900);
    execute(s, "tack");
    const said = run(s, 290).join("\n");
    expect(said.match(/The log, sir/g) ?? []).toHaveLength(1);
    // He goes by every heave of it, sung out or not.
    expect(s.clock.world.reckoned!.log.t).toBeGreaterThan(s.clock.world.t - 290);
  });

  it("'come on deck' is the ladder and no course (the newcomer's: \"Steer what course, sir?\")", () => {
    for (const line of ["come on deck", "go back on deck", "back on deck", "up on deck"]) {
      const s = fresh(); execute(s, "go below"); run(s, 19);
      execute(s, line);
      expect(stationOf(s.clock.world).moving?.to, line).toBe("deck");
    }
  });

  it("an order given below is shouted up and answered at once", () => {
    const s = fresh();
    execute(s, "go below");
    run(s, 19);
    expect(execute(s, "steer west").join(" ")).toMatch(/Aye aye, sir/);
    expect(s.clock.world.ships[0]!.order?.spec.kind).toBe("steer");
  });

  it("is in the command log: a replay puts him in the same places at the same times", () => {
    const s = fresh();
    execute(s, "go below");
    run(s, 30);
    execute(s, "go on deck");
    run(s, 1); // on the ladder: no gun is worked, so up in a couple of seconds
    expect(s.history.map((h) => h.line)).toEqual(["go below", "go on deck"]);
    expect(stationOf(s.clock.world).moving?.to).toBe("deck");
  });
});
