/** The evening scene's server: each page has its own evening, and it takes only what a player could type. */
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Ask } from "../../src/core/questions.ts";
import { eveningServer } from "../../src/cli/evening.ts";

const heard: string[] = [];
const jev: Ask = async (about) => { heard.push(about.captains_letter!); return { insult: 0, threat: 0, nonsense: 0 } as never; };
const server = eveningServer(undefined, jev);
let at = "";
beforeAll(async () => { await new Promise<void>((r) => server.listen(0, "127.0.0.1", r)); at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; });
afterAll(() => { server.close(); });
const post = async (path: string, body = "") => (await fetch(at + path, { method: "POST", body })).json() as Promise<{ id: string; frame: { beat: string; choices?: string[]; own?: boolean; sheet: { words: string }[] }; text: string[] }>;

it("keeps each page's evening apart, and moves it on by typed lines", async () => {
  const a = await post("/evening/new?day=costly"), b = await post("/evening/new?day=clean");
  expect(a.id).not.toBe(b.id);
  await post(`/evening/say?id=${a.id}`);
  const s = await post(`/evening/say?id=${a.id}`);
  expect(s.frame.beat).toBe("letter");
  expect((await post(`/evening/say?id=${b.id}`, "nonsense")).frame.beat).toBe("below");
  expect((await post(`/evening/say?id=${a.id}`, "7")).frame.beat).toBe("letter");
  expect(s.text.join("\n")).toContain("1. ");
});
it("serves nothing from outside the page's folder", async () => {
  for (const p of ["/../package.json", "/%2e%2e/%2e%2e/%2e%2e/package.json", "/..%2f..%2fpackage.json"]) expect((await fetch(at + p)).status).toBe(404);
});
it("takes his own words whole, up to the length of the paper, and has them read before it answers", async () => {
  const { id } = await post("/evening/new?day=costly"), long = `${"é".repeat(300)} ${"and we fired again ".repeat(45)}`.trim();
  await post(`/evening/say?id=${id}`); await post(`/evening/say?id=${id}`);
  const s = await post(`/evening/say?id=${id}`, `=${long}`);
  expect(s.frame.sheet.map((p) => p.words)).toContain(long);
  expect(heard.at(-1)).toContain(long);
});
