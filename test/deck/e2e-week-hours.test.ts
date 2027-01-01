/**
 * The raiding week by hours, laid off and carried out on the chart's page alone (docs/design/the-weeks-plan-as-built.md; T290, WP3): `npm start the-week` with a hundred and twenty soldiers, by the mouse, by the keys and by
 * a line typed there. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck test/deck/e2e-week-hours.test.ts). DECK_SHOTS=<folder> saves a picture at each step.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deckBrowser, RUN, SHOTS, type Browser, type Page } from "./e2e-support.ts";

const LONG = { timeout: 60_000 };

describe.skipIf(!RUN)("the week by hours on the chart's page", () => {
  let game: ChildProcessWithoutNullStreams, browser: Browser, page: Page, printed = ""; const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  const text = async (sel: string) => ((await page.textContent(sel)) ?? "").replace(/\s+/g, " ");
  const legs = (n: number) => page.waitForFunction((k) => document.querySelectorAll("#plan .legs li").length === k, n, LONG);
  const press = (words: string, where = "#table") => page.click(`${where} button:has-text("${words}")`, LONG);

  beforeAll(async () => {
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "the-week", "--royalists", "120", "--seed", "3", "--viz", "0", "--offline", "--no-journal"], { env: { ...process.env, AYP_SAVES: mkdtempSync(join(tmpdir(), "ayp-hours-")) } });
    game.stdout.on("data", (d: Buffer) => { printed += String(d); }); game.stderr.on("data", (d: Buffer) => { printed += String(d); });
    const from = Date.now(); while (!/http:\/\/localhost:\d+\/scene\/week\.html/.test(printed)) { if (Date.now() - from > 200_000) throw new Error(`no address:\n${printed}`); await new Promise((ok) => setTimeout(ok, 300)); }
    browser = await deckBrowser(); page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }); page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(/http:\/\/localhost:\d+\/scene\/week\.html/.exec(printed)![0], LONG); await page.waitForSelector("#plan .hint", LONG);
  }, 300_000);
  afterAll(async () => { await browser?.close(); game?.kill(); });

  it("is empty at first, with the master's hint and all the hours that are left", async () => {
    expect(await text("#plan")).toContain("Where are we to go first, sir?"); expect(await text("#date")).toContain("eight o'clock in the morning"); await shot("1-empty");
  }, 60_000);

  it("a whole plan laid off by the mouse, the keys and a typed line, and drawn on the strip", async () => {
    await press("Saint-Quay", "#places"); await press("Sail to Saint-Quay.", "#here"); await legs(1);
    await press("until daylight", "#apart"); await legs(2); await press("from well out", "#here"); await legs(3);
    await page.fill("#order input", "land for 4 hours"); await page.press("#order input", "Enter"); await legs(4);
    expect(await text("#leg-4")).toContain("broad day"); await shot("2-by-daylight"); await press("Wait for the dark first", "#leg-4"); await legs(5); expect(await text("#leg-5")).not.toContain("broad day");
    await page.click("#date"); await page.keyboard.press("Escape"); await page.keyboard.press("5"); await page.keyboard.press("a"); await legs(6); await page.keyboard.press("Backspace"); await legs(5);
    await press("Show her off", "#here"); await legs(7);
    await press("+", "#leg-5"); await page.waitForFunction(() => document.querySelector("#leg-5 .allow")?.textContent === "4½ hours", undefined, LONG);
    const boxes = await page.evaluate(() => (window as unknown as { week: { strip: { boxes: { n: number; x0: number; x1: number }[] } } }).week.strip.boxes); expect(boxes.map((b) => b.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i]!.x0).toBeGreaterThanOrEqual(boxes[i - 1]!.x0);
    await shot("3-the-plan");
    // A line that is not understood is answered where it can be read, in a low window too.
    await page.setViewportSize({ width: 1280, height: 768 }); await page.fill("#order input", "tell the French to go away"); await page.press("#order input", "Enter"); await page.waitForSelector("#own .reply", LONG);
    expect(await page.evaluate(() => { const b = document.querySelector("#own .reply")!.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })).toBe(true); await page.setViewportSize({ width: 1440, height: 900 });
  }, 120_000);

  it("beside what the officers would do, each pencilled on the chart when it is pressed, and his own again", async () => {
    await press("officers to council", "#apart"); await page.waitForFunction(() => location.pathname.endsWith("scene.html"), undefined, LONG); await shot("4-the-council");
    // A page of the scene is turned until what he would say is there to be pressed, and then until he is back at the chart.
    const turned = (w: string | null) => page.evaluate((w) => {
      const seen = (e: HTMLElement | null) => !!e && !(e as HTMLButtonElement).disabled && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), all = [...document.querySelectorAll<HTMLElement>("#choices button")].filter(seen), it = w ? all.find((b) => b.textContent!.includes(w)) : undefined;
      if (it) { it.click(); return true; } const on = ["#begin", "#on"].map((q) => document.querySelector<HTMLElement>(q)).find(seen);
      // What is told goes on by a click on the picture, and not by itself (the user, 2026-12-31).
      (on ?? document.querySelector<HTMLElement>("#room"))?.click(); return false;
    }, w).catch(() => false);
    const until = async (done: () => Promise<boolean>, what: string) => { for (const by = Date.now() + 90_000; !(await done()); await page.waitForTimeout(150)) if (Date.now() > by) throw new Error(`never came: ${what}`); };
    for (const words of ["What would you have me do?", "on the chart for me"]) { await until(() => turned(words), words); await shot(`4-${words.slice(0, 7).trim().replace(" ", "-")}`); }
    await until(async () => (await page.evaluate(() => location.pathname).catch(() => "")).endsWith("week.html") || (await turned(null)), "the chart"); await page.waitForSelector("#plan .theirs button", LONG);
    const names = await page.evaluate(() => [...document.querySelectorAll("#plan .theirs button b")].map((b) => b.textContent!)); expect(names.length).toBeGreaterThan(2); expect(names.at(-1)).toBe("My own plan");
    await press(names[0]!, "#plan"); await page.waitForSelector(`#plan .theirs button.on:has-text("${names[0]}")`, LONG); expect(await page.evaluate(() => { const b = document.querySelector("#plan .theirs button.on")!.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })).toBe(true); await shot("4-their-plan");
    await press("My own plan", "#plan"); await legs(7);
  }, 180_000);

  it("carried out to the look, and to the hour of the landing, and what came of it told there", async () => {
    await press("Carry it out."); await page.waitForFunction(() => /We lay well out off Saint-Quay/.test(document.querySelector("#told")!.textContent!), undefined, LONG); await legs(4);
    await press("Carry it out."); await page.waitForFunction(() => /Will you settle with us/.test(document.querySelector("#plan")!.textContent!), undefined, LONG); await shot("4-the-boats-alongside");
    await page.keyboard.press("2"); await page.waitForFunction(() => /led the raid on the battery at Saint-Quay/.test(document.querySelector("#told")!.textContent!), undefined, LONG); await shot("5-after-the-landing");
    expect(errors).toEqual([]);
  }, 120_000);
});
