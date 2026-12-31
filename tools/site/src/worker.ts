/**
 * The whole game in a browser's worker (docs/design/the-public-site.md): `src/cli/main.ts` as it is, with what it asks of Node given by `shims/`. The page that holds it
 * (shell.ts) starts it, and carries to it what the game's own pages ask: their sockets, and what is under /scene/.
 */
import { onWrite, seedFile, serveFolder } from "../shims/fs.ts";
import { ask, serverUp } from "../shims/http.ts";
import { open, WebSocket } from "../shims/ws.ts";
import { keeper, keptFiles, pruneJournals, SAVES } from "./keep.ts";
import type { FromWorker, SiteList, ToWorker } from "./told.ts";

declare const __BUILD__: string;
const ROOT = "/game", COAST = ["saint-brieuc.bin.gz", "saint-brieuc.chart.json", "saint-brieuc.json", "streams.json", "tide-saint-malo.json", "tide-saint-quay.json"];
const scope = self as unknown as { postMessage(m: FromWorker): void; onmessage: ((e: MessageEvent<ToWorker>) => void) | null };
const tell = (m: FromWorker): void => scope.postMessage(m);
const sockets = new Map<number, WebSocket>();

async function got(url: string): Promise<Response> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url.split("/").at(-1)} could not be fetched (${r.status})`);
  return r;
}
/** The coast's files, unpacked here because the browser can only do it by a promise and the game reads them at once. */
async function coast(from: string): Promise<void> {
  await Promise.all(COAST.map(async (n) => {
    // Served under a name with no .gz, so that no host unpacks it on the way.
    const r = await got(`${from}${n.replace(".bin.gz", ".packed")}`);
    seedFile(`${ROOT}/data/coast/${n}`, new Uint8Array(await (n.endsWith(".gz") ? new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))) : r).arrayBuffer()));
  }));
}
/** The game's own program, fetched here so that how much of it has come can be told; the import that follows finds it in the browser's cache. */
async function engine(root: string): Promise<void> {
  const { engine: e } = (await (await got(`${root}site.json?${Date.now()}`)).json()) as SiteList;
  let bytes = 0, last = 0;
  await Promise.all(e.files.map(async (f) => {
    const reader = (await got(root + f)).body!.getReader();
    for (;;) {
      const { done, value } = await reader.read(); if (done) return;
      bytes += value.length;
      if (bytes - last > 100_000 || bytes >= e.bytes) { last = bytes; tell({ type: "fetched", bytes, of: e.bytes }); }
    }
  }));
}

async function start(root: string, argv: string[]): Promise<void> {
  onWrite(keeper((why) => tell({ type: "not-kept", why: String(why) })));
  // A browser that keeps nothing (some private windows) plays all the same, and is told so.
  const saves = await keptFiles(SAVES).catch((why: unknown) => { tell({ type: "not-kept", why: String(why) }); return []; });
  for (const [p, text] of saves) seedFile(p, text);
  void pruneJournals().catch(() => { /* there is room yet */ });
  // The god view is not on the site: it is only that the program would build a page that it does not find.
  for (const d of ["deck", "scene", "viz"]) serveFolder(`${ROOT}/tools/${d}/dist`);
  await Promise.all([engine(root), coast(`${root}coast/`)]);
  tell({ type: "stage", words: "The ship's company is coming aboard" });
  (globalThis as Record<string, unknown>).process = {
    argv: ["node", "main", ...argv], env: { AYP_BUILD: __BUILD__ }, stdin: {}, stdout: { isTTY: false, write: () => true }, version: "browser", execArgv: [], cwd: () => ROOT, on: () => {},
    exit: () => tell({ type: "ended" }),
    // main.ts tells whoever began it how far a day left at sea has been gone through (kept-day.ts).
    send: (m: { takenUp?: number }) => { if (m.takenUp !== undefined) tell({ type: "taken-up", part: m.takenUp }); },
  };
  // What it would print at a terminal is on the pages: here it is only kept out of the browser's console.
  console.log = () => {};
  await import("../../../src/cli/main.ts");
  await serverUp;
  begun = true;
  tell({ type: "up" });
}

// The program runs on by itself once it is begun: what goes wrong in it before it is up is told, and not waited on for ever.
let begun = false;
self.addEventListener("unhandledrejection", (e) => { if (!begun) tell({ type: "failed", why: String((e.reason as Error)?.message ?? e.reason) }); });

scope.onmessage = (e) => {
  const m = e.data;
  if (m.type === "start") void start(m.root, m.argv).catch((err: unknown) => tell({ type: "failed", why: (err as Error).message ?? String(err) }));
  else if (m.type === "open") {
    const { id } = m, ws = new WebSocket((data) => tell({ type: "data", id, data }));
    ws.on("close", () => { sockets.delete(id); tell({ type: "closed", id }); });
    sockets.set(id, ws);
    if (!open(m.path, ws)) ws.close();
  } else if (m.type === "send") sockets.get(m.id)?.emit("message", m.data);
  else if (m.type === "close") sockets.get(m.id)?.close();
  else if (m.type === "ask") { const { id } = m; void ask(m.method, m.path, m.body).then((a) => tell({ type: "answer", id, ...a } as FromWorker)); }
};
