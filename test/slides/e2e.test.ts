/** The slideshow's page in Chromium, on its own server. Skipped unless SLIDES_E2E=1; the page must be built first, and its pictures made ready. */
import type { AddressInfo } from "node:net";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { standIn } from "../../tools/slides/stand-in.ts";

describe.skipIf(process.env.SLIDES_E2E !== "1")("the letter by the keys alone", () => {
  let browser: Browser, page: Page, server: ReturnType<typeof standIn>;
  const text = () => page.evaluate(() => (window as any).slides.sheet?.text as string | undefined);
  const matter = () => page.evaluate(() => { const f = (window as any).slides.frame; return { beat: f.beat, choices: f.choices as string[], question: f.question }; });
  const offered = () => page.waitForFunction(() => !(window as any).slides?.busy && !(window as any).slides?.writing && document.querySelector("#mine ol"), undefined, { timeout: 20000 });
  const words = () => page.evaluate(() => document.getElementById("words")!.innerText);
  /** The page forgives a key struck twice: a player who has read what he chose is slower than that. */
  const pause = () => page.waitForTimeout(800);
  const address = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  /** A place in the picture, by its parts, as a place in the window. */
  const at = async (x: number, y: number) => { const b = await page.evaluate(() => (window as any).slides.stage.box()); return [b.x + x * b.w, b.y + y * b.h] as const; };
  beforeAll(async () => {
    server = standIn();
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`${address()}?day=costly&quick`);
    for (const what of ["Begin", "Sit down"]) { await page.getByText(what).waitFor(); await page.keyboard.press("Enter"); }
    await page.getByText("Take up the pen").waitFor();
  }, 60_000);
  afterAll(async () => { await browser?.close(); server?.close(); });

  it("reads him the thing he points at, and not its neighbour, and puts the words away when he points at nothing", async () => {
    const was = await words();
    await page.mouse.click(...await at(0.925, 0.7));
    expect(await words()).toMatch(/colours|ensign/i);
    expect(await words()).not.toBe(was);
    await page.mouse.click(...await at(0.52, 0.83));
    expect(await words()).toBe(was);
  });
  it("takes up the pen at Enter, as it says, when he has been looking at the log", async () => {
    await page.mouse.click(...await at(0.9, 0.9));
    expect(await words()).toMatch(/Take up the pen/);
    await page.keyboard.press("Enter");
    await offered();
  });
  it("puts a wording on the paper by its number, and never the number, though it is struck twice", async () => {
    for (const n of [1, 2, 3]) {
      const { choices } = await matter();
      await page.keyboard.press(String(n)); await page.keyboard.press(String(n));
      expect(await text()).toBe(choices[n - 1]);
      await page.keyboard.press("Escape");
      await offered();
    }
  });
  it("keeps what he wrote when he goes back to look at the wordings, and when he tries one of them", async () => {
    await page.keyboard.press("Enter");
    await page.keyboard.press("Control+a"); await page.keyboard.type("We went straight at her, and it was my doing.");
    await page.keyboard.press("Escape"); await offered();
    expect(await text()).toBe("We went straight at her, and it was my doing.");
    await page.keyboard.press("2"); await pause();
    expect(await text()).toBe((await matter()).choices[1]);
    await page.keyboard.press("Escape"); await offered();
    await page.getByText("Go back to “We went").click();
    expect(await text()).toBe("We went straight at her, and it was my doing.");
    await page.keyboard.type(" All of it."); await page.keyboard.press("Control+z");
    expect(await text()).toBe("We went straight at her, and it was my doing. All of");
  });
  it("says so when the sheet will take no more, and loses nothing that was on it", async () => {
    for (let i = 0; i < 12; i++) await page.keyboard.insertText(" and she would not strike though we lay so near her that the wads came aboard");
    const full = await text();
    expect(await words()).toMatch(/will take no more/);
    await page.keyboard.type("xyz");
    expect(await text()).toBe(full);
    expect(await words()).toMatch(/will take no more/);
  });
  it("puts the pen where he presses on the paper, when he has gone back to the wordings", async () => {
    await page.keyboard.press("Escape"); await offered();
    const caret = await page.evaluate(() => (window as any).slides.sheet.open.spot(0)), ratio = await page.evaluate(() => { const c = (window as any).slides.stage.papers.ink; return c.height / c.width; });
    const { onto, unitToQuad } = await import("../../tools/slides/src/quad.ts"), { PICTURES } = await import("../../tools/slides/src/pictures.ts");
    await page.mouse.click(...await at(...onto(unitToQuad(PICTURES["cabin-paper"]!.sheet!), caret.x, (caret.y - 0.008) / ratio)));
    expect(await page.evaluate(() => { const o = (window as any).slides.sheet.open; return [o.active, o.field.selectionStart]; })).toEqual([true, 0]);
  });
  it("takes figures once he is writing", async () => {
    await page.keyboard.press("Control+a"); await page.keyboard.type("She had 12 guns, 3 of them struck");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => (window as any).slides.frame.sheet.some((p: { words: string }) => /12 guns/.test(p.words)));
  });
  it("sends a wording left as it was by its number, with nothing of his own", async () => {
    await offered();
    const { choices } = await matter();
    await page.keyboard.press("2"); await pause(); await page.keyboard.press("Enter");
    await page.waitForFunction((w) => (window as any).slides.frame.sheet.some((p: { words: string }) => p.words === w), choices[1]);
  });
  it("offers nothing of his own in the inn when there is nobody to read it, and says so before the talk", async () => {
    await page.goto(`${address()}?talk=named&quick`);
    await page.getByText("Begin").waitFor();
    expect(await page.evaluate(() => document.getElementById("title")!.innerText)).toMatch(/nobody here to read/);
    await page.keyboard.press("Enter"); await offered();
    expect(await words()).not.toMatch(/own words|Jev/);
  });
  it("does not go by what he has not seen when Enter is struck twice, and hurries what is coming when it is struck once", async () => {
    const slow = await browser.newPage({ viewport: { width: 640, height: 360 } });
    await slow.goto(`${address()}?day=clean`);
    const beat = () => slow.evaluate(() => (window as any).slides.frame.beat as string);
    await slow.getByText("Begin").waitFor(); await slow.waitForTimeout(1000);
    await slow.keyboard.press("Enter"); await slow.keyboard.press("Enter"); await slow.keyboard.press("Enter");
    const from = Date.now();
    await slow.getByText("Sit down").waitFor(); await slow.keyboard.press("Enter"); await slow.keyboard.press("Enter");
    expect(await beat()).toBe("below");
    expect(Date.now() - from).toBeLessThan(6000);
    await slow.waitForTimeout(1100); await slow.keyboard.press("Enter");
    await slow.waitForFunction(() => (window as any).slides.frame.beat === "about");
    await slow.close();
  });
  it("plays to the end with the pictures held still, for a player who has asked for less motion", async () => {
    const still = await browser.newPage({ viewport: { width: 640, height: 360 }, reducedMotion: "reduce" }), errors: string[] = [];
    still.on("pageerror", (e) => errors.push(String(e)));
    await still.goto(`${address()}?talk=named`);
    await still.getByText("Begin").waitFor();
    for (let i = 0; i < 90 && !(await still.evaluate(() => /From the beginning/.test(document.getElementById("mine")!.textContent!))); i++) {
      await still.waitForTimeout(500);
      await still.keyboard.press(await still.evaluate(() => !!document.querySelector("#mine ol") && !document.querySelector("[aria-pressed=true]")) ? "1" : "Enter");
    }
    expect(await still.evaluate(() => document.getElementById("mine")!.textContent)).toMatch(/From the beginning/);
    expect(errors).toEqual([]);
    const box = () => still.evaluate(() => JSON.stringify((window as any).slides.stage.box())), was = await box();
    await still.waitForTimeout(700);
    expect(await box()).toBe(was);
    await still.getByText("All that has been said").click();
    expect(await still.evaluate(() => getComputedStyle(document.getElementById("words")!).visibility)).toBe("hidden");
    await still.keyboard.press("Escape");
    expect(await still.evaluate(() => getComputedStyle(document.getElementById("words")!).visibility)).toBe("visible");
    await still.close();
  }, 120_000);
});
