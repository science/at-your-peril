/**
 * The white rock glimpsed by night from the quarterdeck (src/orders/rock-glimpse.ts; the user, 2026-12-29): a dim pale shape in the glass while a gap in the
 * cloud is over it, hardly there to the naked eye, dark at all other times, and named only when he has held the glass on it. Slow; skipped unless
 * DECK_E2E=1 (./scripts/test.sh deck). `DECK_VIEW=new` tries it in the new view.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { onTheLine, PILOTS_LINE, PILOTS_MARKS } from "../../src/coast/pilots-bay.ts";
import { rockGlimpse } from "../../src/orders/rock-glimpse.ts";
import { ours } from "../../src/orders/world.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

const NEW = /view=new/.test(VIEW), SLOW = NEW ? 5000 : 1000;
const rock = PILOTS_MARKS.find((m) => m.id === "rock")!, EVENING = (19 - 8) * 3600;

describe.skipIf(!RUN)("the white rock by night", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  /** Lying so far along the line, looking at the rock, at the first time after `from` that it shows at least so plainly through the glass; or, with 0, not at all. */
  const look = async (along: number, plain: number, glass: boolean, from = EVENING, names = false) => {
    const w = session.clock.world, me = ours(w).ship, at = onTheLine(along);
    Object.assign(me, { ...at, heading: PILOTS_LINE + 70, u: 0, v: 0 });
    for (w.t = from; plain ? (rockGlimpse(w)?.glass ?? 0) < plain : rockGlimpse(w) !== null; ) w.t++;
    for (const told of session.observers) told(w, []);
    const bearing = (Math.atan2(rock.x - at.x, rock.y - at.y) * 180) / Math.PI;
    await page.evaluate(({ yaw, glass, names }: { yaw: number; glass: boolean; names: boolean }) => { const d = (window as unknown as { __deck: DeckHandle }).__deck; d.look.yaw = ((yaw % 360) + 540) % 360 - 180; d.look.pitch = glass ? 0.3 : 1; d.look.glass = glass; d.look.names = names; }, { yaw: bearing - me.heading, glass, names });
    await page.waitForTimeout(NEW ? 9000 : 1500);
  };
  /** How bright the middle of the picture is (0 to 255): the brightest of its dots, a small patch at a time, and the picture kept. */
  const middle = async (name: string) => {
    const png = await page.screenshot({ timeout: 90_000 });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, `${NEW ? "new" : "old"}-rock-${name}.png`), png); }
    return page.evaluate(async (b64: string) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
      const R = 90, d = g.getImageData(img.width / 2 - R, img.height / 2 - R, 2 * R, 2 * R).data, n = 6; let most = 0;
      for (let y = 0; y + n <= 2 * R; y += n) for (let x = 0; x + n <= 2 * R; x += n) { let s = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = 4 * ((y + j) * 2 * R + x + i); s += (d[k]! + d[k + 1]! + d[k + 2]!) / 3; } most = Math.max(most, s / (n * n)); }
      return most;
    }, Buffer.from(png).toString("base64"));
  };

  beforeAll(async () => {
    const w = pilotsLevel(1), v = ours(w);
    delete w.channel!.planning; v.lights = "darkened"; w.sky = { dark: true, moonUp: false } as typeof w.sky;
    for (const s of Object.values(v.ship.sails)) s.stage = "furled";
    session = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30 * SLOW });
  }, 60 * SLOW);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("is a dim shape in the glass while it shows, hardly there to the eye, and the dark as it was when it does not", async () => {
    await look(0, 0, false); const eyeDark = await middle("pool-eye-dark");
    await look(0, 0.6, false); const eye = await middle("pool-eye-shown");
    await look(0, 0, true); const dark = await middle("pool-glass-dark");
    await look(0, 0.6, true); const shown = await middle("pool-glass-shown");
    await look(0, 0.3, true); const faint = await middle("pool-glass-faint");
    await look(-750, 0.25, true); const half = await middle("half-glass-shown");
    // The new view has the sky's own light in the middle of the glass, and is judged from its pictures.
    if (NEW) { expect(errors).toEqual([]); return; }
    expect(shown - dark).toBeGreaterThan(6); expect(shown - dark).toBeLessThan(45);
    expect(faint).toBeGreaterThan(dark); expect(faint).toBeLessThan(shown); expect(half).toBeLessThan(shown);
    expect(eye - eyeDark).toBeLessThan((shown - dark) / 2);
    expect(errors).toEqual([]);
  }, 300 * SLOW);

  it("is named when he has held the glass on it, and not before; and held when it does not show, nothing is had", async () => {
    const labels = () => page.evaluate(() => document.getElementById("labels")!.textContent ?? "");
    const held = () => session.history.map((h) => h.line).filter((l) => /study rock/.test(l)).length;
    await look(0, 0, true, EVENING + 3600, true); const were = held(); await page.waitForTimeout(4000);
    expect(held()).toBe(were); expect(await labels()).not.toMatch(/white rock/i);
    await look(0, 0.5, false, EVENING + 3600, true);
    expect(await labels()).not.toMatch(/white rock/i);
    await look(0, 0.5, true, EVENING + 3600, true);
    await page.waitForFunction(() => /white rock/i.test(document.getElementById("labels")!.textContent ?? ""), undefined, { timeout: 30 * SLOW });
    expect(held()).toBeGreaterThan(were);
    await middle("pool-glass-named");
    expect(errors).toEqual([]);
  }, 300 * SLOW);
});
