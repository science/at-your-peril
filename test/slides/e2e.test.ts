/** The slideshow's page in Chromium, on its own server. Skipped unless SLIDES_E2E=1; the page must be built first, and its pictures made ready. */
import type { AddressInfo } from "node:net";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { standIn } from "../../tools/slides/stand-in.ts";

describe.skipIf(process.env.SLIDES_E2E !== "1")("the letter by the keys alone", () => {
  let browser: Browser, page: Page, server: ReturnType<typeof standIn>;
  const text = () => page.evaluate(() => (window as any).slides.sheet?.text as string | undefined);
  const matter = () => page.evaluate(() => { const f = (window as any).slides.frame; return { beat: f.beat, choices: f.choices as string[], question: f.question }; });
  const offered = () => page.waitForFunction(() => !(window as any).slides?.busy && !(window as any).slides?.writing && document.querySelector("#mine ol"), undefined, { timeout: 20000 });
  const words = () => page.evaluate(() => document.getElementById("words")!.innerText);
  /** The page forgives a key struck twice: a player who has read what he chose is slower than that. */
  const pause = () => page.waitForTimeout(800);
  const address = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  /** A place in the picture, by its parts, as a place in the window. */
  const at = async (x: number, y: number) => { const b = await page.evaluate(() => (window as any).slides.stage.box()); return [b.x + x * b.w, b.y + y * b.h] as const; };
  beforeAll(async () => {
    server = standIn();
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`${address()}?day=costly&quick`);
    for (const what of ["Begin", "Sit down"]) { await page.getByText(what).waitFor(); await page.keyboard.press("Enter"); }
    await page.getByText("Take up the pen").waitFor();
  }, 60_000);
  afterAll(async () => { await browser?.close(); server?.close(); });

  it("reads him the thing he points at, and not its neighbour, and puts the words away when he points at nothing", async () => {
    const was = await words();
    await page.mouse.click(...await at(0.925, 0.7));
    expect(await words()).toMatch(/colours|ensign/i);
    expect(await words()).not.toBe(was);
    await page.mouse.click(...await at(0.52, 0.83));
    expect(await words()).toBe(was);
  });
  it("takes up the pen at Enter, as it says, when he has been looking at the log", async () => {
    await page.mouse.click(...await at(0.9, 0.9));
    expect(await words()).toMatch(/Take up the pen/);
    await page.keyboard.press("Enter");
    await offered();
  });
  const isOpen = () => page.evaluate(() => (window as any).slides.sheet.open.active as boolean);
  it("puts a wording on the paper by its number, and never the number, however many are struck and whenever", async () => {
    for (const n of [1, 2, 3, 1]) {
      const { choices } = await matter();
      await page.keyboard.press(String(n)); await page.keyboard.press(String(n));
      expect(await text()).toBe(choices[n - 1]);
      await pause(); await page.keyboard.press(String(n));
      expect(await text()).toBe(choices[n - 1]);
      expect(await isOpen()).toBe(false);
      expect(await words()).toMatch(/Let it stand/);
    }
    await page.keyboard.type("99");
    expect(await text()).toBe((await matter()).choices[0]);
    await page.keyboard.press("Escape");
    expect(await text()).toBe("");
  });
  it("opens the paragraph only when he says so, says that it is open, and lets a number choose until he has begun", async () => {
    await page.keyboard.press("Enter");
    expect(await isOpen()).toBe(true);
    expect(await words()).toMatch(/pen is in your hand/);
    await page.keyboard.press("2");
    expect(await text()).toBe((await matter()).choices[1]);
    expect(await isOpen()).toBe(false);
    await page.keyboard.press("Tab");
    expect(await isOpen()).toBe(true);
    expect(await text()).toBe((await matter()).choices[1]);
  });
  it("keeps what he wrote among the wordings, under a number of its own", async () => {
    await page.keyboard.press("Control+a"); await page.keyboard.type("We went straight at her, and it was my doing.");
    await page.keyboard.press("Escape"); await offered();
    expect(await text()).toBe("We went straight at her, and it was my doing.");
    await page.keyboard.press("2"); await pause();
    expect(await text()).toBe((await matter()).choices[1]);
    await page.keyboard.press("4");
    expect(await text()).toBe("We went straight at her, and it was my doing.");
    await page.keyboard.press("Tab"); await page.keyboard.press("End");
    await page.keyboard.type(" All of it."); await page.keyboard.press("Control+z");
    expect(await text()).toBe("We went straight at her, and it was my doing. All of");
  });
  const LONG = "and she would not strike though we lay so near her that the wads came aboard ".repeat(20);
  it("never stops him in the middle of a sentence, and when it is more than can be sent has Mr Kitto say so, and goes no further", async () => {
    await page.keyboard.press("Control+a"); await page.keyboard.insertText(LONG.slice(0, 1290)); await page.keyboard.type(" and so I wrote on to the end.");
    expect(await text()).toBe(`${LONG.slice(0, 1290)} and so I wrote on to the end.`);
    const { question } = await matter();
    await page.keyboard.press("Enter"); await page.waitForTimeout(1200); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
    expect(await words()).toMatch(/too much for one paragraph/);
    expect(await words()).not.toMatch(/Let it stand/);
    expect((await matter()).question).toBe(question);
    expect(await isOpen()).toBe(true);
  });
  it("sends the whole of a long passage, and writes the letter smaller once to hold it", async () => {
    const size = () => page.evaluate(() => (window as any).slides.sheet.size as number), was = await size(), long = `${LONG.slice(0, 1100)} and that was the last of it.`;
    await page.keyboard.press("Control+a"); await page.keyboard.insertText(long);
    expect(await words()).not.toMatch(/too much|full|no room/);
    expect(await size()).toBe(was);
    await page.waitForTimeout(1000); await page.keyboard.press("Enter");
    await page.waitForFunction(() => (window as any).slides.frame.sheet.some((p: { words: string }) => /that was the last of it\.$/.test(p.words)));
    expect(await page.evaluate(() => (window as any).slides.frame.sheet.map((p: { words: string }) => p.words))).toContain(long);
    expect(await size()).toBeLessThan(was);
    await offered();
  });
  it("holds what he types before the paper is open, and puts it there when it is", async () => {
    await page.keyboard.type("We had 3 of them");
    expect(await text()).toBe("");
    await page.keyboard.press("Enter");
    expect(await text()).toBe("We had 3 of them");
    await page.keyboard.type(" down.");
    expect(await text()).toBe("We had 3 of them down.");
  });
  it("opens it where he presses on the paper, when he has gone back to the wordings", async () => {
    await page.keyboard.press("Escape"); await offered();
    const caret = await page.evaluate(() => (window as any).slides.sheet.open.spot(0)), ratio = await page.evaluate(() => { const c = (window as any).slides.stage.papers.ink; return c.height / c.width; });
    const { onto, unitToQuad } = await import("../../tools/slides/src/quad.ts"), { PICTURES } = await import("../../tools/slides/src/pictures.ts");
    await page.mouse.click(...await at(...onto(unitToQuad(PICTURES["cabin-paper"]!.sheet!), caret.x, (caret.y - 0.008) / ratio)));
    expect(await page.evaluate(() => { const o = (window as any).slides.sheet.open; return [o.active, o.field.selectionStart]; })).toEqual([true, 0]);
  });
  it("takes figures once he is writing", async () => {
    await page.keyboard.press("Control+a"); await page.keyboard.type("She had 12 guns, 3 of them struck.");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => (window as any).slides.frame.sheet.some((p: { words: string }) => /12 guns/.test(p.words)));
  });
  it("sends a wording left as it was by its number, with nothing of his own", async () => {
    await offered();
    const { choices } = await matter();
    await page.keyboard.press("2"); await pause(); await page.keyboard.press("Enter");
    await page.waitForFunction((w) => (window as any).slides.frame.sheet.some((p: { words: string }) => p.words === w), choices[1]);
  });
  it("offers the wordings first when he mends a matter, his own that stands there marked among them, and a number chooses", async () => {
    for (let i = 0; i < 8 && (await matter()).beat === "letter"; i++) { await offered(); const q = (await matter()).question; await page.keyboard.press("1"); await pause(); await page.keyboard.press("Enter"); await page.waitForFunction((q) => (window as any).slides.frame.question !== q, q); }
    await offered();
    await page.keyboard.press("3"); await page.waitForFunction(() => (window as any).slides.frame.asks?.now); await offered();
    expect(await text()).toMatch(/12 guns/);
    expect(await isOpen()).toBe(false);
    expect(await page.evaluate(() => document.querySelector("[aria-pressed=true]")!.textContent)).toMatch(/12 guns/);
    const { choices } = await matter();
    await page.keyboard.press("1"); await page.keyboard.press("1"); await pause();
    expect(await text()).toBe(choices[0]);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => (window as any).slides.frame.beat === "whole");
    expect(await page.evaluate(() => (window as any).slides.frame.sheet.map((p: { words: string }) => p.words))).toContain(choices[0]);
  });
  it("has him sign the fair copy, and only then fold it", async () => {
    await offered(); await page.keyboard.press("1");
    await page.getByText("Put your name to it").waitFor();
    await page.keyboard.press("Enter");
    await page.getByText("Fold it").waitFor();
  });
  it("names a thing he points at in the cabin, though the pointer came in one jump or before the things were there, for as long as he points", async () => {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
    const name = () => p.evaluate(() => { const n = document.getElementById("name")!; return n.classList.contains("shown") ? n.textContent! : ""; });
    const to = async (x: number, y: number) => { const b = await p.evaluate(() => (window as any).slides.stage.box()); await p.mouse.move(b.x + x * b.w, b.y + y * b.h); };
    await p.goto(`${address()}?day=costly`);
    await p.getByText("Begin").waitFor(); await p.waitForTimeout(1000); await p.keyboard.press("Enter");
    await p.getByText("Sit down").waitFor(); await p.waitForFunction(() => !(window as any).slides.busy); await p.waitForTimeout(1500);
    await p.keyboard.press("Enter"); await p.waitForFunction(() => (window as any).slides.frame.beat === "about");
    expect(await p.evaluate(() => document.querySelectorAll("#things > div").length)).toBe(0);
    await to(0.284, 0.754);
    await p.waitForFunction(() => document.querySelectorAll("#things > div").length);
    expect(await name()).toMatch(/shot/);
    await to(0.85, 0.85); expect(await name()).toMatch(/log/);
    await p.waitForTimeout(3000); expect(await name()).toMatch(/log/);
    await to(0.52, 0.83); expect(await name()).toBe("");
    await p.close();
  });
  it("tries on the paper what it is to leave a thing out, and waits; and does the sealing by a press on the letter, the wax and the seal", async () => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const f = () => p.evaluate(() => { const s = (window as any).slides, m = document.getElementById("mine")!; return { beat: s.frame.beat as string, question: s.frame.question as string, choices: s.frame.choices as string[], text: s.sheet?.text as string, mine: m.innerText, marked: m.querySelector("[aria-pressed=true]")?.textContent ?? "" }; });
    const ready = () => p.waitForFunction(() => !(window as any).slides.busy && !(window as any).slides.writing && document.querySelector("#mine button"));
    const goes = async (was: string) => p.waitForFunction((q) => (window as any).slides.frame.question !== q, was);
    await p.goto(`${address()}?day=costly&quick`); await p.getByText("Begin").click();
    for (const what of ["Sit down", "Take up the pen"]) { await p.getByText(what).click(); }
    for (;;) {
      await p.waitForFunction(() => document.querySelector("#mine ol")); await ready();
      const { choices, question } = await f(), n = choices.indexOf("(Leave it out.)") + 1;
      if (!n) { await p.keyboard.press("1"); await p.waitForTimeout(450); await p.keyboard.press("Enter"); await goes(question); continue; }
      await p.keyboard.press("1"); expect((await f()).text).toBe(choices[0]);
      await p.keyboard.press(String(n)); await p.waitForTimeout(500);
      expect(await f()).toMatchObject({ question, text: "" });
      expect((await f()).marked).toMatch(/Leave it out/); expect((await f()).mine).toMatch(/Let it stand/);
      await p.keyboard.press("Escape"); expect((await f()).marked).toBe("");
      await p.keyboard.press(String(n)); await p.waitForTimeout(450); await p.keyboard.press("Enter"); await goes(question);
      break;
    }
    while ((await f()).beat !== "seal") { await p.waitForFunction(() => (window as any).slides.frame.beat === "seal" || document.querySelector("#mine ol")); if ((await f()).beat === "seal") break; await ready(); await p.keyboard.press("1"); await p.waitForTimeout(450); await p.keyboard.press("Enter"); await p.waitForTimeout(300); }
    const press = async (x: number, y: number) => { await ready(); const b = await p.evaluate(() => (window as any).slides.stage.box()); await p.mouse.click(b.x + x * b.w, b.y + y * b.h); };
    await p.getByText("Put your name to it").waitFor(); await press(0.3, 0.5);
    await p.getByText("Fold it").waitFor(); await press(0.3, 0.5);
    await p.getByText("Melt the wax").waitFor(); await press(0.1, 0.55); await p.waitForTimeout(200); expect((await f()).mine).toMatch(/Melt the wax/);
    await press(0.82, 0.57); await p.getByText("Put your seal to it").waitFor(); await press(0.735, 0.42);
    await p.getByText("Turn it over, and direct it").waitFor(); await press(0.52, 0.57);
    await p.getByText("Let it go").waitFor(); await press(0.5, 0.5);
    await p.waitForFunction(() => (window as any).slides.frame.beat === "answer");
    await p.close();
  });
  it("leads from the letter's end to the winter after, if it is told where that is, with the word for how it spoke of him", async () => {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
    await p.goto(`${address()}?day=clean&quick&then=${encodeURIComponent("/?quick&talk=")}`);
    await p.getByText("Begin").click();
    for (let i = 0; i < 60; i++) {
      await p.waitForTimeout(450);
      const key = await p.evaluate(() => { const m = document.getElementById("mine")!; return /The winter after/.test(m.textContent!) ? "" : m.querySelector("ol") && !m.querySelector("[aria-pressed=true]") ? "1" : "Enter"; });
      if (!key) break;
      // Never by Enter into the winter itself: the button that is seen is the one pressed.
      if (key === "1") await p.keyboard.press("1"); else await p.evaluate(() => { const b = document.querySelector<HTMLElement>("#mine .do"); if (b && !/winter/.test(b.textContent!)) b.click(); });
    }
    // All of it comes up together, and the way on first.
    const ways = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>("#mine > *")].map((b) => [b.firstChild!.textContent, b.style.getPropertyValue("--n")]));
    expect(ways[0]![0]).toBe("The winter after"); expect(new Set(ways.map((w) => w[1])).size).toBe(1);
    await p.waitForTimeout(500);
    await p.getByText("Read his letter again").click();
    await p.getByText(/Turn it over|Put it away/).waitFor();
    while (!/winter/.test(await p.evaluate(() => document.getElementById("mine")!.textContent!))) { await p.evaluate(() => document.querySelector<HTMLElement>("#mine .do")?.click()); await p.waitForTimeout(400); }
    await p.waitForTimeout(300);
    const word = await p.evaluate(() => (window as any).slides.frame.stood);
    expect(["praised", "named", "leftout", "blamed", "unprinted"]).toContain(word);
    await p.keyboard.press("Enter");
    await p.waitForURL((u) => u.searchParams.get("talk") === word && u.searchParams.get("from") === "letter");
    await p.close();
  });
  it("offers nothing of his own in the inn when there is nobody to read it, and says so before the talk", async () => {
    await page.goto(`${address()}?talk=named&quick`);
    await page.getByText("Begin").waitFor();
    expect(await page.evaluate(() => document.getElementById("title")!.innerText)).toMatch(/choose what you say to him/);
    await page.keyboard.press("Enter"); await offered();
    expect(await words()).not.toMatch(/own words|Jev/);
  });
  it("does not go by what he has not seen when Enter is struck twice, and hurries what is coming when it is struck once", async () => {
    const slow = await browser.newPage({ viewport: { width: 640, height: 360 } });
    await slow.goto(`${address()}?day=clean`);
    const beat = () => slow.evaluate(() => (window as any).slides.frame.beat as string);
    await slow.getByText("Begin").waitFor(); await slow.waitForTimeout(1000);
    await slow.keyboard.press("Enter"); await slow.keyboard.press("Enter"); await slow.keyboard.press("Enter");
    const from = Date.now();
    await slow.getByText("Sit down").waitFor(); await slow.keyboard.press("Enter"); await slow.keyboard.press("Enter");
    expect(await beat()).toBe("below");
    expect(Date.now() - from).toBeLessThan(6000);
    await slow.waitForTimeout(1100); await slow.keyboard.press("Enter");
    await slow.waitForFunction(() => (window as any).slides.frame.beat === "about");
    await slow.close();
  });
  it("plays to the end with the pictures held still, for a player who has asked for less motion", async () => {
    const still = await browser.newPage({ viewport: { width: 640, height: 360 }, reducedMotion: "reduce" }), errors: string[] = [];
    still.on("pageerror", (e) => errors.push(String(e)));
    await still.goto(`${address()}?talk=named`);
    await still.getByText("Begin").waitFor();
    for (let i = 0; i < 90 && !(await still.evaluate(() => /From the beginning/.test(document.getElementById("mine")!.textContent!))); i++) {
      await still.waitForTimeout(500);
      await still.keyboard.press(await still.evaluate(() => !!document.querySelector("#mine ol") && !document.querySelector("[aria-pressed=true]")) ? "1" : "Enter");
    }
    expect(await still.evaluate(() => document.getElementById("mine")!.textContent)).toMatch(/From the beginning/);
    expect(errors).toEqual([]);
    const box = () => still.evaluate(() => JSON.stringify((window as any).slides.stage.box())), was = await box();
    await still.waitForTimeout(700);
    expect(await box()).toBe(was);
    await still.getByText("All that has been said").click();
    expect(await still.evaluate(() => getComputedStyle(document.getElementById("words")!).visibility)).toBe("hidden");
    await still.keyboard.press("Escape");
    expect(await still.evaluate(() => getComputedStyle(document.getElementById("words")!).visibility)).toBe("visible");
    await still.close();
  }, 120_000);
});
