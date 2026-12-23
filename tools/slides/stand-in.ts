/**
 * The slideshow's own server, until the two scenes have one: the letter (src/exercise/evening.ts) and Mr Ashby's talk (src/cli/talk.ts), both the
 * real ones, by the two calls the evening's page makes (src/cli/evening.ts).
 *   npx tsx tools/slides/stand-in.ts [--port 5182] [--root <folder of the built page>]
 * Nothing the captain writes is sent anywhere, unless SLIDES_LIVE=1 is set: then Jev reads it, which is paid for.
 * Live, it is open to this machine only, unless SLIDES_EVERYWHERE=1 is set too: for a VM whose page is looked at from its host.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { DAYS, eveningOf, reader } from "../../src/cli/evening.ts";
import { frameLine, letterWord, openTalk, step, type TalkAt } from "../../src/cli/talk.ts";
import { askNobody, type Ask } from "../../src/core/questions.ts";
import { eveningFrame, playEvening, type Evening } from "../../src/exercise/evening.ts";
import { bodyOf, namedIn } from "../../src/exercise/letter.ts";
import { readerOf, type TalkReader } from "../../src/exercise/talk.ts";
import type { InLetter } from "../../src/exercise/talk-words.ts";
import { springOf } from "../../src/exercise/letter-words.ts";
import type { Frame } from "./src/main.ts";

interface Scene { frame(): Frame; say(line: string): Promise<void> }
/** Who reads what the captain writes himself; nobody, if they are left out. */
export interface Readers { letter?: Ask | null; talk?: TalkReader | null }

/**
 * How Mr Ashby stood in the letter, once the evening is done; nothing, if the letter has cost the captain his ship, for there is no winter in her then.
 * COPIED from `ashbyStood` in src/exercise/ashby.ts, which is on the branch of the worktree ashby-career (2026-12-23), with what that branch keeps of the
 * letter for it (`named` and `blamed`, evening.ts, `written`). To be IMPORTED from there, and this taken out, once it is on main: there is one rule, and that is it.
 */
function stood(e: Evening): InLetter | undefined {
  const l = e.career.firstLetter;
  if (e.beat !== "done" || !l || e.career.ended) return undefined;
  const he = "first-lieutenant", praised = l.reading.praised.includes(he);
  const named = namedIn(bodyOf(e.said).join(" "), e.career), blamed = namedIn(l.reading.fault === "blamed" ? e.said.find((s) => s.matter === "fault")?.words ?? "" : "", e.career);
  if (l.reading.scolded?.includes(he) || (!praised && blamed.includes(he))) return "blamed";
  if (l.printed === "not") return "unprinted";
  return praised ? "praised" : named.includes(he) ? "named" : "leftout";
}

function letter(day: string | null, ask: Ask | null = null): Scene {
  let e = eveningOf(DAYS.find((d) => d === day) ?? "costly");
  return {
    frame: () => { const word = stood(e); return { ...eveningFrame(e), ...(word ? { stood: letterWord(word, springOf(e.career.firstLetter!.reading, e.day)) } : {}) } as unknown as Frame; },
    async say(line) { e = await playEvening(e, line, ask ?? askNobody); },
  };
}

function talk(how: string, reads: TalkReader | null = null): Scene {
  let at: TalkAt;
  try { at = openTalk(["--letter", how || "named", "--killed", "4"]); } catch { at = openTalk(["--killed", "4"]); }
  return {
    // `told`: the new lines in their order, which `lines` and `said` have lost; `drank`: whether his glass has been touched, for the picture.
    frame: () => ({ list: [], sheet: [], ...JSON.parse(frameLine(at)), ...(at.talk.end ? {} : { own: !!reads }), told: at.talk.now, drank: at.talk.drank }) as Frame,
    async say(line) { at = await step(at, line, reads ?? undefined); },
  };
}

// ---------------------------------------------------------------- the server

const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".ttf": "font/ttf" };

export function standIn(root = join(import.meta.dirname, "dist"), read: Readers = {}): Server {
  const open = new Map<string, Scene>(), busy = new Set<string>();
  let next = 1;
  return createServer((req, res) => {
    const url = new URL(`http://localhost${(req.url ?? "/").replace(/^\/*/, "/")}`), q = url.searchParams;
    const send = (code: number, type: string, body: string | Buffer) => { res.writeHead(code, { "content-type": type, "cache-control": "no-cache" }); res.end(body); };
    const reply = (id: string) => send(200, TYPES[".json"]!, JSON.stringify({ id, frame: open.get(id)!.frame(), text: [], live: !!(read.letter || read.talk) }));
    if (url.pathname === "/evening/new" && req.method === "POST") {
      const id = String(next++), talks = q.get("talk");
      open.set(id, talks !== null ? talk(talks, read.talk) : letter(q.get("day"), read.letter));
      if (open.size > 50) open.delete(open.keys().next().value!);
      return reply(id);
    }
    if (url.pathname === "/evening/say" && req.method === "POST") {
      const id = q.get("id") ?? "";
      let line = "";
      req.setEncoding("utf8");
      req.on("data", (d: string) => { if (line.length < 4000) line += d; });
      req.on("end", () => void (async () => {
        const s = open.get(id);
        if (!s) return send(404, "text/plain", "no such scene");
        // One line at a time: a second sent while the first is being read is answered with the scene as it stands.
        if (!busy.has(id)) { busy.add(id); try { await s.say(line.trim()); } catch (e) { console.error(e); return send(500, "text/plain", "the scene could not go on"); } finally { busy.delete(id); } }
        reply(id);
      })());
      return;
    }
    let asked: string;
    try { asked = decodeURIComponent(url.pathname); } catch { res.writeHead(404); return void res.end("not found"); }
    const path = normalize(asked).replace(/^([/\\]|\.\.)+/, ""), file = join(root, path || "index.html");
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return send(404, "text/plain", "not found");
    send(200, TYPES[extname(file)] ?? "application/octet-stream", readFileSync(file));
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const at = (n: string, d: string) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1]! : d), port = Number(at("--port", "5182"));
  const jev = process.env.SLIDES_LIVE === "1" ? reader() : null;
  // A ceiling on what one run of the server may ask, and so spend.
  let left = Number(process.env.SLIDES_ASKS ?? 600);
  const ask: typeof jev = jev && (async (about, questions) => (left-- > 0 ? jev(about, questions) : null));
  if (process.env.SLIDES_LIVE === "1" && !ask) { console.error("SLIDES_LIVE=1, but there is no key for Jev: TYPESAFE_API_KEY, or credentials/env.production in this folder."); process.exit(1); }
  standIn(at("--root", join(import.meta.dirname, "dist")), ask ? { letter: ask, talk: readerOf(ask) } : {}).listen(port, process.env.SLIDES_LIVE === "1" && process.env.SLIDES_EVERYWHERE !== "1" ? "127.0.0.1" : "0.0.0.0", () => {
    console.log(`The slideshow (Ctrl+C ends it). ${ask ? "What the captain writes himself is read by Jev, and paid for." : "Offline: nothing is sent to Jev."}`);
    for (const [q, what] of [["day=costly", "the letter, after a costly day"], ["day=clean", "after a clean one"], ["day=unboarded", "nobody boarded"], ["day=unboarded-hole", "nobody boarded, and a shot through the cabin"], ["talk=praised", "the talk, the letter having praised him"], ["talk=named", "his name in the letter"], ["talk=leftout", "the letter having left him out"], ["talk=blamed", "the letter having blamed him"], ["day=costly&then=rooms", "the letter, and the winter after in the rendered rooms (port 5190)"], ["day=costly&then=/?talk=", "the letter, and the winter after here"]]) console.log(`  http://localhost:${port}/?${q}`.padEnd(46), what);
  });
}
