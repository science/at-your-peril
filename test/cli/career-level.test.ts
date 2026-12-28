/**
 * The first command as the career's step (the-career-frame.md, CF2 and CF3): its day written into the career
 * as the mission's outcome, a game quit after 30 minutes counted as an honest attempt, the career as it stood
 * kept as the checkpoint, and the level played for practice once the career has gone past it.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { DAY_LENGTH } from "../../src/exercise/first-command.ts";

function begin(dir: string) {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: "hale", replay: null, dir, par: false });
  if ("error" in r) throw new Error(r.error);
  return r;
}

/** The day let run out with nothing done, from half a minute before the evening fog (the idle day is played whole in first-command.test.ts); what is said. */
function toTheFog(s: ReturnType<typeof begin>["session"]): string {
  s.clock.world.t = DAY_LENGTH - 30;
  const said = execute(s, "wait 10").join("\n");
  expect(said).toContain("The evening fog comes down over the sea, and the day is done.");
  return said;
}

describe("the first command as the career's step", () => {
  it("the day's end writes the outcome and the path, and leaves him his letter to write: nothing done is empty, and the day stays ahead", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-career-"));
    careerStore("hale", dir).save(newCareer("Thomas Hale"));
    const r = begin(dir);
    const said = toTheFog(r.session);
    // The clerk's letter and the Admiral's answer are not printed: he writes his own, below (T200, W4).
    expect(said).toMatch(/your letter to Admiral Sir Edmund Carrow is still to write/); expect(said).not.toMatch(/as your clerk wrote it|The Admiral's answer/);
    const c = careerStore("hale", dir).load()!;
    expect(c.missions["first-command"]).toEqual({ attempts: 1, honest: true, outcome: "empty" });
    expect(c.path[0]).toBe("first-command");
    expect(c.letters).toEqual([]);
    expect(c.evening).toMatchObject({ beat: "below", day: { verdict: "nothing", ended: "fog" } });
    expect(r.career!.quit()).toBe("written");
  });

  it("the career as it stood is kept as the checkpoint when the mission is begun", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-career-"));
    const before = newCareer("Thomas Hale", "peer");
    careerStore("hale", dir).save(before);
    begin(dir);
    expect(careerStore("hale", dir).load()!.checkpoint).toEqual(before);
  });

  it("quit after 30 minutes of the day is an honest attempt; quit sooner is not counted", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-career-"));
    careerStore("hale", dir).save(newCareer("Thomas Hale"));
    const soon = begin(dir);
    execute(soon.session, "wait 20");
    expect(soon.career!.quit()).toBe("not-counted");
    expect(careerStore("hale", dir).load()!.missions["first-command"]).toBeUndefined();
    const later = begin(dir);
    execute(later.session, "wait 31");
    expect(later.career!.quit()).toBe("counted");
    expect(careerStore("hale", dir).load()!.missions["first-command"]).toEqual({ attempts: 1, honest: true });
  });

  it("once the career has gone past it, the level is practice: it says so, and writes nothing", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-career-"));
    const past = { ...newCareer("Thomas Hale"), path: ["letters" as const, "a-particular-service" as const] };
    careerStore("hale", dir).save(past);
    const r = begin(dir);
    expect(r.lines.join("\n")).toMatch(/practice.*nothing is written/);
    expect(r.career!.practice).toBe(true);
    toTheFog(r.session);
    expect(careerStore("hale", dir).load()).toEqual(past);
    expect(r.career!.quit()).toBe("practice");
  });
});
