/** The career plays a scene from its book, in the terminal and on the scene's page alike (T213). */
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { bookOpen, flowLine, openCareer, type CareerFlow } from "../../src/cli/career-flow.ts";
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
    let out = "";
    for (let i = 0; bookOpen(flow) && i < 9; i++) { expect(store.load()).toEqual(before); out = flowLine(flow, "1").lines.join("\n"); }
    expect(out).toMatch(/YOUR ORDERS[\s\S]*make good the hull and rigging/);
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
  const serve = async (flow: () => CareerFlow | null, say = async (n: number) => { flowLine(flow()!, String(n)); }) => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-page-")); mkdirSync(join(dir, "stills")); writeFileSync(join(dir, "scene.html"), "<p>scene</p>"); writeFileSync(join(dir, "stills", "a.webp"), "x"); writeFileSync(join(dir, "..", "secret.txt"), "no");
    const at = (): SceneAt | null => { const f = flow(); return f && bookOpen(f); }, handle = sceneHandler({ dir, at, say });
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

  it("says that no scene is open when none is", async () => { const url = await serve(() => null); expect((await fetch(`${url}/scene/at`)).status).toBe(404); expect((await post(url, { n: 1, after: 0 })).status).toBe(404); });
});
