/**
 * A newcomer's first minutes, from the page alone (docs/design/learning-the-ropes.md): the three ways on, the first lesson by the book's own words, the next with the book
 * shut, and the way back. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck e2e-lessons).
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LESSONS } from "../../src/learn/lessons.ts";
import { deckBrowser, deckPage, RUN, SHOTS, VIEW, type Browser, type Page } from "./e2e-support.ts";

const ROOT = join(import.meta.dirname, "../..");

describe.skipIf(!RUN)("learning the ropes, on the page", () => {
  let browser: Browser, page: Page, game: ChildProcess;
  const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `lessons-${name}.png`) }); } };
  const text = (sel: string) => page.evaluate((s) => { const e = document.querySelector(s) as HTMLElement | null; return e && !e.hidden ? e.innerText : ""; }, sel);
  const press = (sel: string, words: string) => page.evaluate(([s, w]) => { const b = [...document.querySelectorAll(`${s} button`)].find((x) => (x as HTMLElement).innerText.includes(w!)) as HTMLElement | undefined; b?.click(); return !!b; }, [sel, words]);
  const until = async (what: string, so: () => Promise<boolean>, most = 60) => { for (let i = 0; i < most * 4; i++) { if (await so()) return; await page.waitForTimeout(250); } await shot("stuck"); throw new Error(`never came: ${what}; the book: ${await text("#book")}`); };
  /** Presses the book's words, as they come, and gives each as an order; true once the lesson's last page is before him. */
  const byTheBook = async (most: number) => {
    let last = "", since = Date.now();
    await until("the lesson's last page", async () => {
      if ((await text("#paper")).includes("Stay and sail on")) return true;
      const line = await text("#book .line");
      if (line && (line !== last || Date.now() - since > 12000)) {
        last = line; since = Date.now();
        await page.click("#book .line");
        expect(await page.evaluate(() => (document.querySelector("#cmd-input") as HTMLInputElement).value)).toBe(line);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1200);
      }
      return false;
    }, most);
  };

  beforeAll(async () => {
    let said = "";
    game = spawn("npx", ["tsx", join(ROOT, "src/cli/main.ts"), "--players", "--offline", "--no-journal", "--viz", "0"], { cwd: ROOT, env: { ...process.env, AYP_SAVES: mkdtempSync(join(tmpdir(), "learn-")) } });
    for (const out of [game.stdout!, game.stderr!]) out.on("data", (b: Buffer) => { said += b; });
    for (let i = 0; i < 900 && !/Play: \S+/.test(said); i++) await new Promise((r) => setTimeout(r, 100));
    const base = /Play: (\S+)\/deck\//.exec(said)?.[1];
    if (!base) throw new Error(said);
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${base}/deck/${VIEW}`);
  }, 120000);
  afterAll(async () => { await browser?.close(); game?.kill(); });

  it("three ways on, in sight at once", async () => {
    await until("the menu", async () => (await text("#paper")).includes("Take command"));
    for (const words of ["Learn the ropes", LESSONS[0]!.title, "Sail a trial", "Read your commission"]) expect(await text("#paper")).toContain(words);
    await shot("1-menu");
  }, 60000);
  it("the first lesson: the book lies open, and its own words carry him to the end", async () => {
    expect(await press("#paper", LESSONS[0]!.title)).toBe(true);
    await until("the book, open", async () => (await text("#book")).includes(LESSONS[0]!.opening[0]!.slice(0, 40)));
    await shot("2-first");
    await byTheBook(150);
    expect(await text("#paper")).toContain(LESSONS[0]!.ending[0]!.slice(0, 40));
    await shot("3-ended");
  }, 200000);
  it("the next: the book is a tab till he opens it, and shut again it keeps out of the way", async () => {
    expect(await press("#paper", "Next")).toBe(true);
    await until("the second lesson", async () => (await text("#book")).includes(LESSONS[1]!.aims[0]!.words));
    expect(await text("#book .say")).toBe("");
    await page.keyboard.press("Alt+KeyB");
    await until("its page", async () => (await text("#book .line")) === "make for the red buoy");
    await shot("4-second");
    expect(await press("#book", "Look at")).toBe(true);
    await page.click("#book-tab");
    expect(await text("#book .say")).toBe("");
  }, 60000);
  it("and back to the three ways, with what he has done ticked", async () => {
    await page.fill("#cmd-input", "another lesson"); await page.press("#cmd-input", "Enter");
    await until("the menu again", async () => (await text("#paper")).includes("Take command"));
    expect(await page.evaluate(() => document.querySelector("#book")!.hasAttribute("hidden"))).toBe(true);
    await shot("5-menu-again");
    expect(errors).toEqual([]);
  }, 60000);
});
