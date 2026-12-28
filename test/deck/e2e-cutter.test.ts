/**
 * The cutter in the surf played from its page alone (docs/design/all-on-the-page.md, P6; the-cutter-game.md): a night of the low swell from the title to the
 * reckoning, half of the orders by the keys and half by the buttons on the screen, each given on what the page has just said. The page's clock is moved on by the
 * test, and nothing is drawn but the pictures (DECK_SHOTS=<folder>), so four minutes take seconds. Skipped unless DECK_E2E=1 (./scripts/test.sh deck e2e-cutter).
 */
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { build, preview, type PreviewServer } from "vite";
import type { Run } from "../../src/exercise/cutter/run.ts";
import { deckPage, RUN, SHOTS, type Browser, type Page } from "./e2e-support.ts";
import { launchBrowser } from "../support/browser.ts";

const CONFIG = join(import.meta.dirname, "../../tools/cutter/vite.config.ts");
/** What is read off the page. `eye`: how far she is off the line of the lights (m), and how her bow points (rad), which he judges by the picture. */
interface Seen { aim: string; words: string; stands: string; card: string; paused: string; choice: string; orders: string[]; eye: { off: number; head: number } }
type Win = { cutter: { run: Run | null }; __on(s: number): void; __blind: boolean };

describe.skipIf(!RUN)("the cutter in the surf, played from her page alone", () => {
  const errors: string[] = [], dist = RUN ? mkdtempSync(join(tmpdir(), "ayp-cutter-")) : "";
  let server: PreviewServer, browser: Browser, page: Page, said = "";
  const look = (): Promise<Seen> => page.evaluate(() => {
    const of = (id: string): string => { const el = document.getElementById(id)!; return getComputedStyle(el).display === "none" ? "" : (el as HTMLElement).innerText.replace(/\s+/g, " ").trim(); };
    const b = (window as unknown as Win).cutter.run?.boat;
    return { aim: of("aim"), words: of("words"), stands: of("stands"), card: of("card"), paused: of("pause"), choice: of("choice"), orders: [...document.querySelectorAll("#orders button.on, #orders button.soon")].map((x) => x.textContent!), eye: { off: b?.y ?? 0, head: b?.heading ?? 0 } };
  });
  /** On by so many seconds of the page's clock, and what is on it then. */
  const on = async (s: number): Promise<Seen> => { await page.evaluate((n) => (window as unknown as Win).__on(n), s); const seen = await look(); if (seen.words && !said.endsWith(seen.words)) said += `\n${seen.words}`; return seen; };
  const shot = async (name: string): Promise<void> => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await page.evaluate(() => { const w = window as unknown as Win; w.__blind = false; w.__on(0.05); });
    await page.screenshot({ path: join(SHOTS, `cutter-${name}.png`) });
    await page.evaluate(() => { (window as unknown as Win).__blind = true; });
  };
  /** An order on the screen whose words these are, pressed with the mouse. */
  const press = async (words: RegExp): Promise<void> => {
    const at = await page.evaluate((re) => { const b = [...document.querySelectorAll("button")].find((x) => x.offsetParent !== null && new RegExp(re).test(x.textContent!)); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, words.source);
    expect(at, `a button "${words.source}" on the page`).not.toBeNull();
    await page.mouse.click(at!.x, at!.y);
  };
  let held = "";
  /** The helm put over by a key held down, or let go. */
  const helm = async (key: "a" | "d" | ""): Promise<void> => { if (key === held) return; if (held) await page.keyboard.up(held); if (key) await page.keyboard.down(key); held = key; };
  const steer = (seen: Seen, to: number): Promise<void> => { const e = Math.atan2(Math.sin(to - seen.eye.head), Math.cos(to - seen.eye.head)); return helm(e > 0.06 ? "d" : e < -0.06 ? "a" : ""); };
  /** For the lights, or for the line of the beach: toward it, and a little up against the tide. */
  const forTheLine = (seen: Seen): Promise<void> => steer(seen, -Math.max(-0.4, Math.min(0.4, seen.eye.off * 0.035)) - 0.2);
  const until = async (done: (s: Seen) => boolean, most: number, each: (s: Seen) => Promise<void> = async () => undefined): Promise<Seen> => {
    let seen = await look();
    for (let t = 0; t < most && !done(seen); t += 0.4) { await each(seen); seen = await on(0.4); }
    expect(done(seen), `in ${most} s: ${JSON.stringify(seen)}\n${said.slice(-1500)}`).toBe(true);
    return seen;
  };

  beforeAll(async () => {
    await build({ configFile: CONFIG, logLevel: "error", build: { outDir: dist } });
    server = await preview({ configFile: CONFIG, logLevel: "error", build: { outDir: dist }, preview: { host: "127.0.0.1", port: 0, strictPort: false } });
    browser = await launchBrowser<Browser>(); page = await deckPage(browser, errors);
    await (page as unknown as { addInitScript(f: () => void): Promise<void> }).addInitScript(() => {
      const w = window as unknown as Win & { requestAnimationFrame: unknown }; let clock = 0, waiting: ((t: number) => void)[] = [];
      w.requestAnimationFrame = (f: (t: number) => void) => waiting.push(f); performance.now = () => clock;
      w.__on = (s) => { for (let t = 0; t < s - 1e-6; t += 0.05) { clock += 50; const now = waiting; waiting = []; for (const f of now) f(clock); } };
      w.__blind = true;
      const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => void>;
      for (const name of ["drawElements", "drawArrays"]) { const draw = gl[name]!; gl[name] = function (this: unknown, ...a) { if (!w.__blind) draw.apply(this, a); }; }
      Math.random = () => 2.5 / 99999; // night 3, whichever sea he chooses
    });
    const at = server.httpServer.address() as { port: number };
    await page.goto(`http://127.0.0.1:${at.port}/`);
  }, 120_000);
  afterAll(async () => { await browser?.close(); await server?.close(); if (dist) rmSync(dist, { recursive: true }); });

  it("says who he is, what he is to do, by which keys, and how to be done with it", async () => {
    const { card } = await on(0.2);
    expect(card).toMatch(/You are Mr Lisle.*four passengers on the beach.*bring her off again before the patrol comes back/);
    expect(card).toMatch(/two lights.*outside the break again.*pull back out to sea and take them home/);
    expect(card).toMatch(/W give way.*S oars.*Space back together.*pause/);
    expect(card).toMatch(/close the page/);
    await shot("title");
  }, 60_000);

  it("in by the lights, lying still when the lantern stops, with a pause to read what was said", async () => {
    await press(/A low swell/);
    expect((await on(0.5)).aim).toMatch(/Bring the two lights in one/);
    await shot("lights");
    await page.keyboard.press("p");
    const still = await on(5);
    expect(still.paused).toMatch(/Paused.*two lights in one.*To be landed: the count.*What was said last: Brand There's their two lights/);
    await shot("paused");
    await press(/Go on/);
    let lay = false;
    const seen = await until((s) => /count them/.test(s.words), 200, async (s) => {
      await forTheLine(s);
      const stopped = /has stopped/.test(s.stands), oars = s.orders.join().includes("Oars");
      if (stopped && !oars) { await press(/^OarsS$/); lay = true; }
      if (!stopped && oars) await page.keyboard.press("w");
    });
    expect(lay).toBe(true);
    expect(seen.stands).not.toMatch(/You have been seen/);
  }, 120_000);

  it("outside the break: a hail, and the seas counted till there is nothing behind the last", async () => {
    await helm(""); await page.keyboard.press("s");
    await until((s) => /behind the head/.test(s.stands), 60);
    await press(/hail the friends/);
    await page.keyboard.down("q"); await shot("astern"); await page.keyboard.up("q");
    await until((s) => /I see nothing behind it/.test(s.words), 120, async (s) => {
      await forTheLine(s);
      if (/setting us down/.test(s.words)) await page.keyboard.press(" "); else if (/a long way off/.test(s.words)) await press(/^Give way/); else if (!s.orders.join().includes("Oars")) await page.keyboard.press("s");
    });
  }, 120_000);

  it("in behind it, oars backed for a big one, and she takes the sand", async () => {
    await page.keyboard.press("w");
    const seen = await until((s) => /put the count over/.test(s.aim), 120, async (s) => {
      await forTheLine(s);
      const big = /Big one astern/.test(s.words), backs = s.orders.join().includes("Back");
      if (big && !backs) await page.keyboard.press(" "); else if (!big && !s.orders.join().includes("Give way")) await press(/^Give way/);
    });
    await helm("");
    expect(seen.aim).toMatch(/Put them over one at a time/);
    expect(seen.aim).toMatch(/shove off stern first, with all four still aboard/);
    await shot("ashore");
  }, 120_000);

  it("the four put over, the bag seen to if it goes adrift, and the page tells him how to shove off", async () => {
    const seen = await until((s) => /All four are ashore/.test(s.stands) && !s.choice, 150, async (s) => {
      if (s.choice) await press(/Send Pascoe after it/); else if (/put .* over/.test(s.aim) && !/Sea astern|Big one/.test(s.words)) await press(/put .* over/);
    });
    expect(seen.aim).toMatch(/Turn her bow to seaward \(hold A or D\)/);
    await until((s) => /W shove off/.test(s.aim) && Math.abs(Math.cos(s.eye.head) + 1) < 0.02, 60, (s) => steer(s, Math.PI));
    await helm("");
    await press(/shove off/);
    expect((await on(0.4)).words).toMatch(/Shove off!/);
  }, 120_000);

  it("off through the break, and what came of it read on the page, with the ways on", async () => {
    const seen = await until((s) => s.card !== "", 150, async (s) => { await steer(s, Math.PI); if (!s.orders.join().includes("Pull hard")) await press(/^Pull hard/); });
    await helm("");
    expect(seen.card).toMatch(/^Landed/);
    expect(seen.card).toMatch(/Mr Lisle, to the captain: All four are ashore/);
    expect(seen.card).toMatch(/The same night again.*from outside the break.*Another night.*Another sea/);
    await shot("end");
    await press(/Another sea/);
    expect((await on(0.2)).card).toMatch(/You are Mr Lisle/);
    expect(errors).toEqual([]);
  }, 120_000);
});
