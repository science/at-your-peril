/**
 * The scenes in paintings, served by the game at /scene/ (the-lightbox.md, T213): the page itself, where the career's scene stands, and what is said there. The
 * scene is the career's own (career-flow.ts): the page is told what has been said, plays the same book to the same place, and sends back the number of what is
 * said next, which is taken as if it had been typed; or, where the captain is heard there, his own words (T219). So it may be begun in the terminal and gone on with on the page, or the other way about.
 * The letter after the first command and the talk at the inn, which have pages of their own, stand under /scene/evening (rooms.ts, P5).
 * The chart of the whole bay, from which a day of the week is chosen, is served beside them at /scene/week in the same way (the-council.md, C1).
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import type { Book, Said } from "../exercise/lightbox.ts";
import { LONGEST } from "../exercise/own-words.ts";
import { passagesIn, type KeptPassage } from "../exercise/kept-passages.ts";
import type { ChartCoast } from "../present/chart-coast.ts";
import { CHART, SCENE, WHERE } from "../present/place.ts";
import { roomLine, type RoomAt } from "./rooms.ts";
import type { WeekAt } from "./week-flow.ts";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml",
  ".mp4": "video/mp4", ".webm": "video/webm", ".woff2": "font/woff2", ".ttf": "font/ttf", ".bin": "application/octet-stream", ".txt": "text/plain; charset=utf-8",
};

/** A file of a built page, by the path asked for in its address; nothing outside `root` is served. */
export function sendFile(res: ServerResponse, root: string, asked: string): void {
  const none = () => void res.writeHead(404, { "content-type": "text/plain" }).end("not found");
  let path: string;
  try { path = decodeURIComponent(asked); } catch { return none(); }
  const top = resolve(root), file = normalize(join(top, path === "/" || !path ? "index.html" : path));
  if (path.includes("\0") || !file.startsWith(top + sep) || !existsSync(file) || !statSync(file).isFile()) return none();
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" }).end(readFileSync(file));
}

/**
 * Where the career's scene stands: its book, how it was come to, and what has been said in it; `own`, if there is somebody to read the captain's own words. `made`: a book made for the
 * occasion, which the page has not got (the officers' council, T227).
 */
export interface SceneAt { book: string; facts: Record<string, string>; names: Record<string, string>; said: Said[]; own?: true; made?: Book }

export interface SceneOptions {
  /** The built pages (tools/scene/dist). */
  dir: string;
  /** The scene open in the career just now; null, if none is. */
  at: () => SceneAt | null;
  /** The nth thing that may be said, from 1, or his own words between quotation marks, said as if it were typed; done when the career has taken it. */
  say: (what: number | string) => Promise<void>;
  /** The scene played last, as it was when it was over: what the last words in it were taken to mean. */
  ended?: () => SceneAt | null;
  /** The chart of the bay on a morning of the week (the-council.md, C1), at /scene/week. */
  week?: WeekOptions;
  /** The letter or the inn (all-on-the-page.md, P5), at /scene/evening. */
  rooms?: RoomOptions;
  /** The page that he should be at (all-on-the-page.md, P4): asked for by a page that is done with, and the way in at /scene/. */
  where?: () => string;
}
export interface RoomOptions {
  /** The one that is open; null, if neither is. */
  at: () => RoomAt | null;
  /** The one that was played last, as it ended. */
  ended: () => RoomAt | null;
  /** A line of the page's (`roomLine`), taken as if typed; done when the career has taken it. */
  say: (line: string) => Promise<void>;
}
export interface WeekOptions {
  /** Where the week stands; null when its chart is not open. */
  at: () => WeekAt | null;
  /** One of the lines it offers (`says`), taken as if typed; done when the week has taken it. */
  say: (line: string) => Promise<void>;
  /** What the captain's chart prints of the bay: asked for once by a page, and worked out once. */
  coast: () => ChartCoast;
  /** The passages he has laid off in the book behind it (the-chart-book.md), and to keep them as a page has them now. */
  passages?: { at: () => readonly KeptPassage[]; keep: (list: KeptPassage[]) => void };
}

/** What a page has sent, whatever it is. */
interface Sent { passages?: unknown; n?: unknown; after?: unknown; line?: unknown; words?: unknown; book?: unknown }
function read(body: string): Sent { try { return (JSON.parse(body) as Sent | null) ?? {}; } catch { return {}; } }
/** The longest thing a page has to send: what the captain says, in any letters, and a little about it. */
const MOST = 6 * LONGEST + 200;
/** And for his passages, every one of them each time. */
const MOST_LAID = 200_000;

/** Answers what is asked for under /scene/; false for anything else, which is somebody else's to answer. */
export function sceneHandler(o: SceneOptions): (req: IncomingMessage, res: ServerResponse) => boolean {
  // One thing said at a time, each looked at once the one before it has been taken.
  let last: Promise<unknown> = Promise.resolve();
  const json = (res: ServerResponse, code: number, body: unknown) => void res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(body));
  const take = async (body: string, res: ServerResponse): Promise<void> => {
    const { n, after, words, book } = read(body), now = o.at(), own = typeof words === "string" ? words.replace(/\s+/g, " ").trim() : "";
    if (!Number.isInteger(after) || (words === undefined ? !Number.isInteger(n) || (n as number) < 1 || (n as number) > 9 : !own || own.length > LONGEST)) return json(res, 400, { error: "not a thing that can be said" });
    if (!now) return json(res, 404, { error: "no scene is open" });
    if (after !== now.said.length || (book !== undefined && book !== now.book)) return json(res, 409, now);
    if (own && !now.own) return json(res, 400, { error: "there is nobody to read his own words" });
    await o.say(own ? `"${own}"` : n as number);
    // Another scene may follow at once: it has a page to itself, and this one is told its own end.
    const open = o.at(), then = open?.book === now.book && open.said.length >= now.said.length ? open : null, last = o.ended?.(), said = last?.book === now.book && last.said.length === now.said.length + 1 ? last.said : own ? now.said : [...now.said, n as number];
    // A number that is not offered changes nothing. The last thing said closes the scene.
    if (own && then && then.said.length === now.said.length) return json(res, 503, { error: "his own words could not be read" });
    if (then && then.said.length === now.said.length) return json(res, 400, { error: "that is not offered here" });
    json(res, 200, then ?? { ...now, said });
  };
  /** A thing pressed on the chart: only what it offers is taken, and only from a page that has this morning's chart before it. */
  const takeWeek = async (body: string, res: ServerResponse): Promise<void> => {
    const { line, after } = read(body), now = o.week?.at() ?? null;
    if (typeof line !== "string" || typeof after !== "string") return json(res, 400, { error: "not a thing that can be done" });
    if (!now) return json(res, 404, { error: "the chart of the bay is not open" });
    if (after !== now.key) return json(res, 409, now);
    // In a week by hours a leg may be laid off in his own words (plan-said.ts); but the game is not left from here.
    if (!now.says.includes(line) && !(now.typed && line.trim() && line.length <= 160 && !/^\s*quit\b/i.test(line))) return json(res, 400, { error: "that is not offered here" });
    await o.week!.say(line);
    // Null when the day is to be sailed, or the week is over: the chart is put away.
    json(res, 200, o.week!.at());
  };
  /** A line from the letter's page or the inn's. At the end of it the page is told the last of it, whatever the career has gone on to. */
  const takeRoom = async (body: string, res: ServerResponse, id: string | null): Promise<void> => {
    const now = o.rooms!.at(), line = roomLine(body);
    if (!now) return json(res, 404, { error: "neither the letter nor the inn is open" });
    if (id !== now.id) return json(res, 409, now);
    if (line === null) return json(res, 400, { error: "not a thing that can be said" });
    await o.rooms!.say(line);
    const then = o.rooms!.at();
    json(res, 200, then?.room === now.room ? then : o.rooms!.ended());
  };
  const posted = (req: IncomingMessage, res: ServerResponse, taken: (body: string, res: ServerResponse) => Promise<void>, most = MOST): void => {
    let body = "";
    req.setEncoding("utf8"); req.on("data", (d: string) => { if (body.length <= most) body += d; });
    req.on("end", () => { last = last.then(() => taken(body, res)).catch(() => { if (!res.headersSent) json(res, 500, { error: "that could not be taken" }); }); });
  };
  let coast: ChartCoast | null = null;
  return (req, res) => {
    const path = (req.url ?? "/").split("?")[0]!;
    if (path === "/scene" || path === "/scene/") { res.writeHead(302, { location: o.where?.() ?? (!o.at() && o.week?.at() ? CHART : SCENE), "cache-control": "no-store" }).end(); return true; }
    if (!path.startsWith("/scene/")) return false;
    if (path === WHERE && o.where) { json(res, 200, { to: o.where() }); return true; }
    if (path === "/scene/at") { const now = o.at(); json(res, now ? 200 : 404, now ?? { error: "no scene is open" }); return true; }
    if (path === "/scene/say" && req.method === "POST") { posted(req, res, take); return true; }
    if (o.rooms && path.startsWith("/scene/evening/")) {
      if (path === "/scene/evening/say" && req.method === "POST") { const id = new URL(req.url!, "http://game").searchParams.get("id"); posted(req, res, (body, r) => takeRoom(body, r, id)); return true; }
      if (path === "/scene/evening/at" || path === "/scene/evening/new") { const now = o.rooms.at(); json(res, now ? 200 : 404, now ?? { error: "neither the letter nor the inn is open" }); return true; }
    }
    if (o.week) {
      if (path === "/scene/week") { res.writeHead(301, { location: "/scene/week.html" }).end(); return true; }
      if (path === "/scene/week/at") { json(res, 200, o.week.at()); return true; }
      if (path === "/scene/week/coast") { json(res, 200, (coast ??= o.week.coast())); return true; }
      // They are no part of the week, and the chart as it stands is not asked after: nothing laid off on it is touched.
      const laid = o.week.passages;
      if (laid && path === "/scene/week/passages") {
        if (req.method !== "POST") { json(res, 200, laid.at()); return true; }
        posted(req, res, async (body, r) => { const list = passagesIn(read(body).passages); if (!list) return json(r, 400, { error: "not passages" }); laid.keep(list); json(r, 200, {}); }, MOST_LAID);
        return true;
      }
      if (path === "/scene/week/say" && req.method === "POST") { posted(req, res, takeWeek); return true; }
    }
    if (!existsSync(join(o.dir, "scene.html"))) { res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("The page is not built: run npm run scene:build, then load this page again."); return true; }
    sendFile(res, o.dir, path.slice("/scene".length));
    return true;
  };
}
