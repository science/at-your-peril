/**
 * The evening scene by itself (docs/design/scenes-in-pictures.md), beside the game and not in it:
 *
 *   npm run scene                     serves the page and prints its address: a costly day, a clean one, and two more
 *   npm run scene -- --text [clean]   the same evening in the terminal, with no picture
 *   --offline                         nothing is sent to Jev: the letter is written from the clerk's wordings
 *
 * The page is sent `eveningFrame` and the plain text, and sends back only lines a player could type; the evening itself is
 * kept here. Nothing is saved: the career is a fresh one, thrown away when it ends.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { extname, join, normalize } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { newCareer } from "../exercise/career.ts";
import { dayOf, eveningFrame, eveningText, playEvening, startEvening, typed, type Evening } from "../exercise/evening.ts";
import { OWN_WORDS_MOST } from "../exercise/letter.ts";
import { askNobody, type Ask } from "../core/questions.ts";
import { askJev } from "../command/ask.ts";
import { loadKeys } from "../command/keys.ts";

const SCENE = fileURLToPath(new URL("../../tools/scene/", import.meta.url));
/** Two days the scene was made for, and two when no escort was boarded, without a hole in the bulkhead and with one. */
export const DAYS = ["costly", "clean", "unboarded", "unboarded-hole"] as const;
export type DayName = (typeof DAYS)[number];

/** Who reads what the captain writes himself: Jev, with a key; nobody without one, or with --offline. */
export const reader = (args: string[] = []): Ask | null => (!args.includes("--offline") && loadKeys().typesafe ? askJev({ failed: (e) => console.error(`(Jev did not answer: ${e.message}. The letter is read by the clerk's nearest wording.)`) }) : null);

/** The evening of one of the days kept beside the scene; `own`: the captain may write his own words. */
export function eveningOf(day: DayName, own = true): Evening {
  const { world } = JSON.parse(readFileSync(join(SCENE, "days", `${day}.json`), "utf8"));
  return startEvening(newCareer("James Darrow", "parson"), dayOf(world)!, own);
}

const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".mp4": "video/mp4", ".webm": "video/webm", ".woff2": "font/woff2", ".ttf": "font/ttf", ".bin": "application/octet-stream" };

/** The page and its evenings. Each page opened has its own. `ask`: who reads what he writes himself. */
export function eveningServer(root = join(SCENE, "dist"), ask: Ask | null = null): Server {
  const open = new Map<string, Evening>(), busy = new Set<string>();
  let next = 1;
  const reply = (id: string) => { const e = open.get(id)!; return JSON.stringify({ id, frame: eveningFrame(e), text: eveningText(e) }); };
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const send = (code: number, type: string, body: string | Buffer) => { res.writeHead(code, { "content-type": type, "cache-control": "no-cache" }); res.end(body); };
    if (url.pathname === "/evening/new" && req.method === "POST") {
      const day = DAYS.find((d) => d === url.searchParams.get("day")) ?? "costly", id = String(next++);
      open.set(id, eveningOf(day, !!ask));
      if (open.size > 50) open.delete(open.keys().next().value!);
      return send(200, TYPES[".json"]!, reply(id));
    }
    if (url.pathname === "/evening/say" && req.method === "POST") {
      const id = url.searchParams.get("id") ?? "";
      let line = "";
      req.setEncoding("utf8");
      req.on("data", (d: string) => { if (line.length < 2 * OWN_WORDS_MOST) line += d; });
      req.on("end", () => void (async () => {
        const e = open.get(id);
        if (!e) return send(404, "text/plain", "no such evening");
        // One line at a time: a second sent while the first is being read is answered with the evening as it stands.
        if (!busy.has(id)) {
          busy.add(id);
          try { open.set(id, await playEvening(e, line.slice(0, OWN_WORDS_MOST + 1), ask ?? askNobody)); } finally { busy.delete(id); }
        }
        send(200, TYPES[".json"]!, reply(id));
      })());
      return;
    }
    const path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\]|\.\.)+/, "");
    const file = join(root, path || "index.html");
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return send(404, "text/plain", "not found");
    send(200, TYPES[extname(file)] ?? "application/octet-stream", readFileSync(file));
  });
}

async function inWords(day: DayName, ask: Ask | null): Promise<void> {
  let e = eveningOf(day, !!ask);
  const say = () => console.log(`\n${eveningText(e).join("\n")}\n`);
  say();
  if (e.beat === "done") return;
  for await (const line of createInterface({ input: process.stdin })) {
    e = await playEvening(e, typed(e, line), ask ?? askNobody);
    say();
    if (e.beat === "done") break;
  }
}

/** The scene from the command line: in words, or served as a page. */
export async function evening(args: string[]): Promise<void> {
  if (args.includes("--text")) return inWords(DAYS.find((d) => args.includes(d)) ?? "costly", reader(args));
  const port = args.includes("--port") ? Number(args[args.indexOf("--port") + 1]) || 5180 : 5180, server = eveningServer(undefined, reader(args));
  server.on("error", (e: NodeJS.ErrnoException) => {
    console.error(e.code === "EADDRINUSE" ? `Port ${port} is in use: the scene may be open already, at http://localhost:${port}/. Another can be given: --port ${port + 1}` : String(e));
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => {
    console.log("The evening after the first command (Ctrl+C ends it):");
    const said: Record<DayName, string> = { costly: "a costly day", clean: "a clean day", unboarded: "nobody boarded", "unboarded-hole": "nobody boarded, and a shot through the cabin" };
    for (const d of DAYS) console.log(`  http://localhost:${port}/?day=${d}`.padEnd(48), said[d]);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await evening(process.argv.slice(2));
