/**
 * The captain's view in the browser, going on: into the fog, the strange sail, the walk below and back, and the words' panel.
 * Slow, and needs Chromium and a built page, so it is skipped unless DECK_E2E=1. Run it with ./scripts/test.sh deck. DECK_SHOTS=<folder> saves a picture
 * at each step. What the five files share is in e2e-support.ts.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

describe.skipIf(!RUN)("the captain's view in the browser: into the fog, and below", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    session = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: false });
    execute(session, "wait 2");
    execute(session, "make for number one"); // the course that takes her past the buoy and into the fog
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck?: DeckHandle }).__deck;
      return !!d && d.connected && d.framesIn > 0 && d.renders > 5 && d.shapes.length > 3;
    }, undefined, { timeout: 30_000 });
    await page.keyboard.press("Alt+KeyS"); // from the taffrail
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
    // The filter's button pressed by the page's own hand: the panel is not shown until something has been said.
    const wordsShown = (f: string) => page.evaluate((x) => (document.querySelector(`#log-tabs button[data-filter="${x}"]`) as HTMLElement).click(), f);
    const refused = async (go: string) => {
      const n = session.history.filter((h) => h.line === go).length;
      await wordsShown("captain");
      await page.keyboard.press("F6");
      await page.waitForFunction((g) => { const e = document.querySelector("#ladder") as HTMLElement; return !e.hidden && e.textContent === `The clock is stopped, and the walk takes time: resume first, then ${g}.`; }, go, { timeout: 10_000 });
      expect(session.history.filter((h) => h.line === go).length, "F6 is in the log all the same").toBe(n + 1);
      await wordsShown("all");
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
    // The rule (CT8): a leg from her place, by the reckoning once that has carried her on from the last fix (T265), fills the order line with its order.
    type D = { __deck: { chart: () => { pencil: { id: string; kind: string; t: number }[] }; chartTool(t: string): void; chartScreen(id: string): { px: number; py: number } | null; chartLegs: number } };
    const own = await page.evaluate(() => {
      const d = (window as unknown as D).__deck, ps = d.chart().pencil.filter((m) => m.kind === "position").sort((a, b) => b.t - a.t);
      d.chartTool("rule");
      return { first: ps[ps.length - 1]!.id, at: d.chartScreen("her place")! };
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
    await page.mouse.down(); await page.mouse.up(); // it asks at the first (the user's UAT, 2026-12-26)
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
    await page.evaluate(() => localStorage.removeItem("at-your-peril:deck.words"));
    expect(errors).toEqual([]);
  });
});
