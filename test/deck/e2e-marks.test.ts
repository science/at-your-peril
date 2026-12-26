/**
 * The pilot's marks on the captain's page, in the browser (docs/design/the-pilots-channel.md, PC5): the glass held on one takes its
 * bearing, the sextant brings two together, and the chart is held up on deck. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { onTheLine, PILOTS_ENTRY, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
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

  beforeAll(async () => {
    const w = pilotsLevel(1);
    Object.assign(ours(w).ship, PILOTS_ENTRY, { heading: PILOTS_LINE, u: 2, v: 0 });
    w.t = 8.25 * 3600;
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

  it("shows the rock and the mill in one from the line", async () => {
    await lookTo(PILOTS_LINE);
    await page.waitForTimeout(500);
    await shot("m1-the-line-by-eye");
    await page.keyboard.press("Tab");
    await page.waitForTimeout(500);
    await shot("m2-the-line-in-the-glass");
    expect(await page.evaluate(() => document.getElementById("labels")!.innerText)).toMatch(/white rock/i);
  }, 40 * SLOW);

  it("takes the spire's bearing when the glass is held on it, once he has crossed the deck to where no mast hides it", async () => {
    const taken = () => chartOf(session.clock.world).marks.some((m) => m.kind === "bearing" && m.name === "ruined spire");
    await lookTo(140.6);
    await page.waitForFunction(() => /is in the way/.test((window as unknown as { __deck: Deck }).__deck.words().join("\n")), undefined, { timeout: 20 * SLOW });
    expect(taken()).toBe(false);
    await page.evaluate(() => { (window as unknown as { __deck: Deck }).__deck.look.station = 0; });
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
  }, 90 * SLOW);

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
    w.channel!.guide = { stage: "lying", want: "lie", ...onTheLine(-2020) };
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

  it("the jolly boat's light is ahead and the friends' astern, each by its name", async () => {
    for (const [yaw, name, file] of [[0, "The jolly boat's light", "m6-ahead"], [180, "The friends' light on the white rock", "m7-astern"]] as const) {
      await page.evaluate((y: number) => { const d = (window as unknown as { __deck: Deck }).__deck; d.look.yaw = y; }, yaw);
      await page.waitForFunction((n: string) => document.getElementById("labels")!.innerText.toLowerCase().includes(n.toLowerCase()), name, { timeout: 15 * SLOW });
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${file}.png`) }); }
    }
    expect(await page.evaluate(() => document.getElementById("labels")!.innerText)).not.toMatch(/(?:light|rock) a light/i);
    expect(errors).toEqual([]);
  }, 60 * SLOW);
});
