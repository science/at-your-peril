/** What a third newcomer found in the week at the terminal (2026-12-26; docs/design/the-council.md, "A third player's diary"). */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { careerMain } from "../../src/cli/play-career.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { weekLine, weekSaid, type WeekFlow } from "../../src/cli/week-flow.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { frameOf } from "../../src/exercise/lightbox.ts";
import { reportDay } from "../../src/exercise/week-day.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";

const flat = (ls: string[]) => ls.join(" ").replace(/\s+/g, " ");
const week = (o: Partial<Week> = {}, from = 270, force = 4): Week => { const w = createWeek(1); w.weather = w.weather.map(() => ({ from, force })); w.temptations = []; delete w.corvette; return Object.assign(w, o); };
const flow = (w = week()): WeekFlow => ({ week: w });
const said = (f: WeekFlow, ...ls: string[]) => ls.map((l) => flat(weekLine(f, l).lines)).at(-1)!;
const plans = (w = week()) => { const f = flow(w); said(f, "council", "What would you have me do?"); return f; };
const LOOK = { kind: "look", district: "saint-quay", harbour: "binic" } as const;

describe("a number at the council", () => {
  it("means the list last printed, after a line that could not be read, in a career played a line at a time", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-third-")); await careerMain(["new", "hale"], root);
    const store = careerStore("hale", join(root, "games", "career-hale"));
    store.save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "week", week: week(), landed: "landed", pilot: "smuggler" } } as Career);
    const { writeFileSync } = await import("node:fs"); writeFileSync(join(root, "games", "career-hale", "flow.json"), "{}");
    const one = async (l: string) => flat(await careerMain(["say", "hale", l], root));
    await one("council"); await one("What would you have me do?"); const list = await one("mumble the frigate"); expect(list).toMatch(/could not be read/);
    // What is typed next is taken at the list that he has before him, whatever was typed before it.
    const own = await one("something else"); expect(own).toMatch(/They wait for you to say what it is|what it is/); const shown = /4\. ([^.]*)\./.exec(own)![1]!; expect(shown).toMatch(/^We'll/);
    const four = await one("4"); expect(four).toMatch(/I have heard you, and we'll/);
  });
  it("is never moved under him by a line that nobody could read", async () => {
    const f = plans(); f.own = true; const before = JSON.stringify(frameOf(f.sitting!.play)); const r = await weekSaid(f, "mumble the frigate", (async () => null) as never); expect(r.unread).toBe(true); expect(JSON.stringify(frameOf(f.sitting!.play))).toBe(before);
  });
});

describe("what he orders at the council in plain words, with nobody to read them", () => {
  it("is understood where it is something that may be done today", () => {
    const f = plans(); expect(said(f, "We'll go in tonight and blow up the battery at Saint-Brieuc")).toMatch(/I have heard you, and we'll [^.]*battery on the Pointe du Roselier/); said(f, "1"); expect(f.week.plan).toMatchObject({ by: "captain", aims: [{ kind: "raid", battery: "roselier" }] });
    const g = plans(); const r = said(g, "look into Binic"); expect(r).toMatch(/I have heard you|Settled: look into Binic/);
    const h = flow(); said(h, "council"); expect(said(h, "let us look into Dahouët")).toMatch(/I have heard you/); said(h, "1"); expect(h.week.plan).toMatchObject({ aims: [{ kind: "look", harbour: "dahouet" }] });
    const i = plans(); said(i, "I have something else in mind."); expect(said(i, "look into Dahouët")).toMatch(/I have heard you/);
  });
  it("settles nothing when it is no order: a doubt, a question, or a man's name", () => {
    for (const l of ["I'd not look into Binic", "what if we raid Bréhat?", "Mr Ashby", "Mr Lisle?"]) { const f = plans(); said(f, l); expect(f.week.plan, l).toBeUndefined(); expect(f.sitting, l).toBeTruthy(); }
  });
  it("asks a man what he says, by whatever words it is asked in", () => { const f = flow(); said(f, "council", "1"); const names = frameOf(f.sitting!.play).says.map((s) => s.words).join(" "); expect(names).toMatch(/And you, Renouf\?|What do you say, Renouf\?/); expect(said(f, "What do you think, Renouf?")).toMatch(/Renouf/); expect(f.sitting!.said).toHaveLength(2); });
  it("is answered truly about the passage back to the cove, and is still asked what he will do", () => {
    const ask = "Shall we be back at the cove by tomorrow night, Mr Penhallow?";
    const f = plans(week({ day: 6, station: "brehat" }, 100, 2)); const n = frameOf(f.sitting!.play).says.length, r = said(f, ask); expect(r).toMatch(/Yes, sir.*says Mr Penhallow.*Bréhat.*nineteen and a half hours.*not from Bréhat, if we've boats ashore there until the morning/); expect(r).toMatch(new RegExp(`Choose 1 to ${n}`)); expect(frameOf(f.sitting!.play).says).toHaveLength(n);
    const g = plans(week({ day: 6, station: "brehat" })); expect(said(g, ask)).toMatch(/by dusk tomorrow/); expect(said(g, ask)).not.toMatch(/Not from/);
    const k = plans(week({ day: 6, station: "brehat" }, 100, 1)); expect(said(k, ask)).toMatch(/Not from Bréhat, sir.*says Mr Penhallow/);
    const h = flow(week({ day: 3 })); said(h, "council"); expect(said(h, "Will we be back in time?")).toMatch(/Mr Penhallow.*hours/);
  });
});

describe("a vessel that cannot be cut out", () => {
  it("is answered by an officer, of the harbour that was named", () => {
    const w = week({ station: "saint-quay" }); w.patrols["saint-quay"] = ["chasse-maree", "lugger"]; reportDay(w, LOOK);
    const r = said(flow(w), "cut out the lugger at Binic"); expect(r).toMatch(/First lieutenant: .*a chasse-marée and a lugger.*Binic.*not.*anchor/i); expect(r).not.toMatch(/know of nothing/); expect(r).not.toMatch(/at Saint-Quay to be cut out/);
    const c = plans(w); expect(said(c, "cut out the lugger at Binic")).toMatch(/First lieutenant: .*Binic/); expect(c.sitting).toBeTruthy(); expect(c.week.plan).toBeUndefined();
  });
  it("is no coaster; nor anything in a harbour that nobody has seen into", () => {
    const w = week({ station: "saint-cast" }); reportDay(w, { kind: "look", district: "saint-cast", harbour: "saint-cast" } as never); const f = flow(w);
    expect(said(f, "cut out one of the coasters at Saint-Cast")).toMatch(/First lieutenant: .*coaster/); expect(said(flow(week({ station: "saint-quay" })), "cut out a Newfoundland ship at Binic")).toMatch(/not a sail in them/); expect(said(flow(), "cut out the lugger at Binic")).toMatch(/Nobody has looked into Binic/);
  });
  it("nor is a lookout post, when he does not say which; and nothing is settled by it, on the chart or at the council", () => {
    for (const f of [flow(), plans()]) { expect(said(f, "land a party tonight and burn the lookout post")).toMatch(/First lieutenant: A lookout post, sir\?.*furze.*battery/); expect(f.week.day).toBe(1); expect(f.week.plan).toBeUndefined(); }
  });
  it("nor is a lookout post a thing to land for, and he says why", () => { expect(said(flow(week({ station: "saint-cast" })), "land a party tonight and burn the lookout post at Saint-Cast")).toMatch(/First lieutenant: .*furze.*no battery/); expect(said(flow(week({ station: "brehat" })), "burn the lookout post at bréhat")).toMatch(/furze.*battery's another matter/); });
});

describe("a night's work with the boats", () => {
  it("is asked about by an officer, and never outside the story, when it cannot be played", () => {
    const w = week({ station: "brehat" }); w.temptations = [{ id: "her", kind: "privateer", district: "brehat", harbour: "brehat", known: 1, state: "there" }];
    for (const l of ["raid brehat", "cut out the privateer"]) { const r = said(flow(w), l); expect(r).not.toMatch(/Outside the story|can't be played|left to chance|dice/i); expect(r).toMatch(/First lieutenant: .*1\. Settle/); }
    const f = flow(w), end = said(f, "raid brehat", "2"); expect(end).not.toMatch(/Left to chance/); expect(end).toMatch(/Mr Ashby/);
  });
});
