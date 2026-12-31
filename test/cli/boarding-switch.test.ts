/**
 * The option `--boarding` (boarding-while-fighting.md): off by default, and then the world has no such field and nothing
 * in the game changes. On, `world.boarding` is set, and `world.nerve` with it. Kept in the game's header and the journal,
 * as `--nerve` is, so a replay and every move of play.ts play the same.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli/args.ts";
import { startLevel } from "../../src/cli/game.ts";
import { readRecords, type JournalRow } from "../../src/cli/journal.ts";
import { replayJournal } from "../../src/cli/journal-replay.ts";
import { main, readGame, resumeGame } from "../../src/cli/play.ts";
import { execute } from "../../src/cli/session.ts";

const OPTS = { seed: 1, autoPause: "off", station: null, save: null, par: false } as const;
const root = () => mkdtempSync(join(tmpdir(), "boarding-switch-"));

describe("--boarding: boarding a ship that still fights, off by default", () => {
  it("is read from the command line, and is off unless given", () => {
    expect(parseArgs(["first-command", "--boarding"]).boarding).toBe(true);
    expect(parseArgs(["first-command"]).boarding).toBe(false);
  });

  it("sets world.boarding; without it the world has no such field", () => {
    const r = startLevel("first-command", { ...OPTS, boarding: true });
    if ("error" in r) throw new Error(r.error);
    expect(r.session.clock.world.boarding).toBe(true);
    expect(r.session.clock.world.nerve).toBe(true); // the company's nerve goes with it
    const own = startLevel("first-command", { ...OPTS });
    if ("error" in own) throw new Error(own.error);
    expect("boarding" in own.session.clock.world).toBe(false);
  });

  it("is kept in the REPL's record and played again by the replay; a header without it plays without", () => {
    const r = startLevel("first-command", { ...OPTS, boarding: true });
    if ("error" in r) throw new Error(r.error);
    const file = join(root(), "rec.jsonl");
    execute(r.session, `record ${file}`);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.boarding).toBe(true);
    const again = startLevel("first-command", { ...OPTS, replay: log });
    if ("error" in again) throw new Error(again.error);
    expect(again.session.clock.world.boarding).toBe(true);
    const { boarding: _, ...bare } = log.header;
    const old = startLevel("first-command", { ...OPTS, boarding: true, replay: { ...log, header: bare } });
    if ("error" in old) throw new Error(old.error);
    expect(old.session.clock.world.boarding).toBeUndefined();
  });

  it("is written in the parse journal's start record, and the journal's replay plays with it and says so", () => {
    const journal = join(root(), "j.jsonl");
    const r = startLevel("first-command", { ...OPTS, boarding: true, journal });
    if ("error" in r) throw new Error(r.error);
    const start = readRecords(readFileSync(journal, "utf8")).find((x) => x.rec === "start");
    expect(start?.rec === "start" && start.boarding).toBe(true);
    const row: JournalRow = { v: 1, wall: "2026-12-18T23:00:00.000Z", t: 0, scenario: "first-command", seed: 1, line: "beat to quarters", kind: "order", tier: "lexicon", out: [] };
    const out = replayJournal([row], { every: 60, boarding: true });
    expect(out.lines[0]).toBe("(Played under boarding under fire, as the journal's game was.)");
  });

  it("play.ts new --boarding keeps it in the game, and every move plays under it", async () => {
    const dir = root(), file = join(dir, "g.jsonl");
    await main(["new", "first-command", "--seed", "1", "--boarding", "--game", file], dir);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.boarding).toBe(true);
    expect(resumeGame(log, { par: false }).session.clock.world.boarding).toBe(true);
  }, 600_000);
});
