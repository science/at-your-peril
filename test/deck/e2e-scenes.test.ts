/**
 * Scenes set up and looked at in the browser: the night, boats in the water, the guns' crews, the holes in her side; and quitting from the page.
 * Slow, and needs Chromium and a built page, so it is skipped unless DECK_E2E=1. Run it with ./scripts/test.sh deck. DECK_SHOTS=<folder> saves a picture
 * at each step. What the five files share is in e2e-support.ts.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { ours } from "../../src/orders/world.ts";
import { deckBrowser, deckPage, PAGE, RUN, SHOTS, VIEW, type Browser, type DeckHandle, type Page } from "./e2e-support.ts";

describe.skipIf(!RUN)("quit from the deck page, in the game as the terminal runs it (the user's UAT, 2026-12-17)", () => {
  let browser: Browser;
  let page: Page;
  let game: ChildProcessWithoutNullStreams;
  let said = "";
  const heard = (re: RegExp, ms = 60_000) => new Promise<void>((done, fail) => {
    const end = Date.now() + ms;
    const look = () => { if (re.test(said)) done(); else if (Date.now() > end) fail(new Error(`not heard ${re}: ${said.slice(-800)}`)); else setTimeout(look, 100); };
    look();
  });

  beforeAll(async () => {
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "out-and-back", "--seed", "1", "--viz", "0", "--no-save", "--offline", "--no-journal"], { cwd: mkdtempSync(join(tmpdir(), "deck-quit-")) });
    game.stdout.on("data", (b: Buffer) => { said += b.toString(); });
    game.stderr.on("data", (b: Buffer) => { said += b.toString(); });
    await heard(/Play: (\S+)/);
    const url = /Play: (\S+)/.exec(said)![1]!;
    browser = await deckBrowser();
    page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
    await page.goto(url);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    if (game && game.exitCode === null) game.kill();
  });

  it("quit in the level goes back to the level menu, told on the page; quit at the menu ends the game", async () => {
    const words = () => page.evaluate(() => document.querySelector("#words")!.textContent ?? "");
    await page.fill("#cmd-input", "quit");
    await page.press("#cmd-input", "Enter");
    await page.waitForFunction(() => /Level ended: back at the level menu/.test(document.querySelector("#words")!.textContent ?? ""), undefined, { timeout: 30_000 });
    await heard(/quit \(from the visualizer\)[\s\S]*level> /);
    // The menu is shown on the page as well, on paper, its title among the words.
    await page.waitForFunction(() => /Free sailing/.test(document.querySelector("#paper .text")?.textContent ?? ""), undefined, { timeout: 30_000 });
    expect(await words()).toMatch(/The levels/);
    const exited = new Promise<number | null>((done) => game.on("exit", (code) => done(code)));
    await page.fill("#cmd-input", "quit");
    await page.press("#cmd-input", "Enter");
    await page.waitForFunction(() => /The game is ended/.test(document.querySelector("#words")!.textContent ?? ""), undefined, { timeout: 30_000 });
    expect(await exited).toBe(0);
  }, 120_000);
});

describe.skipIf(!RUN)("the quarterdeck at night: what the ship knows, drawn (the user's UAT, 2026-12-17)", () => {
  let browser: Browser, page: Page, server: VizServer, resend: (boat: object | null) => void = () => {};
  const errors: string[] = [];

  beforeAll(async () => {
    const { landingLevel } = await import("../../src/cli/landing-level.ts");
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const w = landingLevel(1);
    while (w.t < 13 * 3600) stepWorld(w); // nine at night, the moon dark
    const me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Brig", preset: "topsails", heading: 90, speedKn: 0, x: me.x + 4000, y: me.y, weatherliness: 0.5 } as never);
    const session = createSession(w, { scenario: "landing", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    // The master's doubt of his reckoning (ce's `reckoned.doubt`, metres): two miles where the frame has none yet.
    await page.routeWebSocket(/\/pov$/, (ws) => {
      // With the clock standing the game sends no new frame: the last one sent again, a moment later, with a boat put in it.
      let last = "", later = 0;
      resend = (boat) => { const x = JSON.parse(last) as { frame: { t: number; things: object[] } }; x.frame.t += 0.01 * ++later; if (boat) x.frame.things.push(boat); ws.send(JSON.stringify(x)); };
      const server = ws.connectToServer();
      server.onMessage((m) => {
        const msg = JSON.parse(String(m)) as { type: string; frame?: { reckoned?: { doubt?: number } } };
        if (msg.type === "pov" && msg.frame?.reckoned && msg.frame.reckoned.doubt === undefined) msg.frame.reckoned.doubt = 3700;
        if (msg.type === "pov") last = JSON.stringify(msg);
        ws.send(JSON.stringify(msg));
      });
      ws.onMessage((m) => server.send(m));
    });
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5; }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it("names the stranger seen only by her light \"a light\", and draws the shore as charted, laid off from the reckoning", async () => {
    await page.evaluate(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 90; });
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label")].some((l) => /^A light/.test(l.textContent ?? "")), undefined, { timeout: 10_000 });
    await page.waitForFunction(() => (window as unknown as { __deck: { charted(): { shown: boolean; points: number } } }).__deck.charted().shown, undefined, { timeout: 10_000 });
    const charted = await page.evaluate(() => (window as unknown as { __deck: { charted(): { shown: boolean; points: number } } }).__deck.charted());
    expect(charted.points).toBeGreaterThan(10);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "14-night.png") }); }
    expect(errors).toEqual([]);
  });

  it("shows a dark boat close to as a dim shape on black water, not glowing, and nothing where the watch has lost her (T221)", async () => {
    // The eye over the starboard rail, looking down at a boat twelve metres off the beam; the page's words out of the picture.
    await page.evaluate(() => { const s = document.createElement("style"); s.id = "bare"; s.textContent = "body > *:not(canvas):not(#view) { visibility: hidden !important }"; document.head.append(s); });
    const own = await page.evaluate(() => (window as unknown as { __deck: { latest(): { own: { heading: number } } } }).__deck.latest().own.heading), h = (own * Math.PI) / 180;
    const at = async (air: number | null): Promise<string> => {
      resend(air === null ? null : { id: "boat-x", kind: "vessel", name: "the cutter", shape: "cutter", dx: 12 * Math.cos(h), dy: -12 * Math.sin(h), heading: own, height: 5.9, clarity: air, air, hidden: 0, range: 0, boat: { going: "oars", oars: 8 } });
      await page.waitForFunction((want) => (window as unknown as { __deck: { latest(): { things: { id: string; air: number }[] } } }).__deck.latest().things.find((t) => t.id === "boat-x")?.air === (want ?? undefined), air, { timeout: 10_000 });
      await page.waitForTimeout(500);
      return Buffer.from(await page.screenshot({})).toString("base64");
    };
    // Up above the rail, and turned until she is in the middle of the picture.
    await page.evaluate((hh) => { const d = (window as unknown as { __deck: DeckHandle & { eyeOff: number[] | null } }).__deck; d.eyeOff = [4 * Math.cos(hh), 2, 4 * Math.sin(hh)]; Object.assign(d.look, { yaw: 90, pitch: -25, station: 0 }); }, h);
    await at(0.95);
    for (let k = 0; k < 6; k++) { await page.evaluate(() => { const d = (window as unknown as { __deck: DeckHandle & { screenOfThing(id: string): { x: number; y: number } | null } }).__deck, p = d.screenOfThing("boat-x"); if (p) { d.look.yaw += (p.x - 700) * 0.05; d.look.pitch -= (p.y - 330) * 0.05; } }); await page.waitForTimeout(250); }
    const none = await at(null), near = await at(0.95), lost = await at(0.0001);
    /** Of the points in the middle of `b` that differ from `a`: how many, and their brightest (0 to 255). */
    const apart = (a: string, b: string) => page.evaluate(async ([a, b]) => {
      const read = async (s: string) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(i.width * 0.2, i.height * 0.2, i.width * 0.6, i.height * 0.6).data; };
      const p = await read(a!), q = await read(b!), sum = (d: Uint8ClampedArray, i: number) => (d[i]! + d[i + 1]! + d[i + 2]!) / 3;
      let n = 0, top = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(sum(p, i) - sum(q, i)) >= 6) { n++; top = Math.max(top, sum(q, i)); }
      return { n, top };
    }, [a, b]);
    const seen = await apart(none, near), gone = await apart(none, lost);
    resend(null); await page.evaluate(() => { (window as unknown as { __deck: DeckHandle & { eyeOff: number[] | null } }).__deck.eyeOff = null; }); await page.evaluate(() => document.getElementById("bare")!.remove());
    expect(seen.n).toBeGreaterThan(4000); expect(seen.top).toBeLessThan(110);
    expect(gone.n).toBeLessThan(seen.n / 20);
  });

  it("draws the master's doubt as a band about the charted shore, labels it with his doubt, and marks it at the edge when it is out of the picture (finding 14)", async () => {
    type Charted = { shown: boolean; band: number; doubt: number | null; nearest: { dx: number; dy: number } | null };
    const charted = () => page.evaluate(() => (window as unknown as { __deck: { charted(): Charted } }).__deck.charted());
    const c = await charted();
    expect(c.shown).toBe(true);
    // The band where the frame carries his doubt (reckoned.doubt): drawn, two quads to a segment of the shore.
    expect(c.doubt).not.toBeNull();
    expect(c.band).toBeGreaterThan(0);
    // Looking at it: its label, with his doubt when he has one.
    const toward = await page.evaluate(() => {
      const d = (window as unknown as { __deck: { charted(): Charted; latest(): { own: { heading: number } } } }).__deck, n = d.charted().nearest!;
      return ((Math.atan2(n.dx, n.dy) * 180) / Math.PI - d.latest().own.heading + 540) % 360 - 180;
    });
    await page.evaluate((y: number) => { const d = (window as unknown as { __deck: DeckHandle }).__deck; d.look.yaw = y; d.look.pitch = -2; }, toward);
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label")].some((l) => /^The shore, as charted by the reckoning/.test(l.textContent ?? "")), undefined, { timeout: 5000 });
    expect(await page.textContent("#labels")).toMatch(/by the reckoning \(± [^)]+\)/);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "15-charted-band.png") });
    // It lies behind her (T221, the user's UAT, 2026-12-25: over the shrouds it was taken for fog): where our own ship is in the
    // picture, near the horizon, the picture is the same with the charted shore and without; and elsewhere it is not.
    const strip = { x: 100, y: 370, width: 1200, height: 60 };
    const pictured = async (off: boolean) => {
      await page.evaluate((o: boolean) => { (window as unknown as { __deck: { chartedOff: boolean } }).__deck.chartedOff = o; }, off);
      await page.waitForTimeout(400);
      return Buffer.from(await page.screenshot({ clip: strip })).toString("base64");
    };
    await page.evaluate(() => { document.getElementById("labels")!.style.visibility = "hidden"; });
    const pictures = [await pictured(false), await pictured(true)];
    await page.evaluate(() => { document.getElementById("labels")!.style.visibility = ""; (window as unknown as { __deck: { chartedOff: boolean } }).__deck.chartedOff = false; });
    const seen = await page.evaluate(async ({ pictures, strip }: { pictures: string[]; strip: { x: number; y: number; width: number; height: number } }) => {
      const px = await Promise.all(pictures.map(async (b) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }));
      const d = (window as unknown as { __deck: { hitAt(x: number, y: number): { kind: string } | null } }).__deck, out = { ship: 0, shipChanged: 0, openChanged: 0 };
      const ship = (x: number, y: number) => d.hitAt(strip.x + x, strip.y + y)?.kind === "Mesh";
      // Every point that changed is asked about, and one in two of the rest, to know the ship is there: each asking is a ray through the whole ship,
      // and all of them took half a minute.
      let n = 0;
      for (let y = 3; y < strip.height - 3; y += 3) for (let x = 3; x < strip.width - 3; x += 5) {
        const k = 4 * (y * strip.width + x), changed = Math.abs(px[0]![k]! - px[1]![k]!) + Math.abs(px[0]![k + 1]! - px[1]![k + 1]!) + Math.abs(px[0]![k + 2]! - px[1]![k + 2]!) > 24;
        if (!changed && n++ % 2 !== 0) continue;
        // Well within her, not at her edge, where the picture is smoothed.
        const on = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].map(([a, b]) => ship(x + a!, y + b!));
        if (on.every(Boolean)) { out.ship++; if (changed) out.shipChanged++; } else if (!on.some(Boolean) && changed) out.openChanged++;
      }
      return out;
    }, { pictures, strip });
    expect(seen.ship).toBeGreaterThan(25); // the lantern and what stands by it: some 45, one in two asked about
    expect(seen.openChanged).toBeGreaterThan(20);
    expect(seen.shipChanged).toBe(0);
    // Looking away from it: a marker at the edge, with how far off the chart and the reckoning put it.
    await page.evaluate((y: number) => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = y; }, ((toward + 360) % 360) - 180);
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label.edge")].some((l) => /Charted shore/.test(l.textContent ?? "")), undefined, { timeout: 5000 });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("our boat in the water, named on her side (T122, the user's UAT)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session, w: import("../../src/orders/world.ts").World;
  const errors: string[] = [];

  beforeAll(async () => {
    const { createWorld, stepWorld } = await import("../../src/orders/world.ts");
    const { APOLLO } = await import("../../src/ship/classes/apollo.ts");
    const { hoistOut } = await import("../../src/orders/boats.ts");
    // Hove to, the wind on her starboard bow: the cutter goes in under the lee, to larboard.
    w = createWorld({ cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 330, speedKn: 0, wind: { from: 0, kn: 8.5 }, seed: 1, weatherliness: 0.5 } as never);
    hoistOut(w);
    for (let i = 0; i < 2400 && w.ships.length < 2; i++) stepWorld(w);
    session = createSession(w, { seed: 1, autoPause: false });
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

  it("names the cutter where she lies alongside and says which side; looking ahead, her name is on the larboard hand", async () => {
    const label = () => page.evaluate(() => [...document.querySelectorAll("#labels .label")].map((e) => ({ text: e.textContent ?? "", x: e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2 })).find((l) => /^The cutter/.test(l.text)));
    // From the quarterdeck she lies abreast the main mast, some 25 degrees on the larboard bow: looking ahead, left of centre.
    await page.evaluate(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 0; });
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label")].some((e) => /^The cutter alongside to larboard/.test(e.textContent ?? "")), undefined, { timeout: 10_000 });
    expect((await label())!.x).toBeLessThan(1400 / 2);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: join(SHOTS, "19-cutter-alongside.png") }); }
    // Looking aft over the starboard quarter she is out of the picture: a marker on the edge says where.
    await page.evaluate(() => { (window as unknown as { __deck: DeckHandle }).__deck.look.yaw = 150; });
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label.edge")].some((e) => /The cutter alongside to larboard/.test(e.textContent ?? "")), undefined, { timeout: 10_000 });
    expect(errors).toEqual([]);
  }, 30_000);

  it("draws her oars out and sweeping when she is pulled, her mast struck; none on her boat rope (T167)", async () => {
    type O = { __deck: DeckHandle & { oars(id: string): number } };
    expect(await page.evaluate(() => (window as unknown as O).__deck.oars("first-cutter"))).toBe(0);
    // Cast off from the rope, her people pull her clear: way on her and no sail set.
    const { boatVessel } = await import("../../src/orders/boats.ts");
    const { ours } = await import("../../src/orders/world.ts");
    const { KNOT } = await import("../../src/core/units.ts");
    ours(w).boatRope = null;
    const boat = boatVessel(w, "first-cutter")!, me = ours(w).ship, beam = ((me.heading - 90) * Math.PI) / 180;
    // Clear of our side, 40 m out on the larboard beam, so she is seen over the rail.
    boat.ship.x = me.x + 40 * Math.sin(beam); boat.ship.y = me.y + 40 * Math.cos(beam);
    for (let i = 0; i < 6; i++) { boat.ship.u = 2 * KNOT; execute(session, "wait 0.01"); await page.waitForTimeout(150); }
    await page.waitForFunction(() => (window as unknown as O).__deck.oars("first-cutter") === 8, undefined, { timeout: 10_000 });
    // From the larboard side of the quarterdeck, looking down over the rail at her.
    await page.keyboard.press("Alt+KeyA");
    await page.evaluate(() => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = -90; l.pitch = -6; });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: join(SHOTS, "24-cutter-under-oars.png") }); }
    expect(errors).toEqual([]);
  }, 30_000);
});

describe.skipIf(!RUN)("a struck vessel's own boat seen coming across (T168, the user's UAT)", () => {
  let browser: Browser, page: Page, server: VizServer;
  const errors: string[] = [];

  beforeAll(async () => {
    const { createFirstCommand } = await import("../../src/exercise/first-command.ts");
    const { quietScene, struckAt, run } = await import("../orders/prize-scene.ts");
    const { hailHerBoat } = await import("../../src/orders/her-boat.ts");
    const { CABLE } = await import("../../src/core/units.ts");
    // The Sainte-Anne struck half a cable and more on our beam, hailed for her boat, which is pulling across.
    const w = createFirstCommand(1);
    quietScene(w);
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    hailHerBoat(w, "sainte-anne");
    run(w, 240);
    const session = createSession(w, { seed: 1, autoPause: false });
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

  it("draws her boat on the water under oars, named as hers", async () => {
    type O = { __deck: DeckHandle & { oars(id: string): number } };
    await page.waitForFunction(() => (window as unknown as O).__deck.oars("sainte-anne:boat") === 4, undefined, { timeout: 10_000 });
    await page.waitForFunction(() => [...document.querySelectorAll("#labels .label")].some((e) => /Sainte-Anne's boat/.test(e.textContent ?? "")), undefined, { timeout: 10_000 });
    if (SHOTS) {
      // From the starboard side of the quarterdeck, clear of the ensign, looking toward her boat.
      await page.keyboard.press("Alt+KeyD");
      const yaw = await page.evaluate(() => { const f = (window as unknown as { __deck: { latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } }).__deck.latest()!; const b = f.things.find((t) => t.id === "sainte-anne:boat")!; return ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180; });
      await page.evaluate((y) => { const l = (window as unknown as { __deck: DeckHandle }).__deck.look; l.yaw = y; l.pitch = -4; }, yaw);
      mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(500); await page.screenshot({ path: join(SHOTS, "25-her-boat.png") });
    }
    expect(errors).toEqual([]);
  }, 30_000);
});

describe.skipIf(!RUN)("the guns' crews crouch out of the captain's line of sight (T142, the user's interview, 2026-12-20)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  type H = { __deck: { crouched(): Record<string, number>; inTheWay(): string[]; look: { yaw: number; pitch: number }; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } };

  beforeAll(async () => {
    const { addVessel, stepWorld } = await import("../../src/orders/world.ts");
    const { ALBATROSS } = await import("../../src/ship/classes/albatross.ts");
    const { estimateWeatherliness } = await import("../../src/orders/orders.ts");
    const { frigateAtSea, sail } = await import("../orders/support.ts");
    const { beatToQuarters, CLEAR_FOR_ACTION } = await import("../../src/orders/quarters.ts");
    // At quarters and cleared for action, lying still; a brig a cable and a half dead ahead (the deck page's fault 16).
    const w = frigateAtSea({ seed: 1, preset: "bare poles", windKn: 10, speedKn: 0, heading: 90 });
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION + 1);
    const me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "bare poles", heading: 90, speedKn: 0, x: me.x + 278, y: me.y, weatherliness: estimateWeatherliness(ALBATROSS, "bare poles", 10) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 20; i++) stepWorld(w);
    session = createSession(w, { scenario: "crouch", seed: 1, autoPause: false });
    server = await startVizServer(session, { port: 0, deckDir: PAGE, liveHz: 10 });
    browser = await deckBrowser();
    page = await deckPage(browser, errors);
    await page.goto(`${server.url}deck/${VIEW}`);
    await page.waitForFunction(() => { const d = (window as unknown as { __deck?: DeckHandle }).__deck; return !!d && d.connected && d.framesIn > 0 && d.renders > 5 && Object.keys(d.crew()).some((id) => id.startsWith("gun-")); }, undefined, { timeout: 30_000 });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  /** The eye on her, a little below the horizon, as long as `ms`. */
  const lookAtHer = async (ms: number) => {
    for (let i = 0; i < Math.max(1, ms / 250); i++) {
      await page.evaluate(() => {
        const d = (window as unknown as H).__deck, f = d.latest(), b = f.things.find((t) => t.id === "brig")!;
        d.look.yaw = ((Math.atan2(b.dx, b.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
        d.look.pitch = -1;
      });
      await page.waitForTimeout(250);
    }
  };
  const crouched = async () => Object.entries(await page.evaluate(() => (window as unknown as H).__deck.crouched())).filter(([id, c]) => id.startsWith("gun-") && c === 1).map(([id]) => id);

  it("with the eye on her, the guns' crews in its way crouch by their guns, and no man stands between him and her", async () => {
    // The page opens looking ahead, at her: look away first, so that every man stands.
    await page.evaluate(() => { (window as unknown as H).__deck.look.yaw = 120; });
    await page.waitForFunction(() => Object.entries((window as unknown as H).__deck.crouched()).every(([, c]) => c === 0), undefined, { timeout: 5000 });
    await lookAtHer(250);
    const before = (await page.evaluate(() => (window as unknown as H).__deck.inTheWay())).filter((id) => id.startsWith("gun-"));
    expect(before.length, "gun crews in the line before the eye rests").toBeGreaterThan(2);
    await lookAtHer(2500);
    const low = await crouched();
    expect(low.sort()).toEqual(before.sort());
    expect((await page.evaluate(() => (window as unknown as H).__deck.inTheWay())).filter((id) => id.startsWith("gun-"))).toEqual([]);
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, "22-crews-crouched.png") }); }
    expect(errors).toEqual([]);
  });

  it("they stand again when he looks away, and crouch again when the eye comes back to her", async () => {
    await page.evaluate(() => { (window as unknown as H).__deck.look.yaw = 120; });
    await page.waitForFunction(() => Object.entries((window as unknown as H).__deck.crouched()).every(([, c]) => c === 0), undefined, { timeout: 5000 });
    await lookAtHer(2500);
    expect((await crouched()).length).toBeGreaterThan(2);
    expect(errors).toEqual([]);
  });

  it("they stand to their guns to run them out, though the eye rests on her", async () => {
    const low = await crouched();
    const { runOut } = await import("../../src/orders/guns.ts");
    const w = session.clock.world;
    runOut(w, "starboard");
    runOut(w, "larboard");
    // Six seconds by the session's clock, so the page is sent the frame (the server sends on its clock's steps).
    execute(session, "wait 0.1");
    expect(w.ships[0]!.guns!.state && Object.values(w.ships[0]!.guns!.state).some((s) => s.busy)).toBe(true);
    await lookAtHer(1500);
    const still = new Set(await crouched());
    expect(low.filter((id) => still.has(id))).toEqual([]);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, "22-crews-at-work.png") });
    expect(errors).toEqual([]);
  });
});

describe.skipIf(!RUN)("the holes drawn agree with what the glass reports (T163, the user's UAT)", () => {
  let browser: Browser, page: Page, server: VizServer, session: Session;
  const errors: string[] = [];
  type H = { __deck: { holes(id: string): { scar?: true }[]; look: { yaw: number; pitch: number } } };

  beforeAll(async () => {
    const { engaged, sail } = await import("../orders/support.ts");
    const { runOut } = await import("../../src/orders/guns.ts");
    // A frigate abeam five cables off to the south, our starboard guns run out and laid on her.
    const w = engaged({ south: 900, gunnery: 1 });
    runOut(w, "starboard");
    sail(w, 300);
    session = createSession(w, { scenario: "holes", seed: 1, autoPause: false });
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

  it("a broadside at five cables leaves holes, or scrapes where balls glanced off, in her side as the page draws it", async () => {
    const { fireBroadside } = await import("../../src/orders/firing.ts");
    const w = session.clock.world;
    expect(fireBroadside(w)).toMatchObject({ ok: true });
    // Six tenths of a second of game time a frame, so each strike reaches the page while it is fresh.
    for (let i = 0; i < 40; i++) { execute(session, "wait 0.01"); await page.waitForTimeout(150); }
    const marks = await page.evaluate(() => (window as unknown as H).__deck.holes("target"));
    expect(marks.length).toBeGreaterThan(0);
    // What the glass study reads of her side at the same range (orders/seen.ts): hulled if any is a hole, scored if all scars.
    const { herHarm } = await import("../../src/orders/seen.ts");
    const her = w.ships.find((v) => v.id === "target")!, us = ours(w).ship;
    const harm = herHarm(her, Math.hypot(her.ship.x - us.x, her.ship.y - us.y), true);
    expect(!!harm.hulled || !!harm.scored).toBe(true);
    if (marks.some((m) => !m.scar)) expect(harm.hulled).toBeDefined();
    if (SHOTS) {
      mkdirSync(SHOTS, { recursive: true });
      await page.evaluate(() => { const d = (window as unknown as H).__deck; d.look.yaw = 90; d.look.pitch = -1; });
      await page.waitForTimeout(500);
      await page.screenshot({ path: join(SHOTS, "23-holes.png") });
    }
    expect(errors).toEqual([]);
  });
});
