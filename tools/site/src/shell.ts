/**
 * The page the game is played in on the public site (docs/design/the-public-site.md): it holds the game's worker, and shows the game's own pages in a frame. A worker belongs to the
 * page that began it, and the game goes from the deck to a scene and back by opening another page (all-on-the-page.md, P4): so the worker is held out here, where nothing is left.
 * One game is open at a time, for two would write over each other's saves.
 */
import { argsFor, deckQuery } from "./asked.ts";
import { givePaper, Paper, savesPaper } from "./papers.ts";
import type { FromWorker, ToWorker } from "./told.ts";

const $ = <T extends HTMLElement>(q: string): T => document.querySelector<T>(q)!;
/** The folder that the site stands in: this page is `<root>play/`. */
const root = new URL("../", location.href).pathname;
const frame = $<HTMLIFrameElement>("iframe"), waiting = $("#waiting"), stage = $("#stage"), more = $("#more"), come = $<HTMLProgressElement>("#come"), again = $<HTMLButtonElement>("#again"), unkept = $("#unkept");

// --- What is on the screen while there is nothing to play ---------------------------------------
function wait(words: string, small = "", part: number | null = null): void {
  waiting.hidden = false; stage.textContent = words; more.textContent = small; again.hidden = true;
  come.hidden = false; if (part === null) come.removeAttribute("value"); else come.value = part;
}
/** It has stopped, and there is one thing to be done about it. */
function stopped(words: string, small: string, button: string, act: () => void): void {
  waiting.hidden = false; stage.textContent = words; more.textContent = small; come.hidden = true;
  again.hidden = false; again.textContent = button; again.onclick = act; again.focus();
}
const reload = (): void => location.reload(), mb = (n: number): string => (n / 1e6).toFixed(1);

// --- The game, and the pages in the frame ---------------------------------------------------------
type Answer = Extract<FromWorker, { type: "answer" }>;
interface Line { onData(d: string): void; onClosed(): void }
const lines = new Map<number, Line>(), asked = new Map<number, (a: Answer) => void>();
let worker: Worker | null = null, up = false, n = 0, seen = false;
/** What the frame has asked before the game was up to answer. */
let early: ToWorker[] = [];
const say = (m: ToWorker): void => { if (up || m.type === "start") worker?.postMessage(m); else early.push(m); };

/** What the frame's pages use in place of a network (pages/page.js). */
(window as unknown as { atYourPeril: unknown }).atYourPeril = {
  root, show,
  open(path: string, line: Line) {
    const id = ++n; lines.set(id, line); say({ type: "open", id, path });
    return { send: (data: string) => say({ type: "send", id, data }), close: () => say({ type: "close", id }) };
  },
  ask(method: string, path: string, body: string) { const id = ++n; return new Promise<Answer>((ok) => { asked.set(id, ok); say({ type: "ask", id, method, path, body }); }); },
};

/** The game is before him: the first time that anything is told to a page that is there to show it. */
function show(): void { if (seen) return; seen = true; waiting.hidden = true; frame.contentWindow?.focus(); performance.mark("playable"); }

function told(m: FromWorker): void {
  if (m.type === "data") { lines.get(m.id)?.onData(m.data); show(); }
  else if (m.type === "closed") { lines.get(m.id)?.onClosed(); lines.delete(m.id); }
  else if (m.type === "answer") { asked.get(m.id)?.(m); asked.delete(m.id); }
  else if (m.type === "fetched") wait("Fetching the game", `${mb(m.bytes)} of ${mb(m.of)} MB`, m.bytes / m.of);
  else if (m.type === "stage") wait(m.words);
  else if (m.type === "taken-up") { seen = false; wait("Your day at sea is being taken up where you left it", "Every order that you gave is given again.", m.part); }
  else if (m.type === "up") { up = true; for (const x of early) worker?.postMessage(x); early = []; }
  else if (m.type === "not-kept") { unkept.hidden = false; unkept.textContent = "This browser is keeping nothing for the game (a private window may not): it can be played, but it will not be here when you come back."; }
  else if (m.type === "failed") stopped("The game could not begin", `${m.why}. If the site has just been put up afresh, loading the page again will mend it.`, "Load it again", reload);
  else if (m.type === "ended") stopped("The game is ended", "", "Begin again", reload);
}

function begin(): void {
  wait("Fetching the game");
  worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "At Your Peril" });
  worker.onmessage = (e: MessageEvent<FromWorker>) => told(e.data);
  worker.onerror = (e) => told({ type: "failed", why: e.message || "Its program could not be fetched" });
  worker.postMessage({ type: "start", root, argv: argsFor(location.search) } satisfies ToWorker);
  // The deck's page is fetched beside it, and finds the game when it is up.
  frame.src = `${root}deck/${deckQuery(location.search)}`;
}
function end(): void { worker?.terminate(); worker = null; up = false; frame.removeAttribute("src"); }

// --- One game at a time -----------------------------------------------------------------------------
const LOCK = "at-your-peril:game";
/** Held for as long as the page is open, or until another takes it. */
const held = (): Promise<void> => new Promise(() => {});
function takeLock(steal: boolean): void {
  if (!navigator.locks) { begin(); return; }
  void navigator.locks.request(LOCK, steal ? { steal: true } : { ifAvailable: true }, async (lock) => {
    if (!lock) { stopped("The game is open already", "It is in another tab or window of this browser. Go on with it there; or play here, and that one will be put away.", "Play here", () => takeLock(true)); return; }
    begin();
    await held();
  }).catch(() => { end(); stopped("The game has been taken up in another tab", "What you did here is kept, and goes on there.", "Play here", () => takeLock(true)); });
}

// --- The papers at the head of the page ----------------------------------------------------------------
const paper = new Paper($<HTMLDialogElement>("#paper"), () => frame.contentWindow?.focus());
$("#saves").onclick = () => void savesPaper(paper, { stop: end, again: reload });
$("#give").onclick = () => void givePaper(paper);

takeLock(false);
