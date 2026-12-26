/** The evening scene's server: each page has its own evening, and it takes only what a player could type. */
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Ask } from "../../src/core/questions.ts";
import { atMost, eveningServer } from "../../src/cli/evening.ts";
import { askNobody } from "../../src/core/questions.ts";

const heard: string[] = [];
const jev: Ask = async (about) => {
  if (about.captains_letter === undefined) return { act: { choice: "advises", probabilities: { advises: 0.95 } }, push: { choice: "step", probabilities: { step: 0.95 } }, about: { choice: "other", probabilities: { other: 0.95 } }, harsh: 0, words: 0.99 } as never;
  heard.push(about.captains_letter); return { insult: 0, threat: 0, nonsense: 0 } as never;
};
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
it("opens a talk at the inn by the same door, and takes the captain's own words whole, when nobody is there to read them", async () => {
  const alone = eveningServer(); await new Promise<void>((r) => alone.listen(0, "127.0.0.1", r));
  const there = `http://127.0.0.1:${(alone.address() as AddressInfo).port}`, post = async (path: string, body = "") => (await fetch(there + path, { method: "POST", body })).json();
  const a = await post("/evening/new?talk=blamed") as unknown as { id: string; frame: { beat: string; where: string; choices: string[]; stop?: string; log: unknown[] }; text: string[] };
  expect(a.frame).toMatchObject({ beat: "letter", where: "inn" });
  expect(a.frame.choices).toHaveLength(3);
  const own = await post(`/evening/say?id=${a.id}`, `=${"I did ill by you, Mr Ashby. ".repeat(40)}`) as unknown as typeof a;
  expect(own.frame.stop).toContain("cannot be read");
  expect(own.frame.beat).toBe("letter");
  const next = await post(`/evening/say?id=${a.id}`, "1") as unknown as typeof a;
  expect(next.frame.beat).toBe("offer");
  expect(next.frame.stop).toBeUndefined();
  expect(next.text.join("\n")).toContain("1. ");
  alone.close();
});
it("does not lose a word when two come at once", async () => {
  const a = await post("/evening/new?talk=named");
  const [, second] = await Promise.all([post(`/evening/say?id=${a.id}`, "1"), post(`/evening/say?id=${a.id}`, "1")]) as unknown as { frame: { log: { who: string }[] } }[];
  expect(second!.frame.log.filter((l) => l.who === "You").length).toBeGreaterThanOrEqual(1);
  const last = await post(`/evening/say?id=${a.id}`, "9") as unknown as { frame: { log: { who: string }[] } };
  expect(last.frame.log.filter((l) => l.who === "You")).toHaveLength(2);
});

it("reads the captain's own words in the talk by the same reader, and says so when there is nobody to", async () => {
  const opened = await post("/evening/new?talk=named") as unknown as { id: string }, heardHim = await post(`/evening/say?id=${opened.id}`, "=You should have a ship of your own.") as unknown as { frame: { log: { who: string; words: string }[]; stop?: string } };
  expect(heardHim.frame.stop).toBeUndefined();
  expect(heardHim.frame.log.at(-1)).toEqual({ who: "You", words: "You should have a ship of your own." });
});

it("asks no more often than it is allowed to", async () => {
  let n = 0;
  const ask = atMost(async () => { n++; return {} as never; }, 2);
  for (let i = 0; i < 5; i++) await ask({}, {});
  expect(n).toBe(2);
  expect(await ask({}, {})).toBeNull();
  expect(await askNobody({}, {})).toBeNull();
});
it("reads the captain's own words in a scene that is tried by itself, and says whether it can (T219)", async () => {
  const reader = (async () => ({ meant: { choice: "refuses", probabilities: { refuses: 0.95 } }, sense: 0.9 })) as unknown as Ask, one = eveningServer(undefined, reader), none = eveningServer();
  const where = async (s: typeof one) => { await new Promise<void>((r) => s.listen(0, "127.0.0.1", r)); return `http://127.0.0.1:${(s.address() as AddressInfo).port}/scene/read`; }, a = await where(one), b = await where(none);
  const ask = (url: string, body: unknown) => fetch(url, { method: "POST", body: JSON.stringify(body) }), at = { book: "passengers", facts: {}, said: [1, 5], words: "You will do as your uncle bids you, sir." };
  expect(await (await fetch(a)).json()).toEqual({ own: true }); expect(await (await fetch(b)).json()).toEqual({ own: false });
  expect(await (await ask(a, at)).json()).toEqual({ words: at.words, act: "refuses" });
  expect((await ask(b, at)).status).toBe(503); for (const bad of [{ ...at, book: "nothing" }, { ...at, said: "x" }, { ...at, words: 3 }, { ...at, said: [1] }, { ...at, words: "" }]) expect((await ask(a, bad)).status, JSON.stringify(bad)).toBe(400);
  one.close(); none.close();
});
