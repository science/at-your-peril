/**
 * Browser smoke test of the captain's view against a real game (the-captains-view.md, CV7 to CV9).
 * Slow, and needs Chromium and a built page, so it is skipped unless DECK_E2E=1. Run it with
 * ./scripts/test.sh deck. DECK_SHOTS=<folder> saves a picture at each step.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { ours } from "../../src/orders/world.ts";

const RUN = process.env.DECK_E2E === "1";
const PAGE = join(import.meta.dirname, "../../tools/deck/dist");
/**
 * These tests are of the older view (T201), which the processor can draw quickly enough. What they test of the page itself (the orders, the words, the
 * keys, the chart) is shared by both. `DECK_VIEW=new` runs them on the new view, slowly, to find what differs: not every one can pass there, as some
 * measure how the older view is drawn.
 */
const VIEW = process.env.DECK_VIEW === "new" ? "?view=new&quality=low" : "?view=old";
const SHOTS = process.env.DECK_SHOTS ?? "";

interface Page {
  on(ev: "pageerror", fn: (e: Error) => void): void;
  on(ev: "console", fn: (m: { type(): string; text(): string }) => void): void;
  goto(url: string): Promise<unknown>;
  waitForFunction<A>(fn: (arg: A) => unknown, arg?: A, opts?: { timeout: number }): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  evaluate<T, A = undefined>(fn: (arg: A) => T, arg?: A): Promise<T>;
  textContent(sel: string): Promise<string | null>;
  fill(sel: string, text: string): Promise<void>;
  press(sel: string, key: string): Promise<void>;
  screenshot(opts: { path?: string; clip?: { x: number; y: number; width: number; height: number } }): Promise<Uint8Array>;
  keyboard: { press(key: string): Promise<void>; type(text: string): Promise<void> };
  inputValue(sel: string): Promise<string>;
  mouse: { move(x: number, y: number): Promise<void>; down(opts?: { button?: "left" | "right" }): Promise<void>; up(opts?: { button?: "left" | "right" }): Promise<void>; click(x: number, y: number, opts?: { button?: "left" | "right" }): Promise<void>; wheel(dx: number, dy: number): Promise<void> };
  click(sel: string): Promise<void>;
  /** Playwright's own: a page's WebSocket routed through the test, its messages seen and changed on the way. */
  routeWebSocket(url: RegExp, fn: (ws: RoutedSocket) => void): Promise<void>;
}
interface RoutedSocket {
  connectToServer(): { onMessage(fn: (m: string | Buffer) => void): void; send(m: string | Buffer): void };
  onMessage(fn: (m: string | Buffer) => void): void;
  send(m: string | Buffer): void;
}
interface Browser { newPage(opts: object): Promise<Page>; close(): Promise<void> }
interface PW { chromium: { launch(opts: object): Promise<Browser> } }
interface DeckHandle {
  connected: boolean; renders: number; framesIn: number; shapes: string[];
  latest(): { t: number; things: { id: string }[]; ghosts: { id: string }[] } | null;
  words(): string[]; send(line: string): void;
  look: { yaw: number; pitch: number; glass: boolean; station: number; ribbon: boolean; names: boolean; steadied: string };
  shownPitch(): number | null;
  steadiness(): number;
  shownWords(): string[];
  vessels(): string[]; marks(): string[]; ghosts(): string[];
  bearingOf(id: string): { true: number; relative: number } | null;
  crew(): Record<string, { x: number; y: number }>;
  inTheWay(): string[];
  dryHulls: number;
  dwell: number;
  screenOfThing(id: string): { x: number; y: number } | null;
  wakes(): { own: number } & Record<string, number>;
  bench(opts: { names?: string[]; settle?: number; measure?: number }): Promise<{ complete: boolean; saved: string | null; cases: { name: string; frames: number; fps: number; calls: number }[] }>;
}

function loadPlaywright(): PW {
  const req = createRequire(import.meta.url);
  for (const p of ["playwright", "/opt/node-tools/node_modules/playwright"]) {
    try { return req(p) as PW; } catch { /* the next */ }
  }
  throw new Error("Playwright not found");
}

describe.skipIf(!RUN)("the captain's view in the browser", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const benchDir = mkdtempSync(join(tmpdir(), "deck-bench-"));
  const errors: string[] = [];

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    session = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: false });
    execute(session, "wait 2");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10, benchDir });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck?: DeckHandle }).__deck;
      return !!d && d.connected && d.framesIn > 0 && d.renders > 5 && d.shapes.length > 3;
    }, undefined, { timeout: 30_000 });
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  const deck = <T, A = undefined>(fn: (arg: A) => T, arg?: A) => page.evaluate(fn, arg);
  const shot = async (name: string) => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(SHOTS, `${name}.png`) });
  };

  it("stands on her quarterdeck with No. 1 in sight, the slate and the binnacle filled, and no errors", async () => {
    await page.waitForTimeout(600);
    expect(await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.marks())).toContain("no1");
    expect(await page.textContent("#slate")).toMatch(/Head W/);
    expect(await page.textContent("#heading")).toMatch(/W/);
    await shot("1-ahead");
    expect(errors).toEqual([]);
  });

  it("looks round: to the buoy, and astern", async () => {
    const rel = await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.bearingOf("no1")!.relative);
    await deck((r: number) => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = r; }, rel);
    await shot("2-the-buoy");
    await deck(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 180; });
    await shot("3-astern");
    await deck(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 0; });
    expect(errors).toEqual([]);
  });

  it("takes an order typed in the order line, and shows the master's answer", async () => {
    await page.fill("#cmd-input", "make for number one");
    await page.press("#cmd-input", "Enter");
    await page.waitForFunction(() => /make for number one/.test(document.querySelector("#words")!.textContent ?? ""), undefined, { timeout: 5000 });
    expect(ours(session.clock.world).order?.spec.kind).toBe("make-for");
    await shot("4-ordered");
    expect(errors).toEqual([]);
  });

  it("shows the wind dial by the binnacle, turning its wedge as the eye looks round; keeps the ribbon with the glass up; marks her head and her course on it (the user's UAT, 2026-12-17)", async () => {
    type R = { shown: boolean; head?: { x: number; pinned: number }; course?: { x: number; pinned: number } | null; by?: "captain" | "master" | null };
    type Dial = { wind: number; wedge: { from: number; to: number }; north: number; words: string; relative: string };
    // A function of the page's hooks, run in the page.
    const d = <T,>(fn: (h: DeckHandle & { windDial(): Dial | null; ribbon(): R }) => T) =>
      (page.evaluate as unknown as (expr: string) => Promise<T>)(`(${fn.toString()})(window.__deck)`);
    await deck(() => { const h = (window as unknown as { __deck: DeckHandle }).__deck; h.look.yaw = 0; h.look.pitch = -2; });
    await page.waitForTimeout(400);
    const ahead = (await d((h) => h.windDial()))!;
    const f = await deck(() => (window as unknown as { __deck: { latest(): { own: { heading: number }; wind: { from: number } } } }).__deck.latest()!);
    // The dial is drawn from the frame between the last two; the newest may differ by a gust's shift.
    expect(Math.abs(((ahead.wind - (f.wind.from - f.own.heading)) % 360 + 540) % 360 - 180)).toBeLessThan(4);
    expect((ahead.wedge.from + ahead.wedge.to) / 2).toBeCloseTo(0, 0);
    expect(ahead.words).toMatch(/^\d+ kn, force \d+$/);
    expect(ahead.relative.length).toBeGreaterThan(3);
    await deck(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 90; });
    await page.waitForFunction(() => { const w = (window as unknown as { __deck: { windDial(): Dial | null } }).__deck.windDial(); return !!w && Math.abs((w.wedge.from + w.wedge.to) / 2 - 90) < 1; }, undefined, { timeout: 5000 });
    // Her head is off the ribbon's span looking abeam: pinned to its left end. The course the level opens on is marked.
    expect((await d((h) => h.ribbon())).head!.pinned).toBe(-1);
    expect((await d((h) => h.ribbon())).course).not.toBeNull();
    // The order of the test before this one stands, "make for number one": the master steers for the buoy, and the mark
    // is his (T165). (T172 item 2: this test expected the captain's here, which the page never gave after that order.)
    expect((await d((h) => h.ribbon())).by).toBe("master");
    // A compass course is the captain's own: his mark, coral (T165).
    execute(session, `steer ${String(Math.round(ours(session.clock.world).ship.heading) % 360).padStart(3, "0")}`);
    execute(session, "wait 0.01");
    await page.waitForFunction(() => (window as unknown as { __deck: { ribbon(): { by?: string } } }).__deck.ribbon().by === "captain", undefined, { timeout: 10_000 });
    // Full and by, the master steers by the wind: his mark, pale blue with his word.
    execute(session, "full and by");
    execute(session, "wait 0.01");
    await page.waitForFunction(() => (window as unknown as { __deck: { ribbon(): { by?: string } } }).__deck.ribbon().by === "master", undefined, { timeout: 10_000 });
    await deck(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 0; });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(400);
    const glass = await d((h) => ({ ribbon: h.ribbon(), dial: h.windDial() }));
    expect(glass.ribbon.shown).toBe(true);
    expect(glass.ribbon.head!.pinned).toBe(0);
    expect(glass.dial!.wedge.to - glass.dial!.wedge.from).toBeLessThan(15);
    const wind = await page.evaluate(() => { const r = document.getElementById("wind")!.getBoundingClientRect(); return { w: r.width, h: r.height }; });
    expect(wind.w).toBeGreaterThan(40);
    await shot("4b-the-wind-dial-and-ribbon-in-the-glass");
    await page.keyboard.press("Tab");
    // The tests after this one were written for a ship making for number one (the brig comes out of the fog on that
    // course): the order is given again. While this test stopped at the captain's mark, it never reached "full and
    // by", and they passed by that accident (T172 item 2).
    execute(session, "make for number one");
    execute(session, "wait 0.01");
    expect(errors).toEqual([]);
  });

  it("puts her people at their posts, and when the captain's eye rests on them they step out of his line of sight (the-deck-drawn.md, model 8)", async () => {
    type W = { __deck: DeckHandle };
    expect(Object.keys(await deck(() => (window as unknown as W).__deck.crew())).length).toBeGreaterThan(10);
    // Look round until someone stands in the way, then hold the eye there.
    let found: { yaw: number; ids: string[] } | null = null;
    for (let yaw = -60; yaw <= 60 && !found; yaw += 6) {
      await deck((y: number) => { const d = (window as unknown as W).__deck; d.look.yaw = y; d.look.pitch = -4; }, yaw);
      await page.waitForTimeout(150);
      const ids = await deck(() => (window as unknown as W).__deck.inTheWay());
      if (ids.length) found = { yaw, ids };
    }
    expect(found).not.toBeNull();
    const before = await deck(() => (window as unknown as W).__deck.crew());
    await shot("4a-in-the-way");
    await page.waitForFunction(() => (window as unknown as W).__deck.inTheWay().length === 0, undefined, { timeout: 15_000 });
    const after = await deck(() => (window as unknown as W).__deck.crew());
    const moved = found!.ids.map((id) => Math.hypot(after[id]!.x - before[id]!.x, after[id]!.y - before[id]!.y));
    // Each steps only as far as clears the line of sight: a man near its edge, a few inches.
    expect(Math.max(...moved)).toBeGreaterThan(0.05);
    await shot("4a-stepped-aside");
    await deck(() => { const d = (window as unknown as W).__deck; d.look.yaw = 0; d.look.pitch = 0; });
    expect(errors).toEqual([]);
  });

  it("names only what is in the picture, each name whole in the window and none over another; keeps the sea out of her hull (T29)", async () => {
    type W = { __deck: DeckHandle };
    expect(await deck(() => (window as unknown as W).__deck.dryHulls)).toBeGreaterThanOrEqual(1);
    let named = 0;
    for (const yaw of [-90, -45, -20, 0, 20, 45, 90, 180]) {
      await deck((y: number) => { const d = (window as unknown as W).__deck; d.look.yaw = y; d.look.pitch = -2; }, yaw);
      await page.waitForTimeout(250);
      const boxes = await page.evaluate(() => [...document.querySelectorAll("#labels .label")].map((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, text: e.textContent }; }));
      const { w, h } = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
      named += boxes.length;
      for (const b of boxes) {
        expect(b.x, `${b.text} at ${yaw}`).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w, `${b.text} at ${yaw}`).toBeLessThanOrEqual(w);
        expect(b.y, `${b.text} at ${yaw}`).toBeGreaterThanOrEqual(30);
        expect(b.y + b.h, `${b.text} at ${yaw}`).toBeLessThanOrEqual(h);
      }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!, b = boxes[j]!;
        expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${a.text} over ${b.text}`).toBe(false);
      }
    }
    expect(named).toBeGreaterThan(0);
    await deck(() => { const d = (window as unknown as W).__deck; d.look.yaw = 0; d.look.pitch = 0; });
    expect(errors).toEqual([]);
  });

  it("puts the name of a thing clicked in the picture into the order line (first-person-view.md, P9)", async () => {
    type W = { __deck: DeckHandle };
    const rel = await deck(() => (window as unknown as W).__deck.bearingOf("no1")!.relative);
    await deck((r: number) => { (window as unknown as W).__deck.look.yaw = r; }, rel);
    await page.waitForTimeout(300);
    const at = await deck(() => (window as unknown as W).__deck.screenOfThing("no1"));
    expect(at).not.toBeNull();
    await page.fill("#cmd-input", "steer for");
    await page.mouse.move(at!.x, at!.y);
    await page.mouse.down();
    await page.mouse.up();
    expect(await page.inputValue("#cmd-input")).toMatch(/^steer for No\. 1/);
    await page.fill("#cmd-input", "");
    await deck(() => { (window as unknown as W).__deck.look.yaw = 0; });
    expect(errors).toEqual([]);
  });

  it("gives an order from the wheel: the right button held opens it, let go over an order to give it (first-person-view.md, P9)", async () => {
    await page.mouse.move(700, 400);
    await page.mouse.down({ button: "right" });
    expect(await page.evaluate(() => !(document.querySelector("#wheel") as HTMLElement).hidden)).toBe(true);
    await shot("4c-the-wheel");
    // Up and to the left: the last of the eight, "Your intentions?".
    await page.mouse.move(640, 340);
    await page.mouse.up({ button: "right" });
    expect(await page.evaluate(() => (document.querySelector("#wheel") as HTMLElement).hidden)).toBe(true);
    await page.waitForFunction(() => /> what are your intentions\?/.test(document.querySelector("#words")!.textContent ?? ""), undefined, { timeout: 5000 });
    expect(errors).toEqual([]);
  });

  it("runs the graphics bench on the cases asked for, keeps the report where the game runs, and leaves the eye as it was (bench.ts)", async () => {
    await deck(() => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = 33; l.pitch = 4; });
    const names = ["abeam to starboard", "without the sea", "everything hidden (the page's ceiling)"];
    const r = await deck((n: string[]) => (window as unknown as { __deck: DeckHandle }).__deck.bench({ names: n, settle: 0.2, measure: 1.2 }), names);
    expect(r.complete).toBe(true);
    expect(r.cases.map((c) => c.name)).toEqual(names);
    for (const c of r.cases) { expect(c.frames).toBeGreaterThan(0); expect(c.fps).toBeGreaterThan(0); }
    expect(r.cases[0]!.calls).toBeGreaterThan(r.cases[2]!.calls);
    expect(r.cases[2]!.calls).toBe(0);
    expect(r.saved!.startsWith(benchDir)).toBe(true);
    expect(JSON.parse(readFileSync(r.saved!, "utf8")).cases).toHaveLength(3);
    expect(await page.textContent("#bench-text")).toMatch(/Slowest five/);
    const look = await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.look);
    expect(look).toMatchObject({ yaw: 33, pitch: 4, glass: false });
    await page.click("#bench-close");
    expect(errors).toEqual([]);
  });

  it("filters the officers' words: the captain's orders alone, the officers and crew, or all", async () => {
    const shown = () => deck(() => (window as unknown as { __deck: DeckHandle }).__deck.shownWords());
    await page.click('#log-tabs button[data-filter="captain"]');
    const captain = await shown();
    expect(captain).toContain("> make for number one");
    expect(captain.every((l) => l.startsWith("> "))).toBe(true);
    await page.click('#log-tabs button[data-filter="officers"]');
    const officers = await shown();
    expect(officers.some((l) => /^Master: Make for No\. 1 buoy/.test(l))).toBe(true);
    expect(officers.some((l) => l.startsWith("> "))).toBe(false);
    await shot("4b-officers-only");
    await page.click('#log-tabs button[data-filter="all"]');
    expect((await shown()).length).toBeGreaterThan(officers.length);
    expect(errors).toEqual([]);
  });

  it("shows what is open under the Alerts filter, with a button for each answer, and the urgent at the top of the slate (T145)", async () => {
    const w = session.clock.world;
    w.officers.inquiry = { kind: "to-quarters", role: "first-lieutenant", nature: "danger", facts: { object: "x", name: "the brig" }, proposal: { kind: "quarters", beat: "to" }, at: w.t, matter: "e2e" };
    await page.waitForFunction(() => /\(1\)/.test(document.querySelector('#log-tabs button[data-filter="alerts"]')?.textContent ?? ""), undefined, { timeout: 10_000 });
    await page.click('#log-tabs button[data-filter="alerts"]');
    expect(await page.evaluate(() => (document.querySelector("#words") as HTMLElement).hidden)).toBe(true);
    const alert = await page.textContent("#alerts .alert.urgent p");
    expect(alert).toMatch(/^\[\d\d:\d\d\] First lieutenant: .*beat to quarters/i);
    expect(await page.evaluate(() => [...document.querySelectorAll("#alerts .alert button")].map((b) => b.textContent))).toEqual(["yes", "no"]);
    await page.waitForFunction(() => (document.querySelector("#slate")?.textContent ?? "").startsWith("⚑ ["), undefined, { timeout: 5_000 });
    await shot("t145-alerts");
    await page.click("#alerts .alert button:nth-of-type(2)");
    await page.waitForFunction(() => document.querySelector("#alerts .none")?.textContent === "Nothing open, sir.", undefined, { timeout: 10_000 });
    expect(w.officers.inquiry).toBeNull();
    expect((await page.textContent("#slate")) ?? "").not.toMatch(/^⚑/);
    await page.click('#log-tabs button[data-filter="all"]');
    expect(await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.shownWords())).toContain("> no");
    expect(errors).toEqual([]);
  });

  it("raises the glass level on the horizon wherever the eye was looking, and goes to the taffrail", async () => {
    await deck(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.pitch = -30; });
    await page.keyboard.press("Tab");
    const up = await deck(() => ({ ...(window as unknown as { __deck: DeckHandle }).__deck.look }));
    expect(up.glass).toBe(true);
    // A twentieth of a degree below level from the quarterdeck: the horizon in the middle of the glass.
    expect(up.pitch).toBeLessThan(0);
    expect(up.pitch).toBeGreaterThan(-0.15);
    await shot("5-glass");
    await page.keyboard.press("Tab");
    expect(await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.look.pitch)).toBe(-30);
    await deck(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.pitch = -2; });
    // Crossing the deck (stations.ts): Alt+S aft to the taffrail, the number pad's 8 forward, Alt+A and
    // Alt+D the quarterdeck's sides, Page Down round in turn; Alt+W with an order half typed still moves him
    // and types nothing.
    const station = () => deck(() => (window as unknown as { __deck: DeckHandle }).__deck.look.station);
    await page.keyboard.press("Alt+KeyS");
    expect(await station()).toBe(2);
    await shot("6-taffrail");
    await page.keyboard.press("Numpad8");
    expect(await station()).toBe(3);
    await page.keyboard.type("stee");
    await page.keyboard.press("Alt+KeyA");
    expect(await station()).toBe(0);
    expect(await page.inputValue("#cmd-input")).toBe("stee");
    await page.keyboard.press("Numpad6");
    expect(await station()).toBe(0);
    await page.fill("#cmd-input", "");
    await page.keyboard.press("Alt+KeyD");
    expect(await station()).toBe(1);
    await page.keyboard.press("PageDown");
    expect(await station()).toBe(2);
    // T116 (the user's UAT, 2026-12-19): crossing the deck with the glass up lowers it first, the eye looking where
    // it did before the glass came up, and it stays down at the new station until raised again.
    const lookNow = () => deck(() => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; return { glass: l.glass, pitch: l.pitch }; });
    await deck(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.pitch = -7; });
    await page.keyboard.press("Tab");
    expect((await lookNow()).glass).toBe(true);
    await page.keyboard.press("PageDown");
    expect(await station()).toBe(3);
    expect(await lookNow()).toEqual({ glass: false, pitch: -7 });
    expect(await page.evaluate(() => (document.querySelector("#glass-ring") as HTMLElement).hidden)).toBe(true);
    // Back aft to the taffrail, where the tests after this one start: the glass still down.
    await page.keyboard.press("Alt+KeyS");
    expect(await station()).toBe(2);
    expect((await lookNow()).glass).toBe(false);
    expect(errors).toEqual([]);
  });

  it("eases and steadies her pitch with F8, and tells the captain each setting (T4)", async () => {
    const h = () => deck(() => { const d = (window as unknown as { __deck: DeckHandle }).__deck; return { setting: d.look.steadied, shown: d.shownPitch() }; });
    expect((await h()).setting).toBe("full");
    await page.keyboard.press("F8");
    expect((await h()).setting).toBe("eased");
    await page.keyboard.press("F8");
    expect((await h()).setting).toBe("steady");
    // A guard against a hang, not a measure: the next drawn frame sets it, and under load a frame in software can take
    // seconds (the deck worker saw this time out at 2 s on a busy machine, 2026-12-18).
    await page.waitForFunction(() => (window as unknown as { __deck: DeckHandle }).__deck.shownPitch() === 0, undefined, { timeout: 8000 });
    expect((await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.words())).some((l) => l.startsWith("(Her pitch steadied"))).toBe(true);
    await page.keyboard.press("F8");
    expect((await h()).setting).toBe("full");
    expect(errors).toEqual([]);
  });

  it("steadies the glass while the left button is held on the picture, and lets it sway when let go", async () => {
    await page.keyboard.press("Tab");
    const steadiness = () => deck(() => (window as unknown as { __deck: DeckHandle }).__deck.steadiness());
    expect(await steadiness()).toBe(1);
    await page.mouse.move(700, 300);
    await page.mouse.down();
    await page.waitForFunction(() => (window as unknown as { __deck: DeckHandle }).__deck.steadiness() < 0.2, undefined, { timeout: 8000 });
    await page.mouse.up();
    await page.waitForFunction(() => (window as unknown as { __deck: DeckHandle }).__deck.steadiness() === 1, undefined, { timeout: 8000 });
    await page.keyboard.press("Tab");
    expect(errors).toEqual([]);
  });

  it("follows the game into the fog: No. 1 lost, its ghost drawn; her wake laid behind her as she goes (the-deck-drawn.md, model 3)", async () => {
    // Three minutes a minute at a time, so the page sees her at each and lays her wake.
    for (let i = 0; i < 3; i++) {
      const t = await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.latest()!.t);
      execute(session, "wait 1");
      await page.waitForFunction((t0) => (window as unknown as { __deck: DeckHandle }).__deck.latest()!.t > t0 + 30, t, { timeout: 10_000 });
      await page.waitForTimeout(200);
    }
    expect((await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.wakes())).own).toBeGreaterThanOrEqual(3);
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck: DeckHandle }).__deck;
      return d.ghosts().includes("no1");
    }, undefined, { timeout: 10_000 });
    await shot("7-lost-in-fog");
    expect(errors).toEqual([]);
  });

  it("sees the brig come out of the fog, drawn as a plain sail", async () => {
    execute(session, "wait 40");
    await page.waitForFunction(() => (window as unknown as { __deck: DeckHandle }).__deck.vessels().includes("sylphe"), undefined, { timeout: 10_000 });
    const rel = await deck(() => (window as unknown as { __deck: DeckHandle }).__deck.bearingOf("sylphe")!.relative);
    await deck((r: number) => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = r; }, rel);
    await shot("8-the-strange-sail");
    await page.keyboard.press("Tab");
    await shot("9-the-strange-sail-in-the-glass");
    await page.keyboard.press("Tab");
    expect(errors).toEqual([]);
  });

  it("pins a marker to the edge for the brig when she is astern of the eye, clear of the panels; a click names her and turns the eye to her; F3 hides it (edges.ts)", async () => {
    type W = { __deck: DeckHandle };
    const rel = await deck(() => (window as unknown as W).__deck.bearingOf("sylphe")!.relative);
    await deck((r: number) => { const d = (window as unknown as W).__deck; d.look.yaw = ((r + 180 + 540) % 360) - 180; d.look.pitch = -2; }, rel);
    const marker = () => page.evaluate(() => {
      const e = [...document.querySelectorAll("#labels .label.edge")].find((x) => /strange sail|Sylphe/i.test(x.textContent ?? ""));
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, text: e.textContent ?? "" };
    });
    const labelsNow = () => page.evaluate(() => [...document.querySelectorAll("#labels .label")].map((e) => `${e.className}: ${e.textContent}`));
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label.edge")].some((x) => /strange sail|Sylphe/i.test(x.textContent ?? "")), undefined, { timeout: 8000 })
      .catch(async () => { throw new Error(`no marker for the brig; labels: ${JSON.stringify(await labelsNow())}; things: ${JSON.stringify(await deck(() => (window as unknown as W).__deck.latest()!.things.map((t) => t.id)))}`); });
    await page.waitForTimeout(500);
    const m = await marker();
    expect(m).not.toBeNull();
    expect(m!.text).toMatch(/^◀ |▶$/);
    const { w, h } = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
    expect(m!.x).toBeGreaterThanOrEqual(0);
    expect(m!.x + m!.w).toBeLessThanOrEqual(w);
    expect(m!.y + m!.h).toBeLessThanOrEqual(h);
    const panels = await page.evaluate(() => ["slate", "log", "binnacle", "cmd"].map((id) => document.getElementById(id)!.getBoundingClientRect())
      .filter((r) => r.width > 0).map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height })));
    for (const p of panels) expect(m!.x < p.x + p.w && p.x < m!.x + m!.w && m!.y < p.y + p.h && p.y < m!.y + m!.h).toBe(false);
    await shot("9a-the-brig-astern-marked");
    await page.fill("#cmd-input", "make for");
    await page.mouse.move(m!.x + m!.w / 2, m!.y + m!.h / 2);
    await page.mouse.down();
    await page.mouse.up();
    // Her letter, while she is a stranger (T150), else her name.
    expect(await page.inputValue("#cmd-input")).toMatch(/^make for (the strange sail|Sylphe|[A-Z]{1,2}\s*$)/i);
    const yaw = await deck(() => (window as unknown as W).__deck.look.yaw);
    expect(Math.abs(((yaw - rel + 540) % 360) - 180)).toBeLessThan(5);
    await page.fill("#cmd-input", "");
    await deck((r: number) => { (window as unknown as W).__deck.look.yaw = ((r + 180 + 540) % 360) - 180; }, rel);
    await page.keyboard.press("F3");
    await page.waitForTimeout(200);
    expect(await marker()).toBeNull();
    await page.keyboard.press("F3");
    await deck(() => { (window as unknown as W).__deck.look.yaw = 0; });
    expect(errors).toEqual([]);
  });

  it("marks a buoy the ship knows at the edge when it is out of the picture, and out of the glass's field (the coordinator, 2026-12-18: what the captain knows does not vanish for the picture)", async () => {
    type W = { __deck: DeckHandle };
    // A buoy the frame carries now: in sight, or lost in the fog behind her (a "last seen" ghost); marked either way.
    type F = { own: { heading: number }; things: { id: string; kind: string; name: string; dx: number; dy: number }[]; ghosts: { id: string; kind: string; name: string; dx: number; dy: number }[] };
    await page.waitForFunction(() => { const f = (window as unknown as { __deck: { latest(): F | null } }).__deck.latest(); return !!f && [...f.things, ...f.ghosts].some((t) => t.kind === "mark"); }, undefined, { timeout: 8000 });
    const { rel, name } = await deck(() => {
      const f = (window as unknown as { __deck: { latest(): F } }).__deck.latest(), b = [...f.things, ...f.ghosts].find((t) => t.kind === "mark")!;
      return { rel: ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180, name: b.name };
    });
    const buoyMarker = () => page.evaluate((n: string) => [...document.querySelectorAll("#labels .label.edge")].some((x) => (x.textContent ?? "").toLowerCase().includes(n.toLowerCase())), name);
    // Looking away from it: a marker at the edge.
    await deck((r: number) => { const d = (window as unknown as W).__deck; d.look.yaw = ((r + 180 + 540) % 360) - 180; d.look.pitch = -2; }, rel);
    await page.waitForFunction((n: string) => [...document.querySelectorAll("#labels .label.edge")].some((x) => (x.textContent ?? "").toLowerCase().includes(n.toLowerCase())), name, { timeout: 8000 });
    // The glass up, forty degrees off it: in the picture's width but outside the glass's round field, still marked.
    await deck((r: number) => { const d = (window as unknown as W).__deck; d.look.yaw = ((r + 40 + 540) % 360) - 180; }, rel);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(600);
    expect(await buoyMarker()).toBe(true);
    await page.keyboard.press("Tab");
    await deck(() => { const d = (window as unknown as W).__deck; d.look.yaw = 0; d.look.pitch = -2; });
    expect(errors).toEqual([]);
  });

  it("goes below to the chart: the sheet drawn with its buoys and pencil, the orders beside it; and comes back on deck (the-chart-table.md, CT2, CT7)", async () => {
    const below = () => page.evaluate(() => !(document.querySelector("#below") as HTMLElement).hidden);
    // With the clock stopped the walk is refused, and he is told so in the middle of the view, whatever the words panel is showing (T231).
    const refused = async (go: string) => {
      const n = session.history.filter((h) => h.line === go).length;
      await page.click('#log-tabs button[data-filter="captain"]');
      await page.keyboard.press("F6");
      await page.waitForFunction((g) => { const e = document.querySelector("#ladder") as HTMLElement; return !e.hidden && e.textContent === `The clock is stopped, and the walk takes time: resume first, then ${g}.`; }, go, { timeout: 10_000 });
      expect(session.history.filter((h) => h.line === go).length, "F6 is in the log all the same").toBe(n + 1);
      await page.click('#log-tabs button[data-filter="all"]');
    };
    execute(session, "pause");
    await page.waitForTimeout(300);
    await refused("go below");
    await shot("9b-the-walk-refused");
    expect(await below()).toBe(false);
    // The clock going on, F6 sends "go below" through the order line, so it is in the command log (the user, 2026-12-17).
    execute(session, "resume");
    await page.waitForFunction(() => (document.querySelector("#ladder") as HTMLElement).hidden, undefined, { timeout: 10_000 });
    const went = session.history.filter((h) => h.line === "go below").length;
    await page.keyboard.press("F6");
    for (let i = 0; i < 50 && session.history.filter((h) => h.line === "go below").length === went; i++) await page.waitForTimeout(100);
    expect(session.history.filter((h) => h.line === "go below").length).toBe(went + 1);
    // The walk shown in the middle of the view, with its count (T152).
    await page.waitForFunction(() => /^Walking from the deck to your cabin\.\.\. \d+$/.test((window as unknown as { __deck: { ladder: () => string | null } }).__deck.ladder() ?? ""), undefined, { timeout: 5000 });
    execute(session, "wait 1");
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck: { chart: () => { printed: unknown[]; pencil: unknown[] } | null; chartDraws: number } }).__deck;
      return !(document.querySelector("#chart") as HTMLElement).hidden && (d.chart()?.pencil.length ?? 0) > 0 && d.chartDraws > 0;
    }, undefined, { timeout: 5000 });
    const chart = await page.evaluate(() => (window as unknown as { __deck: { chart: () => { printed: { id: string }[] } } }).__deck.chart());
    expect(chart.printed.map((p) => p.id)).toEqual(["no1", "no2"]);
    // Her head by the tell-tale and the log as last hove, for the panel under the rose (T153).
    const rose = await page.evaluate(() => (window as unknown as { __deck: { chart: () => { heading?: number; log?: { kn: number } } } }).__deck.chart());
    expect(rose.heading).toBeTypeOf("number");
    expect(rose.log?.kn).toBeTypeOf("number");
    expect(await page.textContent("#chart-orders")).toContain("Make for the buoys");
    // The sheet is drawn: the canvas is no longer bare paper.
    const inked = await page.evaluate(() => {
      const c = document.querySelector("#chart") as HTMLCanvasElement, g = c.getContext("2d")!;
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let dark = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i]! < 120) dark++;
      return dark;
    });
    expect(inked).toBeGreaterThan(200);
    await shot("10-chart");
    // Dragging moves the sheet.
    const draws = await page.evaluate(() => (window as unknown as { __deck: { chartDraws: number } }).__deck.chartDraws);
    await page.mouse.move(600, 400); await page.mouse.down(); for (const k of [1, 2, 3, 4]) await page.mouse.move(600 + 25 * k, 400 + 12 * k); await page.mouse.up();
    await page.waitForFunction((n) => (window as unknown as { __deck: { chartDraws: number } }).__deck.chartDraws > n, draws, { timeout: 5000 });
    // A right-button drag pans under the eraser, from on a mark, and rubs nothing out (T166).
    {
      type E = { __deck: { chart: () => { pencil: { id: string }[] }; chartTool(t: string): void; chartScreen(id: string): { px: number; py: number } | null } };
      const first = await page.evaluate(() => { const d = (window as unknown as E).__deck; d.chartTool("eraser"); const id = d.chart().pencil[0]!.id; return { id, n: d.chart().pencil.length, at: d.chartScreen(id)! }; });
      const r = await page.evaluate(() => { const b = document.querySelector("#chart")!.getBoundingClientRect(); return { x: b.left, y: b.top }; });
      await page.mouse.move(r.x + first.at.px, r.y + first.at.py);
      await page.mouse.down({ button: "right" });
      for (const k of [1, 2, 3, 4]) await page.mouse.move(r.x + first.at.px + 20 * k, r.y + first.at.py + 10 * k);
      await page.mouse.up({ button: "right" });
      const after = await page.evaluate((id) => { const d = (window as unknown as E).__deck; return { n: d.chart().pencil.length, at: d.chartScreen(id) }; }, first.id);
      expect(after.n).toBe(first.n);
      expect(Math.hypot(after.at!.px - first.at.px, after.at!.py - first.at.py)).toBeGreaterThan(40);
      await page.evaluate(() => (window as unknown as E).__deck.chartTool("move"));
    }
    // The rule (CT8): a leg from her plotted position fills the order line with its order.
    type D = { __deck: { chart: () => { pencil: { id: string; kind: string; t: number }[] }; chartTool(t: string): void; chartScreen(id: string): { px: number; py: number } | null; chartLegs: number } };
    const own = await page.evaluate(() => {
      const d = (window as unknown as D).__deck, ps = d.chart().pencil.filter((m) => m.kind === "position").sort((a, b) => b.t - a.t);
      d.chartTool("rule");
      return { first: ps[ps.length - 1]!.id, at: d.chartScreen(ps[0]!.id)! };
    });
    await page.mouse.move(own.at.px, own.at.py); await page.mouse.down();
    for (const k of [1, 2, 3, 4, 5]) await page.mouse.move(own.at.px + 30 * k, own.at.py - 16 * k);
    await page.mouse.up();
    expect(await page.evaluate(() => (document.querySelector("#cmd-input") as HTMLInputElement).value)).toMatch(/^set a course [NESW][A-Za-z ]* \d+(\.\d)? (cables?|miles?)$/);
    expect(await page.evaluate(() => (window as unknown as D).__deck.chartLegs)).toBe(1);
    await shot("10b-ruled");
    // The eraser: a click on her first plotted position rubs it out, by a command the game keeps.
    const first = await page.evaluate((id) => { const d = (window as unknown as D).__deck; d.chartTool("eraser"); return d.chartScreen(id)!; }, own.first);
    await page.mouse.move(first.px, first.py); await page.mouse.down(); await page.mouse.up();
    await page.waitForFunction((id) => !(window as unknown as D).__deck.chart().pencil.some((m) => m.id === id), own.first, { timeout: 5000 });
    // Rub out all the pencil, from the list.
    await page.evaluate(() => { const sel = document.querySelector("#chart-rubout") as HTMLSelectElement; sel.value = "erase all"; sel.dispatchEvent(new Event("change")); });
    await page.waitForFunction(() => (window as unknown as D).__deck.chart().pencil.length === 0, undefined, { timeout: 5000 });
    // At the chart too, the refusal is before his eyes (T231).
    execute(session, "pause");
    await page.waitForTimeout(300);
    await refused("go on deck");
    await shot("12-the-climb-refused");
    execute(session, "resume");
    await page.keyboard.press("F6");
    for (let i = 0; i < 50 && session.history.filter((h) => h.line === "go on deck").length < 2; i++) await page.waitForTimeout(100);
    await page.waitForFunction(() => /^Climbing from your cabin to the deck\.\.\. \d+$/.test((window as unknown as { __deck: { ladder: () => string | null } }).__deck.ladder() ?? ""), undefined, { timeout: 5000 });
    execute(session, "wait 1");
    await page.waitForFunction(() => (document.querySelector("#below") as HTMLElement).hidden, undefined, { timeout: 5000 });
    expect(await below()).toBe(false);
    expect(errors).toEqual([]);
  });

  it("sizes the officers' words by dragging the corner, folds them with Alt+O, and keeps both over a reload (panel.ts; the user's UAT, 2026-12-17)", async () => {
    type P = { __deck: { panel(): { w: number; h: number; collapsed: boolean } } };
    const before = await page.evaluate(() => (window as unknown as P).__deck.panel());
    const grip = await page.evaluate(() => { const r = document.getElementById("log-grip")!.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(grip.x, grip.y);
    await page.mouse.down();
    await page.mouse.move(grip.x + 120, grip.y - 80);
    await page.mouse.move(grip.x + 130, grip.y - 90);
    await page.mouse.up();
    const dragged = await page.evaluate(() => (window as unknown as P).__deck.panel());
    expect(dragged.w).toBeLessThan(before.w - 100);
    expect(dragged.h).toBeLessThan(before.h - 60);
    const box = await page.evaluate(() => document.getElementById("log")!.getBoundingClientRect().width);
    expect(Math.abs(box - dragged.w)).toBeLessThan(2);
    await page.keyboard.press("Alt+O");
    expect((await page.evaluate(() => (window as unknown as P).__deck.panel())).collapsed).toBe(true);
    const shown = await page.evaluate(() => [...document.querySelectorAll("#words p")].filter((p) => !(p as HTMLElement).hidden).length);
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThanOrEqual(6);
    await shot("13-the-words-folded");
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.renders > 2; }, undefined, { timeout: 30_000 });
    const after = await page.evaluate(() => (window as unknown as P).__deck.panel());
    expect(after).toEqual({ ...dragged, collapsed: true });
    // Back as it was for anything after.
    await page.keyboard.press("Alt+O");
    await page.evaluate(() => localStorage.removeItem("deck.words"));
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the eraser on the first command's chart in the browser (the user's UAT, 2026-12-18)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  type D = { __deck: { chart: () => { pencil: { id: string; kind: string; t: number }[]; sheet: unknown } | null; chartScreen(id: string): { px: number; py: number } | null; chartDraws: number } };

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    // The first command prints nothing on the chart: what is on it is the master's pencil.
    session = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
    execute(session, "resume"); // the walk takes time (T231)
    execute(session, "go below");
    execute(session, "wait 100");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as D).__deck;
      return !!d && !(document.querySelector("#chart") as HTMLElement).hidden && (d.chart()?.pencil.length ?? 0) > 1 && d.chartDraws > 0;
    }, undefined, { timeout: 30_000 });
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("her own track and positions in red ink, heavier than the pencil (the user's UAT, 2026-12-18)", async () => {
    const red = await page.evaluate(() => {
      const c = document.querySelector("#chart") as HTMLCanvasElement, g = c.getContext("2d")!;
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i]! > 120 && d[i]! - d[i + 1]! > 60 && d[i]! - d[i + 2]! > 60) n++;
      return n;
    });
    expect(red).toBeGreaterThan(40);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "10c-own-track.png") }); }
  });

  it("the eraser lights the line under the pointer, and a click on a track's middle rubs out its later position, at two zooms (the user's direction, 2026-12-18)", async () => {
    type P = { id: string; t: number };
    const positions = async () => page.evaluate(() => (window as unknown as D).__deck.chart()!.pencil.filter((m) => m.kind === "position").sort((a, b) => a.t - b.t).map((m) => ({ id: m.id, t: m.t })));
    const middle = async (a: P, b: P) => page.evaluate(([x, y]) => { const d = (window as unknown as D).__deck, p = d.chartScreen(x)!, q = d.chartScreen(y)!; return { px: (p.px + q.px) / 2, py: (p.py + q.py) / 2 }; }, [a.id, b.id] as [string, string]);
    const blue = () => page.evaluate(() => {
      const c = document.querySelector("#chart") as HTMLCanvasElement, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 2]! > 150 && d[i + 2]! - d[i]! > 80) n++;
      return n;
    });
    await page.click('#chart-tools button[data-tool="eraser"]');
    for (const zoom of [0, -600]) {
      if (zoom) { await page.mouse.move(700, 430); await page.mouse.wheel(0, zoom); await page.waitForTimeout(300); }
      const ps = await positions();
      expect(ps.length, "positions plotted").toBeGreaterThan(1);
      const [a, b] = [ps.at(-2)!, ps.at(-1)!], mid = await middle(a, b);
      await page.mouse.move(mid.px, mid.py + 3);
      await page.waitForTimeout(200);
      expect(await blue(), "the line under the pointer lit").toBeGreaterThan(20);
      await page.mouse.click(mid.px, mid.py + 3);
      await page.waitForFunction((id) => !(window as unknown as D).__deck.chart()!.pencil.some((m) => m.id === id), b.id, { timeout: 15_000 });
      expect((await positions()).some((p) => p.id === a.id), "the earlier position stays").toBe(true);
    }
  });

  it("the Eraser button chosen with the mouse, a click on a mark or on its words rubs it out", async () => {
    await page.click('#chart-tools button[data-tool="eraser"]');
    // Back out to the whole sheet (the check before zoomed in), then marks on the screen, well clear of its edges.
    await page.mouse.move(700, 430); await page.mouse.wheel(0, 600); await page.waitForTimeout(300);
    const marks = await page.evaluate(() => {
      const d = (window as unknown as D).__deck;
      const on = d.chart()!.pencil.map((m) => ({ id: m.id, p: d.chartScreen(m.id) })).filter((x) => !!x.p && x.p.px > 60 && x.p.px < 1200 && x.p.py > 60 && x.p.py < 760);
      // Marks standing clear of the others: a stranger is pencilled again as more of her is made out (T144), and a mark
      // within a few pixels of another is the other's to take as much as its own.
      return on.filter((x) => on.every((y) => y === x || Math.hypot(y.p!.px - x.p!.px, y.p!.py - x.p!.py) > 40)).map((x) => x.id);
    });
    expect(marks.length, "two marks on the screen").toBeGreaterThan(1);
    // On the mark itself.
    const first = await page.evaluate((id) => (window as unknown as D).__deck.chartScreen(id)!, marks[0]!);
    await page.mouse.click(first.px, first.py);
    await page.waitForFunction((id) => !(window as unknown as D).__deck.chart()!.pencil.some((m) => m.id === id), marks[0]!, { timeout: 15_000 });
    // On the time written beside it, as a captain points at a mark.
    const second = await page.evaluate((id) => (window as unknown as D).__deck.chartScreen(id)!, marks[1]!);
    await page.mouse.click(second.px + 24, second.py + 12);
    await page.waitForFunction((id) => !(window as unknown as D).__deck.chart()!.pencil.some((m) => m.id === id), marks[1]!, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the coast on the chart in the browser (the-coast.md, CS9)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    // The raid, in the bay of Saint-Brieuc on its old French chart: the lead kept going a few minutes, then below.
    session = createSession(raidLevel(1), { scenario: "raid", seed: 1, autoPause: false });
    execute(session, "keep the lead going");
    execute(session, "wait 4");
    execute(session, "resume"); // the walk takes time (T231)
    execute(session, "go below");
    execute(session, "wait 1");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck?: { chart: () => { pencil: unknown[] } | null; chartDraws: number } }).__deck;
      return !!d && (d.chart()?.pencil.length ?? 0) > 0 && d.chartDraws > 0;
    }, undefined, { timeout: 30_000 });
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("prints the old chart's coast within the neat line, the soundings and rocks in ink, and the casts in pencil", async () => {
    type D = { __deck: { chartCoast: () => { soundings: unknown[]; shore: number[] } | null; chart: () => { casts?: unknown[]; sheet: unknown } | null; chartDraws: number } };
    await page.waitForFunction(() => {
      const d = (window as unknown as D).__deck;
      return !!d && !(document.querySelector("#chart") as HTMLElement).hidden && !!d.chartCoast() && (d.chart()?.casts?.length ?? 0) > 0 && d.chartDraws > 0;
    }, undefined, { timeout: 30_000 });
    const got = await page.evaluate(() => { const d = (window as unknown as D).__deck; return { soundings: d.chartCoast()!.soundings.length, shore: d.chartCoast()!.shore.length, casts: d.chart()!.casts!.length }; });
    expect(got.soundings).toBeGreaterThan(0);
    expect(got.shore).toBeGreaterThan(0);
    expect(got.casts).toBeGreaterThan(2);
    // The sheet is inked: the coast's figures and the pencil, not bare paper.
    const inked = await page.evaluate(() => {
      const c = document.querySelector("#chart") as HTMLCanvasElement, g = c.getContext("2d")!;
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let dark = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i]! < 120) dark++;
      return dark;
    });
    expect(inked).toBeGreaterThan(200);
    if (SHOTS) {
      mkdirSync(SHOTS, { recursive: true });
      await page.waitForTimeout(400);
      await page.screenshot({ path: join(SHOTS, "11-chart-coast.png") });
    }
    expect(errors).toEqual([]);
  });

  // The user's UAT of the chart table (T228), with the real mouse.
  type C = { __deck: { chart: () => { pencil: { id: string; kind: string; t: number }[] }; chartTool(t: string): void; chartScreen(id: string): { px: number; py: number } | null; chartLegs: number; chartDraws: number } };
  const blueInk = () => page.evaluate(() => {
    const c = document.querySelector("#chart") as HTMLCanvasElement, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2]! > 150 && d[i + 2]! - d[i]! > 80) n++;
    return n;
  });
  const herPlace = () => page.evaluate(() => { const d = (window as unknown as C).__deck, m = d.chart().pencil.filter((x) => x.kind === "position").sort((a, b) => b.t - a.t)[0]!; return { id: m.id, ...d.chartScreen(m.id)! }; });
  const legs = () => page.evaluate(() => (window as unknown as C).__deck.chartLegs);
  const rightDrag = async (x: number, y: number, dx: number, dy: number) => {
    await page.mouse.move(x, y); await page.mouse.down({ button: "right" });
    for (const k of [1, 2, 3, 4]) await page.mouse.move(x + (dx * k) / 4, y + (dy * k) / 4);
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(200);
  };

  it("a drag of the right button moves the sheet from anywhere at the table, and opens no menu (T228)", async () => {
    await page.evaluate(() => { const w = window as unknown as { menus: string[] }; w.menus = []; window.addEventListener("contextmenu", (e) => { const id = (e.target as HTMLElement).closest("[id]")?.id ?? "?"; setTimeout(() => { if (!e.defaultPrevented) w.menus.push(id); }, 0); }, true); });
    for (const on of ["#chart", "#chart-orders", "#chart-tools", "#clock"]) {
      const at = await page.evaluate((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return s === "#chart" ? { x: 800, y: 300 } : { x: r.left + r.width / 2, y: r.top + Math.min(12, r.height / 2) }; }, on);
      const was = await herPlace();
      await rightDrag(at.x, at.y, 60, 40);
      const now = await herPlace();
      expect(Math.round(now.px - was.px), `${on}: the sheet dragged across`).toBe(60);
      expect(Math.round(now.py - was.py), `${on}: and down`).toBe(40);
      await rightDrag(800, 300, -60, -40);
    }
    expect(await page.evaluate(() => (window as unknown as { menus: string[] }).menus)).toEqual([]);
    expect(await legs()).toBe(0);
  });

  it("keeps the set of sailing directions he is reading open, one at a time, until he shuts it (T228)", async () => {
    const open = () => page.evaluate(() => [...document.querySelectorAll("#chart-orders details")].flatMap((d, i) => ((d as HTMLDetailsElement).open ? [i] : [])));
    const press = async (i: number) => { await page.evaluate((k) => (document.querySelectorAll("#chart-orders details summary")[k] as HTMLElement).click(), i); await page.waitForTimeout(100); };
    expect(await open()).toEqual([]);
    await press(0);
    expect(await open()).toEqual([0]);
    const top = await page.evaluate(() => { const p = document.querySelector("#chart-orders")!; p.scrollTop = 40; return p.scrollTop; });
    // The game goes on: the chart is sent again, with more in its orders and its pencil.
    const was = (await herPlace()).id;
    execute(session, "wait 35");
    await page.waitForFunction((id) => (window as unknown as C).__deck.chart().pencil.some((m) => m.kind === "position" && Number(m.id) > Number(id)), was, { timeout: 15_000 });
    await page.waitForTimeout(300);
    expect(await open()).toEqual([0]);
    expect(await page.evaluate(() => document.querySelector("#chart-orders")!.scrollTop)).toBe(top);
    await press(1);
    expect(await open()).toEqual([1]);
    await press(1);
    expect(await open()).toEqual([]);
  });

  it("rules from the ship to the pointer, lights a line under any tool, rubs it out by a right click, and rules it again on Ctrl+Z (T228)", async () => {
    await page.click('#chart-tools button[data-tool="rule-ship"]');
    const own = await herPlace(), far = { x: own.px + 190, y: own.py - 120 }, mid = { x: own.px + 95, y: own.py - 60 };
    // No button down: the readout gives her bearing and distance to the pointer.
    await page.mouse.move(far.x - 40, far.y); await page.mouse.move(far.x, far.y);
    await page.waitForFunction(() => /^[NESW][A-Za-z ]*, .+ from her place at \d\d:\d\d$/.test(document.querySelector("#chart-readout")!.textContent ?? ""), undefined, { timeout: 5000 });
    expect(await legs()).toBe(0);
    await page.mouse.click(far.x, far.y);
    expect(await legs()).toBe(1);
    expect(await page.evaluate(() => (document.querySelector("#cmd-input") as HTMLInputElement).value)).toMatch(/^(set a course|make for) /);
    if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: join(SHOTS, "11b-ruled-from-the-ship.png") }); }
    // Under Move, the line lights beneath the pointer, and goes out off it.
    await page.click('#chart-tools button[data-tool="move"]');
    await page.mouse.move(mid.x, mid.y + 3); await page.waitForTimeout(250);
    expect(await blueInk(), "lit under the pointer").toBeGreaterThan(200);
    // A right drag begun on the line moves the sheet and rubs nothing out.
    await rightDrag(mid.x, mid.y, 50, 30);
    expect(await legs()).toBe(1);
    await rightDrag(mid.x + 50, mid.y + 30, -50, -30);
    // A right click on it rubs it out; one where nothing is lit does nothing.
    await page.mouse.move(mid.x, mid.y + 2); await page.waitForTimeout(200);
    await page.mouse.click(mid.x, mid.y + 2, { button: "right" });
    expect(await legs()).toBe(0);
    await page.keyboard.press("Control+z");
    expect(await legs()).toBe(1);
    // The rule between two points, as before.
    await page.click('#chart-tools button[data-tool="rule"]');
    await page.mouse.move(700, 600); await page.mouse.down(); for (const k of [1, 2, 3]) await page.mouse.move(700 + 40 * k, 600 + 10 * k); await page.mouse.up();
    expect(await legs()).toBe(2);
    // One of the master's marks goes by the right button too, by a command the game keeps.
    const place = await herPlace();
    await page.mouse.move(place.px + 1, place.py + 1); await page.waitForTimeout(200);
    await page.mouse.click(place.px, place.py, { button: "right" });
    await page.waitForFunction((id) => !(window as unknown as C).__deck.chart().pencil.some((m) => m.id === id), place.id, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the land from the quarterdeck in the browser (the-coast.md, CS11)", () => {
  let browser: Browser, page: Page, server: VizServer, toward = 0;
  const errors: string[] = [];

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    const { landOf, landPlace } = await import("../../src/present/land.ts");
    const session = createSession(raidLevel(1), { scenario: "raid", seed: 1, autoPause: false });
    // The nearest land standing ten metres above the water, as a bearing off her bow, to look at.
    const w = session.clock.world, sheet = landOf(w)!, at = landPlace(w)!;
    let best = Infinity, bearing = 0;
    for (let j = 0; j < sheet.rows; j++) for (let i = 0; i < sheet.cols; i++) {
      if (sheet.height[j * sheet.cols + i]! / 10 - at.tide < 10) continue;
      const e = at.dx + (i + 0.5) * sheet.cell, n = at.dy + (j + 0.5) * sheet.cell, d = Math.hypot(e, n);
      if (d < best) { best = d; bearing = Math.atan2(e, n); }
    }
    // She is set down two kilometres off it, well inside the day's seven: the picture is of the land, not the haze.
    const me = ours(w).ship;
    me.x += Math.sin(bearing) * (best - 2000); me.y += Math.cos(bearing) * (best - 2000);
    toward = (bearing * 180) / Math.PI - me.heading;
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck?: DeckHandle }).__deck;
      return !!d && d.connected && d.framesIn > 0 && d.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("draws the land where it lies from her, and no errors", async () => {
    const latest = await page.evaluate(() => (window as unknown as { __deck: { latest(): { land?: unknown } | null } }).__deck.latest()!.land);
    expect(latest).toBeDefined();
    await page.evaluate((r: number) => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = ((r % 360) + 540) % 360 - 180; }, toward);
    await page.waitForTimeout(800);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "12-the-land.png") }); }
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("quit from the deck page, in the game as the terminal runs it (the user's UAT, 2026-12-17)", () => {
  let browser: Browser;
  let page: Page;
  let game: ChildProcessWithoutNullStreams;
  let said = "";
  const heard = (re: RegExp, ms = 60_000) => new Promise<void>((done, fail) => {
    const end = Date.now() + ms;
    const look = () => { if (re.test(said)) done(); else if (Date.now() > end) fail(new Error(`not heard ${re}: ${said.slice(-800)}`)); else setTimeout(look, 100); };
    look();
  });

  beforeAll(async () => {
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "out-and-back", "--seed", "1", "--viz", "0", "--no-save", "--offline", "--no-journal"], { cwd: mkdtempSync(join(tmpdir(), "deck-quit-")) });
    game.stdout.on("data", (b: Buffer) => { said += b.toString(); });
    game.stderr.on("data", (b: Buffer) => { said += b.toString(); });
    await heard(/Play: (\S+)/);
    const url = /Play: (\S+)/.exec(said)![1]!;
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
    await page.goto(url);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    if (game && game.exitCode === null) game.kill();
  });

  it("quit in the level goes back to the level menu, told on the page; quit at the menu ends the game", async () => {
    const words = () => page.evaluate(() => document.querySelector("#words")!.textContent ?? "");
    await page.fill("#cmd-input", "quit");
    await page.press("#cmd-input", "Enter");
    await page.waitForFunction(() => /Level ended: back at the level menu/.test(document.querySelector("#words")!.textContent ?? ""), undefined, { timeout: 30_000 });
    await heard(/quit \(from the visualizer\)[\s\S]*level> /);
    // The menu is shown on the page as well.
    expect(await words()).toMatch(/Free sailing/);
    const exited = new Promise<number | null>((done) => game.on("exit", (code) => done(code)));
    await page.fill("#cmd-input", "quit");
    await page.press("#cmd-input", "Enter");
    await page.waitForFunction(() => /The game is ended/.test(document.querySelector("#words")!.textContent ?? ""), undefined, { timeout: 30_000 });
    expect(await exited).toBe(0);
  }, 120_000);
});

describe.skipIf(!RUN)("the quarterdeck at night: what the ship knows, drawn (the user's UAT, 2026-12-17)", () => {
  let browser: Browser, page: Page, server: VizServer, resend: (boat: object | null) => void = () => {};
  const errors: string[] = [];

  beforeAll(async () => {
    const { landingLevel } = await import("../../src/cli/landing-level.ts");
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const w = landingLevel(1);
    while (w.t < 13 * 3600) stepWorld(w); // nine at night, the moon dark
    const me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Brig", preset: "topsails", heading: 90, speedKn: 0, x: me.x + 4000, y: me.y, weatherliness: 0.5 } as never);
    const session = createSession(w, { scenario: "landing", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    // The master's doubt of his reckoning (ce's `reckoned.doubt`, metres): two miles where the frame has none yet.
    await page.routeWebSocket(/\/pov$/, (ws) => {
      // With the clock standing the game sends no new frame: the last one sent again, a moment later, with a boat put in it.
      let last = "", later = 0;
      resend = (boat) => { const x = JSON.parse(last) as { frame: { t: number; things: object[] } }; x.frame.t += 0.01 * ++later; if (boat) x.frame.things.push(boat); ws.send(JSON.stringify(x)); };
      const server = ws.connectToServer();
      server.onMessage((m) => {
        const msg = JSON.parse(String(m)) as { type: string; frame?: { reckoned?: { doubt?: number } } };
        if (msg.type === "pov" && msg.frame?.reckoned && msg.frame.reckoned.doubt === undefined) msg.frame.reckoned.doubt = 3700;
        if (msg.type === "pov") last = JSON.stringify(msg);
        ws.send(JSON.stringify(msg));
      });
      ws.onMessage((m) => server.send(m));
    });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("names the stranger seen only by her light \"a light\", and draws the shore as charted, laid off from the reckoning", async () => {
    await page.evaluate(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 90; });
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label")].some((l) => /^A light/.test(l.textContent ?? "")), undefined, { timeout: 10_000 });
    await page.waitForFunction(() => (window as unknown as { __deck: { charted(): { shown: boolean; points: number } } }).__deck.charted().shown, undefined, { timeout: 10_000 });
    const charted = await page.evaluate(() => (window as unknown as { __deck: { charted(): { shown: boolean; points: number } } }).__deck.charted());
    expect(charted.points).toBeGreaterThan(10);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "14-night.png") }); }
    expect(errors).toEqual([]);
  });

  it("shows a dark boat close to as a dim shape on black water, not glowing, and nothing where the watch has lost her (T221)", async () => {
    // The eye over the starboard rail, looking down at a boat twelve metres off the beam; the page's words out of the picture.
    await page.evaluate(() => { const s = document.createElement("style"); s.id = "bare"; s.textContent = "body > *:not(canvas):not(#view) { visibility: hidden !important }"; document.head.append(s); });
    const own = await page.evaluate(() => (window as unknown as { __deck: { latest(): { own: { heading: number } } } }).__deck.latest().own.heading), h = (own * Math.PI) / 180;
    const at = async (air: number | null): Promise<string> => {
      resend(air === null ? null : { id: "boat-x", kind: "vessel", name: "the cutter", shape: "cutter", dx: 12 * Math.cos(h), dy: -12 * Math.sin(h), heading: own, height: 5.9, clarity: air, air, hidden: 0, range: 0, boat: { going: "oars", oars: 8 } });
      await page.waitForFunction((want) => (window as unknown as { __deck: { latest(): { things: { id: string; air: number }[] } } }).__deck.latest().things.find((t) => t.id === "boat-x")?.air === (want ?? undefined), air, { timeout: 10_000 });
      await page.waitForTimeout(500);
      return Buffer.from(await page.screenshot({})).toString("base64");
    };
    // Up above the rail, and turned until she is in the middle of the picture.
    await page.evaluate((hh) => { const d = (window as unknown as { __deck: DeckHandle & { eyeOff: number[] | null } }).__deck; d.eyeOff = [4 * Math.cos(hh), 2, 4 * Math.sin(hh)]; Object.assign(d.look, { yaw: 90, pitch: -25, station: 0 }); }, h);
    await at(0.95);
    for (let k = 0; k < 6; k++) { await page.evaluate(() => { const d = (window as unknown as { __deck: DeckHandle & { screenOfThing(id: string): { x: number; y: number } | null } }).__deck, p = d.screenOfThing("boat-x"); if (p) { d.look.yaw += (p.x - 700) * 0.05; d.look.pitch -= (p.y - 330) * 0.05; } }); await page.waitForTimeout(250); }
    const none = await at(null), near = await at(0.95), lost = await at(0.0001);
    /** Of the points in the middle of `b` that differ from `a`: how many, and their brightest (0 to 255). */
    const apart = (a: string, b: string) => page.evaluate(async ([a, b]) => {
      const read = async (s: string) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(i.width * 0.2, i.height * 0.2, i.width * 0.6, i.height * 0.6).data; };
      const p = await read(a!), q = await read(b!), sum = (d: Uint8ClampedArray, i: number) => (d[i]! + d[i + 1]! + d[i + 2]!) / 3;
      let n = 0, top = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(sum(p, i) - sum(q, i)) >= 6) { n++; top = Math.max(top, sum(q, i)); }
      return { n, top };
    }, [a, b]);
    const seen = await apart(none, near), gone = await apart(none, lost);
    resend(null); await page.evaluate(() => { (window as unknown as { __deck: DeckHandle & { eyeOff: number[] | null } }).__deck.eyeOff = null; }); await page.evaluate(() => document.getElementById("bare")!.remove());
    expect(seen.n).toBeGreaterThan(4000); expect(seen.top).toBeLessThan(110);
    expect(gone.n).toBeLessThan(seen.n / 20);
  });

  it("draws the master's doubt as a band about the charted shore, labels it with his doubt, and marks it at the edge when it is out of the picture (finding 14)", async () => {
    type Charted = { shown: boolean; band: number; doubt: number | null; nearest: { dx: number; dy: number } | null };
    const charted = () => page.evaluate(() => (window as unknown as { __deck: { charted(): Charted } }).__deck.charted());
    const c = await charted();
    expect(c.shown).toBe(true);
    // The band where the frame carries his doubt (reckoned.doubt): drawn, two quads to a segment of the shore.
    expect(c.doubt).not.toBeNull();
    expect(c.band).toBeGreaterThan(0);
    // Looking at it: its label, with his doubt when he has one.
    const toward = await page.evaluate(() => {
      const d = (window as unknown as { __deck: { charted(): Charted; latest(): { own: { heading: number } } } }).__deck, n = d.charted().nearest!;
      return ((Math.atan2(n.dx, n.dy) * 180) / Math.PI - d.latest().own.heading + 540) % 360 - 180;
    });
    await page.evaluate((y: number) => { const d = (window as unknown as { __deck: DeckHandle }).__deck; d.look.yaw = y; d.look.pitch = -2; }, toward);
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label")].some((l) => /^The shore, as charted by the reckoning/.test(l.textContent ?? "")), undefined, { timeout: 5000 });
    expect(await page.textContent("#labels")).toMatch(/by the reckoning \(± [^)]+\)/);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "15-charted-band.png") });
    // It lies behind her (T221, the user's UAT, 2026-12-25: over the shrouds it was taken for fog): where our own ship is in the
    // picture, near the horizon, the picture is the same with the charted shore and without; and elsewhere it is not.
    const strip = { x: 100, y: 370, width: 1200, height: 60 };
    const pictured = async (off: boolean) => {
      await page.evaluate((o: boolean) => { (window as unknown as { __deck: { chartedOff: boolean } }).__deck.chartedOff = o; }, off);
      await page.waitForTimeout(400);
      return Buffer.from(await page.screenshot({ clip: strip })).toString("base64");
    };
    await page.evaluate(() => { document.getElementById("labels")!.style.visibility = "hidden"; });
    const pictures = [await pictured(false), await pictured(true)];
    await page.evaluate(() => { document.getElementById("labels")!.style.visibility = ""; (window as unknown as { __deck: { chartedOff: boolean } }).__deck.chartedOff = false; });
    const seen = await page.evaluate(async ({ pictures, strip }: { pictures: string[]; strip: { x: number; y: number; width: number; height: number } }) => {
      const px = await Promise.all(pictures.map(async (b) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }));
      const d = (window as unknown as { __deck: { hitAt(x: number, y: number): { kind: string } | null } }).__deck, out = { ship: 0, shipChanged: 0, openChanged: 0 };
      const ship = (x: number, y: number) => d.hitAt(strip.x + x, strip.y + y)?.kind === "Mesh";
      for (let y = 3; y < strip.height - 3; y += 3) for (let x = 3; x < strip.width - 3; x += 5) {
        const k = 4 * (y * strip.width + x), changed = Math.abs(px[0]![k]! - px[1]![k]!) + Math.abs(px[0]![k + 1]! - px[1]![k + 1]!) + Math.abs(px[0]![k + 2]! - px[1]![k + 2]!) > 24;
        // Well within her, not at her edge, where the picture is smoothed.
        const on = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].map(([a, b]) => ship(x + a!, y + b!));
        if (on.every(Boolean)) { out.ship++; if (changed) out.shipChanged++; } else if (!on.some(Boolean) && changed) out.openChanged++;
      }
      return out;
    }, { pictures, strip });
    expect(seen.ship).toBeGreaterThan(100);
    expect(seen.openChanged).toBeGreaterThan(20);
    expect(seen.shipChanged).toBe(0);
    // Looking away from it: a marker at the edge, with how far off the chart and the reckoning put it.
    await page.evaluate((y: number) => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = y; }, ((toward + 360) % 360) - 180);
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label.edge")].some((l) => /Charted shore/.test(l.textContent ?? "")), undefined, { timeout: 5000 });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the glass held on a ship studies her (the user's UAT of the first command, 2026-12-17)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea } = await import("../orders/support.ts");
    const w = frigateAtSea({ seed: 1 }), me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: 270, speedKn: 5, x: me.x + 600, y: me.y + 1500, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    session = createSession(w, { scenario: "study", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("held 2 s in the middle of the glass, her course, speed and sails come up under her name; at 5 s her harm", async () => {
    // Keep the eye on her while the hold runs: she moves, and so does our ship's head.
    const aim = () => page.evaluate(() => {
      const d = (window as unknown as { __deck: { look: { yaw: number }; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } }).__deck, f = d.latest();
      const b = f.things.find((t) => t.id === "brig")!;
      d.look.yaw = ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
    });
    // Look at her, then raise the glass: it comes up level on the horizon where the eye was looking.
    await aim();
    await page.keyboard.press("Tab");
    for (let i = 0; i < 12; i++) { await aim(); await page.waitForTimeout(250); }
    await page.waitForFunction(() => /steering [NESWb]+, [\d½]+ kn/.test(document.querySelector("#labels")!.textContent ?? ""), undefined, { timeout: 5000 });
    expect(session.history.map((h) => h.line)).toContain("study brig");
    for (let i = 0; i < 14; i++) { await aim(); await page.waitForTimeout(250); }
    await page.waitForFunction(() => /no harm to be seen/.test(document.querySelector("#labels")!.textContent ?? ""), undefined, { timeout: 5000 });
    expect(session.history.map((h) => h.line)).toContain("study brig harm");
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "16-study.png") }); }
    expect(errors).toEqual([]);
  });

  it("the study's plot comes up by the binnacle with it: her, the nearest and the course to meet her, in words (plot.ts, T118)", async () => {
    type Shown = { id: string; plot: { words: string[] }; alpha: number; hidden: boolean; text: string } | null;
    // A fresh study of her a game minute on: the last may have faded on a slow machine (30 s of real time), and a
    // study at the same game time, the clock stopped, is the same study to the page.
    await page.evaluate(() => { const d = (window as unknown as { __deck: { send(line: string): void } }).__deck; d.send("wait 1"); d.send("study brig"); });
    // Generous: under a loaded machine the page draws a picture every few seconds.
    await page.waitForFunction(() => !document.querySelector<HTMLElement>("#plot")!.hidden, undefined, { timeout: 60_000 });
    const shown = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>("#plot")!, d = (window as unknown as { __deck: { studyPlot(): object | null } }).__deck.studyPlot();
      return d && { ...d, hidden: el.hidden, text: el.textContent ?? "" };
    }) as Shown;
    expect(shown?.id).toBe("brig");
    expect(shown!.hidden).toBe(false);
    expect(shown!.alpha).toBeGreaterThan(0);
    expect(shown!.text).toContain("Vigilante");
    expect(shown!.plot.words[0]).toMatch(/^(nearest .+ in .+|opening, .+ now|still closing .+)$/);
    expect(shown!.plot.words[1]).toMatch(/^(meet her steering .+ in .+|not to be met at .+ kn)$/);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "16b-study-plot.png") }); }
    expect(errors).toEqual([]);
  });

  it("at x20 calms her roll and pitch, keeps the waves near their own pace and darkens the edges; at x1 back within a second (pace.ts)", async () => {
    type Pace = { motion: number; calm: number; dusk: number };
    const pace = () => page.evaluate(() => (window as unknown as { __deck: { pace(): Pace } }).__deck.pace());
    const order = async (line: string) => { await page.fill("#cmd-input", line); await page.press("#cmd-input", "Enter"); };
    await page.keyboard.press("Tab"); // the glass down again
    await order("x20");
    await order("resume");
    await page.waitForTimeout(1500);
    const a = await pace(), t0 = Date.now();
    await page.waitForTimeout(1000);
    const b = await pace(), wall = (Date.now() - t0) / 1000;
    expect(b.calm).toBeGreaterThan(0.95);
    expect(b.dusk).toBeGreaterThan(0.3);
    expect((b.motion - a.motion) / wall).toBeLessThan(2.2);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "17-x20.png") });
    await order("x1");
    await page.waitForTimeout(1300);
    const c = await pace();
    expect(c.calm).toBeLessThan(0.05);
    expect(c.dusk).toBeLessThan(0.05);
    await order("pause");
    expect(errors).toEqual([]);
  });

  it("marks where the glass will centre with a thin cross on the horizon; none with the glass up or the ribbon folded (F2)", async () => {
    const aim = () => page.evaluate(() => { const el = document.getElementById("aim")!; return el.hidden ? null : { x: parseFloat(el.style.left), y: parseFloat(el.style.top) }; });
    await page.evaluate(() => { const d = (window as unknown as { __deck: DeckHandle }).__deck; d.look.yaw = 0; d.look.pitch = 5; });
    await page.waitForTimeout(300);
    const at = (await aim())!;
    expect(at.x).toBeCloseTo(700, 0);
    expect(at.y).toBeGreaterThan(430); // the eye looks up: the horizon is below the centre
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "18-aim.png") });
    // It is made out on anything behind it, white or black (T221: at dusk a pale hairline was lost on the sky, the sails and the
    // charted shore, and the user took it to have gone), and no name on the horizon covers it.
    for (const ground of ["#ffffff", "#000000"]) {
      await page.evaluate((c: string) => { const b = document.createElement("div"); b.id = "ground"; b.style.cssText = `position:fixed;inset:0;background:${c}`; document.getElementById("labels")!.append(b); }, ground);
      const shot = Buffer.from(await page.screenshot({ clip: { x: Math.round(at.x) - 12, y: Math.round(at.y) - 12, width: 24, height: 24 } })).toString("base64");
      const range = await page.evaluate(async (b: string) => { document.getElementById("ground")!.remove(); const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, 24, 24).data; let lo = 255, hi = 0; for (let k = 0; k < d.length; k += 4) { const l = (d[k]! + d[k + 1]! + d[k + 2]!) / 3; lo = Math.min(lo, l); hi = Math.max(hi, l); } return hi - lo; }, shot);
      expect(range, `on ${ground}`).toBeGreaterThan(120);
    }
    await page.keyboard.press("Tab");
    await page.waitForTimeout(200);
    expect(await aim()).toBeNull();
    await page.keyboard.press("Tab");
    await page.keyboard.press("F2");
    await page.waitForTimeout(200);
    expect(await aim()).toBeNull();
    await page.keyboard.press("F2");
    await page.waitForTimeout(200);
    expect(await aim()).not.toBeNull();
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("no study through our own ship (T117, the user's UAT, 2026-12-19)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea } = await import("../orders/support.ts");
    const w = frigateAtSea({ seed: 1 }), me = ours(w).ship;
    // A brig lying a mile dead ahead of us, broadside on.
    const h = me.heading * Math.PI / 180;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: (me.heading + 90) % 360, speedKn: 0, x: me.x + 1852 * Math.sin(h), y: me.y + 1852 * Math.cos(h), weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    session = createSession(w, { scenario: "hidden", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  /** Keep the eye on her for a while, with the glass up: the hold needs 2 s of her in the middle. */
  const holdOnHer = async (ms: number) => {
    for (let i = 0; i < ms / 250; i++) {
      await page.evaluate(() => {
        const d = (window as unknown as { __deck: { look: { yaw: number }; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } }).__deck, f = d.latest();
        const b = f.things.find((t) => t.id === "brig")!;
        d.look.yaw = ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
      });
      await page.waitForTimeout(250);
    }
  };
  const words = () => page.evaluate(() => (window as unknown as { __deck: { words(): string[] } }).__deck.words());

  it("from the taffrail, dead astern of her masts, the glass makes nothing of her and says what is in the way", async () => {
    await page.keyboard.press("Alt+KeyS");
    await holdOnHer(500);
    await page.keyboard.press("Tab");
    await holdOnHer(3500);
    expect(session.history.map((h) => h.line)).not.toContain("study brig");
    const told = (await words()).filter((l) => / is in the way\.\)$/.test(l));
    expect(told).toEqual(["(The mizzenmast is in the way.)"]);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "16c-hidden.png") }); }
    expect(errors).toEqual([]);
  });

  it("from the forecastle, clear of the bowsprit, she is studied", async () => {
    await page.keyboard.press("Alt+KeyW"); // the glass comes down as he goes (T116)
    await holdOnHer(500);
    await page.keyboard.press("Tab");
    await holdOnHer(3500);
    expect(session.history.map((h) => h.line)).toContain("study brig");
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the Fix tool on the chart in the browser (the coordinator's item 5)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  type D = { __deck: { chart: () => { pencil: { id: string; kind: string; t: number; by: string; fixed?: boolean }[] } | null; chartScreen(id: string): { px: number; py: number } | null; chartDraws: number } };

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    session = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
    execute(session, "resume"); // the walk takes time (T231)
    execute(session, "go below");
    execute(session, "wait 100");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as D).__deck;
      return !!d && !(document.querySelector("#chart") as HTMLElement).hidden && (d.chart()?.pencil.length ?? 0) > 1 && d.chartDraws > 0;
    }, undefined, { timeout: 30_000 });
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("a click puts her position in the order line, and Enter gives it the master, who pencils it as a fix", async () => {
    const last = await page.evaluate(() => (window as unknown as D).__deck.chart()!.pencil.filter((m) => m.kind === "position").sort((a, b) => b.t - a.t)[0]!.id);
    const at = await page.evaluate((id) => (window as unknown as D).__deck.chartScreen(id), last);
    await page.click('#chart-tools button[data-tool="fix"]');
    // A little off her last plotted position, as a captain who judges her elsewhere would click.
    await page.mouse.click(at!.px + 30, at!.py + 20);
    const line = await page.evaluate(() => (document.getElementById("cmd-input") as HTMLInputElement).value);
    expect(line).toMatch(/^our position is \d+°\d+\.\d'N \d+°\d+\.\d'W$/);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "10d-fix-tool.png") }); }
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => (window as unknown as D).__deck.chart()!.pencil.some((m) => m.kind === "position" && m.by === "departure"), undefined, { timeout: 15_000 });
    expect(errors).toEqual([]);
  }, 30_000);
});

describe.skipIf(!RUN)("our boat in the water, named on her side (T122, the user's UAT)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session, w: import("../../src/orders/world.ts").World;
  const errors: string[] = [];

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    const { createWorld, stepWorld } = await import("../../src/orders/world.ts");
    const { APOLLO } = await import("../../src/ship/classes/apollo.ts");
    const { hoistOut } = await import("../../src/orders/boats.ts");
    // Hove to, the wind on her starboard bow: the cutter goes in under the lee, to larboard.
    w = createWorld({ cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 330, speedKn: 0, wind: { from: 0, kn: 8.5 }, seed: 1, weatherliness: 0.5 } as never);
    hoistOut(w);
    for (let i = 0; i < 2400 && w.ships.length < 2; i++) stepWorld(w);
    session = createSession(w, { seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("names the cutter where she lies alongside and says which side; looking ahead, her name is on the larboard hand", async () => {
    const label = () => page.evaluate(() => [...document.querySelectorAll("#labels .label")].map((e) => ({ text: e.textContent ?? "", x: e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2 })).find((l) => /^The cutter/.test(l.text)));
    // From the quarterdeck she lies abreast the main mast, some 25 degrees on the larboard bow: looking ahead, left of centre.
    await page.evaluate(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 0; });
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label")].some((e) => /^The cutter alongside to larboard/.test(e.textContent ?? "")), undefined, { timeout: 10_000 });
    expect((await label())!.x).toBeLessThan(1400 / 2);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: join(SHOTS, "19-cutter-alongside.png") }); }
    // Looking aft over the starboard quarter she is out of the picture: a marker on the edge says where.
    await page.evaluate(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 150; });
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label.edge")].some((e) => /The cutter alongside to larboard/.test(e.textContent ?? "")), undefined, { timeout: 10_000 });
    expect(errors).toEqual([]);
  }, 30_000);

  it("draws her oars out and sweeping when she is pulled, her mast struck; none on her boat rope (T167)", async () => {
    type O = { __deck: DeckHandle & { oars(id: string): number } };
    expect(await page.evaluate(() => (window as unknown as O).__deck.oars("first-cutter"))).toBe(0);
    // Cast off from the rope, her people pull her clear: way on her and no sail set.
    const { boatVessel } = await import("../../src/orders/boats.ts");
    const { ours } = await import("../../src/orders/world.ts");
    const { KNOT } = await import("../../src/core/units.ts");
    ours(w).boatRope = null;
    const boat = boatVessel(w, "first-cutter")!, me = ours(w).ship, beam = ((me.heading - 90) * Math.PI) / 180;
    // Clear of our side, 40 m out on the larboard beam, so she is seen over the rail.
    boat.ship.x = me.x + 40 * Math.sin(beam); boat.ship.y = me.y + 40 * Math.cos(beam);
    for (let i = 0; i < 6; i++) { boat.ship.u = 2 * KNOT; execute(session, "wait 0.01"); await page.waitForTimeout(150); }
    await page.waitForFunction(() => (window as unknown as O).__deck.oars("first-cutter") === 8, undefined, { timeout: 10_000 });
    // From the larboard side of the quarterdeck, looking down over the rail at her.
    await page.keyboard.press("Alt+KeyA");
    await page.evaluate(() => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = -90; l.pitch = -6; });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: join(SHOTS, "24-cutter-under-oars.png") }); }
    expect(errors).toEqual([]);
  }, 30_000);
});

describe.skipIf(!RUN)("a struck vessel's own boat seen coming across (T168, the user's UAT)", () => {
  let browser: Browser, page: Page, server: VizServer;
  const errors: string[] = [];

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    const { createFirstCommand } = await import("../../src/exercise/first-command.ts");
    const { quietScene, struckAt, run } = await import("../orders/prize-scene.ts");
    const { hailHerBoat } = await import("../../src/orders/her-boat.ts");
    const { CABLE } = await import("../../src/core/units.ts");
    // The Sainte-Anne struck half a cable and more on our beam, hailed for her boat, which is pulling across.
    const w = createFirstCommand(1);
    quietScene(w);
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    hailHerBoat(w, "sainte-anne");
    run(w, 240);
    const session = createSession(w, { seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("draws her boat on the water under oars, named as hers", async () => {
    type O = { __deck: DeckHandle & { oars(id: string): number } };
    await page.waitForFunction(() => (window as unknown as O).__deck.oars("sainte-anne:boat") === 4, undefined, { timeout: 10_000 });
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label")].some((e) => /Sainte-Anne's boat/.test(e.textContent ?? "")), undefined, { timeout: 10_000 });
    if (SHOTS) {
      // From the starboard side of the quarterdeck, clear of the ensign, looking toward her boat.
      await page.keyboard.press("Alt+KeyD");
      const yaw = await page.evaluate(() => { const f = (window as unknown as { __deck: { latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } }).__deck.latest()!; const b = f.things.find((t) => t.id === "sainte-anne:boat")!; return ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180; });
      await page.evaluate((y) => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = y; l.pitch = -4; }, yaw);
      mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(500); await page.screenshot({ path: join(SHOTS, "25-her-boat.png") });
    }
    expect(errors).toEqual([]);
  }, 30_000);
});

describe.skipIf(!RUN)("the wind dial's zone of the points she cannot sail (T121, the user's UAT, 2026-12-19)", () => {
  type Dial = { wind: number; wedge: { from: number; to: number }; zone: { from: number; to: number } | null };
  let browser: Browser;
  beforeAll(async () => {
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  }, 60_000);
  afterAll(async () => { await browser?.close(); });

  /** Her dial as drawn, the eye looking ahead, with a picture. */
  const dialOf = async (heading: number, picture: string): Promise<Dial> => {
    const { frigateAtSea } = await import("../orders/support.ts");
    const w = frigateAtSea({ seed: 1, heading, windFrom: 0 });
    const session = createSession(w, { scenario: "wind-dial", seed: 1, autoPause: false });
    const server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const errors: string[] = [];
    try {
      const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`${server.url}deck/${VIEW}`);
      await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 3; }, undefined, { timeout: 60_000 });
      await page.evaluate(() => { const d = (window as unknown as { __deck: DeckHandle }).__deck; d.look.yaw = 0; d.look.pitch = -2; });
      await page.waitForFunction(() => { const w = (window as unknown as { __deck: { windDial(): Dial | null } }).__deck.windDial(); return !!w && Math.abs((w.wedge.from + w.wedge.to) / 2) < 1; }, undefined, { timeout: 60_000 });
      const dial = (await page.evaluate(() => (window as unknown as { __deck: { windDial(): Dial | null } }).__deck.windDial()))!;
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${picture}.png`) }); }
      expect(errors).toEqual([]);
      return dial;
    } finally { await server.close(); }
  };

  it("running before the wind: the zone astern, the view's lines ahead", async () => {
    const d = await dialOf(180, "4c-wind-zone-running-free");
    expect((d.zone!.from + d.zone!.to) / 2).toBeCloseTo(180, 0);
    expect((d.wedge.from + d.wedge.to) / 2).toBeCloseTo(0, 0);
    expect(d.zone!.from).toBeGreaterThan(d.wedge.to);
  }, 180_000);

  it("close-hauled: her head at the zone's edge", async () => {
    const { F5_WEATHERLINESS } = await import("../orders/support.ts");
    const d = await dialOf(F5_WEATHERLINESS.closeHauledTwa, "4d-wind-zone-close-hauled");
    expect(Math.abs(d.zone!.to - 360)).toBeLessThan(3);
  }, 180_000);
});

describe.skipIf(!RUN)("seeing past our own sails (T119, the user's UAT and interview, 2026-12-19)", () => {
  type SeeThrough = DeckHandle & {
    sailFade: number; seeThrough: { x: number; y: number; r: number; opacity: number } | null; seeThroughOff: boolean;
    eyeBody: { x: number; y: number; z: number; station: number } | null;
  };
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  const d = <T,>(fn: (h: SeeThrough) => T) => (page.evaluate as unknown as (expr: string) => Promise<T>)(`(${fn.toString()})(window.__deck)`);
  /** The grey of each pixel (0 to 255) of a square of the picture, `half` px either side of its middle, as drawn now. */
  const greys = async (half: number): Promise<number[]> => {
    const png = await (page as unknown as { screenshot(o: object): Promise<Buffer> }).screenshot({ clip: { x: 700 - half, y: 430 - half, width: 2 * half, height: 2 * half } });
    return page.evaluate(async (b64: string) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data, out: number[] = [];
      for (let i = 0; i < px.length; i += 4) out.push((px[i]! + px[i + 1]! + px[i + 2]!) / 3);
      return out;
    }, png.toString("base64"));
  };
  /** How much two pictures differ: the mean of each pixel's difference in grey. */
  const differ = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]!), 0) / a.length;

  /** A yaw (deg off the bow) at which our sails hide the sea just under the horizon from where he stands, searched both ways from ahead. */
  const hidden = () => d((h) => {
    const on = (h as unknown as { sailsOn(y: number, p: number): boolean }).sailsOn;
    for (let k = 0; k <= 120; k += 4) for (const y of k ? [k, -k] : [0]) if (on(y, -0.3) && on(y, -1)) return y;
    return null;
  });

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea } = await import("../orders/support.ts");
    // Heading east under plain sail, the wind at north on her larboard beam; a brig a mile and a half dead ahead, behind our sails.
    const w = frigateAtSea({ seed: 1, windKn: 12 }), me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: 90, speedKn: 5, x: me.x + 2800, y: me.y, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 12) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    session = createSession(w, { scenario: "sails", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const h = (window as unknown as { __deck?: DeckHandle }).__deck; return !!h && h.connected && h.framesIn > 0 && h.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("with the glass up where our sails hide the sea, the sails in its field are drawn 35% opaque: the sea shows through", async () => {
    const yaw = await hidden();
    expect(yaw, "a bearing where our sails hide the sea").not.toBeNull();
    await page.evaluate((y: number) => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = y; l.pitch = -2; }, yaw!);
    await page.keyboard.press("Tab");
    await page.waitForFunction(() => { const h = (window as unknown as { __deck: { seeThrough: { opacity: number } | null } }).__deck; return h.seeThrough?.opacity === 0.35; }, undefined, { timeout: 5000 });
    const hole = (await d((h) => h.seeThrough))!;
    expect(hole.r).toBeGreaterThan(0.38 * 860);
    const through = await greys(150);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "20-glass-through-sails.png") }); }
    await d((h) => { h.seeThroughOff = true; });
    await page.waitForFunction(() => (window as unknown as { __deck: { seeThrough: unknown } }).__deck.seeThrough === null, undefined, { timeout: 5000 });
    await page.waitForTimeout(300);
    const whole = await greys(150);
    // The sea moves between two pictures: how much it alone changes them, for the measure.
    await page.waitForTimeout(500);
    const whole2 = await greys(150);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "20-glass-sails-whole.png") });
    await d((h) => { h.seeThroughOff = false; });
    // The sea and its colour show through the cloth: the picture changes far more than the sea's own motion changes it.
    expect(differ(whole, through)).toBeGreaterThan(2 * differ(whole, whole2) + 3);
    await page.keyboard.press("Tab");
    expect(errors).toEqual([]);
  }, 60_000);

  it("without the glass, the gaze resting a second on sea our sails hide fades them to 40% there; looking away, they come back within a second", async () => {
    if (await d((h) => h.look.glass)) await page.keyboard.press("Tab");
    const yaw = await hidden();
    expect(yaw, "a bearing where our sails hide the sea").not.toBeNull();
    await page.evaluate((y: number) => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = y; l.pitch = -0.5; }, yaw!);
    // A guard against a hang, not a measure: the page draws in software, and on a loaded machine a picture a second.
    await page.waitForFunction(() => (window as unknown as { __deck: { sailFade: number } }).__deck.sailFade === 1, undefined, { timeout: 20_000 }).catch(async (e) => { console.log("DBG", JSON.stringify(await d((h) => ({ on: (h as unknown as { gazeOnSails: boolean }).gazeOnSails, dwell: h.dwell, fade: h.sailFade, look: h.look, r: h.renders })))); throw e; });
    const hole = (await d((h) => h.seeThrough))!;
    expect(hole.opacity).toBeCloseTo(0.4);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "21-gaze-through-sails.png") }); }
    // Looking up at the sails against the sky: nothing hidden, and they come back.
    await d((h) => { h.look.pitch = 25; });
    const t0 = Date.now();
    await page.waitForFunction(() => (window as unknown as { __deck: { sailFade: number } }).__deck.sailFade === 0, undefined, { timeout: 20_000 });
    // Half a second of wall time, at most a second a picture: two pictures, and the page's own lag.
    expect(Date.now() - t0).toBeLessThan(5000);
    expect(await d((h) => h.seeThrough)).toBeNull();
    await d((h) => { h.look.pitch = -2; });
    expect(errors).toEqual([]);
  }, 60_000);

  it("Alt+E takes him up into the weather shrouds, outboard of her side; a tack brings him down to the weather side of the quarterdeck", async () => {
    await page.keyboard.press("Alt+KeyE");
    await page.waitForFunction(() => (window as unknown as { __deck: DeckHandle }).__deck.words().some((l) => l.includes("(You go up into the weather shrouds.)")), undefined, { timeout: 5000 });
    // The wind at north, heading east: the weather side is larboard.
    await page.waitForFunction(() => ((window as unknown as { __deck: { eyeBody: { y: number } | null } }).__deck.eyeBody?.y ?? 0) < -5, undefined, { timeout: 5000 });
    const up = (await d((h) => h.eyeBody))!;
    expect(up.station).toBe(4);
    expect(up.z).toBeGreaterThan(8);
    await d((h) => { h.look.yaw = 0; h.look.pitch = -2; });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: join(SHOTS, "22-weather-shrouds.png") }); }
    execute(session, "tack");
    execute(session, "wait 4");
    await page.waitForFunction(() => (window as unknown as { __deck: DeckHandle }).__deck.words().some((l) => l.includes("(You come down to the starboard side of the quarterdeck.)")), undefined, { timeout: 60_000 });
    expect((await d((h) => h.eyeBody))!.station).toBe(1);
    expect(errors).toEqual([]);
  }, 90_000);
});

describe.skipIf(!RUN)("the glass close aboard and far off (T129, the user's UAT, 2026-12-19 night)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea } = await import("../orders/support.ts");
    const w = frigateAtSea({ seed: 1 }), me = ours(w).ship;
    // Heading east as we are: the Vigilante a cable off on our starboard beam, the Furet two miles off on the larboard.
    const brig = (id: string, name: string, north: number) => addVessel(w, { id, cls: ALBATROSS, name, preset: "plain sail", heading: 90, speedKn: 8, x: me.x, y: me.y + north, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    brig("near", "Vigilante", -185);
    brig("far", "Furet", 2 * 1852);
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    session = createSession(w, { scenario: "glass-close", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  /** Keep the eye on a point `ahead` m forward of her middle along her heading. */
  const aim = (id: string, ahead: number) => page.evaluate(([id, ahead]) => {
    const d = (window as unknown as { __deck: { look: { yaw: number; pitch: number }; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number; heading: number }[] } } }).__deck, f = d.latest();
    const b = f.things.find((t) => t.id === id)!, h = (b.heading * Math.PI) / 180;
    const x = b.dx + ahead * Math.sin(h), y = b.dy + ahead * Math.cos(h);
    d.look.yaw = ((Math.atan2(x, y) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
  }, [id, ahead] as const);
  const lines = () => session.history.map((h) => h.line);
  const hold = () => page.evaluate(() => (window as unknown as { __deck: { hold(): number | null } }).__deck.hold());
  /** The glass raised afresh on her: lowered first if a test before left it up. */
  const raiseOn = async (id: string, ahead: number) => {
    if (await page.evaluate(() => (window as unknown as { __deck: DeckHandle }).__deck.look.glass)) await page.keyboard.press("Tab");
    await aim(id, ahead);
    await page.keyboard.press("Tab");
  };

  it("at a cable, the glass on her bow and not her middle, her course and speed come up at once and her harm a moment after", async () => {
    // Her bow, 11 m forward of her middle: about 3½ degrees off it at a cable, outside the middle of the glass.
    await raiseOn("near", 11);
    const t0 = Date.now();
    for (let i = 0; i < 40 && !lines().includes("study near harm steady") && !lines().includes("study near harm"); i++) { await aim("near", 11); await page.waitForTimeout(250); }
    expect(lines().some((l) => /^study near( steady)?$/.test(l))).toBe(true);
    expect(lines().some((l) => /^study near harm( steady)?$/.test(l))).toBe(true);
    // Well inside the two seconds a mile off asks for (a loaded machine draws a picture a second).
    expect((Date.now() - t0) / 1000).toBeLessThan(6);
    // What was made out is under her name in the glass, though her truck is far above its field.
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label:not(.edge)")].some((l) => /^Vigilante.*steering [NESWb]+, [\d½]+ kn/.test(l.textContent ?? "")), undefined, { timeout: 10_000 });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "16d-study-close.png") }); }
    await page.keyboard.press("Tab");
    expect(errors).toEqual([]);
  }, 60_000);

  it("two miles off, she is studied only after longer than a mile asks", async () => {
    // The time is taken before the glass goes up: the page's hold begins with the glass, inside raiseOn. Taken after
    // it, the hold of three seconds read 2.79 to 2.9 s by the key press's round trip, and the bound below failed
    // about one run in two (T172 item 2).
    const t0 = Date.now();
    await raiseOn("far", 0);
    while (Date.now() - t0 < 2200) { await aim("far", 0); await page.waitForTimeout(200); }
    // Held two seconds and more: not yet made out, and the hold under way.
    expect(lines().some((l) => /^study far/.test(l))).toBe(false);
    const p = await hold();
    expect(p).not.toBeNull();
    expect(p!).toBeLessThan(1);
    for (let i = 0; i < 80 && !lines().some((l) => /^study far/.test(l)); i++) { await aim("far", 0); await page.waitForTimeout(250); }
    expect(lines().some((l) => /^study far( steady)?$/.test(l))).toBe(true);
    expect((Date.now() - t0) / 1000).toBeGreaterThan(2.9);
    await page.keyboard.press("Tab");
    expect(errors).toEqual([]);
  }, 60_000);
});

describe.skipIf(!RUN)("the guns' crews crouch out of the captain's line of sight (T142, the user's interview, 2026-12-20)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  type H = { __deck: { crouched(): Record<string, number>; inTheWay(): string[]; look: { yaw: number; pitch: number }; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } };

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea, sail } = await import("../orders/support.ts");
    const { beatToQuarters, CLEAR_FOR_ACTION } = await import("../../src/orders/quarters.ts");
    // At quarters and cleared for action, lying still; a brig a cable and a half dead ahead (the deck page's fault 16).
    const w = frigateAtSea({ seed: 1, preset: "bare poles", windKn: 10, speedKn: 0, heading: 90 });
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION + 1);
    const me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "bare poles", heading: 90, speedKn: 0, x: me.x + 278, y: me.y, weatherliness: estimateWeatherliness(ALBATROSS, "bare poles", 10) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 20; i++) stepWorld(w);
    session = createSession(w, { scenario: "crouch", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5 && Object.keys(d.crew()).some((id) => id.startsWith("gun-")); }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  /** The eye on her, a little below the horizon, as long as `ms`. */
  const lookAtHer = async (ms: number) => {
    for (let i = 0; i < Math.max(1, ms / 250); i++) {
      await page.evaluate(() => {
        const d = (window as unknown as H).__deck, f = d.latest(), b = f.things.find((t) => t.id === "brig")!;
        d.look.yaw = ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
        d.look.pitch = -1;
      });
      await page.waitForTimeout(250);
    }
  };
  const crouched = async () => Object.entries(await page.evaluate(() => (window as unknown as H).__deck.crouched())).filter(([id, c]) => id.startsWith("gun-") && c === 1).map(([id]) => id);

  it("with the eye on her, the guns' crews in its way crouch by their guns, and no man stands between him and her", async () => {
    // The page opens looking ahead, at her: look away first, so that every man stands.
    await page.evaluate(() => { (window as unknown as H).__deck.look.yaw = 120; });
    await page.waitForFunction(() => Object.entries((window as unknown as H).__deck.crouched()).every(([, c]) => c === 0), undefined, { timeout: 5000 });
    await lookAtHer(250);
    const before = (await page.evaluate(() => (window as unknown as H).__deck.inTheWay())).filter((id) => id.startsWith("gun-"));
    expect(before.length, "gun crews in the line before the eye rests").toBeGreaterThan(2);
    await lookAtHer(2500);
    const low = await crouched();
    expect(low.sort()).toEqual(before.sort());
    expect((await page.evaluate(() => (window as unknown as H).__deck.inTheWay())).filter((id) => id.startsWith("gun-"))).toEqual([]);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "22-crews-crouched.png") }); }
    expect(errors).toEqual([]);
  });

  it("they stand again when he looks away, and crouch again when the eye comes back to her", async () => {
    await page.evaluate(() => { (window as unknown as H).__deck.look.yaw = 120; });
    await page.waitForFunction(() => Object.entries((window as unknown as H).__deck.crouched()).every(([, c]) => c === 0), undefined, { timeout: 5000 });
    await lookAtHer(2500);
    expect((await crouched()).length).toBeGreaterThan(2);
    expect(errors).toEqual([]);
  });

  it("they stand to their guns to run them out, though the eye rests on her", async () => {
    const low = await crouched();
    const { runOut } = await import("../../src/orders/guns.ts");
    const w = session.clock.world;
    runOut(w, "starboard");
    runOut(w, "larboard");
    // Six seconds by the session's clock, so the page is sent the frame (the server sends on its clock's steps).
    execute(session, "wait 0.1");
    expect(w.ships[0]!.guns!.state && Object.values(w.ships[0]!.guns!.state).some((s) => s.busy)).toBe(true);
    await lookAtHer(1500);
    const still = new Set(await crouched());
    expect(low.filter((id) => still.has(id))).toEqual([]);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "22-crews-at-work.png") });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the holes drawn agree with what the glass reports (T163, the user's UAT)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  type H = { __deck: { holes(id: string): { scar?: true }[]; look: { yaw: number; pitch: number } } };

  beforeAll(async () => {
    const { engaged, sail } = await import("../orders/support.ts");
    const { runOut } = await import("../../src/orders/guns.ts");
    // A frigate abeam five cables off to the south, our starboard guns run out and laid on her.
    const w = engaged({ south: 900, gunnery: 1 });
    runOut(w, "starboard");
    sail(w, 300);
    session = createSession(w, { scenario: "holes", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("a broadside at five cables leaves holes, or scrapes where balls glanced off, in her side as the page draws it", async () => {
    const { fireBroadside } = await import("../../src/orders/firing.ts");
    const w = session.clock.world;
    expect(fireBroadside(w)).toMatchObject({ ok: true });
    // Six tenths of a second of game time a frame, so each strike reaches the page while it is fresh.
    for (let i = 0; i < 40; i++) { execute(session, "wait 0.01"); await page.waitForTimeout(150); }
    const marks = await page.evaluate(() => (window as unknown as H).__deck.holes("target"));
    expect(marks.length).toBeGreaterThan(0);
    // What the glass study reads of her side at the same range (orders/seen.ts): hulled if any is a hole, scored if all scars.
    const { herHarm } = await import("../../src/orders/seen.ts");
    const her = w.ships.find((v) => v.id === "target")!, us = ours(w).ship;
    const harm = herHarm(her, Math.hypot(her.ship.x - us.x, her.ship.y - us.y), true);
    expect(!!harm.hulled || !!harm.scored).toBe(true);
    if (marks.some((m) => !m.scar)) expect(harm.hulled).toBeDefined();
    if (SHOTS) {
      mkdirSync(SHOTS, { recursive: true });
      await page.evaluate(() => { const d = (window as unknown as H).__deck; d.look.yaw = 90; d.look.pitch = -1; });
      await page.waitForTimeout(500);
      await page.screenshot({ path: join(SHOTS, "23-holes.png") });
    }
    expect(errors).toEqual([]);
  });
});
