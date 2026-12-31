/**
 * The pilot's channel begun at the chart, in the browser (docs/design/the-pilots-channel.md, "Begun at the chart", B2 and B3): the orders laid over the
 * chart, the entry, the line and the pool worked out with the page's tools, and sail made, with the terminal never touched. Slow; skipped unless
 * DECK_E2E=1 (./scripts/test.sh deck).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { onTheLine, PILOTS_ENTRY, PILOTS_MARKS, PILOTS_POOL } from "../../src/coast/pilots-bay.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { orderedPlace } from "../../src/orders/level-orders.ts";
import { advance, pause } from "../../src/time/controller.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

const SLOW = /view=new/.test(VIEW) ? 5000 : 1000;
type Pt = { x: number; y: number };
type C = { __deck: { chartAt(at: { lat: number; lon: number }): { px: number; py: number } | null; chartStation(): { deg: number; on: boolean } | null; chartLegs: number } };

describe.skipIf(!RUN)("the way in worked out on the chart before she sails", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  const until = async (so: () => boolean) => { for (let i = 0; i < 150 && !so(); i++) await page.waitForTimeout(SLOW / 10); expect(so()).toBe(true); };
  const world = () => session.clock.world;
  const shown = (id: string) => page.evaluate((i) => !(document.querySelector(i) as HTMLElement).hidden, id);
  const step = (id: string) => page.evaluate((i) => document.querySelector(`#chart-orders .plan li[data-step="${i}"]`)?.className, id);
  const readout = () => page.evaluate(() => document.querySelector("#chart-readout")!.textContent);
  const tool = (t: string) => page.click(`#chart-tools button[data-tool="${t}"]`);
  const at = async (p: Pt) => { const q = await page.evaluate((ll) => { const b = document.querySelector("#chart")!.getBoundingClientRect(), s = (window as unknown as C).__deck.chartAt(ll)!; return { x: b.x + s.px, y: b.y + s.py }; }, toLatLon(world().origin, p)); return q; };
  const mark = (id: string) => PILOTS_MARKS.find((m) => m.id === id)!;
  const drag = async (a: Pt, b: Pt) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); for (const k of [0.3, 0.7, 1]) await page.mouse.move(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); };
  const outFrom = (m: Pt, bearing: number, far: number): Pt => ({ x: m.x + far * Math.sin(bearing * Math.PI / 180), y: m.y + far * Math.cos(bearing * Math.PI / 180) });
  const near = (id: string, p: Pt, m: number) => { const q = orderedPlace(world(), id)!; expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeLessThan(m); };

  beforeAll(async () => {
    session = createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    pause(session.clock);
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
  }, 60 * SLOW);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("opens at the chart with his orders laid over it, the clock standing", async () => {
    await page.waitForSelector("#brief:not([hidden])", { timeout: 40 * SLOW });
    expect(await shown("#chart")).toBe(true);
    expect(await page.evaluate(() => document.querySelector("#brief")!.textContent)).toMatch(/required and directed.*at your peril/s);
    await shot("p0-the-orders");
    await page.click('#brief button:text-is("Turn over")');
    expect(await page.evaluate(() => document.querySelector("#brief")!.textContent)).toMatch(/down in your cabin.*for the soldiers' sake.*lone tree.*you are at the entry.*64 degrees/s);
    await shot("p0b-the-notes");
    await page.click('#brief button:text-is("To the chart")');
    expect(await page.evaluate(() => document.querySelector("#conn")!.textContent)).toBe("in your cabin");
    await page.keyboard.press("Escape"); // he is not on deck till he goes there
    expect(await shown("#chart")).toBe(true);
    expect(await shown("#brief")).toBe(false);
    for (const s of ["entry", "line", "pool"]) expect(await step(s)).toBe("not-begun");
    await shot("p1-the-chart");
    expect(world().t).toBe(pilotsLevel(1).t);
  }, 90 * SLOW);

  it("marks the entry where the two bearings cross", async () => {
    await page.click('#chart-tools button[data-action="fit"]');
    await page.waitForTimeout(500);
    await tool("rule");
    for (const [id, back] of [["tree", 45], ["spire", 320.6]] as const) { await drag(await at(mark(id)), await at(outFrom(mark(id), back, 3900))); await page.mouse.up(); }
    const e = await at(PILOTS_ENTRY);
    await page.mouse.move(e.x, e.y); await page.mouse.down(); await page.mouse.up();
    await page.waitForSelector("#chart-name:not([hidden])");
    await page.click('#chart-name button:text-is("the entry")');
    await until(() => !!orderedPlace(world(), "entry"));
    near("entry", PILOTS_ENTRY, 130);
    await page.waitForTimeout(500);
    expect(await step("entry")).toBe("done");
  }, 60 * SLOW);

  it("rules the line in from the mill, laid over the white rock", async () => {
    await tool("rule");
    const a = await at(mark("mill")), b = await at(onTheLine(-2500));
    await drag(a, { x: b.x + 5, y: b.y });
    expect(await readout()).toMatch(/Laid over the white rock/);
    await shot("p2-the-line");
    await page.mouse.up();
    await page.waitForTimeout(500);
    expect(await step("line")).toBe("done");
  }, 60 * SLOW);

  it("finds the pool with the station pointer set to sixty-four, where the line has that angle", async () => {
    await tool("station");
    for (const id of ["spire", "mill"]) { const p = await at(mark(id)); await page.mouse.click(p.x, p.y); }
    const bar = await at(onTheLine(-1475));
    await page.mouse.move(bar.x, bar.y); await page.waitForTimeout(300);
    expect(await readout()).toMatch(/^The ruined spire 3[3-6](\.\d)?° from the/);
    await page.fill("#station-angle input", "64");
    const p = await at(PILOTS_POOL);
    await page.mouse.move(p.x - 20, p.y + 10); await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as C).__deck.chartStation())).toMatchObject({ on: true });
    expect(await readout()).toMatch(/64° from.*Where your line meets it/s);
    await shot("p3-the-pool");
    await page.mouse.down(); await page.mouse.up();
    await page.waitForSelector("#chart-name:not([hidden])");
    await page.click('#chart-name button:text-is("the pool")');
    await until(() => !!orderedPlace(world(), "pool"));
    near("pool", PILOTS_POOL, 45);
    await page.waitForTimeout(500);
    expect(await step("pool")).toBe("done");
    expect(session.clock.paused).toBe(true);
    await shot("p4-all-marked");
  }, 60 * SLOW);

  it("sails at his word, and the chart goes down", async () => {
    await page.click('#chart-orders button[data-plan="sail"]');
    await until(() => !session.clock.paused);
    advance(session.clock, 2); // the terminal's own loop runs the clock, and there is none here
    await until(() => !world().channel!.planning);
    await page.waitForFunction(() => (document.querySelector("#below") as HTMLElement).hidden, undefined, { timeout: 15 * SLOW });
    // The box of words is another size on deck than at the chart, and its lines wrap anew: the last of them is still in sight.
    expect(await page.evaluate(() => { const b = document.querySelector("#words")!; return b.scrollHeight - b.scrollTop - b.clientHeight; })).toBeLessThanOrEqual(1);
    await shot("p5-under-sail");
    expect(errors).toEqual([]);
  }, 60 * SLOW);
});
