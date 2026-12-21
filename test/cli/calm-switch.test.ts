/**
 * The flat calm, the switch (sweeps.md; the coordinator passing on the user's wish, 2026-12-18, so the user can try the
 * sweeps): `npm start first-command -- --calm` plays the level in the sweeps' demo's flat calm all day, the level's own
 * rising breeze put off. Not a level of its own and not in the menu (the user's choice). Kept in the game's header, so a
 * replay and every move of play.ts play the same; a header without it is the level's own weather.
 */
import { knownLevel } from "../support/briefed.ts";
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
import { flee } from "../../src/orders/convoy.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { GameEvent } from "../../src/orders/types.ts";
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
    const r = knownLevel(startLevel("first-command", { ...OPTS, calm: true }));
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    expect(isCalm(w)).toBe(true);
    execute(r.session, "wait 60");
    expect(w.wind.meanSpeed + w.wind.gust).toBeLessThan(BECALMED);
    // Without it, the level's own breeze.
    const own = knownLevel(startLevel("first-command", { ...OPTS }));
    if ("error" in own) throw new Error(own.error);
    expect(isCalm(own.session.clock.world)).toBe(false);
  });

  it("in the calm the master does not tell the wind's direction wandering, and the status says she is becalmed", () => {
    const r = knownLevel(startLevel("first-command", { ...OPTS, calm: true }));
    if ("error" in r) throw new Error(r.error);
    const said = execute(r.session, "wait 90").join("\n");
    expect(said).not.toMatch(/The wind's (come aft|hauling forward)/);
    expect(execute(r.session, "status").join("\n")).toMatch(/force 0[^|]*\| becalmed \|/);
  });

  it("the opening says a flat calm, not light airs; without it, light airs", () => {
    const r = knownLevel(startLevel("first-command", { ...OPTS, calm: true }));
    if ("error" in r) throw new Error(r.error);
    expect(r.lines.join("\n")).toContain("steering north in a flat calm at daybreak");
    expect(r.lines.join("\n")).not.toContain("light airs");
    const own = knownLevel(startLevel("first-command", { ...OPTS }));
    if ("error" in own) throw new Error(own.error);
    expect(own.lines.join("\n")).toContain("steering north in light airs at daybreak");
  });

  it("the merchants that take us for a friend would come to us, but lie becalmed: no coming about", () => {
    const r = knownLevel(startLevel("first-command", { ...OPTS, calm: true }));
    if ("error" in r) throw new Error(r.error);
    // T114: each reads our colours herself. In the calm nothing moves, so at seed 1 the Marie-Jeanne lies end-on with our
    // ensign edge-on to her, and the Deux Frères is too far off in the haze to read it: put within a mile, on our beams.
    const w = r.session.clock.world, us = w.ships[0]!.ship;
    for (const [id, deg] of [["marie-jeanne", 80], ["deux-freres", 280]] as const) {
      const v = w.ships.find((x) => x.id === id)!.ship, a = ((us.heading + deg) * Math.PI) / 180;
      v.x = us.x + Math.sin(a) * 1500;
      v.y = us.y + Math.cos(a) * 1500;
    }
    execute(r.session, "hoist french colours");
    let said = "";
    for (let i = 0; i < 20 && !(said.includes("Marie-Jeanne") && said.includes("Deux Frères")); i++) said += execute(r.session, "wait 1").join("\n");
    for (const name of ["Marie-Jeanne", "Deux Frères"]) expect(said).toMatch(new RegExp(`${name}[^.]* take[s]? us for a friend, sir, and would come to us, but (?:she lies|they lie) becalmed\\.`));
    expect(said).not.toContain("made sail and are standing towards us");
    expect(said).not.toContain("come about");
  });

  // 75's agent UAT (seed 4, --calm): "Vigilante has the heels of us, sir, under all the sail she'll bear" while she
  // swept at a knot and we made one and a half; "Marie-Jeanne has made all sail and is running" in a flat calm.
  it("in the calm nobody speaks of sail for speed, and a merchant that would run lies becalmed", () => {
    const r = knownLevel(startLevel("first-command", { ...OPTS, calm: true }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world;
    execute(s, "out sweeps");
    execute(s, "close the Vigilante");
    let said = "";
    for (let i = 0; i < 40; i++) said += execute(s, "wait 1").join("\n") + "\n";
    expect(said).not.toMatch(/heels of us|overrun|I must (make|shorten) sail/);
    expect(w.wind.meanSpeed).toBe(0);
    // A merchant that knows us an enemy runs, or makes for the brig: in a calm she can do neither.
    const fled: string[] = [];
    for (const cv of w.convoy!.vessels.filter((x) => x.role === "merchant")) {
      const out: GameEvent[] = [];
      flee(w, cv, w.ships.find((v) => v.id === cv.id)!, "colours", out);
      fled.push(...out.map((e) => describeEvent(e, w) ?? ""));
    }
    expect(fled.join("\n")).not.toMatch(/has made all sail and is running|is making for/);
    expect(fled.join("\n")).toMatch(/would (run|make for the \w+), sir, but she lies becalmed/);
  });

  it("a speed ordered in the calm: the master says nothing of the sail it would take", () => {
    const r = knownLevel(startLevel("first-command", { ...OPTS, calm: true }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session;
    execute(s, "out sweeps");
    let said = execute(s, "make two knots").join("\n") + "\n";
    for (let i = 0; i < 15; i++) said += execute(s, "wait 1").join("\n") + "\n";
    expect(said).not.toMatch(/She'll not make|all the sail|I must (make|shorten) sail|overrun/);
  });

  it("is kept in the REPL's record and played again by the replay; a header without it is the level's own weather", () => {
    const r = knownLevel(startLevel("first-command", { ...OPTS, calm: true }));
    if ("error" in r) throw new Error(r.error);
    const file = join(root(), "rec.jsonl");
    execute(r.session, `record ${file}`);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.calm).toBe(true);
    const again = knownLevel(startLevel("first-command", { ...OPTS, replay: log }));
    if ("error" in again) throw new Error(again.error);
    expect(isCalm(again.session.clock.world)).toBe(true);

    const { calm: _, ...bare } = log.header;
    const old = knownLevel(startLevel("first-command", { ...OPTS, replay: { ...log, header: bare } }));
    if ("error" in old) throw new Error(old.error);
    expect(isCalm(old.session.clock.world)).toBe(false);
  });

  it("is written in the parse journal's start record, and the journal's replay plays it calm and says so", () => {
    const journal = join(root(), "j.jsonl");
    const r = knownLevel(startLevel("first-command", { ...OPTS, calm: true, journal }));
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
