/**
 * The evening in the pilot's channel played from the deck page alone (docs/design/all-on-the-page.md, P6, 1 to 5): every order typed in the page's order
 * line, every question answered by its button under Alerts, and nothing read but what the page shows. The eye at the marks is the test's own, as in
 * test/cli/pilots-demo.test.ts. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). DECK_SHOTS=<folder> saves a picture at each stage.
 */
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, type Session } from "../../src/cli/session.ts";
import { sceneHandler } from "../../src/cli/scene-server.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { byTheLine, PILOTS_ENTRY, PILOTS_LINE, PILOTS_MARKS } from "../../src/coast/pilots-bay.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { norm360 } from "../../src/core/angles.ts";
import { clockWithSeconds } from "../../src/core/clock.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { errandBoat } from "../../src/orders/landing.ts";
import { ours } from "../../src/orders/world.ts";
import { pause } from "../../src/time/controller.ts";
import { shoreAwaitsAnswer } from "../../src/orders/lanterns.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

type Handle = { __deck: DeckHandle };
/** Looked at so often and not at each picture. */
const poll = (ms: number) => ({ timeout: ms, polling: 40 }) as { timeout: number };
const flat = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim();

describe.skipIf(!RUN)("the pilot's channel, played from the page alone", () => {
  let browser: Browser, page: Page, server: VizServer, s: Session, seen = 0, all = "";
  const errors: string[] = [], asked = new Map<string, string[]>();
  const me = () => ours(s.clock.world), line = () => byTheLine(me().ship), hour = () => 8 + s.clock.world.t / 3600;
  /** Drawn seldom (below), so a picture waits until what is drawn is the moment the game stands at, by the page's own clock. */
  const drawn = async () => clockWithSeconds(await page.evaluate(() => (window as unknown as Handle).__deck.latest()!.t));
  const shot = async (name: string) => { if (SHOTS) { await page.waitForFunction((x) => document.querySelector("#time")!.textContent!.startsWith(x), await drawn(), poll(20_000)); mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `pilots-${name}.png`), timeout: 90_000 }); } };

  /** A line typed and entered, and what the page then says that it had not said before. */
  const say = async (text: string): Promise<string> => {
    if (s.dayEnded) throw new Error(`the day is done already, at ${hour().toFixed(2)}, before "${text}"`);
    const t0 = s.clock.world.t;
    await page.fill("#cmd-input", text); await page.press("#cmd-input", "Enter");
    await page.waitForFunction((n) => (window as unknown as Handle).__deck.words().length > n, seen, poll(30_000));
    if (/^wait/.test(text)) {
      for (let i = 0; i < 600 && (s.clock.world.t === t0 || !s.clock.paused); i++) await new Promise((ok) => setTimeout(ok, 10));
      await page.waitForFunction((t) => ((window as unknown as Handle).__deck.latest()?.t ?? 0) >= t - 0.01, s.clock.world.t, poll(30_000));
    } else await page.waitForTimeout(60);
    const words = await page.evaluate((n) => (window as unknown as Handle).__deck.words().slice(n), seen);
    seen += words.length;
    const said = words.join("\n");
    all += `\n${said}`;
    if (process.env.PILOTS_LOG) appendFileSync(process.env.PILOTS_LOG, `${new Date().toISOString().slice(14, 23)} ${hour().toFixed(2)} ${line().along.toFixed(0)}/${line().off.toFixed(0)} > ${text}\n${said}\n`);
    return said;
  };
  /** What is open under Alerts, each with its answers. */
  const alerts = () => page.evaluate(() => [...document.querySelectorAll("#alerts .alert")].map((a) => ({ text: a.querySelector("p")!.textContent!, answers: [...a.querySelectorAll("button")].map((b) => b.textContent!) })));
  /** An officer's question, if one is open: found on the page, and answered by its button. */
  const answer = async (want: "yes" | "no" = "yes"): Promise<string> => {
    const q = s.clock.world.officers.inquiry;
    if (!q) return "";
    await page.waitForFunction(() => document.querySelectorAll("#alerts .alert button").length > 0, undefined, poll(10_000)).catch(() => undefined);
    const open = await alerts(), meant = (x: string) => /^no\b/i.test(x) === (want === "no"), at = open.find((a) => a.answers.some(meant));
    asked.set(q.kind, at?.answers ?? []);
    expect(at, `${q.kind} is answered by a button: ${JSON.stringify(open)}`).toBeTruthy();
    await page.evaluate((no) => ([...document.querySelectorAll("#alerts .alert button")].find((b) => /^no\b/i.test(b.textContent!) === no) as HTMLButtonElement).click(), want === "no");
    await page.waitForFunction((n) => (window as unknown as Handle).__deck.words().length > n, seen, poll(30_000));
    return "answered";
  };
  let last = -99;
  /** Steered for a track, laid into the stream, and on for so long; a question is answered as it comes. */
  const make = async (track: number, minutes: number): Promise<string> => {
    const w = s.clock.world, st = streamAt(w, me().ship), a = (track * Math.PI) / 180, across = st.east * Math.cos(a) - st.north * Math.sin(a);
    const h = Math.round(norm360(track - (Math.asin(Math.max(-0.9, Math.min(0.9, across / Math.max(1, me().ship.u)))) * 180) / Math.PI));
    let said = "";
    if (Math.abs(h - last) >= 3) { said += await say(`steer ${h}`); last = h; }
    return said + await say(`wait ${minutes}`);
  };
  const to = (p: { x: number; y: number }) => norm360((Math.atan2(p.x - me().ship.x, p.y - me().ship.y) * 180) / Math.PI);

  beforeAll(async () => {
    s = createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "normal" }); pause(s.clock);
    server = await startVizServer(s, { port: 0, deckDir: PAGE, liveHz: 10, scene: sceneHandler({ dir: join(import.meta.dirname, "../../tools/scene/dist"), at: () => null, say: async () => {} }) });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    // Drawn without a card a picture is a second's work, and the page answers nothing meanwhile: here it draws one in a while, and all else goes on.
    await (page as unknown as { addInitScript(f: () => void): Promise<void> }).addInitScript(() => { const next = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => window.setTimeout(() => next(f), 2500); });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as Handle).__deck; return !!d && d.connected && d.framesIn > 0; }, undefined, poll(60_000));
  }, 120_000);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("his orders, his aim and how he stands are before him", async () => {
    // His orders lie over the chart, two pages of them; and then he goes on deck.
    await page.waitForFunction(() => !(document.querySelector("#brief") as HTMLElement).hidden, undefined, poll(30_000));
    expect(flat(await page.textContent("#brief"))).toMatch(/required and directed.*at your peril/);
    await page.evaluate(() => ([...document.querySelectorAll("#brief button")].find((b) => /Turn over/.test(b.textContent!)) as HTMLButtonElement).click());
    expect(flat(await page.textContent("#brief"))).toMatch(/down in your cabin/);
    await page.keyboard.press("Escape");
  }, 60_000);

  it("in to the pool before the light goes", async () => {
    await say("lay off the entry for me"); await say("make sail");
    await say("full and by on the larboard tack");
    const turn = { x: PILOTS_ENTRY.x - 950, y: PILOTS_ENTRY.y + 1160 }, spire = PILOTS_MARKS.find((m) => m.id === "spire")!;
    for (let i = 0, about = false; i < 90; i++) {
      if (!about && to(turn) <= 190) { about = true; await say("tack"); }
      if (about && to(spire) <= 143) break;
      await say("wait 1"); await answer("no");
    }
    await shot("across");
    const entry = s.clock.world.levelOrders!.places!.find((p) => p.id === "entry")!;
    while (line().along < -2150 && hour() < 17) { await make(to(entry), 1); await answer("no"); }
    let furled = false;
    while (line().along < -90 && hour() < 17.5 && !me().crew.moored) {
      const said = await make(PILOTS_LINE + Math.max(-25, Math.min(25, line().off * 0.4)), 0.34);
      if (!furled && /[Hh]ave the sail off her|nearing the pool/.test(said)) { furled = true; await shot("bar"); await say("take in all sail"); }
      await answer("no");
    }
    if (!me().crew.moored) await say("let go the anchor");
    await say("wait 5"); await shot("pool");
    expect(hour()).toBeLessThan(16.85); expect(me().ship.aground).toBeFalsy();
  }, 600_000);

  it("the four landed and the soldiers coming off, each question answered by its button", async () => {
    await say("darken ship"); await say("hoist out the cutter");
    let said = "";
    for (let i = 0; i < 90 && !shoreAwaitsAnswer(s.clock.world); i++) { said += await say("wait 1"); if (s.clock.world.officers.inquiry?.kind !== "light-unanswered") await answer("yes"); }
    // Behind him: the pointer at the picture's edge turns him to it, and it is answered by its button.
    await page.waitForFunction(() => [...document.querySelectorAll<HTMLElement>(".edge")].some((e) => /light on the shore/i.test(e.textContent!)), undefined, poll(40_000));
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".edge")].find((e) => /light on the shore/i.test(e.textContent!))!.click());
    await page.waitForFunction(() => [...document.querySelectorAll<HTMLElement>("#labels *")].some((e) => /light on the shore/i.test(e.textContent!) && !e.classList.contains("edge")), undefined, poll(40_000));
    await shot("the-light");
    await page.evaluate(() => ([...document.querySelectorAll("#alerts .alert button")].find((b) => b.textContent === "answer the light") as HTMLButtonElement).click());
    for (let i = 0; i < 300 && shoreAwaitsAnswer(s.clock.world); i++) await page.waitForTimeout(20);
    expect(s.clock.world.lanterns![0]!.answer, "answered with one light, by the button").toBe(1);
    await say("land the passengers at the cove");
    for (let i = 0; i < 90 && !/The cutter's back/.test(all); i++) { said += await say("wait 1"); await answer("yes"); }
    expect(all).toMatch(/passengers landed, all four/);
    await say("send both boats for the soldiers");
    for (let i = 0; i < 25; i++) { await say("wait 1"); await answer("yes"); }
    expect(all).toMatch(/up the side, sir/);
    await shot("soldiers");
  }, 900_000);

  it("out again, and the night's end read on the page, with the way out of the level", async () => {
    await say("recall the boats");
    for (let i = 0; i < 40 && (errandBoat(s.clock.world) || soldiersOf(s.clock.world)!.ferried!.boat || soldiersOf(s.clock.world)!.ferried!.jolly); i++) { await say("wait 1"); await answer("yes"); }
    await say("hoist in the cutter"); await say("wait 5"); await answer("yes"); await say("weigh anchor");
    for (let i = 0; i < 40 && me().crew.moored; i++) { await say("wait 1"); await answer("yes"); }
    await say("set the topsails"); last = -99;
    for (let i = 0; i < 200 && line().along > -2400 && !me().ship.aground; i++) { await make(norm360(PILOTS_LINE + 180 - Math.max(-25, Math.min(25, line().off * 0.4))), 0.5); await answer("no"); }
    expect(me().ship.aground, all.slice(-1500)).toBeFalsy();
    await shot("out");
    await say("stand out to sea");
    for (let i = 0; i < 3 && !s.dayEnded; i++) { await answer("yes"); await say("stand out to sea"); }
    await page.waitForFunction(() => /night is over/i.test(document.querySelector("#paper h3")?.textContent ?? "") && !(document.querySelector("#paper") as HTMLElement).hidden, undefined, poll(30_000));
    expect(flat(await page.textContent("#paper .text"))).toMatch(/of the hundred and eighty are aboard, all of them hurt or sick.*log to sign.*passengers are ashore/);
    expect(flat(await page.textContent("#paper .foot"))).toMatch(/Leave the level/);
    await shot("the-night-is-over");
    expect(errors).toEqual([]);
    expect(asked.size, [...asked.keys()].join(", ")).toBeGreaterThan(1);
  }, 900_000);
});
