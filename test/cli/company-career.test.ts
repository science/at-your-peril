/**
 * The career's company spirits as our people's belief in the captain (the-ships-company-plan.md, K1): read when a
 * career's mission begins, told by the first lieutenant, and kept in the command log so a replay plays the same company.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { newGame, resumeGame } from "../../src/cli/play.ts";
import { parseArgs } from "../../src/cli/args.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { treated } from "../../src/exercise/treatment.ts";
import { companyOf } from "../../src/orders/company.ts";
import { ours } from "../../src/orders/world.ts";

function begin(dir: string, spirits: number) {
  careerStore("hale", dir).save({ ...newCareer("Thomas Hale"), spirits });
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: "hale", replay: null, dir, par: false });
  if ("error" in r) throw new Error(r.error);
  return r;
}

describe("the career's spirits aboard (K1)", () => {
  it("are our people's belief in the captain, told by the first lieutenant", () => {
    const r = begin(mkdtempSync(join(tmpdir(), "ayp-company-")), 3);
    const v = ours(r.session.clock.world);
    for (const t of Object.values(companyOf(v).groups)) expect(t.belief).toBe(3);
    expect(execute(r.session, "how are the people?").join(" ")).toMatch(/follow you anywhere/);
  });

  it("the first lieutenant says why, from the treatment ledger (K5d), and the log keeps it for a replay", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-company-"));
    careerStore("hale", dir).save(treated(newCareer("Thomas Hale"), { kind: "victuals", cause: "the contractor's beef condemned at Plymouth", by: 1 }));
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: "hale", replay: null, dir, par: false });
    if ("error" in r) throw new Error(r.error);
    expect(execute(r.session, "how are the people?").join(" ")).toMatch(/think well of you, sir, and of the ship\. They still talk of the contractor's beef condemned at Plymouth, sir\./);
    const file = join(dir, "log.jsonl");
    execute(r.session, `record ${file}`);
    const header = JSON.parse(readFileSync(file, "utf8").split("\n")[0]!);
    expect(header.mood).toEqual({ cause: "the contractor's beef condemned at Plymouth", by: 1 });
    const again = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: { header, entries: [], end: null }, dir, par: false });
    if ("error" in again) throw new Error(again.error);
    expect(execute(again.session, "how are the people?").join(" ")).toMatch(/They still talk of the contractor's beef/);
  });

  it("ordinary spirits leave the company at par, set on nothing", () => {
    const r = begin(mkdtempSync(join(tmpdir(), "ayp-company-")), 0);
    expect(ours(r.session.clock.world).company).toBeUndefined();
  });

  it("are kept in the command log, and a replay plays the same company", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-company-"));
    const r = begin(dir, -2);
    const file = join(dir, "log.jsonl");
    execute(r.session, `record ${file}`);
    const header = JSON.parse(readFileSync(file, "utf8").split("\n")[0]!);
    expect(header.spirits).toBe(-2);
    const again = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: { header, entries: [], end: null }, dir, par: false });
    if ("error" in again) throw new Error(again.error);
    expect(companyOf(ours(again.session.clock.world)).groups["sail-trimmers"]!.belief).toBe(-2);
  });
});

describe("a company set for UAT (--company quality,belief)", () => {
  it("sets our company's quality and belief, keeps them in the header, and a game resumed has them again", () => {
    const g = newGame("first-command", 1, { nerve: true, company: { quality: -2, belief: -3 } });
    expect(g.log.header.company).toEqual({ quality: -2, belief: -3 });
    const { session } = resumeGame(g.log);
    expect(companyOf(ours(session.clock.world)).groups["upper-1"]).toEqual({ quality: -2, confidence: 0, belief: -3 });
    expect(parseArgs(["first-command", "--company", "-2,-3"]).company).toEqual({ quality: -2, belief: -3 });
    expect(parseArgs(["first-command"])).not.toHaveProperty("company");
  });
});
