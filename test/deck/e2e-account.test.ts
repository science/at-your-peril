/**
 * Her place by the master's reckoning on the chart as she runs on, in the browser (src/present/by-account.ts; the user's UAT, 2026-12-28). Slow;
 * skipped unless DECK_E2E=1 (./scripts/test.sh deck).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { fixByMarks } from "../../src/orders/departure.ts";
import { ours } from "../../src/orders/world.ts";
import { advance, pause, resume } from "../../src/time/controller.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type Page } from "./e2e-support.ts";

type D = { __deck: { chartAccount(): { lat: number; lon: number; doubt: number } | null } };

describe.skipIf(!RUN)("her place by account on the chart", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  const account = () => page.evaluate(() => (window as unknown as D).__deck.chartAccount());
  const until = async (so: () => Promise<boolean>) => { for (let i = 0; i < 100 && !(await so()); i++) await page.waitForTimeout(100); expect(await so()).toBe(true); };

  beforeAll(async () => {
    session = createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    pause(session.clock);
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForSelector("#brief:not([hidden])", { timeout: 40000 });
    await page.keyboard.press("Escape");
  }, 90000);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("runs on from the last place pencilled, goes when she is fixed, and comes again when she is out of the fix's circle", async () => {
    const run = (s: number) => { resume(session.clock); advance(session.clock, s); pause(session.clock); };
    const open = () => page.evaluate(() => !(document.querySelector("#below") as HTMLElement).hidden && !(document.querySelector("#chart") as HTMLElement).hidden);
    const chart = async () => { if (!(await open())) await page.keyboard.press("Alt+KeyC"); await until(open); };
    run(840);
    await page.waitForFunction(() => (document.querySelector("#below") as HTMLElement).hidden); // the clock running, he is on deck
    await page.waitForTimeout(500);
    await chart();
    await page.click('#chart-tools button[data-action="fit"]');
    await until(async () => !!(await account()));
    const first = (await account())!;
    await shot("a1-by-account");
    run(240);
    await until(async () => (await account())!.lat > first.lat);
    const w = session.clock.world, me = ours(w).ship;
    fixByMarks(w, { x: me.x, y: me.y });
    run(1);
    await until(async () => !(await account()));
    await shot("a2-fixed");
    run(300);
    await until(async () => !!(await account()));
    await shot("a3-out-of-the-circle");
    expect(errors).toEqual([]);
  }, 90000);
});
