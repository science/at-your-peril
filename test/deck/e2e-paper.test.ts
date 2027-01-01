/**
 * What is to be read, on paper in the browser (docs/design/all-on-the-page.md, P1 and P2): each level's written orders laid before him at its first
 * moment, and help, letters, orders, directions, a level's ending, and between levels the menu and his papers, each opened by a line typed on the page and
 * read to its end. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). DECK_SHOTS=<folder> saves a picture at each step.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LEVELS } from "../../src/cli/levels.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { advance, pause } from "../../src/time/controller.ts";
import { sceneHandler } from "../../src/cli/scene-server.ts";
import { deckBrowser, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

const flat = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
const start = (level: string): Session => { const s = createSession(SCENARIOS[level]!.create(1, { par: false }), { scenario: level, seed: 1, autoPause: "off" }); pause(s.clock); return s; };

/** The page at 1280 by 720, and what these tests ask of the paper on it. */
async function open(browser: Browser, url: string, errors: string[], aboard = true) {
  const page: Page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForFunction((on) => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && (!on || d.framesIn > 0); }, aboard, { timeout: 30_000 });
  const titled = (re: RegExp) => page.waitForFunction((r) => { const p = document.querySelector("#paper") as HTMLElement; return !p.hidden && new RegExp(r, "i").test(p.querySelector("h3")!.textContent!); }, re.source, { timeout: 30_000 });
  return {
    page, titled,
    text: async () => flat(await page.textContent("#paper .text")),
    shut: () => page.evaluate(() => (document.querySelector("#paper") as HTMLElement).hidden),
    say: async (line: string) => { await page.fill("#cmd-input", line); await page.press("#cmd-input", "Enter"); },
    shot: async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } },
    /** The sheet is wholly on the page, over neither the order line nor an edge, its type of a size to read, and its last word can be come to. */
    readable: async () => {
      const r = await page.evaluate(() => {
        const p = document.querySelector("#paper")!, t = p.querySelector(".text")!, b = p.getBoundingClientRect(), i = document.querySelector("#cmd-input")!.getBoundingClientRect();
        t.scrollTop = t.scrollHeight;
        const last = t.lastElementChild!.getBoundingClientRect(), box = t.getBoundingClientRect(), size = parseFloat(getComputedStyle(t).fontSize), wide = t.scrollWidth - t.clientWidth;
        t.scrollTop = 0;
        return { left: b.left, right: innerWidth - b.right, top: b.top, over: b.bottom - i.top, below: last.bottom - box.bottom, size, wide };
      });
      expect(r.left).toBeGreaterThanOrEqual(0); expect(r.right).toBeGreaterThanOrEqual(0); expect(r.top).toBeGreaterThanOrEqual(0);
      expect(r.over).toBeLessThanOrEqual(0); expect(r.below).toBeLessThanOrEqual(1); expect(r.wide).toBeLessThanOrEqual(0);
      expect(r.size).toBeGreaterThanOrEqual(15);
    },
  };
}
type Desk = Awaited<ReturnType<typeof open>>;

describe.skipIf(!RUN)("his written orders laid before him as a level begins", () => {
  let browser: Browser, server: VizServer, d: Desk;
  const errors: string[] = [];
  beforeAll(async () => {
    server = await startVizServer(start("first-command"), { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    d = await open(browser, `${server.url}deck/${VIEW}`, errors);
  }, 120_000);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("the card of the keys (F1) is wholly on the page, and can be read to its last line", async () => {
    // A browser of its own for each, closed after it: a page left open goes on drawing the sea, and slows every test after this one.
    for (const height of [720, 900]) {
      const own = await deckBrowser(), page: Page = await own.newPage({ viewport: { width: height === 720 ? 1280 : 1440, height }, deviceScaleFactor: 1 });
      await page.goto(`${server.url}deck/${VIEW}`);
      await page.waitForFunction(() => { const h = (window as unknown as { __deck?: DeckHandle }).__deck; return !!h && h.connected && h.framesIn > 0; }, undefined, { timeout: 60_000 });
      await page.keyboard.press("F1");
      const r = await page.evaluate(() => {
        const k = document.querySelector("#keys") as HTMLElement; k.scrollTop = k.scrollHeight;
        const b = k.getBoundingClientRect(), last = k.querySelector("li:last-child")!.getBoundingClientRect();
        return { shown: !k.hidden, top: b.top, under: innerHeight - b.bottom, last: b.bottom - last.bottom };
      });
      await own.close();
      expect(r.shown).toBe(true); expect(r.top).toBeGreaterThanOrEqual(0); expect(r.under).toBeGreaterThanOrEqual(0); expect(r.last).toBeGreaterThanOrEqual(0);
    }
  });

  it.each(["first-command", "landing", "pickup", "anchorage", "raid", "raid-night", "landing-patrol", "cliff-path", "pickup-watched", "false-lights", "called-on-deck", "picket"])("%s: read from the first sentence to the last, the clock standing, and the aim in the tab and on the slate", async (level) => {
    const s = start(level), t0 = s.clock.world.t, w = chartFrame(s.clock.world).written!;
    server.use(s);
    await d.page.waitForFunction((l) => (document.querySelector("#paper .text")?.textContent ?? "").replace(/\s+/g, " ").includes(l), flat(w.parts[0]!.text).slice(0, 60), { timeout: 30_000 });
    await d.titled(/^Your orders$/);
    const text = await d.text();
    for (const p of w.parts) expect(text).toContain(flat(p.text.split(/\n+/)[0]!));
    expect(text).toContain(flat(w.parts.at(-1)!.text).slice(-60));
    expect(text).toContain(w.from!);
    await d.readable();
    await d.shot(`orders-${level}`);
    await d.page.keyboard.press("Escape");
    expect(await d.shut()).toBe(true);
    expect(flat(await d.page.textContent("#written"))).toContain(flat(w.aim!));
    // The slate is written again with the next frame drawn, which is a moment late on a busy machine.
    await d.page.waitForFunction((aim) => document.querySelector("#slate")!.textContent!.replace(/\s+/g, " ").includes(aim), flat(w.aim!), { timeout: 20_000 }).catch(() => {});
    expect(flat(await d.page.textContent("#slate"))).toContain(`Aim: ${flat(w.aim!)}`);
    expect(s.clock.world.t).toBe(t0);
  }, 60_000);

  it("Alt+R lays them there again; they are put away of themselves as the clock first runs, and not when he asked for them", async () => {
    await d.page.keyboard.press("Alt+KeyR");
    await d.titled(/^Your orders$/);
    await d.page.click("#paper .shut");
    expect(await d.shut()).toBe(true);
    const s = start("landing");
    server.use(s);
    await d.titled(/^Your orders$/);
    await d.page.waitForTimeout(500);
    execute(s, "resume"); advance(s.clock, 2); // as at the terminal, whose own loop runs the clock
    await d.page.waitForFunction(() => (document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    await d.page.keyboard.press("Alt+KeyR");
    await d.titled(/^Your orders$/);
    expect(flat(await d.page.textContent("#paper .foot"))).toMatch(/The clock is running/);
    await d.page.click("#paper .clock button");
    await d.page.waitForFunction(() => !/The clock is running/.test(document.querySelector("#paper .foot")!.textContent!), undefined, { timeout: 30_000 });
    expect(s.clock.paused).toBe(true);
    expect(errors).toEqual([]);
  }, 60_000);
});

describe.skipIf(!RUN)("a long reading asked for on the page", () => {
  let browser: Browser, server: VizServer, d: Desk;
  const errors: string[] = [];
  beforeAll(async () => {
    server = await startVizServer(start("sail-drill"), { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    d = await open(browser, `${server.url}deck/${VIEW}`, errors);
  }, 120_000);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("help, a topic from it by a click, and back; the words keep its title, which opens it again", async () => {
    expect(await d.shut()).toBe(true);
    await d.say("help");
    await d.titled(/help|orders/);
    await d.readable();
    await d.shot("help");
    await d.page.click('#paper dt .link:text-is("sweeps")');
    await d.titled(/sweeps/);
    expect(await d.text()).toMatch(/oars worked by several men/);
    await d.readable();
    await d.shot("help-sweeps");
    await d.page.click("#paper .back");
    await d.titled(/help|orders/);
    await d.page.keyboard.press("Escape");
    expect(await d.shut()).toBe(true);
    const kept = await d.page.evaluate(() => [...document.querySelectorAll("#words p")].map((p) => p.textContent!));
    expect(kept.some((l) => l.length > 420)).toBe(false);
    await d.page.click("#words p.paper:last-of-type");
    await d.titled(/sweeps/);
  }, 60_000);

  it("an order given with the paper lying there puts it away, and is answered in the words", async () => {
    await d.say("steer north");
    await d.page.waitForFunction(() => /north/i.test([...document.querySelectorAll("#words p")].slice(-3).map((p) => p.textContent).join(" ")), undefined, { timeout: 30_000 });
    expect(await d.shut()).toBe(true);
  }, 60_000);

  it("the sailing directions, a set chosen from the list", async () => {
    const s = start("raid");
    execute(s, "resume"); execute(s, "go below"); execute(s, "wait 1"); pause(s.clock);
    server.use(s);
    await d.page.waitForTimeout(500);
    expect(await d.shut()).toBe(true);
    await d.say("directions");
    await d.titled(/directions/);
    await d.shot("directions");
    await d.page.click("#paper .choice");
    await d.page.waitForFunction(() => !document.querySelector("#paper .choice") && document.querySelector("#paper .text")!.textContent!.length > 200, undefined, { timeout: 30_000 });
    await d.readable();
    await d.shot("directions-read");
    await d.page.keyboard.press("Escape");
  }, 60_000);

  it("the day's letters, and the letters again when he asks", async () => {
    const s = start("working-up");
    for (const l of ["begin out and back", "make sail plain sail", "sail the course", ...Array<string>(6).fill("wait 30")]) execute(s, l);
    pause(s.clock);
    server.use(s);
    await d.say("that will do for today");
    await d.titled(/./);
    expect(flat(await d.page.textContent("#paper .foot"))).toMatch(/tomorrow/i);
    await d.readable();
    await d.shot("the-days-letters");
    await d.say("letters");
    await d.page.waitForFunction(() => /letter/i.test(document.querySelector("#paper h3")!.textContent!), undefined, { timeout: 30_000 });
    expect((await d.text()).length).toBeGreaterThan(200);
    await d.shot("letters");
    await d.page.keyboard.press("Escape");
  }, 180_000);

  it("how a level ended: the report, the letter and its answer, with the way out", async () => {
    const s = start("first-command");
    s.clock.world.convoy!.endsAt = s.clock.world.t + 60;
    server.use(s);
    await d.titled(/^Your orders$/);
    await d.say("wait 5");
    await d.titled(/day is done|done/);
    const text = await d.text();
    expect(text).toMatch(/Sir Edmund Carrow/);
    expect(flat(await d.page.textContent("#paper .foot"))).toMatch(/Leave the level/);
    await d.readable();
    await d.shot("the-day-is-done");
    expect(errors).toEqual([]);
  }, 60_000);
});

describe.skipIf(!RUN)("a paper with a picture at its head", () => {
  let browser: Browser, server: VizServer, d: Desk;
  const errors: string[] = [];
  beforeAll(async () => {
    server = await startVizServer(start("sail-drill"), { port: 0, deckDir: PAGE, liveHz: 10, scene: sceneHandler({ dir: join(import.meta.dirname, "../../tools/scene/dist"), at: () => null, say: async () => {} }) });
    browser = await deckBrowser();
    d = await open(browser, `${server.url}deck/${VIEW}`, errors);
  }, 120_000);
  afterAll(async () => { await browser?.close(); await server?.close(); });
  const lay = (shows: string, title: string) => server.log(["He has something to tell you, and will not make it shorter.", "", "They are more than you were told of."], false, { paper: { title, shows } });
  const picture = () => d.page.evaluate(() => { const i = document.querySelector("#paper .picture") as HTMLImageElement | null, t = document.querySelector("#paper .text p")!.getBoundingClientRect(); return i && !i.hidden ? { wide: i.naturalWidth, under: t.top - i.getBoundingClientRect().bottom, high: i.getBoundingClientRect().height } : null; });

  it("draws it above the words, whole on the page", async () => {
    lay("deck-morning", "A picture");
    await d.titled(/^A picture$/);
    await d.page.waitForFunction(() => { const i = document.querySelector("#paper .picture") as HTMLImageElement | null; return !!i && !i.hidden; }, undefined, { timeout: 30_000 });
    const p = (await picture())!;
    expect(p.wide).toBeGreaterThan(1000); expect(p.high).toBeGreaterThan(150); expect(p.under).toBeGreaterThanOrEqual(0);
    await d.readable();
    await d.shot("a-paper-with-a-picture");
  }, 60_000);
  it("and one that is not made yet shows no picture, and leaves no hole", async () => {
    lay("not-painted-yet", "No picture");
    await d.titled(/^No picture$/);
    await d.page.waitForFunction(() => !document.querySelector("#paper .picture"), undefined, { timeout: 30_000 });
    expect(await d.page.evaluate(() => { const t = document.querySelector("#paper .text")!; return t.firstElementChild!.getBoundingClientRect().top - t.getBoundingClientRect().top; })).toBeLessThan(20);
    await d.shot("a-paper-without-its-picture");
    expect(errors).toEqual([]);
  }, 60_000);
});

describe.skipIf(!RUN)("between levels, in the game as the terminal runs it", () => {
  let browser: Browser, game: ChildProcessWithoutNullStreams, d: Desk, said = "";
  const errors: string[] = [];
  beforeAll(async () => {
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "out-and-back", "--seed", "1", "--viz", "0", "--no-save", "--offline", "--no-journal"], { cwd: mkdtempSync(join(tmpdir(), "deck-paper-")) });
    game.stdout.on("data", (b: Buffer) => { said += b.toString(); });
    game.stderr.on("data", (b: Buffer) => { said += b.toString(); });
    for (let i = 0; i < 600 && !/Play: (\S+)/.test(said); i++) await new Promise((ok) => setTimeout(ok, 100));
    browser = await deckBrowser();
    d = await open(browser, /Play: (\S+)/.exec(said)![1]!, errors);
  }, 120_000);
  afterAll(async () => { await browser?.close(); if (game && game.exitCode === null) game.kill(); });

  it("the level menu, his papers and the career's first pages, each answered by a click", async () => {
    await d.say("quit");
    await d.titled(/^The levels$/);
    expect(await d.text()).toMatch(/Free sailing/);
    await d.readable();
    await d.shot("the-levels");
    // A new captain: born, named and commissioned, all by the paper's own buttons.
    await d.page.click('#paper .level:has-text("Your career")');
    await d.titled(/^Your career$/);
    await d.shot("career-birth");
    await d.page.click("#paper .choice");
    await d.titled(/^Your name$/);
    await d.page.click("#paper form button"); // with none written, the name that stands there
    await d.titled(/^The commission/);
    await d.readable();
    await d.shot("career-the-commission");
    await d.page.click('#paper .foot button:text-is("Your papers")');
    await d.titled(/^The papers of/);
    await d.readable();
    await d.shot("his-papers");
    await d.page.click("#paper .back");
    await d.titled(/^The commission/);
    await d.page.click('#paper .foot button:text-is("Go to sea")');
    // And so to the deck of the first mission, with his orders laid before him.
    await d.titled(/^Your orders$/);
    expect(await d.text()).toMatch(/cruise between the Île de Batz/);
    expect(errors).toEqual([]);
  }, 240_000);
});

describe.skipIf(!RUN)("the game just started, with no level named (P3)", () => {
  let browser: Browser, game: ChildProcessWithoutNullStreams, d: Desk, said = "", url = "";
  const errors: string[] = [];
  beforeAll(async () => {
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "--seed", "1", "--viz", "0", "--no-save", "--offline", "--no-journal"], { cwd: mkdtempSync(join(tmpdir(), "deck-start-")) });
    game.stdout.on("data", (b: Buffer) => { said += b.toString(); });
    game.stderr.on("data", (b: Buffer) => { said += b.toString(); });
    for (let i = 0; i < 600 && !/Play: (\S+)/.test(said); i++) await new Promise((ok) => setTimeout(ok, 100));
    url = /Play: (\S+)/.exec(said)![1]!;
    browser = await deckBrowser();
    d = await open(browser, url, errors, false);
  }, 120_000);
  afterAll(async () => { await browser?.close(); if (game && game.exitCode === null) game.kill(); });

  it("the menu lies there, with no ship behind it, and a page loaded again finds it", async () => {
    await d.titled(/^The levels$/);
    await d.readable();
    expect(await d.page.evaluate(() => ["#view", "#slate", "#ribbon", "#binnacle", "#clock"].every((q) => getComputedStyle(document.querySelector(q)!).display === "none"))).toBe(true);
    // Every level can be chosen by its number, and none of it needs scrolling at this size.
    const seen = await d.page.evaluate(() => { const t = document.querySelector("#paper .text")!; return { levels: [...document.querySelectorAll("#paper .level .n")].map((n) => Number(n.textContent)).sort((a, b) => a - b), over: t.scrollHeight - t.clientHeight }; });
    expect(seen.levels).toEqual(LEVELS.map((_, i) => i + 1));
    expect(seen.over).toBeLessThanOrEqual(0);
    await d.shot("p3-the-levels");
    await d.page.goto(url);
    await d.titled(/^The levels$/);
  }, 60_000);

  it("from there to the deck of the first mission, never touching the terminal, and back to the menu", async () => {
    await d.page.click('#paper .level:has-text("Your career")');
    await d.titled(/^Your career$/);
    await d.page.click("#paper .choice");
    await d.titled(/^Your name$/);
    await d.shot("p3-his-name");
    // Written on the paper itself, where the pen is already.
    expect(await d.page.evaluate(() => document.activeElement === document.querySelector("#paper form input"))).toBe(true);
    await d.page.keyboard.type("John Marlow");
    await d.shot("p3-his-name-written");
    await d.page.keyboard.press("Enter");
    await d.titled(/^The commission/);
    expect(await d.text()).toMatch(/To John Marlow, Esquire/);
    for (let i = 0; i < 3; i++) {
      const was = await d.page.textContent("#paper h3");
      await d.page.press("#cmd-input", "Enter"); // the page turned as at the terminal
      await d.page.waitForFunction((t) => document.querySelector("#paper h3")!.textContent !== t, was, { timeout: 30_000 });
    }
    await d.page.click('#paper .foot button:text-is("Go on deck")');
    await d.titled(/^Your orders$/);
    await d.page.waitForFunction(() => getComputedStyle(document.querySelector("#slate")!).display !== "none" && /Aim: /.test(document.querySelector("#slate")!.textContent!), undefined, { timeout: 30_000 });
    await d.shot("p3-on-deck");
    await d.say("quit");
    await d.titled(/^The levels$/);
    await d.page.waitForFunction(() => getComputedStyle(document.querySelector("#slate")!).display === "none", undefined, { timeout: 30_000 });
    expect(errors).toEqual([]);
  }, 180_000);
});
