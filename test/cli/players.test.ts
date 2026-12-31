/** The edition for players (docs/design/learning-the-ropes.md): its menu, its help, and nothing in it of the terminal, of files or of what is there for testing. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli/args.ts";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { startLevel } from "../../src/cli/game.ts";
import { findTopic } from "../../src/cli/help.ts";
import { newLevelRecord } from "../../src/cli/levels.ts";
import { NOT_FOR_PLAYERS, PLAYERS_TOPICS, playersHelp } from "../../src/cli/players-help.ts";
import { PLAYERS_LEVELS, playersChoice, playersMenu, playersSections } from "../../src/cli/players.ts";
import { levelStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { LESSONS } from "../../src/learn/lessons.ts";

const flat = (s: string) => s.replace(/\s+/g, " ");
const memory = (c: Career | null = null) => { let kept = c; return { where: "saves/x.career.json", load: () => kept, save: (x: Career) => { kept = x; }, get kept() { return kept; } }; };

describe("the players' menu", () => {
  it("has three ways on: learn the ropes, sail a trial, take command", () => {
    const sections = playersSections(newLevelRecord(), null);
    expect(sections.map((s) => s.kind)).toEqual([...(LESSONS.length ? ["lesson"] : []), "trial", "career"]);
    expect(sections.flatMap((s) => s.levels.map((l) => l.n))).toEqual(PLAYERS_LEVELS.map((_, i) => i + 1));
  });
  it("offers no prototype, and nothing that is there for testing, by number or by name", () => {
    for (const name of ["landing-patrol", "cliff-path", "false-lights", "demo", "raid", "the-week", "pilots-channel", "working-up"]) expect(playersChoice(name)).toHaveProperty("error");
    expect(playersChoice(`${PLAYERS_LEVELS.length + 1}`)).toHaveProperty("error");
    expect(playersChoice("take command")).toMatchObject({ level: { name: "career" } });
    expect(playersChoice("narrows")).toMatchObject({ level: { name: "narrows" } });
  });
  it("comes back when he would leave it, for there is nowhere else to go", () => { for (const l of ["quit", "", "back"]) expect(playersChoice(l)).toEqual({ menu: true }); });
  it("marks what is done, and says nothing of how well", () => {
    const dir = mkdtempSync(join(tmpdir(), "players-"));
    levelStore("x", dir).save({ version: 1, levels: { narrows: { accomplished: true, grade: "creditable", total: 3000, attempts: 2 } } });
    const menu = playersMenu("x", dir), row = menu.paper.menu!.flatMap((s) => s.levels).find((l) => l.name === "The narrows")!;
    expect(row.done).toBe(true);
    expect(JSON.stringify(menu)).not.toMatch(/creditable|minutes \d|seconds/);
  });
  it("reads as nothing done where a save cannot be read, and names no file", () => {
    expect(playersMenu("a/b").lost.join(" ")).not.toMatch(/a\/b|\.json/);
  });
});

describe("nothing of the terminal", () => {
  it("in any topic of the help, nor in the list of them", () => {
    for (const q of ["", "nonsense", ...PLAYERS_TOPICS.map((t) => t.id)]) expect(NOT_FOR_PLAYERS.exec(flat(playersHelp(q).body))?.[0], q).toBeUndefined();
    for (const q of ["dev", "viz", "record", "journal", "patrol"]) expect(playersHelp(q).topic).toBeNull();
    // A topic is found by its own name before another that goes by it too.
    for (const t of PLAYERS_TOPICS) expect(findTopic(t.id)?.id).toBe(t.id);
  });
  it("leaves most of the help as it is", () => {
    for (const t of PLAYERS_TOPICS) if (!["start", "speech"].includes(t.id)) expect(playersHelp(t.id).body.length, t.id).toBeGreaterThan(t.body.length * 0.6);
  });
  it("in the opening of any level that is offered", () => {
    const dir = mkdtempSync(join(tmpdir(), "players-"));
    for (const { name } of PLAYERS_LEVELS.filter((l) => l.kind !== "career")) {
      const r = startLevel(name, { seed: 1, autoPause: "normal", station: null, save: "x", dir, par: false, players: true });
      if ("error" in r) throw new Error(r.error);
      expect(NOT_FOR_PLAYERS.exec(flat([...r.lines, ...execute(r.session, "orders"), ...execute(r.session, "status")].join(" ")))?.[0], name).toBeUndefined();
    }
  });
  it("and no dev mode, whatever is typed", () => {
    const r = startLevel("out-and-back", { seed: 1, autoPause: "normal", station: null, save: null, par: false, players: true });
    if ("error" in r) throw new Error(r.error);
    execute(r.session, "dev on");
    expect(r.session.dev).toBe(false);
    execute(r.session, "record x.jsonl");
    expect(r.session.record).toBeNull();
  });
});

describe("the career in it", () => {
  it("has the pilot's channel in the second mission", () => {
    const store = memory(), { flow } = openCareer(store, { players: true });
    flowLine(flow, "1"); flowLine(flow, "Thomas Hale");
    expect(store.kept!.service?.channel).toBe(true);
    const plain = memory(), other = openCareer(plain).flow;
    flowLine(other, "1"); flowLine(other, "Thomas Hale");
    expect(plain.kept!.service).toBeUndefined();
  });
  it("ends what is built kindly", () => {
    const over = { ...newCareer("Thomas Hale"), path: [] }, end = openCareer(memory(over), { players: true });
    expect(end.lines.join("\n")).toContain("Thank you for playing.");
    expect(end.then).toEqual({ menu: true });
    expect(openCareer(memory(over)).lines.join("\n")).toContain("There is no more of the career yet.");
  });
  it("speaks of no key where he might write his own words", () => {
    let c = { ...newCareer("Thomas Hale"), path: ["inn" as const] } as Career;
    const { lines } = openCareer(memory(c), { players: true });
    expect(lines.join(" ")).not.toMatch(NOT_FOR_PLAYERS);
  });
});

it("is asked for by --players, and is off without it", () => {
  expect(parseArgs(["--players"]).players).toBe(true);
  expect(parseArgs([]).players).toBeUndefined();

});
