/** What was found wrong in the words of the week by playing it from its first morning to the last letter (docs/review/mission-2-the-week-played.md). */
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { planStands, proposals, type Plan } from "../../src/exercise/council-plans.ts";
import { planWords, standsReport, type Ctx } from "../../src/exercise/council-words.ts";
import { burialWords, royalistsOf } from "../../src/exercise/royalists.ts";
import { passDay } from "../../src/exercise/week-between.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { endDay, reportDay, weekReport, type Choice } from "../../src/exercise/week-day.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";

const RAID: Choice = { kind: "raid", district: "brehat", battery: "brehat" }, LOOK: Choice = { kind: "look", district: "saint-quay", harbour: "saint-quay" }, OFFING: Choice = { kind: "offing" };
const week = (o: Partial<Week> = {}, came = 0): Week => { const w = createWeek(1, 28, { three: true, ...(came ? { royalists: royalistsOf(came) } : {}) }); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); w.temptations = []; return Object.assign(w, o); };
const NONE = { killed: 0, wounded: 0, missing: 0 };
const career = (): Career => ({ ...newCareer("James Darrow"), service: { pilot: "smuggler" } });

describe("the week's end", () => {
  const cost = (w: Week) => weekReport(w).find((l) => /surgeon's list\.$/.test(l) && !/^First|^Master/.test(l))!;
  it("does not look for the dead on the surgeon's list, and says that it is our own who are counted", () => {
    const w = week({ killed: 2, day: 8 }, 88); w.royalists!.fit = 78; w.royalists!.dead = 8; w.royalists!.wounded = 2;
    expect(cost(w)).toBe("Two of our own people killed, and nobody else of ours on the surgeon's list.");
    w.killed = 1; w.wounded = 1; expect(cost(w)).toBe("One of our own people killed; one man on the surgeon's list.");
  });
  it("is as it was with no soldiers aboard, or none of them hurt, and with none of ours lost", () => {
    expect(cost(week({ killed: 2, day: 8 }))).toBe("Two men killed, and no one on the surgeon's list."); expect(cost(week({ day: 8 }))).toBe("No one lost, and no one on the surgeon's list.");
    const w = week({ day: 8 }, 60); w.royalists!.fit = 50; w.royalists!.dead = 10; expect(cost(w)).toBe("None of our own people lost, and none of them on the surgeon's list.");
  });
});

describe("the days between", () => {
  it("at the first burial it is their officer who says the prayers, and not the dead man", () => {
    const w = week({}, 22); endDay(w, RAID, "reported", "destroyed", "x", undefined, undefined, {}); Object.assign(w.log.at(-1)!, { dead: "brought", lost: { marines: NONE, seamen: NONE, royalists: { ...NONE, killed: 1 } } });
    expect(burialWords(w)).toMatch(/There is no priest aboard, and their officer says the prayers himself, while the watch on deck stand by with their hats off\.$/);
  });
  it("name nobody who may be dead or below, when a vessel is let alone", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const w = week({ seed }); w.temptations = [{ id: "gun-boat", kind: "gun-boat", district: "saint-quay", harbour: "saint-quay", state: "there" }]; reportDay(w, LOOK); expect(passDay(w).words).not.toMatch(/Mr \w+/);
    }
  });
});

describe("the officers", () => {
  it("offer the next thing in the captain's own plan, and say 'next' once", () => {
    const w = week(); w.temptations = [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "there" }]; const plan: Plan = { by: "captain", name: "Darrow", aims: [LOOK], day: 1 }; w.plan = plan; reportDay(w, LOOK); passDay(w);
    expect(standsReport(w, planStands(w)!, "First lieutenant")).toBe("First lieutenant: What we settled is done, sir. The next thing would be to cut out the privateer lugger in Saint-Quay, if you'd have it so.");
  });
  it("on the last choice of three promise nothing after it, and begin nothing", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const w = week({ seed, day: 5, wounded: 10 }), company = companyOf(career(), w), ps = proposals(w, company); expect(ps.map((p) => p.aims.length)).toEqual(ps.map(() => 1));
      const x = { week: w, company, chart: weekChart(w), facts: [], mine: ps, pick: (_: string, ways: readonly string[]) => ways[0], turn: (_: string, ways: readonly string[]) => ways[0]! } as unknown as Ctx;
      for (const p of ps) expect(planWords(x, p, planStands(w, p)).words).not.toMatch(/I'd begin with|Then (you may|by all means)/);
    }
  });
});

describe("the chart", () => {
  it("says of each place from where the hours are counted, for the miles are from the cove", () => {
    const c = weekChart(week()), at = (id: string) => c.places.find((p) => p.id === id)!; expect(at("erquy").howFar).toMatch(/^about [\w ]+ hours from here\.$/);
    const l = weekChart(week({ station: "saint-cast", weather: week().weather.map(() => ({ from: 270, force: 3 })) })); expect(l.places[0]!.howFar).toMatch(/^about [\w ]+ hours from here, beating to windward, and so not until tomorrow\.$/); expect(l.places.at(-1)!.howFar).toBe("she lies off it now.");
  });
});

describe("a fisherman, after a raid", () => {
  it("does not have the coast as it was", () => {
    let heard = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const w = week({ seed }); endDay(w, RAID, "reported", "beaten-off", "x"); w.day = 5; w.attention = { ...week().attention }; w.log.at(-1)!.day = 1; reportDay(w, LOOK);
      const said = w.known.find((k) => k.how === "fisherman")?.text; if (!said || /soldiers (about|marched)/.test(said)) continue; heard++; expect(said).toBe("A fisherman we stopped has seen no soldiers on the roads, sir, for all the noise that we've made.");
    }
    expect(heard).toBeGreaterThan(0);
  });
});
