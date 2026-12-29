/**
 * The chart table in the browser: the eraser, the coast, the chart's tools and the Fix tool.
 * Slow, and needs Chromium and a built page, so it is skipped unless DECK_E2E=1. Run it with ./scripts/test.sh deck. DECK_SHOTS=<folder> saves a picture
 * at each step. What the five files share is in e2e-support.ts.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import type { Beat } from "../../tools/deck/src/tacks.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type Page } from "./e2e-support.ts";

describe.skipIf(!RUN)("the eraser on the first command's chart in the browser (the user's UAT, 2026-12-18)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  type D = { __deck: { chart: () => { pencil: { id: string; kind: string; t: number }[]; sheet: unknown } | null; chartScreen(id: string): { px: number; py: number } | null; chartDraws: number } };

  beforeAll(async () => {
    // The first command prints nothing on the chart: what is on it is the master's pencil.
    session = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
    execute(session, "resume"); // the walk takes time (T231)
    execute(session, "go below");
    execute(session, "wait 100");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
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

  /** T243: a place to windward worked to in two boards, from her place as the chart has it: by account, when she has run on from the last pencilled (T265). */
  it("lays off the boards to a place she cannot lie, and puts the first in the order line", async () => {
    type C = { __deck: { chartAccount(): { lat: number; lon: number } | null; chart(): { beat?: Beat; pencil: { kind: string; t: number; lat: number; lon: number }[] }; chartAt(at: { lat: number; lon: number }): { px: number; py: number } | null; chartTacks(): { tack: string; to: { x: number; y: number } }[] } };
    const { beat, own } = await page.evaluate(() => { const c = (window as unknown as C).__deck.chart(); return { beat: c.beat, own: (window as unknown as C).__deck.chartAccount() ?? c.pencil.filter((m) => m.kind === "position").sort((x, y) => y.t - x.t)[0]! }; });
    expect(beat).toBeDefined();
    const there = { lat: own.lat + Math.cos((beat!.wind * Math.PI) / 180) / 60, lon: own.lon + Math.sin((beat!.wind * Math.PI) / 180) / 60 / Math.cos((own.lat * Math.PI) / 180) }; // a mile dead to windward
    const at = await page.evaluate((ll) => (window as unknown as C).__deck.chartAt(ll)!, there);
    const r = await page.evaluate(() => { const b = document.querySelector("#chart")!.getBoundingClientRect(); return { x: b.x, y: b.y }; });
    const shown = () => page.evaluate(() => (window as unknown as C).__deck.chartTacks().map((b) => b.tack));
    const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
    await page.click('#chart-tools button[data-tool="tacks"]');
    await page.mouse.move(r.x + at.px - 3, r.y + at.py); await page.mouse.move(r.x + at.px, r.y + at.py);
    await page.waitForTimeout(400);
    await shot("10d-the-boards");
    expect(await page.evaluate(() => document.querySelector("#chart-readout")!.textContent)).toMatch(/^Full and by, (starboard|larboard) tack: .*\nGo about\. (Larboard|Starboard) tack: .*\n(In all .* at her speed now, .* knots?(, the log at \d\d:\d\d)?|No way on her now.*)\nSet, not allowed for: .*\n(By|From her place at .*, by) the wind at /);
    const other = beat!.tack === "starboard" ? "larboard" : "starboard";
    expect(await shown()).toEqual([beat!.tack, other]);
    await page.keyboard.down("Shift");
    await page.waitForTimeout(300);
    expect(await shown()).toEqual([other, beat!.tack]);
    await page.keyboard.up("Shift");
    await page.waitForTimeout(300);
    const to = await page.evaluate(() => (window as unknown as C).__deck.chartTacks()[0]!.to);
    const turn = await page.evaluate((ll) => (window as unknown as C).__deck.chartAt(ll)!, { lat: own.lat + to.y / 1852 / 60, lon: own.lon + to.x / 1852 / 60 / Math.cos((own.lat * Math.PI) / 180) });
    await page.mouse.click(r.x + at.px, r.y + at.py);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => [...document.querySelectorAll("input")].map((i) => i.value))).toContain(`full and by on the ${beat!.tack} tack`);
    expect(await page.evaluate(() => (window as unknown as { __deck: { chartLegs: number } }).__deck.chartLegs)).toBe(2);
    await page.click('#chart-tools button[data-tool="move"]');
    await page.waitForTimeout(300);
    // Where to go about is a waypoint, for the master to call (T244).
    expect(session.clock.world.waypoints).toMatchObject([{ name: "P", tack: other }]);
    await shot("10e-the-boards-pencilled");
    // Rubbed out by the right button, as any line of his: each at its middle.
    const start = await page.evaluate((ll) => (window as unknown as C).__deck.chartAt(ll)!, own);
    for (const [a, b] of [[turn, at], [start, turn]] as const) {
      const x = r.x + (a.px + b.px) / 2, y = r.y + (a.py + b.py) / 2;
      await page.mouse.move(x - 2, y); await page.mouse.move(x, y); await page.waitForTimeout(300);
      await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(300);
    }
    expect(await page.evaluate(() => (window as unknown as { __deck: { chartLegs: number } }).__deck.chartLegs)).toBe(0);
    // The mark to go about at stays till it is rubbed out by itself.
    expect(session.clock.world.waypoints).toHaveLength(1);
    await page.mouse.move(r.x + turn.px - 2, r.y + turn.py); await page.mouse.move(r.x + turn.px, r.y + turn.py); await page.waitForTimeout(300);
    await page.mouse.click(r.x + turn.px, r.y + turn.py, { button: "right" }); await page.waitForTimeout(500);
    expect(session.clock.world.waypoints).toBeUndefined();
    expect(errors).toEqual([]);
  }, 60_000);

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
      await page.mouse.click(mid.px, mid.py + 3); // one of her own places: it asks at the first (the user's UAT, 2026-12-26)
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
    // One of her own places asks at the first click, and goes at the second; any other mark goes at once.
    const kinds = await page.evaluate((ids) => ids.map((id) => (window as unknown as D).__deck.chart()!.pencil.find((m) => m.id === id)!.kind), marks);
    const rub = async (i: number, x: number, y: number) => { await page.mouse.click(x, y); if (kinds[i] === "position") await page.mouse.click(x, y); };
    // On the mark itself.
    const first = await page.evaluate((id) => (window as unknown as D).__deck.chartScreen(id)!, marks[0]!);
    await rub(0, first.px, first.py);
    await page.waitForFunction((id) => !(window as unknown as D).__deck.chart()!.pencil.some((m) => m.id === id), marks[0]!, { timeout: 15_000 });
    // On the time written beside it, as a captain points at a mark.
    const second = await page.evaluate((id) => (window as unknown as D).__deck.chartScreen(id)!, marks[1]!);
    await rub(1, second.px + 24, second.py + 12);
    await page.waitForFunction((id) => !(window as unknown as D).__deck.chart()!.pencil.some((m) => m.id === id), marks[1]!, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the coast on the chart in the browser (the-coast.md, CS9)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    // The raid, in the bay of Saint-Brieuc on its old French chart: the lead kept going a few minutes, then below.
    session = createSession(raidLevel(1), { scenario: "raid", seed: 1, autoPause: false });
    execute(session, "keep the lead going");
    execute(session, "wait 4");
    execute(session, "resume"); // the walk takes time (T231)
    execute(session, "go below");
    execute(session, "wait 1");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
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
    await page.waitForFunction(() => /^[NESW][A-Za-z ]*, .+ from her place at \d\d:\d\d\n(.* at her speed now, .* knots?.*|No way on her now.*)\nSet, not allowed for: .+$/.test(document.querySelector("#chart-readout")!.textContent ?? ""), undefined, { timeout: 5000 });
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
    // One of her own plotted places, in red, is not lit under the pointer nor taken by the right button (the user's UAT, 2026-12-26).
    const place = await herPlace(), still = () => page.evaluate((id) => (window as unknown as C).__deck.chart().pencil.some((m) => m.id === id), place.id);
    await page.click('#chart-tools button[data-tool="move"]');
    await page.mouse.move(place.px + 1, place.py + 1); await page.waitForTimeout(200);
    await page.mouse.click(place.px, place.py, { button: "right" });
    await page.waitForTimeout(600);
    expect(await still()).toBe(true);
    // The eraser asks first; off the mark, it forgets that it asked; and the second click on it takes it, by a command the game keeps.
    const readout = () => page.evaluate(() => { const r = document.querySelector("#chart-readout") as HTMLElement; return r.hidden ? "" : r.textContent; });
    await page.click('#chart-tools button[data-tool="eraser"]');
    await page.mouse.move(place.px + 2, place.py); await page.mouse.click(place.px, place.py);
    expect(await readout()).toMatch(/^Delete location fix\?/);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "11c-delete-a-fix.png") });
    await page.mouse.move(place.px + 5, place.py + 160); await page.waitForTimeout(150);
    expect(await readout()).toBe("");
    await page.mouse.click(place.px, place.py); await page.waitForTimeout(500);
    expect(await still()).toBe(true);
    await page.mouse.click(place.px, place.py);
    await page.waitForFunction((id) => !(window as unknown as C).__deck.chart().pencil.some((m) => m.id === id), place.id, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the Fix tool on the chart in the browser (the coordinator's item 5)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  type D = { __deck: { chart: () => { pencil: { id: string; kind: string; t: number; by: string; fixed?: boolean }[] } | null; chartScreen(id: string): { px: number; py: number } | null; chartDraws: number } };

  beforeAll(async () => {
    session = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
    execute(session, "resume"); // the walk takes time (T231)
    execute(session, "go below");
    execute(session, "wait 100");
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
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
