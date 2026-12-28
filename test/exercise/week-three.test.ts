/** The week as three choices (docs/design/the-week.md, "Three choices"; T260): the mornings on which he chooses, what a choice comes to on its two days, and the days between. */
import { describe, expect, it } from "vitest";
import { createWeek, weekDays, type Choice, type DayWeather, type Week } from "../../src/exercise/week.ts";
import { choiceMornings, choiceNumber, choicesLeft, isChoice, lastDeed, nextStep, whenDone } from "../../src/exercise/week-three.ts";
import { giveChoice, keptOffDay, passDay, standDay } from "../../src/exercise/week-between.ts";
import { endDay, morningChoices, reportDay, weekReport } from "../../src/exercise/week-day.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";

const WEST: DayWeather = { from: 270, force: 4 }, NORTH: DayWeather = { from: 0, force: 5 }, GALE: DayWeather = { from: 270, force: 6 }, SOUTH: DayWeather = { from: 180, force: 3 };
const week = (days: DayWeather[] = [], o: Partial<Week> = {}, landed = 29): Week => { const w = createWeek(1, landed, { three: true }); w.weather = w.weather.map((_, i) => ({ ...(days[i] ?? WEST) })); w.temptations = []; return Object.assign(w, o); };
const RAID: Choice = { kind: "raid", district: "brehat", battery: "brehat" }, NEAR: Choice = { kind: "raid", district: "saint-quay", battery: "saint-quay" }, LOOK: Choice = { kind: "look", district: "saint-quay", harbour: "saint-quay" }, OFFING: Choice = { kind: "offing" };

describe("the three mornings", () => {
  it("are the first, the third and the fifth, whatever the length of the week; and with the first day spent on the ship, each is a day later", () => {
    expect([28, 29, 30].map((n) => choiceMornings(week([], {}, n)))).toEqual([[1, 3, 5], [1, 3, 5], [1, 3, 5]]);
    expect([28, 29, 30].map((n) => weekDays(week([], {}, n)))).toEqual([7, 6, 5]);
    const holed = week(); endDay(holed, OFFING, "reported", "repaired", "She was holed."); expect(choiceMornings(holed)).toEqual([2, 4, 6]); expect(isChoice(holed)).toBe(true);
  });
  it("are counted, with this one", () => {
    const w = week(); expect(choiceNumber(w)).toEqual({ n: 1, of: 3 }); expect(choicesLeft(w)).toBe(3); w.day = 5; expect(choiceNumber(w)).toEqual({ n: 3, of: 3 }); expect(choicesLeft(w)).toBe(1);
  });
  it("a week that does not say so has a choice every morning, as it had", () => { const w = createWeek(1); expect(w.three).toBeUndefined(); w.day = 2; expect(isChoice(w)).toBe(true); expect(nextStep(w)).toEqual({ do: "choose" }); });
});

describe("when a thing would be done", () => {
  it("today, if she can be off it by dark and the wind is not on the land", () => { expect(whenDone(week(), NEAR)).toEqual({ day: 0 }); expect(whenDone(week(), OFFING)).toEqual({ day: 0 }); });
  it("tomorrow, if it is too far, or the wind is on the land, or there is too much sea for a boat, each with its reason", () => {
    const far = week([GALE], { station: "saint-cast" }); expect(whenDone(far, { kind: "show", district: "brehat" })).toEqual({ day: 1, why: "far" });
    expect(whenDone(week([NORTH]), LOOK)).toEqual({ day: 1, why: "lee-shore" });
    expect(whenDone(week([GALE]), { kind: "raid", district: "erquy", battery: "erquy" })).toEqual({ day: 1, why: "no-landing" }); expect(whenDone(week([GALE]), { kind: "show", district: "erquy" })).toEqual({ day: 0 });
  });
  it("not at all, if neither day would serve; and then it is not offered", () => {
    const calm = week([{ from: 280, force: 2 }], { station: "saint-cast" }); expect(whenDone(calm, RAID)).toBeNull(); expect(morningChoices(calm)).not.toContainEqual(RAID);
    const last = week([WEST, WEST, WEST, WEST, NORTH], { day: 5 }, 30); expect(whenDone(last, LOOK)).toBeNull(); expect(morningChoices(last)).toEqual([OFFING]);
  });
  it("the chart offers what either day would serve, and never to stand for a place", () => { const cs = morningChoices(week([NORTH])); expect(cs).toContainEqual(RAID); expect(cs).toContainEqual(LOOK); expect(cs.some((c) => c.kind === "stand")).toBe(false); });
});

describe("a choice made", () => {
  it("done on the first of its days, the next passes, and then he chooses again", () => {
    const w = week(); reportDay(w, { kind: "show", district: "saint-quay" }); expect(w.day).toBe(2); expect(nextStep(w)).toEqual({ do: "pass" });
    const said = passDay(w); expect(said.words).toMatch(/Thursday/); expect(w.log.at(-1)).toMatchObject({ between: true, choice: OFFING, outcome: "quiet" }); expect(w.station).toBe("offing"); expect(nextStep(w)).toEqual({ do: "choose" }); expect(lastDeed(w)).toMatchObject({ day: 1 });
  });
  it("too far for the first, she stands for it, and on the second she is off it: a raid is asked about, and a look is done", () => {
    for (const [c, step] of [[RAID, "ask"], [{ kind: "look", district: "brehat", harbour: "brehat" }, "do"]] as const) {
      const w = week([{ from: 270, force: 3 }], { station: "saint-cast" }); expect(whenDone(w, c)).toEqual({ day: 1, why: "far" }); standDay(w, c, "far");
      expect(w.three).toEqual({ hand: c }); expect(w.station).toBe("brehat"); expect(w.day).toBe(2); expect(nextStep(w)).toEqual({ do: step, choice: c }); reportDay(w, c); expect(w.three).toEqual({}); expect(w.day).toBe(3); expect(nextStep(w)).toEqual({ do: "choose" });
    }
  });
  it("kept off it on both days, it is spent, and it is said why; and she is back in the offing, seen by nobody", () => {
    const w = week([{ from: 270, force: 3 }, NORTH], { station: "saint-cast" }), was = { ...w.attention }; standDay(w, RAID, "far"); expect(nextStep(w)).toEqual({ do: "kept-off", choice: RAID });
    expect(keptOffDay(w, RAID).words).toMatch(/onto the land/); expect(w.log.at(-1)).toMatchObject({ choice: RAID, outcome: "kept-off" }); expect(w.station).toBe("offing"); expect(w.attention).toEqual(was); expect(w.three).toEqual({}); expect(nextStep(w)).toEqual({ do: "choose" });
  });
  it("with too much sea for the boats on both, she goes in to look at the beach, and nobody is sent", () => {
    const w = week([GALE, GALE]); standDay(w, NEAR, "no-landing"); expect(nextStep(w)).toEqual({ do: "do", choice: NEAR }); expect(reportDay(w, NEAR)).toMatchObject({ outcome: "withdrawn" });
  });
  it("in the last of a long week it has a third day", () => {
    const w = week([WEST, WEST, WEST, WEST, GALE, GALE, WEST], { day: 5 }, 28); w.log = []; expect(whenDone(w, NEAR)).toEqual({ day: 1, why: "no-landing" }); standDay(w, NEAR, "no-landing"); expect(nextStep(w)).toEqual({ do: "wait", choice: NEAR, why: "no-landing" });
    standDay(w, NEAR, "no-landing"); expect(nextStep(w)).toEqual({ do: "ask", choice: NEAR });
  });
  it("a vessel found by looking may be tried for on the second day, if the boats can go; and if he lets her alone the day passes", () => {
    const found = (second: DayWeather) => { const w = week([WEST, second]); w.temptations = [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "there" }]; reportDay(w, LOOK); return w; };
    const take: Choice = { kind: "take", district: "saint-quay", temptation: "privateer" };
    expect(nextStep(found(WEST))).toEqual({ do: "ask", choice: take, found: true }); expect(nextStep(found(GALE))).toEqual({ do: "pass" }); expect(passDay(found(GALE)).words).toMatch(/too much sea/i);
    const w = found(WEST); passDay(w); expect(nextStep(w)).toEqual({ do: "choose" }); expect(morningChoices(w)).toContainEqual(take);
    const convoy = week(); convoy.temptations = [{ id: "convoy", kind: "convoy", district: "saint-quay", harbour: "saint-quay", state: "there" }]; reportDay(convoy, LOOK); expect(nextStep(convoy), "the orders forbid her").toEqual({ do: "pass" });
  });
  it("the wounded mend on the day between as they do in the offing, by the same dice", () => {
    const w = week(); w.wounded = 6; w.day = 2; const old = structuredClone(w); delete old.three; passDay(w); reportDay(old, OFFING); expect(w.wounded).toBe(old.wounded); expect(w.attention).toEqual(old.attention);
  });
});

describe("whole weeks", () => {
  const weeks = (f: (w: Week, told: string[], what: string) => void, seeds = 60): void => {
    for (let s = 1; s <= seeds; s++) for (const landed of [28, 29, 30]) {
      const w = createWeek(s, landed, { three: true, ...(s % 3 ? { royalists: royalistsOf(s % 2 ? 60 : 20) } : {}) }), told: string[] = [];
      while (nextStep(w).do !== "over") { const cs = morningChoices(w); told.push(...giveChoice(w, cs[(s * 7 + w.day * 5) % cs.length]!, { found: s % 2 === 0 })); }
      f(w, told, `seed ${s}, landed ${landed}`);
    }
  };
  it("have every day in them once, and three choices, each done or accounted for", () => {
    weeks((w, told, what) => { expect(w.log.map((l) => l.day), what).toEqual(Array.from({ length: weekDays(w) }, (_, i) => i + 1)); expect(told.length, what).toBeGreaterThanOrEqual(weekDays(w)); expect(w.three, what).toEqual({});
      const heads = weekReport(w).filter((l) => /^\w+day \d/.test(l)); expect(heads, what).toHaveLength(3); });
  });
  it("say nothing twice of the days between, and take three sentences for one at the most", () => {
    weeks((w, _told, what) => { const said = w.log.filter((l) => l.between).flatMap((l) => { const ss = l.words.replace(/\bM\. /g, "M ").split(/(?<=[.!?]) (?=[A-Z])/); expect(ss.length, `${what}: ${l.words}`).toBeLessThanOrEqual(3); return ss.map((x) => x.replace(/^(On )?\w+day\b/, "")); }); expect(new Set(said).size, `${what}: ${said.join("\n")}`).toBe(said.length); });
  });
});
