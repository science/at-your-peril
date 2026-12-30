/**
 * The pilot's bay seen from the quarterdeck (docs/design/the-pilots-channel.md, "The land"; T255): from where the captain begins, from the entry, on the
 * bar and in the pool, with the woods drawn and every mark to be made out. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). `DECK_VIEW=new`
 * takes the pictures in the new view.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { onTheLine, PILOTS_ENTRY, PILOTS_LINE, PILOTS_MARKS } from "../../src/coast/pilots-bay.ts";
import { ours } from "../../src/orders/world.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

const NEW = /view=new/.test(VIEW), SLOW = NEW ? 5000 : 1000;
type Deck = DeckHandle & { woods(): number };
const mark = (id: string) => PILOTS_MARKS.find((m) => m.id === id)!;

describe.skipIf(!RUN)("the pilot's bay from the quarterdeck", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  /** What the last picture cost the card: its batches and its triangles. */
  const cost = () => page.evaluate(() => (window as unknown as { __deck: { cost(): { calls: number; triangles: number } } }).__deck.cost());
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${NEW ? "new" : "old"}-${name}.png`), timeout: 90_000 }); } };
  /** Her place, and the eye on a bearing or a mark, with the glass or without; then a picture or two for it to be drawn. */
  const stand = async (p: { x: number; y: number }, to: string | number, glass: boolean, hour = 16.2) => {
    const w = session.clock.world, me = ours(w).ship;
    Object.assign(me, { x: p.x, y: p.y, heading: PILOTS_LINE + 70, u: 0, v: 0 }); w.t = (hour - 8) * 3600;
    const m = typeof to === "number" ? null : mark(to), bearing = m ? (Math.atan2(m.x - p.x, m.y - p.y) * 180) / Math.PI : (to as number);
    // Moved by hand and not by the clock: the server is told that there is a new state to send.
    for (const told of session.observers) told(w, []);
    await page.evaluate(({ yaw, glass }: { yaw: number; glass: boolean }) => { const d = (window as unknown as { __deck: Deck }).__deck; d.look.yaw = ((yaw % 360) + 540) % 360 - 180; d.look.pitch = glass ? 0.6 : 1; d.look.glass = glass; d.look.names = false; }, { yaw: bearing - me.heading, glass });
    await page.waitForTimeout(NEW ? 9000 : 1200);
  };

  beforeAll(async () => {
    const w = pilotsLevel(1);
    Object.assign(ours(w).ship, PILOTS_ENTRY, { heading: PILOTS_LINE + 70, u: 0, v: 0 });
    delete w.channel!.planning;
    session = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30 * SLOW });
  }, 60 * SLOW);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("is drawn from the offing and the entry with no error", async () => {
    await stand({ x: 300, y: 4200 }, 178, false, 15.3); await shot("1-offing");
    await stand({ x: 300, y: 4200 }, "tree", true, 15.3); await shot("1b-offing-glass-tree");
    await stand({ x: 300, y: 4200 }, "tree", false, 15.3); await shot("1c-offing-eye-tree");
    // Where the user lay hove to and could not find it (2026-12-29), and to the westward, where she goes about.
    await stand(onTheLine(-3783, -71), "tree", true, 15.6); await shot("1d-hove-to-glass-tree");
    await stand(onTheLine(-3783, -71), "tree", false, 15.6); await shot("1e-hove-to-eye-tree");
    await stand({ x: -1900, y: 3800 }, "tree", true, 15.6); await shot("1f-west-glass-tree");
    await stand(PILOTS_ENTRY, "mill", false, 16); await shot("2-entry");
    // No name on the shore till he has found the mark; then it is there.
    const names = () => page.evaluate(() => { (window as unknown as { __deck: Deck }).__deck.look.names = true; return new Promise<string>((ok) => setTimeout(() => ok(document.getElementById("labels")!.textContent ?? ""), 1500)); });
    expect(await names()).not.toMatch(/spire|rock|mill/i);
    execute(session, "take a bearing of the mill"); for (const told of session.observers) told(session.clock.world, []);
    await page.waitForFunction(() => { const t = document.getElementById("labels")!.textContent ?? ""; return /mill/i.test(t) && !/spire|rock/i.test(t); }, undefined, { timeout: 20 * SLOW });
    await stand(PILOTS_ENTRY, "tree", true, 16); await shot("2b-entry-glass-tree");
    await stand(PILOTS_ENTRY, "tree", false, 16); await shot("2c-entry-eye-tree");
    expect(await page.evaluate(() => (window as unknown as { __deck: { woods(): number } }).__deck.woods())).toBeGreaterThan(1500);
    expect(errors).toEqual([]);
  }, NEW ? 600_000 : 240_000);

  it("has the spire standing on its hill, from within the channel, and not above it (the user, 2026-12-29)", async () => {
    await stand(onTheLine(-1950), "spire", true, 16.5); await shot("2c-channel-glass-spire");
    await stand(onTheLine(-700), "spire", true, 16.6); await shot("2d-channel-glass-spire");
    expect(errors).toEqual([]);
  }, 240_000);

  it("has the spire standing on its hill, from within the channel, and not above it (the user, 2026-12-29)", async () => {
    await stand(onTheLine(-1950), "spire", true, 16.5); await shot("2c-channel-glass-spire");
    await stand(onTheLine(-700), "spire", true, 16.6); await shot("2d-channel-glass-spire");
    expect(errors).toEqual([]);
  }, 240_000);

  it("is drawn from the bar and the pool with no error", async () => {
    await stand(onTheLine(-1400), "mill", false, 16.3); await shot("3-bar");
    await stand(onTheLine(-1400), "rock", true, 16.3); await shot("3b-bar-glass-rock");
    await stand(onTheLine(0), 190, false, 16.6); await shot("4-pool");
    // 150 batches and 440,000 triangles as measured 2026-12-28 in today's view: light work for a card, and to be kept so.
    if (!NEW) { const c = await cost(); expect(c.calls).toBeLessThan(250); expect(c.triangles).toBeLessThan(700_000); }
    await stand(onTheLine(0), 187, true, 16.6); await shot("4b-pool-glass-cove");
    expect(await page.evaluate(() => (window as unknown as { __deck: { woods(): number } }).__deck.woods())).toBeGreaterThan(1500);
    expect(errors).toEqual([]);
  }, 240_000);
});
