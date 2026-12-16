/**
 * The master's wrong-hand question, asked while she can still tack and fetch the mark, is a warning about the board
 * she is on (tickets.md, T68). The user's run of windward and leeward at seed 5 (2026-12-15): beating up to No. 1, still
 * 780 m off and short of the lay line, the master said "As she lies, sir, we shall leave No. 1 to starboard..." at
 * 1:00:26 and again at 1:03:02, though she had only to hold her board and tack at the lay line, as the user did. Past
 * the lay line, or close aboard, he asks as before.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readJournal } from "../../src/cli/journal.ts";
import { replayJournal } from "../../src/cli/journal-replay.ts";

const JOURNAL = join(import.meta.dirname, "..", "fixtures", "journals", "t68-wrong-hand.jsonl");
const rows = readJournal(readFileSync(JOURNAL, "utf8"));
const said = (lines: string[]) => lines.filter((l) => /Master: .*leave No\. 1 to starboard/.test(l));

describe("the wrong-hand question as a warning about the board she is on (T68)", () => {
  it("at 1:00:26, short of the lay line, he warns of holding this board past it", () => {
    const { lines } = replayJournal(rows.filter((r) => r.t < 3627), { every: 1e9 });
    const asked = said(lines);
    expect(asked.length).toBeGreaterThan(0);
    expect(asked[0]).toContain("If she holds this board past the lay line, sir, we shall leave No. 1 to starboard, and our orders are to leave it to larboard.");
  });

  it("left standing on past the lay line, he asks as she lies", () => {
    const { lines } = replayJournal(rows.filter((r) => r.t < 3847), { every: 1e9, extra: 600 });
    const asked = said(lines);
    expect(asked.some((l) => l.includes("As she lies, sir, we shall leave No. 1 to starboard"))).toBe(true);
  });
});
