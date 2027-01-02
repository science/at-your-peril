/**
 * The officers' council held on the chart (docs/design/the-council.md, "On the chart"; T321), played in the browser as he plays it, a click to a line: the glass lies on what is spoken of and the man who speaks is in the corner; what he said is pencilled when it
 * has been heard, and not before; a place pressed is asked about; and the rose and its wind are to be seen. Skipped unless DECK_E2E=1 (./scripts/test.sh deck e2e-council-chart). DECK_SHOTS=<folder> saves pictures.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { eveningServer } from "../../src/cli/evening.ts";
import type { Drawn } from "../../src/exercise/lightbox.ts";
import { faceOf } from "../../tools/scene/src/lightbox/faces.ts";
import { written } from "../../tools/scene/src/lightbox/on-chart.ts";
import { launchBrowser } from "../support/browser.ts";
import { RUN, SHOTS, type Browser, type Page } from "./e2e-support.ts";

interface Box { x0: number; y0: number; x1: number; y1: number }
type Px = { px: number; py: number };
interface Stood { up: boolean; glass: (Px & { on: { place?: string; spot?: string } | null }) | null; r: number; spots: Record<string, Px>; numbers: Record<string, Px>; who: string | null; lines: Record<string, { id: string; words: string }[]>; owed: number; rose: Box; face: Box; blocks: Record<string, Box>; moving: boolean; asks: string[]; lit: string[]; reads: string | null }
interface Scene { bay: { state: Stood }; frame: { answer?: Drawn; lines: Drawn[]; says: { act: string; words: string }[]; end?: string }; play: { at: string } }
const look = () => { const s = (window as unknown as { scene: Scene }).scene; return { bay: s.bay.state, frame: s.frame, told: [...document.querySelectorAll("#lines p:not(.mine)")].length, mine: [...document.querySelectorAll("#lines .mine")].map((e) => e.textContent!), choices: document.querySelectorAll("#choices button.pick").length, on: !(document.querySelector("#on") as HTMLElement).hidden }; };
type Look = ReturnType<typeof look>;
const pencilled = (l: Look) => Object.values(l.bay.lines).flat().map((n) => n.words);

describe.skipIf(!RUN)("the council on the chart", () => {
  const server = eveningServer(undefined, null), errors: string[] = []; let browser: Browser, base = "";
  beforeAll(async () => { await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok)); base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`; browser = (await launchBrowser()) as unknown as Browser; }, 60_000);
  afterAll(async () => { await browser?.close(); server.close(); });
  /** The pages of the test in hand: one left open goes on drawing, and takes the processor from the next. */
  const pages: Page[] = []; afterEach(async () => { for (const p of pages.splice(0)) await (p as Page & { close(): Promise<void> }).close(); });
  const open = async (morning: string, more = ""): Promise<Page> => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); pages.push(page); page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${base}scene.html?book=breakfast&morning=${morning}${more}`); await page.waitForSelector("#begin:not([disabled])", { timeout: 30_000 }); await page.click("#begin"); return page;
  };
  const shot = async (page: Page, name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };
  const until = async (page: Page, ok: (l: Look) => boolean, what: string): Promise<Look> => { for (let i = 0; i < 400; i++) { const l = await page.evaluate(look); if (ok(l)) return l; await page.waitForTimeout(25); } throw new Error(`never came: ${what}\n${JSON.stringify(await page.evaluate(look)).slice(0, 1500)}`); };
  const near = (a: Px, b: Px) => Math.hypot(a.px - b.px, a.py - b.py);
  /** Who has been seen to speak with the glass on the place he spoke of. */
  const spoke = new Set<string>();
  /** How many notes were looked for before they were heard, and were not there. */
  let later = 0;

  /** One moment of it told, a click to a line: each is looked at as it stands there to be read, and its notes looked for before he goes on and after. */
  async function heard(page: Page, from: number, tellsAnswer = true): Promise<Look> {
    const before = pencilled(await page.evaluate(look)), first = await until(page, (l) => l.told > from, "the first line"), { answer, lines } = first.frame, all: Drawn[] = [...(answer && tellsAnswer ? [answer] : []), ...lines];
    for (const [i, l] of all.entries()) {
      const now = await until(page, (s) => s.told === from + i + 1 && !s.bay.moving, l.words), last = i === all.length - 1; if (first.frame.end && !now.bay.up) { if (!last) await page.click("#room"); continue; }
      if (l.by || l.on) {
        expect(now.bay.up, l.words).toBe(true); expect(now.bay.glass!.on, l.words).toEqual(l.on ?? null); 
        if (l.on) { const at = (l.on.spot && now.bay.spots[l.on.spot]) || now.bay.numbers[l.on.place!]!; expect(at, l.words).toBeDefined(); expect(near(now.bay.glass!, at), l.words).toBeLessThan(now.bay.r); if (l.by) spoke.add(l.by); }
        expect(now.bay.reads, l.words).toBeNull();
        if (l.by) expect(now.bay.who, l.words).toBe(faceOf(l.shows)?.name ?? null);
      }
      // What he says is not on the paper while he says it, unless it was there before; and it is there when it has been heard.
      const notes = Object.values(written(l.jots ?? [])).flat().map((n) => n.words); if (!last) for (const n of notes) if (!before.includes(n)) { expect(pencilled(now), l.words).not.toContain(n); later++; }
      if (!last) await page.click("#room"); if (notes.length) { const then = await until(page, (s) => notes.every((n) => pencilled(s).includes(n)), `the notes of: ${l.words}`); before.push(...pencilled(then)); }
    }
    return until(page, (l) => l.choices > 0 || l.on, "something to choose");
  }

  it("opens on the painting of the table, and has the chart in its place when they begin to speak of the bay", async () => {
    const page = await open("first"); const l = await until(page, (s) => s.told === 1, "the first line"); expect(l.bay.up).toBe(!!(l.frame.lines[0]!.by || l.frame.lines[0]!.on)); await page.waitForTimeout(1600); await shot(page, "0-opens"); const end = await heard(page, 0); expect(end.bay.up).toBe(true); await shot(page, "1-the-table");
    // The rose lies at the lower right, clear of the face and on the sheet, with its wind under it; both are drawn there.
    const { rose, face } = end.bay; expect(rose.y0).toBeGreaterThan(face.y1); expect(face.x0).toBeGreaterThan(400);
    const ink = await page.evaluate((b) => { const c = document.querySelector<HTMLCanvasElement>("#bay .sheet")!, g = c.getContext("2d")!, dark = (x0: number, y0: number, x1: number, y1: number) => { const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i]! < 110) n++; return n; }; return { rose: dark(b.x0, b.y0, b.x1, b.y1 - 22), wind: dark(b.x0, b.y1 - 18, b.x1, b.y1 + 4) }; }, rose);
    expect(ink.rose).toBeGreaterThan(200); expect(ink.wind).toBeGreaterThan(40);
  }, 120_000);

  it("a whole council: the glass where each of them speaks of, his face with him, and his notes when he has been heard", async () => {
    const page = await open("first"); let l = await heard(page, 0);
    // A place in the list lights its number; and the place itself, pressed, is asked about.
    const r = await page.evaluate(() => { const b = document.querySelector("#choices button.pick")!.getBoundingClientRect(); return { x: b.left + 40, y: b.top + 10 }; }); await page.mouse.move(r.x, r.y); await until(page, (s) => s.bay.lit.includes("brehat"), "Bréhat lit");
    expect(l.bay.asks).toContain("erquy"); const at = l.bay.numbers.erquy!; await page.mouse.move(at.px + 14, at.py + 14); await page.waitForTimeout(450); let from = l.told; await page.mouse.click(at.px + 14, at.py + 14);
    l = await until(page, (s) => s.mine.length > 0, "the question"); expect(l.mine.at(-1)).toContain("Erquy"); await until(page, (s) => s.told > from, "an answer"); expect((await page.evaluate(look)).bay.glass!.on!.place).toBe("erquy"); l = await heard(page, from); await shot(page, "2-erquy-pressed");
    const say = async (act: string) => { await page.waitForTimeout(450); const n = (await page.evaluate(look)).frame.says.findIndex((s) => s.act === act) + 1; expect(n, `${act} among ${l.frame.says.map((s) => s.act).join(" ")}`).toBeGreaterThan(0); from = l.told; await page.keyboard.press(String(n)); await until(page, (s) => s.told > from, act); l = await heard(page, from); };
    for (const p of ["brehat", "saint-quay"]) { await say("bay"); await say(`ask-${p}`); await shot(page, `3-${p}`); }
    await say("advise"); await shot(page, "4-what-they-would-do"); await say("against"); await shot(page, "5-against");
    // A place that is not asked about now is read there, in full.
    { const b = l.bay.numbers.brehat!; await page.mouse.move(b.px + 14, b.py + 14); await until(page, (s) => s.bay.reads === "brehat", "the notes in full"); expect(await page.textContent("#bay .notes-slip")).toMatch(/Rocks for a league round it/);
      const clear = await page.evaluate(() => { const s = document.querySelector("#bay .notes-slip")!.getBoundingClientRect(), f = document.querySelector("#bay .face")!.getBoundingClientRect(); return s.right <= f.left + 1 || s.top >= f.bottom - 1; }); expect(clear).toBe(true); await shot(page, "6-read-in-full"); await page.mouse.move(1100, 300); await until(page, (s) => s.bay.reads === null, "the slip put by"); }
    expect(pencilled(l).length).toBeGreaterThan(7);
    await say("take-1"); expect(l.frame.end).toBeDefined(); expect(l.bay.up).toBe(false); await page.waitForTimeout(2600); await shot(page, "7-settled"); expect([...spoke].sort()).toEqual(expect.arrayContaining(["Mr Ashby", "Mr Lisle", "Mr Penhallow", "Renouf"])); expect(later).toBeGreaterThan(6);
  }, 300_000);

  it("the surgeon is heard of the hurt with the glass laid aside", async () => {
    const page = await open("wounded"); let aside = 0, from = 0;
    for (let n = 0; n < 40; n++) { const l = await page.evaluate(look); if (l.choices) break; if (l.told > from) { from = l.told; const now = l.frame.lines[l.told - 1]!; if (now.by === "Mr Rennie" && !now.on) { aside++; expect(l.bay.glass!.on).toBeNull(); expect(l.bay.who).toMatch(/rennie/); await page.waitForTimeout(1500); await shot(page, "8-the-surgeon"); } } await page.click("#room"); await page.waitForTimeout(120); }
    expect(aside).toBeGreaterThan(0); expect(errors).toEqual([]);
  }, 120_000);

  it("with the men sketched: each on his own scrap, which stays while his mood changes, and the next man's laid where it was", async () => {
    const page = await open("first", "&quick&sketches"); await until(page, (l) => l.choices > 0, "what he may say");
    const show = async (name: string) => { await page.evaluate((n) => (window as unknown as { scene: { bay: { speaks(l: object): void } } }).scene.bay.speaks({ words: "", by: "x", shows: [n] }), name); await page.waitForTimeout(900); };
    const scraps = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("#bay .scrap")].map((e) => { const c = e.querySelector("canvas")!, d = c.getContext("2d")!.getImageData(c.width / 2, c.height / 2, 1, 1).data; e.dataset.seen ??= String(Math.random()); return { man: e.dataset.man, seen: e.dataset.seen, turned: getComputedStyle(e).transform, paper: [...d], imgs: [...e.querySelectorAll("img")].map((m) => m.src.split("/").pop()) }; }));
    await show("breakfast-lisle-eager"); const a = await scraps(); expect(a).toHaveLength(1); expect(a[0]!.man).toBe("lisle"); expect(a[0]!.imgs).toEqual(["sketch-lisle-eager.webp"]); expect(a[0]!.paper[3]).toBe(255); expect(a[0]!.turned).not.toBe("none"); expect(await page.evaluate(() => document.querySelector<HTMLImageElement>("#bay .scrap img")!.naturalWidth)).toBeGreaterThan(400); await shot(page, "9-a-sketch");
    await show("breakfast-lisle-telling"); const b = await scraps(); expect(b).toHaveLength(1); expect(b[0]!.seen).toBe(a[0]!.seen); expect(b[0]!.imgs).toEqual(["sketch-lisle-telling.webp"]);
    await show("breakfast-penhallow-dividers"); const c = await scraps(); expect(c).toHaveLength(1); expect(c[0]!.man).toBe("penhallow"); expect(c[0]!.seen).not.toBe(a[0]!.seen); expect(c[0]!.turned).not.toBe(a[0]!.turned);
    expect(errors).toEqual([]);
  }, 120_000);
});
