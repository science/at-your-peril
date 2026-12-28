/** The career plays a scene from its book, in the terminal and on the scene's page alike (T213). */
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { bookEnded, bookOpen, flowLine, flowSaid, openCareer, type CareerFlow, type FlowResult } from "../../src/cli/career-flow.ts";
import type { Ask } from "../../src/core/questions.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { sceneHandler, type SceneAt } from "../../src/cli/scene-server.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";

const atFlagship = () => {
  const store = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-scene-")));
  store.save({ ...recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {}), path: ["flagship", "jersey"] });
  return store;
};
/** The summons read, and the cabin come to. */
const inCabin = (store = atFlagship()) => { const { flow } = openCareer(store); return { store, flow, lines: flowLine(flow, "").lines.join("\n") }; };

/** The council come to, with Renouf aboard, by a captain whose words can be read, or cannot. */
const atCouncil = (own = true) => {
  const store = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-council-")));
  store.save({ ...recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {}), path: ["council", "a-particular-service"], service: { pilot: "smuggler" } });
  const { flow, lines } = openCareer(store, own ? { own: true } : {}); return { store, flow, lines: lines.join("\n") };
};
/** Somebody who takes anything with "never" in it for a plain refusal, and "one" for the night, and is sure of nothing else; and how often he was asked. */
let askedOf: unknown[] = [];
const reads: Ask = (async (about: { captain_answers: string }) => { askedOf.push(about); const w = about.captain_answers, act = /never/.test(w) ? "kings" : /\bone\b/.test(w) ? "night" : /gone/.test(w) ? null : "unclear"; return act && { meant: { choice: act, probabilities: { [act]: 0.97 } }, sense: 0.9 }; }) as unknown as Ask;

describe("the captain's own words in a scene of the career (T219)", () => {
  it("are offered where they are heard, and only there", async () => {
    const { flow, lines } = atCouncil(); expect(lines).toMatch(/3\. /); expect(lines).not.toMatch(/own words/);
    expect((await flowSaid(flow, "1", reads)).lines.join(" ")).toMatch(/1 to 3, or say it in your own words, which are sent to Jev/); expect(bookOpen(flow)).toMatchObject({ own: true });
  });
  it("are read, answered and written to the career as he said them", async () => {
    askedOf = []; const { store, flow } = atCouncil(); await flowSaid(flow, "1", reads); await flowSaid(flow, "I never pay a man twice", reads);
    expect(bookOpen(flow)!.said).toEqual([1, { words: "I never pay a man twice", act: "kings" }]); expect(JSON.stringify(askedOf)).not.toMatch(/Hale/);
    await flowSaid(flow, "\"One in the morning, at one\"", reads); expect(bookOpen(flow)).toBeNull(); expect(bookEnded(flow)!.said.at(-1)).toEqual({ words: "One in the morning, at one", act: "night" });
    expect(store.load()!.service).toEqual({ pilot: "smuggler", hour: "middle-watch" }); expect(store.load()!.log.events.filter((e) => e.kind === "said").map((e) => e.choice!.taken)).toContain("I never pay a man twice");
  });
  it("that cannot be made out are asked again, with the choices as they were; and a number out of range is not sent to anybody", async () => {
    askedOf = []; const { flow } = atCouncil(); await flowSaid(flow, "1", reads); expect((await flowSaid(flow, "fnord", reads)).lines.join(" ")).toMatch(/Is that yes\?[\s\S]*1\. [\s\S]*3\. /);
    const n = askedOf.length; expect((await flowSaid(flow, "9", reads)).lines.join(" ")).toMatch(/Choose 1 to 3/); expect((await flowSaid(flow, "papers", reads)).lines.join(" ")).toMatch(/Carry on where you were/); expect(askedOf).toHaveLength(n);
  });
  it("lose nothing when nobody answers, and with no key the choices serve", async () => {
    const { flow } = atCouncil(); await flowSaid(flow, "1", reads); const at = bookOpen(flow); expect((await flowSaid(flow, "he is gone", reads)).lines.join(" ")).toMatch(/could not be read just now[\s\S]*1 to 3/); expect(bookOpen(flow)).toEqual(at);
    askedOf = []; const none = atCouncil(false).flow; expect((await flowSaid(none, "1", reads)).lines.join(" ")).toMatch(/Choose 1 to 3[\s\S]*need a key for Jev/); expect((await flowSaid(none, "I never pay", reads)).lines.join(" ")).toMatch(/need a key/); expect(askedOf).toEqual([]); expect(bookOpen(none)!.own).toBeUndefined();
  });
  it("are kept as they were read, so that the scene is come to again with nobody asked", async () => {
    const one = atCouncil(), two = atCouncil(), kept: string[] = []; for (const l of ["1", "I never pay a man twice", "fnord"]) kept.push((await flowSaid(one.flow, l, reads)).kept ?? l);
    for (const l of kept) flowLine(two.flow, l); expect(bookOpen(two.flow)).toEqual(bookOpen(one.flow));
  });
});

describe("the visit to Sir Edmund in the career", () => {
  it("follows the summons, in words with its choices numbered", () => {
    const store = atFlagship(), first = openCareer(store).lines.join("\n");
    expect(first).toMatch(/THE SUMMONS[\s\S]*ten in the forenoon/); expect(first).not.toMatch(/great cabin is warm/);
    const { flow, lines } = inCabin(store);
    expect(lines).toMatch(/Sir Edmund Carrow is on his feet at the stern windows/); expect(lines).toMatch(/1\. \(Wait until he turns round\.\)[\s\S]*3\. /);
    expect(bookOpen(flow)).toMatchObject({ book: "flagship", said: [], names: { captain: "Hale" } });
    expect(flowLine(flow, "7").lines).toEqual(["(Choose 1 to 3.)"]);
    expect(flowLine(flow, "1").lines.join("\n")).toMatch(/You wait until he turns round\.[\s\S]*He watches a boat/);
    expect(bookOpen(flow)!.said).toEqual([1]);
  });

  it("is written to the career once, when it is over; then the orders are read, and kept in his papers", () => {
    const { store, flow } = inCabin(), before = store.load()!;
    let out = "", r: FlowResult | null = null;
    for (let i = 0; bookOpen(flow) && i < 9; i++) { expect(store.load()).toEqual(before); r = flowLine(flow, "1"); out = r.lines.join("\n"); }
    expect(out).toMatch(/YOUR ORDERS[\s\S]*make good the hull and rigging/);
    expect(r!.lines.slice(r!.told).join("\n")).toMatch(/^\s*YOUR ORDERS/); // what comes before it was told on the scene's page
    const c = store.load()!;
    expect(c.letters.at(-1)).toMatchObject({ from: "Admiral Sir Edmund Carrow", date: "22 October 1796" }); expect(c.log.events.filter((e) => e.kind === "talk")).toHaveLength(1);
    // The game left with the orders on the table: it is not played again.
    expect(openCareer(store).lines.join("\n")).not.toMatch(/THE SUMMONS/);
    expect(flowLine(flow, "").lines.join("\n")).toMatch(/JERSEY|Gorey|Mont Orgueil/i);
    expect(store.load()!.path).toEqual(["jersey"]);
  });

  it("papers may be read in the middle of it", () => { const { flow } = inCabin(); flowLine(flow, "1"); expect(flowLine(flow, "papers").lines.join("\n")).toMatch(/Carry on where you were/); expect(bookOpen(flow)!.said).toEqual([1]); });
});

describe("the scene's page, served by the game", () => {
  let http: Server | null = null;
  afterEach(async () => { await new Promise((ok) => (http ? http.close(ok) : ok(null))); http = null; });
  const serve = async (flow: () => CareerFlow | null, say = async (what: number | string) => { await flowSaid(flow()!, String(what), reads); }) => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-page-")); mkdirSync(join(dir, "stills")); writeFileSync(join(dir, "scene.html"), "<p>scene</p>"); writeFileSync(join(dir, "stills", "a.webp"), "x"); writeFileSync(join(dir, "..", "secret.txt"), "no");
    const at = (): SceneAt | null => { const f = flow(); return f && bookOpen(f); }, handle = sceneHandler({ dir, at, say, ended: () => { const f = flow(); return f && bookEnded(f); } });
    http = createServer((req, res) => { if (!handle(req, res)) res.writeHead(404).end("elsewhere"); });
    await new Promise<void>((ok) => http!.listen(0, "127.0.0.1", ok));
    return `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  };
  const post = (url: string, body: unknown) => fetch(`${url}/scene/say`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

  it("serves the page and its paintings, and nothing outside them", async () => {
    const url = await serve(() => null);
    expect(await (await fetch(`${url}/scene/scene.html?career`)).text()).toBe("<p>scene</p>");
    expect((await fetch(`${url}/scene/stills/a.webp`)).headers.get("content-type")).toBe("image/webp");
    for (const p of ["/scene/..%2fsecret.txt", "/scene/%2e%2e/secret.txt", "/scene/nothing.html", "/scene/%zz"]) expect((await fetch(`${url}${p}`)).status, p).toBeGreaterThanOrEqual(400);
    expect(await (await fetch(`${url}/deck/`)).text()).toBe("elsewhere");
  });

  it("tells the page where the scene stands, and takes what is said there as if it were typed", async () => {
    const { flow } = inCabin(), url = await serve(() => flow);
    expect(await (await fetch(`${url}/scene/at`)).json()).toMatchObject({ book: "flagship", said: [] });
    expect(await (await post(url, { n: 2, after: 0 })).json()).toMatchObject({ said: [2] });
    expect(bookOpen(flow)!.said).toEqual([2]);
  });

  it("does not take a thing said twice, nor one from a page that is behind the terminal", async () => {
    const { flow } = inCabin(), url = await serve(() => flow);
    flowLine(flow, "1");
    const late = await post(url, { n: 3, after: 0 }); expect(late.status).toBe(409); expect(await late.json()).toMatchObject({ said: [1] });
    const both = await Promise.all([post(url, { n: 1, after: 1 }), post(url, { n: 2, after: 1 })]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]); expect(bookOpen(flow)!.said).toHaveLength(2);
    for (const bad of [{ n: "1; quit", after: 2 }, { n: 0, after: 2 }, { n: 9, after: 2 }, { after: 2 }, "x"]) expect((await post(url, bad)).status).toBe(400);
    expect(bookOpen(flow)!.said).toHaveLength(2);
  });

  it("takes his own words, and tells the page how they were read, to the last thing said (T219)", async () => {
    const { flow } = atCouncil(), url = await serve(() => flow); await flowSaid(flow, "1", reads);
    expect((await post(url, { words: "he is gone", after: 1 })).status).toBe(503); expect(await (await post(url, { words: " never,\n sir ", after: 1 })).json()).toMatchObject({ own: true, said: [1, { words: "never, sir", act: "kings" }] });
    for (const bad of [{ words: "", after: 2 }, { words: "x".repeat(5000), after: 2 }, { words: 7, after: 2 }]) expect((await post(url, bad)).status).toBe(400);
    expect((await post(url, { words: "quit", after: 2 })).status).toBe(200); expect(bookOpen(flow)!.said.at(-1)).toEqual({ words: "quit", act: null });
    expect(await (await post(url, { words: "one", after: 3 })).json()).toMatchObject({ said: [1, {}, {}, { words: "one", act: "night" }] }); expect(bookOpen(flow)).toBeNull();
    const deaf = atCouncil(false).flow, other = await serve(() => deaf); flowLine(deaf, "1"); expect((await post(other, { words: "never", after: 1 })).status).toBe(400);
  });

  it("tells the page the end of a scene that another follows at once, and not where the next one stands (T242, P7: the page stood still at Mont Orgueil)", async () => {
    const store = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-castle-")));
    store.save({ ...recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {}), path: ["jersey", "passengers", "council", "a-particular-service"] });
    const { flow } = openCareer(store), url = await serve(() => flow);
    for (let i = 0; i < 5 && !bookOpen(flow); i++) flowLine(flow, "");
    const castle = bookOpen(flow)!.book; let last: SceneAt | null = null, n = 0;
    for (; n < 30 && bookOpen(flow)!.book === castle; n++) last = (await (await post(url, { n: 1, after: n })).json()) as SceneAt;
    expect(bookOpen(flow)).toMatchObject({ said: [] }); expect(bookOpen(flow)!.book).not.toBe(castle);
    expect(last!.book).toBe(castle); expect(last!.said).toHaveLength(n);
    // A page still at the first is told of the other, and has said nothing in it.
    const late = await post(url, { n: 1, after: n }); expect(late.status).toBe(409); expect(bookOpen(flow)!.said).toEqual([]);
  });

  it("says that no scene is open when none is", async () => { const url = await serve(() => null); expect((await fetch(`${url}/scene/at`)).status).toBe(404); expect((await post(url, { n: 1, after: 0 })).status).toBe(404); });
});
