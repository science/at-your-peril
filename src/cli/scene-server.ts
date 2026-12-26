/**
 * The scenes in paintings, served by the game at /scene/ (the-lightbox.md, T213): the page itself, where the career's scene stands, and what is said there. The
 * scene is the career's own (career-flow.ts): the page is told what has been said, plays the same book to the same place, and sends back the number of what is
 * said next, which is taken as if it had been typed. So it may be begun in the terminal and gone on with on the page, or the other way about.
 * The chart of the whole bay, from which a day of the week is chosen, is served beside them at /scene/week in the same way (the-council.md, C1).
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve, sep } from "node:path";
import type { ChartCoast } from "../present/chart-coast.ts";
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

/** Where the career's scene stands: its book, how it was come to, and the numbers of what has been said in it. */
export interface SceneAt { book: string; facts: Record<string, string>; names: Record<string, string>; said: number[] }

export interface SceneOptions {
  /** The built pages (tools/scene/dist). */
  dir: string;
  /** The scene open in the career just now; null, if none is. */
  at: () => SceneAt | null;
  /** The nth thing that may be said, from 1, said as if it were typed; done when the career has taken it. */
  say: (n: number) => Promise<void>;
  /** The chart of the bay on a morning of the week (the-council.md, C1), at /scene/week. */
  week?: WeekOptions;
}
export interface WeekOptions {
  /** Where the week stands; null when its chart is not open. */
  at: () => WeekAt | null;
  /** One of the lines it offers (`says`), taken as if typed; done when the week has taken it. */
  say: (line: string) => Promise<void>;
  /** What the captain's chart prints of the bay: asked for once by a page, and worked out once. */
  coast: () => ChartCoast;
}

/** What a page has sent, whatever it is. */
function read(body: string): { n?: unknown; after?: unknown; line?: unknown } {
  try { return (JSON.parse(body) as { n?: unknown; after?: unknown; line?: unknown } | null) ?? {}; } catch { return {}; }
}
/** The longest thing a page has to send. */
const MOST = 200;

/** Answers what is asked for under /scene/; false for anything else, which is somebody else's to answer. */
export function sceneHandler(o: SceneOptions): (req: IncomingMessage, res: ServerResponse) => boolean {
  // One thing said at a time, each looked at once the one before it has been taken.
  let last: Promise<unknown> = Promise.resolve();
  const json = (res: ServerResponse, code: number, body: unknown) => void res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(body));
  const take = async (body: string, res: ServerResponse): Promise<void> => {
    const { n, after } = read(body), now = o.at();
    if (!Number.isInteger(n) || !Number.isInteger(after) || (n as number) < 1 || (n as number) > 9) return json(res, 400, { error: "not a thing that can be said" });
    if (!now) return json(res, 404, { error: "no scene is open" });
    if (after !== now.said.length) return json(res, 409, now);
    await o.say(n as number);
    const then = o.at(), said = [...now.said, n as number];
    // A number that is not offered changes nothing. The last thing said closes the scene.
    if (then && then.said.length === now.said.length) return json(res, 400, { error: "that is not offered here" });
    json(res, 200, then ?? { ...now, said });
  };
  /** A thing pressed on the chart: only what it offers is taken, and only from a page that has this morning's chart before it. */
  const takeWeek = async (body: string, res: ServerResponse): Promise<void> => {
    const { line, after } = read(body), now = o.week?.at() ?? null;
    if (typeof line !== "string" || typeof after !== "string") return json(res, 400, { error: "not a thing that can be done" });
    if (!now) return json(res, 404, { error: "the chart of the bay is not open" });
    if (after !== now.key) return json(res, 409, now);
    if (!now.says.includes(line)) return json(res, 400, { error: "that is not offered here" });
    await o.week!.say(line);
    // Null when the day is to be sailed, or the week is over: the chart is put away.
    json(res, 200, o.week!.at());
  };
  const posted = (req: IncomingMessage, res: ServerResponse, taken: (body: string, res: ServerResponse) => Promise<void>): void => {
    let body = "";
    req.on("data", (d: Buffer) => { if (body.length <= MOST) body += d.toString("utf8"); });
    req.on("end", () => { last = last.then(() => taken(body, res)).catch(() => { if (!res.headersSent) json(res, 500, { error: "that could not be taken" }); }); });
  };
  let coast: ChartCoast | null = null;
  return (req, res) => {
    const path = (req.url ?? "/").split("?")[0]!;
    if (path === "/scene" || path === "/scene/") { res.writeHead(301, { location: !o.at() && o.week?.at() ? "/scene/week.html" : "/scene/scene.html?career" }).end(); return true; }
    if (!path.startsWith("/scene/")) return false;
    if (path === "/scene/at") { const now = o.at(); json(res, now ? 200 : 404, now ?? { error: "no scene is open" }); return true; }
    if (path === "/scene/say" && req.method === "POST") { posted(req, res, take); return true; }
    if (o.week) {
      if (path === "/scene/week") { res.writeHead(301, { location: "/scene/week.html" }).end(); return true; }
      if (path === "/scene/week/at") { json(res, 200, o.week.at()); return true; }
      if (path === "/scene/week/coast") { json(res, 200, (coast ??= o.week.coast())); return true; }
      if (path === "/scene/week/say" && req.method === "POST") { posted(req, res, takeWeek); return true; }
    }
    if (!existsSync(join(o.dir, "scene.html"))) { res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("The page is not built: run npm run scene:build, then load this page again."); return true; }
    sendFile(res, o.dir, path.slice("/scene".length));
    return true;
  };
}

export interface SceneServer { url: string; close(): Promise<void> }
/** The scenes served by themselves, while there is no level whose pages would serve them: only to this machine, as those are. */
export async function startSceneServer(port: number, handle: ReturnType<typeof sceneHandler>): Promise<SceneServer> {
  const http = createServer((req, res) => {
    if (handle(req, res)) return;
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("There is no level being played: the scene that is open is at /scene/.");
  });
  await new Promise<void>((ok, fail) => { http.once("error", fail); http.listen(port, "127.0.0.1", () => ok()); });
  return { url: `http://localhost:${(http.address() as AddressInfo).port}/`, close: () => new Promise((ok) => { http.close(() => ok()); http.closeAllConnections(); }) };
}
