/**
 * A new career begun in the edition for players, and the old one put by and taken up again (docs/review/mission-1-newcomer.md, question 1; the coordinator, 2026-12-31); and the first
 * command's day played again when the sloop was lost in it, though the court acquitted him.
 */
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { flowLine, openCareer, openShelf, type CareerFlow, type FlowResult } from "../../src/cli/career-flow.ts";
import { playersChoice, playersMenu } from "../../src/cli/players.ts";
import { careerStore, beginCareerDay } from "../../src/cli/saves.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import type { Outcome } from "../../src/exercise/missions.ts";
import { readSaveFile, saveFile } from "../../tools/site/src/files.ts";

const NOW = new Date(2026, 11, 31, 10, 0, 0);
const folder = () => mkdtempSync(join(tmpdir(), "careers-"));
function type(f: CareerFlow, ...lines: string[]): { text: string; last: FlowResult } {
  const out: string[] = [];
  let last: FlowResult = { lines: [] };
  for (const l of lines) { last = flowLine(f, l); out.push(...last.lines); }
  return { text: out.join("\n").replace(/\s+/g, " "), last };
}
const flat = (r: { lines: string[] }) => r.lines.join("\n").replace(/\s+/g, " ");
/** A career whose first command's day was begun, and came out so. */
function after(dir: string, o: Outcome, name = "Jack Hazard"): Career {
  const store = careerStore("captain", dir);
  store.save(newCareer(name, "peer"));
  beginCareerDay(store);
  store.save(recordOutcome(store.load()!, "first-command", o, {}));
  return store.load()!;
}

describe("a new career, with one that stands", () => {
  const begun = (dir: string) => openShelf(careerStore("captain", dir), "new", { players: true, now: NOW });

  it("is on the menu once there is a career, and not before", () => {
    const dir = folder(), words = () => playersMenu("captain", dir).paper.buttons!.map((b) => b.words);
    expect(words()).toEqual([]);
    after(dir, "gazetted");
    expect(words()).toEqual(["Your papers", "Begin a new career"]);
    for (const l of ["new career", "begin a new career", "start again", "Start over"]) expect(playersChoice(l), l).toEqual({ shelf: "new" });
  });

  it("is asked again before it is done, and says what becomes of the old one; nothing is changed by going back", () => {
    const dir = folder(), was = after(dir, "gazetted"), { flow, ...r } = begun(dir);
    expect(flat(r)).toMatch(/A NEW CAREER .*Jack Hazard.*first command is behind you.*put by just as it stands, under the captain's name and today's date.*taken up again from the same place.*What now\?.*1\. Begin a new career.*2\. Go back to the levels/);
    expect(type(flow, "2").last.then).toEqual({ menu: true });
    expect(careerStore("captain", dir).load()).toEqual(was);
    // Asked his birth, he may still think better of it: nothing has been put by till he has a name.
    type(begun(dir).flow, "1", "1");
    expect(careerStore("captain", dir).load()).toEqual(was);
    expect(readdirSync(dir)).toEqual(["captain.career.json"]);
  });

  it("puts the old one by under his name and the date, whole, and is a career like any other", () => {
    const dir = folder(), was = after(dir, "gazetted");
    const r = type(begun(dir).flow, "1", "3", "Edward Marlow");
    expect(r.text).toContain("THE COMMISSION");
    expect(careerStore("captain", dir).load()).toMatchObject({ name: "Edward Marlow", background: "merchant", service: { channel: true } });
    expect(readdirSync(dir).sort()).toEqual(["captain-put-by-2026-12-31-jack-hazard.career.json", "captain.career.json"]);
    expect(careerStore("captain-put-by-2026-12-31-jack-hazard", dir).load()).toEqual(was);
    expect(playersMenu("captain", dir).paper.buttons!.map((b) => b.words)).toEqual(["Your papers", "Begin a new career", "Careers put by"]);
  });

  it("two of one name on one day are both kept", () => {
    const dir = folder();
    after(dir, "gazetted");
    type(begun(dir).flow, "1", "2", "Jack Hazard");
    type(begun(dir).flow, "1", "2", "Jack Hazard");
    expect(readdirSync(dir)).toHaveLength(3);
    expect(careerStore("captain", dir).shelf!.list()).toHaveLength(2);
  });

  it("an old one is taken up where it was, and the one that stood is put by in its turn", () => {
    const dir = folder(), was = after(dir, "gazetted");
    type(begun(dir).flow, "1", "3", "Edward Marlow");
    expect(playersChoice("careers put by")).toEqual({ shelf: "old" });
    const { flow, ...r } = openShelf(careerStore("captain", dir), "old", { players: true, now: NOW });
    expect(flat(r)).toMatch(/CAREERS PUT BY .*Edward Marlow.*put by in its turn.*1\. Jack Hazard, commander: the first command is behind him\. Put by on 31 December 2026\..*2\. Go back to the levels/);
    const up = type(flow, "1");
    expect(up.text).toMatch(/The career of Jack Hazard, commander.*Fountain/);
    expect(careerStore("captain", dir).load()!.missions).toEqual(was.missions);
    expect(careerStore("captain", dir).shelf!.list().map((x) => x.career.name)).toEqual(["Edward Marlow"]);
  });

  it("goes out to a file with the saves, and in again", () => {
    const dir = folder();
    after(dir, "gazetted");
    type(begun(dir).flow, "1", "3", "Edward Marlow");
    const at = "/game/saves/", files = readdirSync(dir).map((n) => [at + n, readFileSync(join(dir, n), "utf8")] as [string, string]);
    expect(readSaveFile(at, saveFile(at, files, NOW))).toEqual({ files });
  });

  it("one that ended is put by too, when he begins again from its page", () => {
    const dir = folder();
    after(dir, "dismissed");
    const { flow } = openCareer(careerStore("captain", dir), { players: true, now: NOW });
    type(flow, "3", "1", "Edward Marlow");
    expect(careerStore("captain", dir).shelf!.list().map((x) => x.career.ended)).toEqual([expect.stringMatching(/^dismissed/)]);
  });

  it("one that cannot be read is no dead end, and is put by as it is", () => {
    const dir = folder(), file = join(dir, "captain.career.json");
    writeFileSync(file, "{ spoilt");
    expect(playersMenu("captain", dir).paper.buttons!.map((b) => b.words)).toEqual(["Begin a new career"]);
    type(begun(dir).flow, "1", "1", "Edward Marlow");
    expect(careerStore("captain", dir).load()!.name).toBe("Edward Marlow");
    const kept = readdirSync(dir).find((n) => n !== "captain.career.json")!;
    // As one string of JSON, or a file of all his saves with this in it would be refused when he put it back.
    expect(JSON.parse(readFileSync(join(dir, kept), "utf8"))).toEqual({ unread: "{ spoilt" });
    expect(careerStore("captain", dir).shelf!.list()).toEqual([]);
  });

  it("at the terminal, without --players, is begun from an ended career as before", () => {
    const dir = folder();
    after(dir, "dismissed");
    type(openCareer(careerStore("captain", dir)).flow, "3", "1", "Edward Marlow");
    expect(readdirSync(dir)).toEqual(["captain.career.json"]);
  });
});

describe("the sloop lost, and he acquitted", () => {
  it("may play the day again, from where it began, and the bad day leaves no trace", () => {
    const dir = folder(), lost = after(dir, "lost"), store = careerStore("captain", dir), r = openCareer(store);
    expect(flat(r)).toMatch(/The Pelican was lost.*What now\?.*1\. Go on.*2\. Play the day again, from where it began\..*3\. Go back to the levels/);
    expect(type(r.flow, "3").last.then).toEqual({ menu: true });
    const again = type(openCareer(store).flow, "2");
    expect(again.text).toContain("The day again, from daybreak");
    expect(again.last.then).toEqual({ level: "first-command" });
    const now = store.load()!;
    expect(now).toMatchObject({ standing: newCareer("Jack Hazard", "peer").standing, stains: [], letters: [], path: ["first-command"] });
    expect(now.missions["first-command"]).toEqual({ attempts: lost.missions["first-command"]!.attempts, honest: true });
    expect(now.log.events).toEqual(newCareer("Jack Hazard", "peer").log.events);
  });

  it("goes on, and is asked no more", () => {
    const dir = folder(), store = careerStore("captain", dir);
    after(dir, "lost");
    const on = type(openCareer(store).flow, "1");
    expect(on.text).not.toContain("What now?");
    expect(store.load()!.path[0]).toBe("letters");
    expect(flat(openCareer(store))).not.toContain("Play the day again");
  });

  it("a day that stands is not asked of", () => {
    for (const o of ["gazetted", "driven-off", "prize-hunter"] as const) {
      const dir = folder();
      after(dir, o);
      expect(flat(openCareer(careerStore("captain", dir))), o).not.toContain("Play the day again");
    }
  });
});
