/** The letter and the inn on their own pages, opened by the career (docs/design/all-on-the-page.md, P5): what the game tells the page, and what the page says back. */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Ask } from "../../src/core/questions.ts";
import { flowSaid, openCareer, roomEnded, roomOpen, type CareerFlow, type FlowResult } from "../../src/cli/career-flow.ts";
import type { RoomAt } from "../../src/cli/rooms.ts";
import { careerStore, writeCareerDay } from "../../src/cli/saves.ts";
import { sceneHandler } from "../../src/cli/scene-server.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";

/** Home that evening, after a clean day. */
function evening(own = false): CareerFlow {
  const store = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-room-"))), c = newCareer("Thomas Hale", "parson"), { checkpoint: _none, ...as } = c;
  store.save({ ...c, checkpoint: as as Career });
  writeCareerDay(store, JSON.parse(readFileSync(new URL("../../tools/scene/days/clean.json", import.meta.url), "utf8")).world);
  return openCareer(store, own ? { own: true } : {}).flow;
}
const silent: Ask = async () => null;

describe("the evening's rooms, served by the game", () => {
  let http: Server | null = null;
  afterEach(async () => { await new Promise((ok) => (http ? http.close(ok) : ok(null))); http = null; });
  const typed: string[] = [];
  let last: FlowResult | null = null;
  const serve = async (flow: CareerFlow) => {
    typed.length = 0;
    const dir = mkdtempSync(join(tmpdir(), "ayp-room-page-")); writeFileSync(join(dir, "scene.html"), "x");
    const handle = sceneHandler({ dir, at: () => null, say: async () => {}, rooms: { at: () => roomOpen(flow), ended: () => roomEnded(flow), say: async (line) => { typed.push(line); last = await flowSaid(flow, line, silent); } } });
    http = createServer((req, res) => { if (!handle(req, res)) res.writeHead(404).end(); });
    await new Promise<void>((ok) => http!.listen(0, "127.0.0.1", ok));
    const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}/scene/evening`;
    const post = async (path: string, body = "") => { const r = await fetch(`${url}/${path}`, { method: "POST", body }); return { code: r.status, at: (await r.json()) as RoomAt & { frame: { beat: string; end?: string; stop?: string; question?: string; choices?: string[]; own?: boolean; officers?: { role: string }[] } } }; };
    return { url, post, say: (id: string, body = "") => post(`say?id=${id}`, body) };
  };

  it("the letter is played from its page to the end, whose last words are still told there, and then the inn", async () => {
    const flow = evening(), s = await serve(flow);
    let { at } = await s.post("new");
    expect(at).toMatchObject({ room: "letter", live: false, frame: { beat: "below" } });
    // Opened again, it is where it was.
    expect((await s.post("new")).at).toEqual(at);
    for (const beat of ["about", "letter"]) { ({ at } = await s.say(at.id)); expect(at.frame.beat).toBe(beat); }
    ({ at } = await s.say(at.id, "1"));
    expect(at.frame.officers!.length).toBeGreaterThan(1);
    ({ at } = await s.say(at.id, `1 ${at.frame.officers![0]!.role}`));
    for (let i = 0; i < 9 && at.frame.beat === "letter"; i++) ({ at } = await s.say(at.id, "1"));
    expect(at.frame.beat).toBe("whole");
    ({ at } = await s.say(at.id, "1")); expect(at.frame.beat).toBe("seal");
    ({ at } = await s.say(at.id)); expect(at.frame.beat).toBe("answer");
    ({ at } = await s.say(at.id));
    expect(at).toMatchObject({ room: "letter", frame: { beat: "done" } });
    // What the page tells of the end of it is marked, so that the deck need not tell it again.
    expect(last!.lines.slice(0, last!.told).join(" ")).toMatch(/You put it away/); expect(last!.lines.slice(last!.told).join(" ")).toMatch(/^\s*The Fountain, Plymouth Dock/);
    expect(roomOpen(flow)).toMatchObject({ room: "inn", live: false, frame: { where: "inn", own: false } });
    ({ at } = await s.post("new"));
    for (let i = 0; i < 9 && !at.frame.end; i++) ({ at } = await s.say(at.id, "1"));
    expect(at).toMatchObject({ room: "inn", frame: { beat: "done" } });
    expect(at.frame.end).toBeTruthy();
    expect(roomOpen(flow)).toBeNull();
    expect(last!.lines.slice(0, last!.told).join(" ")).toMatch(/half past nine/); expect(last!.lines.slice(last!.told).join(" ")).toMatch(/^\s*THE SUMMONS/);
    expect((await s.post("new")).code).toBe(404);
    expect((await s.say(at.id, "1")).code).toBe(404);
  });

  it("a page that has fallen behind the game is told where it is, and says nothing", async () => {
    const flow = evening(), s = await serve(flow), { at: was } = await s.post("new");
    await flowSaid(flow, "");
    const r = await s.say(was.id);
    expect(r).toMatchObject({ code: 409, at: { frame: { beat: "about" } } });
    expect(typed).toEqual([]);
  });

  it("only what its page can say is taken: a number, whom he names, or his own words marked as such", async () => {
    const s = await serve(evening()), { at } = await s.post("new");
    for (const line of ["quit", "papers", "1; quit", "x".repeat(20_000)]) expect((await s.say(at.id, line)).code, line.slice(0, 20)).toBe(400);
    expect(typed).toEqual([]);
    expect((await fetch(`${s.url}/at`)).status).toBe(200);
  });

  it("his own words in the talk, when they could not be read, are asked for again on the page", async () => {
    const flow = evening(true), s = await serve(flow);
    for (let i = 0; i < 20 && roomOpen(flow)!.room === "letter"; i++) await flowSaid(flow, roomOpen(flow)!.frame.beat === "letter" || roomOpen(flow)!.frame.beat === "whole" ? "1" : "", silent);
    const { at } = await s.post("new");
    expect(at).toMatchObject({ room: "inn", live: true, frame: { own: true } });
    const r = await s.say(at.id, "=You kept the log\n very well.");
    expect(typed).toEqual(["=You kept the log very well."]);
    expect(r.at.frame.stop).toMatch(/could not be read just now/);
    expect((await s.say(r.at.id, "1")).at.frame.stop).toBeUndefined();
  });
});
