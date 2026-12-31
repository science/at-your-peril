/**
 * The journal's record of the game itself (the user, 2026-12-11: "the playthrough log isn't logging major
 * events like damage issues"): beside each line typed, a start row, a row for every event the game raised
 * with the words it was told in, and each game minute the state of every vessel. The report reads them back.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { journalReport, readJournal, readRecords } from "../../src/cli/journal.ts";
import { startRecord } from "../../src/cli/journal-record.ts";
import { studyFromPage, submit } from "../../src/cli/session.ts";

const tmp = () => join(mkdtempSync(join(tmpdir(), "ayp-journal-")), "j.jsonl");

function firstCommand(file: string) {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null, journal: file });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}

describe("the journal's record of the game", () => {
  it("writes a start row, the events with their words, and each minute every vessel's state", async () => {
    const file = tmp();
    const s = firstCommand(file);
    await submit(s, "beat to quarters");
    await submit(s, "wait 3");
    const recs = readRecords(readFileSync(file, "utf8"));
    const start = recs.find((r) => r.rec === "start")!;
    expect(start).toMatchObject({ scenario: "first-command", seed: 1 });
    const events = recs.filter((r) => r.rec === "event");
    expect(events).toContainEqual(expect.objectContaining({ type: "OrderCompleted", text: "Master: Steady, sir: N." }));
    const states = recs.filter((r) => r.rec === "state");
    expect(states.length).toBeGreaterThanOrEqual(3);
    const ship = states[0]!.ships!.find((v) => v.id === "pelican")!;
    expect(ship).toMatchObject({ name: "Pelican" });
    expect(typeof ship.kn).toBe("number");
    expect(states[0]!.ships!.some((v) => v.convoy)).toBe(true); // the convoy's vessels say what they are doing
    // The lines typed are read as before.
    expect(readJournal(readFileSync(file, "utf8")).map((r) => r.line)).toEqual(["beat to quarters", "wait 3"]);
  });

  it("says which making of the game wrote it, where that is known: another may not play the same lines to the same end", () => {
    const { world } = firstCommand(tmp()).clock;
    expect(startRecord(world, "first-command", 1, undefined, undefined, "3c59f00d11")).toMatchObject({ rec: "start", build: "3c59f00d11" });
    expect(startRecord(world, "first-command", 1)).not.toHaveProperty("build");
  });

  it("the report lists the game's major events and the vessels' state at the end", async () => {
    const file = tmp();
    const s = firstCommand(file);
    await submit(s, "beat to quarters");
    await submit(s, "wait 3");
    const report = journalReport([readJournal(readFileSync(file, "utf8"))], [readRecords(readFileSync(file, "utf8"))]);
    expect(report).toContain("Major events");
    expect(report).toContain("At the end");
    expect(report).toContain("Pelican");
  });

  it("journals each study the deck page asks for, with what was shown or why not, and the report lists them and the studies dropped (T126)", async () => {
    const file = tmp();
    const s = firstCommand(file);
    await submit(s, "wait 1");
    const w = s.clock.world, us = w.ships[0]!;
    const id = Object.keys(us.known?.list ?? {}).find((k) => us.known!.list[k]!.kind === "vessel" && us.known!.list[k]!.deck)!;
    studyFromPage(s, `study ${id} steady`);
    studyFromPage(s, "study nobody");
    const recs = readRecords(readFileSync(file, "utf8")).filter((r) => r.rec === "study");
    expect(recs).toHaveLength(2);
    expect(recs[0]).toMatchObject({ line: `study ${id} steady`, vessel: id });
    expect(recs[0]!.rec === "study" && recs[0]!.shown).toMatchObject({ course: expect.any(Number), speedKn: expect.any(Number) });
    expect(recs[1]).toMatchObject({ line: "study nobody", why: expect.stringMatching(/No vessel/) });
    // Not lines the captain typed.
    expect(readJournal(readFileSync(file, "utf8")).map((r) => r.line)).toEqual(["wait 1"]);
    // And a study dropped, as the book raises it.
    const dropped = { rec: "event" as const, t: 700, type: "StudyDropped", sig: 0, data: { vessel: id, why: "heading" } };
    const report = journalReport([readJournal(readFileSync(file, "utf8"))], [[...readRecords(readFileSync(file, "utf8")), dropped]]);
    expect(report).toContain("Studies through the glass (2 asked, 1 shown, 1 dropped)");
    expect(report).toMatch(new RegExp(`study ${id} steady: steering`));
    expect(report).toMatch(/study nobody: not shown, \(No vessel/);
    expect(report).toMatch(new RegExp(`00:11:40 dropped, ${id}: heading`));
  });
});
