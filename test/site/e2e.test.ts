/**
 * The public site as a stranger meets it (docs/design/the-public-site.md, "Tried"): the built site served from a folder of a plain host, or the live one, and nothing else behind it.
 *   ./scripts/test.sh site                          the site built and played in Chromium
 *   SITE_BROWSER=firefox ./scripts/test.sh site     or in another (npx playwright install firefox webkit, once)
 *   SITE_URL=https://science.github.io/at-your-peril/ ./scripts/test.sh site     the one that is up
 */
import { readFileSync } from "node:fs";
import { chromium, firefox, webkit, type Browser, type BrowserContext, type Frame, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serveSite } from "./serve.ts";

const RUN = process.env.SITE_E2E === "1";
const WHICH = process.env.SITE_BROWSER ?? "chromium";
const LONG = { timeout: 90_000 };

describe.skipIf(!RUN)("the public site as a stranger meets it", () => {
  let browser: Browser, url = process.env.SITE_URL ?? "", close = async (): Promise<void> => {};
  const errors: string[] = [], strangers: string[] = [];
  beforeAll(async () => {
    if (!url) ({ url, close } = await serveSite());
    browser = await { chromium, firefox, webkit }[WHICH as "chromium"].launch();
  }, 60_000);
  afterAll(async () => { await browser?.close(); await close(); });

  const visitor = (): Promise<BrowserContext> => browser.newContext({ viewport: { width: 1280, height: 760 }, acceptDownloads: true });
  async function open(at: BrowserContext, path = "play/?view=old"): Promise<Page> {
    const page = await at.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    page.on("request", (r) => { if (/^http/.test(r.url()) && !r.url().startsWith(url)) strangers.push(r.url()); });
    await page.goto(url + path);
    return page;
  }
  const up = async (page: Page): Promise<Frame> => {
    await page.waitForFunction(() => (document.querySelector("#waiting") as HTMLElement).hidden, undefined, LONG);
    return page.frames().find((f) => f !== page.mainFrame())!;
  };
  const words = (f: Frame): Promise<string> => f.locator("#words").innerText();
  const says = async (f: Frame, what: RegExp): Promise<void> => { await expect.poll(() => words(f), { timeout: 60_000 }).toMatch(what); };
  const type = async (f: Frame, line: string): Promise<void> => { await f.locator("#cmd-input").fill(line); await f.locator("#cmd-input").press("Enter"); };
  /** How many he has ruled on the chart. */
  const lines = (f: Frame): Promise<number> => f.evaluate(() => (window as unknown as { __deck: { chartLegs: number } }).__deck.chartLegs);
  const clock = async (f: Frame): Promise<string> => (await f.locator("#time").innerText()).match(/\d+:\d\d(:\d\d)?/)?.[0] ?? "";

  it("from the way in, by Play, to the game's menu; and the credits have every notice", async () => {
    const at = await visitor(), page = await open(at, "");
    expect(await page.locator("h1").innerText()).toBe("At Your Peril");
    await page.locator(".play").click();
    const f = await up(page);
    await f.locator("#paper").getByText("Take command").first().waitFor(LONG);
    await page.goto(`${url}credits/`);
    const said = await page.locator("main").evaluate((e) => e.textContent ?? "");
    for (const w of ["GNU General Public License, version 3 or later", "github.com/science/at-your-peril", "Attribution-ShareAlike 4.0", "EMODnet Bathymetry Consortium (2024)", "Licence Ouverte 2.0", "Ifremer", "At Your Peril uses Unreal® Engine", "Epic Games, Inc. All rights reserved", "AI tools", "three.js authors", "Colin McDonnell", "David Hoskins", "Hershey", "SIL OPEN FONT LICENSE", "Environment Agency", "Sun Microsystems", "Arm Limited"]) expect(said, w).toContain(w);
    await at.close();
  });

  it("a day at sea is there again when the page is loaded again; it goes out to a file, and back into a browser that has never seen it", async () => {
    const at = await visitor(), page = await open(at, "play/?view=old&level=out-and-back"), f = await up(page);
    await says(f, /clock starts with your first order/i);
    await type(f, "steer north west"); await says(f, /> steer north west\s+Master: /);
    await type(f, "wait 5"); await says(f, /> wait 5/);
    // A line ruled on the chart with the page's own tool, which is no order and is in no log.
    await type(f, "resume"); await type(f, "go below"); // some seconds' walk
    const sheet = f.locator("#chart"); await sheet.waitFor();
    const box = (await sheet.boundingBox())!, [x, y] = [box.x + box.width * 0.3, box.y + box.height * 0.5];
    await page.keyboard.down("Shift"); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y + 50, { steps: 5 }); await page.mouse.move(x + 160, y + 90, { steps: 5 }); await page.mouse.up(); await page.keyboard.up("Shift");
    await expect.poll(() => lines(f)).toBe(1);
    await expect.poll(() => clock(f), { timeout: 30_000 }).not.toBe("");
    await type(f, "pause"); await page.waitForTimeout(1500);
    const then = await clock(f);
    await page.reload();
    const again = await up(page);
    await says(again, /where you left her/); await says(again, /> steer north west/);
    await expect.poll(() => clock(again)).toBe(then);
    await expect.poll(() => lines(again)).toBe(1);

    await page.locator("#saves").click();
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save to a file" }).click()]);
    const saved = readFileSync(await file.path());
    const other = await visitor(), there = await open(other); await up(there);
    await there.locator("#saves").click();
    await there.locator('input[type="file"]').setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
    await there.getByText("That file is not a save of this game.").waitFor();
    await there.locator('input[type="file"]').setInputFiles({ name: "save.json", mimeType: "application/json", buffer: saved });
    await there.getByRole("button", { name: "Put it back" }).click();
    await there.waitForEvent("load");
    const g = await up(there);
    await says(g, /where you left her/);
    await expect.poll(() => clock(g)).toBe(then);
    await expect.poll(() => lines(g)).toBe(1);
    await other.close(); await at.close();
  });

  it("a new career puts the old one by, and both are there when the page is loaded again", async () => {
    const at = await visitor(), page = await open(at), f = await up(page);
    const press = (g: Frame, what: string) => g.locator("#paper").getByRole("button", { name: what }).click(LONG);
    const named = async (g: Frame, name: string): Promise<void> => {
      await g.locator("#paper").getByText("How were you born").waitFor(LONG);
      await press(g, "A parson's son");
      await g.locator("#paper form input").fill(name); await press(g, "That is my name");
      await g.locator("#paper h3").getByText(/the commission/i).waitFor(LONG);
      await page.waitForTimeout(800); // written a few times a second (keep.ts)
    };
    await press(f, "Read your commission"); await named(f, "Jack Hazard");
    await page.reload(); const g = await up(page);
    await press(g, "Begin a new career"); await g.locator("#paper").getByText("You are Jack Hazard").waitFor(LONG);
    await press(g, "Begin a new career"); await named(g, "Edward Marlow");
    await page.reload(); const h = await up(page);
    await press(h, "Careers put by"); await press(h, "Jack Hazard, commander");
    await h.locator("#paper h3").getByText(/the commission/i).waitFor(LONG); await page.waitForTimeout(800);
    await page.reload(); const k = await up(page);
    await press(k, "Careers put by"); await k.locator("#paper").getByText("Edward Marlow, commander").waitFor(LONG);
    await at.close();
  });

  it("one game is open at a time, and may be taken up in another tab", async () => {
    const at = await visitor(), one = await open(at); await up(one);
    const two = await open(at);
    await two.getByText("The game is open already").waitFor(LONG);
    await two.getByRole("button", { name: "Play here" }).click();
    await up(two);
    await one.getByText("The game has been taken up in another tab").waitFor(LONG);
    await at.close();
  });

  it("the record of his game is his to save, and he is told what is in it", async () => {
    const at = await visitor(), page = await open(at, "play/?view=old&level=out-and-back"), f = await up(page);
    await says(f, /clock starts/i);
    await type(f, "steer north west"); await says(f, /> steer north west/); await page.waitForTimeout(800);
    await page.locator("#give").click();
    await expect.poll(() => page.locator("#paper").innerText()).toMatch(/Nothing is sent unless you send it/);
    await page.getByText("What is in it").click();
    await expect.poll(() => page.locator("#paper pre").innerText()).toMatch(/steer north west/);
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save the record to a file" }).click()]);
    expect(readFileSync(await file.path(), "utf8")).toMatch(/"line":"steer north west"/);
    await at.close();
  });

  it("a page of the game's opened by itself goes to the one that has a game behind it", async () => {
    const at = await visitor(), page = await open(at, "scene/week.html");
    await page.waitForURL(`${url}play/`, LONG);
    await at.close();
  });

  it("nothing went wrong in the browser, and nothing was asked of anybody else", () => { expect(errors).toEqual([]); expect(strangers).toEqual([]); });
});
