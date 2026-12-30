/**
 * The white rock by night from the deck (src/orders/rock-glimpse.ts; the user, 2026-12-29): in the glass always very faint, and now and again a faint light on its top, with the
 * mill dark on the sky above it, so that the two can be kept in line by eye all the way out. Never named, and the glass held on it has nothing of it. Slow; skipped unless
 * DECK_E2E=1 (./scripts/test.sh deck). `DECK_VIEW=new` tries it in the new view; with `DECK_SHOTS` every place is kept as a picture.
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
const mill = PILOTS_MARKS.find((m) => m.id === "mill")!, EVENING = (19 - 8) * 3600;

describe.skipIf(!RUN)("the white rock by night", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  /**
   * On her way out, so far along the line and so far to the east of it (m), looking aft from the larboard side of the quarterdeck at the mill (from the taffrail the ensign staff is before it): with the light on the rock at its best in
   * the hour, or with none.
   */
  const look = async (along: number, off: number, lit: boolean, glass = true, names = false) => {
    const w = session.clock.world, me = ours(w).ship, at = onTheLine(along, off);
    Object.assign(me, { ...at, heading: PILOTS_LINE + 180, u: 0, v: 0 });
    let best = { t: EVENING, g: 0 };
    for (w.t = EVENING; w.t < EVENING + 1200; w.t++) { const g = rockGlimpse(w)?.glass ?? 0; if (lit ? g > best.g : g === 0) { best = { t: w.t, g }; if (!lit) break; } }
    w.t = best.t;
    for (const told of session.observers) told(w, []);
    const bearing = (Math.atan2(mill.x - at.x, mill.y - at.y) * 180) / Math.PI;
    await page.evaluate(({ yaw, glass, names }: { yaw: number; glass: boolean; names: boolean }) => { const d = (window as unknown as { __deck: DeckHandle }).__deck; d.look.station = 0; d.look.yaw = ((yaw % 360) + 540) % 360 - 180; d.look.pitch = 0.5; d.look.glass = glass; d.look.names = names; d.look.ribbon = true; }, { yaw: bearing - me.heading, glass, names });
    await page.waitForTimeout(NEW ? 9000 : 1500);
  };
  const shot = async (name: string): Promise<string> => {
    const png = await page.screenshot({ timeout: 90_000 });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, `${NEW ? "new" : "old"}-${name}.png`), png); }
    return Buffer.from(png).toString("base64");
  };
  /**
   * Both of them found in one picture, as he would see them: the mill, black with the sky close on either side of it, and the light on the rock, which has no colour where the sky
   * and the sea are blue. How bright the light is at its most (0 to 255), and how far to the right of the mill its middle lies (px); null for what is not to be found.
   */
  const together = (b64: string) => page.evaluate(async (b64: string) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
    const W = img.width, d = g.getImageData(0, 0, W, 600).data, at = (x: number, y: number) => { const k = 4 * (y * W + x); return [d[k]!, d[k + 1]!, d[k + 2]!] as const; };
    const sky = (x: number, y: number) => { const [r, , b] = at(x, y); return b >= 12 && b > 1.6 * r; };
    let n = 0, sum = 0; const mid = W / 2;
    for (let y = 60; y < 480; y++) for (let x = mid - 110; x < mid + 110; x++) { const [r, gr, b] = at(x, y); if (r + gr + b < 12 && sky(x - 24, y) && sky(x + 24, y)) { n++; sum += x; } }
    let w = 0, right = 0, most = 0;
    for (let y = 350; y < 600; y++) for (let x = 10; x < W - 10; x++) { const [r, gr, b] = at(x, y), least = Math.min(r, gr, b); if (least >= 12 && b < 1.5 * r) { w += least; right += least * x; most = Math.max(most, (r + gr + b) / 3); } }
    return { most, right: n > 40 && w ? right / w - sum / n : null };
  }, b64);

  beforeAll(async () => {
    const w = pilotsLevel(1), v = ours(w);
    delete w.channel!.planning; v.lights = "darkened"; w.sky = { dark: true, moonUp: false } as typeof w.sky;
    // Their lantern comes and goes on the same shore, and is no part of this.
    w.lanterns = [];
    for (const s of Object.values(v.ship.sails)) s.stage = "furled";
    session = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30 * SLOW });
  }, 60 * SLOW);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("the light on its top is faint, and lies under the mill on the line, to the right with her to the east of it and to the left to the west, all the way out", async () => {
    const seen: string[] = [], all: { name: string; most: number; right: number | null }[][] = [];
    for (const [place, along] of [["pool", 0], ["half", -750], ["bar", -1500]] as const) {
      const here: (typeof all)[number] = []; all.push(here);
      for (const off of [-60, -30, 0, 30, 60]) for (const lit of [false, true]) {
        const name = `${place}-${off < 0 ? `west${-off}` : off ? `east${off}` : "line"}-${lit ? "lit" : "trace"}`;
        await look(along, off, lit);
        const a = await together(await shot(name));
        seen.push(`${name}: ${a.most.toFixed(0)} at ${a.right?.toFixed(0) ?? "none"}`);
        if (lit) here.push({ name, ...a }); else if (!NEW) expect(a.most, name).toBe(0);
      }
    }
    if (SHOTS) writeFileSync(join(SHOTS, `${NEW ? "new" : "old"}-measured.txt`), seen.join("\n"));
    // The new view is judged from its pictures: the grain of its night sky and its sea has no one colour.
    if (!NEW) for (const here of all) {
      for (const x of here) { expect(x.right, `${x.name}: ${seen.join("; ")}`).not.toBeNull(); expect(x.most, x.name).toBeLessThan(50); }
      const [w60, w30, line, e30, e60] = here.map((x) => x.right!) as [number, number, number, number, number];
      // From the bar thirty metres are forty dots of the glass. He stands a pace or two to one side of her middle, and the crown is not the middle of the rock.
      expect(Math.abs(line), seen.join("; ")).toBeLessThan(40);
      for (const [a, b] of [[w60, w30], [w30, line], [line, e30], [e30, e60]] as const) expect(b - a, seen.join("; ")).toBeGreaterThan(25);
    }
    expect(errors).toEqual([]);
  }, 900 * SLOW);

  it("is never named, and the glass held on it with the light on it asks for nothing", async () => {
    const labels = () => page.evaluate(() => document.getElementById("labels")!.textContent ?? ""), held = () => session.history.filter((h) => /study (?:rock|mill)/.test(h.line)).length;
    for (const along of [0, -1500]) for (const lit of [true, false]) {
      await look(along, 0, lit, true, true); await page.waitForTimeout(4 * SLOW);
      expect(await page.evaluate(() => document.getElementById("glass-ask")!.hidden)).toBe(true); await page.keyboard.press("Alt+KeyM");
      expect(await labels()).not.toMatch(/white rock|mill/i); expect(held()).toBe(0);
    }
    expect(session.clock.world.channel!.sights?.bearings ?? {}).toEqual({});
    expect(errors).toEqual([]);
  }, 300 * SLOW);
});
