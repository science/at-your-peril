/**
 * A level played from the deck page alone (docs/design/all-on-the-page.md, P6): each order typed in the page's order line, each question and each choice
 * laid before him answered by its button under Alerts, and nothing read but what the page shows. DECK_LOG=<file> keeps what the page said, move by move;
 * DECK_SHOTS=<folder> a picture at each stage.
 */
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { sceneHandler } from "../../src/cli/scene-server.ts";
import { createSession, type Session } from "../../src/cli/session.ts";
import { startVizServer } from "../../src/cli/viz-server.ts";
import { clockWithSeconds } from "../../src/core/clock.ts";
import type { World } from "../../src/orders/world.ts";
import { pause } from "../../src/time/controller.ts";
import { deckBrowser, deckPage, PAGE, SHOTS, VIEW, type DeckHandle, type Page } from "./e2e-support.ts";

type Handle = { __deck: DeckHandle };
/** Looked at so often and not at each picture, which is drawn seldom. */
const poll = (ms: number) => ({ timeout: ms, polling: 40 }) as { timeout: number };
const flat = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const deckOf = <T>(page: Page, fn: (d: DeckHandle) => T): Promise<T> => page.evaluate(`(${fn.toString()})(window.__deck)` as unknown as () => T);

export interface OpenAlert { kind: string; text: string; answers: string[] }
export interface Played {
  s: Session; page: Page; errors: string[];
  /** All that the page has said. */
  all(): string;
  /** A line typed and entered, and what the page then says that it had not said before. */
  say(text: string): Promise<string>;
  /** What is open under Alerts, with its buttons. */
  alerts(): Promise<OpenAlert[]>;
  /** The button with these words, pressed; what is then said. */
  press(words: string): Promise<string>;
  /** The Orders tab's aim, the slate, the names on the picture, and the paper lying open (null when none is). */
  aim(): Promise<string>; slate(): Promise<string>; labels(): Promise<string>;
  paper(): Promise<{ title: string; text: string; foot: string } | null>;
  /** On by "next", pressed or typed, until these words are said; `meanwhile` sees to what is asked on the way, and gives true when it has. */
  until(words: RegExp, most?: number, meanwhile?: (said: string) => Promise<boolean>): Promise<string>;
  /** The marker at the picture's edge whose words these are, clicked: he looks that way. Nothing is done if it is before him already. */
  lookAt(words: RegExp): Promise<void>;
  /** A name in the picture before him, and not at its edge. */
  sees(words: RegExp): Promise<void>;
  /** The glass raised or lowered. */
  glass(up: boolean): Promise<void>;
  shot(name: string): Promise<void>;
  close(): Promise<void>;
}

/** The level begun, with its page open and drawn seldom: without a card a picture is a second's work, and the page answers nothing meanwhile. */
export async function playOnPage(level: string, world: World, seed: number, o: { every?: number } = {}): Promise<Played> {
  const s = createSession(world, { scenario: level, seed, autoPause: "normal" }), errors: string[] = [];
  pause(s.clock);
  // The paintings that the deck shows are the scenes', served beside it as the game does.
  const scene = sceneHandler({ dir: join(import.meta.dirname, "..", "..", "tools", "scene", "dist"), at: () => null, say: async () => {} });
  const server = await startVizServer(s, { port: 0, deckDir: PAGE, liveHz: 10, scene }), browser = await deckBrowser(), page = await deckPage(browser, errors);
  await (page as unknown as { addInitScript(f: (ms: number) => void, ms: number): Promise<void> }).addInitScript((ms) => { const next = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => window.setTimeout(() => next(f), ms); }, o.every ?? 2500);
  // The game and the page's driver are one process here: a long "next" holds the driver up, which a player's browser never sees.
  (page as unknown as { setDefaultTimeout(ms: number): void }).setDefaultTimeout(240_000);
  await page.goto(`${server.url}deck/${VIEW}`);
  await page.waitForFunction(() => { const d = (window as unknown as Handle).__deck; return !!d && d.connected && d.framesIn > 0; }, undefined, poll(240_000));
  let seen = (await deckOf(page, (d) => d.words())).length, all = "", lastSeen = "";
  const now = () => s.clock.world.t, log = (text: string) => { if (process.env.DECK_LOG) appendFileSync(process.env.DECK_LOG, text); };

  /** What is said after `act`, once the game has done with it and the page has the frame of it. */
  const after = async (what: string, act: () => Promise<unknown>): Promise<string> => {
    if (s.dayEnded) throw new Error(`the level is over already, before "${what}"`);
    await act();
    await page.waitForFunction((n) => (window as unknown as Handle).__deck.words().length > n, seen, poll(240_000));
    for (let i = 0; i < 6000 && s.inFlight > 0; i++) await new Promise((ok) => setTimeout(ok, 10));
    await page.waitForFunction((t) => ((window as unknown as Handle).__deck.latest()?.t ?? 0) >= t - 0.01, now(), poll(120_000));
    await page.waitForTimeout(130); // the alerts and the chart go out by the server's own beat
    const words = await page.evaluate((n) => (window as unknown as Handle).__deck.words().slice(n), seen);
    seen += words.length;
    const said = words.join("\n");
    all += `\n${said}`;
    const at = JSON.stringify(await p.alerts()), slate = flat(await p.slate()), more = `${at}\n  SLATE ${slate}\n  LABELS ${await p.labels()}`;
    log(`\n=== ${clockWithSeconds(now())} > ${what}\n${said}\n${more === lastSeen ? "" : `  ALERTS ${more}\n`}`);
    lastSeen = more;
    return said;
  };
  const p: Played = {
    s, page, errors,
    all: () => all,
    say: (text) => after(text, async () => { await page.fill("#cmd-input", text); await page.press("#cmd-input", "Enter"); }),
    alerts: () => page.evaluate(() => [...document.querySelectorAll("#alerts .alert")].map((a) => ({ kind: a.className.split(" ")[1]!, text: a.querySelector("p")!.textContent!, answers: [...a.querySelectorAll("button")].map((b) => b.textContent!) }))),
    press: async (words) => {
      const open = await p.alerts();
      expect(open.some((a) => a.answers.includes(words)), `a button "${words}" among ${JSON.stringify(open)}`).toBe(true);
      return after(`[${words}]`, () => page.evaluate((w) => ([...document.querySelectorAll("#alerts .alert button")].find((b) => b.textContent === w) as HTMLButtonElement).click(), words));
    },
    aim: async () => flat(await page.textContent("#written")),
    slate: async () => (await page.textContent("#slate")) ?? "",
    labels: () => page.evaluate(() => [...document.querySelectorAll("#labels > *")].filter((x) => !(x as HTMLElement).hidden && (x as HTMLElement).style.display !== "none").map((x) => x.textContent!.replace(/\s+/g, " ").trim()).filter(Boolean).join(" | ")),
    paper: () => page.evaluate(() => {
      const el = document.querySelector("#paper") as HTMLElement, of = (q: string) => (el.querySelector(q)?.textContent ?? "").replace(/\s+/g, " ").trim();
      return el.hidden ? null : { title: of("h3"), text: of(".text"), foot: of(".foot") };
    }),
    until: async (words, most = 40, meanwhile) => {
      let said = "", before = "";
      for (let i = 0; i < most && !words.test(said) && !s.dayEnded; i++) {
        if (meanwhile && await meanwhile(said)) { if (words.test(all.slice(-4000)) && words.test(said)) break; }
        const open = await p.alerts();
        const more = open.some((a) => a.answers.includes("next")) ? await p.press("next") : await p.say("next");
        if (more === before) break; // he is told the same again, and it is for him to say
        said += `\n${before = more}`;
      }
      expect(said).toMatch(words);
      return said;
    },
    lookAt: async (words) => {
      await page.waitForFunction((re) => [...document.querySelectorAll("#labels .label, #labels .edge")].some((x) => new RegExp(re, "i").test(x.textContent!)), words.source, poll(120_000));
      await page.evaluate((re) => ([...document.querySelectorAll("#labels .edge")].find((x) => new RegExp(re, "i").test(x.textContent!)) as HTMLElement | undefined)?.click(), words.source);
    },
    sees: async (words) => { await page.waitForFunction((re) => [...document.querySelectorAll("#labels .label:not(.edge)")].some((x) => new RegExp(re, "i").test(x.textContent!)), words.source, poll(120_000)); },
    glass: async (up) => { if (await page.evaluate(() => (window as unknown as Handle).__deck.look.glass) !== up) await page.keyboard.press("Tab"); },
    shot: async (name) => {
      if (!SHOTS) return;
      // Drawn seldom, so the picture waits until what is drawn is the moment the game stands at, by the page's own clock, and is drawn twice after he has looked round.
      const n = await deckOf(page, (d) => d.renders), at = clockWithSeconds(await deckOf(page, (d) => d.latest()!.t));
      await page.waitForFunction(([x, c]) => (window as unknown as Handle).__deck.renders > (x as number) + 1 && document.querySelector("#time")!.textContent!.startsWith(c as string), [n, at] as (string | number)[], poll(240_000));
      mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: join(SHOTS, `${level}-${name}.png`), timeout: 90_000 });
    },
    close: async () => { await browser.close(); await server.close(); },
  };
  return p;
}
