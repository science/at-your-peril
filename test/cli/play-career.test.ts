/**
 * The career played a step at a time from the command line (ticket T78; play-career.ts): the career demo's path
 * (test/cli/career-demo.test.ts) through the harness, each step a separate call that starts where the last ended,
 * kept in files under games/. And the reload of an ended career.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { careerMain } from "../../src/cli/play-career.ts";
import { careerStore } from "../../src/cli/saves.ts";
import type { Ask } from "../../src/core/questions.ts";
import { careerDaySeed } from "../../src/cli/raid-level.ts";
import { readCommandLog } from "../../src/cli/record.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { dauvergneAs } from "../../src/exercise/jersey.ts";

const OPTS = { par: false } as const;

describe("the career at the command line (T78)", () => {
  it("the career demo's path: born, named, the pages skipped, the day tried and quit, skipped, the scenes, the papers", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-play-career-"));
    const run = async (...argv: string[]) => (await careerMain(argv, root, () => 1, OPTS)).join("\n");

    expect(await run("new", "hale")).toContain("How were you born, sir?");
    expect(await run("new", "hale")).toMatch(/already/);
    const said = await run("say", "hale", "2", "Thomas Hale", "skip", "--seed", "1");
    expect(said).toMatch(/Your name, sir/);
    expect(said).toMatch(/career move hale/);
    const dir = join(root, "games", "career-hale");
    expect(existsSync(join(dir, "first-command-1.jsonl"))).toBe(true);
    expect(await run("say", "hale", "papers")).toMatch(/A day is under way/);

    // The first command: 35 minutes doing nothing useful, and quit. An honest attempt, not passed.
    expect(await run("move", "hale", "wait 35", "--for", "0", "--no-picture")).toMatch(/\d\d:\d\d/);
    expect(await run("look", "hale")).toMatch(/\d\d:\d\d/);
    const quit = await run("move", "hale", "quit", "--no-picture");
    expect(quit).toMatch(/tried once, and not yet done/);

    // Skipped: the par letter, and the summons; the scenes' choices as in the demo.
    expect(await run("say", "hale", "2")).toMatch(/skipped, and taken to have gone fairly well[\s\S]*great satisfaction[\s\S]*The Fountain, Plymouth Dock/);
    // Mr Ashby at the inn (T210), half of it at one call and the rest at the next.
    expect(await run("say", "hale", "1", "3")).toMatch(/Thank you, sir/);
    expect(await run("look", "hale")).toMatch(/excellent first lieutenant/);
    expect(await run("say", "hale", "1", "1")).toMatch(/THE SUMMONS/);
    expect(await run("look", "hale")).toMatch(/THE SUMMONS/);
    // The talk with Sir Edmund (T213), part of it at one call and the rest at the next.
    expect(await run("say", "hale", "", "1", "1", "1")).toMatch(/He shall have it[\s\S]*put yourself under Captain d'Auvergne|he shall have it[\s\S]*put yourself under Captain d'Auvergne/);
    const cabin = (await run("say", "hale", "1", "1")).replace(/\s+/g, " ");
    expect(cabin).toContain("Lord Hatherleigh has written to me about you");
    expect(cabin).toMatch(/sergeant's party.*YOUR ORDERS/);
    // His orders put away; the Gazette, the agent's advance, a launch, the beef condemned, the topman's grog stopped; and Gorey.
    expect(await run("say", "hale", "", "", "2", "1", "2", "1", "2")).toMatch(/THE LETTERS[\s\S]*MR ASHBY GOES[\s\S]*THE DOCKYARD[\s\S]*GOREY/);
    // Jersey, the passengers and the council (T84), as in the demo.
    const end = await run("say", "hale", "", "1", "1", "1", "1", "1", "4", "1", "5", "4", "1", "1", "1", "1");
    expect(end).toMatch(/weighs from Gorey roads/);
    // Mission 2 begins with the landing night, played a move at a time (mission-2-joined.md).
    expect(end).toMatch(/YOUR ORDERS \(from Captain Philippe d'Auvergne/);
    expect(end).toMatch(/the night is written to it when it ends/);
    expect(end).toMatch(/career move hale/);

    expect(await run("papers", "hale")).toMatch(/Your debts: £100/);
    const numbers = await run("inspect", "hale");
    expect(numbers).toMatch(/first-command: 1 attempt, honest, skipped$/m);
    expect(numbers).toContain("path: a-particular-service");
  }, 600_000);

  it("is reached from play.ts at the command line", () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-play-career-"));
    const out = execFileSync("npx", ["tsx", join(process.cwd(), "src/cli/play.ts"), "career", "new", "cli"], { cwd: root, encoding: "utf8" });
    expect(out).toContain("How were you born, sir?");
  }, 120_000);

  it("the reload: an ended career's day played again from where it began", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-play-career-"));
    const run = async (...argv: string[]) => (await careerMain(argv, root, () => 1, OPTS)).join("\n");
    await run("new", "drake");
    await run("say", "drake", "1", "", "skip", "--seed", "1");
    // The day lost: the career ended (as the sloop taken would end it).
    const store = careerStore("drake", join(root, "games", "career-drake"));
    await run("move", "drake", "wait 31", "--for", "0", "--no-picture");
    await run("move", "drake", "quit", "--no-picture");
    expect(await run("say", "drake")).toMatch(/tried once, and not yet done/);
    expect(await run("say", "drake", "3")).toMatch(/At the levels/);
    store.save({ ...store.load()!, ended: "dismissed the service" });
    expect(await run("say", "drake")).toMatch(/Your career has ended: you were dismissed the service/);
    expect(await run("say", "drake", "1", "skip")).toMatch(/career move drake/);
    expect(existsSync(join(root, "games", "career-drake", "first-command-2.jsonl"))).toBe(true);
    expect(store.load()!.ended).toBeUndefined();
  }, 600_000);

  // J6, finding 4: the agent's UAT played the raid through this harness and found the level's own day (HMS
  // Albatross, 29 November, Smith's convoy, a drawn seed). From the week it is the career's day and the week's seed.
  it("the raid taken in hand from the week is the career's day, with the week's seed for it", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-play-career-"));
    const run = async (...argv: string[]) => (await careerMain(argv, root, () => 1, OPTS)).join("\n");
    const store = careerStore("pell", join(root, "games", "career-pell"));
    mkdirSync(join(root, "games", "career-pell"), { recursive: true });
    const c0 = newCareer("Pell"), week = createWeek(5);
    store.save({ ...c0, path: ["a-particular-service"], service: { part: "week", landed: "landed", week } });
    expect(await run("new", "pell")).toMatch(/4\. Erquy,/);
    const there = await run("say", "pell", "4");
    const k = there.match(/(\d+)\. Raid the battery on the Cap d'Erquy/)![1]!;
    const out = await run("say", "pell", k, "1", "2");
    const c = store.load()!;
    expect(out).toMatch(/HMS Pelican/);
    expect(out).toMatch(/30 November 1796/);
    expect(out).not.toMatch(/Albatross|Sidney Smith|convoy/);
    const log = readCommandLog(readFileSync(join(root, "games", "career-pell", "raid-night-1.jsonl"), "utf8"));
    expect(log.header.seed).toBe(careerDaySeed(c, "raid-night"));
    expect(log.header.raid).toMatchObject({ ship: "Pelican", day: 1, orders: "service" });
  }, 600_000);

  it("an evening at the inn that ends in his own words is over at the next call, with nobody asked again", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-play-career-")), dir = join(root, "games", "career-pell"); mkdirSync(dir, { recursive: true });
    const store = careerStore("pell", dir); store.save({ ...newCareer("Pell"), path: ["inn", "flagship", "letters"] }); writeFileSync(join(dir, "flow.json"), "{}\n");
    let asked = 0;
    const of = (choice: string) => ({ choice, probabilities: { [choice]: 0.95 } });
    const ask = (async () => { asked++; return { act: of("asks-to-stay"), push: of("stay"), about: of("offer"), harsh: 0, words: 0.9 }; }) as unknown as Ask;
    const run = async (...argv: string[]) => (await careerMain(argv, root, () => 1, { ...OPTS, ask })).join("\n");
    expect(await run("say", "pell")).toMatch(/The Fountain/);
    expect(await run("say", "pell", "1", "3", "1", "Stay with me a year.")).toMatch(/I must go[\s\S]*THE SUMMONS/);
    expect(asked).toBe(1); const ended = store.load()!; expect(ended.ashby).toBe("parts");
    for (const again of [await run("look", "pell"), await run("say", "pell")]) { expect(again).toMatch(/THE SUMMONS/); expect(again).not.toMatch(/without a key|The Fountain/); }
    expect(store.load()).toEqual(ended);
    expect(await run("say", "pell", "")).toMatch(/ABOARD THE FLAGSHIP|Sir Edmund/i); expect(store.load()!.ashby).toBe("parts"); expect(asked).toBe(1);
  });

  // T227: the week's choice went from one numbered list to places; a career kept in the middle of a week before then has the old numbers in it.
  it("a week kept with the old numbers typed is taken up from the career's save, and no day of it is lost", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-play-career-")), dir = join(root, "games", "career-pell");
    const run = async (...argv: string[]) => (await careerMain(argv, root, () => 1, OPTS)).join("\n");
    mkdirSync(dir, { recursive: true });
    const store = careerStore("pell", dir), week = createWeek(5);
    const open = { ...newCareer("Pell"), path: ["a-particular-service" as const], service: { part: "week" as const, landed: "landed" as const, week } };
    writeFileSync(join(dir, "flow.json"), JSON.stringify({ flow: { open, lines: ["1", "1"] } }));
    store.save({ ...open, service: { ...open.service, week: { ...week, day: 3 } } });
    expect(await run("look", "pell")).toMatch(/day 3 of/);
    expect(await run("say", "pell", "7")).toMatch(/day 4 of/);
    expect(await run("look", "pell")).toMatch(/day 4 of/);
    expect(store.load()!.service!.week!.day).toBe(4);
  });

  it("the landing's nights (T178 part 2): a career waiting at the 28th begins it, the night refused is written, and quit goes on to the 29th", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-play-nights-"));
    const run = async (...argv: string[]) => (await careerMain(argv, root, () => 1, OPTS)).join("\n");
    const dir = join(root, "games", "career-hale"), c = newCareer("Thomas Hale");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "flow.json"), "{}");
    const store = careerStore("hale", dir);
    store.save({ ...c, path: ["a-particular-service"], ashore: [...c.ashore, dauvergneAs(1)], service: { pilot: "master", berth: "cabin", nephew: "put-off", told: "some" } });
    expect(await run("say", "hale")).toMatch(/night of the 28th[\s\S]*YOUR ORDERS[\s\S]*the night is written to it when it ends/);
    // Left unfinished, the career waits at it, and opens at it again.
    expect(await run("move", "hale", "quit", "--no-picture")).toMatch(/left unfinished/);
    expect(await run("say", "hale")).toMatch(/YOUR ORDERS/);
    expect(await run("move", "hale", "come back tomorrow", "--no-picture")).toMatch(/stand her out to sea[\s\S]*The night is written to your career/);
    expect(store.load()!.service).toMatchObject({ landingNight: 29 });
    expect((await run("move", "hale", "quit", "--no-picture")).replace(/\s+/g, " ")).toMatch(/our friends will come down again tonight: the second night of the three\..*The night of the 29th of November.*YOUR ORDERS/);
  }, 600_000);

  it("what he said in his own words in a scene is kept as it was read, and is not asked about again at the next call (T219)", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-play-words-")), dir = join(root, "games", "career-hale"); let asked = 0;
    const ask = (async () => { asked++; return { meant: { choice: "kings", probabilities: { kings: 0.95 } }, sense: 0.9 }; }) as never;
    const run = async (...argv: string[]) => (await careerMain(argv, root, () => 1, { ...OPTS, ask })).join("\n");
    await run("new", "hale"); await run("say", "hale", "2", "Thomas Hale");
    const store = careerStore("hale", dir), open = { ...store.load()!, path: ["council", "a-particular-service"], service: { pilot: "smuggler" } } as Career; writeFileSync(join(dir, "flow.json"), JSON.stringify({ flow: { open, lines: [], places: 2 } }));
    expect(await run("say", "hale", "1", "I never pay a man twice")).toMatch(/Now for the tide/); expect(asked).toBe(1);
    expect(await run("look", "hale")).toMatch(/Now for the tide/); expect(await run("say", "hale", "1")).toMatch(/weighs from Gorey roads/); expect(asked).toBe(1);
    expect(store.load()!.log.events.some((e) => e.choice?.taken === "I never pay a man twice")).toBe(true);
  });
});
