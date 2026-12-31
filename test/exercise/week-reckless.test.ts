/** Men landed again before they have slept, and a battery tried again that has beaten them off (the user, 2026-12-30; docs/design/the-wounded-first.md): neither is forbidden; both are warned of twice, and come out as they were told. */
import { describe, expect, it } from "vitest";
import { newCareer } from "../../src/exercise/career.ts";
import { raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { openWeek, weekLine, type WeekFlow } from "../../src/cli/week-flow.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { carryOn, sendIn } from "../../src/exercise/week-carry.ts";
import { nightFor, raidNightFor, reportDay } from "../../src/exercise/week-day.ts";
import { endOf, type Leg } from "../../src/exercise/week-hours.ts";
import { lay, reckon } from "../../src/exercise/week-legs.ts";
import { beatenAt, wearyAt } from "../../src/exercise/week-reckless.ts";
import { createWeek, type Choice, type DayLog, type Week } from "../../src/exercise/week.ts";
import { openCouncil, planSituation } from "../../src/orders/raid-council.ts";
import { assaultChance } from "../../src/orders/raid.ts";
import { councilLines } from "../../src/present/raid-words.ts";

const WSW = { from: 247, force: 4 };
const RAID: Extract<Choice, { kind: "raid" }> = { kind: "raid", district: "saint-quay", battery: "saint-quay" }, QUAY: Leg = { kind: "land", district: "saint-quay", battery: "saint-quay" };
/** Off Saint-Quay at half past nine in the evening of the second day, after what is given. */
function week(seed: number, log: DayLog[] = [], at = 45.5): Week {
  const w = createWeek(seed, 29, { hours: true, royalists: royalistsOf(60) }); w.weather = w.weather.map(() => ({ ...WSW })); w.temptations = []; w.station = "saint-quay"; w.day = 2; w.hours!.at = at; w.log = log; return w;
}
const deed = (choice: Choice, outcome: DayLog["outcome"], until: number): DayLog => ({ day: 1, at: until - 3, until, choice, how: "reported", led: "first-lieutenant", outcome, words: "" });
const TIRED = [deed({ kind: "raid", district: "brehat", battery: "brehat" }, "destroyed", 42)], BEATEN = [deed(RAID, "beaten-off", 26)];
const text = (l: string[]) => l.join(" ").replace(/\s+/g, " "), say = (f: WeekFlow, line: string) => text(weekLine(f, line).lines);
function flow(log: DayLog[], royalists = 60): WeekFlow { const f = openWeek(3, { hours: true, royalists: royalistsOf(royalists) }).flow, w = week(3, log); Object.assign(f.week, { ...w, royalists: royalistsOf(royalists), hours: { ...f.week.hours!, at: 45.5 } }); return f; }

describe("men who have not slept, and the battery that beat them", () => {
  it("are told apart: how weary they are goes by the hours since they were last aboard, and twelve are enough", () => {
    expect(wearyAt(week(1, TIRED), 43)).toBe(1); expect(wearyAt(week(1, TIRED), 53)).toBeGreaterThanOrEqual(0.5); expect(wearyAt(week(1, TIRED), 54)).toBe(0); expect(wearyAt(week(1))).toBe(0);
    expect(beatenAt(week(1, BEATEN), "saint-quay")).toBeDefined(); expect(beatenAt(week(1, BEATEN), "brehat")).toBeUndefined(); expect(beatenAt(week(1, [deed(RAID, "withdrawn", 26)]), "saint-quay")).toBeUndefined();
    const old = week(1, [...BEATEN, ...TIRED]); delete old.hours; expect(beatenAt(old, "saint-quay")).toBeUndefined(); expect(wearyAt(old, 43)).toBe(0);
  });
  it("are both marked on the plan", () => {
    const a = week(1, TIRED); lay(a, QUAY); expect(reckon(a).legs.at(-1)!.why).toContain("spent"); const b = week(1, BEATEN); lay(b, QUAY); expect(reckon(b).legs.at(-1)!.why).toContain("again"); expect(reckon(b).legs.at(-1)!.why).not.toContain("spent");
  });
  it("come to grief for the most part, and dearly", () => {
    const of = (log: DayLog[]) => { let beaten = 0, hit = 0; const N = 150; for (let s = 1; s <= N; s++) { const w = week(s, structuredClone(log)); lay(w, QUAY); expect(carryOn(w, (c) => reportDay(w, c)).why).toBe("ask"); sendIn(w, () => reportDay(w, RAID)); const l = w.log.at(-1)!; if (l.outcome === "beaten-off") { beaten++; if (log.length) expect(l.words).toMatch(log === BEATEN ? /more men in it than the last time/ : /had no sleep/); } hit += 60 - w.royalists!.fit + w.killed + w.wounded; } return { beaten: beaten / N, hit: hit / N }; };
    const plain = of([]), tired = of(TIRED), again = of(BEATEN);
    expect(tired.beaten).toBeGreaterThan(0.6); expect(again.beaten).toBeGreaterThan(0.8); expect(tired.hit).toBeGreaterThan(1.7 * plain.hit); expect(again.hit).toBeGreaterThan(1.7 * plain.hit);
  });
  it("take nothing from a week in which neither is so, to the last die", () => {
    const w = week(5); expect(raidNightFor(w, RAID)).not.toHaveProperty("weary"); expect(raidNightFor(w, RAID)).not.toHaveProperty("again"); w.temptations = [{ id: "x", kind: "gun-boat", harbour: "binic", district: "saint-quay", state: "there", known: 1 } as Week["temptations"][number]];
    const take = { kind: "take", district: "saint-quay", temptation: "x" } as const, fresh = nightFor(w, take); w.log = TIRED; const n = nightFor(w, take); expect(n.hold).toBeLessThan(fresh.hold); expect(n.quiet).toBeLessThan(fresh.quiet); expect(n.danger).toBeGreaterThan(fresh.danger); expect(n.dice).toEqual(fresh.dice);
  });
});

describe("warned of twice", () => {
  it("tired: when it is laid off, and with the boats alongside, where they may sleep first or be sent all the same", () => {
    const f = flow(TIRED); expect(say(f, "land")).toMatch(/They'd have had no sleep since they were last away, sir\. .*beaten off/); const said = say(f, "go"); expect(said).toMatch(/asleep on their feet/); expect(said).toMatch(/1\. Let them sleep first\. 2\. Go in all the same\. 3\. Not yet/);
    const g = structuredClone(f); say(g, "1"); expect(g.week.hours!.at).toBeGreaterThanOrEqual(Math.min(54, endOf(g.week))); expect(g.week.log.filter((l) => l.choice.kind === "raid")).toHaveLength(1);
    say(f, "2"); expect(f.week.log.at(-1)!.choice).toEqual(RAID);
  });
  it("the same battery: called reckless when it is laid off, by the man who would go up to it, and once more before they go", () => {
    const f = flow(BEATEN); expect(say(f, "land")).toMatch(/It is reckless to try it again/); const said = say(f, "go"); expect(said).toMatch(/M\. de Kergoat: .*beaten again/); expect(said).toMatch(/1\. Go in all the same\. 2\. Not yet/);
    const g = flow(BEATEN, 0); expect(say(g, "land")).toMatch(/First lieutenant: .*reckless/); expect(say(g, "go")).toMatch(/beaten again/); say(g, "1"); expect(g.week.log.at(-1)!.choice).toEqual(RAID);
  });
});

describe("the raid at Erquy played from the deck", () => {
  const at = (log: DayLog[]) => { const c = newCareer("Hale"), w = week(3, log); w.station = "erquy"; c.service = { mission: 2, week: w } as never; return raidOptionsFor(c); };
  const ERQUY: Choice = { kind: "raid", district: "erquy", battery: "erquy" };
  it("has them weary, or a guard that has been made ready for them, and is told of it by the first lieutenant", () => {
    const tired = at(TIRED), again = at([deed(ERQUY, "beaten-off", 26)]); expect(tired.weary).toBeGreaterThan(0.5); expect(tired).not.toHaveProperty("again"); expect(again).toMatchObject({ again: true }); expect(again).not.toHaveProperty("weary"); expect(at([])).not.toHaveProperty("weary");
    const chance = (o: Parameters<typeof raidLevel>[1]) => { const w = raidLevel(2, o); openCouncil(w); const p = w.council!.plan, s = planSituation(w, p); return { chance: assaultChance(p, s, s.alarmed), guard: s.guard, said: councilLines(w).join("\n") }; };
    const plain = chance({ royalists: 60 }), a = chance({ royalists: 60, weary: 1 }), b = chance({ royalists: 60, again: true });
    expect(a.chance).toBeLessThan(plain.chance); expect(b.chance).toBeLessThan(0.4); expect(b.guard).toBeGreaterThan(2 * plain.guard); expect(a.said).toMatch(/had no sleep/); expect(b.said).toMatch(/beat us off from here/);
  });
});
