/**
 * Replaying a parse journal (docs/design/alongside-by-hand.md, A0): the captain's lines at their
 * game times, what the game says to each as it is now, and a line of the ship's state between them.
 */
import { describe, expect, it } from "vitest";
import { replayArgs, type JournalRow } from "../../src/cli/journal.ts";
import { replayJournal } from "../../src/cli/journal-replay.ts";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startLevel } from "../../src/cli/game.ts";
import { readRecords } from "../../src/cli/journal.ts";

const row = (t: number, line: string, more: Partial<JournalRow> = {}): JournalRow =>
  ({ v: 1, wall: "2026-12-07T00:00:00.000Z", t, scenario: "hoy", seed: 1, line, kind: "order", tier: "lexicon", out: [], ...more });

describe("replaying a journal", () => {
  it("gives each line at its game time with the game's answer, and the ship's state between", () => {
    const r = replayJournal([row(0, "sail the course"), row(0, "x5", { kind: "command", tier: null }), row(95, "steer 240"), row(100, "quit", { kind: "command", tier: null })], { every: 30 });
    const text = r.lines.join("\n");
    expect(text).toMatch(/^0 > sail the course$/m);
    expect(text).toMatch(/^95 > steer 240$/m);
    expect(text).toMatch(/^95 > steer 240\n {6}Master: Aye aye, sir\. The helm is yours, sir\.$/m);
    // The clock's own commands are the journal's times already.
    expect(text).not.toMatch(/> x5|> quit/);
    // State every 30 s: heading, speed, sail, the orders in hand, and where she lies from the hoy.
    const state = r.lines.filter((l) => /^\s+\[t=\d+\]/.test(l));
    expect(state.map((l) => Number(/t=(\d+)/.exec(l)![1]))).toEqual([0, 30, 60, 90]);
    expect(state[1]).toMatch(/hdg \d+° \d+\.\d kn/);
    expect(state[1]).toMatch(/helm: sail the course/);
    expect(state[1]).toMatch(/the hoy \(moored\): \d+ m (ahead|astern|abeam)/);
    expect(text).toMatch(/sails: .*main-topsail/);
  });

  it("applies a stored reply, so a line a paid tier understood needs no service", () => {
    const reply = { kind: "directive", directive: { intent: { kind: "steer", course: { kind: "absolute", deg: 200 } } } } as JournalRow["reply"];
    const r = replayJournal([row(0, "kindly put her head two hundred", { tier: "jev", reply })], { every: 30, extra: 30 });
    expect(r.lines.join("\n")).toMatch(/\[t=30\] hdg \d+° \d\.\d kn \| helm: steer SSW/);
  });

  it("reads a line again when the lexicon reads it now, rather than applying the paid tier's old reply", () => {
    // Before every-order-understood, the model refused this; the stored refusal must not hide that it is read now.
    const reply = { kind: "no-order", message: "Begging your pardon, sir, that is not an order I can carry out from the quarterdeck." } as JournalRow["reply"];
    const r = replayJournal([row(0, "steer 240", { tier: "model", reply })], { every: 30 });
    expect(r.lines.join("\n")).toMatch(/^0 > steer 240\n {6}Master: Aye aye, sir\./m);
  });

  it("lists what would have stopped the game in normal auto-pause, and runs on after the last line", () => {
    const r = replayJournal([row(0, "sail the course")], { every: 60, extra: 240 });
    expect(r.end).toBe(240);
    // Over the start line the hoy slips her buoy: told, and no stop in real time (T115: only what must be decided now).
    expect(r.lines.some((l) => /slip/i.test(l))).toBe(true);
    expect(r.stops.some((s) => /slip/i.test(s.text))).toBe(false);
    for (const s of r.stops) expect(r.lines.some((l) => l.includes("■") && l.includes(s.text))).toBe(true);
  });

  it("starts printing at --from", () => {
    const r = replayJournal([row(0, "sail the course"), row(100, "status", { kind: "command", tier: null })], { every: 30, from: 90 });
    expect(r.lines.join("\n")).not.toMatch(/^0 > sail the course$/m);
    expect(r.lines.join("\n")).toMatch(/^100 > status$/m);
    expect(r.lines.filter((l) => /^\s+\[t=\d+\]/.test(l)).map((l) => Number(/t=(\d+)/.exec(l)![1]))).toEqual([90]);
  });

  it("plays the game under the journal's own damage and escorts, and says so (the user's UAT, 2026-12-18)", () => {
    // Played without them, the user's first command of seed 27205 (real damage, the escorts together) went another way
    // from the first shot, and the fault he found could not be seen in the replay.
    const fc = (t: number, line: string) => row(t, line, { scenario: "first-command", seed: 27205 });
    const r = replayJournal([fc(0, "raise french colours")], { every: 60, damage: "real", escorts: "coordinated" });
    expect(r.lines[0]).toBe("(Played under real damage, the escorts together, as the journal's game was.)");
    expect(replayJournal([fc(0, "raise french colours")], { every: 60 }).lines[0]).toMatch(/^\s+\[t=0\]/);
  });

  it("plays the night of the career's landing the journal was written on (T223)", () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-journal-")), "j.jsonl");
    const r = startLevel("landing", { seed: 3, autoPause: "off", station: null, save: null, night: 28, journal: file, nextTaught: true });
    if ("error" in r) throw new Error(r.error);
    const start = readRecords(readFileSync(file, "utf8")).find((x) => x.rec === "start");
    if (start?.rec !== "start") throw new Error("no start record");
    expect(start.game).toMatchObject({ scenario: "landing", seed: 3, night: 28, nextTaught: true });
    const rows = [row(0, "status", { scenario: "landing", seed: 3 })];
    const days: number[] = []; // by the calendar: the two nights have one weather since 2026-12-26
    const now = replayJournal(rows, { every: 60, extra: 60, game: start.game!, observe: (w) => { days.push(w.epoch!); return []; } });
    expect(now.lines[0]).toContain("the night of the 28th");
    expect(days[0]).toBe(r.session.clock.world.epoch);
    // A journal without it plays the level's own night, as before.
    const old: number[] = [];
    replayJournal(rows, { every: 60, extra: 60, observe: (w) => { old.push(w.epoch!); return []; } });
    expect(old[0]).not.toBe(days[0]);
  });

  it("refuses a command log, and a row with no game time, rather than spinning without end (T102)", () => {
    // A play.ts game log read as a journal: its header has a scenario and no time, its end no line.
    const log = [
      { type: "commands", v: 3, scenario: "hoy", seed: 1, autoPause: "normal" },
      { t: 0, line: "sail the course" },
      { type: "end", t: 60 },
    ] as unknown as JournalRow[];
    expect(() => replayJournal(log)).toThrow(/a command log, not a parse journal.*play\.ts look/s);
    expect(() => replayJournal([row(0, "sail the course"), row(Number.NaN, "steer 240")])).toThrow(/line 2 .*no game time/);
    expect(() => replayJournal([row(0, "sail the course"), { ...row(30, ""), line: undefined } as unknown as JournalRow])).toThrow(/line 2 .*no line/);
  });

  it("reads its arguments from the command line", () => {
    expect(replayArgs(["journal/a.jsonl", "--every", "10", "--from", "500", "--extra", "600"])).toEqual({ file: "journal/a.jsonl", every: 10, from: 500, extra: 600 });
    expect(replayArgs(["a.jsonl"])).toEqual({ file: "a.jsonl" });
    expect(replayArgs([])).toMatch(/^Usage/);
    expect(replayArgs(["a.jsonl", "--every", "0"])).toMatch(/--every wants/);
    expect(replayArgs(["a.jsonl", "--fast"])).toMatch(/No such option/);
  });
});
