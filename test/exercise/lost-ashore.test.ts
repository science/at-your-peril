/**
 * Men lost ashore (mission-2-joined.md, J7 2; J6's UAT: the raid party was lost, the first lieutenant leading with the
 * admiral's twelve lent marines, 22 killed; yet he gave every evening's report, "All well aboard", and led the next
 * raid, and no one's regard moved).
 */
import { describe, expect, it } from "vitest";
import { spiritsOf } from "../../src/exercise/treatment.ts";
import { acquaintance, newCareer, personIn, type Career } from "../../src/exercise/career.ts";
import { raidEnded, weekKept } from "../../src/exercise/service.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";
import { morningReport, partyStrength, raidPlayed, reportDay, morningChoices, type RaidPlayed } from "../../src/exercise/week-day.ts";
import { LENT_MARINES } from "../../src/exercise/interlude.ts";

const LOST: RaidPlayed = {
  ended: "lost", state: "standing", killed: 18, wounded: 0, missing: 4, seen: true,
  lost: { officers: [{ role: "first-lieutenant", fate: "taken" }], marines: { killed: 10, wounded: 0, taken: 2 }, seamen: { killed: 8, wounded: 0, taken: 2 } },
};
const choice = { kind: "raid" as const, district: "erquy" as const, battery: "erquy" };

function raided(): Week {
  const week = createWeek(3);
  raidPlayed(week, choice, LOST);
  return week;
}

describe("men lost ashore, in the week", () => {
  it("the first lieutenant taken: the master gives the morning report, and it is never all well", () => {
    const [, ship] = morningReport(raided());
    expect(ship).toMatch(/^Master: /);
    expect(ship).not.toMatch(/All well aboard/);
    expect(ship).toMatch(/twenty-two/i);
  });

  it("the next day left to the officers is reported by the master, and its parties are weaker", () => {
    const week = raided();
    expect(partyStrength(week)).toBeLessThan(0.75);
    expect(partyStrength(createWeek(3))).toBe(1);
    const said = reportDay(week, morningChoices(week)[0]!).words;
    expect(said).toMatch(/^Master: /);
  });

  it("a wounded officer is on the surgeon's list for three days, then reports again", () => {
    const week = createWeek(3);
    raidPlayed(week, choice, { ...LOST, ended: "back", killed: 0, missing: 0, wounded: 1, lost: { officers: [{ role: "first-lieutenant", fate: "wounded" }], marines: { killed: 0, wounded: 0, taken: 0 }, seamen: { killed: 0, wounded: 1, taken: 0 } } });
    expect(morningReport(week)[1]).toMatch(/^Master: /);
    for (let i = 0; i < 3; i++) reportDay(week, { kind: "offing" });
    expect(morningReport(week)[1]).toMatch(/^First lieutenant: /);
  });
});

describe("a raid given up for the sea on the beach", () => {
  const blown = (force: number, battery = "brehat"): Career => {
    const week = createWeek(3), c = newCareer("Thomas Hale"); week.weather[0] = { from: 260, force };
    reportDay(week, { kind: "raid", district: battery === "erquy" ? "erquy" : "brehat", battery });
    return weekKept({ ...c, path: ["a-particular-service"], service: { part: "week", landed: "landed", week } }, week);
  };
  const regard = (c: Career) => personIn(c, "first-lieutenant")!.regard, held = (c: Career) => c.log.events.filter((e) => e.kind === "raid-held-back").length;
  it("is to his credit when it was left to chance, as it is when he had it in hand (T233)", () => {
    const before = newCareer("Thomas Hale");
    for (const where of ["brehat", "erquy"]) { const c = blown(6, where); expect(held(c), where).toBe(1); expect(regard(c), where).toBe(regard(before) + 1); expect(c.treatment).toHaveLength((before.treatment ?? []).length + 1); }
  });
  it("is so once in the week, and not in weather in which a boat could land", () => {
    const c = blown(6), week = structuredClone(c.service!.week!); week.weather[1] = { from: 260, force: 7 };
    reportDay(week, { kind: "raid", district: "brehat", battery: "brehat" });
    expect(held(weekKept(c, week))).toBe(1);
    expect(held(blown(4))).toBe(0);
  });
});

describe("men lost ashore, in the career", () => {
  function inRaid(lent: boolean): Career {
    const c = newCareer("Thomas Hale");
    return { ...c, fittings: lent ? [LENT_MARINES] : [], path: ["a-particular-service"],
      service: { part: "week", landed: "landed", week: createWeek(3), pending: { choice, night: true } } };
  }

  it("an officer taken is gone from her people", () => {
    const c = raidEnded(inRaid(true), LOST);
    expect(personIn(c, "first-lieutenant")).toBeUndefined();
    expect(c.people.find((p) => p.role === "first-lieutenant")?.fate).toBe("taken");
  });

  it("the lent marines lost cost the admiral's regard, and the company's spirits fall", () => {
    const before = inRaid(true), c = raidEnded(before, LOST);
    expect(acquaintance(c, "carrow")!.regard).toBe(acquaintance(before, "carrow")!.regard - 2);
    expect(spiritsOf(c)).toBe(spiritsOf(before) - 1);
    // Not lent, the admiral has nothing to say to it.
    const own = inRaid(false);
    expect(acquaintance(raidEnded(own, LOST), "carrow")!.regard).toBe(acquaintance(own, "carrow")!.regard);
  });
});

describe("an officer lost in the boats, cutting out a vessel (T227)", () => {
  it("is gone from the career's people when the day is kept, once; and one who is only hurt is not", () => {
    const c = newCareer("Thomas Hale"), w = createWeek(1); w.killed = 1; w.officers = [{ role: "first-lieutenant", fate: "killed" }, { role: "second-lieutenant", fate: "wounded", until: 5 }];
    const kept = weekKept(weekKept(c, w), w), of = (role: string) => kept.people.find((p) => p.role === role)!;
    expect(of("first-lieutenant").fate).toBe("killed"); expect(of("second-lieutenant").fate).toBeUndefined(); expect(kept.log.events.filter((e) => e.kind === "men-lost-ashore")).toMatchObject([{ who: ["first-lieutenant"] }]);
  });
});
