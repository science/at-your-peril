/**
 * The flat calm, the switch (sweeps.md; the coordinator passing on the user's wish, 2026-12-18, so the user can try the
 * sweeps): `npm start first-command -- --calm` plays the level in the sweeps' demo's flat calm all day, the level's own
 * rising breeze put off. Not a level of its own and not in the menu (the user's choice). Kept in the game's header, so a
 * replay and every move of play.ts play the same; a header without it is the level's own weather.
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
import type { World } from "../../src/orders/world.ts";
import { BECALMED } from "../../src/weather/beaufort.ts";

const OPTS = { seed: 1, autoPause: "off", station: null, save: null, par: false } as const;
const root = () => mkdtempSync(join(tmpdir(), "calm-switch-"));
const isCalm = (w: World) => w.wind.meanSpeed === 0 && w.wind.pending.length === 0 && w.sea.waveHeight === 0;

describe("--calm: the first command in a flat calm", () => {
  it("is read from the command line, and is off unless given", () => {
    expect(parseArgs(["first-command", "--calm"]).calm).toBe(true);
    expect(parseArgs(["first-command"]).calm).toBe(false);
  });

  it("lays the level in a flat calm that lasts: no breeze rises in its first hour", () => {
    const r = startLevel("first-command", { ...OPTS, calm: true });
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    expect(isCalm(w)).toBe(true);
    execute(r.session, "wait 60");
    expect(w.wind.meanSpeed + w.wind.gust).toBeLessThan(BECALMED);
    // Without it, the level's own breeze.
    const own = startLevel("first-command", { ...OPTS });
    if ("error" in own) throw new Error(own.error);
    expect(isCalm(own.session.clock.world)).toBe(false);
  });

  it("in the calm the master does not tell the wind's direction wandering, and the status says she is becalmed", () => {
    const r = startLevel("first-command", { ...OPTS, calm: true });
    if ("error" in r) throw new Error(r.error);
    const said = execute(r.session, "wait 90").join("\n");
    expect(said).not.toMatch(/The wind's (come aft|hauling forward)/);
    expect(execute(r.session, "status").join("\n")).toMatch(/force 0[^|]*\| becalmed \|/);
  });

  it("the opening says a flat calm, not light airs; without it, light airs", () => {
    const r = startLevel("first-command", { ...OPTS, calm: true });
    if ("error" in r) throw new Error(r.error);
    expect(r.lines.join("\n")).toContain("steering north in a flat calm at daybreak");
    expect(r.lines.join("\n")).not.toContain("light airs");
    const own = startLevel("first-command", { ...OPTS });
    if ("error" in own) throw new Error(own.error);
    expect(own.lines.join("\n")).toContain("steering north in light airs at daybreak");
  });

  it("the merchants that take us for a friend would come to us, but lie becalmed: no coming about", () => {
    const r = startLevel("first-command", { ...OPTS, calm: true });
    if ("error" in r) throw new Error(r.error);
    execute(r.session, "hoist french colours");
    let said = "";
    for (let i = 0; i < 5 && !said.includes("friend"); i++) said += execute(r.session, "wait 1").join("\n");
    expect(said).toMatch(/Marie-Jeanne and Deux Frères take us for a friend, sir, and would come to us, but they lie becalmed\./);
    expect(said).not.toContain("made sail and are standing towards us");
    expect(said).not.toContain("come about");
  });

  it("is kept in the REPL's record and played again by the replay; a header without it is the level's own weather", () => {
    const r = startLevel("first-command", { ...OPTS, calm: true });
    if ("error" in r) throw new Error(r.error);
    const file = join(root(), "rec.jsonl");
    execute(r.session, `record ${file}`);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.calm).toBe(true);
    const again = startLevel("first-command", { ...OPTS, replay: log });
    if ("error" in again) throw new Error(again.error);
    expect(isCalm(again.session.clock.world)).toBe(true);

    const { calm: _, ...bare } = log.header;
    const old = startLevel("first-command", { ...OPTS, replay: { ...log, header: bare } });
    if ("error" in old) throw new Error(old.error);
    expect(isCalm(old.session.clock.world)).toBe(false);
  });

  it("is written in the parse journal's start record, and the journal's replay plays it calm and says so", () => {
    const journal = join(root(), "j.jsonl");
    const r = startLevel("first-command", { ...OPTS, calm: true, journal });
    if ("error" in r) throw new Error(r.error);
    const start = readRecords(readFileSync(journal, "utf8")).find((x) => x.rec === "start");
    expect(start?.rec === "start" && start.calm).toBe(true);
    const row: JournalRow = { v: 1, wall: "2026-12-18T22:00:00.000Z", t: 0, scenario: "first-command", seed: 1, line: "out sweeps", kind: "order", tier: "lexicon", out: [] };
    const out = replayJournal([row], { every: 60, calm: true });
    expect(out.lines[0]).toBe("(Played under a flat calm, as the journal's game was.)");
  });

  it("play.ts new --calm keeps it in the game, and every move plays under it", async () => {
    const dir = root(), file = join(dir, "g.jsonl");
    await main(["new", "first-command", "--seed", "1", "--calm", "--game", file], dir);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.calm).toBe(true);
    expect(isCalm(resumeGame(log, { par: false }).session.clock.world)).toBe(true);
  }, 600_000);
});
