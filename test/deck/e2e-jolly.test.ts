/**
 * The jolly boat on her errand, seen from the deck (docs/design/our-boats.md, T288; the user, 2026-12-30: "we need to develop the system for seeing the jolly boat as an object in the
 * world"): drawn with her four oars as she pulls in, at the sand, coming off, and alongside with them boated. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). `DECK_VIEW=new`
 * tries it in the new view; with `DECK_SHOTS` each is kept as a picture.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { bodyToWorld, worldToBody } from "../../src/ship/outline.ts";
import { at, four, inPool, jolly, say } from "../support/pool.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

const NEW = /view=new/.test(VIEW), SLOW = NEW ? 5000 : 1000;
type Handle = DeckHandle & { oars(id: string): number };

describe.skipIf(!RUN)("the jolly boat seen from the deck", () => {
  let browser: Browser, page: Page, server: VizServer, s: Session, w: World;
  const errors: string[] = [], hour = Number(process.env.JOLLY_HOUR ?? 16.5);
  const stage = () => soldiersOf(w)!.ferried?.jolly?.stage;
  const runTo = (done: () => boolean) => { for (let i = 0; i < 3000 && !done(); i++) say(s, "wait 0.05"); expect(done()).toBe(true); };
  /** Looks at her through the glass, and counts the oars drawn. */
  const seen = async (name: string): Promise<number> => {
    for (const told of s.observers) told(w, []);
    const me = ours(w).ship, v = jolly(w)!.ship, side = worldToBody(me, v).y > 0 ? 1 : 0, eye = bodyToWorld(me, -7, side ? 2.6 : -2.6), bearing = (Math.atan2(v.x - eye.x, v.y - eye.y) * 180) / Math.PI, off = Math.hypot(v.x - eye.x, v.y - eye.y);
    await page.evaluate(({ yaw, glass, down, side }) => { const d = (window as unknown as { __deck: Handle }).__deck; d.look.station = side; d.look.yaw = ((yaw % 360) + 540) % 360 - 180; d.look.pitch = down; d.look.glass = glass; d.look.names = false; }, { yaw: bearing - me.heading, glass: off > 45, down: Math.max(-40, (-Math.atan2(4.5, off) * 180) / Math.PI), side });
    await page.waitForTimeout(NEW ? 9000 : 1500);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, `${NEW ? "new" : "old"}-${name}.png`), await page.screenshot({ timeout: 90_000 })); }
    return page.evaluate(() => (window as unknown as { __deck: Handle }).__deck.oars("jolly-boat"));
  };

  beforeAll(async () => {
    ({ s, w } = inPool(at(Math.floor(hour), (hour % 1) * 60)));
    Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    say(s, "send the jolly boat for the soldiers");
    server = await startVizServer(s, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30 * SLOW });
    // His written orders, laid before him as the level begins, are put away.
    await page.click("#paper .foot .close", { timeout: 20 * SLOW });
  }, 60 * SLOW);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("lies alongside with her oars boated, and pulls away with four", async () => {
    runTo(() => !!jolly(w) && w.t >= (soldiersOf(w)!.ferried!.jolly!.until ?? 0) - 20);
    expect(await seen("1-alongside")).toBe(0);
    runTo(() => stage() === "in" && Math.hypot(jolly(w)!.ship.x - ours(w).ship.x, jolly(w)!.ship.y - ours(w).ship.y) > 60);
    expect(await seen("2-pulling-in")).toBe(4);
  }, 90 * SLOW);
  it("is seen at the sand, and coming off", async () => {
    runTo(() => stage() === "loading"); say(s, "wait 0.3"); await seen("3-at-the-sand");
    runTo(() => stage() === "out"); say(s, "wait 0.2"); expect(await seen("4-backing-off")).toBe(4);
    runTo(() => Math.hypot(jolly(w)!.ship.x - ours(w).ship.x, jolly(w)!.ship.y - ours(w).ship.y) < 60);
    expect(await seen("5-coming-up")).toBe(4);
    expect(errors).toEqual([]);
  }, 120 * SLOW);
});
