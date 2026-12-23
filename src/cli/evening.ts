/**
 * The evening scene by itself (docs/design/scenes-in-pictures.md), beside the game and not in it:
 *
 *   npm run scene                     serves the page and prints its address: a costly day, a clean one, and two more
 *   npm run scene -- --text [clean]   the same evening in the terminal, with no picture
 *   --offline                         nothing is sent to Jev: the letter is written from the clerk's wordings
 *
 *   --asks 200                        no more than so many questions are put to Jev; after that nobody reads
 *   --everywhere                      other machines may open the page as well
 *
 * The page at ?talk=named is the talk with Mr Ashby at the inn (talk.ts), after a letter of that kind; the captain's own words
 * are read there as they are in the letter.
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
import { asText, frameLine, letterFrom, openTalk, step } from "./talk.ts";
import { dayOf, eveningFrame, eveningText, playEvening, startEvening, typed, type Evening } from "../exercise/evening.ts";
import { OWN_WORDS_MOST } from "../exercise/letter.ts";
import { askNobody, type Ask } from "../core/questions.ts";
import { readerOf } from "../exercise/talk.ts";
import { askJev } from "../command/ask.ts";
import { loadKeys } from "../command/keys.ts";

const SCENE = fileURLToPath(new URL("../../tools/scene/", import.meta.url));
/** Two days the scene was made for, and two when no escort was boarded, without a hole in the bulkhead and with one. */
export const DAYS = ["costly", "clean", "unboarded", "unboarded-hole"] as const;
export type DayName = (typeof DAYS)[number];

/** Who reads what the captain writes himself: Jev, with a key, up to --asks times; nobody without one, or with --offline. */
export const reader = (args: string[] = []): Ask | null => { const most = args.includes("--asks") ? Number(args[args.indexOf("--asks") + 1]) : NaN, jev = jevOf(args); return jev && most >= 0 ? atMost(jev, most) : jev; };
const jevOf = (args: string[]): Ask | null => (!args.includes("--offline") && loadKeys().typesafe ? askJev({ failed: (e) => console.error(`(Jev did not answer: ${e.message}. What he wrote is taken as best it can be.)`) }) : null);

/** Asks no more than `most` times, and after that nobody: a ceiling on what a server may spend. */
export function atMost(ask: Ask, most: number): Ask {
  let left = most;
  return async (about, questions) => (left-- > 0 ? ask(about, questions) : null);
}

/** The evening of one of the days kept beside the scene; `own`: the captain may write his own words. */
export function eveningOf(day: DayName, own = true): Evening {
  const { world } = JSON.parse(readFileSync(join(SCENE, "days", `${day}.json`), "utf8"));
  return startEvening(newCareer("James Darrow", "parson"), dayOf(world)!, own);
}

const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".mp4": "video/mp4", ".webm": "video/webm", ".woff2": "font/woff2", ".ttf": "font/ttf", ".bin": "application/octet-stream" };

/** The letters that Mr Ashby may have read before the talk. */
const LETTERS = ["named", "praised", "leftout", "blamed", "unprinted"] as const;

/** What one page has open: an evening or a talk, as it is now, and what a line makes of it. */
interface Open { frame: unknown; text: string[]; say(line: string): Promise<Open>; }
const anEvening = (e: Evening, ask: Ask): Open => ({ frame: eveningFrame(e), text: eveningText(e), say: async (line) => anEvening(await playEvening(e, line, ask), ask) });
const aTalk = (t: ReturnType<typeof openTalk>, ask: Ask | null): Open => ({ frame: aloud(JSON.parse(frameLine(t)), ask), text: asText(t), say: async (line) => aTalk(await step(t, line, ask ? readerOf(ask) : undefined), ask) });

/** The longest line taken: a captain's own words, and the mark before them. */
const LONGEST = OWN_WORDS_MOST + 1;


/** With nobody to read them he is not asked for his own words. */
const aloud = (f: Record<string, unknown>, ask: Ask | null) => (ask ? f : { ...f, own: false });
/** The page and its evenings and talks. Each page opened has its own, and its lines are taken one after another. `ask`: who reads what he writes and says himself. */
export function eveningServer(root = join(SCENE, "dist"), ask: Ask | null = null): Server {
  const open = new Map<string, Promise<Open>>();
  let next = 1;
  const reply = async (id: string) => { const { frame, text } = await open.get(id)!; return JSON.stringify({ id, frame, text, live: !!ask }); };
  return createServer((req, res) => {
    const url = new URL(`http://localhost${(req.url ?? "/").replace(/^\/*/, "/")}`);
    const send = (code: number, type: string, body: string | Buffer) => { res.writeHead(code, { "content-type": type, "cache-control": "no-cache" }); res.end(body); };
    if (url.pathname === "/evening/new" && req.method === "POST") {
      const day = DAYS.find((d) => d === url.searchParams.get("day")) ?? "costly", talk = url.searchParams.get("talk"), id = String(next++);
      open.set(id, Promise.resolve(talk === null ? anEvening(eveningOf(day, !!ask), ask ?? askNobody) : aTalk(openTalk(["--letter", letterFrom(talk) ? talk : "named"]), ask)));
      if (open.size > 50) open.delete(open.keys().next().value!);
      return void reply(id).then((r) => send(200, TYPES[".json"]!, r));
    }
    if (url.pathname === "/evening/say" && req.method === "POST") {
      const id = url.searchParams.get("id") ?? "";
      const said: Buffer[] = [];
      let size = 0;
      req.on("data", (d: Buffer) => { if ((size += d.length) <= 4 * LONGEST) said.push(d); });
      req.on("end", () => {
        const was = open.get(id);
        if (!was) return send(404, "text/plain", "no such evening");
        const now = was.then((o) => o.say(Buffer.concat(said).toString("utf8").slice(0, LONGEST)));
        open.set(id, now);
        void now.then(({ frame, text }) => send(200, TYPES[".json"]!, JSON.stringify({ id, frame, text })), () => { open.set(id, was); send(500, "text/plain", "that could not be taken"); });
      });
      return;
    }
    let asked: string;
    try { asked = decodeURIComponent(url.pathname); } catch { res.writeHead(404); return void res.end("not found"); }
    const path = normalize(asked).replace(/^([/\\]|\.\.)+/, "");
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
  // Only this machine can open it, for with a key it spends money; --everywhere, from a VM whose page is looked at from its host.
  server.listen(port, args.includes("--everywhere") ? "0.0.0.0" : "127.0.0.1", () => {
    const at = `http://localhost:${port}/`, mix = existsSync(join(SCENE, "dist", "mix", "inn-wide.webp")) ? "&look=mix" : "";
    const say = (query: string, what: string) => console.log(`  ${at}${query}${mix}`.padEnd(58), what);
    console.log(`Both scenes, on one page (Ctrl+C closes it):\n  ${at}scenes.html\nThe evening after the first command:`);
    const said: Record<DayName, string> = { costly: "a costly day", clean: "a clean day", unboarded: "nobody boarded", "unboarded-hole": "nobody boarded, and a shot through the cabin" };
    for (const d of DAYS) say(`?day=${d}`, said[d]);
    console.log("The talk with Mr Ashby at the inn, the winter after:");
    const letter: Record<(typeof LETTERS)[number], string> = { named: "your letter named him", praised: "it praised him", leftout: "it left him out", blamed: "it blamed him", unprinted: "it was not printed" };
    for (const l of LETTERS) say(`?talk=${l}`, letter[l]);
    if (mix) console.log("Without &look=mix the rooms are as they were rendered here, with no finished pictures over them.");
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await evening(process.argv.slice(2));
