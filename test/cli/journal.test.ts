/**
 * The parse journal (command-system.md, step C6): every line the captain types, with what the
 * game made of it and what it said back, for reading how play goes in the rich interpreter. The
 * report reads journals back: what was not understood and what he typed next, the questions the
 * officers asked back, his answers to their questions, orders belayed at once, and what Jev or the
 * model understood that the lexicon could learn.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createSession, execute, submit } from "../../src/cli/session.ts";
import { journalReport, readJournal, type JournalRow } from "../../src/cli/journal.ts";
import { REPLY_LABELS, type ReplyLabel } from "../../src/command/replies.ts";
import type { Classifier } from "../../src/command/jev.ts";
import { frigateAtSea } from "../orders/support.ts";

const tmp = () => join(mkdtempSync(join(tmpdir(), "ayp-journal-")), "j.jsonl");

/** A session writing its journal to `file`, with a wall clock that moves 5 s each time it is read. */
function journalled(file: string, providers?: { jev: Classifier }) {
  let wall = Date.UTC(2026, 11, 4, 9, 0, 0);
  const s = createSession(frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 7 }), {
    scenario: "test", seed: 1, journal: { file, now: () => (wall += 5000) }, ...(providers ? { providers } : {}),
  });
  return s;
}

describe("the journal", () => {
  it("records each line typed: what it was taken for, by which tier, and what was said back", async () => {
    const file = tmp();
    const s = journalled(file);
    await submit(s, "steer south");
    await submit(s, "flibber the jib");
    await submit(s, "status");
    const rows = readJournal(readFileSync(file, "utf8"));
    expect(rows.map((r) => [r.line, r.kind, r.tier])).toEqual([
      ["steer south", "order", "lexicon"],
      ["flibber the jib", "not-understood", null],
      ["status", "command", null],
    ]);
    expect(rows[1]!.out).toEqual(["Officer of the watch: I don't understand, sir. (help sails has the words for it; help lists everything.)"]);
    expect(rows[0]).toMatchObject({ scenario: "test", seed: 1, t: 0, wall: "2026-12-04T09:00:05.000Z" });
  });

  it("records the question open when he answers, and the answer", async () => {
    const file = tmp();
    const s = journalled(file);
    execute(s, "steer east");
    execute(s, "wait 15"); // the master asks about the studding sails
    await submit(s, "I know it");
    const [row] = readJournal(readFileSync(file, "utf8"));
    expect(row).toMatchObject({ kind: "answer", answer: "noted", tier: "lexicon", inquiry: { kind: "studding-forward-of-beam", role: "master" } });
    expect(row!.inquiry!.question).toMatch(/studding sails/);
  });

  it("records Jev's reading of a reply in his own words", async () => {
    const file = tmp();
    const probabilities = Object.fromEntries(REPLY_LABELS.map((l) => [l, l === "silence" ? 0.88 : 0.01])) as Record<ReplyLabel, number>;
    const jev: Classifier = { classify: async () => { throw new Error("no"); }, classifyReply: async () => ({ choice: "silence", probabilities }) };
    const s = journalled(file, { jev });
    execute(s, "steer east");
    execute(s, "wait 15");
    await submit(s, "Leave off about the studding sails, will you");
    const [row] = readJournal(readFileSync(file, "utf8"));
    expect(row).toMatchObject({ kind: "answer", answer: "silence", tier: "jev", reading: { label: "silence", p: 0.88 } });
  });

  it("writes nothing when the session has no journal", async () => {
    const s = createSession(frigateAtSea());
    expect(s.journal).toBeNull();
    expect(await submit(s, "steer south")).toEqual(["Master: Aye aye, sir."]);
  });
});

describe("the journal report", () => {
  const row = (r: Partial<JournalRow> & Pick<JournalRow, "line" | "kind">, wall: number): JournalRow =>
    ({ v: 1, wall: new Date(Date.UTC(2026, 11, 4, 9, 0, wall)).toISOString(), t: wall, scenario: "narrows", seed: 1, tier: null, out: [], ...r });
  const session: JournalRow[] = [
    row({ line: "steer sou'sou'east", kind: "order", tier: "lexicon" }, 0),
    row({ line: "flibber the jib", kind: "not-understood", out: ["I don't understand, sir. (help lists the orders)"] }, 10),
    row({ line: "set the jib", kind: "order", tier: "jev" }, 20),
    row({ line: "keep her off a touch", kind: "order", tier: "jev" }, 40),
    row({ line: "belay", kind: "belay" }, 45),
    row({ line: "round the buoy", kind: "clarify", tier: "jev", out: ["Which mark, sir?"] }, 60),
    row({ line: "round No. 1", kind: "order", tier: "lexicon" }, 70),
    row({ line: "I've seen it", kind: "answer", tier: "jev", answer: "noted", reading: { label: "noted", p: 0.8 }, inquiry: { kind: "standing-into-danger", role: "master", question: "Shall we?" } }, 90),
  ];

  it("lists what was not understood with what he typed next, the questions asked back, and his answers", () => {
    const text = journalReport([session]);
    expect(text).toMatch(/1 session, 8 lines/);
    expect(text).toMatch(/Not understood \(1\):\n {2}"flibber the jib" \(narrows\)\n {4}next, 10 s later: "set the jib" \(order, jev\)/);
    expect(text).toMatch(/Asked back \(1\):\n {2}"round the buoy" -> Which mark, sir\?\n {4}next: "round No\. 1"/);
    expect(text).toMatch(/Answers to the officers \(1\):\n {2}noted \(jev, 0\.80\): "I've seen it" to the master on standing into danger/);
  });

  it("flags an order belayed at once as a possible misreading", () => {
    expect(journalReport([session])).toMatch(/Belayed within 30 s \(1\):\n {2}"keep her off a touch" \(order, jev\), belayed 5 s later/);
  });

  it("proposes lines Jev or the model understood, and that stood, for the lexicon to learn", () => {
    const text = journalReport([session]);
    expect(text).toMatch(/For the lexicon to learn \(2\):/);
    expect(text).toMatch(/"set the jib" \(jev, order\)/);
    expect(text).toMatch(/"I've seen it" \(jev, answer noted\)/);
    expect(text).not.toMatch(/"keep her off a touch" \(jev/); // belayed: not a candidate
  });
});
