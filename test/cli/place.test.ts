/** One address (docs/design/all-on-the-page.md, P4): the game says which page he should be at, with what is to be read before he goes on. */
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { sceneHandler } from "../../src/cli/scene-server.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession } from "../../src/cli/session.ts";
import { startVizServer, type VizServer } from "../../src/cli/viz-server.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { CHART, DECK, SCENE } from "../../src/present/place.ts";

interface Msg { type: string; to?: string; read?: { title: string; lines: string[] }; ashore?: boolean }

describe("the deck page told where he is", () => {
  let server: VizServer | null = null;
  const open: WebSocket[] = [];
  afterEach(async () => { for (const ws of open.splice(0)) ws.close(); await server?.close(); server = null; });
  const connect = async () => {
    const got: Msg[] = [], ws = new WebSocket(server!.wsUrl.replace("/ws", "/pov"));
    open.push(ws);
    ws.on("message", (d) => got.push(JSON.parse(String(d)) as Msg));
    await new Promise((ok) => ws.once("open", ok));
    const next = async (f: (m: Msg) => boolean): Promise<Msg> => { for (let i = 0; i < 200; i++) { const m = got.find(f); if (m) return m; await new Promise((ok) => setTimeout(ok, 20)); } throw new Error("not sent"); };
    return { got, next, goes: () => got.filter((m) => m.type === "go") };
  };
  const session = () => createSession(SCENARIOS["sail-drill"]!.create(1, { par: false }), { scenario: "sail-drill", seed: 1, autoPause: "off" });

  it("as it changes, and on coming; and nothing of it while the deck is the place", async () => {
    server = await startVizServer(null, { port: 0, liveHz: 20 });
    const c = await connect();
    await c.next((m) => m.type === "hello");
    server.place(DECK); server.place(SCENE); server.place(SCENE); server.place(DECK);
    server.log(["done"]);
    await c.next((m) => m.type === "log");
    expect(c.goes().map((m) => m.to)).toEqual([SCENE, DECK]);
    server.place(CHART);
    const late = await connect();
    await late.next((m) => m.type === "log");
    expect(late.goes().map((m) => m.to)).toEqual([CHART]);
  });

  it("what is to be read first goes with it, to a page that comes late too, until he has gone on", async () => {
    server = await startVizServer(null, { port: 0, liveHz: 20 });
    const letter = { title: "The letter", lines: ["Sir,", "Yours."] };
    server.place(CHART, letter);
    const c = await connect();
    expect(await c.next((m) => m.type === "go")).toMatchObject({ to: CHART, read: letter });
    server.place(CHART);
    await c.next((m) => m.type === "go" && !m.read);
    // Before a level: laid there again after the page is greeted with the level, while her clock has not run.
    server.place(DECK, letter);
    server.use(session());
    await c.next((m) => m.type === "hello" && !m.ashore);
    for (let i = 0; i < 100 && c.got.at(-1)!.type !== "alerts"; i++) await new Promise((ok) => setTimeout(ok, 20));
    const after = c.got.slice(c.got.findIndex((m) => m.type === "hello" && !m.ashore));
    expect(after.find((m) => m.type === "go")).toMatchObject({ to: DECK, read: letter });
  });
});

describe("the pages of the scenes told where he is", () => {
  let http: Server | null = null;
  afterEach(async () => { await new Promise((ok) => (http ? http.close(ok) : ok(null))); http = null; });
  it("by asking, and by the way in", async () => {
    let at = CHART;
    const dir = mkdtempSync(join(tmpdir(), "ayp-place-"));
    writeFileSync(join(dir, "scene.html"), "scene"); writeFileSync(join(dir, "week.html"), "week");
    const handle = sceneHandler({ dir, at: () => null, say: async () => {}, where: () => at });
    http = createServer((req, res) => { if (!handle(req, res)) res.writeHead(200).end("the deck"); });
    await new Promise<void>((ok) => http!.listen(0, "127.0.0.1", ok));
    const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
    expect(await (await fetch(`${url}/scene/where`)).json()).toEqual({ to: CHART });
    expect(await (await fetch(`${url}/scene/`)).text()).toBe("week");
    at = DECK;
    const r = await fetch(`${url}/scene/`);
    expect(await r.text()).toBe("the deck");
  });
});

describe("what is to be read before he goes on, in the career", () => {
  const kept = (c: Partial<Career>) => { const store = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-place-"))); store.save({ ...newCareer("Hale"), ...c }); return store; };
  const at = (c: Partial<Career>) => openCareer(kept(c));
  const first = (r: { lines: string[]; read?: number }) => r.lines.slice(0, r.read ?? 0).join("\n");
  const week = (more: object = {}) => ({ path: ["a-particular-service" as const], service: { part: "week" as const, landed: "landed" as const, week: createWeek(3), ...more } });

  it("the evening after a day that the chart does not tell of; and not one that it does", () => {
    const r = at(week({ evening: "First lieutenant: The masthead saw lanterns." }));
    expect(first(r)).toMatch(/THE EVENING[\s\S]*lanterns\./);
    expect(first(r)).not.toMatch(/THE MORNING OF/);
    expect(at(week()).read).toBeUndefined();
    const store = kept(week());
    flowLine(openCareer(store).flow, "lie in the offing");
    const c = store.load()!;
    store.save({ ...c, service: { ...c.service!, evening: c.service!.week!.log.at(-1)!.words } });
    const next = openCareer(store);
    expect(next.lines.join("\n")).toMatch(/THE EVENING/);
    expect(next.read).toBeUndefined();
  });

  it("the week's report, before the night of the pickup", () => {
    const { flow } = at(week());
    let r = flowLine(flow, "lie in the offing");
    for (let i = 0; i < 9 && !r.then; i++) r = flowLine(flow, "lie in the offing");
    expect(r.then).toMatchObject({ level: "pickup" });
    expect(first(r)).toMatch(/THE EVENING[\s\S]*THE WEEK'S END/);
  });

  it("the letter for a mission skipped", () => {
    const { flow } = at({ missions: { "first-command": { attempts: 1, honest: true, outcome: "empty" } } as unknown as Career["missions"] });
    const r = flowLine(flow, "2");
    expect(first(r)).toMatch(/skipped, and taken to have gone fairly well[\s\S]*Gazette/);
    expect(first(r)).not.toMatch(/THE SUMMONS/);
  });
});
