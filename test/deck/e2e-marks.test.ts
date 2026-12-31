/**
 * The pilot's marks on the captain's page, in the browser (docs/design/the-pilots-channel.md, PC5): the glass put on one offers its
 * bearing, the sextant brings two together, and the chart is held up on deck. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { onTheLine, PILOTS_ENTRY, PILOTS_LINE, PILOTS_MARKS } from "../../src/coast/pilots-bay.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { chartOf } from "../../src/orders/chart.ts";
import { ours } from "../../src/orders/world.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

type Deck = DeckHandle & { sextant(): { up: boolean; deg: number } };

/** A second, or in the new view, drawn here without a card, five (ms). */
const SLOW = /view=new/.test(VIEW) ? 5000 : 1000;

describe.skipIf(!RUN)("the pilot's marks from the quarterdeck", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  /** The eye turned to a true bearing. */
  const lookTo = (bearing: number) => page.evaluate((b: number) => { (window as unknown as { __deck: Deck }).__deck.look.yaw = ((b % 360) + 540) % 360 - 180; }, bearing - ours(session.clock.world).ship.heading);
  const arm = () => page.evaluate(() => (window as unknown as { __deck: Deck }).__deck.sextant());

  /** Till the game, which the page has sent an order to, is so. */
  const until = async (so: () => boolean) => { for (let i = 0; i < 150 && !so(); i++) await page.waitForTimeout(SLOW / 10); expect(so()).toBe(true); };

  beforeAll(async () => {
    const w = pilotsLevel(1);
    Object.assign(ours(w).ship, PILOTS_ENTRY, { heading: PILOTS_LINE, u: 2, v: 0 });
    w.t = 8.25 * 3600;
    delete w.channel!.planning; // she has long since sailed
    session = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck?: DeckHandle }).__deck;
      return !!d && d.connected && d.framesIn > 0 && d.renders > 5;
    }, undefined, { timeout: 30 * SLOW });
  }, 60 * SLOW);

  afterAll(async () => { await browser?.close(); await server?.close(); });

  /** The entry worked out on the chart by a captain at the page (the user's UAT, 2026-12-26), the terminal never touched. */
  it("has him rule from each mark, measure the angle, and mark the entry where the lines cross", async () => {
    type C = { __deck: { chart(): { printed: { id: string; name: string; at: { lat: number; lon: number } }[] }; chartAt(at: { lat: number; lon: number }): { px: number; py: number } | null; chartTool(t: string): void; chartLegs: number; chartAngles(): number[] } };
    const w = session.clock.world;
    await page.keyboard.press("Alt+KeyC");
    await page.waitForFunction(() => !(document.querySelector("#chart") as HTMLElement).hidden, undefined, { timeout: 20 * SLOW });
    await page.click('#chart-tools button[data-action="fit"]');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as C).__deck.chart().printed.some((p) => p.id === "entry"))).toBe(false);
    const at = (x: number, y: number) => page.evaluate((ll) => (window as unknown as C).__deck.chartAt(ll)!, toLatLon(w.origin, { x, y }));
    const r = await page.evaluate(() => { const b = document.querySelector("#chart")!.getBoundingClientRect(); return { x: b.x, y: b.y }; });
    const tool = (t: string) => page.click(`#chart-tools button[data-tool="${t}"]`);
    const readout = () => page.evaluate(() => document.querySelector("#chart-readout")!.textContent);
    const ends: { px: number; py: number }[] = [];
    await tool("rule");
    for (const [id, back] of [["tree", 45], ["spire", 320.6]] as const) {
      const m = PILOTS_MARKS.find((x) => x.id === id)!, a = await at(m.x, m.y), far = 3900, b = await at(m.x + far * Math.sin(back * Math.PI / 180), m.y + far * Math.cos(back * Math.PI / 180));
      await page.mouse.move(r.x + a.px, r.y + a.py); await page.mouse.down();
      for (const k of [0.3, 0.7, 1]) await page.mouse.move(r.x + a.px + (b.px - a.px) * k, r.y + a.py + (b.py - a.py) * k);
      expect(await readout()).toMatch(id === "tree" ? /^NE, 04[456]°.*\nFrom here the lone tree bears SW, 22[456]°$/ : /^NW ½ N, 32[012]°.*\nFrom here the ruined spire bears SE ½ S, 14[012]°$/);
      if (id === "spire") await shot("m0-ruling-the-second-line");
      await page.mouse.up();
      ends.push({ px: a.px + (b.px - a.px) * 0.35, py: a.py + (b.py - a.py) * 0.35 });
    }
    expect(await page.evaluate(() => (window as unknown as C).__deck.chartLegs)).toBe(2);
    // The protractor: pressed on one line and drawn to the other.
    await tool("protractor");
    await page.mouse.move(r.x + ends[0]!.px, r.y + ends[0]!.py); await page.mouse.down();
    await page.mouse.move(r.x + (ends[0]!.px + ends[1]!.px) / 2, r.y + (ends[0]!.py + ends[1]!.py) / 2);
    await page.mouse.move(r.x + ends[1]!.px, r.y + ends[1]!.py); await page.mouse.up();
    await page.waitForTimeout(300);
    const angles = await page.evaluate(() => (window as unknown as C).__deck.chartAngles());
    expect(angles).toHaveLength(4);
    for (const a of angles) expect(Math.min(Math.abs(a - 84), Math.abs(a - 96))).toBeLessThanOrEqual(1);
    expect(await readout()).toMatch(/^8[345]° and 9[567]°$/);
    await shot("m0b-the-protractor");
    // Back at Move: beside the crossing a ring and a prompt, and a click puts a waypoint at the crossing itself (T244).
    await tool("move");
    const e = await at(PILOTS_ENTRY.x, PILOTS_ENTRY.y), boxOpen = () => page.waitForFunction(() => !(document.querySelector("#chart-name") as HTMLElement).hidden, undefined, { timeout: 15 * SLOW });
    await page.mouse.move(r.x + e.px + 60, r.y + e.py - 4); await page.mouse.move(r.x + e.px + 5, r.y + e.py - 4);
    await page.waitForFunction(() => document.querySelector("#chart-readout")!.textContent === "Click to add a waypoint" && !(document.querySelector("#chart-readout") as HTMLElement).hidden, undefined, { timeout: 15 * SLOW });
    await shot("m0c-the-prompt");
    await page.mouse.click(r.x + e.px + 5, r.y + e.py - 4);
    await boxOpen();
    expect(w.waypoints!.map((x) => x.name)).toEqual(["P"]);
    expect(Math.hypot(w.waypoints![0]!.x - PILOTS_ENTRY.x, w.waypoints![0]!.y - PILOTS_ENTRY.y)).toBeLessThan(90);
    await shot("m0c-its-name");
    // It is the entry, by the box's own button.
    expect(await page.textContent("#chart-name button")).toBe("the entry");
    await page.click("#chart-name button");
    await page.waitForFunction(() => (window as unknown as C).__deck.chart().printed.some((p) => p.id === "entry"), undefined, { timeout: 15 * SLOW });
    expect(w.waypoints).toBeUndefined();
    const placed = w.levelOrders!.places!.find((p) => p.id === "entry")!;
    expect(Math.hypot(placed.x - PILOTS_ENTRY.x, placed.y - PILOTS_ENTRY.y)).toBeLessThan(90);
    await page.waitForTimeout(400);
    await shot("m0c-the-entry-marked");
    // One dropped on the open sheet, and named; his lines rubbed out, it stays; a right click takes it.
    const bare = { px: e.px - 90, py: e.py + 70 };
    await tool("mark");
    await page.mouse.click(r.x + bare.px, r.y + bare.py);
    await boxOpen();
    await page.keyboard.type("the gap"); await page.keyboard.press("Enter");
    await until(() => w.waypoints?.[0]?.name === "the gap");
    await shot("m0c-the-gap");
    await tool("move");
    await page.evaluate(() => { const x = document.querySelector("#chart-tools select") as HTMLSelectElement; x.value = "legs"; x.dispatchEvent(new Event("change")); });
    expect(await page.evaluate(() => (window as unknown as C).__deck.chartLegs)).toBe(0);
    expect(w.waypoints).toHaveLength(1);
    await page.waitForTimeout(400);
    await page.mouse.move(r.x + bare.px + 2, r.y + bare.py); await page.mouse.click(r.x + bare.px + 2, r.y + bare.py, { button: "right" });
    await until(() => !w.waypoints);
    // His orders: folded in the cabin's panel, and whole in the Orders tab.
    const heads = await page.evaluate(() => [...document.querySelectorAll("#chart-orders .written summary")].map((x) => x.textContent));
    expect(heads).toEqual([...w.levelOrders!.heads, ...w.levelOrders!.notes!.map((n) => n.head)]);
    await page.click('#log-tabs button[data-filter="orders"]');
    await page.waitForTimeout(300);
    const whole = await page.evaluate(() => (document.querySelector("#written") as HTMLElement).innerText);
    for (const p of [...w.levelOrders!.lines, ...w.levelOrders!.notes!.map((n) => n.text)]) expect(whole).toContain(p);
    await shot("m0d-orders-at-the-chart");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => (document.querySelector("#below") as HTMLElement).hidden, undefined, { timeout: 20 * SLOW });
    await page.waitForTimeout(500);
    await shot("m0e-orders-on-deck");
    await page.click('#log-tabs button[data-filter="all"]');
    expect(errors).toEqual([]);
  }, 240 * SLOW); // drawn in software, with other suites beside it, over a minute

  /** Whether the glass offers to take a bearing: the words under its middle. */
  const offered = (is: boolean) => page.waitForFunction((b: boolean) => { const e = document.getElementById("glass-ask")!; return e.hidden !== b && (!b || /Alt\+B.*bearing/.test(e.textContent!)); }, is, { timeout: 40 * SLOW });

  it("shows the rock and the mill in one from the line", async () => {
    await lookTo(PILOTS_LINE);
    await page.waitForTimeout(500);
    await shot("m1-the-line-by-eye");
    // No name is on the shore till the glass has been held upon a mark (T255).
    expect(await page.evaluate(() => document.getElementById("labels")!.innerText)).not.toMatch(/white rock|mill/i);
    await page.keyboard.press("Tab");
    await offered(true); await shot("m2a-a-bearing-offered");
    // Held in the glass it is found, and has its name, and no bearing is had of it (the user, 2026-12-31).
    await page.waitForFunction(() => /white rock|mill/i.test(document.getElementById("labels")!.innerText), undefined, { timeout: 40 * SLOW });
    expect(await page.evaluate(() => document.getElementById("labels")!.innerText)).not.toMatch(/\d°/); await offered(true);
    // Offered, and not taken: nothing is ruled, nothing said, till he asks for it (the user, 2026-12-30).
    await page.waitForTimeout(3000);
    expect(session.history.filter((h) => /^study \w+$/.test(h.line))).toEqual([]);
    await page.keyboard.press("Alt+KeyB");
    await page.waitForFunction(() => /(white rock|mill)[^°]*\d°/i.test(document.getElementById("labels")!.innerText), undefined, { timeout: 40 * SLOW });
    expect(session.history.filter((h) => /^study \w+$/.test(h.line))).toHaveLength(1);
    await shot("m2-the-line-in-the-glass");
  }, 60 * SLOW);

  it("takes the spire's bearing by Alt+B with it in the glass, once he has crossed the deck to where no mast hides it", async () => {
    const taken = () => chartOf(session.clock.world).marks.some((m) => m.kind === "bearing" && m.name === "ruined spire");
    await lookTo(140.6);
    await page.waitForFunction(() => /is in the way/.test((window as unknown as { __deck: Deck }).__deck.words().join("\n")), undefined, { timeout: 20 * SLOW });
    await offered(false); await page.keyboard.press("Alt+KeyB"); await page.waitForTimeout(500); expect(taken()).toBe(false);
    await page.evaluate(() => { (window as unknown as { __deck: Deck }).__deck.look.station = 0; });
    await offered(true); await page.keyboard.press("Alt+KeyB");
    await page.waitForFunction(() => /ruined spire\s*SE ½ S, 141°/i.test(document.getElementById("labels")!.innerText), undefined, { timeout: 20 * SLOW });
    await shot("m3-the-spire-taken");
    expect(taken()).toBe(true);
  }, 60 * SLOW);

  it("brings the tree beside the spire in the sextant at 84 degrees, set by the order line and turned by the wheel", async () => {
    await page.fill("#cmd-input", "set the sextant to 83");
    await page.keyboard.press("Enter");
    expect(await arm()).toEqual({ up: true, deg: 83 });
    await page.evaluate(() => { document.getElementById("view")!.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, cancelable: true })); });
    expect((await arm()).deg).toBe(84);
    const was = await page.evaluate(() => (window as unknown as { __deck: Deck }).__deck.renders);
    await page.waitForFunction((n: number) => (window as unknown as { __deck: Deck }).__deck.renders > n + 1, was, { timeout: 30 * SLOW });
    await shot("m4-the-sextant");
    await page.keyboard.press("Alt+KeyX");
    expect((await arm()).up).toBe(false);
  }, 240 * SLOW); // drawn in software, with other suites beside it, over a minute

  it("holds the chart up on deck, and puts it back", async () => {
    await page.keyboard.press("Alt+KeyC");
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => !document.getElementById("chart")!.hidden && !document.getElementById("below")!.hidden)).toBe(true);
    await shot("m5-the-chart-on-deck");
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => !document.getElementById("below")!.hidden)).toBe(false);
    expect(errors).toEqual([]);
  }, 40 * SLOW);
});

describe.skipIf(!RUN)("the way out by night, between two lights (PC7)", () => {
  let browser: Browser, page: Page, server: VizServer;
  const errors: string[] = [];
  beforeAll(async () => {
    const w = pilotsLevel(1), me = ours(w);
    Object.assign(me.ship, onTheLine(-900, 40), { heading: PILOTS_LINE + 180, u: 1, v: 0 });
    me.lights = "darkened";
    w.t = 10.4 * 3600;
    w.channel!.guide = { stage: "lying", want: "lie", ...onTheLine(-2020) }; w.channel!.rock = { asked: 0, with: [], burns: 0 };
    server = await startVizServer(createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: false }), { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck?: DeckHandle }).__deck;
      return !!d && d.connected && d.framesIn > 0 && d.renders > 5;
    }, undefined, { timeout: 30 * SLOW });
  }, 60 * SLOW);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("the jolly boat's light is ahead and the one on the white rock astern, each by its name", async () => {
    for (const [yaw, name, file] of [[0, "The jolly boat's light", "m6-ahead"], [180, "The light on the white rock", "m7-astern"]] as const) {
      await page.evaluate((y: number) => { const d = (window as unknown as { __deck: Deck }).__deck; d.look.yaw = y; }, yaw);
      await page.waitForFunction((n: string) => document.getElementById("labels")!.innerText.toLowerCase().includes(n.toLowerCase()), name, { timeout: 15 * SLOW });
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${file}.png`) }); }
    }
    expect(await page.evaluate(() => document.getElementById("labels")!.innerText)).not.toMatch(/(?:light|rock) a light/i);
    // No charted shore laid on the sea here: the chart has this ground wrong (the user's UAT, 2026-12-27).
    expect(await page.evaluate(() => (window as unknown as { __deck: { charted(): { shown: boolean } } }).__deck.charted().shown)).toBe(false);
    expect(await page.evaluate(() => document.getElementById("labels")!.innerText)).not.toMatch(/charted/i);
    expect(errors).toEqual([]);
  }, 60 * SLOW);
});
