import { lookInLevel } from "../../src/cli/look-in-level.ts";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { lineKinds, startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import type { Frame } from "../../src/inspect/frame.ts";
import type { PovFrame } from "../../src/present/captain-frame.ts";
import type { ChartFrame } from "../../src/present/chart-frame.ts";
import type { ChartCoast } from "../../src/present/chart-coast.ts";
import type { LandSheet } from "../../src/present/land.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { PILOTS_ENTRY } from "../../src/coast/pilots-bay.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import type { ShipShape } from "../../src/ship/shape.ts";
import { frigateAtSea } from "../orders/support.ts";
import { addVessel, ours, stepWorld } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";

type Msg = { type: string; [k: string]: unknown };

/** A page stand-in: collects every message from the server. */
async function connect(url: string) {
  const ws = new WebSocket(url);
  const msgs: Msg[] = [];
  ws.on("message", (data) => msgs.push(JSON.parse(String(data)) as Msg));
  await new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); });
  const waitFor = async (pred: (m: Msg) => boolean, ms = 3000): Promise<Msg> => {
    const end = Date.now() + ms;
    for (;;) {
      const m = msgs.find(pred);
      if (m) return m;
      if (Date.now() > end) throw new Error(`timed out; got ${msgs.map((x) => x.type).join(",")}`);
      await new Promise((r) => setTimeout(r, 20));
    }
  };
  return { ws, msgs, waitFor };
}

const frames = (msgs: Msg[]) => msgs.filter((m) => m.type === "frames").flatMap((m) => m.frames as Frame[]);

let server: VizServer | null = null;
afterEach(async () => { await server?.close(); server = null; });

describe("a level begun from the menu", () => {
  it("is announced before anything is said in it: the page puts away its papers at that, and the first of this one went with them (2026-12-31)", async () => {
    server = await startVizServer(null, { port: 0 });
    const page = await connect(server.wsUrl.replace(/\/ws$/, "/pov")); await page.waitFor((m) => m.type === "hello");
    const s = createSession(frigateAtSea(), { scenario: "learn-talk", seed: 1 }); server.use(s); server.log(["The first thing said in it."], false, { typed: "terminal" });
    await page.waitFor((m) => m.type === "log" && String((m.lines as string[])[0]).startsWith("The first"));
    const at = (f: (m: Msg) => boolean) => page.msgs.findIndex(f); expect(at((m) => m.type === "hello" && m.scenario === "learn-talk")).toBeGreaterThan(-1);
    expect(at((m) => m.type === "hello" && m.scenario === "learn-talk")).toBeLessThan(at((m) => m.type === "log" && String((m.lines as string[])[0]).startsWith("The first")));
  });
});

describe("the alerts sent to both pages (T145)", () => {
  it("each page is told the open alerts as it connects, and again when they change", async () => {
    const w = frigateAtSea({ heading: 90 });
    const s = createSession(w);
    server = await startVizServer(s, { port: 0 });
    const god = await connect(server.wsUrl), deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    for (const p of [god, deck]) expect((await p.waitFor((m) => m.type === "alerts")).alerts).toEqual([]);
    w.officers.inquiry = { kind: "spares-below", role: "first-lieutenant", nature: "objective", facts: {}, proposal: { kind: "bend", up: true } as never, at: w.t, matter: "spares" };
    for (const p of [god, deck]) {
      const m = await p.waitFor((x) => x.type === "alerts" && (x.alerts as unknown[]).length === 1);
      expect(m.alerts).toMatchObject([{ kind: "question", who: "First lieutenant", answers: ["yes", "no"] }]);
    }
    god.ws.close(); deck.ws.close();
  });
});

describe("the visualizer's live link", () => {
  it("greets a page with what it is watching, and the history so far", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }), { scenario: "test", seed: 1 });
    server = await startVizServer(s, { port: 0 });
    execute(s, "steer S");
    execute(s, "wait 1");
    const page = await connect(server.wsUrl);
    const hello = await page.waitFor((m) => m.type === "hello");
    expect(hello).toMatchObject({ scenario: "test", seed: 1, v: 1 });
    const history = (await page.waitFor((m) => m.type === "frames")).frames as Frame[];
    expect(history.length).toBeGreaterThanOrEqual(30); // kept every 2 s of game time, and every event
    expect(history.at(-1)!.t).toBe(60);
    page.ws.close();
  });

  it("streams the state while the clock runs in real time", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    execute(s, "steer S");
    const live = await page.waitFor((m) => m.type === "live");
    expect((live.frame as Frame).t).toBe(0);
    tick(s, 1); // two steps at ×1
    await page.waitFor((m) => m.type === "live" && (m.frame as Frame).t === 1);
    page.ws.close();
  });

  it("sends a whole 'next' as a batch of frames, with every event, when it finishes", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    server = await startVizServer(s, { port: 0 });
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    execute(s, "steer S");
    execute(s, "next"); // a course with no distance has no end: the officer asks first
    execute(s, "yes");
    await page.waitFor((m) => m.type === "frames" && (m.frames as Frame[]).some((f) => f.events.some((e) => e.type === "OrderCompleted")));
    const all = frames(page.msgs);
    const t = all.map((f) => f.t);
    expect(t).toEqual([...t].sort((a, b) => a - b));
    expect(all.some((f) => f.events.some((e) => e.type === "OrderCompleted"))).toBe(true);
    page.ws.close();
  });

  it("takes commands from the page and answers with the officers' replies", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    const heard: string[] = [];
    server = await startVizServer(s, { port: 0, onCommand: (line, out) => heard.push(line, ...out) });
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    page.ws.send(JSON.stringify({ type: "command", line: "steer SW" }));
    const reply = await page.waitFor((m) => m.type === "log");
    expect(reply.lines).toEqual(["> steer SW", "Master: Aye aye, sir."]);
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 225 });
    expect(heard).toEqual(["steer SW", "Master: Aye aye, sir."]);
    page.ws.close();
  });

  it("hands every line a page sends to the terminal's loop when it takes them, so quit and the menu work as typed there (the user's UAT, 2026-12-17)", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    const taken: string[] = [];
    server = await startVizServer(s, { port: 0, onLine: async (line) => { taken.push(line); } });
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    page.ws.send(JSON.stringify({ type: "command", line: "quit" }));
    await new Promise((r) => setTimeout(r, 200));
    expect(taken).toEqual(["quit"]);
    expect(s.quit).toBe(false);
    page.ws.close();
  });

  it("without a terminal's loop, says plainly that a game quit from the page goes on at the terminal", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    server = await startVizServer(s, { port: 0 });
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    page.ws.send(JSON.stringify({ type: "command", line: "quit" }));
    const reply = await page.waitFor((m) => m.type === "log" && (m.lines as string[]).some((l) => /terminal/.test(l)));
    expect((reply.lines as string[]).join(" ")).toMatch(/Level ended/);
    page.ws.close();
  });

  it("runs her ahead on request and sends the prediction ghost, refreshed as she sails", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }), { autoPause: false });
    server = await startVizServer(s, { port: 0, liveHz: 50 });
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    page.ws.send(JSON.stringify({ type: "ghost", seconds: 60 }));
    const first = await page.waitFor((m) => m.type === "ghost");
    const pts = first.points as { t: number }[];
    expect(first.t).toBe(0);
    expect(pts.at(-1)!.t).toBe(60);
    expect(s.clock.world.t).toBe(0); // the game itself has not moved
    execute(s, "wait 1");
    const next = await page.waitFor((m) => m.type === "ghost" && m.t === 60, 4000);
    expect((next.points as { t: number }[]).at(-1)!.t).toBe(120);
    page.ws.close();
  });

  it("passes the terminal's lines on to the page", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    server = await startVizServer(s, { port: 0 });
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    server.log(["Aye aye, sir."]);
    expect((await page.waitFor((m) => m.type === "log")).lines).toEqual(["Aye aye, sir."]);
    page.ws.close();
  });

  it("serves the page itself", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-viz-"));
    writeFileSync(join(dir, "index.html"), "<!doctype html><title>God View</title>");
    const s = createSession(frigateAtSea());
    server = await startVizServer(s, { port: 0, staticDir: dir });
    const res = await fetch(server.url);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    expect(await res.text()).toMatch(/God View/);
    expect((await fetch(`${server.url}../../etc/passwd`)).status).not.toBe(200);
  });
});

describe("the visualizer at the close of a day of working up", () => {
  const result = { trial: "narrows", title: "The narrows", accomplished: true, grade: "creditable" as const, reason: null, elapsed: 3000, penalties: 0, total: 3000, touches: 0, par: 2800, limit: 5400, splits: [] };

  it("a command that changes the world with the clock stopped still reaches the page: the letters", async () => {
    const { createBoard } = await import("../../src/exercise/board.ts");
    const s = createSession(createBoard(1, { par: false }), { scenario: "working-up", seed: 1 });
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "live");
    await new Promise((r) => setTimeout(r, 200)); // past the first refresh, so only the command can send another
    s.clock.world.board!.results.push(result);
    execute(s, "that will do for today"); // no step: the clock stays stopped
    const live = await page.waitFor((m) => m.type === "live" && !!(m.frame as Frame).board?.ended);
    expect((live.frame as Frame).board!.letters!.map((l) => l.from)).toEqual(["the Port Admiral"]);
    page.ws.close();
  });

  it("the next day is a new world: the page is greeted again and its history starts afresh", async () => {
    const { createBoard } = await import("../../src/exercise/board.ts");
    const s = createSession(createBoard(1, { par: false }), { scenario: "working-up", seed: 1 });
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    execute(s, "wait 2");
    s.clock.world.board!.results.push(result);
    execute(s, "that will do for today");
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    const n = page.msgs.length;
    execute(s, "tomorrow");
    execute(s, "wait 1");
    await page.waitFor((m) => page.msgs.indexOf(m) >= n && m.type === "hello");
    const after = page.msgs.slice(page.msgs.findIndex((m, i) => i >= n && m.type === "hello"));
    const fresh = frames(after);
    expect(fresh.length).toBeGreaterThan(0);
    expect(fresh.every((f) => f.t <= 60)).toBe(true); // only the new day's frames
    const live = await page.waitFor((m) => page.msgs.indexOf(m) >= n && m.type === "live" && (m.frame as Frame).board?.day === 2);
    expect((live.frame as Frame).board!.ended).toBe(false);
    page.ws.close();
  });
});

describe("the visualizer across the level menu (docs/design/level-menu.md)", () => {
  it("follows the next level's session: the page is greeted with the new scenario, and its orders go to the new game", async () => {
    const first = createSession(frigateAtSea({ heading: 90 }), { scenario: "demo", seed: 1 });
    server = await startVizServer(first, { port: 0, liveHz: 20 });
    execute(first, "wait 1");
    const page = await connect(server.wsUrl);
    await page.waitFor((m) => m.type === "hello");
    execute(first, "quit");

    // At the menu: the game is over, so an order from the page is told where to choose.
    page.ws.send(JSON.stringify({ type: "command", line: "steer SW" }));
    const told = await page.waitFor((m) => m.type === "log");
    expect((told.lines as string[]).join("\n")).toMatch(/choose a level in the terminal/i);

    const n = page.msgs.length;
    const next = createSession(frigateAtSea({ heading: 180 }), { scenario: "narrows", seed: 2 });
    server.use(next);
    const hello = await page.waitFor((m) => page.msgs.indexOf(m) >= n && m.type === "hello");
    expect(hello).toMatchObject({ scenario: "narrows", seed: 2 });
    page.ws.send(JSON.stringify({ type: "command", line: "steer SW" }));
    await page.waitFor((m) => page.msgs.indexOf(m) >= n && m.type === "log" && (m.lines as string[])[0] === "> steer SW");
    expect(ours(next.clock.world).order?.spec).toEqual({ kind: "steer", heading: 225 });
    expect(first.observers).toHaveLength(0); // the old game is no longer watched
    page.ws.close();
  });
});

describe("the captain's view's channel (the-captains-view.md, CV5)", () => {
  it("greets the deck page and sends it the captain's frame, never the god view's", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }), { scenario: "test", seed: 1 });
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    expect(await deck.waitFor((m) => m.type === "hello")).toMatchObject({ scenario: "test", seed: 1 });
    const shapes = (await deck.waitFor((m) => m.type === "shapes")).shapes as Record<string, ShipShape>;
    expect(Object.keys(shapes)).toEqual(expect.arrayContaining(["apollo", "albatross", "sail"]));
    expect(shapes.apollo!.sails.length).toBeGreaterThan(10);
    const first = await deck.waitFor((m) => m.type === "pov");
    const frame = first.frame as PovFrame;
    expect(frame.own.shape).toBe("apollo");
    expect(typeof first.rate).toBe("number");
    expect(typeof first.paused).toBe("boolean");
    // No god-view message ever reaches it, and its frames carry no position on the earth.
    execute(s, "wait 1");
    tick(s, 1);
    await deck.waitFor((m) => m.type === "pov" && (m.frame as PovFrame).t > 0);
    expect(deck.msgs.some((m) => m.type === "frames" || m.type === "live")).toBe(false);
    expect(JSON.stringify(deck.msgs)).not.toMatch(/"pose"|"origin"|"current"/);
    deck.ws.close();
  });

  it("sends the deck page the chart when it connects, and again only when the chart changes (the-chart-table.md, CT6)", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }), { scenario: "test", seed: 1 });
    server = await startVizServer(s, { port: 0, liveHz: 50 });
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    const first = (await deck.waitFor((m) => m.type === "chart")).chart as ChartFrame;
    expect(first.captain).toEqual({ at: "deck", to: null });
    // The clock runs a few seconds: the chart is paper and is not sent again.
    for (let i = 0; i < 5; i++) { execute(s, "wait 1"); tick(s, 1); await new Promise((r) => setTimeout(r, 40)); }
    expect(deck.msgs.filter((m) => m.type === "chart")).toHaveLength(1);
    s.clock.paused = false; // the walk takes time (T231)
    execute(s, "go below");
    execute(s, "wait 1");
    tick(s, 1);
    const moved = (await deck.waitFor((m) => m.type === "chart" && ((m.chart as ChartFrame).captain.to === "below" || (m.chart as ChartFrame).captain.at === "below"))).chart as ChartFrame;
    expect(moved.pencil.some((p) => p.kind === "position")).toBe(true);
    deck.ws.close();
  });

  it("greets the god view with the chart's errors where the coast has a period chart, and none on the fixture bay (the-coast.md, CS10)", async () => {
    server = await startVizServer(createSession(raidLevel(1), { scenario: "raid", seed: 1 }), { port: 0 });
    const page = await connect(server.wsUrl);
    const hello = await page.waitFor((m) => m.type === "hello");
    expect((hello.chartErrors as unknown[]).length).toBeGreaterThan(100);
    expect((hello.bottomErrors as unknown[]).length).toBeGreaterThan(5);
    page.ws.close();
    await server.close();
    // The anchorage's fixture bay keeps its own soundings; the landing's has a period chart (COVE_CHART).
    server = await startVizServer(createSession(anchorageLevel(1), { scenario: "anchorage", seed: 1 }), { port: 0 });
    const bay = await connect(server.wsUrl);
    expect((await bay.waitFor((m) => m.type === "hello")).chartErrors).toBeUndefined();
    bay.ws.close();
  });

  it("sends the deck page the chart's coast once as it connects, and none on the open sea (the-coast.md, CS9)", async () => {
    const s = createSession(landingLevel(1), { scenario: "landing", seed: 1 });
    server = await startVizServer(s, { port: 0, liveHz: 50 });
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    const coast = (await deck.waitFor((m) => m.type === "chart-coast")).coast as ChartCoast;
    expect(coast.soundings.length).toBeGreaterThan(0);
    // And the land, once, for the quarterdeck to draw (CS11), placed by each captain's frame.
    const land = (await deck.waitFor((m) => m.type === "land")).land as LandSheet;
    expect(land.height.length).toBe(land.cols * land.rows);
    expect(((await deck.waitFor((m) => m.type === "pov")).frame as PovFrame).land).toBeDefined();
    expect(coast.shore.length).toBeGreaterThan(0);
    for (let i = 0; i < 3; i++) { execute(s, "wait 1"); tick(s, 1); await new Promise((r) => setTimeout(r, 40)); }
    expect(deck.msgs.filter((m) => m.type === "chart-coast")).toHaveLength(1);
    expect(deck.msgs.filter((m) => m.type === "land")).toHaveLength(1);
    deck.ws.close();
    await server.close();
    server = await startVizServer(createSession(frigateAtSea({ heading: 90 })), { port: 0, liveHz: 50 });
    const open = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    await open.waitFor((m) => m.type === "chart");
    expect(open.msgs.some((m) => m.type === "chart-coast" || m.type === "land")).toBe(false);
    open.ws.close();
  });

  it("sends the chart after a command that changes it, before the next step (the eraser, going below)", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }), { scenario: "test", seed: 1 });
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    await deck.waitFor((m) => m.type === "chart");
    s.clock.paused = false; // the walk takes time (T231)
    deck.ws.send(JSON.stringify({ type: "command", line: "go below" }));
    await deck.waitFor((m) => m.type === "chart" && (m.chart as ChartFrame).captain.to === "below");
    deck.ws.close();
  });

  it("keeps the lines he has ruled on the chart, and gives them back to a page loaded again; a new game has none (the pilot's channel from the page, 2026-12-28)", async () => {
    const game = () => createSession(frigateAtSea({ heading: 90 }), { scenario: "test", seed: 1 });
    server = await startVizServer(game(), { port: 0, liveHz: 20 });
    const pov = server.wsUrl.replace(/\/ws$/, "/pov"), a = await connect(pov), b = await connect(pov);
    expect((await a.waitFor((m) => m.type === "legs")).legs).toEqual([]);
    const legs = [{ id: "3", a: { lat: 48.6, lon: -2.4 }, b: { lat: 48.7, lon: -2.5 } }];
    a.ws.send(JSON.stringify({ type: "legs", legs }));
    // The other page that is open has them too; and the one that ruled them is not told what it knows.
    await b.waitFor((m) => m.type === "legs" && (m.legs as unknown[]).length === 1);
    expect(a.msgs.filter((m) => m.type === "legs")).toHaveLength(1);
    a.ws.close();
    const again = await connect(pov);
    expect((await again.waitFor((m) => m.type === "legs")).legs).toEqual(legs);
    // What is no line is not kept.
    again.ws.send(JSON.stringify({ type: "legs", legs: [{ id: "4", a: { lat: "x", lon: 0 }, b: null }] }));
    again.ws.send(JSON.stringify({ type: "command", line: "status" }));
    await again.waitFor((m) => m.type === "log" && (m.lines as string[])[0] === "> status");
    again.msgs.length = 0;
    server.use(game());
    expect((await again.waitFor((m) => m.type === "legs")).legs).toEqual([]);
    const late = await connect(pov);
    expect((await late.waitFor((m) => m.type === "legs")).legs).toEqual([]);
    // A day taken up again has the lines that were kept with it, as they were ruled; from a file, so what is none is passed over.
    late.msgs.length = 0;
    server.rule(legs);
    expect((await late.waitFor((m) => m.type === "legs")).legs).toEqual(legs);
    expect(server.ruled()).toEqual(legs);
    server.rule([{ id: "x" }]);
    expect(server.ruled()).toEqual(legs);
    server.use(game());
    expect(server.ruled()).toEqual([]);
    for (const p of [b, again, late]) p.ws.close();
  });

  it("takes orders typed in the deck page, and tells both pages the reply", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const god = await connect(server.wsUrl);
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    await deck.waitFor((m) => m.type === "hello");
    deck.ws.send(JSON.stringify({ type: "command", line: "steer S" }));
    await deck.waitFor((m) => m.type === "log" && (m.lines as string[])[0] === "> steer S");
    await god.waitFor((m) => m.type === "log" && (m.lines as string[])[0] === "> steer S");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 180 });
    god.ws.close();
    deck.ws.close();
  });

  it("has the master say where two marks' bearings cross, taken by the glass, and sends the chart they are ruled on (the-pilots-channel.md, PC5)", async () => {
    const w = pilotsLevel(1);
    Object.assign(ours(w).ship, PILOTS_ENTRY, { heading: 168.75, u: 2, v: 0 });
    w.t = 8.25 * 3600;
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: false });
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    await deck.waitFor((m) => m.type === "chart");
    deck.ws.send(JSON.stringify({ type: "study", line: "study spire steady" }));
    await deck.waitFor((m) => m.type === "chart" && (m.chart as ChartFrame).pencil.some((p) => p.kind === "bearing" && p.name === "ruined spire"));
    expect(deck.msgs.filter((m) => m.type === "log" && !m.backlog)).toEqual([]);
    deck.ws.send(JSON.stringify({ type: "study", line: "study tree steady" }));
    const said = await deck.waitFor((m) => m.type === "log" && !m.backlog);
    expect((said.lines as string[]).join(" ")).toMatch(/lone tree bears .* It crosses with the ruined spire/);
    deck.ws.close();
  });

  it("says what the glass has made out of a harbour looked into, as he would be told it, and no more than that (T312)", async () => {
    const w = lookInLevel("brehat", 1, { day: 3, t: 25_200, wind: { from: 250, kn: 9 }, contents: { guns: true, soldiers: 1, lying: "privateer" } }), s = createSession(w, { scenario: "look-in", seed: 1, autoPause: false });
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov")); await deck.waitFor((m) => m.type === "pov");
    deck.ws.send(JSON.stringify({ type: "study", line: "study vessel found" }));
    const said = await deck.waitFor((m) => m.type === "log" && !m.backlog); expect((said.lines as string[]).join(" ")).toMatch(/Through the glass: Two masts over the land.*Her hull is not to be seen/); expect((said.lines as string[]).join(" ")).not.toMatch(/study vessel/);
    deck.ws.close();
  });

  it("takes a study from the deck page quietly: kept in the command log, on her in the frame, nothing said (the glass study)", async () => {
    const w = frigateAtSea({ seed: 1 }), me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: 270, speedKn: 5, x: me.x, y: me.y - 1852, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    for (const v of w.ships) delete v.known;
    for (let i = 0; i < 60; i++) stepWorld(w);
    const s = createSession(w, { scenario: "study", seed: 1, autoPause: false }); // the clock stopped: the study must still reach the page
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    await deck.waitFor((m) => m.type === "pov");
    await new Promise((r) => setTimeout(r, 300)); // past the first pictures sent as the page connects
    deck.ws.send(JSON.stringify({ type: "study", line: "study brig steady" }));
    await deck.waitFor((m) => m.type === "pov" && !!(m.frame as PovFrame).things.find((t) => t.id === "brig")?.study);
    expect(s.history.map((h) => h.line)).toEqual(["study brig steady"]);
    deck.ws.send(JSON.stringify({ type: "study", line: "steer S" }));
    await new Promise((r) => setTimeout(r, 200));
    expect(s.history.map((h) => h.line)).toEqual(["study brig steady"]);
    expect(deck.msgs.filter((m) => m.type === "log")).toEqual([]);
    deck.ws.close();
  });

  it("tells a deck page opened late, or reloaded, everything said before it came", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    server.log(["Thick weather: HMS Apollo under topsails off the Start."]);
    server.log(["[08:05] Officer of the watch: We have lost No. 1 buoy in the fog, sir."]);
    const deck = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    const said = await deck.waitFor((m) => m.type === "log");
    expect(said).toMatchObject({ backlog: true, lines: ["Thick weather: HMS Apollo under topsails off the Start.", "[08:05] Officer of the watch: We have lost No. 1 buoy in the fog, sir."] });
    deck.ws.close();
  });

  it("says of each line who it is from, the captain, an officer or the ship, and whether it answers an order", () => {
    expect(lineKinds(["> steer S", "Master: Aye aye, sir.", "08:00 | S (180°) | 4.0 kn", "Orders: steer S"], true))
      .toEqual(["captain", "officer-reply", "ship-reply", "ship-reply"]);
    expect(lineKinds(["[08:05] Officer of the watch: We have lost No. 1 buoy in the fog, sir.", "⚑ Master: Shall I set the studding sails? (yes; no; or a new order)", "⚑ Answer the first lieutenant: yes; no; or a new order", "Time ×100.", "Thick weather: HMS Apollo under topsails."], false))
      .toEqual(["officer", "officer", "officer", "ship", "ship"]);
  });

  it("sends each line's kind with it, to the deck page and in what it tells a page that comes late", async () => {
    const s = createSession(frigateAtSea({ heading: 90 }));
    server = await startVizServer(s, { port: 0, liveHz: 20 });
    const early = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    await early.waitFor((m) => m.type === "hello");
    server.log(["> wait 1"]);
    server.log(["Officer of the watch: Aye aye, sir.", "Time ×1."], true);
    const told = await early.waitFor((m) => m.type === "log" && (m.lines as string[])[0] === "Officer of the watch: Aye aye, sir.");
    expect(told.kinds).toEqual(["officer-reply", "ship-reply"]);
    const late = await connect(server.wsUrl.replace(/\/ws$/, "/pov"));
    const said = await late.waitFor((m) => m.type === "log");
    expect(said).toMatchObject({ backlog: true, kinds: ["captain", "officer-reply", "ship-reply"] });
    early.ws.close();
    late.ws.close();
  });

  it("serves the deck page at /deck/ and the god view at /", async () => {
    const god = mkdtempSync(join(tmpdir(), "viz-")), deckDir = mkdtempSync(join(tmpdir(), "deck-"));
    writeFileSync(join(god, "index.html"), "<p>god view</p>");
    writeFileSync(join(deckDir, "index.html"), "<p>the deck</p>");
    server = await startVizServer(createSession(frigateAtSea()), { port: 0, staticDir: god, deckDir });
    expect(await (await fetch(server.url)).text()).toBe("<p>god view</p>");
    expect(await (await fetch(`${server.url}deck/`)).text()).toBe("<p>the deck</p>");
  });

  it("says how to build a page that is not built, rather than a bare 404", async () => {
    const god = mkdtempSync(join(tmpdir(), "viz-")), deckDir = mkdtempSync(join(tmpdir(), "deck-"));
    server = await startVizServer(createSession(frigateAtSea()), { port: 0, staticDir: god, deckDir });
    const deck = await fetch(`${server.url}deck`);
    expect(deck.status).toBe(404);
    expect(await deck.text()).toMatch(/not built: run npm run deck:build/);
    expect(await (await fetch(server.url)).text()).toMatch(/not built: run npm run viz:build/);
  });

  it("keeps a deck page's graphics bench results as a file in the bench folder, and says where", async () => {
    const dir = mkdtempSync(join(tmpdir(), "bench-"));
    const s = createSession(frigateAtSea({ heading: 90 }));
    server = await startVizServer(s, { port: 0, benchDir: dir });
    const body = { kind: "deck-bench", cases: [{ name: "ahead", fps: 58 }] };
    const res = await fetch(`${server.url}deck/bench`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    expect(res.status).toBe(200);
    const { saved } = (await res.json()) as { saved: string };
    expect(saved.startsWith(dir)).toBe(true);
    expect(saved).toMatch(/deck-bench-.*\.json$/);
    expect(JSON.parse(readFileSync(saved, "utf8"))).toEqual(body);
    const bad = await fetch(`${server.url}deck/bench`, { method: "POST", body: "not json" });
    expect(bad.status).toBe(400);
  });
});
