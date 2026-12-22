/**
 * Plays a recorded morning to the deck page as the game would (record.ts made it): the page cannot tell the difference, as it reads the
 * captain's frames and nothing else.
 *
 *   npx tsx tools/deck/fine/serve.ts [day] [--port 5190] [--at seconds] [--paused]
 *
 * then http://localhost:5190/deck/?view=new, or without ?view=new for the view the game has now. GET /at?t=95&paused=1 moves it.
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { WebSocket, WebSocketServer } from "ws";
import type { PovFrame } from "../../../src/present/captain-frame.ts";
import { SHIP_CLASSES } from "../../../src/ship/classes/index.ts";
import { PLAIN_SAIL, shapeOf } from "../../../src/ship/shape.ts";

export interface Played { url: string; at(t: number, paused: boolean): void; length: number; begins: number; close(): void }
const HERE = fileURLToPath(new URL(".", import.meta.url));
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".woff2": "font/woff2", ".bin": "application/octet-stream", ".ogg": "audio/ogg" };

export async function play(day: string, o: { port?: number; at?: number; paused?: boolean; dist?: string } = {}): Promise<Played> {
  // The same night with the moon below the horizon and starlight only: the recording's frames, but for the sky's.
  const { frames, words, land } = JSON.parse(gunzipSync(readFileSync(["days", "raw/days"].map((d) => join(HERE, d, `${day === "moonless" ? "night" : day}.json.gz`)).find((f, i) => i || existsSync(f))!)).toString()) as { frames: PovFrame[]; words: { t: number; lines: string[] }[]; land?: object };
  if (day === "moonless") for (const f of frames) if (f.sky) { f.sky.lux = 0.0009; f.sky.moon.altitude = -30; }
  const dist = o.dist ?? join(HERE, "..", "dist"), t0 = frames[0]!.t, length = frames.at(-1)!.t - t0;
  let t = o.at ?? 0, paused = o.paused ?? false, sent = -1, said = 0;
  const shapes = Object.fromEntries([...SHIP_CLASSES.map((c) => [c.id, shapeOf(c)]), [PLAIN_SAIL.id, PLAIN_SAIL]]);
  const frame = () => frames[Math.max(0, Math.min(frames.length - 1, Math.round((t / length) * (frames.length - 1))))]!;
  const pov = new WebSocketServer({ noServer: true });
  const all = (m: object) => { const s = JSON.stringify(m); for (const c of pov.clients) if (c.readyState === WebSocket.OPEN) c.send(s); };
  const hello = () => ({ type: "hello", v: 1, scenario: day, seed: 5 });
  const now = () => ({ type: "pov", frame: frame(), rate: 1, paused });
  const at = (to: number, stop: boolean) => { t = to; paused = stop; sent = -1; said = words.filter((w) => w.t - t0 <= t).length; all(hello()); if (land) all({ type: "land", land }); for (const f of struckBy()) all({ type: "pov", frame: f, rate: 1, paused: true }); all(now()); };
  // What was struck before the moment gone to, told quickly, so that her harm shows as it would to one who had watched.
  const struckBy = () => { const end = frame().t - 2; return frames.filter((f) => f.t < end && f.falls.some((e) => e.kind === "strike" && e.age < 1.1)).map((f) => ({ ...f, shot: [], falls: f.falls.filter((e) => e.kind === "strike") })); };
  const http = createServer((q, r) => {
    const u = new URL(q.url ?? "/", "http://x");
    if (u.pathname === "/at") { at(Number(u.searchParams.get("t") ?? 0), u.searchParams.get("paused") === "1"); r.end("ok"); return; }
    if (u.pathname === "/" || u.pathname === "/deck") { r.writeHead(302, { location: "/deck/?view=new" }).end(); return; }
    const f = join(dist, normalize(u.pathname.replace(/^\/deck/, "")).replace(/\/$/, "/index.html"));
    if (!f.startsWith(dist) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404).end("not found"); return; }
    r.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" }).end(readFileSync(f));
  });
  http.on("upgrade", (q, s, h) => { if (q.url?.startsWith("/pov")) pov.handleUpgrade(q, s, h, (ws) => pov.emit("connection", ws)); else s.destroy(); });
  pov.on("connection", (ws) => {
    for (const m of [hello(), { type: "shapes", shapes }, ...(land ? [{ type: "land", land }] : []), ...struckBy().map((f) => ({ type: "pov", frame: f, rate: 1, paused: true })), now()]) ws.send(JSON.stringify(m));
    ws.on("message", (m) => { if ((JSON.parse(String(m)) as { type?: string }).type === "command") ws.send(JSON.stringify({ type: "log", lines: ["(This is a recorded morning: it takes no orders.)"], kinds: ["ship"] })); });
  });
  let last = performance.now();
  const timer = setInterval(() => {
    const n = performance.now(), dt = (n - last) / 1000;
    last = n;
    if (paused) return;
    t += dt;
    if (t > length + 3) { at(0, false); return; }
    const f = frame();
    if (f.t !== sent) { sent = f.t; all(now()); }
    while (said < words.length && words[said]!.t - t0 <= t) { const lines = words[said++]!.lines.filter((l) => /^\[|: /.test(l) && !/\| /.test(l)); if (lines.length) all({ type: "log", lines, kinds: lines.map(() => "officer") }); }
  }, 50);
  await new Promise<void>((ok, bad) => { http.once("error", bad); http.listen(o.port ?? 0, "127.0.0.1", ok); });
  const port = (http.address() as { port: number }).port;
  return { url: `http://localhost:${port}/deck/`, at, length, begins: t0, close: () => { clearInterval(timer); for (const c of pov.clients) c.terminate(); http.close(); http.closeAllConnections(); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (n: string) => { const i = a.indexOf(n); return i < 0 ? undefined : a[i + 1]; };
  const day = a[0] && !a[0].startsWith("--") ? a[0] : "forenoon";
  const p = await play(day, { port: Number(opt("--port") ?? 5190), at: Number(opt("--at") ?? 0), paused: a.includes("--paused") });
  console.log(`The deck, ${day} (Ctrl+C ends it):\n  the new view  ${p.url}?view=new\n  as it is now  ${p.url}`);
}
