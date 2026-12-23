/**
 * A picture of the moment (the-opposing-captain.md, P6): the god view itself, captured headless.
 *
 * The game's frames are written as a god-view recording; the built page (tools/viz/dist) is served
 * with it by a small server of our own and opened in its one-frame mode (`?recording=...&t=...`,
 * `tools/viz/src/eye.ts`), under the captain's eye unless told otherwise, the map alone; Chromium
 * captures it as a PNG. Playwright is a dev dependency; without it, its Chromium, or a built page, no
 * picture is taken and the reason is returned.
 */
import { stationOf } from "../orders/cabin.ts";
import { closeSync, existsSync, openSync, readFileSync, readSync, writeFileSync, writeSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import { StringDecoder } from "node:string_decoder";
import { extname, join, normalize, resolve, sep } from "node:path";
import { FRAME_VERSION, snapshot, type Frame } from "../inspect/frame.ts";
import { bottomErrors, chartErrors, coastGrid, type BottomError, type ChartError, type CoastGrid } from "../inspect/coast-grid.ts";
import type { LevelOrders } from "../orders/level-orders.ts";

type Place = NonNullable<LevelOrders["places"]>[number];
import type { Session } from "./session.ts";
import { KEEP_EVERY, startVizServer } from "./viz-server.ts";

/** The built page. */
export const PAGE_DIR = join(import.meta.dirname, "..", "..", "tools", "viz", "dist");
/** The captain's view's built page (the-captains-view.md). */
export const DECK_DIR = join(import.meta.dirname, "..", "..", "tools", "deck", "dist");

/** Keep the god view's frames of a session from now on, as the viz server keeps them: every 2 s of game time, and at every event. */
export function keepFrames(s: Session): Frame[] {
  const kept: Frame[] = [];
  s.observers.push((world, events) => {
    if (Math.round(world.t / 0.5) % KEEP_EVERY !== 0 && events.length === 0) return;
    kept.push(snapshot(world, events));
  });
  return kept;
}

/** Numbers in a recording to four places. */
const round = (_k: string, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v);
/** A recording's first line. */
const recordingHeader = (meta: RecordingMeta) => JSON.stringify({ type: "recording", v: FRAME_VERSION, ...meta });

/** A recording's level and seed, the coast's grid when the game has a coast (NB13), drawn as the land, and the chart's errors (CS10). */
export interface RecordingMeta { scenario: string | null; seed: number | null; coastGrid?: CoastGrid; chartErrors?: ChartError[]; bottomErrors?: BottomError[]; places?: Place[] }

/** Frames as a god-view recording (the page's Save and Open). */
export function recordingOf(frames: Frame[], meta: RecordingMeta): string {
  return [recordingHeader(meta), ...frames.map((f) => JSON.stringify(f, round))].join("\n") + "\n";
}

/**
 * Keep the god view's frames of a session from now on, as `keepFrames` does, written to the recording
 * `file` a frame at a time (tickets.md, T31: a whole day's frames as one string passed what a string may
 * hold). `append`: the file holds the game's frames up to now already; else it is begun afresh. Returns
 * the function that closes it.
 */
export function keepFramesTo(s: Session, file: string, append: boolean, meta: { scenario: string | null; seed: number | null }): () => void {
  const fd = openSync(file, append ? "a" : "w");
  const grid = coastGrid(s.clock.world), errors = chartErrors(s.clock.world), bottoms = bottomErrors(s.clock.world);
  const places = s.clock.world.levelOrders?.places;
  if (!append) writeSync(fd, recordingHeader({ ...meta, ...(places ? { places } : {}), ...(grid ? { coastGrid: grid } : {}), ...(errors ? { chartErrors: errors } : {}), ...(bottoms ? { bottomErrors: bottoms } : {}) }) + "\n");
  s.observers.push((world, events) => {
    if (Math.round(world.t / 0.5) % KEEP_EVERY !== 0 && events.length === 0) return;
    writeSync(fd, JSON.stringify(snapshot(world, events), round) + "\n");
  });
  return () => closeSync(fd);
}

/** Each line of a file, read a piece at a time: a file larger than a string may hold can be read so. */
function* linesOf(file: string): Generator<string> {
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(1 << 20), utf8 = new StringDecoder("utf8"); // a character split between two pieces is joined
    let rest = "";
    for (let n = readSync(fd, buf); n > 0; n = readSync(fd, buf)) {
      const parts = (rest + utf8.write(buf.subarray(0, n))).split("\n");
      rest = parts.pop()!;
      for (const l of parts) if (l.trim()) yield l;
    }
    rest += utf8.end();
    if (rest.trim()) yield rest;
  } finally {
    closeSync(fd);
  }
}

/** How many lines a file holds, counted by its bytes without reading it as text. */
function lineCount(file: string): number {
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(1 << 20);
    let lines = 0, last = 10;
    for (let n = readSync(fd, buf); n > 0; n = readSync(fd, buf)) {
      for (let i = buf.indexOf(10); i >= 0 && i < n; i = buf.indexOf(10, i + 1)) lines++;
      last = buf[n - 1]!;
    }
    return lines + (last === 10 ? 0 : 1);
  } finally {
    closeSync(fd);
  }
}

/** The most frames the picture is given: a day of fighting is some ten thousand. */
export const PICTURE_FRAMES = 900;

/**
 * The recording `file` thinned for the picture to at most `most` frames, evenly in order, the first and last
 * kept (tickets.md, T31): her track is drawn from fewer points, the moment itself is whole, and the events of
 * a frame left out are carried to the next one kept, so none is lost from the map.
 */
export function pictureRecording(file: string, most = PICTURE_FRAMES): string {
  const frames = lineCount(file) - 1;
  if (frames < 0) return "";
  let header = "";
  const every = Math.max(1, Math.ceil((frames - 1) / Math.max(1, most - 1)));
  const out: string[] = [];
  let i = -1, carried: unknown[] = [];
  for (const l of linesOf(file)) {
    if (i < 0) { i = 0; header = l; continue; }
    const at = i++;
    const kept = at % every === 0 || at === frames - 1;
    if (!kept) {
      if (!l.includes('"events":[{')) continue; // no events in it: nothing to carry, and nothing to parse
      const f = JSON.parse(l) as Frame;
      if (f.events.length) carried.push(...f.events);
      continue;
    }
    if (!carried.length) { out.push(l); continue; }
    const f = JSON.parse(l) as Frame;
    out.push(JSON.stringify({ ...f, events: [...carried, ...f.events] }));
    carried = [];
  }
  return [header, ...out].join("\n") + "\n";
}

/** The few Playwright calls used here. */
interface Page {
  goto(url: string): Promise<unknown>;
  evaluate(fn: string): Promise<unknown>;
  waitForFunction(fn: string, arg?: unknown, opts?: { timeout: number }): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  screenshot(opts: { path: string }): Promise<unknown>;
}
interface Browser { newPage(opts: object): Promise<Page>; close(): Promise<void> }
interface PW { chromium: { launch(opts: object): Promise<Browser> } }

function playwright(): PW | null {
  const req = createRequire(import.meta.url);
  for (const p of ["playwright", "/opt/node-tools/node_modules/playwright"]) {
    try { return req(p) as PW; } catch { /* try the next */ }
  }
  return null;
}

const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".jsonl": "application/x-ndjson", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };

/**
 * Capture the god view at game time `t` of a recording as a PNG at `png`. Returns null when done, or
 * why no picture was taken.
 */
export async function capture(recording: string, png: string, o: { t?: number; captainsEye?: boolean; width?: number; height?: number } = {}): Promise<string | null> {
  if (!existsSync(join(PAGE_DIR, "index.html"))) return "No picture: the god view is not built (npm run viz:build).";
  const pw = playwright();
  if (!pw) return "No picture: Playwright is not installed (npm install, then npx playwright install chromium).";
  const root = resolve(PAGE_DIR);
  const http = createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0]!;
    if (path === "/game.frames.jsonl") { res.writeHead(200, { "content-type": TYPES[".jsonl"]! }); res.end(recording); return; }
    const file = normalize(join(root, path === "/" ? "index.html" : path));
    if (!file.startsWith(root + sep) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  await new Promise<void>((ok) => http.listen(0, "127.0.0.1", () => ok()));
  const port = (http.address() as AddressInfo).port;
  const browser = await pw.chromium.launch({ headless: true }).catch((err: Error) => err);
  if (browser instanceof Error) { http.close(); return `No picture: ${browser.message.split("\n")[0]}. The move was made and saved.`; }
  try {
    const page = await browser.newPage({ viewport: { width: o.width ?? 1200, height: o.height ?? 900 } });
    const q = new URLSearchParams({ recording: "/game.frames.jsonl", bare: "1", eye: o.captainsEye === false ? "0" : "1", ...(o.t !== undefined ? { t: String(o.t) } : {}) });
    await page.goto(`http://127.0.0.1:${port}/?${q}`);
    await page.waitForFunction("window.__vizReady === true && window.__viz && window.__viz.renders > 3", undefined, { timeout: 30_000 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: png });
    return null;
  } catch (err) {
    // The move stands whatever befalls the picture: a failure here must not read as a failed move (P9 matches: a
    // picture timed out, the move was made again, and its order was logged twice).
    return `No picture: ${(err as Error).message.split("\n")[0]}. The move was made and saved.`;
  } finally {
    await browser.close();
    await new Promise<void>((ok) => http.close(() => ok()));
  }
}

/** Write a recording beside a game, for the god view afterwards. */
export function saveRecording(file: string, recording: string): void {
  writeFileSync(file, recording);
}

/** Whether the captain is below at the chart table: the deck page then shows the chart. */
export function atTheChart(session: Session): boolean {
  const c = stationOf(session.clock.world);
  return c.at === "below" && !c.moving;
}

/**
 * Capture the captain's view of a session as it stands, as a PNG at `png` (the-captains-view.md,
 * CV12): the game's own server is started on it, the deck page opened headless on its /pov
 * channel, and the picture taken once the frame is drawn. The clock does not run. Returns null when
 * done, or why no picture was taken.
 */
export async function captureDeck(session: Session, png: string, o: { width?: number; height?: number } = {}): Promise<string | null> {
  if (!existsSync(join(DECK_DIR, "index.html"))) return "No deck picture: the captain's view is not built (npm run deck:build).";
  const pw = playwright();
  if (!pw) return "No deck picture: Playwright is not installed.";
  const server = await startVizServer(session, { port: 0, deckDir: DECK_DIR, liveHz: 10 });
  const browser = await pw.chromium.launch({ headless: true, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }).catch((err: Error) => err);
  if (browser instanceof Error) { await server.close(); return `No deck picture: ${browser.message.split("\n")[0]}.`; }
  try {
    const page = await browser.newPage({ viewport: { width: o.width ?? 1400, height: o.height ?? 860 } });
    // The older view: these pictures are drawn by the processor, which takes many seconds over one of the new view's (T201).
    await page.goto(`${server.url}deck/?view=old`);
    await page.waitForFunction("window.__deck && window.__deck.framesIn > 0 && window.__deck.renders > 5 && window.__deck.shapes.length > 0", undefined, { timeout: 30_000 });
    // Below at the table the page shows the chart (the-chart-table.md, CT9): wait until it has been drawn.
    if (atTheChart(session)) await page.waitForFunction("window.__deck.chartDraws > 0", undefined, { timeout: 30_000 });
    // On deck, the people in the captain's line of sight step aside once his eye has rested (T29: the
    // pictures were taken before they had): give them up to six seconds, then take it as it is.
    else await page.waitForFunction("window.__deck.dwell > 1.5 && window.__deck.inTheWay().length === 0", undefined, { timeout: 6_000 }).catch(() => undefined);
    await page.waitForTimeout(500);
    await page.screenshot({ path: png });
    return null;
  } catch (err) {
    return `No deck picture: ${(err as Error).message.split("\n")[0]}. The move was made and saved.`;
  } finally {
    await browser.close();
    await server.close();
  }
}
