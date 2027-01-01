/**
 * The chart book in the browser (docs/design/the-chart-book.md): the close chart opens and is as it was, the pages turn, the index opens one, and what he pencils on a
 * wide sheet is on the others. Run it with ./scripts/test.sh deck e2e-chart-book. DECK_SHOTS=<folder> saves a picture of each page.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type Page } from "./e2e-support.ts";

type At = { lat: number; lon: number };
type D = { __deck: { chart(): { pencil: unknown[] } | null; chartBook: string | null; chartDraws: number; chartLegs: number; chartAt(at: At): { px: number; py: number } | null } };

describe.skipIf(!RUN)("the chart book on the raid's day", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  const open = () => page.evaluate(() => (window as unknown as D).__deck.chartBook);
  const where = (at: At) => page.evaluate((p) => (window as unknown as D).__deck.chartAt(p), at);
  const shot = async (name: string) => { await page.waitForTimeout(300); if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  const ERQUY = { lat: 48.634, lon: -2.47 }, PLYMOUTH = { lat: 50.365, lon: -4.14 }, HELIER = { lat: 49.18, lon: -2.115 };

  beforeAll(async () => {
    session = createSession(raidLevel(1), { scenario: "raid", seed: 1, autoPause: false });
    execute(session, "resume"); execute(session, "go below"); execute(session, "wait 100");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as D).__deck; return !!d && !(document.querySelector("#chart") as HTMLElement).hidden && !!d.chart() && d.chartDraws > 0; }, undefined, { timeout: 30_000 });
  }, 60_000);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("opens at the close chart; Page Down goes to the wider sheets and Page Up comes back to the close chart as he left it", async () => {
    expect(await open()).toBe("close");
    await page.mouse.move(800, 400); await page.mouse.wheel(0, -400); await shot("book-1-close");
    const before = await where(ERQUY);
    const seen: (string | null)[] = [];
    for (let i = 0; i < 5; i++) { await page.keyboard.press("PageDown"); await shot(`book-2-page-${i}`); seen.push(await open()); }
    expect(seen).toEqual(["jersey", "channel", "lizard", "ushant", "ushant"]);
    for (let i = 0; i < 4; i++) await page.keyboard.press("PageUp");
    await page.waitForTimeout(300);
    expect(await open()).toBe("close");
    expect(await where(ERQUY)).toEqual(before);
    expect(errors).toEqual([]);
  }, 60_000);

  it("the index lies open at Alt+I, a click on a sheet opens it, and a line ruled there is on the next sheet too", async () => {
    await page.keyboard.press("Alt+KeyI"); await shot("book-3-index");
    expect(await open()).toBe("index");
    await page.click('#chart-index [data-page="channel"]'); await page.waitForTimeout(300);
    expect(await open()).toBe("channel");
    const a = (await where(HELIER))!, b = (await where(PLYMOUTH))!;
    await page.click('#chart-tools button[data-tool="rule"]');
    await page.mouse.move(a.px, a.py); await page.mouse.down(); await page.mouse.move(b.px - 40, b.py + 20); await page.mouse.move(b.px, b.py); await page.waitForTimeout(300);
    // By the globe, 106 miles to the north-west; a flat sheet of the bay's would have it two miles out.
    expect(await page.evaluate(() => document.querySelector("#chart-readout")!.textContent)).toMatch(/^NW ½ W, 312°, 105\.\d miles/);
    await page.mouse.up(); await shot("book-4-ruled");
    expect(await page.evaluate(() => (window as unknown as D).__deck.chartLegs)).toBe(1);
    await page.click('#chart-book [data-turn="0"]'); await page.click('#chart-index [data-page="jersey"]'); await shot("book-5-on-the-next");
    expect(errors).toEqual([]);
  }, 60_000);

  type L = { __deck: { chartPassages(): { name: string; of: string; miles: number; hours: number; about: number }[] } };
  const list = () => page.evaluate(() => (window as unknown as L).__deck.chartPassages());

  it("two passages laid off from Jersey, with their miles and hours, side by side, and nobody says which", async () => {
    await page.click('#chart-book [data-turn="0"]'); await page.click('#chart-index [data-page="channel"]'); await page.waitForTimeout(300);
    await page.click('#chart-tools button[data-tool="passage"]');
    const click = async (at: At) => { const p = (await where(at))!; await page.mouse.move(p.px + 2, p.py); await page.mouse.move(p.px, p.py); await page.waitForTimeout(200); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(200); };
    await click(HELIER); await click({ lat: 49.45, lon: -2.95 }); await click(PLYMOUTH); await shot("book-6-in-hand");
    await page.keyboard.press("Enter");
    await click(HELIER); await click({ lat: 50.79, lon: -1.11 }); await page.keyboard.press("Backspace"); await click({ lat: 49.8, lon: -2.5 }); await click({ lat: 50.79, lon: -1.11 }); await click({ lat: 50.79, lon: -1.11 });
    const laid = await list();
    expect(laid.map((p) => p.name)).toEqual(["To Plymouth", "To Portsmouth"]);
    for (const p of laid) { expect(p.miles).toBeGreaterThan(95); expect(p.hours).toBeGreaterThan(5); }
    for (const id of ["1", "2"]) await page.click(`#chart-passages [data-passage="${id}"] input[type="checkbox"]`);
    await shot("book-7-side-by-side");
    const words = await page.evaluate(() => (document.querySelector("#chart-compare") as HTMLElement).innerText);
    expect(words).toMatch(/To Plymouth[\s\S]*To Portsmouth/);
    expect(words).toMatch(/Set, not allowed for/);
    expect(words).not.toMatch(/best|better|shorter|recommend|advise/i);
    expect(errors).toEqual([]);
  }, 60_000);

  it("they are there again when the page is loaded again, and the close chart opens first", async () => {
    const before = await list();
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction((n) => { const d = (window as unknown as L & D).__deck; return !!d?.chart?.() && d.chartPassages().length === n && d.chartDraws > 0; }, before.length, { timeout: 30_000 });
    expect(await open()).toBe("close");
    expect((await list()).map((p) => p.name)).toEqual(before.map((p) => p.name));
    await page.click('#chart-passages [data-passage="1"] button'); await page.waitForTimeout(200);
    expect(await list()).toHaveLength(1);
    await page.keyboard.press("Control+KeyZ"); await page.waitForTimeout(200);
    expect(await list()).toHaveLength(2);
  }, 60_000);
});
