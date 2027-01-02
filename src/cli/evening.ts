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
 * The pages at /scene.html?book=castle are the scenes in paintings, each by itself, from their books; what the captain says there in his own words is read at /scene/read.
 *
 * The page is sent `eveningFrame` and the plain text, and sends back only lines a player could type; the evening itself is
 * kept here. Nothing is saved: the career is a fresh one, thrown away when it ends.
 */
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { BOOKS } from "../exercise/books/index.ts";
import { bookNamed } from "../exercise/council-trials.ts";
import { newCareer } from "../exercise/career.ts";
import { begin, frameOf, play, type Said } from "../exercise/lightbox.ts";
import { LONGEST as SAID_MOST, readIn } from "../exercise/own-words.ts";
import { loadCoast } from "./coast-file.ts";
import { chartCoastOf } from "../present/chart-coast.ts";
import { innRoom, letterRoom } from "./rooms.ts";
import { letterFrom, openTalk, step, type TalkAt } from "./talk.ts";
import { sendFile } from "./scene-server.ts";
import { dayOf, eveningText, playEvening, startEvening, typed, type Evening } from "../exercise/evening.ts";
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


/** The letters that Mr Ashby may have read before the talk. */
const LETTERS = ["named", "praised", "leftout", "blamed", "unprinted"] as const;

/** What one page has open: an evening or a talk, as it is now, and what a line makes of it. */
interface Open { frame: unknown; text: string[]; say(line: string): Promise<Open>; }
const anEvening = (e: Evening, ask: Ask): Open => ({ ...letterRoom(e, ask !== askNobody), say: async (line) => anEvening(await playEvening(e, line, ask), ask) });
const aTalk = (t: TalkAt, ask: Ask | null): Open => ({ ...innRoom(t, !!ask), say: async (line) => aTalk(await step(t, line, ask ? readerOf(ask) : undefined), ask) });

/** The longest line taken: a captain's own words, and the mark before them. */
const LONGEST = OWN_WORDS_MOST + 1;


/** The captain's own words in a scene tried by itself: the page says which book, how it was come to and what has been said, and is told how they were read. Null, if it is not a scene where he is heard. */
async function readAlone(body: string, ask: Ask): Promise<{ code: number; body: unknown }> {
  try {
    const { book, facts, said, words } = JSON.parse(body) as { book: string; facts: Record<string, string>; said: Said[]; words: string }, of = book === "breakfast" || Object.hasOwn(BOOKS, book) ? bookNamed(book, facts)! : null;
    if (!of || !Array.isArray(said) || said.length > 60 || typeof words !== "string" || !words.trim() || words.length > SAID_MOST) return { code: 400, body: null };
    const p = play(begin(of, facts), said); if (!frameOf(p).own) return { code: 400, body: null };
    const h = await readIn(p, words, ask); return { code: h ? 200 : 503, body: h };
  } catch { return { code: 400, body: null }; }
}

/** The page and its evenings and talks. Each page opened has its own, and its lines are taken one after another. `ask`: who reads what he writes and says himself. */
export function eveningServer(root = join(SCENE, "dist"), ask: Ask | null = null): Server {
  const open = new Map<string, Promise<Open>>();
  let next = 1, coast: string | undefined;
  const reply = async (id: string) => { const { frame, text } = await open.get(id)!; return JSON.stringify({ id, frame, text, live: !!ask }); };
  return createServer((req, res) => {
    const url = new URL(`http://localhost${(req.url ?? "/").replace(/^\/*/, "/")}`);
    const send = (code: number, type: string, body: string | Buffer) => { res.writeHead(code, { "content-type": type, "cache-control": "no-cache" }); res.end(body); };
    if (url.pathname === "/evening/new" && req.method === "POST") {
      const day = DAYS.find((d) => d === url.searchParams.get("day")) ?? "costly", talk = url.searchParams.get("talk"), id = String(next++);
      open.set(id, Promise.resolve(talk === null ? anEvening(eveningOf(day), ask ?? askNobody) : aTalk(openTalk(["--letter", letterFrom(talk) ? talk : "named"]), ask)));
      if (open.size > 50) open.delete(open.keys().next().value!);
      return void reply(id).then((r) => send(200, "application/json", r));
    }
    if (url.pathname === "/scene/read") {
      if (req.method !== "POST") return send(200, "application/json", JSON.stringify({ own: !!ask }));
      let body = ""; req.setEncoding("utf8"); req.on("data", (d: string) => { if (body.length < 60_000) body += d; });
      req.on("end", () => void readAlone(body, ask ?? askNobody).then((r) => send(r.code, "application/json", JSON.stringify(r.body)))); return;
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
        void now.then(({ frame, text }) => send(200, "application/json", JSON.stringify({ id, frame, text })), () => { open.set(id, was); send(500, "text/plain", "that could not be taken"); });
      });
      return;
    }
    // The council is held on the chart of the bay, which needs its coast.
    if (url.pathname === "/week/coast") return send(200, "application/json", (coast ??= JSON.stringify(chartCoastOf(loadCoast()))));
    sendFile(res, root, url.pathname);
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
    const at = `http://localhost:${port}/`;
    const say = (query: string, what: string) => console.log(`  ${at}${query}`.padEnd(58), what);
    console.log(`Both scenes, on one page (Ctrl+C closes it):\n  ${at}scenes.html\nThe evening after the first command:`);
    const said: Record<DayName, string> = { costly: "a costly day", clean: "a clean day", unboarded: "nobody boarded", "unboarded-hole": "nobody boarded, and a shot through the cabin" };
    for (const d of DAYS) say(`?day=${d}`, said[d]);
    console.log("The talk with Mr Ashby at the inn, the winter after:");
    const letter: Record<(typeof LETTERS)[number], string> = { named: "your letter named him", praised: "it praised him", leftout: "it left him out", blamed: "it blamed him", unprinted: "it was not printed" };
    for (const l of LETTERS) say(`?talk=${l}`, letter[l]);
    console.log("With &look=plain the rooms are as they were rendered, with no finished pictures over them.");
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await evening(process.argv.slice(2));
