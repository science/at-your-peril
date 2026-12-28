/** The pages up before any level is begun, and between levels (docs/design/all-on-the-page.md, P3): the deck page told that he is not aboard, and the paper that lies before him. */
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { betweenPaper } from "../../src/cli/between.ts";
import { menuLines, newLevelRecord } from "../../src/cli/levels.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession } from "../../src/cli/session.ts";
import { startVizServer, type SaidPaper, type VizServer } from "../../src/cli/viz-server.ts";

interface Msg { type: string; ashore?: boolean; fresh?: boolean; lines?: string[]; papers?: SaidPaper[] }

describe("the pages with no level begun", () => {
  let server: VizServer | null = null;
  const open: WebSocket[] = [];
  afterEach(async () => { for (const ws of open.splice(0)) ws.close(); await server?.close(); server = null; });
  const connect = async (path = "/pov") => {
    const got: Msg[] = [], ws = new WebSocket(server!.wsUrl.replace("/ws", path));
    open.push(ws);
    ws.on("message", (d) => got.push(JSON.parse(String(d)) as Msg));
    await new Promise((ok) => ws.once("open", ok));
    const next = async (f: (m: Msg) => boolean): Promise<Msg> => { for (let i = 0; i < 200; i++) { const m = got.find(f); if (m) return m; await new Promise((ok) => setTimeout(ok, 20)); } throw new Error("not sent"); };
    return { got, next, say: (line: string) => ws.send(JSON.stringify({ type: "command", line })) };
  };
  const menu = menuLines(newLevelRecord(), null);
  const session = () => createSession(SCENARIOS["sail-drill"]!.create(1, { par: false }), { scenario: "sail-drill", seed: 1, autoPause: "off" });

  it("a page opened at the menu finds the menu lying before him, and what he answers is taken", async () => {
    const said: string[] = [];
    server = await startVizServer(null, { port: 0, liveHz: 20, onLine: async (l) => { said.push(l); } });
    server.log(menu, false, { typed: "terminal", paper: betweenPaper(menu)! });
    const c = await connect();
    expect((await c.next((m) => m.type === "hello")).ashore).toBe(true);
    expect((await c.next((m) => m.type === "log")).papers).toMatchObject([{ title: "The levels", open: true, choose: "" }]);
    c.say("2");
    for (let i = 0; i < 100 && !said.length; i++) await new Promise((ok) => setTimeout(ok, 20));
    expect(said).toEqual(["2"]);
    expect(c.got.some((m) => m.type === "pov" || m.type === "chart")).toBe(false);
  });

  it("the level begun is shown to the pages already open, both of them; and left, he is ashore again", async () => {
    server = await startVizServer(null, { port: 0, liveHz: 20 });
    const c = await connect(), god = await connect("/ws");
    await c.next((m) => m.type === "hello");
    c.got.length = 0;
    server.use(session());
    const hello = await c.next((m) => m.type === "hello");
    expect(hello.ashore).toBeUndefined();
    expect(hello.fresh).toBe(true);
    await c.next((m) => m.type === "pov"); await c.next((m) => m.type === "chart"); await god.next((m) => m.type === "hello"); await god.next((m) => m.type === "live");
    c.got.length = 0;
    server.use(null);
    expect((await c.next((m) => m.type === "hello")).ashore).toBe(true);
    // A paper that was closed by the level is not laid open to a page that comes in the next one.
    server.log(menu, false, { typed: "page", paper: betweenPaper(menu)! });
    server.use(session());
    const late = await connect();
    expect((await late.next((m) => m.type === "log")).papers![0]!.open).toBeUndefined();
  });
});
