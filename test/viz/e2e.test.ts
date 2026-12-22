/**
 * Browser smoke test of the god-view page against a real game. Slow and needs Chromium and a
 * built page, so it is skipped unless VIZ_E2E=1. Run it with ./scripts/test.sh viz.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demo } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { ours } from "../../src/orders/world.ts";

const RUN = process.env.VIZ_E2E === "1";
const PAGE = join(import.meta.dirname, "../../tools/viz/dist");
const SHOTS = process.env.VIZ_SHOTS ?? "";

/** The few Playwright calls used here (Playwright is pre-installed, not a project dependency). */
interface Page {
  on(ev: "pageerror", fn: (e: Error) => void): void;
  on(ev: "console", fn: (m: { type(): string; text(): string }) => void): void;
  goto(url: string): Promise<unknown>;
  waitForFunction<A>(fn: (arg: A) => unknown, arg?: A, opts?: { timeout: number }): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  evaluate<T>(fn: () => T): Promise<T>;
  textContent(sel: string): Promise<string | null>;
  getAttribute(sel: string, name: string): Promise<string | null>;
  locator(sel: string): { count(): Promise<number> };
  fill(sel: string, text: string): Promise<void>;
  press(sel: string, key: string): Promise<void>;
  selectOption(sel: string, value: string): Promise<unknown>;
  click(sel: string): Promise<void>;
  setInputFiles(sel: string, path: string): Promise<void>;
  screenshot(opts: { path: string }): Promise<unknown>;
  mouse: { click(x: number, y: number): Promise<void>; move(x: number, y: number): Promise<void> };
  keyboard: { press(key: string): Promise<void> };
}
interface Browser { newPage(opts: object): Promise<Page>; close(): Promise<void> }
interface PW { chromium: { launch(opts: object): Promise<Browser> } }
interface VizHandle {
  store: { history: unknown[]; toRecording(): string; live: { t: number } | null; current(): { t: number } | null; seek(t: number): void; goLive(): void };
  renders: number;
  connected: boolean;
  send(line: string): void;
  layers: Record<string, boolean>;
  cam: { scale: number };
  ghost: { t: number }[] | null;
  bearings: { pins: unknown[]; legs: unknown[]; armed: boolean };
}

function loadPlaywright(): PW {
  const req = createRequire(import.meta.url);
  for (const p of ["playwright", "/opt/node-tools/node_modules/playwright"]) {
    try { return req(p) as PW; } catch { /* try the next */ }
  }
  throw new Error("Playwright not found");
}

describe.skipIf(!RUN)("the god-view page", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run viz:build");
    session = createSession(demo(1), { scenario: "demo", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    execute(session, "make sail plain sail");
    execute(session, "full and by");
    execute(session, "wait 10");
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 100 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  const viz = <T>(fn: () => T) => page.evaluate(fn);
  const shot = async (name: string) => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, `${name}.png`) });
  };

  it("loads the history, draws, and has no errors", async () => {
    const n = await viz(() => (window as unknown as { __viz: VizHandle }).__viz.store.history.length);
    expect(n).toBeGreaterThan(250); // ten minutes kept every 2 s, plus events
    await page.waitForTimeout(700);
    expect(await page.textContent("#hud")).toMatch(/log \d+\.\d\d kn/);
    expect(await page.textContent("#captain")).toMatch(/the captain is told/);
    expect(await page.locator("#stress .bar").count()).toBeGreaterThan(5);
    expect(await page.textContent("#log")).toMatch(/She's under /);
    await shot("live");
    expect(errors).toEqual([]);
  });

  it("follows the game as it runs, and shows orders typed on the page", async () => {
    await page.fill("#cmd-input", "steer W");
    await page.press("#cmd-input", "Enter");
    await page.waitForFunction(() => /steer W/.test(document.querySelector("#log")!.textContent ?? ""), undefined, { timeout: 5000 });
    const t0 = await viz(() => (window as unknown as { __viz: VizHandle }).__viz.store.current()!.t);
    for (let i = 0; i < 40; i++) tick(session, 1); // 20 steps at ×1
    await page.waitForFunction((t) => (window as unknown as { __viz: VizHandle }).__viz.store.current()!.t >= t + 10, t0, { timeout: 5000 });
    await page.waitForTimeout(400);
    await shot("after-order");
    expect(errors).toEqual([]);
  });

  it("shows what is open under the log's Alerts, with a button for each answer, and the urgent first in the heads-up (T145)", async () => {
    const w = session.clock.world;
    w.officers.inquiry = { kind: "to-quarters", role: "first-lieutenant", nature: "danger", facts: { object: "x", name: "the brig" }, proposal: { kind: "quarters", beat: "to" }, at: w.t, matter: "e2e" };
    await page.waitForFunction(() => /\(1\)/.test(document.querySelector("#alerts-tab")?.textContent ?? ""), undefined, { timeout: 10_000 });
    await page.click('#log-filter button[data-show="alerts"]');
    expect(await page.evaluate(() => (document.querySelector("#log") as HTMLElement).hidden)).toBe(true);
    expect(await page.textContent("#alerts .alert.urgent")).toMatch(/^⚑ \[\d\d:\d\d\] First lieutenant: .*beat to quarters/i);
    expect(await page.evaluate(() => [...document.querySelectorAll("#alerts .alert button")].map((b) => b.textContent))).toEqual(["yes", "no"]);
    await page.waitForFunction(() => (document.querySelector("#hud")?.textContent ?? "").startsWith("⚑ ["), undefined, { timeout: 5_000 });
    await shot("t145-alerts");
    await page.click("#alerts .alert button:nth-of-type(2)");
    await page.waitForFunction(() => document.querySelector("#alerts .none")?.textContent === "Nothing open, sir.", undefined, { timeout: 10_000 });
    expect(w.officers.inquiry).toBeNull();
    await page.waitForFunction(() => !(document.querySelector("#hud")?.textContent ?? "").startsWith("⚑"), undefined, { timeout: 5_000 });
    await page.click('#log-filter button[data-show="all"]');
    expect(await page.textContent("#log")).toContain("> no");
    expect(errors).toEqual([]);
  });

  it("scrubs back to an earlier moment and returns to live", async () => {
    await viz(() => (window as unknown as { __viz: VizHandle }).__viz.store.seek(120));
    await page.waitForTimeout(400);
    expect(await page.textContent("#clock")).toBe("08:02:00");
    expect(await page.textContent("#mode")).toMatch(/paused/);
    await shot("scrubbed");
    await page.click("#btn-live");
    await page.waitForTimeout(400);
    expect(await page.textContent("#mode")).toBe("live");
    expect(errors).toEqual([]);
  });

  it("switches a layer from its checkbox, steps frame by frame, and jumps to an event", async () => {
    const forces = () => viz(() => (window as unknown as { __viz: VizHandle }).__viz.layers.forces);
    const before = await forces();
    await page.click("#gui .lil-controller:has-text('forces by source') input");
    expect(await forces()).toBe(!before);

    // Seeked back, then live again whatever is found, so that a failure here leaves the next test live.
    await viz(() => (window as unknown as { __viz: VizHandle }).__viz.store.seek(120));
    try {
      await page.click("#btn-fwd");
      await page.waitForTimeout(300);
      expect(await page.textContent("#clock")).toBe("08:02:02");
      await page.click("#btn-back");
      await page.click("#btn-back");
      await page.waitForTimeout(300);
      expect(await page.textContent("#clock")).toBe("08:01:58");

      expect(await page.locator("#marks i").count()).toBeGreaterThan(0);
      const title = await page.getAttribute("#marks i >> nth=0", "title");
      // The first report: the sail set, or full and by (they come together, the sail a moment first),
      // said by its speaker (every line said to the captain names him: 1b09626).
      expect(title).toMatch(/^08:\d\d:\d\d (\w[\w ]*: )?(Full and by|She's under plain sail)/);
      await page.click("#marks i >> nth=0");
      await page.waitForTimeout(300);
      expect(await page.textContent("#clock")).toBe(title!.slice(0, 8));
    } finally {
      await page.click("#btn-live");
    }
    expect(errors).toEqual([]);
  });

  it("shows the prediction ghost two minutes ahead when its layer is switched on", async () => {
    await page.click("#gui .lil-controller:has-text('prediction') input");
    await page.waitForFunction(() => ((window as unknown as { __viz: VizHandle }).__viz.ghost?.length ?? 0) > 50, undefined, { timeout: 5000 });
    const [end, now] = await viz(() => { const v = (window as unknown as { __viz: VizHandle }).__viz; return [v.ghost!.at(-1)!.t, v.store.current()!.t]; });
    expect(end - now).toBeCloseTo(120, -1);
    await shot("ghost");
    await page.click("#gui .lil-controller:has-text('prediction') input");
    expect(await viz(() => (window as unknown as { __viz: VizHandle }).__viz.ghost)).toBeNull();
    expect(errors).toEqual([]);
  });

  it("turns on every layer without errors", async () => {
    await viz(() => { const v = (window as unknown as { __viz: VizHandle }).__viz; for (const k of Object.keys(v.layers)) v.layers[k] = true; v.cam.scale = 7; });
    await page.waitForTimeout(500);
    await shot("all-layers");
    expect(errors).toEqual([]);
  });

  it("shows the officers: the master's judgement of sail, and what he has noticed with its grace clock", async () => {
    execute(session, "make sail all sail");
    execute(session, "steer SW"); // the wind right aft: he would carry it all
    execute(session, "wait 15");
    // Short sail by the captain's own order, and then the wind abeam: under a plan the captain named the master shifts and reefs of himself
    // (T160: he takes in the studding sails unasked), and only notices that she could carry more than it (T197).
    execute(session, "make sail topsails");
    execute(session, "wait 5");
    execute(session, "steer SE");
    execute(session, "wait 2");
    await viz(() => (window as unknown as { __viz: VizHandle }).__viz.store.goLive());
    await page.waitForFunction(() => /topsails \(as set\).*could carry more/s.test(document.querySelector("#officers")!.textContent ?? ""), undefined, { timeout: 10_000 });
    const text = await page.textContent("#officers");
    expect(text).toMatch(/master would carry: topsails \(as set\)/);
    expect(text).toMatch(/proposes make sail: all plain sail/);
    expect(text).toMatch(/\d:\d\d of 5:00/);
    await shot("officers");
    expect(errors).toEqual([]);
  });

  it("saves the frames and opens them again with no game, to scrub and replay", async () => {
    const text = await viz(() => (window as unknown as { __viz: VizHandle }).__viz.store.toRecording());
    const file = join(mkdtempSync(join(tmpdir(), "ayp-viz-")), "frames.jsonl");
    writeFileSync(file, text);
    const kept = text.trim().split("\n").length - 1;
    await page.setInputFiles("#file", file);
    await page.waitForFunction(() => /frames\.jsonl/.test(document.querySelector("#meta")!.textContent ?? ""), undefined, { timeout: 5000 });
    expect(await viz(() => (window as unknown as { __viz: VizHandle }).__viz.store.history.length)).toBe(kept);
    await page.waitForTimeout(300); // panels refresh five times a second
    expect(await page.textContent("#clock")).toMatch(/^08:00:0\d$/); // opens at the first kept frame
    expect(await page.textContent("#conn")).toBe("recording");
    await page.selectOption("#replay-rate", "100");
    await page.click("#btn-play");
    await page.waitForTimeout(1500);
    const t = await viz(() => (window as unknown as { __viz: VizHandle }).__viz.store.current()!.t);
    expect(t).toBeGreaterThan(60); // ×100 for 1.5 s
    await shot("recording");
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the god-view page in a sea trial", () => {
  let browser: Browser, page: Page, server: VizServer, session: ReturnType<typeof createSession>;
  const errors: string[] = [];

  beforeAll(async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    session = createSession(createTrial("windward-leeward", 1), { scenario: "windward-leeward", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    execute(session, "make sail plain sail");
    execute(session, "sail the course");
    // Until No. 1 is rounded and she is on the run down to the gate.
    for (let i = 0; i < 30 && (session.clock.world.exercise!.progress as { leg: number }).leg < 2; i++) execute(session, "wait 5");
    execute(session, "wait 5");
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 100 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("draws the buoys and the course, and shows the trial's progress, never par (the user, 2026-12-11)", async () => {
    await page.waitForTimeout(500);
    const trial = (await page.textContent("#trial")) ?? "";
    expect(trial).toMatch(/Windward and leeward/);
    expect(trial).toMatch(/1\. the gate: \d+:\d\d/);
    expect(trial).toMatch(/2\. mark 1, leave to larboard: \d+:\d\d/);
    expect(trial).toMatch(/allowed: 2:30:00/);
    expect(trial).not.toMatch(/\bpar\b/);
    expect(await page.textContent("#orders")).toMatch(/at your peril\./);
    expect(await page.textContent("#hud")).toMatch(/Windward and leeward: next the gate/);
    expect(await page.textContent("#log")).toMatch(/No\. 1 rounded, sir/);
    // The page zoomed out to the whole course by itself when the trial's first frame arrived.
    const scale = await page.evaluate(() => (window as unknown as { __viz: VizHandle }).__viz.cam.scale);
    expect(scale).toBeLessThan(0.3);
    // Zoomed in, the Fit button brings the course back into view.
    await page.evaluate(() => { (window as unknown as { __viz: VizHandle }).__viz.cam.scale = 3; });
    await page.click("#btn-fit");
    expect(await page.evaluate(() => (window as unknown as { __viz: VizHandle }).__viz.cam.scale)).toBeCloseTo(scale, 1);
    await page.waitForTimeout(400);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "trial.png") }); }
    expect(errors).toEqual([]);
  });

  it("measures bearings: a click from the ship, q and a click between points, x takes it back, a click on a point deletes it, c clears", async () => {
    const marks = () => page.evaluate(() => { const b = (window as unknown as { __viz: VizHandle }).__viz.bearings; return { pins: b.pins.length, legs: b.legs.length, armed: b.armed }; });
    await page.mouse.click(150, 520); // open water, well away from the ship in the middle of the map
    expect(await marks()).toEqual({ pins: 1, legs: 0, armed: false });
    await page.keyboard.press("q");
    expect((await marks()).armed).toBe(true);
    await page.mouse.click(300, 140);
    expect(await marks()).toEqual({ pins: 1, legs: 1, armed: false });
    await page.keyboard.press("x"); // take the leg back; q is armed again from its start
    expect(await marks()).toEqual({ pins: 1, legs: 0, armed: true });
    await page.mouse.click(320, 160);
    expect(await marks()).toEqual({ pins: 1, legs: 1, armed: false });
    await page.waitForTimeout(300);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "bearings.png") });
    // A click on a point's circle deletes it: the far end of the leg, and the leg with it.
    await page.mouse.move(321, 161);
    expect(await page.evaluate(() => document.querySelector("canvas")!.style.cursor)).toBe("pointer");
    await page.mouse.click(321, 161);
    expect(await marks()).toEqual({ pins: 1, legs: 0, armed: false });
    // Typing an order with a c in it does not clear them.
    await page.fill("#cmd-input", "c");
    await page.press("#cmd-input", "c");
    expect((await marks()).pins).toBe(1);
    await page.fill("#cmd-input", "");
    await page.mouse.click(150, 400); // back on the map
    await page.keyboard.press("c");
    expect(await marks()).toEqual({ pins: 0, legs: 0, armed: false });
    expect(errors).toEqual([]);
  });

  it("lists the first lieutenant's objectives, and draws his reckoning once the captain cons her himself", async () => {
    execute(session, `steer ${Math.round(ours(session.clock.world).ship.heading)}`);
    execute(session, "wait 1");
    await page.evaluate(() => (window as unknown as { __viz: VizHandle }).__viz.store.goLive());
    await page.waitForFunction(() => /objectives/.test(document.querySelector("#officers")!.textContent ?? ""), undefined, { timeout: 10_000 });
    const text = (await page.textContent("#officers")) ?? "";
    expect(text).toMatch(/finish course \(trial\): on track, next: the gate/);
    expect(text).toMatch(/within time \(trial\): (on track|at risk), \d+:\d\d of 150:00/);
    await page.waitForFunction(() => {
      const f = (window as unknown as { __viz: VizHandle }).__viz.store.current() as unknown as { officers?: { reckoning?: { track: unknown[] } | null } };
      return (f.officers?.reckoning?.track.length ?? 0) > 100;
    }, undefined, { timeout: 10_000 });
    await page.waitForTimeout(300);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "reckoning.png") }); }
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the god-view page on the working-up board", () => {
  let browser: Browser, page: Page, server: VizServer, session: ReturnType<typeof createSession>;
  const errors: string[] = [];

  beforeAll(async () => {
    const { createBoard } = await import("../../src/exercise/board.ts");
    session = createSession(createBoard(1, { par: false }), { scenario: "working-up", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    execute(session, "begin out and back");
    execute(session, "wait 1");
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 10 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("shows every exercise in the Working up panel, the one in hand marked, and the orders for it", async () => {
    await page.waitForTimeout(500);
    const board = (await page.textContent("#board")) ?? "";
    expect(board).toMatch(/Day 1/);
    for (const t of ["Windward and leeward", "Out and back", "The triangle", "The narrows", "Bring to by the mark boat"]) expect(board).toContain(t);
    expect(board).toMatch(/▶ Out and back/);
    expect((await page.textContent("#orders")) ?? "").toMatch(/Out and back/);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "board.png") }); }
    expect(errors).toEqual([]);
  });

  it("at the close of the day shows the Port Admiral's letter in the Orders panel; the next day starts afresh", async () => {
    session.clock.world.board!.results.push({ trial: "narrows", title: "The narrows", accomplished: true, grade: "creditable", reason: null, elapsed: 1500, penalties: 0, total: 1500, touches: 0, par: 1400, limit: 1800, splits: [] });
    execute(session, "that will do for today");
    await page.waitForFunction(() => /A letter from the Port Admiral/.test(document.querySelector("#orders")?.textContent ?? ""), undefined, { timeout: 10_000 });
    expect((await page.textContent("#orders")) ?? "").toMatch(/The narrows was performed/);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "letters.png") });
    execute(session, "tomorrow");
    execute(session, "wait 1");
    await page.waitForFunction(() => /Day 2/.test(document.querySelector("#board")?.textContent ?? ""), undefined, { timeout: 10_000 });
    expect((await page.textContent("#orders")) ?? "").toMatch(/By the Port Admiral at Plymouth/);
    expect((await page.textContent("#board")) ?? "").toMatch(/part 1: the exercises under sail/);
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the god-view page in the hoy trial", () => {
  let browser: Browser, page: Page, server: VizServer, session: ReturnType<typeof createSession>;
  const errors: string[] = [];

  beforeAll(async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    session = createSession(createTrial("hoy", 1, { par: false }), { scenario: "hoy", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    execute(session, "sail the course");
    for (let i = 0; i < 30 && !session.clock.world.exercise!.progress.started; i++) execute(session, "wait 1");
    execute(session, "wait 3"); // the hoy under way
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 10 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("draws the hoy under way, and the trial panel says how the chase stands", async () => {
    await page.waitForTimeout(500);
    const trial = (await page.textContent("#trial")) ?? "";
    expect(trial).toMatch(/Board the hoy/);
    expect(trial).toMatch(/the hoy: under way, 4\.0 kn/);
    expect(trial).toMatch(/chase her, lay her aboard/);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "hoy.png") }); }
    expect(errors).toEqual([]);
  });

  it("closing on her, shows the master's station and his reckoning of her in the officers panel", async () => {
    execute(session, "close on the hoy until 2 cables off");
    execute(session, "wait 3");
    await page.waitForFunction(() => /master: close on the hoy/.test(document.querySelector("#officers")?.textContent ?? ""), undefined, { timeout: 15_000 });
    const officers = (await page.textContent("#officers")) ?? "";
    expect(officers).toMatch(/makes her \d+\.\d kn/);
    expect(officers).toMatch(/wants \d+\.\d kn/);
    expect(officers).toMatch(/watch: the hoy (\d+\.\d kn, \d+°|a figure in \d+ s)/); // the watch on vessels: kept with or without an order about her
    expect(officers).toMatch(/con: the master has the ship \(close the hoy/); // the con: who has the helm and the sails
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "station.png") });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the god-view page with a boat hoisted out (the-boat-ahead.md, C4b)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    session = createSession(demo(1), { scenario: "demo", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    execute(session, "wait 1");
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 10 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  const boatsPanel = () => page.evaluate(() => {
    const el = document.querySelector("#boats")!;
    return { hidden: (el.parentElement as HTMLElement).hidden, text: el.textContent ?? "" };
  });
  const shot = async (name: string) => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, `${name}.png`) });
  };

  it("hides the Boats panel while every boat is on the booms", async () => {
    expect((await boatsPanel()).hidden).toBe(true);
  });

  it("names the stage of the hoisting and the time left", async () => {
    execute(session, "hoist out the cutter");
    execute(session, "wait 1");
    await page.waitForFunction(() => /hoisting out: clear away, \d+:\d\d left/.test(document.querySelector("#boats")?.textContent ?? ""), undefined, { timeout: 15_000 });
    expect((await boatsPanel()).hidden).toBe(false);
    expect(errors).toEqual([]);
  });

  it("draws her alongside once she is in the water, a second vessel in the frame", async () => {
    for (let i = 0; i < 20 && session.clock.world.ships.length < 2; i++) execute(session, "wait 1");
    execute(session, "wait 3"); // manned
    await page.waitForFunction(() => /afloat, alongside on her boat rope/.test(document.querySelector("#boats")?.textContent ?? ""), undefined, { timeout: 15_000 });
    const ships = await page.evaluate(() => ((window as unknown as { __viz: { store: { live: { ships: { id: string }[] } } } }).__viz.store.live.ships.map((x) => x.id)));
    expect(ships).toEqual(["apollo", "first-cutter"]);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "boat-alongside.png") }); }
    expect(errors).toEqual([]);
  });

  it("away under her officer, the Boats panel says what he is about, and recalled, that he is coming back", async () => {
    execute(session, "away the cutter");
    execute(session, "wait 2");
    await page.waitForFunction(() => /away, leading \(leg 1 of 4, both lugs\)/.test(document.querySelector("#boats")?.textContent ?? ""), undefined, { timeout: 15_000 });
    await shot("boat-away");
    // Away, the Signals panel says how her flags show to the ship's glass; then her signal for the first turn is in it.
    const signalsHidden = () => page.evaluate(() => (document.querySelector("#signals")!.parentElement as HTMLElement).hidden);
    await page.waitForFunction(() => /cutter's flags to our glass: (readable: \d+° to the eye, [\d.]+ cables off, good to [\d.]+|edge-on|too far)/.test(document.querySelector("#signals")?.textContent ?? ""), undefined, { timeout: 15_000 });
    const w = session.clock.world;
    for (let i = 0; i < 15 && !w.ships[1]?.hoists?.some((h) => h.kind === "signal" && h.up <= w.t && h.down === undefined); i++) execute(session, "wait 1");
    await page.waitForFunction(() => /cutter at her masthead: \d\d: alter course in succession, \w+ points to \w+?(the preparative, )?numeral \d, [a-z0-9 ]+; flying, (preparative up|executed)(; answered)?; (read|read late|not made out|seen, the midshipman's glass on it|not yet seen aboard)/.test(document.querySelector("#signals")?.textContent ?? ""), undefined, { timeout: 15_000 });
    expect(await signalsHidden()).toBe(false);
    await shot("cutter-signal");
    execute(session, "recall the cutter");
    execute(session, "wait 0.2"); // twelve seconds: the hands are still bending it on (a frame goes out only when time has passed)
    await page.waitForFunction(() => /ship at the main: recall: the cutter to returnthe cutter's pendant, the weft; bending on, \d+ s/.test(document.querySelector("#signals")?.textContent ?? ""), undefined, { timeout: 15_000 });
    await shot("recall-bending-on");
    execute(session, "wait 1");
    await page.waitForFunction(() => /away, returning \((making for the gate|running in to her place), both lugs\)/.test(document.querySelector("#boats")?.textContent ?? ""), undefined, { timeout: 15_000 });
    await shot("boat-returning");
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the god-view page with a boat alongside, close in (the-boat-ahead.md, C4b)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    session = createSession(demo(1), { scenario: "demo", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    execute(session, "hoist out the cutter");
    for (let i = 0; i < 20 && session.clock.world.ships.length < 2; i++) execute(session, "wait 1");
    execute(session, "wait 3");
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 10 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  const viz = <T>(fn: () => T) => page.evaluate(fn);

  it("draws her at true scale too, close in", async () => {
    const before = await viz(() => (window as unknown as { __viz: VizHandle }).__viz.renders);
    await viz(() => { (window as unknown as { __viz: VizHandle }).__viz.cam.scale = 9; });
    await page.waitForFunction((n) => (window as unknown as { __viz: VizHandle }).__viz.renders > n + 2, before, { timeout: 15_000 });
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "boat-alongside-close.png") });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the god-view page in the exercise of following the cutter (the-boat-ahead.md, G5)", () => {
  let browser: Browser, page: Page, server: VizServer, session: ReturnType<typeof createSession>;
  const errors: string[] = [];

  beforeAll(async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    session = createSession(createTrial("boat", 1, { par: false }), { scenario: "boat", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    const ex = session.clock.world.exercise!;
    if (ex.kind !== "lead") throw new Error("not following the boat");
    // Hoist her out, send her away, and follow her until she has turned once.
    execute(session, "hoist out the cutter");
    execute(session, "wait 11");
    execute(session, "away the cutter");
    execute(session, "wait 1");
    execute(session, "keep station two cables astern of the cutter");
    for (let i = 0; i < 20 && ex.progress.turns.length === 0; i++) execute(session, "wait 1");
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 10 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 180_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("draws her wake and the station on it, and the Trial panel says how the station, the turns and the signals stand", async () => {
    await page.waitForTimeout(500);
    const trial = (await page.textContent("#trial")) ?? "";
    expect(trial).toMatch(/Follow the cutter/);
    expect(trial).toMatch(/clock: running since the order to hoist her out/);
    expect(trial).toMatch(/station: 1\.5 to 2\.5 cables behind her by her wake, within 1\.3 of it/);
    expect(trial).toMatch(/(in station|out of station or not leading): out of it /);
    expect(trial).toMatch(/turns made where she made them: [01] of 1/);
    expect(trial).toMatch(/her signals answered: 1 of 1/);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "follow-cutter.png") }); }
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("a picture of the moment (the-opposing-captain.md, P6)", () => {
  it("captures the god view of a saved game at its end, under the captain's eye and without it", async () => {
    const { newGame, moveGame } = await import("../../src/cli/play.ts");
    const { capture, recordingOf } = await import("../../src/cli/picture.ts");
    let log = newGame("sham-fight", 4, { par: false }).log;
    log = moveGame(log, ["beat to quarters"], { par: false, minutes: 8 }).log;
    const m = moveGame(log, ["keep station on her beam, two cables off"], { par: false, minutes: 20, frames: true });
    expect(m.frames.at(-1)!.ships.find((s) => s.id === "circe")!.mind).toBeDefined();
    const dir = mkdtempSync(join(tmpdir(), "ayp-picture-"));
    const recording = recordingOf(m.frames, { scenario: "sham-fight", seed: 4 });
    for (const eye of [true, false]) {
      const png = join(dir, `${eye ? "eye" : "review"}.png`);
      expect(await capture(recording, png, { captainsEye: eye })).toBeNull();
      expect(existsSync(png)).toBe(true);
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, `sham-fight-${eye ? "eye" : "review"}.png`), readFileSync(png)); }
    }
  }, 300_000);
});

describe.skipIf(!RUN)("the coast layer in the god view (the-coast.md, section 7; CS10)", () => {
  let browser: Browser, page: Page, server: VizServer;
  const errors: string[] = [];

  beforeAll(async () => {
    const { raidLevel } = await import("../../src/cli/raid-level.ts");
    // The raid, on the bay of Saint-Brieuc and its old French chart: the chart's errors over the truth.
    const session = createSession(raidLevel(1), { scenario: "raid", seed: 1, autoPause: false });
    ours(session.clock.world).shoals = [{ x: ours(session.clock.world).ship.x + 600, y: ours(session.clock.world).ship.y }];
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    execute(session, "wait 1");
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 0 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("has the chart's errors from the hello, and in each frame the water under her keel and the master's shoals", async () => {
    type M = { __viz: { store: { meta: { chartErrors?: unknown[] | null }; current(): { coast?: { underKeel?: number; believed?: unknown[] } } | null }; layers: { coast?: boolean } } };
    const got = await page.evaluate(() => {
      const v = (window as unknown as M).__viz, f = v.store.current()!;
      return { errors: v.store.meta.chartErrors?.length ?? 0, underKeel: f.coast?.underKeel, believed: f.coast?.believed?.length ?? 0, layer: v.layers.coast };
    });
    expect(got.errors).toBeGreaterThan(100);
    expect(typeof got.underKeel).toBe("number");
    expect(got.believed).toBe(1);
    expect(got.layer).toBe(true);
    // Zoomed out to a few miles, so the chart's errors near her and the master's shoal are in the picture.
    await page.evaluate(() => { (window as unknown as { __viz: { cam: { scale: number } } }).__viz.cam.scale = 0.12; });
    await page.waitForTimeout(500);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "coast.png") }); }
    // And among the rocks: the view on the first rock the chart moves, its true place joined to where the chart puts it.
    await page.evaluate(() => {
      type V = { __viz: { view: { follow: boolean }; cam: { cx: number; cy: number; scale: number }; store: { meta: { chartErrors?: { x: number; y: number; fate: string }[] | null } } } };
      const v = (window as unknown as V).__viz, e = v.store.meta.chartErrors!.find((x) => x.fate === "moved")!;
      v.view.follow = false; v.cam.cx = e.x; v.cam.cy = e.y; v.cam.scale = 0.25;
    });
    await page.waitForTimeout(500);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "coast-errors.png") });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the land in a live session on a coast level (the user's UAT, 2026-12-18)", () => {
  let browser: Browser, page: Page & { screenshot(o: { path?: string; clip?: object }): Promise<Buffer> }, server: VizServer;

  beforeAll(async () => {
    const { landingLevel } = await import("../../src/cli/landing-level.ts");
    const session = createSession(landingLevel(6), { scenario: "landing", seed: 6, autoPause: false });
    server = await startVizServer(session, { port: 0, staticDir: PAGE, liveHz: 10 });
    execute(session, "wait 1");
    const { chromium } = loadPlaywright();
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
    page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 }) as typeof page;
    await page.goto(server.url);
    await page.waitForFunction(() => {
      const v = (window as unknown as { __viz?: VizHandle }).__viz;
      return !!v && v.connected && v.store.history.length > 0 && v.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("opens framed on the ship and the cove the orders name, three and a half miles off (T93)", async () => {
    type V = { __viz: { cam: { scale: number }; store: { meta: { places?: { name: string; x: number; y: number }[] | null }; current(): { ships: { pose: { x: number; y: number } }[] } | null } } };
    const got = await page.evaluate(() => {
      const v = (window as unknown as V).__viz, ship = v.store.current()!.ships[0]!.pose, cove = v.store.meta.places?.[0];
      const c = document.querySelector("canvas")!;
      return { cove: cove?.name, px: cove ? Math.hypot(cove.x - ship.x, cove.y - ship.y) * v.cam.scale : Infinity, half: Math.min(c.clientWidth, c.clientHeight) / 2 };
    });
    expect(got.cove).toBe("the cove");
    // The cove lies on screen, inside the margin, the ship being at the centre.
    expect(got.px).toBeLessThan(got.half);
    expect(got.px).toBeGreaterThan(got.half / 4);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, "landing-opening.png"), await page.screenshot({})); }
  });

  it("draws the shore's colour on the screen when zoomed out to see the coast, three miles off", async () => {
    await page.evaluate(() => { (window as unknown as { __viz: { cam: { scale: number } } }).__viz.cam.scale = 0.04; });
    await page.waitForTimeout(800);
    const png = await page.screenshot({});
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, "landing-land.png"), png); }
    // The land's colour (tools/viz/src/land.ts, LAND_RGBA) counted in the canvas's own pixels.
    const landPixels = await page.evaluate(async () => {
      const src = document.querySelector("canvas")!.toDataURL();
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i]! - 0x6b) < 12 && Math.abs(d[i + 1]! - 0x5a) < 12 && Math.abs(d[i + 2]! - 0x3c) < 12) n++;
      return n;
    });
    expect(landPixels).toBeGreaterThan(500);
  });
});
