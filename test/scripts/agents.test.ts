/** What the agents do with their time (scripts/agents.ts), read from their own transcripts. */
import { mkdtempSync, readFileSync, statSync, truncateSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bucketed, busy, doingOf, enough, linesBack, shares, spansOf, timeOf, BUCKET, type Doing, type Span } from "../../scripts/agents.ts";

const S = 1000, MIN = 60 * S, T0 = Date.UTC(2026, 11, 28);
const line = (s: number, o: object) => ({ timestamp: new Date(T0 + s * S).toISOString(), cwd: "/r/.claude/worktrees/boats", ...o });
const asks = (s: number, id: string, command: string, more: object = {}) => line(s, { type: "assistant", message: { stop_reason: "tool_use", content: [{ type: "tool_use", id, name: "Bash", input: { command, ...more } }] } });
const answered = (s: number, id: string, content = "done") => line(s, { type: "user", message: { content: [{ type: "tool_result", tool_use_id: id, content }] } });
const says = (s: number, words: string, more: object = {}) => line(s, { type: "user", message: { content: words }, ...more });
const ends = (s: number) => line(s, { type: "assistant", message: { stop_reason: "end_turn", content: [{ type: "text", text: "Done." }] } });
const told = (spans: Span[]) => spans.map((x) => [x.doing, (x.to - x.from) / S]);

describe("what a command is", () => {
  it.each<[Doing, string]>([
    ["test", "./scripts/test.sh loop"], ["test", "python3 - <<'E'\nx\nE\n./scripts/test.sh check test/a.test.ts"], ["test", "coord land -m 'x'"], ["test", "npx tsc --noEmit -p ."],
    ["edit", "git diff --stat"], ["edit", "./scripts/test.sh traffic"], ["run", "npx tsx src/cli/play.ts new landing"], ["run", "npm run deck:build"],
    ["land", 'for i in $(seq 17); do coord staging | grep -q "boats" || break; sleep 10; done'], ["land", "sleep 178; git log --oneline -3 main | cat"],
    ["test", 'for i in $(seq 17); do grep -q "test.sh:" $D/week5.txt && break; sleep 10; done; coord staging | head -3'], ["run", "until grep -q finished out.txt; do sleep 5; done"], ["wait", "sleep 175"],
  ])("%s: %s", (doing, command) => expect(doingOf("Bash", { command })).toBe(doing));
  it("a question to the user is no work, and nor is waiting for a worker", () => expect([doingOf("AskUserQuestion", {}), doingOf("Agent", {}), doingOf("Edit", {})]).toEqual(["idle", "idle", "edit"]));
});

describe("an agent's time, from its transcript", () => {
  it("is writing until it asks for something, and then whatever was asked for until the answer", () => {
    expect(told(spansOf([says(0, "mend it"), asks(20, "a", "./scripts/test.sh loop"), answered(50, "a"), asks(60, "b", "git diff"), answered(61, "b"), ends(70)]))).toEqual([["write", 20], ["test", 30], ["write", 10], ["edit", 1], ["write", 9]]);
  });
  it("of things asked for together, counts the first not yet done, for they are done in turn", () => {
    expect(told(spansOf([says(0, "x"), asks(1, "a", "sleep 170; coord staging"), asks(2, "b", "./scripts/test.sh loop"), answered(171, "a"), answered(190, "b"), ends(191)]))).toEqual([["write", 1], ["land", 170], ["test", 19], ["write", 1]]);
  });
  it("after its turn is idle till the user speaks, but at the job it left running if that is what called it back", () => {
    const left = [says(0, "x"), asks(1, "a", "./scripts/test.sh deck", { run_in_background: true }), answered(2, "a", "Command running in background with ID: b77. Output"), ends(10)];
    expect(told(spansOf([...left, says(100, "<task-notification>\n<task-id>b77</task-id>"), ends(110)])).slice(-2)).toEqual([["test", 90], ["write", 10]]);
    expect(told(spansOf([...left, says(100, "how is it?"), ends(110)])).slice(-2)).toEqual([["idle", 90], ["write", 10]]);
  });
  it("a gap longer than any command or answer takes is a session that was closed, and no work", () => {
    expect(told(spansOf([says(0, "x"), asks(5, "a", "./scripts/test.sh loop"), answered(5 + 3600, "a")]))).toEqual([["write", 5], ["idle", 3600]]);
  });
});

describe("the time in parcels of ten minutes", () => {
  const span = (doing: Doing, from: number, to: number, tree = "boats"): Span => ({ doing, from: from * MIN, to: to * MIN, tree });
  it("parts a span at the parcel's edge, leaves out the idle, and takes a wait at the gate out of the tests it was in", () => {
    const b = bucketed([span("test", 5, 15), span("idle", 15, 40)], [{ tree: "boats", from: 6 * MIN, to: 8 * MIN }, { tree: "other", from: 5 * MIN, to: 15 * MIN }]);
    expect(b).toEqual({ 0: { test: 3 * MIN, line: 2 * MIN }, 1: { test: 5 * MIN } });
  });
  it("adds up each agent's shares, and how many were at work at once while anyone was", () => {
    const one = { 0: { write: BUCKET }, 1: { write: BUCKET / 2, land: BUCKET / 2 } }, two = { 1: { test: BUCKET } };
    expect(shares([one, two], 0, 100 * BUCKET)).toEqual({ agents: 2, work: 3 * BUCKET, by: { write: 1.5 * BUCKET, land: BUCKET / 2, test: BUCKET }, atOnce: 1.5 });
    expect(shares([one, two], BUCKET, 2 * BUCKET)).toMatchObject({ agents: 2, atOnce: 2 });
    expect(shares([one], 5 * BUCKET, 9 * BUCKET)).toEqual({ agents: 0, work: 0, by: {}, atOnce: 0 });
  });
});

describe("whether there are enough of them", () => {
  const s = (o: Partial<Record<Doing, number>>, atOnce: number) => ({ agents: 3, work: 100 * MIN, by: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v! * MIN])), atOnce });
  it("says there is room when few are at work, nothing waits for the machine and it is not busy", () => expect(enough(s({ write: 100 }, 2.5), 5, 0.4)).toMatch(/^Room for more/));
  it("says they are too many when they stand in line", () => expect(enough(s({ write: 70, line: 30 }, 5), 5, 0.9)).toMatch(/^Too many.*30%/));
  it("does not call for more on a busy machine, nor when all the places are taken", () => {
    expect(enough(s({ write: 100 }, 2.5), 5, 0.9)).toMatch(/^No room/);
    expect(enough(s({ write: 100 }, 4.8), 5, 0.4)).toMatch(/^About right/);
  });
  it("says so when the machine's load is not known, and nothing of a time with no work", () => {
    expect(enough(s({ write: 100 }, 2.5), 5, null)).toMatch(/not known/);
    expect(enough({ agents: 0, work: 0, by: {}, atOnce: 0 }, 5, 0.1)).toBe("");
  });
});

describe("how busy the machine was", () => {
  it("is the processors' work between one note and the next, over a restart and a long quiet left out", () => {
    const at = (m: number, busyFor: number, all: number) => ({ at: m * MIN, busy: busyFor, all });
    expect(busy([at(0, 100, 1000), at(10, 600, 2000), at(20, 700, 3000)])).toBeCloseTo(0.3);
    expect(busy([at(0, 5000, 9000), at(5, 10, 20), at(10, 15, 30)])).toBeCloseTo(0.5);
    expect(busy([at(0, 0, 0), at(300, 1, 1000)])).toBeNull();
    expect(busy([])).toBeNull();
    expect(busy([at(0, 0, 10), at(20, 5, 20)], 30 * MIN)).toBeNull(); // too short a time to go by
    expect(busy([at(0, 0, 10), at(20, 5, 20)], 20 * MIN)).toBeCloseTo(0.5);
  });
});

describe("reading the transcripts", () => {
  it("reads a file's lines from the last to the first, whatever the size of its parts", () => {
    const f = join(mkdtempSync(join(tmpdir(), "ayp-agents-")), "x.jsonl");
    writeFileSync(f, "one\ntwo, longer\n\nthrée\nfour\n");
    for (const part of [1, 3, 7, 1000]) expect([...linesBack(f, part)]).toEqual(["four", "thrée", "two, longer", "one"]);
  });
  it("keeps what it has read, and reads again only what has grown", () => {
    const d = mkdtempSync(join(tmpdir(), "ayp-agents-")), f = join(d, "s.jsonl"), kept = join(d, "kept.json");
    const put = (...o: object[]) => o.map((x) => JSON.stringify(x) + "\n").join("");
    writeFileSync(f, put(says(0, "x"), asks(30, "a", "./scripts/test.sh loop"), answered(60, "a"), ends(90)));
    const first = timeOf([f], kept, T0 - MIN, []);
    expect(shares(first, T0 - MIN, T0 + 60 * MIN).by).toEqual({ write: 60 * S, test: 30 * S });
    expect(timeOf([f], kept, T0 - MIN, [])).toEqual(first);
    expect(JSON.parse(readFileSync(kept, "utf8"))[f].size).toBe(statSync(f).size);
    appendFileSync(f, put(says(6000, "more"), ends(6040)));
    expect(shares(timeOf([f], kept, T0 - MIN, []), T0 - MIN, T0 + 200 * MIN).by).toEqual({ write: 100 * S, test: 30 * S });
    truncateSync(kept, 5);
    expect(shares(timeOf([f], kept, T0 - MIN, []), T0 - MIN, T0 + 200 * MIN).by).toEqual({ write: 100 * S, test: 30 * S });
  });
});
