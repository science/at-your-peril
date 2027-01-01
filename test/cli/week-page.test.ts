/** The chart of the bay on its page, and the week in the terminal, kept in step (docs/design/the-council.md, C1; src/cli/scene-server.ts). */
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { chartOpen, openCareer } from "../../src/cli/career-flow.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { sceneHandler } from "../../src/cli/scene-server.ts";
import { openWeek, weekLine, weekOpen, type WeekAt, type WeekFlow } from "../../src/cli/week-flow.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { createWeek } from "../../src/exercise/week.ts";
import type { ChartCoast } from "../../src/present/chart-coast.ts";

const COAST = { v: 1, name: "a coast" } as ChartCoast;

describe("the chart's page, served by the game", () => {
  let http: Server | null = null;
  afterEach(async () => { await new Promise((ok) => (http ? http.close(ok) : ok(null))); http = null; });
  const serve = async (flow: () => WeekFlow | null) => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-week-")); writeFileSync(join(dir, "scene.html"), "<p>scene</p>"); writeFileSync(join(dir, "week.html"), "<p>week</p>");
    const at = () => { const f = flow(); return f && weekOpen(f); };
    const handle = sceneHandler({ dir, at: () => null, say: async () => {}, week: { at, say: async (line) => { weekLine(flow()!, line); }, coast: () => COAST, passages: { at: () => flow()!.week.passages ?? [], keep: (list) => { flow()!.week.passages = list; } } } });
    http = createServer((req, res) => { if (!handle(req, res)) res.writeHead(404).end("elsewhere"); });
    await new Promise<void>((ok) => http!.listen(0, "127.0.0.1", ok));
    return `http://127.0.0.1:${(http.address() as AddressInfo).port}/scene`;
  };
  const say = (url: string, body: unknown) => fetch(`${url}/week/say`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const week = () => { const { flow } = openWeek(1); flow.week.weather = flow.week.weather.map(() => ({ from: 270, force: 4 })); return flow; };

  it("is come to from /scene/ while a morning is open, and has the bay to draw", async () => {
    const flow = week(), url = await serve(() => flow);
    expect(await (await fetch(`${url}/`)).text()).toBe("<p>week</p>");
    expect(await (await fetch(`${url}/week/coast`)).json()).toEqual(COAST);
    expect(await (await fetch(`${url}/week/at`)).json()).toMatchObject({ key: "1", chart: { day: 1 } });
  });

  it("says where she is and how she sails in the day's wind, for the passages laid off in the book behind it", async () => {
    const flow = week(), { sea, chart } = weekOpen(flow)!;
    expect(sea.here).toEqual(chart.ship.at);
    expect(sea.sailing).toMatchObject({ wind: { from: 270, kn: 14, when: null }, craft: [{ id: "ship", name: "Pelican", lies: 67.5 }] });
    expect(sea.sailing.craft[0]!.speeds.at(-1)![0]).toBe(180);
  });

  it("keeps his passages with the week, and touches nothing of the chart as it stands", async () => {
    const flow = week(), url = await serve(() => flow), passage = { id: "1", name: "To Gorey", craft: "ship", of: "Pelican", points: [{ lat: 48.8, lon: -2.6 }, { lat: 49.2, lon: -2.02 }], other: [false] };
    const before = await (await fetch(`${url}/week/at`)).text(), put = (passages: unknown) => fetch(`${url}/week/passages`, { method: "POST", body: JSON.stringify({ passages }) });
    expect((await put([passage])).status).toBe(200);
    expect(await (await fetch(`${url}/week/passages`)).json()).toEqual([passage]);
    expect(JSON.parse(JSON.stringify(flow.week)).passages).toEqual([passage]);
    expect(await (await fetch(`${url}/week/at`)).text()).toBe(before);
    for (const bad of ["x", [{ ...passage, points: [] }], null]) expect((await put(bad)).status).toBe(400);
    expect(flow.week.passages).toEqual([passage]);
  });

  it("takes a thing pressed as if it were typed, and hands back the next morning", async () => {
    const flow = week(), url = await serve(() => flow), r = (await (await say(url, { line: "Look into Binic.", after: "1" })).json()) as WeekAt;
    expect(r).toMatchObject({ key: "3", days: [{ words: expect.stringMatching(/We looked into Binic at noon/) }, { between: true }] });
    expect(flow.week.log).toHaveLength(2);
  });

  it("does not take a thing twice, nor from a page behind the terminal, nor anything it does not offer", async () => {
    const flow = week(), url = await serve(() => flow);
    weekLine(flow, "lie in the offing");
    const late = await say(url, { line: "Look into Binic.", after: "1" });
    expect(late.status).toBe(409); expect(await late.json()).toMatchObject({ key: "3" });
    const both = await Promise.all([say(url, { line: "Look into Binic.", after: "3" }), say(url, { line: "Look into Binic.", after: "3" })]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    for (const bad of [{ line: "quit", after: "5" }, { line: "7", after: "5" }, { line: 7, after: "5" }, { line: "Look into Binic." }, "x"]) expect((await say(url, bad)).status, JSON.stringify(bad)).toBe(400);
    expect(flow.week.day).toBe(5);
  });

  it("asks of a raid at Erquy there too, on a day blowing onto the land", async () => {
    const flow = week(), url = await serve(() => flow);
    flow.week.weather[0] = { from: 0, force: 6, blow: true };
    expect(await (await say(url, { line: "Raid the battery on the Cap d'Erquy.", after: "1" })).json()).toMatchObject({ key: "1 questioned", question: { answers: ["Go on with it all the same.", "Back to the chart of the bay."] } });
    expect(await (await say(url, { line: "2", after: "1 questioned" })).json()).toMatchObject({ key: "1" });
  });

  it("is put away when no morning is open", async () => {
    const url = await serve(() => null);
    expect(await (await fetch(`${url}/week/at`)).json()).toBeNull();
    expect((await say(url, { line: "Look into Binic.", after: "1" })).status).toBe(404);
    expect(await (await fetch(`${url}/`)).text()).toBe("<p>scene</p>");
  });
});

it("in the career, the chart is open on the week's mornings", () => {
  const store = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-week-")));
  store.save({ ...newCareer("Hale"), path: ["a-particular-service"], service: { part: "week", landed: "landed", week: createWeek(3) } });
  expect(chartOpen(openCareer(store).flow)).toMatchObject({ key: "1", chart: { day: 1 } });
  expect(chartOpen(openCareer(null).flow)).toBeNull();
});
