/**
 * A newcomer's first minutes, from the page alone (docs/design/learning-the-ropes.md): the three ways on, the first lesson by the book's own words, the next with the book
 * shut, and the way back. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck e2e-lessons).
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LESSONS } from "../../src/learn/lessons.ts";
import { deckBrowser, deckPage, RUN, SHOTS, VIEW, type Browser, type Page } from "./e2e-support.ts";

const ROOT = join(import.meta.dirname, "../..");

describe.skipIf(!RUN)("learning the ropes, on the page", () => {
  let browser: Browser, page: Page, game: ChildProcess;
  const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `lessons-${name}.png`) }); } };
  const text = (sel: string) => page.evaluate((s) => { const e = document.querySelector(s) as HTMLElement | null; return e && !e.hidden ? e.innerText : ""; }, sel);
  const press = (sel: string, words: string) => page.evaluate(([s, w]) => { const b = [...document.querySelectorAll(`${s} button`)].find((x) => (x as HTMLElement).innerText.includes(w!)) as HTMLElement | undefined; b?.click(); return !!b; }, [sel, words]);
  const until = async (what: string, so: () => Promise<boolean>, most = 60) => { for (let i = 0; i < most * 4; i++) { if (await so()) return; await page.waitForTimeout(250); } await shot("stuck"); throw new Error(`never came: ${what}; the book: ${await text("#book")}`); };
  /** The rule taken up from the book, he lays it on his mark: the course and the time stand there, and a click has the order ready in the line. */
  const onTheRule = async (pictures?: string) => {
    type Deck = { __deck: { chart(): { waypoints?: { lat: number; lon: number }[]; pencil: { kind: string; lat: number; lon: number }[] }; chartAt(at: { lat: number; lon: number }): { px: number; py: number } | null } };
    const at = await page.evaluate(() => { const d = (window as unknown as Deck).__deck, w = d.chart().waypoints!.at(-1)!, p = d.chartAt(w)!, r = document.querySelector("#chart")!.getBoundingClientRect(); return { x: r.x + p.px, y: r.y + p.py }; });
    await page.mouse.move(at.x - 20, at.y - 20); await page.mouse.move(at.x, at.y); await page.waitForTimeout(400);
    expect(await text("#chart-readout")).toMatch(/minutes? at her speed now/);
    if (pictures) await shot(`${pictures}-rule`);
    await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(600);
    expect(await page.evaluate(() => (document.querySelector("#cmd-input") as HTMLInputElement).value)).toMatch(/^make for (waypoint )?P$/);
    await until("the rule ticked", async () => (await text("#book")).includes("It lies"));
  };
  /** What hides any of the words to be pressed: the edge of the book, the foot of the page or the order line; "" when they are wholly in sight, or there are none. */
  const outOfSight = () => page.evaluate(() => {
    const b = document.querySelector("#book .line")?.getBoundingClientRect(), p = document.querySelector("#book .page")?.getBoundingClientRect(), cmd = document.querySelector("#cmd")!.getBoundingClientRect();
    if (!b || !p) return "";
    const most = Math.min(p.bottom, innerHeight, b.right > cmd.left ? cmd.top : Infinity), least = Math.max(p.top, 0);
    return b.height < 20 || b.bottom > most + 1 || b.top < least - 1 ? `it lies from ${b.top} to ${b.bottom}, and there is room from ${least} to ${most}` : "";
  });
  /** His hand goes to the words and presses them; false, and nothing is pressed, if they were gone before it was there. */
  const pressLine = async (line: string): Promise<boolean> => {
    const at = () => page.evaluate((l) => { const b = document.querySelector("#book .line") as HTMLElement | null, r = b?.getBoundingClientRect(); return b && r && b.innerText === l ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, line);
    const to = await at();
    if (!to) return false;
    await page.mouse.move(to.x - 3, to.y); await page.mouse.move(to.x, to.y);
    const there = await at();
    if (!there || Math.abs(there.y - to.y) > 8) return false;
    await page.mouse.down(); await page.mouse.up();
    return true;
  };
  /** Presses the book's words, as they come, and gives each as an order; true once the lesson's last page is before him. */
  const byTheBook = async (most: number, pictures?: string) => {
    let last = "", since = Date.now(), n = 0;
    await until("the lesson's last page", async () => {
      if ((await text("#paper")).includes("Stay and sail on")) return true;
      const line = await text("#book .line");
      if (line && (line !== last || Date.now() - since > 12000)) {
        last = line; since = Date.now();
        if (pictures) await shot(`${pictures}-${String(++n).padStart(2, "0")}`);
        // The words to be pressed are in sight, whole, however long the slate above them (T315).
        const wrong = await outOfSight();
        if (wrong && (await text("#book .line")) === line) { await shot("out-of-sight"); expect(wrong, `"${line}" is in sight in the book`).toBe(""); }
        // While he looked at it the time has run, and the book may have gone on, or have nothing more to ask: then he looks again. But once his hand is on the words they stay.
        if (!(await pressLine(line))) { last = ""; return false; }
        if (line.startsWith("Take up")) { await onTheRule(pictures); return false; }
        expect(await page.evaluate(() => (document.querySelector("#cmd-input") as HTMLInputElement).value)).toBe(line);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1200);
      }
      return false;
    }, most);
  };

  beforeAll(async () => {
    let said = "";
    game = spawn("npx", ["tsx", join(ROOT, "src/cli/main.ts"), "--players", "--offline", "--no-journal", "--viz", "0"], { cwd: ROOT, env: { ...process.env, AYP_SAVES: mkdtempSync(join(tmpdir(), "learn-")) } });
    for (const out of [game.stdout!, game.stderr!]) out.on("data", (b: Buffer) => { said += b; });
    for (let i = 0; i < 900 && !/Play: \S+/.test(said); i++) await new Promise((r) => setTimeout(r, 100));
    const base = /Play: (\S+)\/deck\//.exec(said)?.[1];
    if (!base) throw new Error(said);
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${base}/deck/${VIEW}`);
  }, 120000);
  afterAll(async () => { await browser?.close(); game?.kill(); });

  it("three ways on, in sight at once", async () => {
    await until("the menu", async () => (await text("#paper")).includes("Take command"));
    for (const words of ["Learn the ropes", LESSONS[0]!.title, "Sail a trial", "Read your commission"]) expect(await text("#paper")).toContain(words);
    await shot("1-menu");
  }, 60000);
  /** Pressed with the mouse, which takes the keyboard from wherever it was, as his does. */
  const click = async (sel: string, words: string) => { const at = await page.evaluate(([q, w]) => { const b = [...document.querySelectorAll(`${q} button`)].find((x) => (x as HTMLElement).innerText.includes(w!)); const r = b?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, [sel, words]); if (at) { await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.up(); } return !!at; };
  const typing = () => page.evaluate(() => document.activeElement?.id);
  it("the first lesson: the book lies open, and its own words carry him to the end", async () => {
    expect(await press("#paper", LESSONS[0]!.title)).toBe(true);
    await until("the book, open", async () => (await text("#book")).includes(LESSONS[0]!.opening[0]!.slice(0, 40)));
    // How the ship is commanded lies on a sheet of its own, over the deck, till he goes on deck (the user, 2026-12-31).
    expect(await text("#paper")).toMatch(/plain English/); await shot("2-first");
    expect(await click("#paper", "Go on deck")).toBe(true); await until("the paper put away", async () => (await text("#paper")) === ""); expect(await typing()).toBe("cmd-input");
    // Asked why, the book leaves the keyboard where it was: what he types next is an order (docs/review/lessons-stranger.md).
    expect(await click("#book", "Why?")).toBe(true);
    expect(await typing()).toBe("cmd-input");
    await page.keyboard.press("ArrowRight"); await page.mouse.move(700, 400); await page.mouse.down(); await page.mouse.move(500, 400); await page.mouse.move(300, 400); await page.mouse.up();
    await byTheBook(150);
    expect(await text("#paper")).toContain(LESSONS[0]!.ending[0]!.slice(0, 40));
    await shot("3-ended");
  }, 200000);
  it("to stay and sail on is to have the paper off the deck, and the order line again", async () => {
    expect(await click("#paper", "Stay and sail on")).toBe(true);
    await until("the paper put away", async () => (await text("#paper")) === "");
    expect(await typing()).toBe("cmd-input");
    await page.keyboard.type("next lesson"); await page.keyboard.press("Enter");
  }, 60000);
  it("the next: the book is a tab till he opens it, and shut again it keeps out of the way", async () => {
    await until("the second lesson", async () => (await text("#book")).includes(LESSONS[1]!.aims[0]!.words));
    expect(await page.evaluate(() => (window as unknown as { __deck: { look: { yaw: number } } }).__deck.look.yaw), "he looks ahead, and not where he looked in the last").toBe(0);
    expect(await text("#book .say")).toBe("");
    await page.keyboard.press("Alt+KeyB");
    await until("its page", async () => (await text("#book .line")) === "make for the red buoy");
    await shot("4-second");
    expect(await click("#book", "Look at")).toBe(true);
    // It does not move from under his hand as the slate above it grows (docs/review/lessons-stranger.md).
    const box = await page.evaluate(() => { const b = document.querySelector("#book .line")!.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    await page.mouse.move(box.x, box.y);
    const top = () => page.evaluate(() => document.querySelector("#book")!.getBoundingClientRect().top), was = await top();
    await page.evaluate(() => { (document.querySelector("#slate") as HTMLElement).style.paddingBottom = "60px"; });
    await page.waitForTimeout(500);
    expect(await top()).toBe(was);
    await page.mouse.move(900, 300);
    // Under the slate again, which grows and shrinks of itself as she sails; and never so low that the words to be pressed have no room.
    await until("the book under the slate again", async () => page.evaluate(() => {
      const r = (q: string) => document.querySelector(q)!.getBoundingClientRect(), signals = document.querySelector("#signals") as HTMLElement;
      return Math.abs(r("#book").top - Math.min(Math.max(r("#slate").bottom, signals.hidden ? 0 : r("#signals").bottom) + 6, innerHeight - 200)) < 1;
    }));
    await page.evaluate(() => { (document.querySelector("#slate") as HTMLElement).style.paddingBottom = ""; });
    await page.click("#book-tab");
    await until("the book shut", async () => (await text("#book .say")) === "");
    expect(await typing()).toBe("cmd-input");
  }, 60000);
  it("and back to the three ways, with what he has done ticked", async () => {
    await page.fill("#cmd-input", "another lesson"); await page.press("#cmd-input", "Enter");
    await until("the menu again", async () => (await text("#paper")).includes("Take command"));
    expect(await page.evaluate(() => document.querySelector("#book")!.hasAttribute("hidden"))).toBe(true);
    await shot("5-menu-again");
    expect(errors).toEqual([]);
  }, 60000);
  it("a place marked by hand on the chart and named, what he types next is an order", async () => {
    expect(await press("#paper", LESSONS.find((l) => l.id === "chart")!.title)).toBe(true);
    await until("the chart lesson", async () => (await text("#book")).includes("Go below to the chart"));
    const say = async (line: string) => { await page.fill("#cmd-input", line); await page.press("#cmd-input", "Enter"); };
    await say("resume"); await page.waitForTimeout(500); await say("go below");
    await until("the chart", () => page.evaluate(() => !(document.querySelector("#chart-tools") as HTMLElement).hidden));
    await page.click('#chart-tools button[data-tool="mark"]');
    await page.mouse.move(700, 520); await page.mouse.down(); await page.mouse.up();
    await until("the box for its name", () => page.evaluate(() => !(document.querySelector("#chart-name") as HTMLElement).hidden));
    await page.keyboard.type("rock"); await page.keyboard.press("Enter");
    expect(await typing()).toBe("cmd-input");
    await page.keyboard.type("make for rock"); await page.keyboard.press("Enter");
    await until("the order", async () => /make for rock/i.test(await text("#words")));
    expect(errors).toEqual([]);
  }, 60000);
  it.each([[1280, 720], [1920, 1080]])("the words to be pressed are wholly in sight, however tall the slate, at %i by %i", async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.fill("#cmd-input", "another lesson"); await page.press("#cmd-input", "Enter");
    await until("the menu", async () => (await text("#paper")).includes("Take command"));
    // The longest page there is: the boarding lesson's first, with the whole story on it.
    const l = LESSONS.find((x) => x.id === "boarding")!;
    expect(await press("#paper", l.title)).toBe(true);
    await until("the lesson", async () => (await text("#book")).includes(l.aims[0]!.words));
    await page.keyboard.press("Alt+KeyB");
    await until("its page", async () => !!(await text("#book .line")));
    await page.mouse.move(width / 2, height / 2);
    const tall = (px: string) => page.evaluate((h) => { (document.querySelector("#slate") as HTMLElement).style.minHeight = h; }, px), wrong: string[] = [];
    for (const px of [150, 340, 480, 620]) { await tall(`${px}px`); await page.waitForTimeout(600); const w = await outOfSight(); if (w) wrong.push(`slate ${px}: ${w}`); if (px === 340) await shot(`slate-${width}`); }
    await tall(""); await page.setViewportSize({ width: 1400, height: 860 });
    expect(wrong).toEqual([]);
  }, 90000);
  /** With DECK_SHOTS, a picture of each page of these lessons as he meets it, for somebody to look at. */
  for (const id of ["chart", "guns", "alongside", "boarding"]) it(`${id}, by the book's own words, on the page`, async () => {
    const l = LESSONS.find((x) => x.id === id)!;
    await page.fill("#cmd-input", "another lesson"); await page.press("#cmd-input", "Enter");
    await until("the menu", async () => (await text("#paper")).includes("Take command"));
    expect(await press("#paper", l.title)).toBe(true);
    await until("the lesson", async () => (await text("#book")).includes(l.aims[0]!.words));
    await page.keyboard.press("Alt+KeyB");
    // The fight has the longest slate, so it is played in the smallest window.
    if (id === "boarding") await page.setViewportSize({ width: 1280, height: 720 });
    await byTheBook(id === "boarding" ? 600 : 240, id);
    await shot(`${id}-ended`);
    expect(errors).toEqual([]);
  }, id === "boarding" ? 640000 : 260000);
});
