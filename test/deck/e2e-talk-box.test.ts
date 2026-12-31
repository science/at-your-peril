/**
 * The talk in a scene of paintings (tools/scene/src/lightbox; the user, 2026-12-30): what may be answered has a box of its own at the foot, as large from the first word as it will need to be, and what is
 * said unrolls upwards above it. So a click that hurries the talk along can never fall on an answer. Skipped unless DECK_E2E=1 (./scripts/test.sh deck e2e-talk-box).
 */
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eveningServer } from "../../src/cli/evening.ts";
import { launchBrowser } from "../support/browser.ts";
import { RUN, type Browser, type Page } from "./e2e-support.ts";

/** How the column stands: the box, what is offered in it, and the last thing told. */
const stands = () => {
  const r = (e: Element) => { const { top, bottom, height } = e.getBoundingClientRect(); return { top, bottom, height }; }, box = document.querySelector("#answers"), lines = document.querySelector("#lines")!, last = lines.lastElementChild;
  return { box: box && r(box), lines: r(lines), last: last && r(last), told: lines.children.length, text: lines.textContent!, scrolls: lines.scrollHeight > lines.clientHeight + 1,
    atFoot: lines.scrollHeight - lines.scrollTop - lines.clientHeight < 3, offered: [...document.querySelectorAll("#choices button.pick, #on:not([hidden])")].map(r), size: getComputedStyle(document.querySelector("#words")!).fontSize, high: innerHeight };
};
type Stands = ReturnType<typeof stands>;

describe.skipIf(!RUN)("the box for his answers, in a scene of paintings", () => {
  const server = eveningServer(undefined, null); let browser: Browser, base = "";
  beforeAll(async () => { await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok)); base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`; browser = (await launchBrowser()) as unknown as Browser; }, 60_000);
  afterAll(async () => { await browser?.close(); server.close(); });
  async function open(book: string, size = { width: 1280, height: 720 }): Promise<Page> {
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 });
    await page.goto(`${base}scene.html?book=${book}`); await page.waitForSelector("#begin:not([disabled])", { timeout: 30_000 }); await page.click("#begin"); await page.waitForTimeout(150);
    return page;
  }
  /** Hurried along by clicks upon what is being said, close above the box, till something is offered: how the column stood at each. */
  async function hurried(page: Page): Promise<Stands[]> {
    const all: Stands[] = [];
    for (let i = 0; i < 60; i++) {
      const s = await page.evaluate(stands); all.push(s); if (s.offered.length) return all;
      await page.mouse.click(1080, s.box!.top - 14); await page.waitForTimeout(40);
    }
    throw new Error("nothing was ever offered");
  }

  for (const [book, size] of [["passengers", { width: 1280, height: 720 }], ["castle", { width: 1920, height: 1080 }]] as const) it(`stays where it is and as large as it is while the talk is told, the whole scene through: ${book}`, async () => {
    const page = await open(book, size); let moments = 0;
    for (; moments < 40; moments++) {
      const all = await hurried(page), end = all.at(-1)!;
      for (const s of all) { expect(Math.abs(s.box!.top - end.box!.top), `moment ${moments}`).toBeLessThan(1); expect(s.box!.bottom).toBeLessThanOrEqual(s.high); expect(s.size).toBe(end.size); expect(s.lines.bottom).toBeLessThanOrEqual(s.box!.top + 0.5); }
      for (const o of end.offered) { expect(o.top).toBeGreaterThanOrEqual(end.box!.top - 0.5); expect(o.bottom).toBeLessThanOrEqual(end.box!.bottom + 0.5); }
      // The last thing told stands close above the box, and is all in sight.
      expect(end.atFoot).toBe(true); expect(end.box!.top - end.last!.bottom).toBeLessThan(40);
      if (await page.evaluate(() => !(document.querySelector("#on") as HTMLElement).hidden)) break;
      // The last of them: it goes on, in every scene.
      const n = end.offered.length; await page.keyboard.press(String(n)); await page.waitForTimeout(60);
    }
    expect(moments).toBeGreaterThan(3);
    // Everything that was said can be read again by going up.
    const s = await page.evaluate(stands); expect(s.scrolls).toBe(true); expect(s.told).toBeGreaterThan(20);
    await page.evaluate(() => { document.querySelector("#lines")!.scrollTop = 0; }); await page.waitForTimeout(60); expect((await page.evaluate(stands)).atFoot).toBe(false);
  }, 240_000);

  it("does not take a click that was on its way when an answer came up under it, and takes the next", async () => {
    const page = await open("passengers"), all = await hurried(page), b = all.at(-1)!.offered[0]!, told = all.at(-1)!.told, y = (b.top + b.bottom) / 2;
    await page.evaluate(() => { (document.querySelector("#choices") as HTMLElement).replaceChildren(); });
    await page.evaluate(() => { (window as unknown as { scene: { offer(): void } }).scene.offer(); }); await page.mouse.click(1080, y); expect((await page.evaluate(stands)).told).toBe(told);
    await page.waitForTimeout(450); await page.mouse.click(1080, y); await page.waitForTimeout(100); expect((await page.evaluate(stands)).told).toBeGreaterThan(told);
  }, 60_000);

  it("goes on by a click or a key and not by itself, unless he ticks Autoplay, which is kept for the next scene (the user, 2026-12-31)", async () => {
    const page = await open("passengers"), told = async () => (await page.evaluate(stands)).told, held = () => page.evaluate(() => document.querySelector("#lines")!.classList.contains("held"));
    expect(await told()).toBe(1); expect(await held()).toBe(true); await page.waitForTimeout(16_000); expect(await told()).toBe(1);
    await page.keyboard.press("Enter"); await page.waitForTimeout(60); expect(await told()).toBe(2); await page.mouse.click(300, 400); await page.waitForTimeout(60); expect(await told()).toBe(3);
    await page.click("#autoplay"); expect(await held()).toBe(false); await page.waitForTimeout(9000); expect(await told()).toBeGreaterThan(3);
    // Unticked in the middle of a line, that line stands.
    await page.click("#autoplay"); const now = await told(); expect(await held()).toBe(true); await page.waitForTimeout(9000); expect(await told()).toBe(now); await page.click("#autoplay");
    await page.goto(`${base}scene.html?book=castle`); await page.waitForSelector("#begin:not([disabled])", { timeout: 30_000 }); expect(await page.evaluate(() => (document.querySelector("#autoplay") as HTMLInputElement).checked)).toBe(true);
  }, 90_000);

  it("takes no notice of a click in it before there is anything to choose", async () => {
    const page = await open("passengers"), was = await page.evaluate(stands); expect(was.offered).toEqual([]);
    for (let i = 0; i < 4; i++) await page.mouse.click(1080, (was.box!.top + was.box!.bottom) / 2);
    const now = await page.evaluate(stands); expect(now.offered).toEqual([]); expect(now.told).toBe(was.told);
  }, 60_000);
});
