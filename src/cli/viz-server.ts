/**
 * The dev visualizer's live link: a small HTTP server for the page and a WebSocket that streams
 * god-view frames from the running session. Localhost only. The session stays the only copy of
 * the simulation; the page only draws.
 *
 * Messages to the page:
 *   hello   { v, scenario, seed, coastGrid?, chartErrors?, bottomErrors? } on connect, on a new day, and when the server
 *                                                  moves on to the next level (use); coastGrid, the
 *                                                  coast's depths once (src/inspect/coast-grid.ts)
 *   frames  { frames: Frame[] }                    kept frames (every KEEP_EVERY steps and every
 *                                                  step with events), history first on connect
 *   live    { frame }                              the latest state, up to liveHz per wall second
 *   log     { lines }                              the REPL's output
 *   ghost   { t, points }                          the prediction: where she will be under the
 *                                                  orders in force, while a page asks for it
 * From the page:
 *   command { line }                               run as if typed at the terminal
 *   ghost   { seconds }                            run her ahead this far (0 stops it)
 *
 * The captain's view (the-captains-view.md, CV5) is served at /deck/ from its own built page, and
 * has its own channel, /pov, which is never sent the god view's frames:
 *   hello   { v, scenario, seed, fresh? }         on connect and on a new day or level; fresh: her clock has not run yet
 *   shapes  { shapes }                             on connect: every class's shape, and "sail", by id
 *   pov     { frame, rate, paused }               the captain's frame, up to liveHz per wall second
 *   log     { lines, kinds }                       the REPL's output, as on /ws, and who each line is from (LineKind)
 *           papers?                                 which of the lines are a reading, to be laid on paper (SaidPaper; all-on-the-page.md, P2)
 *   log     { lines, kinds, backlog: true }        on connecting: what was said before the page came
 *   chart-coast { coast }                          on connect and on a new day or level, on a coast only: what
 *                                                  the captain's chart prints of it (present/chart-coast.ts)
 *   land    { land }                               likewise: the coast's heights for the quarterdeck to draw, in a
 *                                                  plane of their own that each pov frame's land places (present/land.ts)
 *   go      { to, read? }                          the page he should be at has changed, or is not this one (all-on-the-page.md, P4): a scene, the chart of the bay,
 *                                                  or the deck again; `read`, what is to be read before he goes on
 *   legs    { legs }                               the lines he has ruled on the chart at the page (kept below), after the chart: on connect, on a new day or
 *                                                  level, and when another page has ruled one
 *   passages { passages }                       the passages he has laid off there, kept and sent as his lines are
 * From the deck page: command { line }, as from the god view; and legs { legs }, his lines as they are now. They are his scratch work and no part of the
 * world (the-chart-table.md, decision 7): kept here for as long as the game is, so that a page loaded again has them.
 */
import { answering, attributed } from "../present/speaker.ts";
import { DECK } from "../present/place.ts";
import { placeIn, type Reading } from "../present/reading.ts";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { WebSocketServer, type WebSocket } from "ws";
import { FRAME_VERSION, snapshot, type Frame } from "../inspect/frame.ts";
import { bottomErrors, chartErrors, coastGrid } from "../inspect/coast-grid.ts";
import { pageBuilt } from "./page-age.ts";
import { predict } from "../inspect/predict.ts";
import { CROSSES } from "../orders/marks.ts";
import { bookOf } from "./learning.ts";
import { alertsOf, ruledLines, studyFromPage, submit, type Session } from "./session.ts";

/** What a deck page may send as a study: "study <vessel> [harm] [steady]". */
const STUDY_LINE = /^study [\w-]+( harm| steady| found)*$/;
import type { LatLon } from "../core/geo.ts";
import { captainFrame, POV_VERSION } from "../present/captain-frame.ts";
import { byAccount } from "../present/by-account.ts";
import { chartFrame } from "../present/chart-frame.ts";
import { chartCoast, type ChartCoast } from "../present/chart-coast.ts";
import { landOf } from "../present/land.ts";
import { PLAIN_SAIL, shapeOf, smallerBoat, type ShipShape } from "../ship/shape.ts";
import { boatShapeId } from "../orders/boats.ts";
import { SHIP_CLASSES } from "../ship/classes/index.ts";

/** A line he has ruled at the chart: its number, and its ends. At most so many are kept. */
export interface RuledLeg { id: string; a: LatLon; b: LatLon }
const LEGS_MOST = 400;
/** A passage he has laid off (the-chart-book.md, 4): its name, whose it is, where it goes, and on which legs the other way round. The page reckons its hours. */
export interface KeptPassage { id: string; name: string; craft: string; of: string; points: LatLon[]; other: boolean[] }
const PASSAGES_MOST = 40;
const isPlace = (p: unknown): p is LatLon => !!p && Number.isFinite((p as LatLon).lat) && Number.isFinite((p as LatLon).lon);
/** What a page has sent as his passages, or null when it is no such thing. */
function passagesIn(x: unknown): KeptPassage[] | null {
  const words = (w: unknown, most: number): w is string => typeof w === "string" && w.length > 0 && w.length <= most;
  const one = (p: Partial<KeptPassage> | null): p is KeptPassage => !!p && words(p.id, 8) && /^\d+$/.test(p.id) && words(p.name, 60) && words(p.craft, 80) && words(p.of, 80)
    && Array.isArray(p.points) && p.points.length > 1 && p.points.length <= 60 && p.points.every(isPlace) && Array.isArray(p.other) && p.other.length < 60 && p.other.every((o) => typeof o === "boolean");
  return Array.isArray(x) && x.length <= PASSAGES_MOST && x.every(one) ? x.map((p) => ({ id: p.id, name: p.name, craft: p.craft, of: p.of, points: p.points.map(({ lat, lon }) => ({ lat, lon })), other: [...p.other] })) : null;
}
/** What a page has sent as his lines, or null when it is no such thing. */
function legsIn(x: unknown): RuledLeg[] | null {
  const at = (p: unknown): p is LatLon => !!p && Number.isFinite((p as LatLon).lat) && Number.isFinite((p as LatLon).lon);
  const leg = (l: Partial<RuledLeg> | null): l is RuledLeg => !!l && typeof l.id === "string" && /^\d+$/.test(l.id) && at(l.a) && at(l.b);
  return Array.isArray(x) && x.length <= LEGS_MOST && x.every(leg) ? x.map(({ id, a, b }) => ({ id, a: { lat: a.lat, lon: a.lon }, b: { lat: b.lat, lon: b.lon } })) : null;
}

export const KEEP_EVERY = 4; // steps: a kept frame every 2 s of game time
const MAX_KEPT = 4 * 3600 / 2; // about four hours of game time
const GHOST_EVERY_MS = 1000; // at most one prediction per wall second

export interface VizServer {
  /** The page's address, and the WebSocket's. */
  url: string;
  wsUrl: string;
  port: number;
  /**
   * Pass lines (the terminal's output) on to every page; `reply` when they answer the line just typed. `typed`: where that was, for a reading asked for
   * at the terminal is not laid over the deck. `paper`: the lines are all one reading, told between levels, where there is no session to say so.
   */
  log(lines: string[], reply?: boolean, o?: LogHow): void;
  /** Watch another game from now on (the next level chosen from the menu), or none, between levels: the page is greeted afresh. */
  use(session: Session | null): void;
  /** The page that he should be at, and what is to be read there before he goes on: told to the deck pages as it changes, and to each that comes. */
  place(to: string, read?: Reading): void;
  /** His own lines on the chart of the world being shown, the same list until he changes one: for a day at sea to be kept with (kept-day.ts). */
  ruled(): readonly RuledLeg[];
  /** His passages as they stand now, and those kept from before. */
  passages(): readonly KeptPassage[];
  layPassages(list: readonly KeptPassage[]): void;
  /** Those kept with a day that is taken up again, given to the pages; what is no list of lines is passed over. */
  rule(lines: unknown): void;
  close(): Promise<void>;
}

export interface LogHow { typed?: "page" | "terminal"; paper?: Omit<Reading, "lines"> }

/** A reading among the lines of a log message: `n` lines from `at`. `open`: laid before the captain now, and not only kept for him to take up. */
export interface SaidPaper extends Omit<Reading, "lines" | "unasked"> { at: number; n: number; open?: true }

export interface VizOptions {
  port?: number;
  /** Built page to serve (tools/viz/dist). */
  staticDir?: string;
  /** The captain's view's built page, served at /deck/ (tools/deck/dist). */
  deckDir?: string;
  /** The scenes in paintings, at /scene/ (scene-server.ts): true, if it has answered. */
  scene?: (req: IncomingMessage, res: ServerResponse) => boolean;
  liveHz?: number;
  /** Where the deck page's graphics bench results are kept (POST /deck/bench; tools/deck/src/bench.ts). Default `bench` in the working folder. */
  benchDir?: string;
  /** Told of every command a page sends, with the reply (so the terminal can show it). */
  onCommand?: (line: string, out: string[]) => void;
  /**
   * The terminal's own loop (main.ts): given, every line a page sends is handed to it, as if typed at the terminal,
   * so "quit", the level menu's choices and the career's prompts work from the page (the user's UAT, 2026-12-17).
   */
  onLine?: (line: string) => Promise<void>;
}

/** Said in the pages when a level is quit from one with no terminal's loop to go back to. */
export const QUIT_FROM_PAGE = "Level ended: the game goes on at the terminal (choose a level there).";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".map": "application/json",
};

/** Numbers to 4 decimals on the wire: frames are about half the size, and nothing visible is lost. */
const round = (_k: string, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v);
const encode = (msg: object) => JSON.stringify(msg, round);

/** How many lines said the deck page is told on connecting. */
const SAID_KEPT = 500;

/**
 * Who each line is from, for the deck page's filters: the captain's own (typed, "> ..."), an
 * officer's or a hand's (his name first, after its time or a question's flag), or the ship's (her
 * state, the clock, the briefing). "-reply" when it answers the line just typed.
 */
export type LineKind = "captain" | "officer" | "officer-reply" | "ship" | "ship-reply";

export function lineKinds(lines: readonly string[], reply = false): LineKind[] {
  return lines.map((l) => {
    if (l.startsWith("> ")) return "captain";
    const said = l.replace(/^[⚑■]\s*/, "");
    const who = attributed(said) || answering(said) ? "officer" : "ship";
    return reply ? (`${who}-reply` as const) : who;
  });
}

/** `first`: the game to be watched; null, none yet, and the pages are up all the same (all-on-the-page.md, P3). */
export async function startVizServer(first: Session | null, opts: VizOptions = {}): Promise<VizServer> {
  // The game being watched: `use` moves the server on to the next level's session (the level menu). `ashore`: none is, and the session is not to be read.
  let session = first as Session, ashore = first === null;
  const kept: Frame[] = [];
  let pending: Frame[] = [];
  let dirty = true;
  let ghostSeconds = 0, ghostT = -1, ghostAt = 0;
  /** His own lines on the chart of the world being shown. */
  let legs: RuledLeg[] = [], passages: KeptPassage[] = [];
  // The world being shown. "Tomorrow" in working up puts a new world in the session: the page is
  // greeted again, and the kept history starts afresh with the new day.
  let shown = first?.clock.world as Session["clock"]["world"], greet = false;
  const newWorld = (world: typeof shown) => { shown = world; kept.length = 0; pending = []; legs = []; passages = []; greet = true; dirty = true; };

  const watch = (world: typeof shown, events: Parameters<Session["observers"][number]>[1]) => {
    if (world !== shown) newWorld(world);
    dirty = true;
    const step = Math.round(world.t / 0.5);
    if (step % KEEP_EVERY !== 0 && events.length === 0) return;
    const f = snapshot(world, events);
    kept.push(f);
    if (kept.length > MAX_KEPT) kept.splice(0, kept.length - MAX_KEPT);
    pending.push(f);
  };
  first?.observers.push(watch);

  const http: Server = createServer((req, res) => {
    if (opts.scene?.(req, res)) return;
    const url = req.url ?? "/";
    if (url === "/deck") { res.writeHead(301, { location: "/deck/" }).end(); return; }
    if (url === "/deck/bench" && req.method === "POST") { void keepBench(req, res, opts.benchDir ?? "bench"); return; }
    if (url.startsWith("/deck/")) void serve(url.slice("/deck".length), opts.deckDir, res, "npm run deck:build");
    else void serve(url, opts.staticDir, res);
  });
  // Two channels on one server: the god view's (/ws) and the captain's view's (/pov).
  const wss = new WebSocketServer({ noServer: true });
  const pov = new WebSocketServer({ noServer: true });
  http.on("upgrade", (req, socket, head) => {
    const path = (req.url ?? "").split("?")[0];
    const to = path === "/ws" ? wss : path === "/pov" ? pov : null;
    if (!to) { socket.destroy(); return; }
    to.handleUpgrade(req, socket, head, (ws) => to.emit("connection", ws, req));
  });
  const send = (ws: WebSocket, msg: object) => { if (ws.readyState === ws.OPEN) ws.send(encode(msg)); };
  const toAll = (server: WebSocketServer, msg: object) => { const data = encode(msg); for (const ws of server.clients) if (ws.readyState === ws.OPEN) ws.send(data); };
  const broadcast = (msg: object) => toAll(wss, msg);
  /** Everything said, with who it was from, kept so a deck page opened late or reloaded is told it (the last SAID_KEPT lines). */
  const said: string[] = [], saidKinds: LineKind[] = [];
  let saidPapers: SaidPaper[] = [];
  /** The readings among these lines: those the session noted as it handed them out, or the whole of them. */
  const papersIn = (lines: string[], { typed, paper }: LogHow): SaidPaper[] => {
    if (paper) return [{ ...paper, at: 0, n: lines.length, ...(typed === "terminal" && !ashore ? {} : { open: true as const }) }];
    if (ashore) return [];
    const found = session.readings.flatMap(({ lines: of, unasked, ...r }) => {
      const at = placeIn(lines, of);
      return at === null ? [] : [{ ...r, at, n: of.length, ...(unasked || typed !== "terminal" ? { open: true as const } : {}) }];
    });
    if (found.length) session.readings = [];
    return found;
  };
  /** The officers' words and the REPL's replies go to both pages. */
  const logAll = (lines: string[], reply = false, how: LogHow = {}) => {
    // The level is announced before anything said in it: the page puts away its papers as a new one begins, and with them went the first of this one.
    if (greet && !ashore) flush();
    const kinds = lineKinds(lines, reply), papers = papersIn(lines, how);
    saidPapers.push(...papers.map(({ open: _now, ...p }) => ({ ...p, at: p.at + said.length })));
    said.push(...lines);
    saidKinds.push(...kinds);
    const over = said.length - SAID_KEPT;
    if (over > 0) {
      said.splice(0, over); saidKinds.splice(0, over);
      saidPapers = saidPapers.flatMap((p) => (p.at >= over ? [{ ...p, at: p.at - over }] : []));
    }
    toAll(wss, { type: "log", lines });
    toAll(pov, { type: "log", lines, kinds, ...(papers.length ? { papers } : {}) });
  };
  const povMessage = () => ({ type: "pov", frame: captainFrame(session.clock.world), rate: session.clock.rate, paused: session.clock.paused, account: byAccount(session.clock.world) });
  /** The chart (the-chart-table.md, CT6) is paper: sent to a page as it connects, and to all only when it has changed. */
  let chartSent = "";
  const chartMessage = () => ({ type: "chart", chart: chartFrame(session.clock.world) });
  const chartIfChanged = () => {
    if (ashore) return;
    const msg = chartMessage(), text = JSON.stringify(msg.chart);
    if (text !== chartSent) { chartSent = text; toAll(pov, msg); }
  };
  /** What is open and wants the captain (T145): sent to both pages as each connects, and to all when it changes. */
  let alertsSent = "";
  const alertsMessage = () => ({ type: "alerts", alerts: alertsOf(session) });
  /** The book beside a lesson or a trial (learning-the-ropes.md): to the deck alone, as it changes. */
  let bookSent = "null";
  const bookMessage = () => ({ type: "book", book: !ashore && session.learn && !session.quit ? bookOf(session.learn, session.clock) : null });
  const bookIfChanged = () => {
    const msg = bookMessage(), text = JSON.stringify(msg.book);
    if (text !== bookSent) { bookSent = text; toAll(pov, msg); }
  };
  const alertsIfChanged = () => {
    const msg = alertsMessage(), text = JSON.stringify(msg.alerts);
    if (text !== alertsSent) { alertsSent = text; toAll(wss, msg); toAll(pov, msg); }
  };
  const hello = () => ashore ? { type: "hello", v: POV_VERSION, ashore: true } : ({ type: "hello", v: POV_VERSION, scenario: session.meta.scenario, seed: session.meta.seed, ...(session.clock.world.t === session.beganAt ? { fresh: true } : {}) });
  let placed: { to: string; read?: Reading } = { to: DECK };
  const goMessage = () => ({ type: "go", ...placed });
  /** Worth telling to a page that has just been greeted: what was to be read before a level is not laid there once her clock has run. */
  const placeDue = () => placed.to !== DECK || (!!placed.read && (ashore || session.clock.world.t === session.beganAt));
  /** The chart's coast (the-coast.md, CS9) does not change within a world: worked once for each. */
  let coastOf: { world: unknown; coast: ChartCoast | null } | null = null;
  const coastMessage = () => {
    const world = session.clock.world;
    if (coastOf?.world !== world) coastOf = { world, coast: chartCoast(world) };
    return coastOf.coast ? { type: "chart-coast", coast: coastOf.coast } : null;
  };
  /** All that was said; ashore, the paper told last lies open before him, as it does on a page that was there when it came. */
  const backlog = () => {
    const last = saidPapers.length - 1, papers = saidPapers.map((p, i) => (ashore && i === last && p.choose === "" ? { ...p, open: true as const } : p));
    return { type: "log", lines: [...said], kinds: [...saidKinds], ...(papers.length ? { papers } : {}), backlog: true };
  };
  /** The land for the quarterdeck (CS11): once for each world on a coast. */
  const landMessage = () => {
    const land = landOf(session.clock.world);
    return land ? { type: "land", land } : null;
  };
  /** The god view's hello: with the coast's grid once, when the world has a coast (NB13). */
  const godHello = () => {
    const grid = coastGrid(session.clock.world), errors = chartErrors(session.clock.world), bottoms = bottomErrors(session.clock.world);
    const built = opts.staticDir ? pageBuilt(opts.staticDir) : undefined;
    // The level's places, framed with the ship when the page opens and labelled (T93).
    const places = session.clock.world.levelOrders?.places;
    return { type: "hello", v: FRAME_VERSION, scenario: session.meta.scenario, seed: session.meta.seed, ...(built ? { pageBuilt: built } : {}), ...(places ? { places } : {}), ...(grid ? { coastGrid: grid } : {}), ...(errors ? { chartErrors: errors } : {}), ...(bottoms ? { bottomErrors: bottoms } : {}) };
  };
  /** A line typed in either page: run as if typed at the terminal. */
  const command = (line: string) => {
    if (opts.onLine) {
      void opts.onLine(line).then(() => { dirty = true; flush(); if (pov.clients.size) chartIfChanged(); });
      return;
    }
    if (ashore) return;
    if (session.quit) {
      logAll([`> ${line}`, "That game is over: choose a level in the terminal."]);
      return;
    }
    void submit(session, line).then((out) => {
      opts.onCommand?.(line, out);
      logAll([`> ${line}`, ...out, ...(session.quit ? [QUIT_FROM_PAGE] : [])], true);
      dirty = true; // a command with the clock stopped may change what the captain sees (a study, going below)
      flush();
      // A command with the clock stopped (the eraser, say) changes the chart without a step.
      if (pov.clients.size) chartIfChanged();
    });
  };

  pov.on("connection", (ws) => {
    send(ws, hello());
    if (placeDue()) send(ws, goMessage());
    send(ws, { type: "shapes", shapes: allShapes() });
    if (!ashore) {
      send(ws, povMessage());
      const coast = coastMessage(), land = landMessage();
      if (coast) send(ws, coast);
      if (land) send(ws, land);
      // Everyone is brought up to date if the chart has changed; otherwise only the new page needs it.
      const chart = chartMessage(), text = JSON.stringify(chart.chart);
      if (text !== chartSent) { chartSent = text; toAll(pov, chart); } else send(ws, chart);
      send(ws, { type: "legs", legs });
      if (passages.length) send(ws, { type: "passages", passages });
    }
    if (said.length) send(ws, backlog());
    if (!ashore) send(ws, alertsMessage());
    send(ws, bookMessage());
    ws.on("message", (data) => {
      let msg: { type?: string; line?: string; legs?: unknown; passages?: unknown };
      try { msg = JSON.parse(String(data)) as typeof msg; } catch { return; }
      if (msg.type === "command" && typeof msg.line === "string") command(msg.line);
      else if (!ashore && msg.type === "passages") {
        const laid = passagesIn(msg.passages);
        if (!laid) return;
        passages = laid;
        for (const other of pov.clients) if (other !== ws) send(other, { type: "passages", passages });
      }
      else if (!ashore && msg.type === "legs") {
        const ruled = legsIn(msg.legs);
        if (!ruled) return;
        legs = ruled;
        ruledLines(session, legs);
        dirty = true;
        for (const other of pov.clients) if (other !== ws) send(other, { type: "legs", legs });
      }
      // The glass held on a vessel (the-captains-view.md, "Studying a ship through the glass"): a game control kept in
      // the command log, answered on her in the frame and not in words, so a hold does not fill the words panel.
      else if (!ashore && msg.type === "study" && typeof msg.line === "string" && STUDY_LINE.test(msg.line)) {
        const out = studyFromPage(session, msg.line);
        // Two of the pilot's marks crossed is the master's to say, as it moves his reckoning, and the lines are on the chart (the-pilots-channel.md, PC5).
        const crossed = out.filter((l) => l.includes(CROSSES));
        if (crossed.length) logAll(crossed, true);
        dirty = true; flush();
        if (pov.clients.size) chartIfChanged();
      }
    });
  });

  wss.on("connection", (ws) => {
    // With no game to be watched the god view waits, as it does for its first frame.
    if (!ashore) {
      send(ws, godHello());
      send(ws, { type: "frames", frames: kept });
      send(ws, { type: "live", frame: snapshot(session.clock.world) });
      send(ws, alertsMessage());
    }
    ws.on("message", (data) => {
      let msg: { type?: string; line?: string; seconds?: number };
      try { msg = JSON.parse(String(data)) as typeof msg; } catch { return; }
      if (msg.type === "command" && typeof msg.line === "string") command(msg.line);
      else if (msg.type === "ghost" && typeof msg.seconds === "number") {
        ghostSeconds = Math.max(0, Math.min(600, msg.seconds));
        ghostT = -1;
        ghostAt = 0;
        flush();
      }
    });
  });

  const flush = () => {
    if (ashore) return;
    if (session.clock.world !== shown) newWorld(session.clock.world);
    if (greet) {
      greet = false;
      broadcast(godHello());
      broadcast({ type: "frames", frames: kept });
      toAll(pov, hello());
      if (placeDue()) toAll(pov, goMessage());
      const coast = coastMessage(), land = landMessage();
      if (coast) toAll(pov, coast);
      if (land) toAll(pov, land);
      toAll(pov, { type: "legs", legs });
      if (passages.length) toAll(pov, { type: "passages", passages });
      chartSent = "";
      pending = [];
    }
    if (pending.length) { broadcast({ type: "frames", frames: pending }); pending = []; }
    if (dirty) {
      broadcast({ type: "live", frame: snapshot(session.clock.world) });
      if (pov.clients.size) { toAll(pov, povMessage()); chartIfChanged(); }
      dirty = false;
    }
    alertsIfChanged();
    bookIfChanged();
    const world = session.clock.world, now = Date.now();
    if (ghostSeconds > 0 && world.t !== ghostT && now - ghostAt >= GHOST_EVERY_MS) {
      ghostT = world.t;
      ghostAt = now;
      broadcast({ type: "ghost", t: world.t, points: predict(world, ghostSeconds) });
    }
  };
  const timer = setInterval(flush, 1000 / (opts.liveHz ?? 20));

  await new Promise<void>((ok, fail) => {
    http.once("error", fail);
    http.listen(opts.port ?? 5174, "127.0.0.1", () => ok());
  });
  const port = (http.address() as AddressInfo).port;
  return {
    url: `http://localhost:${port}/`,
    wsUrl: `ws://localhost:${port}/ws`,
    port,
    log: (lines, reply, how) => { if (lines.length) logAll(lines, reply, how); },
    place: (to, read) => {
      const same = to === placed.to && !read && !placed.read;
      placed = { to, ...(read ? { read } : {}) };
      if (!same) toAll(pov, goMessage());
    },
    ruled: () => legs,
    passages: () => passages,
    layPassages: (list) => { const was = passagesIn(list); if (was) { passages = was; toAll(pov, { type: "passages", passages }); } },
    rule: (lines) => { const was = legsIn(lines); if (was) { legs = was; toAll(pov, { type: "legs", legs }); } },
    use: (next) => {
      if (next === session && !ashore) return;
      if (session) session.observers = session.observers.filter((w) => w !== watch);
      ashore = next === null;
      if (!next) { toAll(pov, hello()); alertsSent = ""; bookIfChanged(); return; }
      session = next;
      session.observers.push(watch);
      ghostT = -1;
      newWorld(session.clock.world);
    },
    close: async () => {
      clearInterval(timer);
      for (const ws of [...wss.clients, ...pov.clients]) ws.terminate();
      await new Promise<void>((ok) => wss.close(() => ok()));
      await new Promise<void>((ok) => pov.close(() => ok()));
      await new Promise<void>((ok) => http.close(() => ok()));
    },
  };
}

async function serve(url: string, dir: string | undefined, res: import("node:http").ServerResponse, build = "npm run viz:build"): Promise<void> {
  if (!dir || !existsSync(join(dir, "index.html"))) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end(`The page is not built: run ${build}, then load this page again.`);
    return;
  }
  const root = resolve(dir);
  const path = decodeURIComponent(url.split("?")[0]!);
  const file = normalize(join(root, path === "/" ? "index.html" : path));
  if (file !== root && !file.startsWith(root + sep)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}

/** Every class's shape for the deck page, and the plain sail's, by id (src/ship/shape.ts). */
function allShapes(): Record<string, ShipShape> {
  // The boats drawn smaller than the class they sail as (the jolly boat: the-convoy-orders.md, 5).
  const small = SHIP_CLASSES.flatMap((c) => c.boats ?? []).flatMap((b) => {
    const as = b.drawn && SHIP_CLASSES.find((c) => c.id === b.vessel);
    return as ? [[boatShapeId(as.id, b.drawn!), smallerBoat(shapeOf(as), b.drawn!, boatShapeId(as.id, b.drawn!))] as const] : [];
  });
  return Object.fromEntries([...SHIP_CLASSES.map((c) => [c.id, shapeOf(c)] as const), ...small, [PLAIN_SAIL.id, PLAIN_SAIL] as const]);
}

/** The most a bench result may be (bytes): a few hundred cases with their numbers is far less. */
const BENCH_MAX = 4 << 20;

/**
 * Keep the deck page's graphics bench results (tools/deck/src/bench.ts) as
 * `<dir>/deck-bench-<time>.json`, so they can be read where the game runs, and answer with the
 * file's path. Anything that is not JSON is refused.
 */
async function keepBench(req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse, dir: string): Promise<void> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > BENCH_MAX) { res.writeHead(413).end("too large"); return; }
    chunks.push(c as Buffer);
  }
  let body: unknown;
  try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { res.writeHead(400).end("not JSON"); return; }
  const saved = resolve(dir, `deck-bench-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  await mkdir(dirname(saved), { recursive: true });
  await writeFile(saved, JSON.stringify(body, null, 2) + "\n");
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ saved }));
}

