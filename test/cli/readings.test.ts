/**
 * What in the game's words is a thing to be read (docs/design/all-on-the-page.md, P2): noted by the session beside the lines, which are printed as they
 * always were, and sent to the deck page marked, to be laid on paper there.
 */
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { startVizServer, type SaidPaper, type VizServer } from "../../src/cli/viz-server.ts";
import { blocksOf } from "../../src/present/reading.ts";

const session = (level: string) => createSession(SCENARIOS[level]!.create(1, { par: false }), { scenario: level, seed: 1, autoPause: "off" });

describe("the readings among the lines handed out", () => {
  it("help, and each topic, with the topics that may be opened from it", () => {
    const s = session("sail-drill"), out = execute(s, "help landing");
    expect(s.readings).toMatchObject([{ lines: out, topics: ["cove"], buttons: [{ line: "help" }] }]);
    expect(s.readings[0]!.title).toMatch(/^Help: /);
    execute(s, "help");
    expect(s.readings[0]!.topics).toContain("landing");
    expect(s.readings[0]!.unasked).toBeUndefined();
  });

  it("the orders and the sailing directions; what the officers say is none", () => {
    const s = session("landing"), out = execute(s, "orders");
    expect(s.readings).toMatchObject([{ title: "Your orders", lines: out }]);
    execute(s, "status");
    expect(s.readings).toEqual([]);
    const r = session("raid");
    execute(r, "resume"); execute(r, "go below"); execute(r, "wait 1");
    execute(r, "directions");
    expect(r.readings[0]).toMatchObject({ choose: "directions " });
    expect(blocksOf(r.readings[0]!.lines).filter((b) => b.kind === "choice").length).toBeGreaterThan(0);
  });

  it("how a level ended, unasked, with the way out of it", () => {
    const s = session("first-command"), w = s.clock.world;
    w.convoy!.endsAt = w.t + 60;
    const out = execute(s, "wait 5");
    expect(s.dayEnded).toBe(true);
    expect(s.readings).toMatchObject([{ title: "The day is done", unasked: true, buttons: [{ line: "quit" }] }]);
    expect(s.readings[0]!.lines.join("\n")).toMatch(/Your letter to Admiral Sir Edmund Carrow.*The Admiral's answer/s);
    // What to do next is said aboard as well, and is no part of the paper.
    expect(out.at(-1) ?? "").not.toBe(s.readings[0]!.lines.at(-1));
    expect(out.join("\n")).toMatch(/Quit to leave it/);
  });

  it("the day's letters, with the question of tomorrow at the foot", () => {
    const s = session("working-up");
    execute(s, "begin out and back"); execute(s, "make sail plain sail"); execute(s, "sail the course");
    for (let i = 0; i < 6; i++) execute(s, "wait 30");
    execute(s, "that will do for today");
    expect(s.dayEnded).toBe(true);
    expect(s.readings[0]).toMatchObject({ unasked: true, buttons: [{ line: "tomorrow" }, { line: "save and quit" }] });
    execute(s, "letters");
    expect(s.readings[0]!.lines[0]).toMatch(/^A letter from/);
  });
});

interface Log { type: string; lines: string[]; kinds: string[]; papers?: SaidPaper[]; backlog?: boolean; fresh?: boolean }

describe("the readings sent to the deck page", () => {
  let server: VizServer | null = null, ws: WebSocket | null = null;
  afterEach(async () => { ws?.close(); await server?.close(); server = ws = null; });
  const connect = async (s: Session) => {
    const got: Log[] = [];
    server ??= await startVizServer(s, { port: 0, liveHz: 20 });
    ws = new WebSocket(server.wsUrl.replace("/ws", "/pov"));
    ws.on("message", (d) => got.push(JSON.parse(String(d)) as Log));
    await new Promise((ok) => ws!.once("open", ok));
    const next = async (f: (m: Log) => boolean): Promise<Log> => { for (let i = 0; i < 200; i++) { const m = got.find(f); if (m) return m; await new Promise((ok) => setTimeout(ok, 20)); } throw new Error("not sent"); };
    return { got, next, say: (line: string) => ws!.send(JSON.stringify({ type: "command", line })) };
  };

  it("marks where the reading stands, opened for a line typed on the page; the lines are whole", async () => {
    const c = await connect(session("sail-drill"));
    c.say("help sweeps");
    const m = await c.next((x) => x.type === "log" && !!x.papers);
    expect(m.papers).toMatchObject([{ at: 1, n: 1, open: true }]);
    expect(m.papers![0]!.title).toMatch(/^Help: /);
    expect(m.lines[1]).toMatch(/^SWEEPS/);
  });

  it("a page come later is told of the papers, and none is laid before it", async () => {
    const s = session("sail-drill"), first = await connect(s);
    first.say("help sweeps");
    await first.next((x) => !!x.papers);
    ws!.close();
    const m = await (await connect(s)).next((x) => !!x.backlog);
    expect(m.papers).toHaveLength(1);
    expect(m.papers![0]!.open).toBeUndefined();
    expect(m.lines[m.papers![0]!.at]).toMatch(/^SWEEPS/);
  });

  it("the terminal's own readings are not laid over the deck unless nobody asked for them", async () => {
    const s = session("first-command"), c = await connect(s);
    server!.log(execute(s, "help sweeps"), true, { typed: "terminal" });
    expect((await c.next((x) => !!x.papers)).papers![0]!.open).toBeUndefined();
    c.got.length = 0;
    s.clock.world.convoy!.endsAt = s.clock.world.t + 60;
    server!.log(execute(s, "wait 5"), true, { typed: "terminal" });
    expect((await c.next((x) => !!x.papers)).papers![0]!.open).toBe(true);
  });

  it("lines that are read and not said, between levels, come as one paper", async () => {
    const s = session("sail-drill"), c = await connect(s);
    const lines = ["", "THE EVENING", "", "She lies in the cove.", "", "What now?", "  1. Go in.", "  2. Come away.", "", "(Choose 1 or 2.)"];
    server!.log(lines, true, { paper: { title: "The evening", choose: "" } });
    const m = await c.next((x) => !!x.papers);
    expect(m.papers).toMatchObject([{ at: 0, n: lines.length, open: true, choose: "", title: "The evening" }]);
  });

  it("says whether the level has just begun, so that his orders are laid before him once", async () => {
    const s = session("landing"), c = await connect(s);
    expect((await c.next((x) => x.type === "hello")).fresh).toBe(true);
    ws!.close();
    execute(s, "wait 1"); tick(s, 0);
    expect((await (await connect(s)).next((x) => x.type === "hello")).fresh).toBeUndefined();
  });
});
