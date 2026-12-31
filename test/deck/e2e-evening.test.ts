/**
 * The first mission's evening played through on the page (docs/design/all-on-the-page.md, P5): from the career opened by name (`npm start career`), to the letter in the cabin, Sir Edmund's answer, the talk at the
 * inn, and on to the summons, with nothing typed at the terminal; loaded afresh in the middle, it is where it was. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck).
 * DECK_SHOTS=<folder> saves a picture at each step.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerStore, writeCareerDay } from "../../src/cli/saves.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { INN, LETTER } from "../../src/present/place.ts";
import { deckBrowser, RUN, SHOTS, type Browser, type Page } from "./e2e-support.ts";

describe.skipIf(!RUN)("the evening after the first command, on its pages", () => {
  let browser: Browser, game: ChildProcessWithoutNullStreams, page: Page, said = "", base = "";
  const errors: string[] = [], LONG = { timeout: 240_000 };
  const saves = mkdtempSync(join(tmpdir(), "deck-evening-")), store = careerStore("hale", saves);
  const at = (p: string) => page.waitForFunction((x) => location.pathname + location.search === x, p, LONG);
  /** Taken when the paintings have come up. */
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(3000); await page.screenshot({ path: join(SHOTS, `${name}.png`), timeout: 240_000 }); } };
  const begun = async () => { await page.waitForSelector("#begin:not([disabled])", LONG); await page.click("#begin", LONG); };
  const beat = () => store.load()!.evening?.beat;
  /** The button at the foot of the words, when it says this. */
  const on = async (words: RegExp) => { await page.waitForFunction((r) => { const b = document.querySelector("#on") as HTMLElement; return !b.hidden && new RegExp(r).test(b.textContent!); }, words.source, LONG); await page.click("#on", LONG); };
  /** Waited for, and then given a moment to be done with what came before. */
  const choices = async () => { await page.waitForFunction(() => document.querySelectorAll("#choices button").length > 0, undefined, LONG); return page.evaluate(() => document.querySelector("#question")!.textContent!); };

  /** Its moves are hurried here, which changes nothing else in it. */
  const quick = async () => { await page.goto(`${base}${INN}&quick`, LONG); };

  beforeAll(async () => {
    const c = newCareer("Thomas Hale", "parson"), { checkpoint: _none, ...as } = c;
    store.save({ ...c, checkpoint: as as Career });
    writeCareerDay(store, JSON.parse(readFileSync(join(import.meta.dirname, "../../tools/scene/days/clean.json"), "utf8")).world);
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "career", "--seed", "1", "--viz", "0", "--save", "hale", "--offline", "--no-journal"], { env: { ...process.env, AYP_SAVES: saves } });
    game.stdout.on("data", (b: Buffer) => { said += b.toString(); });
    game.stderr.on("data", (b: Buffer) => { said += b.toString(); });
    for (let i = 0; i < 1200 && !/Play: \S+/.test(said); i++) await new Promise((ok) => setTimeout(ok, 100));
    base = /Play: (\S+)\/deck\//.exec(said)![1]!;
    browser = await deckBrowser();
    page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
  }, 180_000);
  afterAll(async () => { await browser?.close(); if (game && game.exitCode === null) game.kill(); });

  it("the letter: opened by the career, written, left and come back to, sealed, and answered", async () => {
    await page.goto(`${base}/deck/?view=old`);
    await at(LETTER);
    await page.waitForSelector("#begin:not([disabled])", LONG);
    expect(await page.evaluate(() => document.querySelectorAll("#days a").length)).toBe(0);
    await shot("1-letter-title");
    await begun(); await on(/Sit down/); await on(/Take up the pen/);
    const first = await choices();
    await shot("2-first-question");
    await page.waitForTimeout(400); await page.click("#choices button >> nth=0", LONG);
    await page.waitForFunction((q) => { const now = document.querySelector("#question")!.textContent!; return !!now && now !== q; }, first, LONG);
    const second = await choices();
    // Loaded afresh, the same is asked.
    await page.goto(base + LETTER); await begun();
    expect(await choices()).toBe(second);
    await shot("3-second-question");
    await page.waitForTimeout(400); await page.click('#choices input[type="checkbox"] >> nth=0', LONG);
    await page.waitForTimeout(400); await page.click("#choices .officers button", LONG);
    for (let i = 0; i < 8; i++) {
      await page.waitForFunction(() => document.querySelectorAll("#choices button").length > 0 || /Read it over/.test(document.querySelector("#on:not([hidden])")?.textContent ?? ""), undefined, LONG);
      if (beat() !== "letter") break;
      const q = await page.evaluate(() => document.querySelector("#question")!.textContent!);
      await page.waitForTimeout(400); await page.click("#choices button >> nth=0", LONG);
      await page.waitForFunction((x) => document.querySelector("#question")!.textContent !== x, q, LONG);
    }
    await on(/Read it over/); await choices();
    await shot("4-the-whole");
    await page.waitForTimeout(400); await page.click("#choices button >> nth=0", LONG);
    await on(/Put your name to it/); await on(/Fold it/); await on(/Melt the wax/); await on(/Put your seal/); await on(/Turn it over/); await on(/Send it/);
    await on(/Break the seal/);
    await page.waitForFunction(() => /Put it away/.test(document.querySelector("#on:not([hidden])")?.textContent ?? ""), undefined, LONG);
    await shot("5-the-answer");
    await on(/Put it away/);
    await page.waitForFunction(() => /Go on/.test(document.querySelector("#on:not([hidden])")?.textContent ?? ""), undefined, LONG);
    expect(await page.textContent("#lines")).toMatch(/You put it away/);
    await shot("6-put-away");
    expect(errors).toEqual([]);
  }, 300_000);

  it("the inn, in words if he likes, and to its end; and then the summons", async () => {
    await on(/Go on/);
    await at(INN); await quick();
    await page.waitForSelector("#begin:not([disabled])", LONG);
    await shot("7-inn-title");
    // The processor draws here: the room is not begun on, the page says why, and the glass is told of (able.ts). It used to stand for half a minute, answering nothing.
    const slow = process.env.DECK_GPU !== "1";
    if (slow) { expect(await page.textContent("#slow")).toMatch(/paintings alone/); expect(await page.evaluate(() => performance.now())).toBeLessThan(15_000); }
    await begun(); await choices();
    if (slow) { await page.keyboard.press("g"); await page.waitForFunction(() => /The landlord.s, for the use of captains/.test(document.querySelector("#aside")!.textContent!), undefined, LONG); }
    await shot("8-inn");
    await page.click('#tools a:text-is("In words")', LONG);
    await at("/deck/?view=old&words");
    await page.waitForFunction(() => /Mr Ashby/.test(document.querySelector("#paper:not([hidden]) .text")?.textContent ?? ""), undefined, LONG);
    await shot("9-inn-in-words");
    // Two answers there, and then the paintings again, where it has got to.
    for (let i = 0; i < 2; i++) {
      const was = JSON.stringify(store.load()!.talk);
      await page.click("#paper .choice >> nth=0", LONG);
      for (let k = 0; k < 100 && JSON.stringify(store.load()!.talk) === was; k++) await page.waitForTimeout(100);
      await page.waitForFunction((x) => (document.querySelector("#paper:not([hidden]) .text")?.textContent ?? "").includes(x), store.load()!.talk!.offered[0]!.words, LONG);
    }
    await page.click('#paper .foot button:text-is("In paintings")', LONG);
    await at(INN); await quick(); await begun();
    for (let i = 0; i < 9 && store.load()!.talk; i++) {
      await choices();
      const was = JSON.stringify(store.load()!.talk), told = await page.evaluate(() => document.querySelector("#lines")!.textContent);
      await page.keyboard.press("1");
      for (let k = 0; k < 600 && JSON.stringify(store.load()!.talk) === was; k++) await page.waitForTimeout(200);
      await page.waitForFunction((x) => document.querySelector("#lines")!.textContent !== x, told, LONG);
    }
    await page.waitForFunction(() => /Go on/.test(document.querySelector("#on:not([hidden])")?.textContent ?? ""), undefined, LONG);
    await shot("10-he-goes");
    // His going, gone on from (its first words go on by themselves if they are left); then what came of it. Until its own button is pressed the page is the inn's.
    await page.waitForFunction(() => {
      const on = document.querySelector<HTMLElement>("#on:not([hidden])");
      if (document.body.classList.contains("after")) return !!on;
      on?.click();
      return false;
    }, undefined, LONG);
    await shot("11-after");
    // And then on to the next thing in the career.
    await on(/Go on/);
    await at("/deck/?view=old");
    await page.waitForFunction(() => /summons/i.test(document.querySelector("#paper:not([hidden]) .text")?.textContent ?? "") || /summons/i.test(document.querySelector("#paper:not([hidden]) h3")?.textContent ?? ""), undefined, LONG);
    // He is not told again what he has read at the inn.
    expect(await page.textContent("#paper .text")).not.toMatch(/half past nine/);
    await shot("12-the-summons");
    expect(errors).toEqual([]);
  }, 1_200_000);
});
