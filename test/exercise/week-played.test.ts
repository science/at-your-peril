/** What was found wrong in the words of the week by playing it from its first morning to the last letter (docs/review/mission-2-the-week-played.md). */
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { planStands, proposals, type Plan } from "../../src/exercise/council-plans.ts";
import { planWords, standsReport, type Ctx } from "../../src/exercise/council-words.ts";
import { burialWords, royalistsOf } from "../../src/exercise/royalists.ts";
import { passDay } from "../../src/exercise/week-between.ts";
import { raidEnded, weekKept } from "../../src/exercise/service.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { endDay, morningReport, reportDay, weekReport, type Choice } from "../../src/exercise/week-day.ts";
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
      const x = { week: w, company, chart: weekChart(w), facts: [], mine: ps, pick: (_: string, ways: readonly string[]) => ways[0], turn: (_: string, ways: readonly string[]) => ways[0]!, note: () => undefined, made: (l: unknown) => l } as unknown as Ctx;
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

describe("the dead, in a week with no soldiers aboard", () => {
  const raided = (seed: number, lost: object, dead: "brought" | "left", came = 0): Week => { const w = week({ seed }, came); endDay(w, RAID, "reported", dead === "left" ? "beaten-off" : "destroyed", "x", undefined, undefined, { dead, lost: { marines: NONE, seamen: NONE, ...lost } as never }); return w; };
  it("are buried by the captain, with no Bretons there to kneel, and the officer who led is named among them", () => {
    expect(passDay(raided(1, { seamen: { ...NONE, killed: 3 }, leader: "killed" }, "brought")).words).toMatch(/^At daylight on Wednesday she lies to, and you read the service over four men of your own, the officer who led them among them, who go over the side one after another, each with a round shot at his feet\./);
    const w = raided(1, { seamen: { ...NONE, killed: 1 } }, "brought"); expect(burialWords(w)).toBe("At daylight she lies to, and you read the service over one man of your own, who goes over the side with a round shot at his feet.");
  });
  it("and when they could not be brought off, the next day has them in it and not a joke", () => {
    const said = [0, 1, 2].map((seed) => passDay(raided(seed + 3, { seamen: { ...NONE, killed: 3 }, leader: "killed" }, "left")).words);
    expect(new Set(said).size).toBe(3); for (const x of said) { expect(x).toMatch(/four/); expect(x).not.toMatch(/mutton|shirts|stocking|rigging/); }
    for (let seed = 3; seed < 6; seed++) { const x = passDay(raided(seed, { royalists: { ...NONE, killed: 2 } }, "left", 22)).words; expect(x).toMatch(/two/); expect(x, "not our own").not.toMatch(/sold|of your own/); }
  });
  it("a raid left to the officers keeps what became of them, and tells it, as it does with soldiers there", () => {
    let brought = 0, left = 0;
    for (let seed = 1; seed <= 60; seed++) for (const choice of [RAID, { kind: "raid", district: "erquy", battery: "erquy" } as Choice]) {
      const w = week({ seed }); reportDay(w, choice); const l = w.log[0]!, n = !l.lost ? 0 : l.lost.marines.killed + l.lost.seamen.killed + (l.lost.leader === "killed" ? 1 : 0); if (!n) { expect(l.dead).toBeUndefined(); continue; }
      expect(l.dead, l.words).toBeDefined(); if (l.outcome === "beaten-off") expect(l.dead).toBe("left"); expect(l.words).toMatch(l.dead === "left" ? /The dead (man was|were) left where/ : /The dead (man was|were) brought off/); if (l.dead === "left") left++; else brought++;
    }
    expect(Math.min(brought, left)).toBeGreaterThan(0);
  });
  it("those who die in the boats at a cutting-out are brought back in them, and buried", () => {
    let n = 0;
    for (let seed = 1; seed <= 60; seed++) { const w = week({ seed }, seed % 2 ? 60 : 0); w.temptations = [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "there", known: 1 }]; reportDay(w, { kind: "take", district: "saint-quay", temptation: "privateer" }); if (w.killed) { n++; expect(passDay(w).words).toMatch(/you read the service over/); } }
    expect(n).toBeGreaterThan(0);
  });
});

describe("with the first lieutenant dead", () => {
  it("he does not bring the news of those on the beach, and is counted once among those lost", () => {
    const w = week({ officers: [{ role: "first-lieutenant", fate: "killed" }], killed: 4, day: 4 }); w.royalists = { ...royalistsOf(0), left: 120 }; const day = `${passDay(w).words}\n${morningReport(w).join("\n")}`;
    expect(day).toMatch(/Master: The fishing boat that we spoke yesterday/); expect(day).not.toMatch(/First lieutenant:/); expect(day).toMatch(/Four men short of her company, killed or taken, the first lieutenant among them, sir\./);
    w.day = 8; expect(weekReport(w).join("\n")).toMatch(/Four men killed, the first lieutenant among them, and no one on the surgeon's list\./);
    w.killed = 1; expect(weekReport(w).join("\n")).toMatch(/One man killed, the first lieutenant, and no one/); w.day = 5; expect(morningReport(w).join("\n")).toMatch(/One man short of her company, killed or taken, the first lieutenant, sir\./);
  });
});

describe("Erquy's raid, played", () => {
  const over = (night: boolean): Career => { const c = career(); return { ...c, path: ["a-particular-service"], service: { ...c.service, week: week(), pending: { choice: { kind: "raid", district: "erquy", battery: "erquy" }, night } } }; };
  it("by night, is told the next morning as what was done in the night", () => {
    const came = { ended: "back", state: "spiked", killed: 0, wounded: 0, missing: 0 } as const;
    expect(raidEnded(over(true), came).service!.week!.log[0]!.dark).toBe(true); expect(raidEnded(over(false), came).service!.week!.log[0]!.dark).toBeUndefined(); expect(raidEnded(over(true), null).service!.week!.log[0]!.dark).toBeUndefined();
  });
  const FELL = (role: string, more = 0) => ({ ended: "back" as const, state: "spiked" as const, killed: 1 + more, wounded: 2, missing: 0, lost: { officers: [{ role, fate: "killed" as const }], marines: { killed: more, wounded: 0, taken: 0 }, seamen: { killed: 0, wounded: 2, taken: 0 } } });
  it("with the officer killed who led it, says so that evening, and at the burial, whoever he was", () => {
    const c = raidEnded(over(false), FELL("first-lieutenant")), w = c.service!.week!;
    expect(c.service!.evening).toMatch(/One man killed.*The first lieutenant is dead\.$/); expect(w.log[0]!.lost).toMatchObject({ leader: "killed", role: "first-lieutenant" }); expect(w.log[0]!.led, "he played it, and it was not left to chance").toBeUndefined();
    w.log[0]!.dead = "brought"; expect(burialWords(w)).toMatch(/you read the service over one man of your own, the first lieutenant, who goes over the side/);
    w.log[0]!.lost!.marines.killed = 1; expect(burialWords(w)).toMatch(/two men of your own, the first lieutenant among them/);
    expect(raidEnded(over(false), FELL("sergeant")).service!.week!.log[0]!.lost, "the sergeant is one of the marines").not.toHaveProperty("leader");
  });
  it("writes its losses once in the career's log, and not again from the week's", () => {
    const c = raidEnded(over(false), FELL("first-lieutenant", 2)), kept = weekKept(c, c.service!.week!);
    expect(kept.log.events.filter((e) => e.kind === "men-lost-ashore").map((e) => [e.who, e.facts?.marines, e.facts?.seamen])).toEqual([[["first-lieutenant"], 2, 0]]);
  });
});
