/**
 * The chart book in the browser (docs/design/the-chart-book.md): the close chart opens and is as it was, the pages turn, the index opens one, and what he pencils on a
 * wide sheet is on the others. Run it with ./scripts/test.sh deck e2e-chart-book. DECK_SHOTS=<folder> saves a picture of each page.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { landingEnded } from "../../src/exercise/service.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { WIDE_SHEETS } from "../../tools/deck/src/wide-sheets.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type Page } from "./e2e-support.ts";

type At = { lat: number; lon: number };
const CHANNEL = WIDE_SHEETS.find((s) => s.id === "channel")!.sheet;
/** A click of the tool in hand at a place on the sheet that lies open. */
const clickAt = async (page: Page, at: At) => { const p = (await page.evaluate((q) => (window as unknown as D).__deck.chartAt(q), at))!; await page.mouse.move(p.px + 2, p.py); await page.mouse.move(p.px, p.py); await page.waitForTimeout(200); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(200); };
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
    await page.selectOption("#chart-rubout", "legs");
    await page.click('#chart-tools button[data-tool="passage"]');
    const click = (at: At) => clickAt(page, at);
    await click(HELIER); await click({ lat: 49.45, lon: -2.95 }); await click(PLYMOUTH); await shot("book-6-in-hand");
    await page.keyboard.press("Enter");
    await click(HELIER); await click({ lat: 50.79, lon: -1.11 }); await page.keyboard.press("Backspace"); await click({ lat: 49.8, lon: -2.5 }); await click({ lat: 50.79, lon: -1.11 }); await click({ lat: 50.79, lon: -1.11 });
    const laid = await list();
    expect(laid.map((p) => p.name)).toEqual(["To Plymouth", "To Portsmouth"]);
    for (const p of laid) { expect(p.miles).toBeGreaterThan(95); expect(p.hours).toBeGreaterThan(5); }
    for (const id of ["1", "2"]) await page.click(`#chart-passages [data-passage="${id}"] input[type="checkbox"]`);
    await shot("book-7-side-by-side");
    // All of it is to be read, and no chart lies under it: the sheet begins where the panel ends.
    const p = await page.evaluate(() => { const e = document.querySelector("#chart-passages")!, b = e.getBoundingClientRect(); return { right: b.right, over: e.scrollHeight - e.clientHeight, orders: getComputedStyle(document.querySelector("#chart-orders")!).display }; });
    expect(p.orders).toBe("none"); expect(p.over).toBeLessThanOrEqual(0);
    expect((await where({ lat: CHANNEL.south, lon: CHANNEL.west }))!.px).toBeGreaterThan(p.right);
    // Each has the line in the list that it has beside the comparison, and the two are not alike.
    const lines = await page.evaluate(() => ["#chart-passages .list", "#chart-compare"].map((q) => [...document.querySelectorAll(`${q} svg line`)].map((l) => `${l.getAttribute("stroke")} ${l.getAttribute("stroke-dasharray")}`)));
    expect(lines[0]).toEqual(lines[1]); expect(new Set(lines[0]).size).toBe(2);
    const words = await page.evaluate(() => (document.querySelector("#chart-compare") as HTMLElement).innerText);
    expect(words).toMatch(/To Plymouth[\s\S]*To Portsmouth/);
    expect(words).toMatch(/Set, not allowed for/);
    expect(words).not.toMatch(/best|better|shorter|recommend|advise/i);
    // From St Helier to the north his line lies over the whole of Jersey, and then over the Isle of Wight, and each place that says what the passage is says so.
    const over = await page.evaluate(() => ['[data-passage="2"]', "#chart-compare section:nth-of-type(2)"].map((q) => document.querySelector(`#chart-passages ${q} .land`)?.textContent ?? ""));
    for (const w of over) expect(w).toMatch(/^Crosses the land by St. Helier, by Isle of Wight$/);
    await page.click("#chart-passages .away"); await shot("book-8-orders-again");
    expect(await page.evaluate(() => [(document.querySelector("#chart-passages") as HTMLElement).hidden, getComputedStyle(document.querySelector("#chart-orders")!).display])).toEqual([true, "block"]);
    expect(errors).toEqual([]);
  }, 60_000);

  it("they are there again when the page is loaded again, and the close chart opens first", async () => {
    const before = await list();
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction((n) => { const d = (window as unknown as L & D).__deck; return !!d?.chart?.() && d.chartPassages().length === n && d.chartDraws > 0; }, before.length, { timeout: 30_000 });
    expect(await open()).toBe("close");
    expect((await list()).map((p) => p.name)).toEqual(before.map((p) => p.name));
    await page.click('#chart-tools button[data-tool="passage"]');
    await page.click('#chart-passages [data-passage="1"] button'); await page.waitForTimeout(200);
    expect(await list()).toHaveLength(1);
    await page.keyboard.press("Control+KeyZ"); await page.waitForTimeout(200);
    expect(await list()).toHaveLength(2);
  }, 60_000);
});

describe.skipIf(!RUN)("the Pelican's own book", () => {
  const errors: string[] = [], ROSCOFF = { lat: 48.727, lon: -3.98 }, PLYMOUTH = { lat: 50.365, lon: -4.14 }, GOREY = { lat: 49.2, lon: -2.02 };
  const below = async (session: Session) => {
    execute(session, "resume"); execute(session, "wait 10"); execute(session, "resume"); execute(session, "go below"); execute(session, "wait 20");
    const server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 }), browser = await deckBrowser(), page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as D).__deck; return !!d && !(document.querySelector("#chart") as HTMLElement).hidden && !!d.chart() && d.chartDraws > 0; }, undefined, { timeout: 30_000 });
    const sheet = async (id: string) => { await page.keyboard.press("Alt+KeyI"); await page.click(`#chart-index [data-page="${id}"]`); await page.waitForTimeout(300); };
    const shot = async (name: string) => { await page.waitForTimeout(300); if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
    const choices = () => page.evaluate(() => [...document.querySelectorAll("#chart-passages option")].map((o) => o.textContent));
    return { end: async () => { await browser.close(); await server.close(); }, page, sheet, shot, choices };
  };
  const panel = (page: Page) => page.evaluate(() => (document.querySelector("#chart-passages") as HTMLElement).innerText);

  it("in the first command, a passage of her own and one of a coaster's, by what the officers take her for, and the two side by side", async () => {
    const { end, page, sheet, shot, choices } = await below(createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false }));
    await page.click('#chart-tools button[data-tool="passage"]');
    expect((await choices())[0]).toBe("Pelican"); expect(await choices()).toContain("the coaster F");
    await shot("first-1-close");
    await sheet("ushant");
    const her = { lat: 48.95, lon: -4.1 };
    await clickAt(page, her); await clickAt(page, PLYMOUTH); await page.keyboard.press("Enter");
    await page.selectOption("#chart-passages select", "deux-freres"); await page.waitForTimeout(200);
    expect(await panel(page)).toContain("By the officers' judgement of her: a coaster");
    await clickAt(page, her); await clickAt(page, ROSCOFF); await shot("first-2-the-coasters-in-hand"); await page.keyboard.press("Enter");
    for (const id of ["1", "2"]) await page.click(`#chart-passages [data-passage="${id}"] input[type="checkbox"]`);
    await shot("first-3-side-by-side");
    const words = await panel(page);
    expect(words).toMatch(/Pelican: \d/); expect(words).toMatch(/the coaster F: \d/); expect(words).not.toMatch(/Deux|Albatross/i);
    await end(); expect(errors).toEqual([]);
  }, 120_000);

  it("in mission 2's week, on the day of the raid on Erquy, she is the Pelican, and three passages stand side by side", async () => {
    const day = raidOptionsFor(landingEnded(careerAtService("James Darrow"), "landed", 3));
    const { end, page, sheet, shot, choices } = await below(createSession(raidLevel(1, day), { scenario: "raid", seed: 1, autoPause: false }));
    await page.click('#chart-tools button[data-tool="passage"]');
    expect((await choices())[0]).toBe("Pelican");
    await shot("week-1-close");
    await sheet("jersey");
    const from = { lat: 48.7, lon: -2.49 };
    for (const way of [[GOREY], [{ lat: 48.97, lon: -2.35 }, GOREY], [{ lat: 48.9, lon: -2.95 }]]) { await clickAt(page, from); for (const p of way) await clickAt(page, p); await page.keyboard.press("Enter"); }
    for (const id of ["1", "2", "3"]) await page.click(`#chart-passages [data-passage="${id}"] input[type="checkbox"]`);
    await shot("week-2-three");
    expect(await panel(page)).not.toMatch(/Albatross/); expect(await panel(page)).toContain("To Gorey (2)");
    await end(); expect(errors).toEqual([]);
  }, 120_000);
});
