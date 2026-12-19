/**
 * The ship's company behind `--nerve` (T111; the-ships-company-plan.md, the-captain-wounded.md): off by default, so
 * nothing the user plays changes. On, `world.nerve` is set, and everything built for the company (our nerve in action,
 * the remedies, the captain struck down) reads it. Kept in the game's header and the journal, as `--calm` is, so a
 * replay and every move of play.ts play the same.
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
const root = () => mkdtempSync(join(tmpdir(), "nerve-switch-"));

describe("--nerve: the ship's company in action, off by default", () => {
  it("is read from the command line, and is off unless given", () => {
    expect(parseArgs(["first-command", "--nerve"]).nerve).toBe(true);
    expect(parseArgs(["first-command"]).nerve).toBe(false);
  });

  it("sets world.nerve; without it the world has no such field", () => {
    const r = startLevel("first-command", { ...OPTS, nerve: true });
    if ("error" in r) throw new Error(r.error);
    expect(r.session.clock.world.nerve).toBe(true);
    const own = startLevel("first-command", { ...OPTS });
    if ("error" in own) throw new Error(own.error);
    expect("nerve" in own.session.clock.world).toBe(false);
  });

  it("is kept in the REPL's record and played again by the replay; a header without it plays without", () => {
    const r = startLevel("first-command", { ...OPTS, nerve: true });
    if ("error" in r) throw new Error(r.error);
    const file = join(root(), "rec.jsonl");
    execute(r.session, `record ${file}`);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.nerve).toBe(true);
    const again = startLevel("first-command", { ...OPTS, replay: log });
    if ("error" in again) throw new Error(again.error);
    expect(again.session.clock.world.nerve).toBe(true);
    const { nerve: _, ...bare } = log.header;
    const old = startLevel("first-command", { ...OPTS, nerve: true, replay: { ...log, header: bare } });
    if ("error" in old) throw new Error(old.error);
    expect(old.session.clock.world.nerve).toBeUndefined();
  });

  it("is written in the parse journal's start record, and the journal's replay plays with it and says so", () => {
    const journal = join(root(), "j.jsonl");
    const r = startLevel("first-command", { ...OPTS, nerve: true, journal });
    if ("error" in r) throw new Error(r.error);
    const start = readRecords(readFileSync(journal, "utf8")).find((x) => x.rec === "start");
    expect(start?.rec === "start" && start.nerve).toBe(true);
    const row: JournalRow = { v: 1, wall: "2026-12-18T23:00:00.000Z", t: 0, scenario: "first-command", seed: 1, line: "beat to quarters", kind: "order", tier: "lexicon", out: [] };
    const out = replayJournal([row], { every: 60, nerve: true });
    expect(out.lines[0]).toBe("(Played under the ship's company's nerve, as the journal's game was.)");
  });

  it("play.ts new --nerve keeps it in the game, and every move plays under it", async () => {
    const dir = root(), file = join(dir, "g.jsonl");
    await main(["new", "first-command", "--seed", "1", "--nerve", "--game", file], dir);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.nerve).toBe(true);
    expect(resumeGame(log, { par: false }).session.clock.world.nerve).toBe(true);
  }, 600_000);
});
