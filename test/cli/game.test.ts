/**
 * The level menu, played (docs/design/level-menu.md): choose a trial from the menu, sail it, quit,
 * and find it marked in the menu; working up and the other levels started the same way.
 */
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel, type LevelOptions } from "../../src/cli/game.ts";
import { chooseLevel } from "../../src/cli/levels.ts";
import { readMenu } from "../../src/cli/saves.ts";
import { execute, type Session } from "../../src/cli/session.ts";

const tmp = () => mkdtempSync(join(tmpdir(), "ayp-game-"));
const opts = (dir: string, more: Partial<LevelOptions> = {}): LevelOptions => ({ seed: 1, autoPause: "normal", station: null, save: "captain", dir, par: false, ...more });
const started = (r: ReturnType<typeof startLevel>) => {
  if ("error" in r) throw new Error(r.error);
  return r;
};
const say = (s: Session, line: string) => execute(s, line).join("\n");
const breathe = () => new Promise((r) => setImmediate(r));

describe("starting a level", () => {
  it("a level that does not exist, or a station that is not on the board, is an error to show, not an exit", () => {
    const dir = tmp();
    expect(startLevel("narows", opts(dir))).toEqual({ error: expect.stringMatching(/No level "narows"/) });
    expect(startLevel("working-up", opts(dir, { station: "nowhere" }))).toEqual({ error: expect.stringMatching(/--station needs an exercise[\s\S]*narrows/) });
  });

  it("a save that cannot be read is an error that says what to do", () => {
    const dir = tmp();
    writeFileSync(join(dir, "captain.json"), "nonsense");
    expect(startLevel("working-up", opts(dir))).toEqual({ error: expect.stringMatching(/captain\.json[\s\S]*--no-save/) });
  });

  it("opens with the scenario's description, the orders for a trial, and where the progress goes", () => {
    const dir = tmp();
    const trial = started(startLevel("narrows", opts(dir))).lines.join("\n");
    expect(trial).toMatch(/Sea trials: The narrows/);
    expect(trial).toMatch(/Progress: .*captain\.levels\.json/);
    const wu = started(startLevel("working-up", opts(dir))).lines.join("\n");
    expect(wu).toMatch(/Progress: .*captain\.json/);
    const demo = started(startLevel("demo", opts(dir))).lines.join("\n");
    expect(demo).toMatch(/hove to under topsails/);
    expect(demo).not.toMatch(/Progress:/);
  });

  it("--station lays the board at that exercise", () => {
    const { session } = started(startLevel("working-up", opts(tmp(), { station: "hoy" })));
    expect(session.meta.station).toBe("hoy");
    expect(session.clock.world.board!.stations.map((s) => s.id)).toContain("hoy");
  });
});

describe("the level menu, played", () => {
  it("choose the out and back from the menu, sail it, quit: the menu marks it done", async () => {
    const dir = tmp();
    expect(readMenu("captain", dir).lines.join("\n")).toMatch(/\[ \] Out and back\n/);
    const choice = chooseLevel("out and back");
    if (!("level" in choice)) throw new Error("a level");
    const { session: s } = started(startLevel(choice.level.name, opts(dir)));

    say(s, "make sail plain sail");
    say(s, "sail the course");
    for (let i = 0; i < 40 && !s.clock.world.exercise!.result; i++) {
      if (s.clock.world.officers.inquiry) say(s, "no");
      say(s, "next 20");
      await breathe();
    }
    expect(s.clock.world.exercise!.result).toMatchObject({ accomplished: true });
    expect(say(s, "quit")).toMatch(/Very good, sir/);
    expect(s.quit).toBe(true);

    expect(readMenu("captain", dir).lines.join("\n")).toMatch(/\[x\] Out and back: satisfactory \(\d/);
  });

  it("choose follow the cutter from the menu, by its number or its title; hoist her out, follow her, hoist her in, quit: the menu marks it done", () => {
    const dir = tmp();
    const menu = readMenu("captain", dir).lines;
    const row = menu.find((l) => /\[ \] Follow the cutter$/.test(l))!;
    expect(row).toBeDefined();
    expect(menu.indexOf(row)).toBeGreaterThan(menu.indexOf("Sea trials"));
    expect(menu.indexOf(row)).toBeLessThan(menu.indexOf("Working up"));
    const byNumber = chooseLevel(row.trim().split(".")[0]!), byTitle = chooseLevel("follow the cutter");
    if (!("level" in byNumber) || !("level" in byTitle)) throw new Error("a level");
    expect(byNumber.level).toMatchObject({ name: "boat", kind: "trial" });
    expect(byTitle.level).toBe(byNumber.level);

    const { session: s, lines } = started(startLevel(byNumber.level.name, opts(dir)));
    expect(lines.join("\n")).toMatch(/Sea trials: Follow the cutter\.[\s\S]*hove to under topsails, by the mark boat[\s\S]*hoist out your cutter[\s\S]*Progress: .*captain\.levels\.json/);
    const log: string[] = [];
    const until = (re: RegExp, limit: number) => {
      for (let i = 0; i < limit && !log.some((l) => re.test(l)); i++) log.push(...execute(s, "wait 1"));
      expect(log.some((l) => re.test(l)), String(re)).toBe(true);
    };
    say(s, "hoist out the cutter");
    until(/The cutter's in the water, sir/, 20);
    say(s, "away the cutter");
    until(/The cutter's away, sir/, 5);
    say(s, "keep station two cables astern of the cutter");
    until(/The cutter has lowered her sails, sir: she lies to/, 60);
    say(s, "recall the cutter");
    until(/The cutter's alongside, sir, on her boat rope/, 30);
    say(s, "hoist in the cutter");
    until(/Finished, sir!/, 12);
    expect(s.clock.world.exercise!.result).toMatchObject({ trial: "boat", accomplished: true });
    expect(say(s, "quit")).toMatch(/Very good, sir/);

    expect(readMenu("captain", dir).lines.join("\n")).toMatch(/\[x\] Follow the cutter: satisfactory \(\d+ (minutes|hour)/);
  }, 240_000);

  it("--no-save writes nothing", () => {
    const dir = tmp();
    const { session: s, lines } = started(startLevel("narrows", opts(dir, { save: null })));
    expect(lines.join("\n")).not.toMatch(/Progress:/);
    s.clock.world.exercise!.result = { trial: "narrows", title: "The narrows", accomplished: true, grade: "satisfactory", reason: null, elapsed: 1, penalties: 0, total: 1, touches: 0, par: null, limit: null, splits: [] };
    say(s, "wait 1");
    expect(existsSync(join(dir, "captain.levels.json"))).toBe(false);
  });
});

describe("the opposing captain's mind (--live-captain; the-opposing-captain.md, P7)", () => {
  it("is attached when given (working up's sham fight brings her captain only when it is begun), and asked only by a captain", async () => {
    let asked = 0;
    const mind = { decide: async () => { asked++; return null; } };
    const fight = started(startLevel("sham-fight", opts(tmp(), { save: null, captainMind: mind }))).session;
    expect(fight.desk).not.toBeNull();
    expect(started(startLevel("sham-fight", opts(tmp(), { save: null }))).session.desk).toBeNull();
    const narrows = started(startLevel("narrows", opts(tmp(), { save: null, captainMind: mind }))).session;
    say(narrows, "wait 120");
    await breathe();
    expect(asked).toBe(0);
  });
});
