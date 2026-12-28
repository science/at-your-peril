/**
 * Browser smoke test of the captain's view against a real game (the-captains-view.md, CV7 to CV9): on the quarterdeck, the first of five files.
 * Slow, and needs Chromium and a built page, so it is skipped unless DECK_E2E=1. Run it with ./scripts/test.sh deck. DECK_SHOTS=<folder> saves a picture
 * at each step. What the five files share is in e2e-support.ts.
 */
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { ours } from "../../src/orders/world.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

describe.skipIf(!RUN)("the captain's view in the browser", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const benchDir = mkdtempSync(join(tmpdir(), "deck-bench-"));
  const errors: string[] = [];

  beforeAll(async () => {
    session = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: false });
    execute(session, "wait 2");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10, benchDir });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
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

  it("the right button held on the picture opens nothing (the user's UAT, 2026-12-26: the wheel put away till they ask for it)", async () => {
    await page.mouse.move(700, 400);
    await page.mouse.down({ button: "right" });
    expect(await page.evaluate(() => (document.querySelector("#wheel") as HTMLElement).hidden)).toBe(true);
    await page.mouse.move(640, 340);
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => /> what are your intentions\?/.test(document.querySelector("#words")!.textContent ?? ""))).toBe(false);
    expect(errors).toEqual([]);
  });

  it.skip("gives an order from the wheel: the right button held opens it, let go over an order to give it (first-person-view.md, P9)", async () => {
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
    // With the answers to it (the user's UAT, 2026-12-26: "Orders" is his written orders).
    expect(captain.some((l) => !l.startsWith("> "))).toBe(true);
    expect(captain.some((l) => /^\[\d\d:\d\d\] Leadsman/.test(l))).toBe(false);
    await page.click('#log-tabs button[data-filter="officers"]');
    const officers = await shown();
    expect(officers.some((l) => /^Master: Make for No\. 1 buoy/.test(l))).toBe(true);
    expect(officers.some((l) => l.startsWith("> "))).toBe(false);
    await shot("4b-officers-only");
    await page.click('#log-tabs button[data-filter="all"]');
    expect((await shown()).length).toBeGreaterThan(officers.length);
    expect(errors).toEqual([]);
  });

  it("shows what is open under the Alerts filter, with a button for each answer, and the urgent at the foot of the slate (T145)", async () => {
    const w = session.clock.world;
    w.officers.inquiry = { kind: "to-quarters", role: "first-lieutenant", nature: "danger", facts: { object: "x", name: "the brig" }, proposal: { kind: "quarters", beat: "to" }, at: w.t, matter: "e2e" };
    await page.waitForFunction(() => /\(1\)/.test(document.querySelector('#log-tabs button[data-filter="alerts"]')?.textContent ?? ""), undefined, { timeout: 10_000 });
    await page.click('#log-tabs button[data-filter="alerts"]');
    expect(await page.evaluate(() => (document.querySelector("#words") as HTMLElement).hidden)).toBe(true);
    const alert = await page.textContent("#alerts .alert.urgent p");
    expect(alert).toMatch(/^\[\d\d:\d\d\] First lieutenant: .*beat to quarters/i);
    expect(await page.evaluate(() => [...document.querySelectorAll("#alerts .alert button")].map((b) => b.textContent))).toEqual(["yes", "no"]);
    await page.waitForFunction(() => (document.querySelector("#slate")?.textContent ?? "").split("\n").at(-1)!.startsWith("⚑ ["), undefined, { timeout: 5_000 });
    await shot("t145-alerts");
    await page.click("#alerts .alert button:nth-of-type(2)");
    await page.waitForFunction(() => document.querySelector("#alerts .none")?.textContent === "Nothing open, sir.", undefined, { timeout: 10_000 });
    expect(w.officers.inquiry).toBeNull();
    expect((await page.textContent("#slate")) ?? "").not.toMatch(/⚑/);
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
});
