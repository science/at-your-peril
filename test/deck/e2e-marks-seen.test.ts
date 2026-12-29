/**
 * The pilot's marks as the captain has them from the quarterdeck (the agent's play from the page, docs/review/pilots-channel-page.md, "Left", 9 to 11): which
 * way the land lies when he looks away from it; a mark behind our own sails said to be so, with the key that shows it; and his lines on the chart there
 * still when the page is loaded again. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). DECK_SHOTS=<folder> saves the pictures.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { onTheLine, PILOTS_LINE, PILOTS_MARKS } from "../../src/coast/pilots-bay.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { pause } from "../../src/time/controller.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

type Hid = { by: string; go: number | null } | null;
type Deck = DeckHandle & { hiddenMarks(): Record<string, Hid>; marksDrawn(): string[]; landAway(): { dx: number; dy: number } | null; chartLegs: number; chartAt(at: { lat: number; lon: number }): { px: number; py: number } | null };
type W = { __deck: Deck };
/** A second, or in the new view, drawn here without a card, five (ms). */
const SLOW = /view=new/.test(VIEW) ? 5000 : 1000;

describe.skipIf(!RUN)("the pilot's marks, the land and his lines", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`), timeout: 90_000 }); } };
  const lookTo = (bearing: number) => page.evaluate((b: number) => { const d = (window as unknown as W).__deck; d.look.yaw = ((b % 360) + 540) % 360 - 180; d.look.pitch = -2; }, bearing - ours(session.clock.world).ship.heading);
  const hidden = () => page.evaluate(() => (window as unknown as W).__deck.hiddenMarks());
  const labels = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("#labels .label:not(.edge)")].map((e) => ({ text: e.innerText, hidden: e.classList.contains("hidden-mark") })));
  const open = async () => {
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 60 * SLOW });
  };

  const marker = (re: string) => page.waitForFunction((r: string) => [...document.querySelectorAll<HTMLElement>(".label.edge")].some((e) => new RegExp(r).test(e.innerText)), re, { timeout: 30 * SLOW });
  const click = (re: string) => page.evaluate((r: string) => [...document.querySelectorAll<HTMLElement>(".label.edge")].find((e) => new RegExp(r).test(e.innerText))!.click(), re);

  beforeAll(async () => {
    const w = pilotsLevel(1);
    // Coming on to the line in under plain sail, laid a point up into the tide, with nothing found yet.
    Object.assign(ours(w).ship, onTheLine(-2300), { heading: PILOTS_LINE, u: 2, v: 0 });
    w.t = 8.25 * 3600;
    delete w.channel!.planning;
    session = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: false });
    execute(session, "steer 169");
    for (let i = 0; i < 120; i++) stepWorld(w);
    Object.assign(ours(w).ship, onTheLine(-2300), { heading: 182 });
    session.clock.paused = true;
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await open();
  }, 90 * SLOW);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("which way the land lies, when he looks away from all of it; and a click on that turns him to it", async () => {
    await lookTo(350);
    await marker("The land, ");
    await shot("seen-3-the-land-astern");
    await click("The land, ");
    await page.waitForFunction(() => (window as unknown as W).__deck.landAway() === null, undefined, { timeout: 30 * SLOW });
    await page.waitForFunction(() => ![...document.querySelectorAll<HTMLElement>(".label.edge")].some((e) => /The land/.test(e.innerText)), undefined, { timeout: 30 * SLOW });
    expect(await page.inputValue("#cmd-input")).toBe("");
    // Nothing is named that he has not found.
    expect(await page.evaluate(() => document.querySelector("#labels")!.textContent)).not.toMatch(/rock|mill|spire|tree/i);
  }, 180 * SLOW);

  // The new view cuts the foot of the foresail otherwise, and from here the mill shows under it.
  it.skipIf(process.env.DECK_VIEW === "new")("a mark behind our own sail is said to be, in another look from one in sight, and the key it gives shows it", async () => {
    // All four found, by asking what they bear; the mill, out of the picture, is turned to by a click.
    for (const m of ["white rock", "mill", "spire", "lone tree"]) execute(session, `what does the ${m} bear?`);
    await page.evaluate(() => (window as unknown as W).__deck.send("status"));
    await lookTo(350);
    await marker("The mill");
    expect(await page.evaluate(() => document.querySelector(".label.edge.land"))).toBeNull();
    await click("The mill");
    expect(await page.inputValue("#cmd-input")).toBe("the mill ");
    await page.fill("#cmd-input", "");
    const named = (hid: boolean) => page.waitForFunction((h: boolean) => [...document.querySelectorAll<HTMLElement>("#labels .label:not(.edge)")].some((e) => /^The mill/.test(e.innerText) && e.classList.contains("hidden-mark") === h), hid, { timeout: 30 * SLOW });
    await named(true);
    await shot("seen-1-the-mill-hidden");
    const at = await hidden();
    expect(at.mill).toEqual({ by: "foresail", go: 0 });
    expect((await labels()).find((l) => /The mill/.test(l.text))!.text).toMatch(/behind the foresail · Alt\+A to see it$/);
    expect(await page.evaluate(() => document.querySelectorAll("#leaders line.broken").length)).toBeGreaterThan(0);
    // The rock below it is in sight under the foot of the sail, and its name is as it was.
    expect((await labels()).find((l) => /The white rock/.test(l.text))).toMatchObject({ hidden: false });
    await page.keyboard.press("Alt+KeyA");
    await named(false);
    expect((await hidden()).rock).toBeNull();
    expect((await labels()).filter((l) => l.hidden)).toEqual([]);
    await shot("seen-2-from-the-other-side");
  }, 120 * SLOW);

  it("a mark that lies under the slate is named beside it, with a line to the slate's edge at the mark's height", async () => {
    execute(session, "what does the spire bear?");
    await page.evaluate(() => (window as unknown as W).__deck.send("status"));
    await lookTo(177);
    const at = () => page.evaluate(() => {
      const el = [...document.querySelectorAll<HTMLElement>("#labels .label:not(.edge)")].find((e) => /spire/.test(e.innerText)), s = document.querySelector("#slate")!.getBoundingClientRect(), n = el?.getBoundingClientRect();
      const ends = [...document.querySelectorAll("#leaders line")].map((l) => ({ x: Number(l.getAttribute("x2")), y: Number(l.getAttribute("y2")) }));
      return { edge: s.right, foot: s.bottom, name: n && { left: n.left, top: n.top }, ends };
    });
    await page.waitForFunction(() => { const s = document.querySelector("#slate")!.getBoundingClientRect(); return [...document.querySelectorAll("#leaders line")].some((l) => Math.abs(Number(l.getAttribute("x2")) - s.right) < 1); }, undefined, { timeout: 30 * SLOW });
    await shot("seen-7-under-the-slate");
    const a = await at();
    expect(a.name!.left).toBeGreaterThanOrEqual(a.edge);
    expect(a.name!.top).toBeLessThan(a.foot);
  }, 120 * SLOW);

  it("when the light goes the marks lose their names and stand there still, darkening with the land (the user, 2026-12-28)", async () => {
    const w = session.clock.world, was = w.t, ship = { ...ours(w).ship };
    Object.assign(ours(w).ship, onTheLine(-300), { heading: PILOTS_LINE });
    const drawn = () => page.evaluate(() => (window as unknown as W).__deck.marksDrawn());
    const at = async (hour: number, name: string) => {
      w.t = (hour - 8) * 3600;
      await page.evaluate(() => (window as unknown as W).__deck.send("status"));
      await lookTo(150);
      await page.waitForFunction((t: number) => Math.abs((window as unknown as { __deck: { latest(): { t: number } } }).__deck.latest().t - t) < 1, w.t, { timeout: 30 * SLOW });
      await page.waitForTimeout(2 * SLOW);
      await shot(name);
      return (await labels()).filter((l) => /rock|mill|spire|tree/i.test(l.text)).length;
    };
    expect(await at(16.5, "seen-8-light-1630")).toBeGreaterThan(0);
    expect(await at(16.9, "seen-8-light-1654")).toBe(0);
    expect(await drawn()).toEqual(["mill", "rock", "spire", "tree"]);
    expect(await at(17.4, "seen-8-light-1724")).toBe(0);
    expect(await at(19, "seen-8-light-1900")).toBe(0);
    expect(await drawn()).toEqual(["mill", "rock", "spire", "tree"]);
    w.t = was; Object.assign(ours(w).ship, ship);
    await page.evaluate(() => (window as unknown as W).__deck.send("status"));
    await page.waitForTimeout(SLOW);
  }, 180 * SLOW);

  it("his lines are on the chart still when the page is loaded again, and the line in is ticked", async () => {
    const legs = () => page.evaluate(() => (window as unknown as W).__deck.chartLegs);
    const ticked = () => page.evaluate(() => document.querySelector("#chart-orders")!.innerHTML);
    const chart = async () => { await page.keyboard.press("Alt+KeyC"); await page.waitForFunction(() => !(document.querySelector("#chart") as HTMLElement).hidden, undefined, { timeout: 30 * SLOW }); await page.click('#chart-tools button[data-action="fit"]'); await page.waitForTimeout(SLOW); };
    await chart();
    const before = await ticked();
    const r = await page.evaluate(() => { const b = document.querySelector("#chart")!.getBoundingClientRect(); return { x: b.x, y: b.y }; });
    const at = (p: { x: number; y: number }) => page.evaluate((ll) => (window as unknown as W).__deck.chartAt(ll)!, toLatLon(session.clock.world.origin, p));
    await page.click('#chart-tools button[data-tool="rule"]');
    const mill = PILOTS_MARKS.find((m) => m.id === "mill")!;
    for (const [from, to] of [[mill, onTheLine(-2600)], [PILOTS_MARKS.find((m) => m.id === "spire")!, onTheLine(-2200)]] as const) {
      const a = await at(from), b = await at(to);
      await page.mouse.move(r.x + a.px, r.y + a.py); await page.mouse.down();
      for (const k of [0.4, 0.8, 1]) await page.mouse.move(r.x + a.px + (b.px - a.px) * k, r.y + a.py + (b.py - a.py) * k);
      await page.mouse.up();
    }
    await page.waitForTimeout(SLOW);
    expect(await legs()).toBe(2);
    const ruled = await ticked();
    expect(ruled).not.toBe(before);
    await shot("seen-4-ruled");
    await open(); await chart();
    expect(await legs()).toBe(2);
    expect(await ticked()).toBe(ruled);
    await shot("seen-5-loaded-again");
    // Another ruled is another, and one rubbed out stays rubbed out.
    await page.evaluate(() => { const x = document.querySelector("#chart-tools select") as HTMLSelectElement; x.value = "legs"; x.dispatchEvent(new Event("change")); });
    await open();
    await page.waitForTimeout(SLOW);
    expect(await legs()).toBe(0);
    expect(errors).toEqual([]);
  }, 240 * SLOW);

  it("as the level begins, he comes on deck looking forward, and is told where the land is", async () => {
    await server.close();
    session = createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
    pause(session.clock);
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    await open();
    await page.waitForFunction(() => !(document.querySelector("#brief") as HTMLElement).hidden, undefined, { timeout: 30 * SLOW });
    await page.keyboard.press("Escape");
    await page.evaluate(() => (document.querySelector('#chart-orders button[data-plan="sail"]') as HTMLButtonElement).click());
    // The clock runs (here it is the test that steps her), and with that he is on deck.
    for (let i = 0; i < 100 && session.clock.paused; i++) await page.waitForTimeout(SLOW / 10);
    tick(session, 2);
    await page.waitForFunction(() => (document.querySelector("#below") as HTMLElement).hidden, undefined, { timeout: 30 * SLOW });
    await marker("The land, ");
    await shot("seen-6-on-deck-at-the-start");
  }, 180 * SLOW);
});
