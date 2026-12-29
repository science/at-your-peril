/**
 * The play harness (the-opposing-captain.md, P5): a game kept in a file and played a move at a time,
 * the player's view only. A game played in three moves is the same game as the same orders given in
 * one REPL session; nothing of the enemy's commander is printed.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { main, moveGame, newGame, readGame, resumeGame, writeGame } from "../../src/cli/play.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { snapshot } from "../../src/inspect/frame.ts";

const hash = (s: Session) => createHash("sha1").update(JSON.stringify(snapshot(s.clock.world, []))).digest("hex");
const OPTS = { par: false } as const;

describe("the play harness", () => {
  it("starts a game and prints its opening: the orders, and the second lieutenant's rumour", () => {
    const g = newGame("sham-fight", 4, OPTS);
    expect(g.lines.join("\n")).toMatch(/sham fight with blank powder[\s\S]*second lieutenant/);
    expect(g.log.header).toMatchObject({ type: "commands", scenario: "sham-fight", seed: 4 });
    expect(g.log.entries).toEqual([]);
  });

  it("plays a game in three moves that is the same game as the same orders in one session", () => {
    const moves = [["beat to quarters"], ["keep station on her beam, two cables off"], ["run out your guns", "fire as they bear"]];
    let log = newGame("sham-fight", 4, OPTS).log;
    for (const orders of moves) log = moveGame(log, orders, { ...OPTS, minutes: 6 }).log;
    // Kept in a file between moves: written and read back.
    log = readGame(writeGame(log));
    const played = resumeGame(log, OPTS).session;

    const one = startLevel("sham-fight", { seed: 4, autoPause: "normal", station: null, save: null, par: false });
    if ("error" in one) throw new Error(one.error);
    for (const orders of moves) { for (const o of orders) execute(one.session, o); execute(one.session, "next 6"); }
    expect(played.clock.world.t).toBe(one.session.clock.world.t);
    expect(hash(played)).toBe(hash(one.session));
  }, 300_000);

  it("does not run on past a question his orders raised: it waits on the captain, flagged (P9 matches, seed 4)", () => {
    const opening = moveGame(newGame("sham-fight", 4, OPTS).log, ["heave to"], { ...OPTS, minutes: 3 }).log;
    const before = resumeGame(opening, OPTS).session.clock.world.t;
    const m = moveGame(opening, ["tack"], { ...OPTS, minutes: 3 });
    expect(m.lines.join("\n")).toMatch(/Shall I wear her instead\?[\s\S]*⚑ Answer the master: yes; no; or a new order/);
    expect(resumeGame(m.log, OPTS).session.clock.world.t).toBe(before);
  }, 300_000);

  it("a wait cut short by a question puts the call for orders once, not twice (T87, the landing's UAT)", () => {
    const m = moveGame(newGame("landing", 1, OPTS).log, ["wait 30"], { ...OPTS, minutes: 3 });
    // Whatever stops it (since the bay's soundings reach her start, the land sighted, not the cables), one call.
    expect(m.lines.filter((l) => l.startsWith("⚑")).length).toBe(1);
  }, 300_000);

  it("the status it prints does not take the place of the captain's answer: a yes on the next move is still to the question", () => {
    const asked = moveGame(newGame("demo", 1, OPTS).log, ["next"], { ...OPTS, minutes: 0, keep: true });
    expect(asked.lines.join("\n")).toMatch(/Run on until something turns up/);
    const m = moveGame(asked.log, ["yes"], { ...OPTS, minutes: 0, from: asked.snapshot! });
    expect(m.lines.join("\n")).not.toMatch(/I don't understand|no question waiting/);
    expect(m.session.clock.world.t).toBeGreaterThan(asked.session.clock.world.t);
  }, 300_000);

  it("a move that leaves the raid's council sitting runs no time on and answers nothing for it (T90)", () => {
    const m = moveGame(newGame("raid", 1, OPTS).log, ["storm the battery", "3"], { ...OPTS, minutes: 3 });
    const said = m.lines.join("\n");
    expect(said).toMatch(/Where, sir\?/);
    expect(said).not.toMatch(/Beg pardon/);
    expect(said).toMatch(/Orders:/);
    expect(m.log.entries.map((e) => e.line)).toEqual(["storm the battery", "3"]);
  }, 300_000);

  it("prints the player's view only: what the officers say and her status, nothing of the Circe's commander", () => {
    let log = newGame("sham-fight", 4, OPTS).log;
    log = moveGame(log, ["beat to quarters"], { ...OPTS, minutes: 10 }).log;
    const m = moveGame(log, ["keep station on her beam, two cables off"], { ...OPTS, minutes: 30 });
    const text = m.lines.join("\n");
    expect(text).toMatch(/> keep station on her beam, two cables off/);
    expect(text).toMatch(/Orders: /); // status at the end of the move
    expect(text).not.toMatch(/engage-abeam|stand-off|weather-gauge|bring-to-bear|haul-off|tripwire|decision|plan:/i);
  }, 300_000);

  it("refuses an order the game cannot take with the game's own answer, and keeps the log", () => {
    let log = newGame("sham-fight", 4, OPTS).log;
    const m = moveGame(log, ["fire as they bear"], { ...OPTS, minutes: 1 });
    expect(m.lines.join("\n")).toMatch(/not at quarters/i);
    log = m.log;
    expect(log.entries.map((e) => e.line)).toContain("fire as they bear");
  });
});

describe("a new game at the command line draws its own seed (captain-by-the-labels.md, V1)", () => {
  it("with no --seed, the seed drawn names the file, is said, and is kept in the game", async () => {
    const root = mkdtempSync(join(tmpdir(), "play-"));
    const out = (await main(["new", "out-and-back"], root, () => 4242)).join("\n");
    expect(out).toMatch(/Seed 4242: npm start out-and-back -- --seed 4242 plays this game again\./);
    const file = join(root, "games", "out-and-back-4242.jsonl");
    expect(readGame(readFileSync(file, "utf8")).header.seed).toBe(4242);
  }, 600_000);
});
