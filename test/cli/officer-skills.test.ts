/**
 * The officers' skills, in the career and aboard (the-ships-company-plan.md, "K6 revised", K6a; T140): each officer's
 * skill a whole number either side of par, hidden, by his character; brought aboard only with the ship's company in
 * action on (--nerve), set for UAT by --skills, and kept in the command log.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli/args.ts";
import { inspectCareer } from "../../src/cli/career.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { newCareer, PELICAN_PEOPLE } from "../../src/exercise/career.ts";

function begin(o: { nerve?: true; skills?: Record<string, number> } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "ayp-skills-"));
  careerStore("hale", dir).save(newCareer("Thomas Hale"));
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: "hale", replay: null, dir, par: false, ...o });
  if ("error" in r) throw new Error(r.error);
  return { ...r, dir };
}

describe("the officers' skills (K6a)", () => {
  it("the Pelican's officers have them by their characters: the eager second lieutenant poor at the quarters, the exact surgeon good", () => {
    const skill = (role: string) => PELICAN_PEOPLE.find((p) => p.role === role)!.skill;
    expect(skill("second-lieutenant")).toBe(-1);
    expect(skill("surgeon")).toBe(1);
    expect(skill("first-lieutenant")).toBeUndefined();
    expect(skill("master")).toBeUndefined();
  });

  it("come aboard only with the ship's company in action on", () => {
    expect(begin().session.clock.world.skills).toBeUndefined();
    expect(begin({ nerve: true }).session.clock.world.skills).toEqual({ "second-lieutenant": -1, surgeon: 1 });
  });

  it("--skills sets them for UAT, over the career's", () => {
    const args = parseArgs(["first-command", "--skills", "surgeon=-1,first-lieutenant=1"]);
    expect(args.skills).toEqual({ surgeon: -1, "first-lieutenant": 1 });
    expect(parseArgs(["first-command"])).not.toHaveProperty("skills");
    expect(begin({ nerve: true, skills: args.skills! }).session.clock.world.skills).toEqual({ "second-lieutenant": -1, surgeon: -1, "first-lieutenant": 1 });
  });

  it("are kept in the command log, and a replay plays them", () => {
    const r = begin({ nerve: true });
    const file = join(r.dir, "log.jsonl");
    execute(r.session, `record ${file}`);
    const header = JSON.parse(readFileSync(file, "utf8").split("\n")[0]!);
    expect(header.skills).toEqual({ "second-lieutenant": -1, surgeon: 1 });
    const again = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: { header, entries: [], end: null }, dir: r.dir, par: false });
    if ("error" in again) throw new Error(again.error);
    expect(again.session.clock.world.skills).toEqual({ "second-lieutenant": -1, surgeon: 1 });
  });

  it("the inspect command prints them", () => {
    expect(inspectCareer(newCareer("A")).join("\n")).toMatch(/\(surgeon\)\s+0, skill \+1/);
  });
});
