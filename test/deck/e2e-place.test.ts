/**
 * One address (docs/design/all-on-the-page.md, P4): the deck's opened once, and the page follows the game from a scene to the chart of the bay, to the deck, and back to the evening's
 * report, with nothing typed at the terminal; loaded afresh anywhere, it comes back to the same. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). DECK_SHOTS=<folder> saves a
 * picture at each step.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerStore } from "../../src/cli/saves.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { deckBrowser, RUN, SHOTS, type Browser, type Page } from "./e2e-support.ts";

describe.skipIf(!RUN)("the page follows the game", () => {
  let browser: Browser, game: ChildProcessWithoutNullStreams, page: Page, said = "", base = "";
  const errors: string[] = [];
  const LONG = { timeout: 60_000 };
  const path = () => page.evaluate(() => location.pathname + location.search);
  const at = (p: string) => page.waitForFunction((x) => location.pathname + location.search === x, p, LONG);
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  const titled = (re: RegExp) => page.waitForFunction((r) => { const p = document.querySelector("#paper") as HTMLElement | null; return !!p && !p.hidden && new RegExp(r, "i").test(p.querySelector("h3")!.textContent!); }, re.source, LONG);
  const reload = async () => { const was = await path(); await page.goto(base + was); };

  beforeAll(async () => {
    const saves = mkdtempSync(join(tmpdir(), "deck-place-")), week = createWeek(3);
    // The Erquy raid is to be had on the first day, and nothing blows.
    week.weather = week.weather.map(() => ({ from: 270, force: 3 }));
    careerStore("hale", saves).save({ ...recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {}), path: ["council", "a-particular-service"], service: { part: "week", landed: "landed", pilot: "smuggler", week } });
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "--seed", "1", "--viz", "0", "--save", "hale", "--offline", "--no-journal"], { env: { ...process.env, AYP_SAVES: saves } });
    game.stdout.on("data", (b: Buffer) => { said += b.toString(); });
    game.stderr.on("data", (b: Buffer) => { said += b.toString(); });
    for (let i = 0; i < 1200 && !/Play: \S+/.test(said); i++) await new Promise((ok) => setTimeout(ok, 100));
    base = /Play: (\S+)\/deck\//.exec(said)![1]!;
    browser = await deckBrowser();
    page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
  }, 180_000);
  afterAll(async () => { await browser?.close(); if (game && game.exitCode === null) game.kill(); });

  it("from a scene to the chart of the bay, to the deck, and to the evening's report", async () => {
    await page.goto(`${base}/deck/?view=old`);
    await titled(/^The levels$/);
    await page.click('#paper .choice:has-text("Your career")');
    await at("/scene/scene.html?career");
    await page.waitForSelector("#begin:not([disabled])", LONG);
    await shot("1-scene-title");
    // The scene played to its end; loaded afresh in the middle of it, it is where it was.
    const words = () => page.evaluate(() => document.querySelectorAll("#choices button.pick").length);
    const hurry = async () => { for (let i = 0; i < 80 && !(await words()) && (await page.evaluate(() => (document.querySelector("#on") as HTMLElement).hidden)); i++) { await page.evaluate(() => document.querySelector<HTMLElement>("#room")!.click()); await page.waitForTimeout(100); } };
    await page.click("#begin"); await hurry();
    const second = () => page.evaluate(() => document.querySelector("#choices")!.textContent!);
    await page.keyboard.press("1"); await page.waitForTimeout(700); await hurry();
    const asked = await second();
    await shot("2-scene");
    await reload();
    await page.waitForSelector("#begin:not([disabled])", LONG); await page.click("#begin"); await hurry();
    expect(await second()).toBe(asked);
    for (let i = 0; i < 12 && (await words()); i++) { await page.keyboard.press("1"); await page.waitForTimeout(700); await hurry(); }
    await shot("3-scene-over");
    await page.click("#on");
    await at("/scene/week.html");
    await page.waitForFunction(() => document.querySelectorAll("#places button").length > 5, undefined, LONG);
    await shot("4-chart");
    // Loaded afresh, the chart has the same place open.
    await page.click('#places button:has-text("Erquy")');
    await page.waitForSelector('#here button.do:has-text("Raid")', LONG);
    await reload();
    await page.waitForSelector('#here button.do:has-text("Raid")', LONG);
    await shot("5-chart-erquy");
    await page.click('#here button.do:has-text("Raid")');
    await page.click('#here button.do:has-text("Play it yourself")');
    await page.click('#here button.do:has-text("By day")');
    // On deck, in the view that he began with, his orders before him; and loaded afresh, on deck.
    await at("/deck/?view=old");
    await titled(/^Your orders$/);
    await shot("6-deck");
    await reload();
    await titled(/^Your orders$/);
    expect(await path()).toBe("/deck/?view=old");
    await page.keyboard.press("Escape");
    await page.fill("#cmd-input", "quit"); await page.press("#cmd-input", "Enter");
    await page.waitForSelector('#paper .choice:has-text("Come away")', LONG);
    await shot("7-come-away");
    await page.click('#paper .choice:has-text("Come away")');
    // The evening's report, on the chart of the next morning.
    await at("/scene/week.html");
    await page.waitForFunction(() => /The (night|evening) of/.test(document.querySelector("#told")!.textContent!) && /day 2 of/.test(document.querySelector("#day")!.textContent!), undefined, LONG);
    await shot("8-evening");
    expect(errors).toEqual([]);
  }, 300_000);

  it("he may have it in words on the deck's page, and go back to the chart", async () => {
    await page.click("#in-words");
    await at("/deck/?view=old&words");
    await page.waitForFunction(() => /What are your orders for the day/.test(document.querySelector("#paper:not([hidden]) .text")?.textContent ?? ""), undefined, LONG);
    await shot("9-in-words");
    await page.click('#paper .foot button:text-is("The chart itself")');
    await at("/scene/week.html");
    expect(errors).toEqual([]);
  }, 60_000);

  it("what is told in words alone is read on the deck, before he goes on: the week's report, and the night after it", async () => {
    await page.waitForSelector('#apart button:has-text("offing")', LONG);
    for (let day = 3; day <= 6; day++) {
      await page.click('#apart button:has-text("offing")');
      await page.waitForFunction((d) => new RegExp(`day ${d} of`).test(document.querySelector("#day")!.textContent!), day, LONG);
    }
    await page.click('#apart button:has-text("offing")');
    await at("/deck/?view=old");
    await page.waitForSelector('#paper .foot button:text-is("Go on deck")', LONG);
    expect(await page.textContent("#paper .text")).toMatch(/THE WEEK'S END/);
    await shot("10-the-weeks-end");
    await reload();
    await page.waitForSelector('#paper .foot button:text-is("Go on deck")', LONG);
    await page.press("#cmd-input", "Enter");
    await titled(/^Your orders$/);
    await shot("11-the-pickup");
    expect(errors).toEqual([]);
  }, 180_000);
});
