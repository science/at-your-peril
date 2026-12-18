/** The level menu (docs/design/level-menu.md): the levels, the record of what is done, and the player's choice. */
import { describe, expect, it } from "vitest";
import { CAREER_ENTRY, chooseLevel, LEVELS, levelStatus, menuLines, newLevelRecord, recordResult } from "../../src/cli/levels.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { BOARD_STATIONS } from "../../src/exercise/parts.ts";
import { newProgress, progressAfter } from "../../src/exercise/progress.ts";
import type { TaskResult } from "../../src/exercise/result.ts";

const result = (trial: string, over: Partial<TaskResult> = {}): TaskResult => ({
  trial, title: trial, accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000,
  touches: 0, par: 2800, limit: 5400, splits: [], ...over,
});
const failed = (trial: string) => result(trial, { accomplished: false, grade: null, reason: "outside the time", total: 9000 });

describe("the levels", () => {
  it("lists every scenario once: free sailing first, then the sea trials, then working up", () => {
    expect(LEVELS.map((l) => l.name).filter((n) => n !== CAREER_ENTRY).sort()).toEqual(Object.keys(SCENARIOS).filter((n) => !SCENARIOS[n]!.hidden).sort());
    const kinds = LEVELS.map((l) => l.kind);
    expect(kinds.indexOf("trial")).toBeGreaterThan(kinds.lastIndexOf("sailing"));
    expect(kinds.indexOf("working-up")).toBeGreaterThan(kinds.lastIndexOf("trial"));
    expect(LEVELS.find((l) => l.name === "narrows")).toMatchObject({ title: "The narrows", kind: "trial" });
    expect(LEVELS.find((l) => l.name === "demo")!.kind).toBe("sailing");
  });
});

describe("the record", () => {
  it("keeps the best accomplished result of each trial, and counts every attempt", () => {
    let rec = newLevelRecord();
    rec = recordResult(rec, failed("narrows"));
    expect(rec.levels.narrows).toMatchObject({ accomplished: false, grade: null, attempts: 1 });
    rec = recordResult(rec, result("narrows", { grade: "satisfactory", total: 4000 }));
    rec = recordResult(rec, result("narrows", { grade: "highly creditable", total: 2700 }));
    rec = recordResult(rec, result("narrows", { grade: "creditable", total: 2600 })); // faster but a worse grade
    rec = recordResult(rec, failed("narrows")); // a failure never takes away a success
    expect(rec.levels.narrows).toEqual({ accomplished: true, grade: "highly creditable", total: 2700, attempts: 5 });
  });

  it("does not change the record it is given", () => {
    const rec = newLevelRecord();
    recordResult(rec, result("narrows"));
    expect(rec.levels).toEqual({});
  });
});

describe("a level's status", () => {
  it("a trial is done when accomplished on its own or on the working-up board, with the better of the two", () => {
    const narrows = LEVELS.find((l) => l.name === "narrows")!;
    expect(levelStatus(narrows, newLevelRecord(), null)).toMatchObject({ done: false });
    const board = progressAfter(newProgress("Apollo"), 1, 45, [result("narrows", { grade: "satisfactory", total: 5000 })]);
    expect(levelStatus(narrows, newLevelRecord(), board)).toMatchObject({ done: true, grade: "satisfactory", total: 5000 });
    const alone = recordResult(newLevelRecord(), result("narrows", { grade: "highly creditable", total: 2500 }));
    expect(levelStatus(narrows, alone, board)).toMatchObject({ done: true, grade: "highly creditable", total: 2500 });
  });

  it("working up is done when the Admiralty has written; until then it counts its exercises and days", () => {
    const wu = LEVELS.find((l) => l.name === "working-up")!;
    const p = progressAfter(newProgress("Apollo"), 2, 45, [result("narrows"), result("triangle")]);
    expect(levelStatus(wu, newLevelRecord(), p)).toEqual({ done: false, grade: null, total: null, note: `2 of ${BOARD_STATIONS.length} exercises performed, 2 days sailed` });
    expect(levelStatus(wu, newLevelRecord(), { ...p, complete: true })).toMatchObject({ done: true, note: "complete: the Admiralty has written" });
    expect(levelStatus(wu, newLevelRecord(), null)).toMatchObject({ done: false, note: undefined });
  });

  it("free sailing is never marked done", () => {
    expect(levelStatus(LEVELS.find((l) => l.name === "demo")!, newLevelRecord(), null)).toEqual({ done: false, grade: null, total: null });
  });
});

describe("the menu", () => {
  it("numbers every level under its heading, and marks the trials and working up done or not", () => {
    const rec = recordResult(newLevelRecord(), result("narrows", { grade: "highly creditable", total: 2700 }));
    const text = menuLines(rec, null).join("\n");
    expect(text).toMatch(/Free sailing\n\s+1\. The demo/);
    expect(text).toMatch(/Sea trials\n/);
    expect(text).toMatch(/\d+\. \[x\] The narrows: highly creditable \(45 minutes\)/);
    expect(text).toMatch(/\d+\. \[ \] The triangle\n/);
    expect(text).toMatch(/Working up\n\s+\d+\. \[ \] Working up/);
    expect(text).not.toMatch(/\[.\] The demo/);
    expect(text).toMatch(/a number or a name/);
    for (const [i, l] of LEVELS.entries()) expect(text).toContain(`${i + 1}. `);
  });
});

describe("the career in the menu (the-career-frame.md, 'The menu')", () => {
  it("'Your career' comes last, after the first command, so no level's number moves", () => {
    expect(LEVELS.at(-1)).toMatchObject({ name: CAREER_ENTRY, kind: "career" });
    expect(LEVELS.at(-1)!.title).toMatch(/^Your career/);
    expect(LEVELS.at(-2)!.name).toBe("first-command");
    expect(menuLines(newLevelRecord(), null).join("\n")).toMatch(/\d+\. Your career/);
  });

  it("is chosen by its name or number; papers asks for his papers", () => {
    expect(chooseLevel("career")).toEqual({ level: LEVELS.at(-1) });
    expect(chooseLevel("your career")).toEqual({ level: LEVELS.at(-1) });
    expect(chooseLevel(String(LEVELS.length))).toEqual({ level: LEVELS.at(-1) });
    expect(chooseLevel(" Papers ")).toEqual({ papers: true });
  });
});

describe("the player's choice", () => {
  it("takes a number, a name or a title; quit ends; anything else says so", () => {
    expect(chooseLevel("3")).toEqual({ level: LEVELS[2] });
    expect(chooseLevel(" Narrows ")).toEqual({ level: LEVELS.find((l) => l.name === "narrows") });
    expect(chooseLevel("the narrows")).toEqual({ level: LEVELS.find((l) => l.name === "narrows") });
    expect(chooseLevel("sail drill")).toEqual({ level: LEVELS.find((l) => l.name === "sail-drill") });
    expect(chooseLevel("Working up")).toEqual({ level: LEVELS.find((l) => l.name === "working-up") });
    expect(chooseLevel("quit")).toEqual({ quit: true });
    expect(chooseLevel("exit")).toEqual({ quit: true });
    expect(chooseLevel("")).toEqual({ error: null });
    expect(chooseLevel("99")).toMatchObject({ error: expect.stringMatching(/no level 99/i) });
    expect(chooseLevel("narows")).toMatchObject({ error: expect.stringMatching(/no level "narows"/i) });
  });
});
