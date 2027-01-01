/**
 * What the officers said in council, read afterwards on the chart's page beside the place that it is about (docs/design/the-council.md, "The notes"; T309): a place asked of has its notes, with the names, and one that nobody spoke of has none.
 * Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck test/deck/e2e-week-notes.test.ts). DECK_SHOTS=<folder> saves a picture at each step.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deckBrowser, RUN, SHOTS, type Browser, type Page } from "./e2e-support.ts";

const LONG = { timeout: 60_000 };

describe.skipIf(!RUN)("the notes of the council on the chart's page", () => {
  let game: ChildProcessWithoutNullStreams, browser: Browser, page: Page, printed = ""; const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  const text = async (sel: string) => ((await page.textContent(sel)) ?? "").replace(/\s+/g, " ");
  const count = (sel: string) => page.evaluate((q) => document.querySelectorAll(q).length, sel);
  /** A line typed in the game's own terminal, and what it prints until it has answered. */
  const typed = async (line: string, until: RegExp) => { const from = printed.length; game.stdin.write(`${line}\n`); for (const by = Date.now() + 60_000; !until.test(printed.slice(from).replace(/\s+/g, " ")); await new Promise((ok) => setTimeout(ok, 150))) if (Date.now() > by) throw new Error(`no answer to ${line}:\n${printed.slice(from)}`); return printed.slice(from); };
  /** The number of what may be said at the council that has these words, by what was printed last. */
  const nth = (told: string, re: RegExp): string => { const n = told.split("\n").map((l) => /^\s*(\d+)\. (.*)$/.exec(l)).find((m) => m && re.test(m[2]!))?.[1]; if (!n) throw new Error(`${String(re)} is not among:\n${told}`); return n; };

  beforeAll(async () => {
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "the-week", "--royalists", "120", "--seed", "3", "--viz", "0", "--offline", "--no-journal"], { env: { ...process.env, AYP_SAVES: mkdtempSync(join(tmpdir(), "ayp-notes-")) } });
    game.stdout.on("data", (d: Buffer) => { printed += String(d); }); game.stderr.on("data", (d: Buffer) => { printed += String(d); });
    const from = Date.now(); while (!/http:\/\/localhost:\d+\/scene\/week\.html/.test(printed)) { if (Date.now() - from > 200_000) throw new Error(`no address:\n${printed}`); await new Promise((ok) => setTimeout(ok, 300)); }
    browser = await deckBrowser(); page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }); page.on("pageerror", (e) => errors.push(String(e)));
  }, 300_000);
  afterAll(async () => { await browser?.close(); game?.kill(); });

  it("has the night that she is wanted before anybody has spoken, and no place marked", async () => {
    await page.goto(/http:\/\/localhost:\d+\/scene\/week\.html/.exec(printed)![0], LONG); await page.waitForSelector("#plan .hint", LONG);
    expect(await text("#notes")).toMatch(/Notes of the week.*wanted at the cove on the night of/); expect(await count("#places .noted")).toBe(0);
    expect(await text("#plan .hint")).toContain("You need lay off no more than the first thing"); await shot("0-empty");
  }, 120_000);

  it("and after a council what was said of each place beside it, with the man's name, and nothing beside one that nobody spoke of", async () => {
    let told = await typed("council", /\d\. What would you have me do.*leave to break it off/); told = await typed(nth(told, /What of Bréhat/), /\d\. What would you have me do.*leave to break it off/);
    told = await typed(nth(told, /What would you have me do/), /\d\. That will do.*leave to break it off/); await typed(nth(told, /That will do/), /chart shows the bay|chart for the bay/);
    // The page has gone to the council's own while they sat, and comes back of itself; or it is loaded afresh.
    await page.goto(/http:\/\/localhost:\d+\/scene\/week\.html/.exec(printed)![0], LONG);
    await page.waitForSelector("#places .noted", LONG); await shot("1-marked"); await page.click("#places button:has-text('Bréhat')", LONG); await page.waitForSelector("#here .notes", LONG);
    const said = await text("#here .notes"); expect(said).toMatch(/What your officers told you of it/); expect(said).toMatch(/The landing and the hours.*Mr Penhallow\. .*Rocks for a league round it/); await shot("2-brehat");
    expect(await text("#notes")).toMatch(/Mr Ashby\. .*making a noise/); await page.evaluate(() => document.querySelector("#notes")!.scrollIntoView()); await shot("3-of-the-week");
    await page.click("#places button:has-text('Erquy')", LONG); await page.waitForFunction(() => /Erquy/.test(document.querySelector("#here h2")?.textContent ?? ""), undefined, LONG); expect(await count("#here .notes")).toBe(0);
    await page.fill("#order input", "notes brehat"); await page.press("#order input", "Enter"); await page.waitForSelector("#here .notes", LONG);
    // The hours that they gave for their plans, at the places that they are for: until she moves (T313).
    const ofPlans = async (): Promise<string> => { let all = await text("#notes"); for (const p of ["Saint-Quay", "Saint-Brieuc", "Erquy", "Fréhel", "Saint-Cast", "Bréhat"]) { if (!(await page.evaluate((n) => (document.querySelector('#places button[aria-pressed="true"]')?.textContent ?? "").includes(n), p))) await page.click(`#places button:has-text('${p}')`, LONG); await page.waitForFunction((n) => (document.querySelector("#here h2")?.textContent ?? "").includes(n), p, LONG); all += await text("#here"); } return all; };
    expect(await ofPlans()).toMatch(/By his plan: /);
    // One thing at a time: the button says how far she goes, and the officers' plans that the rest of any may be altered.
    for (const [n, leg] of ["sail to brehat", "wait till daylight", "look at the landing", "sail to saint-quay"].entries()) { await page.fill("#order input", leg); await page.press("#order input", "Enter"); await page.waitForFunction((k) => document.querySelectorAll("#plan .legs li").length === k, n + 1, LONG); }
    expect(await text("#plan .do.go")).toMatch(/^Carry it out\.She goes as far as the look at the landing at Bréhat, and then waits for your orders\. You may alter the rest then/); expect(await text("#plan .homeward")).toContain("no need to settle them now"); await page.evaluate(() => document.querySelector("#plan .do.go")!.scrollIntoView({ block: "center" })); await shot("4-one-thing");
    // Carried out as far as the look, he is told what it found, and has it beside the place; and asked to go on deck, the page says why not (T311).
    await page.click("#table button:has-text('Carry it out.')", LONG); await page.waitForFunction(() => /scramble to the guns.*I like it still/.test(document.querySelector("#told")!.textContent!), undefined, LONG); await shot("5-what-was-found");
    expect(await text("#here")).toMatch(/We looked at the landing at Bréhat from well out, at .*Nobody has looked into the harbour of Bréhat yet\..*What your officers told you of it.*Seen from well out.*There's a ledge right under the battery/); await page.evaluate(() => document.querySelector("#here")!.scrollIntoView()); await shot("6-beside-the-place");
    { const now = await ofPlans(); expect(now).not.toMatch(/By his plan: /); expect(now).toMatch(/Would /); expect(now).toMatch(/Rocks for a league round it/); await shot("6-hours-rubbed-out"); }
    await page.fill("#order input", "go on deck"); await page.press("#order input", "Enter"); await page.waitForFunction(() => /nothing for you to do on deck now/.test(document.querySelector("#own .reply")?.textContent ?? ""), undefined, LONG); await shot("7-on-deck");
    expect(errors).toEqual([]);
  }, 240_000);
});
