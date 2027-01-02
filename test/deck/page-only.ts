/**
 * The game played on the pages alone (docs/design/all-on-the-page.md, P7): the program started on a career's save, one page opened at the deck's address, and nothing ever
 * written to the program's own input. All that the pages are sent and show is kept, so that what the terminal was told and no page was can be found (`unsent`).
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { careerStore, type CareerStore } from "../../src/cli/saves.ts";
import type { Career } from "../../src/exercise/career.ts";
import { deckBrowser, SHOTS, type Page } from "./e2e-support.ts";

/** What this uses of Playwright's page beside the rest. */
interface Heard {
  on(ev: "websocket", fn: (ws: { on(ev: "framereceived", fn: (f: { payload: string | Buffer }) => void): void }) => void): void;
  exposeFunction(name: string, fn: (text: string) => void): Promise<void>;
  addInitScript(fn: () => void): Promise<void>;
}

/** Said at the terminal of the program itself, and not of the game: the addresses of the pages, the echo of a line that a page sent, and that the program was begun and is ended. */
const OF_THE_PROGRAM = [/^(Play|God view \(the truth\)|The deck in the older view[^:]*): http/, /\(from (the|a) [^)]*\)$/, /^\(In paintings, and played there or here:/, /^\(The chart itself, to choose from there or here:/, /^At Your Peril: a ship that sails\.$/, /^Orders:/,
  // How a number or a page of his papers is asked for by typing: the page has buttons.
  /^\(Choose [\d to]+; papers to read your papers\./, /^\(Carry on where you were\.\)$/, /^\((Choose [\d to]+|1 to go on)(\.|; leave to break it off\.)\)$/, /^\(A place, by its number or its name,/, /^\(Type .*'s plan, to see it laid off;/,
  /^\(Settled: .* Type go for that, or chart for the chart of$/, /^the bay: any other day's work may still be chosen\.\)$/,
  // The heading of a scene, whose name is on its card, and of a morning, whose date is over the chart; and the chart itself, which is drawn.
  /^[^a-z]+ {2}\([^)]*179\d\)$/, /^THE MORNING OF [^a-z]+ {2}\(day \d of \d(; the \w+ of \w+ choices)?\)$/, /^The chart of the bay is on the table\./,
  // A page older than its source, built as the game begins.
  /^Building the .* page, /];
const PROMPT = /^(?:(?:level|captain(?: \([^)]*\))?(?: ⚑)?)?> )+/;
/** The words alone, however they are broken into lines or set about with marks. */
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export interface PageGame {
  page: Page;
  base: string;
  store: CareerStore;
  errors: string[];
  /** All that has been printed at the terminal. */
  printed(): string;
  /** The lines printed at the terminal that no page was sent or showed, once those on their way have come. */
  unsent(): Promise<string[]>;
  /** At this address, or one that begins with it. */
  at(path: string): Promise<unknown>;
  path(): Promise<string>;
  shot(name: string): Promise<void>;
  /** What there is to press just now, wherever he is. */
  offered(): Promise<Offered>;
  /** Pressed as a player who takes the first thing offered him would, from page to page, until `there` is true of what is before him: with nothing to press for two minutes, it fails. A picture at each new thing. */
  pressOn(there: (o: Offered) => boolean, most?: number): Promise<Offered>;
  /** Typed in the page's order line; what was said after it, once something has been. */
  type(line: string): Promise<string[]>;
  /** At sea, as a captain who knows nothing of it (scripts/plain-captain.ts), by what the page tells him: he answers what is asked with the first button under Alerts, asks what he should do, does it, and waits; until a paper is laid before him that ends it. */
  doAsTold(most?: number): Promise<Offered>;
  end(): Promise<void>;
}
export interface Offered {
  path: string;
  /** What the thing before him is called: a paper's title, the scene's, or nothing. */
  title: string;
  /** The first words under it, or in a scene what has been told since he last spoke, to know one page of a scene from the next. */
  words: string;
  /** What may be chosen, and the button that goes on. */
  choices: string[];
  on: string;
}

const LONG = { timeout: 240_000 };

/** Read in the page: what may be pressed on the paper, in a scene, or in the letter's room and the inn's. */
const offer = (): Offered => {
  const q = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !(e as HTMLButtonElement).disabled), text = (e: Element | null | undefined) => (e?.textContent ?? "").replace(/\s+/g, " ").trim();
  const deck = location.pathname.startsWith("/deck/"), box = deck ? "#paper" : "body", begin = q("#begin")[0];
  return {
    path: location.pathname + location.search, title: text(deck ? q("#paper h3")[0] : document.querySelector("h1")), words: text(deck ? document.querySelector("#paper .text") : { textContent: [...document.querySelectorAll("#lines > :not(.past)")].map((e) => e.textContent).join(" ") } as Element).slice(0, 4000),
    choices: q(deck ? `${box} .choice` : "#choices button").map(text), on: begin ? text(begin) : deck ? q("#paper .foot button:not(.back):not(.close)").map(text).filter((t) => !/^(Your papers|The chart itself|In paintings|Stop the clock)$/.test(t))[0] ?? "" : text(q("#on")[0]),
  };
};

/** In a scene, whatever may be pressed and does not stand wholly in the window. */
const outOfSight = (): string[] => (location.pathname.startsWith("/scene/") ? [...document.querySelectorAll<HTMLElement>("#choices button, #on")] : [])
  .filter((e) => e.checkVisibility() && (e.getBoundingClientRect().bottom > innerHeight || e.getBoundingClientRect().top < 0)).map((e) => e.textContent!);

/** The career played on from where it stands, as at the terminal and with the first thing offered him, to the step named. */
export function careerAt(from: Career, step: Career["path"][number]): Career {
  let c = structuredClone(from);
  const { flow } = openCareer({ where: "(memory)", load: () => c, save: (x) => { c = structuredClone(x); } });
  for (let i = 0; i < 200 && c.path[0] !== step; i++) if (/^\(Choose/.test(flowLine(flow, "1").lines[0] ?? "")) flowLine(flow, "");
  if (c.path[0] !== step) throw new Error(`the career did not come to ${step}: ${c.path.join(", ")}`);
  return c;
}

/** `view`: the deck's, as it is asked for in the address. `shots`: the folder under DECK_SHOTS for its pictures. `start`: what is started in place of the career, with its options. */
export async function onThePageAlone(career: Career | null, o: { shots: string; seed?: number; view?: string; start?: string[] }): Promise<PageGame> {
  const saves = mkdtempSync(join(tmpdir(), "deck-alone-")), store = careerStore("hale", saves);
  if (career) store.save(career);
  let said = "", heard = "";
  const game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), ...(o.start ?? ["career"]), "--seed", `${o.seed ?? 1}`, "--viz", "0", "--save", "hale", "--offline", "--no-journal"], { env: { ...process.env, AYP_SAVES: saves } });
  game.stdout.on("data", (b: Buffer) => { said += b.toString(); });
  game.stderr.on("data", (b: Buffer) => { said += b.toString(); });
  for (let i = 0; i < 1800 && !/Play: \S+\/deck\//.test(said); i++) await new Promise((ok) => setTimeout(ok, 100));
  const base = /Play: (\S+)\/deck\//.exec(said)?.[1];
  if (!base) { game.kill(); throw new Error(`the game gave no address:\n${said}`); }
  const browser = await deckBrowser(), page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }), errors: string[] = [], also = page as unknown as Heard;
  page.on("pageerror", (e) => errors.push(String(e)));
  also.on("websocket", (ws) => ws.on("framereceived", ({ payload }) => {
    const m = JSON.parse(payload.toString()) as { type: string; lines?: string[] };
    if (m.type === "log") heard += ` ${words(m.lines!.join(" "))}`;
  }));
  // The pages of the scenes are sent where the scene stands, and find the words in the book: so what they show is read from them.
  await also.exposeFunction("__shown", (text) => { heard += ` ${words(text)}`; });
  await also.addInitScript(() => {
    if (!location.pathname.startsWith("/scene/")) return;
    let was = "";
    // At each change, and not now and then: a button pressed at once takes the page away within a tenth of a second.
    const look = () => {
      if (!document.body) return;
      // A space between one element's words and the next's, which stand apart on the page.
      const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), all: string[] = [];
      while (texts.nextNode()) all.push(texts.currentNode.textContent!);
      const now = all.join(" ");
      if (now !== was) { was = now; (window as unknown as { __shown(t: string): void }).__shown(now); }
    };
    new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true });
  });
  // With no graphics card a frame of the deck may take seconds, and whatever is asked of the page waits for it: while he plays, one is drawn now and then.
  await also.addInitScript(() => {
    const w = window as unknown as { __seldom?: boolean }, draw = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (then) => (w.__seldom ? window.setTimeout(() => draw(then), 4000) : draw(then));
  });
  const seldom = (on: boolean) => page.evaluate((x) => { (window as unknown as { __seldom?: boolean }).__seldom = x; }, on).catch(() => undefined);
  await page.goto(`${base}/deck/${o.view ?? "?view=old"}`, LONG);
  const path = () => page.evaluate(() => location.pathname + location.search);
  const shot = async (name: string) => { if (SHOTS) { const dir = join(SHOTS, o.shots); mkdirSync(dir, { recursive: true }); await page.waitForTimeout(1500); await page.screenshot({ path: join(dir, `${name}.png`), timeout: 240_000 }); } };
  /** Whether a page had this line: whole, or, where a page sets it out in its own way, each sentence of it. */
  const told = (l: string) => heard.includes(words(l)) || l.split(/[.:,] /).every((part) => heard.includes(words(part)));
  // A page that is being left has nothing to say of itself.
  const offered = () => page.evaluate(offer).catch(() => ({ path: "", title: "", words: "", choices: [], on: "" }));
  let pictures = 0;
  const pressOn = async (there: (o: Offered) => boolean, most = 150): Promise<Offered> => {
    let was = "", still = Date.now();
    for (let i = 0; i < most;) {
      const o = await offered();
      if (o.path && there(o)) return o;
      // The inn's room is a slow one where there is no graphics card: its moves are hurried, which changes nothing else in it.
      if (/^\/scene\/index\.html/.test(o.path) && !/quick/.test(o.path)) { await page.goto(`${base}${o.path}&quick`, LONG); continue; }
      const now = JSON.stringify(o);
      if ((o.choices.length || o.on) && now !== was) {
        const hidden = await page.evaluate(outOfSight).catch(() => []);
        if (hidden.length) throw new Error(`Out of sight on the page: ${hidden.join("; ")}`);
        await shot(`${String(++pictures).padStart(2, "0")}-${(o.title || "scene").toLowerCase().replace(/[^a-z]+/g, "-").slice(0, 30)}`);
        const deck = o.path.startsWith("/deck/");
        await page.evaluate(([d, n]) => {
          const all = [...document.querySelectorAll<HTMLElement>(d ? "#paper .choice" : "#choices button")].filter((e) => e.checkVisibility());
          const begin = document.querySelector<HTMLButtonElement>("#begin");
          // Pressed once, it is still there as its card fades, and the first choice may be under it already.
          if (begin && !begin.disabled && begin.checkVisibility({ opacityProperty: true, visibilityProperty: true })) begin.click();
          else if (n) all[0]!.click();
          else (d ? [...document.querySelectorAll<HTMLElement>("#paper .foot button:not(.back):not(.close)")].filter((e) => !/^(Your papers|The chart itself|In paintings|Stop the clock)$/.test(e.textContent!.trim()))[0]! : document.querySelector<HTMLElement>("#on")!).click();
        }, [deck, o.choices.length] as const).catch(() => undefined);
        was = now; still = Date.now(); i++;
      } else if (Date.now() - still > 120_000) throw new Error(`Nothing more to press: ${now}\nPrinted last:\n${said.slice(-1500)}`);
      else if (/^\/scene\/scene\.html/.test(o.path)) await page.evaluate(() => document.querySelector<HTMLElement>("#room")!.click()).catch(() => undefined);
      await page.waitForTimeout(250);
    }
    throw new Error(`still not there after ${most} things pressed: ${JSON.stringify(await offered())}`);
  };
  /** The last line there is, marked, and what has come after it: the page drops its oldest lines past five hundred, so that they cannot be counted (a long evening, 2026-12-28). */
  const mark = () => page.evaluate(() => { for (const p of document.querySelectorAll("#words p[data-mark]")) p.removeAttribute("data-mark"); document.querySelector("#words p:last-of-type")?.setAttribute("data-mark", ""); });
  const since = () => page.evaluate(() => { const all = [...document.querySelectorAll("#words p")], at = all.findIndex((p) => p.hasAttribute("data-mark")); return all.slice(at + 1).map((p) => p.textContent!); });
  /** Whatever sends a line: done when it has been said back, and something after it. */
  const answered = async (send: () => Promise<unknown>, marked = false): Promise<string[]> => {
    if (!marked) await mark();
    await send();
    for (let i = 0; i < 1200; i++) {
      const all = await since().catch(() => []), at = all.map((l, k) => (l.startsWith("> ") ? k : -1)).filter((k) => k >= 0);
      const o = await offered();
      if (o.on || o.choices.length || (at.length && at.at(-1)! < all.length - 1)) return all.slice((at.at(-1) ?? 0) + 1);
      await page.waitForTimeout(100);
    }
    throw new Error("nothing was answered");
  };
  const type = (line: string) => answered(async () => { await page.fill("#cmd-input", line); await page.press("#cmd-input", "Enter"); });
  /** What is asked of him, with the answers under it, as the Alerts tab has it. */
  const asked = () => page.evaluate(() => { const a = document.querySelector("#alerts .alert.question"); return a ? { text: a.querySelector("p")!.textContent!, answers: [...a.querySelectorAll("button")].map((b) => b.textContent!) } : null; });
  const doAsTold = async (most = 400): Promise<Offered> => { await seldom(true); try { return await playedOut(most); } finally { await seldom(false); await page.waitForTimeout(5000); } };
  const playedOut = async (most: number): Promise<Offered> => {
    let last = "";
    await page.click('#log-tabs button[data-filter="alerts"]');
    for (let i = 0; i < most; i++) {
      const o = await offered();
      // M. de Kergoat asks his leave on a paper of his own (T307): he has it.
      if (o.title === "M. de Kergoat") { await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>("#paper .foot button")].find((b) => /as you see fit/.test(b.textContent!))?.click()); await page.waitForTimeout(500); continue; }
      if (o.on || o.choices.length) return o;
      const q = await asked();
      if (q) {
        if (!q.answers.length) throw new Error(`asked, with no button to answer: ${q.text}`);
        // The one question whose right answer is no: "shall we risk it, or come back tomorrow?".
        if (/risk it, or/.test(q.text)) { await type("come back tomorrow"); continue; }
        // Pressed as it is seen: a question may settle itself between the look and the press, and then he looks again.
        await mark(); const press = () => page.evaluate((text) => {
          const a = document.querySelector("#alerts .alert.question"), b = a?.querySelector("p")!.textContent === text ? a.querySelector<HTMLButtonElement>("button:not(.long)") ?? a.querySelector("button") : null;
          b?.click();
          return !!b;
        }, q.text);
        if (await press()) await answered(async () => undefined, true);
        else await page.waitForTimeout(250);
        continue;
      }
      const told = [...(await type("what do I do now?")).join("\n").matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!).filter((x) => !/^orders|1st Lieut|Master/.test(x))[0]?.split("; then ")[0]!.split(";")[0]!.trim();
      if (told && told !== last && told !== "next") { last = told; await type(told); } else last = "";
      const then = await offered();
      if (!then.on && !then.choices.length && !(await asked())) await type("next 20");
    }
    throw new Error(`the night did not end:\n${said.slice(-1500)}`);
  };
  return {
    page, base, store, errors, path, offered, pressOn, shot,
    type, doAsTold,
    printed: () => said,
    unsent: async () => {
      const left = () => said.split("\n").map((l) => l.replace(/\r|\x1b\[K/g, "").replace(PROMPT, "").replace(/^\s*\d+\. /, "").trim()).filter((l) => words(l) && !OF_THE_PROGRAM.some((r) => r.test(l)) && !told(l));
      // What was printed last has a moment to come, and then a page that is slow to show it has half a minute.
      await page.waitForTimeout(1500);
      for (const by = Date.now() + 30_000; left().length && Date.now() < by;) await page.waitForTimeout(250);
      return left();
    },
    at: (p) => page.waitForFunction((x) => (location.pathname + location.search).startsWith(x), p, LONG),
    end: async () => { await browser.close(); if (game.exitCode === null) game.kill(); },
  };
}
