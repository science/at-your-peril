/** The officers' council in a week that goes by hours (docs/design/the-weeks-plan-as-built.md; T290, WP5): their plans in legs, with the hours of each; and what is said against his own by its hours. */
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { legsOf } from "../../src/exercise/council-legs.ts";
import { objections, planStands, proposals, settled } from "../../src/exercise/council-plans.ts";
import { councilClosed, councilOf } from "../../src/exercise/council.ts";
import { begin, faultsOf, frameOf, say, sayingsOf, type Play } from "../../src/exercise/lightbox.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { eightOn, endOf, nightOn, type Leg } from "../../src/exercise/week-hours.ts";
import { deedOf, faults, lay, layAims, reckon } from "../../src/exercise/week-legs.ts";
import { reportDay } from "../../src/exercise/week-day.ts";
import { createWeek, type Choice, type DayWeather, type Week } from "../../src/exercise/week.ts";

const PAINTINGS = new Set(readdirSync("tools/scene/public/stills").map((f) => f.replace(/\.webp$/, "")));
const WSW: DayWeather = { from: 247, force: 4 };
const week = (seed = 3, o: Partial<Week> = {}, came = 120): Week => { const w = createWeek(seed, 28, { hours: true, royalists: royalistsOf(came) }); w.weather = w.weather.map(() => ({ ...WSW })); w.temptations = []; return Object.assign(w, o); };
const deeds = (legs: readonly Leg[]): Choice[] => legs.map(deedOf).filter((c): c is Choice => !!c && c.kind !== "beach");
/** Everything that is told in a council in which he says these things, by what each does. */
function through(w: Week, ...acts: string[]): { p: Play; told: string } {
  const k = councilOf(w, companyOf(null, w)); let p = begin(k.book); const out: string[] = [], hear = () => { const f = frameOf(p); out.push(...(f.answer ? [f.answer.words] : []), ...f.lines.map((l) => l.words)); }; hear();
  for (const a of acts) { const i = sayingsOf(p).findIndex((s) => s.act === a); expect(i, `${a} is not among ${sayingsOf(p).map((s) => s.act).join(", ")}`).toBeGreaterThanOrEqual(0); p = say(p, i + 1); hear(); }
  if (p.end) councilClosed(w, k, p); return { p, told: out.join("\n") };
}

describe("a plan of theirs, in legs", () => {
  it("is one that can be done as it is laid off, in every week and on every morning of it", () => {
    for (let seed = 1; seed <= 60; seed++) for (const day of [1, 3, 5]) {
      const w = createWeek(seed, 28, { hours: true, royalists: royalistsOf(seed % 2 ? 120 : 0) }); w.day = day; w.hours!.at = eightOn(day);
      const all = proposals(w, companyOf(null, w)); expect(all.length, `seed ${seed}, day ${day}`).toBeGreaterThan(1);
      for (const p of all) { const legs = legsOf(w, p), r = reckon(w, legs); expect(legs.length, JSON.stringify(p)).toBeGreaterThan(0); expect(faults(r), `${seed} ${day} ${JSON.stringify(p.aims)}`).toEqual([]); expect(deeds(legs)).toEqual(p.aims.filter((a) => a.kind !== "offing")); expect(p.aims.some((a) => a.kind === "anchorage" || a.kind === "stand")).toBe(false); }
    }
  });
  it("alters nothing that he has laid off himself", () => { const w = week(); lay(w, { kind: "sail", to: "frehel" }); const was = JSON.stringify(w); legsOf(w, proposals(w, companyOf(null, w))[0]!); expect(JSON.stringify(w)).toBe(was); });
  it("has a look at a landing that nobody has seen, if she would be there by daylight and it costs no hours; but the second lieutenant would not have waited for it", () => {
    const w = week(3, { station: "saint-quay" }), aims: Choice[] = [{ kind: "raid", district: "saint-quay", battery: "saint-quay" }], his = legsOf(w, { by: "order", aims }), lisle = legsOf(w, { by: "french", aims });
    expect(his.map((l) => l.kind)).toEqual(["look", "wait", "land"]); expect(lisle.map((l) => l.kind)).toEqual(["wait", "land"]); expect(his[0]).toMatchObject({ from: "far" });
    const late = week(3, { station: "saint-quay" }); late.hours!.at = 20; expect(legsOf(late, { by: "order", aims }).some((l) => l.kind === "look")).toBe(false);
  });
  it("that begins by landing them over the dry sand says so with its hours, and no other does", () => {
    let dry = 0; for (let seed = 1; seed <= 6; seed++) for (const day of [1, 3]) {
      const w = createWeek(seed, 29, { hours: true, royalists: royalistsOf(120) }); w.day = day; w.hours!.at = eightOn(day); const c = companyOf(null, w);
      const sand = proposals(w, c).some((p) => reckon(w, legsOf(w, p)).legs.find((x) => deeds([x.leg]).length)?.why.includes("sand")), says = JSON.stringify(councilOf(w, c).book).includes("It's dry there at that hour, but the tide would bring the boats in for us before we were back."); expect(says, `${seed} ${day}`).toBe(sand); if (says) dry++;
    } expect(dry).toBeGreaterThan(0);
  });
  it("that begins with keeping out of sight waits until the next morning for the rest of it", () => {
    const w = week(), legs = legsOf(w, { by: "surgeon", aims: [{ kind: "offing" }, { kind: "raid", district: "brehat", battery: "brehat" }] }), r = reckon(w, legs).legs;
    expect(r.find((x) => x.leg.kind === "land")!.from).toBeGreaterThan(nightOn(w, 2).dusk); expect(r[0]!.to).toBeCloseTo(eightOn(2), 1);
  });
});

describe("the council by hours", () => {
  it("gives the hours of each plan as it is put, and says nothing of two days, nor of what cannot be done by dark", () => {
    for (let seed = 1; seed <= 40; seed++) for (const day of [1, 2, 4, 6]) {
      const w = createWeek(seed, 28, { hours: true, royalists: royalistsOf(seed % 3 ? 90 : 0) }); w.day = day; w.hours!.at = eightOn(day);
      const { told } = through(w, "advise", "against"); expect(told, `${seed} ${day}`).not.toMatch(/two days gone|three things to choose|things to choose|before dark|by dark|by the evening|out of reach|two days' beef|undefined|NaN|null/);
      if (proposals(w, companyOf(null, w)).some((p) => p.aims[0]!.kind !== "offing")) expect(told).toMatch(/(o'clock|half past|midnight|noon)/);
    }
  });
  it("is a book with nothing wrong in it, on any morning, with a plan of his own on the chart or none", () => {
    for (let seed = 1; seed <= 12; seed++) for (const own of [false, true]) { const w = createWeek(seed, 28, { hours: true, royalists: royalistsOf(60) }); if (own) lay(w, { kind: "land", district: "saint-quay", battery: "saint-quay" }); expect(faultsOf(councilOf(w, companyOf(null, w)).book, PAINTINGS), `${seed} ${own}`).toEqual([]); }
  });
  it("lays them off on the chart for him to look at, and nothing is settled by it", () => {
    const w = week(), { p } = through(w, "advise", "chart"); expect(p.end).toBe("chart"); expect(w.plan).toBeUndefined(); expect(w.put!.plans.length).toBeGreaterThan(1); expect(w.put!.at).toBe(w.hours!.at);
  });
  it("speaks against what he has laid off himself by its hours, those whose matter it is, and he may let it stand", () => {
    const w = week(3, { station: "saint-quay" }); w.hours!.at = 9; lay(w, { kind: "land", district: "saint-quay", battery: "saint-quay" }); lay(w, { kind: "sail", to: "brehat" }); lay(w, { kind: "wait", until: { at: endOf(w) - 1 } }); const legs = structuredClone(w.hours!.legs);
    const { p, told } = through(w, "mine"); expect(told).toMatch(/broad day, Captain," says M\. de Kergoat/); expect(told).toMatch(/not be back at the cove when we're wanted," says Mr Penhallow/); expect(told).not.toMatch(/Master:|First lieutenant:/); expect(p.end).toBeFalsy();
    const again = week(3, { station: "saint-quay" }); again.hours!.legs = structuredClone(legs); again.hours!.at = 9; const stood = through(again, "mine", "stands"); expect(stood.p.end).toBe("mine"); expect(again.hours!.legs).toEqual(legs); expect(again.plan).toMatchObject({ by: "captain", aims: [{ kind: "raid", district: "saint-quay" }] });
  });
  it("has nobody speak for the master of taking the ship in, while there is a master", () => {
    for (let seed = 1; seed <= 20; seed++) { const w = week(seed); layAims(w, [{ kind: "raid", district: "brehat", battery: "brehat" }, { kind: "raid", district: "saint-quay", battery: "saint-quay" }]); const { told } = through(w, "mine"); expect(told).not.toMatch(/(I must take the ship|the lead going|wind may have shifted|see them in the dark)[^\n]*Mr Ashby|Mr Ashby[^\n]*(I must take the ship)/); expect(told).toMatch(/They take \S+ first\.|says Mr Penhallow/); }
  });
  it("is not asked about a plan of his that has nothing in it to be done", () => { const w = week(); lay(w, { kind: "sail", to: "frehel" }); expect(sayingsOf(begin(councilOf(w, companyOf(null, w)).book)).some((s) => s.act === "mine")).toBe(false); });
});

describe("what is said against a thing by its hours", () => {
  it("is that there would be little over to come home in, when there would be; and not on a day by its number", () => {
    const w = week(), aim: Choice = { kind: "show", district: "brehat" }, why = () => objections(w, companyOf(null, w), aim, "captain").map((o) => o.why); expect(why()).not.toContain("back-in-time");
    w.day = 5; w.hours!.at = endOf(w) - reckon(w, [{ kind: "show", district: "brehat" }]).home.hours - 16; const r = reckon(w, legsOf(w, { by: "captain", aims: [aim] })); expect(r.home.spare).toBeLessThan(14);
    w.hours!.at += r.home.spare - 2; expect(why()).toContain("back-in-time");
  });
  it("is that it is a long way, by the hours from where she is", () => {
    const w = week(), aim: Choice = { kind: "raid", district: "brehat", battery: "brehat" }, long = (): boolean => objections(w, companyOf(null, w), aim, "captain").some((o) => o.why === "long-way"); expect(long()).toBe(true); w.station = "brehat"; expect(long()).toBe(false);
  });
});

describe("a plan that was settled, on a later morning", () => {
  it("has not to be gone on with by dark, and waits for no day; keeping out of sight is done when a night has passed", () => {
    const w = week(), raid: Choice = { kind: "raid", district: "brehat", battery: "brehat" }; settled(w, { by: "order", name: "Mr Ashby", aims: [{ kind: "offing" }, raid], day: 1 }, []);
    expect(planStands(w)!.next).toEqual({ kind: "offing" }); w.day = 2; w.hours!.at = eightOn(2); expect(planStands(w)).toMatchObject({ next: raid, state: "stands", today: raid });
    layAims(w, [raid]); reportDay(Object.assign(w, { station: "brehat" }), raid); expect(["done", "broken"]).toContain(planStands(w)!.state);
  });
});
