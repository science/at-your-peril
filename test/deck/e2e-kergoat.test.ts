/**
 * M. de Kergoat asks the captain's leave, on paper in the browser (docs/design/the-wounded-first.md, "The captain's leave"): the whole of what he says can be read with both answers under it, as the running clock
 * brings him up the side; a click answers him and puts the paper away; and what he says to a refusal comes up as a paper of its own. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck e2e-kergoat).
 * `DECK_SHOTS` keeps a picture of each.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sceneHandler } from "../../src/cli/scene-server.ts";
import { tick, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { AS_YOU_SEND, leaveWanted, SOUND_OR_NONE } from "../../src/orders/kergoat-leave.ts";
import type { World } from "../../src/orders/world.ts";
import { resume } from "../../src/time/controller.ts";
import { at, four, inPool, say } from "../support/pool.ts";
import { deckBrowser, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

const flat = (s: string) => s.replace(/\s+/g, " ").trim();

describe.skipIf(!RUN)("M. de Kergoat at the gangway, on the page", () => {
  let browser: Browser, page: Page, server: VizServer, s: Session, w: World;
  const errors: string[] = [];
  /** The paper as it lies: its heading, what it says, its buttons, whether the whole of them is on the page, and how much of the words is out of sight below (px). */
  const paper = () => page.evaluate(() => {
    const p = document.querySelector("#paper") as HTMLElement, t = p.querySelector(".text"), b = p.getBoundingClientRect();
    const on = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= b.top && r.bottom <= Math.min(b.bottom, innerHeight) && r.left >= 0 && r.right <= innerWidth; };
    return { hidden: p.hidden, head: p.querySelector("h3")?.textContent ?? "", text: t?.textContent ?? "", below: t ? t.scrollHeight - t.clientHeight : 0, picture: !!p.querySelector(".picture:not([hidden])"),
      buttons: [...p.querySelectorAll(".foot button")].map((x) => ({ words: x.textContent!, on: on(x) })) };
  });
  const comesUp = (words: string) => page.waitForFunction((x) => { const p = document.querySelector("#paper") as HTMLElement; const i = p.querySelector(".picture") as HTMLImageElement | null; return !p.hidden && (!i || i.complete) && p.textContent!.includes(x); }, words, { timeout: 60_000 });
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`), timeout: 90_000 }); } };
  const press = (words: string) => page.click(`#paper .foot button:has-text("${words}")`, { timeout: 90_000 });
  const answers = [AS_YOU_SEND, SOUND_OR_NONE].map((x) => ({ words: `"${x}."`, on: true }));

  beforeAll(async () => {
    ({ s, w } = inPool(at(16, 30)));
    Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    say(s, "send the jolly boat for the soldiers");
    for (let i = 0; i < 300 && soldiersOf(w)!.ferried?.jolly?.stage !== "out"; i++) say(s, "wait 0.5");
    expect(soldiersOf(w)!.ferried?.jolly?.stage).toBe("out");
    server = await startVizServer(s, { port: 0, deckDir: PAGE, liveHz: 10, scene: sceneHandler({ dir: join(import.meta.dirname, "../../tools/scene/dist"), at: () => null, say: async () => {} }) });
    browser = await deckBrowser();
    page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0; }, undefined, { timeout: 60_000 });
  }, 180_000);
  afterAll(async () => { await browser?.close(); await server?.close(); });

  it("comes up as the clock runs, the whole of it to be read, with the two answers under it", async () => {
    s.clock.autoPause = "normal";
    for (let i = 0; i < 6000 && !leaveWanted(w); i++) { if (s.clock.paused) resume(s.clock); server.log(tick(s, 0.25)); } // as the terminal's loop does
    expect(leaveWanted(w)).toBe(true);
    await comesUp("Have I your leave to bring them aboard");
    await shot("kergoat-1-asks");
    const p = await paper();
    expect(await page.textContent("#paper .clock")).toBe(""); // the clock stands for him
    expect(p.head).toBe("M. de Kergoat");
    expect(flat(p.text)).toMatch(/^M\. de Kergoat comes up the side alone.*the hurt first\?"$/);
    expect(p.buttons.slice(0, 2)).toEqual(answers);
    expect(p.below).toBeLessThanOrEqual(1);
    // On a taller page there is room for the picture of him too.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForFunction(() => !!document.querySelector("#paper .picture:not([hidden])"), undefined, { timeout: 60_000 });
    await shot("kergoat-1-asks-900");
    const tall = await paper();
    expect(tall.buttons.slice(0, 2)).toEqual(answers); expect(tall.below).toBeLessThanOrEqual(1);
  }, 240_000);
  it("refused, he disputes it on a paper of its own, with the two answers again", async () => {
    await press(SOUND_OR_NONE);
    await comesUp("I ask you again");
    await shot("kergoat-2-disputes");
    const p = await paper();
    expect(flat(p.text)).toMatch(/^M\. de Kergoat looks down at the boat.*aboard\?"$/); expect(p.text).not.toMatch(/comes up the side alone/);
    expect(p.buttons.slice(0, 2)).toEqual(answers); expect(p.buttons.map((b) => b.words)).not.toContain("Back");
    expect(p.below).toBeLessThanOrEqual(1);
  }, 240_000);
  it("answered, the paper is put away, and he thanks the captain among the officers' words", async () => {
    await press(AS_YOU_SEND);
    await page.waitForFunction(() => /takes off his hat/.test(document.querySelector("#words")!.textContent!), undefined, { timeout: 60_000 });
    await shot("kergoat-3-answered");
    expect((await paper()).hidden).toBe(true);
    expect(leaveWanted(w)).toBe(false);
    expect(errors).toEqual([]);
  }, 240_000);
});
