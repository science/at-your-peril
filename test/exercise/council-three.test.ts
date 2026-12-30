/** The officers' council in a week of three choices (docs/design/the-week.md, "Three choices"; T260): what they propose can be ordered, each thing takes two days in what they say, and nothing is promised of tomorrow's weather. */
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { objections, planStands, proposals, settled, type Plan } from "../../src/exercise/council-plans.ts";
import { agrees, standsReport, takes, type Ctx } from "../../src/exercise/council-words.ts";
import { councilClosed, councilOf } from "../../src/exercise/council.ts";
import { begin, play } from "../../src/exercise/lightbox.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { giveChoice } from "../../src/exercise/week-between.ts";
import { choicesLeft, nextStep } from "../../src/exercise/week-three.ts";
import { morningChoices, type Choice } from "../../src/exercise/week-day.ts";
import { weekReport } from "../../src/exercise/week-day.ts";
import { createWeek, type DayWeather, type Week } from "../../src/exercise/week.ts";

const WEST: DayWeather = { from: 270, force: 4 }, LIGHT: DayWeather = { from: 270, force: 3 };
const week = (days: DayWeather[] = [], o: Partial<Week> = {}): Week => { const w = createWeek(1, 29, { three: true }); w.weather = w.weather.map((_, i) => ({ ...(days[i] ?? WEST) })); w.temptations = []; return Object.assign(w, o); };
const career = (pilot: "smuggler" | "master" = "master"): Career => ({ ...newCareer("James Darrow"), service: { pilot } });
const RAID: Choice = { kind: "raid", district: "brehat", battery: "brehat" }, OFFING: Choice = { kind: "offing" };
const plan = (aims: Choice[], o: Partial<Plan> = {}): Plan => ({ by: "order", name: "Mr Ashby", role: "first-lieutenant", aims, day: 1, ...o });

describe("a plan, in a week of three choices", () => {
  it("for a place too far today is ordered this morning, and done tomorrow", () => {
    const w = week([LIGHT], { station: "saint-cast" }), s = planStands(w, plan([RAID])); expect(s).toMatchObject({ state: "wait", why: "far", tomorrow: true, today: RAID });
    expect(takes({ week: w } as Ctx, plan([RAID]), s)).toMatch(/go in against the battery at Bréhat tomorrow/); expect(agrees(w, s)).toMatch(/off Bréhat at daylight tomorrow/); expect(standsReport(w, s, "First lieutenant")).toMatch(/by daylight/);
  });
  it("waits on the wind until tomorrow, and nobody says that it will go round", () => { const w = week([{ from: 0, force: 5 }]), s = planStands(w, plan([RAID])); expect(s).toMatchObject({ state: "wait", why: "lee-shore", tomorrow: true, today: RAID }); expect(standsReport(w, s, "First lieutenant")).toMatch(/to see whether we can do it then/); });
  it("is not done by a day that only passed, nor by a day on which she was kept off", () => {
    const w = week(); w.log = [{ day: 1, choice: { kind: "show", district: "brehat" }, how: "reported", outcome: "kept-off", words: "" }, { day: 2, choice: OFFING, how: "reported", outcome: "quiet", words: "", between: true }]; w.day = 3;
    expect(planStands(w, plan([{ kind: "show", district: "brehat" }]))).toMatchObject({ state: "stands" }); expect(planStands(w, plan([OFFING]))).toMatchObject({ state: "stands", next: OFFING });
  });
  it("to lie quiet is spoken against for two days, and not on the last choice", () => {
    const c = companyOf(career(), week()), why = (day: number) => objections(week([], { day }), c, OFFING, "order").map((o) => o.why); expect(why(1)).toContain("a-day-lost"); expect(why(5)).not.toContain("a-day-lost");
  });
});

describe("the last choice of a week in which nothing has been done (T276)", () => {
  const said = (w: Week, c: Choice = OFFING): string => { while (choicesLeft(w) > 1) { const it = councilOf(w, companyOf(career(), w)); councilClosed(w, it, play(begin(it.book), [it.book.moments.table!.says!.findIndex((x) => x.act === "leave") + 1])); giveChoice(w, c); } return JSON.stringify(councilOf(w, companyOf(career(), w)).book); };
  it("is told of by the first lieutenant, and the soldiers' officer asks again when they are to land", () => {
    const w = week([], { royalists: royalistsOf(60) }), table = said(w);
    expect(table).toMatch(/days gone, sir, and there's nobody on that shore the worse for us/); expect(table).toMatch(/no more ways of telling them/);
  });
  it("is not told of when he has shown her on the coast, and nobody asks for soldiers whom she has not", () => {
    expect(said(week([], { royalists: royalistsOf(60) }), { kind: "show", district: "saint-cast" })).not.toMatch(/the worse for us|no more ways/); expect(said(week())).not.toMatch(/no more ways/);
  });
});

describe("the council after a party has been landed at Erquy, against all their advice (played on the page, 2026-12-30)", () => {
  it("nobody says that he knows it is to be left alone, or that it has not been seen, or that the soldiers ask when they are to be landed", () => {
    for (let s = 1; s <= 12; s++) {
      const w = Object.assign(createWeek(s, 29, { three: true, royalists: royalistsOf(60) }), { day: 3 });
      const before = JSON.stringify(councilOf(w, companyOf(career(), w)));
      w.log = [{ day: 1, choice: { kind: "raid", district: "erquy", battery: "erquy" }, how: "in-hand", outcome: "spiked", words: "" }, { day: 2, choice: OFFING, how: "reported", outcome: "quiet", words: "", between: true }];
      const after = JSON.stringify(councilOf(w, companyOf(career(), w)));
      expect(before, `seed ${s}`).toMatch(/leave it alone|asked to say nothing of it/);
      expect(after, `seed ${s}`).not.toMatch(/we're to leave it alone|asked to say nothing of it|when they are to be landed|sight of Erquy|fire a gun at the passengers|from this to the end of it/);
      expect(after, `seed ${s}`).toMatch(/then we went there|know us again at Erquy/);
      expect(after, `seed ${s}`).toMatch(/when they may go again/);
    }
  });
});

describe("the councils of many weeks", () => {
  it("propose what may be ordered, count the days in twos, and never speak of standing for a place as a thing by itself", () => {
    const wrong = /\b(a day gone|a day we shan't|another day of it|quiet day of it|stand for [\w-]+ through the night|for a day at sea|is as good tomorrow|One of the three|undefined)\b/i;
    for (let s = 1; s <= 40; s++) for (const landed of [28, 29, 30]) {
      const w = createWeek(s, landed, { three: true, ...(s % 2 ? { royalists: royalistsOf(60) } : {}) }), c = career(s % 3 ? "smuggler" : "master"), where = `seed ${s}, landed ${landed}`;
      while (nextStep(w).do === "choose") {
        const company = companyOf(c, w), ps = proposals(w, company); expect(ps.length, `${where}, day ${w.day}`).toBeGreaterThanOrEqual(Math.min(2, morningChoices(w).length));
        for (const p of ps) expect(morningChoices(w), `${where}, day ${w.day}: ${JSON.stringify(p)}`).toContainEqual(planStands(w, p).today);
        const it = councilOf(w, company), said = JSON.stringify(it.book.moments) + JSON.stringify(it.book.acts); expect(said.match(wrong)?.[0], `${where}, day ${w.day}`).toBeUndefined();
        const asked = play(begin(it.book), [it.book.moments.table!.says!.findIndex((x) => x.act === "leave") + 1]); councilClosed(w, it, asked);
        const p = ps[(s + w.day) % ps.length]!; settled(w, p, []); expect(choicesLeft(w)).toBeGreaterThan(0); giveChoice(w, planStands(w, p).today, { found: s % 2 === 0 });
      }
    }
  });
});

it("a week spent out of sight of the land: nobody at Erquy is said to have seen her", () => {
  const w = week(), quiet = (day: number, choice: Choice) => ({ day, choice, how: "reported" as const, outcome: "quiet" as const, words: "" });
  w.log = [quiet(1, OFFING), quiet(3, OFFING), quiet(5, OFFING)]; expect(weekReport(w).join(" ")).toMatch(/first that he had seen of us/); expect(weekReport(w).join(" ")).not.toMatch(/all seen us/);
});
