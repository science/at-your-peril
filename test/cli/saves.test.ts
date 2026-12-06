/** Keeping working-up progress on disk, and saving it as the day goes. */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fileStore, keepLevelRecord, keepProgress, levelStore, memoryLevelStore, memoryStore, progressSource, readMenu } from "../../src/cli/saves.ts";
import { newLevelRecord, recordResult } from "../../src/cli/levels.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { readCommandLog, type CommandLog } from "../../src/cli/record.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createBoard } from "../../src/exercise/board.ts";
import { newProgress, progressAfter } from "../../src/exercise/progress.ts";
import type { TaskResult } from "../../src/exercise/result.ts";

const tmp = () => mkdtempSync(join(tmpdir(), "ayp-saves-"));
const result = (trial: string): TaskResult => ({
  trial, title: trial, accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000,
  touches: 0, par: 2800, limit: 5400, splits: [],
});

describe("the save file", () => {
  it("saves and loads progress; nothing saved yet loads as null", () => {
    const store = fileStore("captain", tmp());
    expect(store.load()).toBeNull();
    const p = progressAfter(newProgress("Apollo"), 1, 45, [result("narrows")]);
    store.save(p);
    expect(store.load()).toEqual(p);
    expect(JSON.parse(readFileSync(store.where, "utf8"))).toEqual(p);
  });

  it("refuses a file that is not a save, saying where it is", () => {
    const dir = tmp();
    writeFileSync(join(dir, "odd.json"), "{\"hello\": 1}");
    expect(() => fileStore("odd", dir).load()).toThrow(/odd\.json.*not a working-up save/);
  });

  it("takes only plain names", () => {
    expect(() => fileStore("../escape", tmp())).toThrow(/letters, digits/);
  });
});

describe("saving as the day goes", () => {
  it("each result is saved at once, folded into the progress the day began with", () => {
    const start = progressAfter(newProgress("Apollo"), 1, 45, [result("triangle")]);
    const s = createSession(createBoard(1, { par: false, progress: start }));
    const store = memoryStore();
    keepProgress(s, store);
    execute(s, "wait 1");
    expect(store.saved).toHaveLength(0); // nothing to save yet: the day does not count
    s.clock.world.board!.results.push(result("narrows"));
    execute(s, "wait 1");
    expect(store.saved).toHaveLength(1);
    expect(store.saved[0]!.day).toBe(2);
    expect(Object.keys(store.saved[0]!.tasks).sort()).toEqual(["narrows", "triangle"]);
    execute(s, "wait 1");
    expect(store.saved).toHaveLength(1); // only when something new happens
  });

  it("the scenario starts from the saved progress", () => {
    const start = progressAfter(newProgress("Apollo"), 3, 45, [result("narrows")]);
    const w = SCENARIOS["working-up"]!.create(1, { progress: start, par: false });
    expect(w.board!.day).toBe(4);
    expect(w.board!.progress).toEqual(start);
  });

  it("a single trial, too, can be made without working out par (for tests)", () => {
    expect(SCENARIOS["triangle"]!.create(1, { par: false }).exercise!.par).toBeNull();
  });

  it("a recording keeps the progress the day began with, so it replays the same day", () => {
    const start = progressAfter(newProgress("Apollo"), 1, 45, [result("narrows")]);
    const s = createSession(createBoard(1, { par: false, progress: start }), { scenario: "working-up", seed: 1 });
    const file = join(tmp(), "day.jsonl");
    execute(s, `record ${file}`);
    expect(readCommandLog(readFileSync(file, "utf8")).header.progress).toEqual(start);
  });
});

describe("where a session's progress comes from", () => {
  const saved = progressAfter(newProgress("Apollo"), 2, 45, [result("narrows")]);

  it("working up reads the named save and keeps it; a first game starts with none", () => {
    const dir = tmp();
    const first = progressSource("working-up", "captain", null, dir);
    expect(first.progress).toBeUndefined();
    expect(first.store?.where).toBe(join(dir, "captain.json"));
    first.store!.save(saved);
    expect(progressSource("working-up", "captain", null, dir).progress).toEqual(saved);
  });

  it("--no-save and the other scenarios read and keep nothing", () => {
    const dir = tmp();
    fileStore("captain", dir).save(saved);
    expect(progressSource("working-up", null, null, dir)).toEqual({ progress: undefined, store: null });
    expect(progressSource("narrows", "captain", null, dir)).toEqual({ progress: undefined, store: null });
  });

  it("a replay starts from the progress in its header and never writes the save", () => {
    const dir = tmp();
    const log = { header: { version: 1, scenario: "working-up", seed: 1, autoPause: "normal", progress: saved }, entries: [] } as unknown as CommandLog;
    expect(progressSource("working-up", "captain", log, dir)).toEqual({ progress: saved, store: null });
  });
});

describe("the record of levels (docs/design/level-menu.md)", () => {
  it("is kept beside the working-up save, as <name>.levels.json, and loads as a new record when there is none", () => {
    const dir = tmp();
    const store = levelStore("captain", dir);
    expect(store.where).toBe(join(dir, "captain.levels.json"));
    expect(store.load()).toEqual(newLevelRecord());
    const rec = recordResult(newLevelRecord(), result("narrows"));
    store.save(rec);
    expect(levelStore("captain", dir).load()).toEqual(rec);
  });

  it("refuses a file that is not a record of levels, and a name that is not plain", () => {
    const dir = tmp();
    writeFileSync(join(dir, "odd.levels.json"), "[1]");
    expect(() => levelStore("odd", dir).load()).toThrow(/odd\.levels\.json.*not a record of levels/);
    expect(() => levelStore("../escape", dir)).toThrow(/letters, digits/);
  });

  it("a trial played on its own is recorded when it has a result, once for each result", () => {
    const s = createSession(SCENARIOS["narrows"]!.create(1, { par: false }), { scenario: "narrows" });
    const store = memoryLevelStore();
    keepLevelRecord(s, "narrows", store);
    execute(s, "wait 1");
    expect(store.saved).toHaveLength(0);
    s.clock.world.exercise!.result = result("narrows");
    execute(s, "wait 1");
    execute(s, "wait 1");
    expect(store.saved).toHaveLength(1);
    expect(store.saved[0]!.levels.narrows).toMatchObject({ accomplished: true, attempts: 1 });
  });

  it("free sailing and working up are not recorded here (working up keeps its own save)", () => {
    const store = memoryLevelStore();
    const s = createSession(createBoard(1, { par: false }), { scenario: "working-up" });
    keepLevelRecord(s, "working-up", store);
    s.clock.world.board!.results.push(result("narrows"));
    execute(s, "wait 1");
    expect(store.saved).toHaveLength(0);
  });

  it("the menu reads both files; a file it cannot read is named and counts as empty", () => {
    const dir = tmp();
    levelStore("captain", dir).save(recordResult(newLevelRecord(), result("narrows")));
    fileStore("captain", dir).save(progressAfter(newProgress("Apollo"), 1, 45, [result("triangle")]));
    const menu = readMenu("captain", dir);
    expect(menu.lines.join("\n")).toMatch(/\[x\] The triangle[\s\S]*\[x\] The narrows/);
    expect(menu.problems).toEqual([]);
    writeFileSync(join(dir, "captain.json"), "nonsense");
    const broken = readMenu("captain", dir);
    expect(broken.problems.join("\n")).toMatch(/captain\.json/);
    expect(broken.lines.join("\n")).toMatch(/\[x\] The narrows/);
    expect(readMenu(null, dir).lines.join("\n")).toMatch(/\[ \] The narrows/); // --no-save: nothing read
  });
});
