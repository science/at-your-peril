import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import type { Frame } from "../../src/inspect/frame.ts";
import { frigateAtSea } from "../orders/support.ts";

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
    expect(reply.lines).toEqual(["> steer SW", "Aye aye, sir."]);
    expect(s.clock.world.order?.spec).toEqual({ kind: "steer", heading: 225 });
    expect(heard).toEqual(["steer SW", "Aye aye, sir."]);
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
