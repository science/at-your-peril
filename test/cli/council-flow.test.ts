/** The officers' council in the week, at the terminal and for its page (docs/design/the-council.md, C3; T227). */
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Ask } from "../../src/core/questions.ts";
import { bookEnded, bookOpen, chartOpen, flowLine, flowSaid, openCareer } from "../../src/cli/career-flow.ts";
import { councilAt, settledToday } from "../../src/cli/council-flow.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { sceneHandler, type SceneAt } from "../../src/cli/scene-server.ts";
import { openWeek, weekLine, weekOpen, weekSaid, type WeekFlow } from "../../src/cli/week-flow.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { giveChoice, passDay } from "../../src/exercise/week-between.ts";
import { endDay } from "../../src/exercise/week-day.ts";
import { begin, frameOf, play, say } from "../../src/exercise/lightbox.ts";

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
    const f = week(); weekLine(f, "council"); expect(text(weekLine(f, "1").lines)).toMatch(/Mr Penhallow/); expect(text(weekLine(f, "tack ship").lines)).toMatch(/Choose 1 to/);
    expect(text(weekLine(f, "leave").lines)).toMatch(/nothing is settled.*chart of the bay is on the table/); expect(f.week.plan).toBeUndefined(); expect(f.week.council).toMatchObject({ held: 0, said: {} }); expect(text(weekLine(f, "council").lines)).toMatch(/made for two/);
  });
  it("settles a plan, which is gone on with at a word", () => {
    const f = week(), end = text(settle(f).lines); expect(end).toMatch(/Settled: go in against the battery at .*\. Type go for that/); expect(f.week.plan).toMatchObject({ by: "order" });
    expect(text(weekLine(f, "chart").lines)).toMatch(/8\. Go on with what was settled: go in against the battery/); expect(text(weekLine(f, "go").lines)).toMatch(/The battery at .*, sir, tonight/);
  });
  it("takes a plain yes, said straight after it is settled, for going on with it, and at no other time", () => {
    for (const yes of ["yes", "Yes.", "aye", "very well", "make it so"]) { const f = week(); settle(f); expect(text(weekLine(f, yes).lines), yes).toMatch(/The battery at .*, sir, tonight/); }
    const f = week(); settle(f); weekLine(f, "chart"); expect(text(weekLine(f, "yes").lines)).not.toMatch(/sir, tonight/); expect(f.asking).toBeUndefined();
    const none = week(); weekLine(none, "council"); weekLine(none, "leave"); expect(text(weekLine(none, "yes").lines)).not.toMatch(/sir, tonight/);
  });
  // Question 35 of the night of 2026-12-27: that a raid at Erquy rouses the cove is said once, here or at the chart.
  it("a raid at Erquy named here is spoken against by the first lieutenant, for the cove, and he does not say it again when it is gone on with", () => {
    const RAID = "raid the battery on the Cap d'Erquy", ROUSES = /that same cape/;
    const f = week(); weekLine(f, "council"); expect(text(weekLine(f, RAID).lines)).toMatch(/cove.*says Mr Ashby|says Mr Ashby.*cove/);
    weekLine(f, "1"); expect(f.week.plan).toMatchObject({ by: "captain", aims: [{ kind: "raid", battery: "erquy" }] });
    const go = text(weekLine(f, "go").lines); expect(go).toMatch(/How is the raid on the battery on the Cap d'Erquy to be done/); expect(go).not.toMatch(ROUSES);
    const broken = week(); weekLine(broken, "council"); weekLine(broken, RAID); weekLine(broken, "leave"); expect(text(weekLine(broken, "raid erquy").lines), "broken off, nothing said there is kept").toMatch(ROUSES);
    const other = week(); settle(other); expect(text(weekLine(other, "raid erquy").lines), "a council that did not speak of it").toMatch(ROUSES);
  });
  it("is held once in a morning, and again on the next, when the plan is reported on with the wind", () => {
    const f = week(); settle(f); expect(text(weekLine(f, "council").lines)).toMatch(/gone to their duties/); expect(weekOpen(f)!.council).toBeUndefined();
    const next = text(weekLine(f, "lie in the offing").lines); expect(next).toMatch(/First lieutenant: What we settled .*stands/i); expect(next).toMatch(/8\. Call the officers.*9\. Go on with what was settled/);
  });
  it("tells on a later morning why a plan must wait, and what it comes to today", () => {
    const f = week(); settle(f); f.week.weather[2] = { from: 350, force: 5 }; const next = text(weekLine(f, "lie in the offing").lines); expect(next).toMatch(/can't do it today, with the wind on the land/); expect(next).toMatch(/Go on with what was settled: go in against/);
    expect(text(weekLine(f, "go").lines)).toMatch(/It blew onto the land all day/);
  });
  it("that a plan is off, because they were beaten off, is told on the morning after and not every morning till the week is out (the newcomer's week)", () => {
    const f = week(); settle(f); const aim = f.week.plan!.aims[0]!;
    f.week.plan!.day = 1; endDay(f.week, aim, "reported", "beaten-off", "x"); expect(settledToday(f.week)).toBeNull(); passDay(f.week);
    expect(settledToday(f.week)!.report).toMatch(/What we settled is off, sir\. They are ready for us/);
    giveChoice(f.week, { kind: "offing" });
    expect(f.week.day).toBe(5); expect(settledToday(f.week)).toBeNull();
  });
  it("has nothing to go on with when all that was settled is done", () => {
    const f = week(); f.week.plan = { by: "order", name: "Mr Ashby", aims: [{ kind: "show", district: "saint-cast" }], day: 1 } as never; const next = text(weekLine(f, "show her off saint-cast").lines);
    expect(next).toMatch(/done all that we settled/); expect(next).not.toMatch(/Go on with/); expect(text(weekLine(f, "council").lines)).not.toMatch(/as we settled\./);
  });
  it("the chart's prompt names go once a thing is settled, and not before", () => {
    const f = week(); expect(text(weekLine(f, "xyzzy").lines)).not.toMatch(/\bgo\b/);
    settle(f); expect(text(weekLine(f, "9").lines)).toMatch(/\bgo for what was settled/);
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
    expect(await (await fetch(`${url}/`)).text()).toBe("scene"); const at = (await (await fetch(`${url}/at`)).json()) as SceneAt; expect(at).toMatchObject({ book: "breakfast", said: [] });
    // The page plays the book that it was sent to the same place.
    const r = (await (await post(`${url}/say`, { n: 2, after: 0 })).json()) as SceneAt; expect(r.said).toEqual([2]); expect(frameOf(say(begin(at.made!), 2))).toEqual(frameOf(f.sitting!.play));
  });
  it("closes with the last thing said, and the chart has what was settled on it", async () => {
    const f = week(), url = await serve(f); weekLine(f, "council"); weekLine(f, nth(f, /would you have/)); const last = (await (await post(`${url}/say`, { n: Number(nth(f, /^We'll do as/)), after: 1 })).json()) as SceneAt; expect(last.said).toHaveLength(2);
    expect(await (await fetch(`${url}/`)).text()).toBe("week"); expect(weekOpen(f)!).toMatchObject({ key: "1 settled", settled: expect.stringMatching(/^Go on with what was settled/) });
  });
});

describe("the captain's decision in his own words", () => {
  /** Somebody who reads everything as one act, and says what he was sent. */
  const reader = (act: string | null, sent: unknown[] = []): Ask => (async (about: unknown) => { sent.push(about); return act === null ? null : { meant: { choice: act, probabilities: { [act]: 0.95 } }, sense: 0.95 }; }) as unknown as Ask;
  const asked = (own = true) => { const f = week(); if (own) f.own = true; weekLine(f, "council"); weekLine(f, nth(f, /would you have/)); return f; };
  it("is read, done, and kept as it was said", async () => {
    const f = asked(), r = await weekSaid(f, "Very well, Mr Ashby shall have his way", reader("take-1")); expect(text(r.lines)).toMatch(/Settled:/); expect(f.week.plan).toMatchObject({ by: "order" }); expect(f.sat!.said.at(-1)).toMatchObject({ words: "Very well, Mr Ashby shall have his way", act: "take-1" });
  });
  it("is asked for only with somebody to read it, and only there", async () => {
    const f = asked(false), sent: unknown[] = []; expect(text((await weekSaid(f, "Do as he says", reader("take-1", sent))).lines)).toMatch(/Choose 1 to/); expect(sent).toHaveLength(0);
    const g = week(); g.own = true; weekLine(g, "council"); await weekSaid(g, "Good morning", reader("take-1", sent)); expect(sent).toHaveLength(0);
    expect(text(weekLine(asked(), "x").lines)).toMatch(/Choose 1 to/); const h = asked(); await weekSaid(h, "leave", reader("take-1", sent)); expect(sent).toHaveLength(0); expect(h.sitting).toBeUndefined();
  });
  it("changes nothing when it could not be read", async () => { const f = asked(), n = f.sitting!.said.length; expect(text((await weekSaid(f, "Do as he says", reader(null))).lines)).toMatch(/nothing has been said/); expect(f.sitting!.said).toHaveLength(n); });
  it("is told to the page as it was read, the last of them too", async () => {
    const f = asked(); expect(councilAt(f)).toMatchObject({ own: true }); await weekSaid(f, '"We go to Dahouet"', reader("own-3")); expect(councilAt(f)!.said.at(-1)).toMatchObject({ words: "We go to Dahouet", act: "own-3" });
    const said = councilAt(f)!.said, made = councilAt(f)!.made!; expect(frameOf(play(begin(made), said))).toEqual(frameOf(f.sitting!.play));
  });
  it("is taken in the career, whose line of it may be typed again", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-council-")), store = careerStore("hale", dir); store.save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "week", week: createWeek(1), landed: "landed", pilot: "master" } } as Career);
    const go = async (last: string, ask: Ask) => { const { flow } = openCareer(store, { own: true }); await flowSaid(flow, "council", ask); const st = flow.stage as { flow: WeekFlow }; await flowSaid(flow, nth(st.flow, /would you have/), ask); return { flow, r: await flowSaid(flow, last, ask) }; };
    const one = await go("We'll do as Mr Lisle says", reader("take-2")); expect(one.r.kept).toMatch(/^~\{/); expect(bookEnded(one.flow)!.said).toHaveLength(2); const plan = store.load()!.service!.week!.plan;
    const w = store.load()!; delete w.service!.week!.council; delete w.service!.week!.plan; delete w.service!.week!.counsel; store.save(w); const sent: unknown[] = []; await go(one.r.kept!, reader("leave", sent)); expect(sent).toHaveLength(0); expect(store.load()!.service!.week!.plan).toEqual(plan);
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
