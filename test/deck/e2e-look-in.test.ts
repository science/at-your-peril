/**
 * The captain goes aloft and looks into Bréhat (docs/design/the-captain-aloft.md; T312), played from the deck page alone: F7 takes him up, the glass held on a thing ashore makes out what it is, F7 brings him down, and his yes to the
 * first lieutenant ends it on a page that says what he found. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). DECK_SHOTS=<folder> saves the pictures.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { lookInLevel } from "../../src/cli/look-in-level.ts";
import { createSession, tick, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { pause, resume } from "../../src/time/controller.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

type Seen = { id: string; name?: string; dx: number; dy: number; foot: number; top: number };
type Deck = Omit<DeckHandle, "latest"> & { eyeBody: { x: number; y: number; z: number }; latest(): { t: number; landmarks?: Seen[]; own: { heading: number }; captain?: { at: string } } | null };
type W = { __deck: Deck };
const SLOW = /view=new/.test(VIEW) ? 5000 : 1000;

describe.skipIf(!RUN)("a look into Bréhat from the masthead, on the page", () => {
  let browser: Browser, page: Page, server: VizServer, s: Session;
  const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`), timeout: 90_000 }); } };
  /** The game run on by so many seconds, and the page drawn at the end of it. */
  const run = async (seconds: number) => {
    const w = s.clock.world, to = w.t + seconds; while (w.t < to && !s.dayEnded) { resume(s.clock); tick(s, 0.25); } pause(s.clock);
    if (!s.dayEnded) await page.waitForFunction((t) => ((window as unknown as W).__deck.latest()?.t ?? 0) >= t - 0.6, w.t, { timeout: 60 * SLOW });
  };
  const aim = (id: string) => page.evaluate((q) => {
    const d = (window as unknown as W).__deck, f = d.latest()!, m = f.landmarks?.find((x) => x.id === q); if (!m) return null;
    const e = d.eyeBody, h = (f.own.heading * Math.PI) / 180, dx = m.dx - (Math.sin(h) * e.x + Math.cos(h) * e.y), dy = m.dy - (Math.cos(h) * e.x - Math.sin(h) * e.y), far = Math.hypot(dx, dy);
    d.look.yaw = (((Math.atan2(dx, dy) * 180) / Math.PI - f.own.heading + 540) % 360) - 180; d.look.pitch = (Math.atan2((m.foot + Math.min(m.top, m.foot + 8)) / 2 - ((far * far) / 12742000) * 0.87 - e.z, far) * 180) / Math.PI;
    return m.name ?? "";
  }, id);

  beforeAll(async () => {
    s = createSession(lookInLevel("brehat", 1, { day: 3, t: 25_200, wind: { from: 250, kn: 10 }, contents: { guns: true, soldiers: 1, lying: "privateer" } }), { scenario: "look-in", seed: 1, autoPause: false });
    s.clock.paused = true;
    server = await startVizServer(s, { port: 0, deckDir: PAGE, liveHz: 20 }); browser = await deckBrowser(); page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 3; }, undefined, { timeout: 60 * SLOW });
    await page.waitForSelector("#paper:not([hidden])", { timeout: 10 * SLOW }).catch(() => undefined); await page.keyboard.press("Escape");
  }, 90 * SLOW);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  /** Every name on the page: beside a thing, and at the edge with its arrow. */
  const names = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("#labels *, #edges *")].filter((e) => e.getClientRects().length).map((e) => e.textContent ?? "").join(" | "));
  const UNFOUND = /battery|lugger|soldiers|masts|houses|boats|something ashore/i;

  it("from the deck nothing ashore has a name, and the glass says to go aloft", async () => {
    expect(await aim("vessel")).toBe("something ashore"); expect(await names()).not.toMatch(UNFOUND); await page.evaluate(() => { (window as unknown as W).__deck.look.glass = true; });
    await shot("look-in-1-deck");
    await page.waitForFunction(() => /go aloft/.test((window as unknown as W).__deck.words().join(" ")), undefined, { timeout: 60 * SLOW });
    await page.waitForFunction(() => /Two masts over the land/.test(document.querySelector("#labels")!.textContent!), undefined, { timeout: 20 * SLOW }); expect(await names()).not.toMatch(/battery|lugger|soldiers|houses|boats|something ashore/i);
    await page.evaluate(() => { (window as unknown as W).__deck.look.glass = false; });
  }, 120 * SLOW);

  it("F7 takes him up, and the glass held on a thing makes it out and names it", async () => {
    resume(s.clock); await page.keyboard.press("F7");
    await page.waitForFunction(() => /I have the deck/.test((window as unknown as W).__deck.words().join(" ")), undefined, { timeout: 20 * SLOW });
    await run(240); expect(s.clock.world.cabin!.at).toBe("aloft"); await page.waitForFunction(() => (window as unknown as W).__deck.eyeBody.z > 20, undefined, { timeout: 60 * SLOW });
    expect(await names()).not.toMatch(/battery|lugger|soldiers|houses|boats|something ashore/i);
    await shot("look-in-2-aloft");
    for (const [id, name] of [["vessel", "the lugger"], ["battery", "the battery of two guns"], ["soldiers", "the soldiers"]] as const) {
      await aim(id); await page.evaluate(() => { (window as unknown as W).__deck.look.glass = true; });
      await page.waitForFunction(([q, n]) => (window as unknown as W).__deck.latest()!.landmarks?.find((x) => x.id === q)?.name === n, [id, name] as [string, string], { timeout: 60 * SLOW });
      await page.waitForFunction((n) => [...document.querySelectorAll("#labels *")].some((e) => (e.textContent ?? "").toLowerCase().includes(n)), name, { timeout: 60 * SLOW });
      await shot(`look-in-3-${id}`);
    }
    expect(await names()).not.toMatch(/houses|boats|something ashore/i);
    expect(s.clock.world.look!.found).toEqual(["vessel", "battery", "soldiers"]);
    await page.waitForTimeout(3000); expect(await page.evaluate(() => document.getElementById("glass-ask")!.hidden)).toBe(true); // no bearing is offered of what is on no chart
    await page.keyboard.press("Alt+KeyB"); await page.waitForFunction(() => /a bearing of it would be of no use/.test((window as unknown as W).__deck.words().join(" ")), undefined, { timeout: 20 * SLOW }); expect(await names()).not.toMatch(/\d°/);
    expect(await page.evaluate(() => (window as unknown as W).__deck.words().join(" "))).toMatch(/Through the glass: A lugger at anchor.*Through the glass: .*guns.*Through the glass: .*[Tt]hirty/s);
  }, 400 * SLOW);

  it("F7 brings him down, and his yes ends it on a page of what he found", async () => {
    resume(s.clock); await page.evaluate(() => { (window as unknown as W).__deck.look.glass = false; }); await page.keyboard.press("F7");
    await page.waitForFunction(() => /down/i.test((window as unknown as W).__deck.words().at(-1) ?? ""), undefined, { timeout: 20 * SLOW });
    await run(300); expect(s.clock.world.cabin?.at ?? "deck").toBe("deck");
    await page.waitForFunction(() => /Shall I make sail/.test(document.querySelector("#alerts")?.textContent ?? ""), undefined, { timeout: 30 * SLOW });
    resume(s.clock); await page.fill("#cmd-input", "yes"); await page.press("#cmd-input", "Enter");
    await page.waitForFunction(() => /A lugger at anchor.*Two guns.*Thirty men/s.test(document.querySelector("#paper:not([hidden])")?.textContent ?? ""), undefined, { timeout: 30 * SLOW });
    await shot("look-in-4-found"); expect(errors).toEqual([]);
  }, 200 * SLOW);
});
