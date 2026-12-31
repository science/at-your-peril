/** The week by three choices as it is played (docs/design/the-week.md, "Three choices"; T260): what is typed, what is told of the days between, and the question on the second day; in the level and in the career. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { flowLine, openCareer, type CareerFlow } from "../../src/cli/career-flow.ts";
import { careerAtService } from "../../src/cli/career.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { openWeek, weekLine, weekLines, weekOpen, type WeekFlow } from "../../src/cli/week-flow.ts";
import { landingEnded, playedInHand, raidEnded } from "../../src/exercise/service.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { createWeek, type DayWeather, type Week } from "../../src/exercise/week.ts";
import { reportDay } from "../../src/exercise/week-day.ts";

const text = (lines: string[]) => lines.join(" ").replace(/\s+/g, " ");
const WEST: DayWeather = { from: 270, force: 4 }, NORTH: DayWeather = { from: 0, force: 5 }, GALE: DayWeather = { from: 270, force: 6 };
/** A week at the chart, its weather given, and any vessel in it. */
function flow(days: DayWeather[] = [], o: Partial<Week> = {}): WeekFlow { const { flow: f } = openWeek(1); f.week.weather = f.week.weather.map((_, i) => ({ ...(days[i] ?? WEST) })); f.week.temptations = []; Object.assign(f.week, o); return f; }
const said = (f: WeekFlow, ...lines: string[]) => text(lines.map((l) => weekLine(f, l)).at(-1)!.lines);
const LIGHT: DayWeather = { from: 270, force: 3 }, FAR = { station: "saint-cast" as const };

describe("the week by three choices, at the chart", () => {
  it("counts the choices on the morning, and says beside a thing when it would be done", () => {
    const f = flow([LIGHT], FAR), page = text(weekLines(f)); expect(page).toMatch(/\(day 1 of 6; the first of three choices\)/); expect(page).toMatch(/there's time for three things, and no more/);
    const there = said(f, "bréhat"); expect(there).toMatch(/Raid the battery at Bréhat\. \(Off it at daylight tomorrow\.\)/); expect(there).not.toMatch(/Stand for/);
    const p = weekOpen(f)!.chart.places[0]!; expect(p.things.map((t) => t.label)).toContain("Raid the battery at Bréhat."); expect(p.things[0]!.note).toBe("Off it at daylight tomorrow."); expect(weekOpen(f)!.chart.choice).toEqual({ n: 1, of: 3 });
  });
  it("on a morning with the wind on the land everything may be ordered, and she waits for it", () => {
    const f = flow([NORTH]); expect(said(f, "chart")).not.toMatch(/keep the sea today/); expect(said(f, "erquy")).toMatch(/if the wind goes round/);
    const told = said(f, "look into binic"); expect(told).toMatch(/It blew onto the land all day/); expect(told).toMatch(/THE EVENING OF THURSDAY 1 DECEMBER.*We looked into Binic/); expect(told).toMatch(/THE MORNING OF FRIDAY 2 DECEMBER 1796 \(day 3 of 6; the second of three choices\)/);
  });
  it("a thing done today, the next day passes in a few lines, and the morning after it is a choice", () => {
    const f = flow(), told = said(f, "show her off saint-quay"); expect(told).toMatch(/THE EVENING First lieutenant: We stood in off Saint-Quay/); expect(told).toMatch(/Thursday.*THE MORNING OF FRIDAY/); expect(told).not.toMatch(/MORNING OF THURSDAY/);
    expect(weekOpen(f)).toMatchObject({ key: "3", chart: { day: 3 }, days: [{ date: "Wednesday 30 November" }, { date: "Thursday 1 December", between: true }] });
  });
  it("a raid too far for today: the second morning opens on how it is to be done, and on nothing else", () => {
    const f = flow([LIGHT, LIGHT], FAR), told = said(f, "raid bréhat"); expect(told).toMatch(/be off it at daylight/); expect(told).toMatch(/THE MORNING OF THURSDAY 1 DECEMBER 1796 \(day 2 of 6\)/); expect(told).not.toMatch(/chart of the bay is on the table/);
    expect(told).toMatch(/1\. Settle with your officers.*2\. Leave all of it to them.*3\. Call it off/); const at = weekOpen(f)!; expect(at.council).toBeUndefined(); expect(at.question!.answers).toHaveLength(3); expect(at.days).toHaveLength(1);
    expect(said(f, "chart")).toMatch(/1 to settle/); expect(f.week.day).toBe(2);
    const done = said(f, "2"); expect(done).toMatch(/THE NIGHT/); expect(done).toMatch(/THE MORNING OF FRIDAY/); expect(f.week.log.map((l) => l.choice.kind)).toEqual(["stand", "raid"]);
  });
  it("called off, the day passes and the choice is spent", () => { const f = flow([LIGHT, LIGHT], FAR); said(f, "raid bréhat"); expect(said(f, "back")).toMatch(/Thursday.*THE MORNING OF FRIDAY 2 DECEMBER 1796 \(day 3 of 6/); expect(f.week.targets.brehat).toBe("standing"); });
  it("settled with the officers and broken off, the question is put again and not the chart", () => { const f = flow([LIGHT, LIGHT], FAR); said(f, "raid bréhat"); expect(said(f, "1")).toMatch(/THE BATTERY AT BRÉHAT/); const back = said(f, "leave"); expect(back).toMatch(/Settle with your officers/); expect(back).not.toMatch(/on the table/); });
  it("kept off it on the second day, the choice is spent and he is told why", () => { const f = flow([LIGHT, NORTH], FAR), told = said(f, "raid bréhat"); expect(told).toMatch(/straight onto the land at daylight/); expect(told).toMatch(/day 3 of 6; the second/); expect(weekOpen(f)!.question).toBeUndefined(); });
  const lugger = () => ({ temptations: [{ id: "privateer", kind: "privateer" as const, district: "saint-quay" as const, harbour: "saint-quay", state: "there" as const }] });
  it("a vessel found by looking is offered for the second day: yes, or no", () => {
    const f = flow([], lugger()), told = said(f, "look into saint-quay"); expect(told).toMatch(/THE MORNING OF THURSDAY/); expect(told).toMatch(/Let her be/); expect(said(f, "yes")).toMatch(/THE BOATS AT SAINT-QUAY/);
    const g = flow([], lugger()); said(g, "look into saint-quay"); expect(said(g, "no")).toMatch(/Thursday.*THE MORNING OF FRIDAY/); expect(g.week.temptations[0]!.state).toBe("there"); expect(said(g, "saint-quay")).toMatch(/Cut out the privateer/);
    const h = flow([WEST, GALE], lugger()); expect(said(h, "look into saint-quay")).toMatch(/too much sea.*THE MORNING OF FRIDAY/);
  });
  // "Will you settle with us how it's to be done?" was answered "yes", and he was shown the numbers again, for ever (played by a captain who says yes, 2026-12-28).
  it("asked on the day itself whether he will settle it with them, a plain yes is an answer", () => { const f = flow([LIGHT]); expect(said(f, "raid saint-quay")).toMatch(/tonight\. Will you settle with us/); expect(said(f, "yes")).toMatch(/THE BATTERY AT SAINT-QUAY/); });
  it("the council is called only on a morning with a choice", () => { const f = flow(); expect(weekOpen(f)!.council).toBeDefined(); const g = flow([LIGHT, LIGHT], FAR); said(g, "raid bréhat"); expect(weekOpen(g)!.council).toBeUndefined(); });
  it("on the second day of something else, what was settled for another place is not spoken of", () => {
    const f = flow([LIGHT, LIGHT], { ...FAR, plan: { by: "captain" as const, name: "", day: 1, aims: [{ kind: "raid" as const, district: "saint-quay" as const, battery: "saint-quay" }] } }); expect(weekOpen(f)!.settled).toBeDefined();
    const told = said(f, "raid bréhat"); expect(told).not.toMatch(/settled (stands|is off)|We settled/); const at = weekOpen(f)!; expect(at.settled).toBeUndefined(); expect(at.stands).toBeUndefined(); expect(at.plan).toBeUndefined();
  });
  it("what a raid at Erquy does to the cove is said once, though he went back to the chart after hearing it", () => {
    const f = flow([LIGHT, LIGHT, NORTH, LIGHT]); expect(said(f, "raid erquy")).toMatch(/rouse the whole place/); said(f, "back"); said(f, "lie in the offing");
    expect(said(f, "raid erquy")).toMatch(/THE MORNING OF SATURDAY/); expect(text(weekOpen(f)!.question!.words)).not.toMatch(/rouse the whole place/);
  });
  it("a thing pressed on the page is that thing, though its name begins with go", () => {
    const f = flow([], { temptations: [{ id: "convoy", kind: "convoy", district: "saint-brieuc", harbour: "le-legue", state: "there", known: 1 }] }), label = weekOpen(f)!.chart.places.flatMap((p) => p.things).find((t) => /^Go after the convoy/.test(t.label))!.label;
    expect(said(f, label)).toMatch(/THE EVENING.*corvette/); expect(f.week.log[0]!.choice.kind).toBe("take");
  });
  it("after the third the week ends, told in three heads", () => {
    const f = flow(), lie = () => weekLine(f, "lie in the offing"); lie(); lie(); const end = lie(); expect(end.then).toEqual({ menu: true }); const told = text(end.lines); expect(told).toMatch(/THE WEEK'S END/); expect(told).toMatch(/Wednesday 30 November and Thursday 1 December: lay in the offing\. Friday 2 and Saturday 3 December: lay in the offing\. Sunday 4 and Monday 5 December: lay in the offing\./); expect(weekOpen(f)).toBeNull();
  });
  it("taken up again in the middle of a choice, it stands where it stood", () => { const f = flow([LIGHT, LIGHT], FAR); said(f, "raid bréhat"); const g: WeekFlow = { week: structuredClone(f.week) }, lines = text(weekLines(g)); expect(lines).toMatch(/THE MORNING OF THURSDAY/); expect(weekOpen(g)!.question!.answers).toEqual(weekOpen(f)!.question!.answers); });
  it("an older week goes on with a choice every morning", () => {
    const f: WeekFlow = { week: createWeek(1) }; f.week.weather = f.week.weather.map(() => WEST); const told = text(weekLines(f)); expect(told).toMatch(/\(day 1 of 6\)/); expect(said(f, "lie in the offing")).toMatch(/THE MORNING OF THURSDAY 1 DECEMBER 1796 \(day 2 of 6\)/);
  });
});

describe("in the career", () => {
  /** The career at the week, the weather given; `days` are done already. */
  function career(weather: DayWeather[], change: (w: Week) => void = () => {}): { f: CareerFlow; store: ReturnType<typeof careerStore>; open: () => { f: CareerFlow; told: string } } {
    const store = careerStore("hale", mkdtempSync(join(tmpdir(), "week-three-"))), c = landingEnded({ ...careerAtService("Thomas Hale"), path: ["a-particular-service"] }, "landed", 3), w = c.service!.week!; delete w.hours; // a save of before the week went by hours (T290)
    w.weather = w.weather.map((_, i) => ({ ...(weather[i] ?? WEST) })); w.temptations = []; change(w); store.save(c);
    const open = () => { const o = openCareer(store, { own: true }); return { f: o.flow, told: text(o.lines) }; };
    return { f: open().f, store, open };
  }
  it("a new career's week goes by three choices, and a raid at Erquy on the first day is played, and the second passes when he comes back", () => {
    const { f, store, open } = career([]); expect(store.load()!.service!.week!.three).toEqual({});
    flowLine(f, "raid erquy"); flowLine(f, "1"); expect(flowLine(f, "2").then).toEqual({ level: "raid-night", service: true });
    store.save(raidEnded(store.load()!, { outcome: "destroyed", wounded: 2, killed: 0, missing: 0, byDay: false } as never));
    const back = open(); expect(back.told).toMatch(/THE EVENING.*THE MORNING OF \w+ \d+ \w+ 1796 \(day 3 of 7; the second of three choices\)/); expect(store.load()!.service!.week!).toMatchObject({ day: 3, log: [{ how: "in-hand" }, { between: true }] }); expect(open().told).toMatch(/day 3 of 7/);
  });
  it("on the second day it is played too, from the question; and left at it, the question is there again", () => {
    const { f, store, open } = career([NORTH, WEST]); const asked = text(flowLine(f, "raid erquy").lines); expect(asked).toMatch(/soldiers on the cliff|Play it yourself/);
    if (!store.load()!.service!.week!.log.length) flowLine(f, "1");
    const again = open(); expect(again.told).toMatch(/Play it yourself/); flowLine(again.f, "1"); expect(flowLine(again.f, "1").then).toEqual({ level: "raid", service: true }); expect(store.load()!.service!.pending).toMatchObject({ choice: { kind: "raid", battery: "erquy" } });
  });
  it("the blow ridden out at anchor is told in the evening, and no level is made of it: there is nothing in it for him to decide", () => {
    const { f, store } = career([{ from: 270, force: 6, blow: true }], (w) => { w.royalists = royalistsOf(88); }), r = flowLine(f, "ride out the blow at anchor close under the land"), told = text(r.lines);
    expect(r.then).toBeUndefined(); expect(store.load()!.service!.pending).toBeUndefined();
    expect(told).toMatch(/THE EVENING.*We rode out the blow at anchor under the land, sir.*M\. de Kergoat's people were kept below, clear of the cable/); expect(told).toMatch(/day 3 of 7; the second of three choices/);
  });
  it("of a raid at Erquy the first lieutenant says where the cove lies from it: under the cape, or by the pilot's bay three miles along the shore (T279)", () => {
    const asked = (pilots: boolean) => { const { f } = career([NORTH, WEST], (w) => { if (pilots) w.royalists = royalistsOf(60); }); return text(flowLine(f, "raid erquy").lines); };
    expect(asked(false)).toMatch(/The cove is under that same cape, sir.*soldiers on the cliff after it/); expect(asked(true)).toMatch(/The cove is only three miles from there, sir.*soldiers along that shore after it/); expect(asked(true)).not.toMatch(/same cape|cliff/);
  });
  it("the last day of it passed on coming back, the week ends there", () => {
    const { store, open } = career([], (w) => { while (w.day < 5) reportDay(w, { kind: "offing" }); }); const { f } = open(); flowLine(f, "raid erquy"); flowLine(f, "1"); flowLine(f, "1");
    store.save(raidEnded(store.load()!, null)); const end = open(); expect(end.told).toMatch(/THE WEEK'S END/); expect(store.load()!.service!.part).toBe("pickup"); expect(playedInHand({ kind: "raid", district: "erquy", battery: "erquy" })).toBe(true);
  });
});
