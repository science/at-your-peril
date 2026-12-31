/**
 * What the deck page's browser tests share: the built page, Playwright's calls as they use them, what the page shows of itself (`__deck`), and a page
 * opened with its errors kept. The tests are in five files, so that several workers may share them (./scripts/test.sh deck): e2e (on the quarterdeck;
 * the longest when the processor draws), e2e-fog (into the fog, and below), e2e-chart (the chart table), e2e-sights (what is seen, and studied) and
 * e2e-scenes (the night, boats, the guns' crews, the holes). Each group starts a browser of its own, some 5 s: with the card that is most of the time.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { launchBrowser } from "../support/browser.ts";

export const RUN = process.env.DECK_E2E === "1";
export const PAGE = join(import.meta.dirname, "../../tools/deck/dist");
/**
 * These tests are of the older view (T201), which the processor can draw quickly enough. What they test of the page itself (the orders, the words, the
 * keys, the chart) is shared by both. `DECK_VIEW=new` runs them on the new view, slowly, to find what differs: not every one can pass there, as some
 * measure how the older view is drawn.
 */
export const VIEW = process.env.DECK_VIEW === "new" ? "?view=new&quality=low" : "?view=old";
export const SHOTS = process.env.DECK_SHOTS ?? "";

export interface Page {
  on(ev: "pageerror", fn: (e: Error) => void): void;
  on(ev: "console", fn: (m: { type(): string; text(): string; location(): { url: string } }) => void): void;
  goto(url: string, o?: { timeout: number }): Promise<unknown>;
  waitForFunction<A>(fn: (arg: A) => unknown, arg?: A, opts?: { timeout: number }): Promise<unknown>;
  waitForSelector(sel: string, opts?: { timeout: number }): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  evaluate<T, A = undefined>(fn: (arg: A) => T, arg?: A): Promise<T>;
  textContent(sel: string): Promise<string | null>;
  fill(sel: string, text: string): Promise<void>;
  press(sel: string, key: string): Promise<void>;
  setViewportSize(size: { width: number; height: number }): Promise<void>;
  screenshot(opts: { path?: string; timeout?: number; clip?: { x: number; y: number; width: number; height: number } }): Promise<Uint8Array>;
  keyboard: { press(key: string): Promise<void>; down(key: string): Promise<void>; up(key: string): Promise<void>; type(text: string): Promise<void> };
  inputValue(sel: string): Promise<string>;
  mouse: { move(x: number, y: number): Promise<void>; down(opts?: { button?: "left" | "right" }): Promise<void>; up(opts?: { button?: "left" | "right" }): Promise<void>; click(x: number, y: number, opts?: { button?: "left" | "right" }): Promise<void>; wheel(dx: number, dy: number): Promise<void> };
  click(sel: string, o?: { timeout: number }): Promise<void>;
  /** Playwright's own: a page's WebSocket routed through the test, its messages seen and changed on the way. */
  routeWebSocket(url: RegExp, fn: (ws: RoutedSocket) => void): Promise<void>;
}
export interface RoutedSocket {
  connectToServer(): { onMessage(fn: (m: string | Buffer) => void): void; send(m: string | Buffer): void };
  onMessage(fn: (m: string | Buffer) => void): void;
  send(m: string | Buffer): void;
}
export interface Browser { newPage(opts: object): Promise<Page>; close(): Promise<void> }
export interface DeckHandle {
  connected: boolean; renders: number; framesIn: number; shapes: string[];
  latest(): { t: number; things: { id: string }[]; ghosts: { id: string }[] } | null;
  words(): string[]; send(line: string): void;
  look: { yaw: number; pitch: number; glass: boolean; station: number; ribbon: boolean; names: boolean; steadied: string };
  shownPitch(): number | null;
  steadiness(): number;
  shownWords(): string[];
  vessels(): string[]; marks(): string[]; ghosts(): string[];
  bearingOf(id: string): { true: number; relative: number } | null;
  crew(): Record<string, { x: number; y: number }>;
  inTheWay(): string[];
  /** The men of a fight on deck, by the deck they are on (B9). */
  fray(): Record<"ours" | "hers", { id: string; side: string; act: string; x: number; y: number; z: number }[]> | null;
  dryHulls: number;
  dwell: number;
  screenOfThing(id: string): { x: number; y: number } | null;
  wakes(): { own: number } & Record<string, number>;
  bench(opts: { names?: string[]; settle?: number; measure?: number }): Promise<{ complete: boolean; saved: string | null; cases: { name: string; frames: number; fps: number; calls: number }[] }>;
}

/** The browser, once the page is known to be built. */
export function deckBrowser(): Promise<Browser> {
  if (!existsSync(join(PAGE, "index.html"))) throw new Error("build the page first: npm run deck:build");
  return launchBrowser<Browser>();
}

/** A page of the usual size, not yet opened at an address, its errors put in `errors`. */
export async function deckPage(browser: Browser, errors: string[]): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1400, height: 860 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => errors.push(String(e)));
  // A painting that waits for the user's judgement is not in the game yet, and the paper takes it away without a word (paper.ts, `pictureOf`): no fault of the page's.
  page.on("console", (m) => { if (m.type() === "error" && !(m.text().includes("404") && /\/scene\/stills\/kergoat-news\.webp$/.test(m.location().url))) errors.push(`${m.text()} ${m.location().url}`); });
  return page;
}
