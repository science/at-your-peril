/**
 * What is seen from the deck, and studied through the glass, in the browser.
 * Slow, and needs Chromium and a built page, so it is skipped unless DECK_E2E=1. Run it with ./scripts/test.sh deck. DECK_SHOTS=<folder> saves a picture
 * at each step. What the five files share is in e2e-support.ts.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { ours } from "../../src/orders/world.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

describe.skipIf(!RUN)("the land from the quarterdeck in the browser (the-coast.md, CS11)", () => {
  let browser: Browser, page: Page, server: VizServer, toward = 0;
  const errors: string[] = [];

  beforeAll(async () => {
    const { landOf, landPlace } = await import("../../src/present/land.ts");
    const session = createSession(raidLevel(1), { scenario: "raid", seed: 1, autoPause: false });
    // The nearest land standing ten metres above the water, as a bearing off her bow, to look at.
    const w = session.clock.world, sheet = landOf(w)!, at = landPlace(w)!;
    let best = Infinity, bearing = 0;
    for (let j = 0; j < sheet.rows; j++) for (let i = 0; i < sheet.cols; i++) {
      if (sheet.height[j * sheet.cols + i]! / 10 - at.tide < 10) continue;
      const e = at.dx + (i + 0.5) * sheet.cell, n = at.dy + (j + 0.5) * sheet.cell, d = Math.hypot(e, n);
      if (d < best) { best = d; bearing = Math.atan2(e, n); }
    }
    // She is set down two kilometres off it, well inside the day's seven: the picture is of the land, not the haze.
    const me = ours(w).ship;
    me.x += Math.sin(bearing) * (best - 2000); me.y += Math.cos(bearing) * (best - 2000);
    toward = (bearing * 180) / Math.PI - me.heading;
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => {
      const d = (window as unknown as { __deck?: DeckHandle }).__deck;
      return !!d && d.connected && d.framesIn > 0 && d.renders > 5;
    }, undefined, { timeout: 30_000 });
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("draws the land where it lies from her, and no errors", async () => {
    const latest = await page.evaluate(() => (window as unknown as { __deck: { latest(): { land?: unknown } | null } }).__deck.latest()!.land);
    expect(latest).toBeDefined();
    await page.evaluate((r: number) => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = ((r % 360) + 540) % 360 - 180; }, toward);
    await page.waitForTimeout(800);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "12-the-land.png") }); }
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the glass held on a ship studies her (the user's UAT of the first command, 2026-12-17)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea } = await import("../orders/support.ts");
    const w = frigateAtSea({ seed: 1 }), me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: 270, speedKn: 5, x: me.x + 600, y: me.y + 1500, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    session = createSession(w, { scenario: "study", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("held 2 s in the middle of the glass, her course, speed and sails come up under her name; at 5 s her harm", async () => {
    // Keep the eye on her while the hold runs: she moves, and so does our ship's head.
    const aim = () => page.evaluate(() => {
      const d = (window as unknown as { __deck: { look: { yaw: number }; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } }).__deck, f = d.latest();
      const b = f.things.find((t) => t.id === "brig")!;
      d.look.yaw = ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
    });
    // Look at her, then raise the glass: it comes up level on the horizon where the eye was looking.
    await aim();
    await page.keyboard.press("Tab");
    for (let i = 0; i < 12; i++) { await aim(); await page.waitForTimeout(250); }
    await page.waitForFunction(() => /steering [NESWb]+, [\d½]+ kn/.test(document.querySelector("#labels")!.textContent ?? ""), undefined, { timeout: 5000 });
    expect(session.history.map((h) => h.line)).toContain("study brig");
    for (let i = 0; i < 14; i++) { await aim(); await page.waitForTimeout(250); }
    await page.waitForFunction(() => /no harm to be seen/.test(document.querySelector("#labels")!.textContent ?? ""), undefined, { timeout: 5000 });
    expect(session.history.map((h) => h.line)).toContain("study brig harm");
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "16-study.png") }); }
    expect(errors).toEqual([]);
  });

  it("the study's plot comes up by the binnacle with it: her, the nearest and the course to meet her, in words (plot.ts, T118)", async () => {
    type Shown = { id: string; plot: { words: string[] }; alpha: number; hidden: boolean; text: string } | null;
    // A fresh study of her a game minute on: the last may have faded on a slow machine (30 s of real time), and a
    // study at the same game time, the clock stopped, is the same study to the page.
    await page.evaluate(() => { const d = (window as unknown as { __deck: { send(line: string): void } }).__deck; d.send("wait 1"); d.send("study brig"); });
    // Generous: under a loaded machine the page draws a picture every few seconds.
    await page.waitForFunction(() => !document.querySelector<HTMLElement>("#plot")!.hidden, undefined, { timeout: 60_000 });
    const shown = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>("#plot")!, d = (window as unknown as { __deck: { studyPlot(): object | null } }).__deck.studyPlot();
      return d && { ...d, hidden: el.hidden, text: el.textContent ?? "" };
    }) as Shown;
    expect(shown?.id).toBe("brig");
    expect(shown!.hidden).toBe(false);
    expect(shown!.alpha).toBeGreaterThan(0);
    expect(shown!.text).toContain("Vigilante");
    expect(shown!.plot.words[0]).toMatch(/^(nearest .+ in .+|opening, .+ now|still closing .+)$/);
    expect(shown!.plot.words[1]).toMatch(/^(meet her steering .+ in .+|not to be met at .+ kn)$/);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "16b-study-plot.png") }); }
    expect(errors).toEqual([]);
  });

  it("at x20 calms her roll and pitch, keeps the waves near their own pace and darkens the edges; at x1 back within a second (pace.ts)", async () => {
    type Pace = { motion: number; calm: number; dusk: number };
    const pace = () => page.evaluate(() => (window as unknown as { __deck: { pace(): Pace } }).__deck.pace());
    const order = async (line: string) => { await page.fill("#cmd-input", line); await page.press("#cmd-input", "Enter"); };
    await page.keyboard.press("Tab"); // the glass down again
    await order("x20");
    await order("resume");
    await page.waitForTimeout(1500);
    const a = await pace(), t0 = Date.now();
    await page.waitForTimeout(1000);
    const b = await pace(), wall = (Date.now() - t0) / 1000;
    expect(b.calm).toBeGreaterThan(0.95);
    expect(b.dusk).toBeGreaterThan(0.3);
    expect((b.motion - a.motion) / wall).toBeLessThan(2.2);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "17-x20.png") });
    await order("x1");
    await page.waitForTimeout(1300);
    const c = await pace();
    expect(c.calm).toBeLessThan(0.05);
    expect(c.dusk).toBeLessThan(0.05);
    await order("pause");
    expect(errors).toEqual([]);
  });

  it("marks where the glass will centre with a thin cross on the horizon; none with the glass up or the ribbon folded (F2)", async () => {
    const aim = () => page.evaluate(() => { const el = document.getElementById("aim")!; return el.hidden ? null : { x: parseFloat(el.style.left), y: parseFloat(el.style.top) }; });
    await page.evaluate(() => { const d = (window as unknown as { __deck: DeckHandle }).__deck; d.look.yaw = 0; d.look.pitch = 5; });
    await page.waitForTimeout(300);
    const at = (await aim())!;
    expect(at.x).toBeCloseTo(700, 0);
    expect(at.y).toBeGreaterThan(430); // the eye looks up: the horizon is below the centre
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "18-aim.png") });
    // It is made out on anything behind it, white or black (T221: at dusk a pale hairline was lost on the sky, the sails and the
    // charted shore, and the user took it to have gone), and no name on the horizon covers it.
    for (const ground of ["#ffffff", "#000000"]) {
      await page.evaluate((c: string) => { const b = document.createElement("div"); b.id = "ground"; b.style.cssText = `position:fixed;inset:0;background:${c}`; document.getElementById("labels")!.append(b); }, ground);
      const shot = Buffer.from(await page.screenshot({ clip: { x: Math.round(at.x) - 12, y: Math.round(at.y) - 12, width: 24, height: 24 } })).toString("base64");
      const range = await page.evaluate(async (b: string) => { document.getElementById("ground")!.remove(); const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, 24, 24).data; let lo = 255, hi = 0; for (let k = 0; k < d.length; k += 4) { const l = (d[k]! + d[k + 1]! + d[k + 2]!) / 3; lo = Math.min(lo, l); hi = Math.max(hi, l); } return hi - lo; }, shot);
      expect(range, `on ${ground}`).toBeGreaterThan(120);
    }
    await page.keyboard.press("Tab");
    await page.waitForTimeout(200);
    expect(await aim()).toBeNull();
    await page.keyboard.press("Tab");
    await page.keyboard.press("F2");
    await page.waitForTimeout(200);
    expect(await aim()).toBeNull();
    await page.keyboard.press("F2");
    await page.waitForTimeout(200);
    expect(await aim()).not.toBeNull();
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("no study through our own ship (T117, the user's UAT, 2026-12-19)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea } = await import("../orders/support.ts");
    const w = frigateAtSea({ seed: 1 }), me = ours(w).ship;
    // A brig lying a mile dead ahead of us, broadside on.
    const h = me.heading * Math.PI / 180;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: (me.heading + 90) % 360, speedKn: 0, x: me.x + 1852 * Math.sin(h), y: me.y + 1852 * Math.cos(h), weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    session = createSession(w, { scenario: "hidden", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  /** Keep the eye on her for a while, with the glass up: the hold needs 2 s of her in the middle. */
  const holdOnHer = async (ms: number) => {
    for (let i = 0; i < ms / 250; i++) {
      await page.evaluate(() => {
        const d = (window as unknown as { __deck: { look: { yaw: number }; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } }).__deck, f = d.latest();
        const b = f.things.find((t) => t.id === "brig")!;
        d.look.yaw = ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
      });
      await page.waitForTimeout(250);
    }
  };
  const words = () => page.evaluate(() => (window as unknown as { __deck: { words(): string[] } }).__deck.words());

  it("from the taffrail, dead astern of her masts, the glass makes nothing of her and says what is in the way", async () => {
    await page.keyboard.press("Alt+KeyS");
    await holdOnHer(500);
    await page.keyboard.press("Tab");
    await holdOnHer(3500);
    expect(session.history.map((h) => h.line)).not.toContain("study brig");
    const told = (await words()).filter((l) => / is in the way\.\)$/.test(l));
    expect(told).toEqual(["(The mizzenmast is in the way.)"]);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "16c-hidden.png") }); }
    expect(errors).toEqual([]);
  });

  it("from the forecastle, clear of the bowsprit, she is studied", async () => {
    await page.keyboard.press("Alt+KeyW"); // the glass comes down as he goes (T116)
    await holdOnHer(500);
    await page.keyboard.press("Tab");
    await holdOnHer(3500);
    expect(session.history.map((h) => h.line)).toContain("study brig");
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the wind dial's zone of the points she cannot sail (T121, the user's UAT, 2026-12-19)", () => {
  type Dial = { wind: number; wedge: { from: number; to: number }; zone: { from: number; to: number } | null };
  let browser: Browser;
  beforeAll(async () => {
    browser = await deckBrowser();
  }, 60_000);
  afterAll(async () => { await browser?.close(); });

  /** Her dial as drawn, the eye looking ahead, with a picture. */
  const dialOf = async (heading: number, picture: string): Promise<Dial> => {
    const { frigateAtSea } = await import("../orders/support.ts");
    const w = frigateAtSea({ seed: 1, heading, windFrom: 0 });
    const session = createSession(w, { scenario: "wind-dial", seed: 1, autoPause: false });
    const server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    const errors: string[] = [];
    try {
      const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`${server.url}deck/${VIEW}`);
      await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 3; }, undefined, { timeout: 60_000 });
      await page.evaluate(() => { const d = (window as unknown as { __deck: DeckHandle }).__deck; d.look.yaw = 0; d.look.pitch = -2; });
      await page.waitForFunction(() => { const w = (window as unknown as { __deck: { windDial(): Dial | null } }).__deck.windDial(); return !!w && Math.abs((w.wedge.from + w.wedge.to) / 2) < 1; }, undefined, { timeout: 60_000 });
      const dial = (await page.evaluate(() => (window as unknown as { __deck: { windDial(): Dial | null } }).__deck.windDial()))!;
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${picture}.png`) }); }
      expect(errors).toEqual([]);
      return dial;
    } finally { await server.close(); }
  };

  it("running before the wind: the zone astern, the view's lines ahead", async () => {
    const d = await dialOf(180, "4c-wind-zone-running-free");
    expect((d.zone!.from + d.zone!.to) / 2).toBeCloseTo(180, 0);
    expect((d.wedge.from + d.wedge.to) / 2).toBeCloseTo(0, 0);
    expect(d.zone!.from).toBeGreaterThan(d.wedge.to);
  }, 180_000);

  it("close-hauled: her head at the zone's edge", async () => {
    const { F5_WEATHERLINESS } = await import("../orders/support.ts");
    const d = await dialOf(F5_WEATHERLINESS.closeHauledTwa, "4d-wind-zone-close-hauled");
    expect(Math.abs(d.zone!.to - 360)).toBeLessThan(3);
  }, 180_000);
});

describe.skipIf(!RUN)("seeing past our own sails (T119, the user's UAT and interview, 2026-12-19)", () => {
  type SeeThrough = DeckHandle & {
    sailFade: number; seeThrough: { x: number; y: number; r: number; opacity: number } | null; seeThroughOff: boolean;
    eyeBody: { x: number; y: number; z: number; station: number } | null;
  };
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  const d = <T,>(fn: (h: SeeThrough) => T) => (page.evaluate as unknown as (expr: string) => Promise<T>)(`(${fn.toString()})(window.__deck)`);
  /** The grey of each pixel (0 to 255) of a square of the picture, `half` px either side of its middle, as drawn now. */
  const greys = async (half: number): Promise<number[]> => {
    const png = await (page as unknown as { screenshot(o: object): Promise<Buffer> }).screenshot({ clip: { x: 700 - half, y: 430 - half, width: 2 * half, height: 2 * half } });
    return page.evaluate(async (b64: string) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data, out: number[] = [];
      for (let i = 0; i < px.length; i += 4) out.push((px[i]! + px[i + 1]! + px[i + 2]!) / 3);
      return out;
    }, png.toString("base64"));
  };
  /** How much two pictures differ: the mean of each pixel's difference in grey. */
  const differ = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]!), 0) / a.length;

  /** A yaw (deg off the bow) at which our sails hide the sea just under the horizon from where he stands, searched both ways from ahead. */
  const hidden = () => d((h) => {
    const on = (h as unknown as { sailsOn(y: number, p: number): boolean }).sailsOn;
    for (let k = 0; k <= 120; k += 4) for (const y of k ? [k, -k] : [0]) if (on(y, -0.3) && on(y, -1)) return y;
    return null;
  });

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea } = await import("../orders/support.ts");
    // Heading east under plain sail, the wind at north on her larboard beam; a brig a mile and a half dead ahead, behind our sails.
    const w = frigateAtSea({ seed: 1, windKn: 12 }), me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: 90, speedKn: 5, x: me.x + 2800, y: me.y, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 12) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    session = createSession(w, { scenario: "sails", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const h = (window as unknown as { __deck?: DeckHandle }).__deck; return !!h && h.connected && h.framesIn > 0 && h.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("with the glass up where our sails hide the sea, the sails in its field are drawn 35% opaque: the sea shows through", async () => {
    const yaw = await hidden();
    expect(yaw, "a bearing where our sails hide the sea").not.toBeNull();
    await page.evaluate((y: number) => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = y; l.pitch = -2; }, yaw!);
    await page.keyboard.press("Tab");
    await page.waitForFunction(() => { const h = (window as unknown as { __deck: { seeThrough: { opacity: number } | null } }).__deck; return h.seeThrough?.opacity === 0.35; }, undefined, { timeout: 5000 });
    const hole = (await d((h) => h.seeThrough))!;
    expect(hole.r).toBeGreaterThan(0.38 * 860);
    const through = await greys(150);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "20-glass-through-sails.png") }); }
    await d((h) => { h.seeThroughOff = true; });
    await page.waitForFunction(() => (window as unknown as { __deck: { seeThrough: unknown } }).__deck.seeThrough === null, undefined, { timeout: 5000 });
    await page.waitForTimeout(300);
    const whole = await greys(150);
    // The sea moves between two pictures: how much it alone changes them, for the measure.
    await page.waitForTimeout(500);
    const whole2 = await greys(150);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "20-glass-sails-whole.png") });
    await d((h) => { h.seeThroughOff = false; });
    // The sea and its colour show through the cloth: the picture changes far more than the sea's own motion changes it.
    expect(differ(whole, through)).toBeGreaterThan(2 * differ(whole, whole2) + 3);
    await page.keyboard.press("Tab");
    expect(errors).toEqual([]);
  }, 60_000);

  it("without the glass, the gaze resting a second on sea our sails hide fades them to 40% there; looking away, they come back within a second", async () => {
    if (await d((h) => h.look.glass)) await page.keyboard.press("Tab");
    const yaw = await hidden();
    expect(yaw, "a bearing where our sails hide the sea").not.toBeNull();
    await page.evaluate((y: number) => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = y; l.pitch = -0.5; }, yaw!);
    // A guard against a hang, not a measure: the page draws in software, and on a loaded machine a picture a second.
    await page.waitForFunction(() => (window as unknown as { __deck: { sailFade: number } }).__deck.sailFade === 1, undefined, { timeout: 20_000 }).catch(async (e) => { console.log("DBG", JSON.stringify(await d((h) => ({ on: (h as unknown as { gazeOnSails: boolean }).gazeOnSails, dwell: h.dwell, fade: h.sailFade, look: h.look, r: h.renders })))); throw e; });
    const hole = (await d((h) => h.seeThrough))!;
    expect(hole.opacity).toBeCloseTo(0.4);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "21-gaze-through-sails.png") }); }
    // Looking up at the sails against the sky: nothing hidden, and they come back.
    await d((h) => { h.look.pitch = 25; });
    const t0 = Date.now();
    await page.waitForFunction(() => (window as unknown as { __deck: { sailFade: number } }).__deck.sailFade === 0, undefined, { timeout: 20_000 });
    // Half a second of wall time, at most a second a picture: two pictures, and the page's own lag.
    expect(Date.now() - t0).toBeLessThan(5000);
    expect(await d((h) => h.seeThrough)).toBeNull();
    await d((h) => { h.look.pitch = -2; });
    expect(errors).toEqual([]);
  }, 60_000);

  it("Alt+E takes him up into the weather shrouds, outboard of her side; a tack brings him down to the weather side of the quarterdeck", async () => {
    await page.keyboard.press("Alt+KeyE");
    await page.waitForFunction(() => (window as unknown as { __deck: DeckHandle }).__deck.words().some((l) => l.includes("(You go up into the weather shrouds.)")), undefined, { timeout: 5000 });
    // The wind at north, heading east: the weather side is larboard.
    await page.waitForFunction(() => ((window as unknown as { __deck: { eyeBody: { y: number } | null } }).__deck.eyeBody?.y ?? 0) < -5, undefined, { timeout: 5000 });
    const up = (await d((h) => h.eyeBody))!;
    expect(up.station).toBe(4);
    expect(up.z).toBeGreaterThan(8);
    await d((h) => { h.look.yaw = 0; h.look.pitch = -2; });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: join(SHOTS, "22-weather-shrouds.png") }); }
    execute(session, "tack");
    execute(session, "wait 4");
    await page.waitForFunction(() => (window as unknown as { __deck: DeckHandle }).__deck.words().some((l) => l.includes("(You come down to the starboard side of the quarterdeck.)")), undefined, { timeout: 60_000 });
    expect((await d((h) => h.eyeBody))!.station).toBe(1);
    expect(errors).toEqual([]);
  }, 90_000);
});

describe.skipIf(!RUN)("the glass close aboard and far off (T129, the user's UAT, 2026-12-19 night)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea } = await import("../orders/support.ts");
    const w = frigateAtSea({ seed: 1 }), me = ours(w).ship;
    // Heading east as we are: the Vigilante a cable off on our starboard beam, the Furet two miles off on the larboard.
    const brig = (id: string, name: string, north: number) => addVessel(w, { id, cls: ALBATROSS, name, preset: "plain sail", heading: 90, speedKn: 8, x: me.x, y: me.y + north, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    brig("near", "Vigilante", -185);
    brig("far", "Furet", 2 * 1852);
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    session = createSession(w, { scenario: "glass-close", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  /** Keep the eye on a point `ahead` m forward of her middle along her heading. */
  const aim = (id: string, ahead: number) => page.evaluate(([id, ahead]) => {
    const d = (window as unknown as { __deck: { look: { yaw: number; pitch: number }; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number; heading: number }[] } } }).__deck, f = d.latest();
    const b = f.things.find((t) => t.id === id)!, h = (b.heading * Math.PI) / 180;
    const x = b.dx + ahead * Math.sin(h), y = b.dy + ahead * Math.cos(h);
    d.look.yaw = ((Math.atan2(x, y) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
  }, [id, ahead] as const);
  const lines = () => session.history.map((h) => h.line);
  const hold = () => page.evaluate(() => (window as unknown as { __deck: { hold(): number | null } }).__deck.hold());
  /** The glass raised afresh on her: lowered first if a test before left it up. */
  const raiseOn = async (id: string, ahead: number) => {
    if (await page.evaluate(() => (window as unknown as { __deck: DeckHandle }).__deck.look.glass)) await page.keyboard.press("Tab");
    await aim(id, ahead);
    await page.keyboard.press("Tab");
  };

  it("at a cable, the glass on her bow and not her middle, her course and speed come up at once and her harm a moment after", async () => {
    // Her bow, 11 m forward of her middle: about 3½ degrees off it at a cable, outside the middle of the glass.
    await raiseOn("near", 11);
    const t0 = Date.now();
    for (let i = 0; i < 40 && !lines().includes("study near harm steady") && !lines().includes("study near harm"); i++) { await aim("near", 11); await page.waitForTimeout(250); }
    expect(lines().some((l) => /^study near( steady)?$/.test(l))).toBe(true);
    expect(lines().some((l) => /^study near harm( steady)?$/.test(l))).toBe(true);
    // Well inside the two seconds a mile off asks for (a loaded machine draws a picture a second).
    expect((Date.now() - t0) / 1000).toBeLessThan(6);
    // What was made out is under her name in the glass, though her truck is far above its field.
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label:not(.edge)")].some((l) => /^Vigilante.*steering [NESWb]+, [\d½]+ kn/.test(l.textContent ?? "")), undefined, { timeout: 10_000 });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "16d-study-close.png") }); }
    await page.keyboard.press("Tab");
    expect(errors).toEqual([]);
  }, 60_000);

  it("two miles off, she is studied only after longer than a mile asks", async () => {
    // The time is taken before the glass goes up: the page's hold begins with the glass, inside raiseOn. Taken after
    // it, the hold of three seconds read 2.79 to 2.9 s by the key press's round trip, and the bound below failed
    // about one run in two (T172 item 2).
    const t0 = Date.now();
    await raiseOn("far", 0);
    while (Date.now() - t0 < 2200) { await aim("far", 0); await page.waitForTimeout(200); }
    // Held two seconds and more: not yet made out, and the hold under way.
    expect(lines().some((l) => /^study far/.test(l))).toBe(false);
    const p = await hold();
    expect(p).not.toBeNull();
    expect(p!).toBeLessThan(1);
    for (let i = 0; i < 80 && !lines().some((l) => /^study far/.test(l)); i++) { await aim("far", 0); await page.waitForTimeout(250); }
    expect(lines().some((l) => /^study far( steady)?$/.test(l))).toBe(true);
    expect((Date.now() - t0) / 1000).toBeGreaterThan(2.9);
    await page.keyboard.press("Tab");
    expect(errors).toEqual([]);
  }, 60_000);
});
