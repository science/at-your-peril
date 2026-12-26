/**
 * The new view (docs/design/the-naval-view.md) opened in a browser against a real game: that it starts, draws, takes an order and shows no
 * error, with the glass up and down. Not how it looks: that is judged by eye. Skipped unless DECK_E2E=1; ./scripts/test.sh deck builds the page and runs it.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Browser, Page } from "playwright";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { ours } from "../../src/orders/world.ts";
import { launchBrowser, PROCESSOR_DRAWS } from "../support/browser.ts";

const PAGE = join(import.meta.dirname, "../../tools/deck/dist");

describe.skipIf(process.env.DECK_E2E !== "1")("the new view in the browser", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session; const errors: string[] = [];
  const renders = () => page.evaluate("window.__deck.renders") as Promise<number>;

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    session = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: false }); execute(session, "wait 2");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 5 });
    // Drawn by the processor unless DECK_GPU=1, as on a machine with no card: slow, and so small.
    browser = await launchBrowser<Browser>();
    page = await browser.newPage({ viewport: { width: 480, height: 300 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(`${m.text()} ${m.location().url}`); });
    await page.goto(`${server.url}deck/?view=new&fine=plain`);
    await page.waitForFunction("window.__deck && window.__deck.connected && window.__deck.framesIn > 0 && window.__deck.renders > 2", undefined, { timeout: 120_000 });
  }, 150_000);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("is the new view, and draws something: neither one flat colour nor black", async () => {
    // Its first picture took 27 to 31 s of a busy machine's processor (load 21, 2026-12-22): Playwright's own 30 s is no measure of anything here.
    const shot = (await page.screenshot({ type: "png", timeout: 150_000 })).toString("base64");
    const seen = await page.evaluate(`(async () => { const i = new Image(); i.src = "data:image/png;base64,${shot}"; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, kinds = new Set(); let sum = 0; for (let k = 0; k < d.length; k += 4 * 37) { sum += d[k] + d[k + 1] + d[k + 2]; kinds.add((d[k] >> 4) * 256 + (d[k + 1] >> 4) * 16 + (d[k + 2] >> 4)); } return { mean: sum / (d.length / 148) / 3, kinds: kinds.size }; })()`) as { mean: number; kinds: number };
    expect(seen.kinds).toBeGreaterThan(40); expect(seen.mean).toBeGreaterThan(30); expect(seen.mean).toBeLessThan(235);
  }, 180_000);
  it("takes an order typed in the order line", async () => {
    await page.fill("#cmd-input", "make for number one"); await page.press("#cmd-input", "Enter");
    await page.waitForFunction("/make for number one/.test(document.querySelector('#words').textContent)", undefined, { timeout: 30_000 });
    expect(ours(session.clock.world).order?.spec.kind).toBe("make-for");
  }, 60_000);
  it("goes on drawing with the glass up, and astern, with no error", async () => {
    for (const look of ["{ glass: true, yaw: 20 }", "{ glass: false, yaw: 180 }"]) {
      const was = await renders(); await page.evaluate(`Object.assign(window.__deck.look, ${look})`);
      await page.waitForFunction(`window.__deck.renders > ${was + 2}`, undefined, { timeout: 60_000 });
    }
    expect(errors).toEqual([]);
  }, 150_000);
});

describe.skipIf(process.env.DECK_E2E !== "1")("which view the deck's plain address opens (T201)", () => {
  let browser: Browser, server: VizServer;
  beforeAll(async () => {
    const session = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: false }); execute(session, "wait 2");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 5 });
    browser = await launchBrowser<Browser>();
  }, 60_000);
  afterAll(async () => { await browser?.close(); await server?.close(); });
  // A page left open goes on drawing, and the next test waits behind it: closed whether the test passed or not.
  afterEach(async () => { for (const c of browser?.contexts() ?? []) await c.close(); });
  /** The page opened at an address, after `before` has been done to the browser's own drawing; and what it says of the view. */
  async function open(search: string, before?: string, by: Browser = browser): Promise<{ page: Page; note: string | null; new: boolean }> {
    // Very small: the plain address draws at the full quality, and here by the processor.
    const page = await by.newPage({ viewport: { width: 128, height: 80 }, deviceScaleFactor: 1 });
    if (before) await page.addInitScript(before);
    await page.goto(`${server.url}deck/${search}`, { waitUntil: "commit" });
    await page.waitForFunction("window.__deck && window.__deck.connected && window.__deck.renders > 0", undefined, { timeout: 140_000 });
    return { page, note: await page.isVisible("#view-note") ? await page.textContent("#view-why") : null, new: await page.evaluate("!!window.__deck.fine") as boolean };
  }
  /** The card gives this name for itself. */
  const named = (name: string) => `{ const was = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (p) { return p === 0x9246 ? ${JSON.stringify(name)} : was.call(this, p); }; }`;

  it("is the older one where the processor draws, and says so until the player closes it", async () => {
    // It is about the processor, and so has the processor's words whatever DECK_GPU says.
    const own = await launchBrowser<Browser>(PROCESSOR_DRAWS);
    try {
      const o = await open("", undefined, own); expect(o.new).toBe(false); expect(o.note).toMatch(/older view.*no graphics card/);
      await o.page.evaluate("document.querySelector('#view-close').click()"); expect(await o.page.isVisible("#view-note")).toBe(false);
    } finally { await own.close(); }
  }, 150_000);
  it("is the older one when asked for, with nothing said", async () => {
    const o = await open("?view=old"); expect(o.new).toBe(false); expect(o.note).toBeNull();
  }, 150_000);
  it("goes over to the older one by itself, saying why, if the new one's shaders are not taken", async () => {
    // A driver that refuses every shader with the sea's or the sky's own words in it: any of the new view's.
    const refuse = `{ const p = WebGL2RenderingContext.prototype, was = p.shaderSource; if (/view=new/.test(location.search)) p.shaderSource = function (s, src) { return was.call(this, s, src.replace("void main()", "void main(broken)")); }; }`;
    const a = await open("?view=new", refuse); expect(a.new).toBe(false); expect(a.note).toMatch(/graphics driver/); expect(a.page.url()).toMatch(/view=old&because=shader/);
  }, 200_000);
  it("says that neither can be drawn where there is no WebGL 2", async () => {
    const page = await browser.newPage(); await page.addInitScript(`{ const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : was.call(this, k, ...a); }; }`);
    await page.goto(`${server.url}deck/`); await page.waitForSelector("#view-note:not([hidden])", { timeout: 30_000 });
    expect(await page.textContent("#view-why")).toMatch(/WebGL 2.*terminal/); await page.close();
  }, 60_000);
  // Last, and in a browser of its own: at the full quality the processor takes minutes to begin the view, and nothing else is drawn meanwhile. So only
  // what the page says it is opening is waited for; that the view draws is the tests' above.
  it("is the new one where there is a graphics card, with nothing said of it", async () => {
    const own = await launchBrowser<Browser>();
    try {
      const page = await own.newPage({ viewport: { width: 128, height: 80 }, deviceScaleFactor: 1 }); await page.addInitScript(named("NVIDIA GeForce RTX 3060"));
      const said = page.waitForEvent("console", { predicate: (m) => m.text().startsWith("The deck:"), timeout: 60_000 });
      await page.goto(`${server.url}deck/`, { waitUntil: "commit" }); expect((await said).text()).toBe("The deck: the new view.");
    } finally { await own.close(); }
  }, 100_000);
});
