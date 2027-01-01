/**
 * The book of charts behind the chart of the bay (docs/design/the-chart-book.md), on the week's own page: the same index and sheets as in the cabin, passages laid off on
 * them and set side by side, and a plan half laid left as it was. Skipped unless DECK_E2E=1 (./scripts/test.sh deck e2e-week-book). DECK_SHOTS=<folder> saves pictures.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deckBrowser, RUN, SHOTS, type Browser, type Page } from "./e2e-support.ts";

const LONG = { timeout: 60_000 };
type At = { lat: number; lon: number };
type W = { week: { book: { page: { page: string; draws: number; screenAt(at: At): { px: number; py: number } | null; passages: { list: { name: string }[] } } } } };

describe.skipIf(!RUN)("the book of charts on the week's page", () => {
  let game: ChildProcessWithoutNullStreams, browser: Browser, page: Page, printed = "", url = ""; const errors: string[] = [];
  const GOREY = { lat: 49.2, lon: -2.02 }, PLYMOUTH = { lat: 50.365, lon: -4.14 }, OFF_ERQUY = { lat: 48.7, lon: -2.49 };
  const shot = async (name: string) => { await page.waitForTimeout(300); if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  const legs = () => page.evaluate(() => document.querySelectorAll("#plan .legs li").length);
  const waitLegs = (n: number) => page.waitForFunction((k) => document.querySelectorAll("#plan .legs li").length === k, n, LONG);
  const open = () => page.evaluate(() => (window as unknown as W).week.book.page.page);
  const seen = (q: string) => page.evaluate((s) => (document.querySelector(s) as HTMLElement).checkVisibility({ visibilityProperty: true }), q);
  /** The bay's sheet and its strip just as they are drawn. */
  const drawn = () => page.evaluate(() => ["#sheet", "#strip"].map((q) => (document.querySelector(q) as HTMLCanvasElement).toDataURL()));
  const names = () => page.evaluate(() => (window as unknown as W).week.book.page.passages.list.map((p) => p.name));
  const click = async (at: At) => {
    const p = await page.evaluate((a) => { const s = (window as unknown as W).week.book.page.screenAt(a)!, r = document.querySelector("#chart")!.getBoundingClientRect(); return { x: s.px + r.left, y: s.py + r.top }; }, at);
    await page.mouse.move(p.x + 2, p.y); await page.mouse.move(p.x, p.y); await page.waitForTimeout(150); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(150);
  };
  const ready = () => page.waitForFunction(() => !(document.querySelector("#chart-book") as HTMLElement).hidden && !!document.querySelector("#plan .hint, #plan .legs li"), undefined, LONG);

  beforeAll(async () => {
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "the-week", "--royalists", "120", "--seed", "3", "--viz", "0", "--offline", "--no-journal"], { env: { ...process.env, AYP_SAVES: mkdtempSync(join(tmpdir(), "ayp-week-book-")) } });
    game.stdout.on("data", (d: Buffer) => { printed += String(d); }); game.stderr.on("data", (d: Buffer) => { printed += String(d); });
    const from = Date.now(); while (!/http:\/\/localhost:\d+\/scene\/week\.html/.test(printed)) { if (Date.now() - from > 200_000) throw new Error(`no address:\n${printed}`); await new Promise((ok) => setTimeout(ok, 300)); }
    browser = await deckBrowser(); page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }); page.on("pageerror", (e) => errors.push(String(e)));
    url = /http:\/\/localhost:\d+\/scene\/week\.html/.exec(printed)![0];
    await page.goto(url, LONG); await ready();
  }, 300_000);
  afterAll(async () => { await browser?.close(); game?.kill(); });

  it("opens at the chart of the bay; a plan half laid is as he left it when he has turned through the book and back", async () => {
    expect(await open()).toBe("close");
    await page.click('#places button:has-text("Saint-Quay")', LONG); await page.click('#here button:has-text("Sail to Saint-Quay.")', LONG); await waitLegs(1);
    await page.click('#apart button:has-text("until daylight")', LONG); await waitLegs(2);
    await page.click("#sheet"); await page.mouse.move(700, 20); await page.waitForTimeout(300);
    const before = await drawn(), words = await page.textContent("#table"); await shot("bay-1-half-laid");
    await page.keyboard.press("PageDown"); await shot("bay-2-jersey");
    expect(await open()).toBe("jersey"); expect(await seen("#wide")).toBe(true); expect(await seen("#table")).toBe(true);
    // The plan's keys are not the plan's while it cannot be seen.
    for (const k of ["5", "a", "Backspace"]) await page.keyboard.press(k);
    await page.waitForTimeout(500); expect(await legs()).toBe(2);
    await page.keyboard.press("PageDown"); expect(await open()).toBe("channel"); await shot("bay-3-channel");
    await page.keyboard.press("PageUp"); await page.keyboard.press("PageUp"); await page.waitForTimeout(300);
    expect(await open()).toBe("close"); expect(await seen("#wide")).toBe(false);
    expect(await page.textContent("#table")).toBe(words); expect(await drawn()).toEqual(before);
    await page.keyboard.press("Backspace"); await waitLegs(1);
    expect(errors).toEqual([]);
  }, 120_000);

  it("Page Down still goes through the words beside the chart when he was last at them", async () => {
    await page.click("#date"); await page.keyboard.press("PageDown"); await page.waitForTimeout(300);
    expect(await open()).toBe("close");
  }, 60_000);

  it("passages laid off from the index's sheets, side by side where the plan was, and the plan there again when they are put away", async () => {
    await page.keyboard.press("Alt+KeyI"); await shot("bay-4-index");
    expect(await page.textContent('#chart-index [data-page="close"]')).toContain("The chart of the bay");
    await page.click('#chart-index [data-page="jersey"]'); await page.click('#chart-tools [data-tool="passage"]');
    expect(await seen("#table")).toBe(false);
    await click(OFF_ERQUY); await click(GOREY); await page.keyboard.press("Enter");
    await page.keyboard.press("PageDown"); await page.waitForTimeout(300); await click(OFF_ERQUY); await click(PLYMOUTH); await shot("bay-5-in-hand"); await page.keyboard.press("Enter");
    expect(await names()).toEqual(["To Gorey", "To Plymouth"]);
    for (const id of ["1", "2"]) await page.click(`#chart-passages [data-passage="${id}"] input[type="checkbox"]`);
    await shot("bay-6-side-by-side");
    const words = (await page.textContent("#chart-passages"))!;
    expect(words).toMatch(/Pelican: \d+ miles/); expect(words).not.toMatch(/Crosses the land/); expect(words).toContain("The tides are not allowed for"); expect(words).toContain("By the master's table of her, wind "); expect(words).not.toMatch(/best|better|recommend|advise/i);
    await page.click('#chart-book [data-turn="0"]'); await page.click('#chart-index [data-page="close"]');
    expect(await seen("#table")).toBe(true); expect(await seen("#chart-passages")).toBe(false); expect(await legs()).toBe(1);
    await page.keyboard.press("PageDown"); await page.click("#chart-passages .away"); expect(await seen("#table")).toBe(true);
    expect(errors).toEqual([]);
  }, 120_000);

  it("they are there again when the page is loaded again, and so is the plan", async () => {
    await page.goto(url, LONG); await ready(); await waitLegs(1);
    expect(await open()).toBe("close");
    await page.waitForFunction(() => (window as unknown as W).week.book.page.passages.list.length === 2, undefined, LONG);
    await page.keyboard.press("PageDown"); await shot("bay-7-again");
    expect(errors).toEqual([]);
  }, 120_000);
});
