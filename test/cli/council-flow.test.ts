/** The officers' council in the week, at the terminal and for its page (docs/design/the-council.md, C3; T227). */
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { bookOpen, chartOpen, flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { councilAt } from "../../src/cli/council-flow.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { sceneHandler, type SceneAt } from "../../src/cli/scene-server.ts";
import { openWeek, weekLine, weekOpen, type WeekFlow } from "../../src/cli/week-flow.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { begin, frameOf, say } from "../../src/exercise/lightbox.ts";

const text = (ls: string[]) => ls.join(" ").replace(/\s+/g, " ");
const week = (): WeekFlow => { const { flow } = openWeek(1); flow.week.weather = flow.week.weather.map(() => ({ from: 270, force: 4 })); return flow; };
/** The number of what may be said that has these words. */
const nth = (f: WeekFlow, re: RegExp): string => String(frameOf(f.sitting!.play).says.findIndex((s) => re.test(s.words)) + 1);
const settle = (f: WeekFlow) => { weekLine(f, "council"); weekLine(f, nth(f, /What would you have me do/)); return weekLine(f, nth(f, /^We'll do as Mr Ashby/)); };

describe("calling the officers to council", () => {
  it("is one more thing on the list, after the rest, and is called by its number, its name, or the page's words", () => {
    const list = text(openWeek(1).lines); expect(list).toMatch(/7\. Lie in the offing.*8\. Call the officers to council, to consider your options\./);
    for (const by of ["8", "council", "call the officers", "Call the officers to council, to consider your options."]) { const f = week(), r = text(weekLine(f, by).lines); expect(r, by).toMatch(/THE OFFICERS AT BREAKFAST.*table was made for two.*1\. What of Bréhat\?/); expect(f.sitting).toBeTruthy(); }
  });
  it("is played by its numbers, and may be broken off, with nothing settled and nothing lost", () => {
    const f = week(); weekLine(f, "council"); expect(text(weekLine(f, "1").lines)).toMatch(/Mr Penhallow/); expect(text(weekLine(f, "raid brehat").lines)).toMatch(/Choose 1 to/);
    expect(text(weekLine(f, "leave").lines)).toMatch(/nothing is settled.*chart of the bay is on the table/); expect(f.week.plan).toBeUndefined(); expect(f.week.council).toBeUndefined(); expect(text(weekLine(f, "council").lines)).toMatch(/made for two/);
  });
  it("settles a plan, which is gone on with at a word", () => {
    const f = week(), end = text(settle(f).lines); expect(end).toMatch(/Settled: go in against the battery at .*\. Type go for that/); expect(f.week.plan).toMatchObject({ by: "order" });
    expect(text(weekLine(f, "chart").lines)).toMatch(/8\. Go on with what was settled: go in against the battery/); expect(text(weekLine(f, "go").lines)).toMatch(/How is the raid on the battery at .* to be done/);
  });
  it("is held once in a morning, and again on the next, when the plan is reported on with the wind", () => {
    const f = week(); settle(f); expect(text(weekLine(f, "council").lines)).toMatch(/gone to their duties/); expect(weekOpen(f)!.council).toBeUndefined();
    const next = text(weekLine(f, "lie in the offing").lines); expect(next).toMatch(/First lieutenant: What we settled .*stands/i); expect(next).toMatch(/8\. Call the officers.*9\. Go on with what was settled/);
  });
  it("tells on a later morning why a plan must wait, and what it comes to today", () => {
    const f = week(); settle(f); f.week.weather[1] = { from: 350, force: 5 }; const next = text(weekLine(f, "lie in the offing").lines); expect(next).toMatch(/must wait/); expect(next).toMatch(/Go on with what was settled: lie in the offing/);
    expect(text(weekLine(f, "go").lines)).toMatch(/quiet day/);
  });
  it("has nothing to go on with when all that was settled is done", () => {
    const f = week(); f.week.plan = { by: "order", name: "Mr Ashby", aims: [{ kind: "show", district: "saint-cast" }], day: 1 } as never; const next = text(weekLine(f, "show her off saint-cast").lines);
    expect(next).toMatch(/done all that we settled/); expect(next).not.toMatch(/Go on with/); expect(text(weekLine(f, "council").lines)).not.toMatch(/as we settled\./);
  });
  it("says so when nothing was settled and he asks to go on with it", () => { const f = week(); expect(text(weekLine(f, "go").lines)).toMatch(/[Nn]othing (is|has been) settled/); });
});

describe("the council on its page", () => {
  let http: Server | null = null;
  afterEach(async () => { await new Promise((ok) => (http ? http.close(ok) : ok(null))); http = null; });
  const serve = async (f: WeekFlow) => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-council-")); writeFileSync(join(dir, "scene.html"), "scene"); writeFileSync(join(dir, "week.html"), "week");
    const handle = sceneHandler({ dir, at: () => councilAt(f), say: async (n) => { weekLine(f, String(n)); }, week: { at: () => weekOpen(f), say: async (line) => { weekLine(f, line); }, coast: () => ({}) as never } });
    http = createServer((q, s) => { if (!handle(q, s)) s.writeHead(404).end(); }); await new Promise<void>((ok) => http!.listen(0, "127.0.0.1", ok)); return `http://127.0.0.1:${(http.address() as AddressInfo).port}/scene`;
  };
  const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

  it("is called from the chart's page, which is told that they are sitting; and its scene comes with the book in it, and where to go when it is over", async () => {
    const f = week(), url = await serve(f), chart = weekOpen(f)!; expect(chart.says).toContain(chart.council); 
    expect(await (await post(`${url}/week/say`, { line: chart.council, after: chart.key })).json()).toMatchObject({ key: "1 council", sitting: true, says: [] });
    expect(await (await fetch(`${url}/`)).text()).toBe("scene"); const at = (await (await fetch(`${url}/at`)).json()) as SceneAt; expect(at).toMatchObject({ book: "breakfast", said: [], next: "/scene/week.html" });
    // The page plays the book that it was sent to the same place.
    const r = (await (await post(`${url}/say`, { n: 2, after: 0 })).json()) as SceneAt; expect(r.said).toEqual([2]); expect(frameOf(say(begin(at.made!), 2))).toEqual(frameOf(f.sitting!.play));
  });
  it("closes with the last thing said, and the chart has what was settled on it", async () => {
    const f = week(), url = await serve(f); weekLine(f, "council"); weekLine(f, nth(f, /would you have/)); const last = (await (await post(`${url}/say`, { n: Number(nth(f, /^We'll do as/)), after: 1 })).json()) as SceneAt; expect(last.said).toHaveLength(2); expect(last.next).toBe("/scene/week.html");
    expect(await (await fetch(`${url}/`)).text()).toBe("week"); expect(weekOpen(f)!).toMatchObject({ key: "1 settled", settled: expect.stringMatching(/^Go on with what was settled/) });
  });
});

describe("the council in the career", () => {
  it("is held by the captain's own people, and what is settled is saved", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-council-")), store = careerStore("hale", dir), w = createWeek(1); w.weather = w.weather.map(() => ({ from: 270, force: 4 }));
    store.save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "week", week: w, landed: "landed", pilot: "master" } } as Career);
    const { flow } = openCareer(store); const first = text(flowLine(flow, "council").lines); expect(first).toMatch(/Mr Lisle/); expect(first).not.toMatch(/Renouf/); expect(bookOpen(flow)).toMatchObject({ book: "breakfast" }); expect(chartOpen(flow)).toMatchObject({ sitting: true });
    const st = flow.stage as { flow: WeekFlow }; flowLine(flow, nth(st.flow, /would you have/)); flowLine(flow, nth(st.flow, /^We'll do as Mr Ashby/));
    expect(store.load()!.service!.week).toMatchObject({ plan: { by: "order" }, council: { held: 1, day: 1 } }); expect(bookOpen(flow)).toBeNull();
    expect(text(openCareer(store).lines)).toMatch(/Go on with what was settled/);
  });
});
