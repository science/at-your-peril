/**
 * The day of the week (docs/design/the-week.md, model 9; WK5): the morning's choices, a day left to the officers
 * resolved by the week's dice and reported in their words that evening, and the log.
 */
import { describe, expect, it } from "vitest";
import { createWeek, type DayLog, type Week } from "../../src/exercise/week.ts";
import { morningChoices, morningReport, NO_LANDING_FORCE, raidNightFor, reportDay, weekReport, type Choice } from "../../src/exercise/week-day.ts";
import { passageHours } from "../../src/exercise/week-bay.ts";
import { comesOf, hisRaid } from "../../src/exercise/storming.ts";
import { REST } from "../../src/exercise/week-attention.ts";

const has = (cs: Choice[], c: Choice) => cs.some((x) => JSON.stringify(x) === JSON.stringify(c));

/** A week whose every day is a moderate westerly, so that what is offered does not hang on the draw. */
function westerly(seed = 1): Week {
  const w = createWeek(seed);
  w.weather = w.weather.map(() => ({ from: 270, force: 4 }));
  return w;
}

describe("the morning's choices", () => {
  it("in the offing on the first morning: lie there, show her off any district, look into its harbours, or raid its battery", () => {
    const cs = morningChoices(westerly());
    expect(cs[0]).toEqual({ kind: "offing" });
    expect(has(cs, { kind: "show", district: "brehat" })).toBe(true);
    expect(has(cs, { kind: "look", district: "saint-quay", harbour: "saint-quay" })).toBe(true);
    expect(has(cs, { kind: "raid", district: "saint-brieuc", battery: "roselier" })).toBe(true);
  });

  it("offers nothing to do at a place out of reach by the evening but to stand for it (T227), and no raid on a battery already destroyed", () => {
    const w = westerly();
    w.station = "saint-cast";
    w.weather[0] = { from: 270, force: 6 };
    w.targets.brehat = "destroyed";
    w.targets.roselier = "destroyed";
    const cs = morningChoices(w);
    expect(cs.filter((c) => "district" in c && c.district === "brehat")).toEqual([{ kind: "stand", district: "brehat" }]);
    expect(has(cs, { kind: "raid", district: "saint-brieuc", battery: "roselier" })).toBe(false);
    expect(has(cs, { kind: "show", district: "saint-brieuc" })).toBe(true);
  });
});

describe("a day left to the officers", () => {
  it("is reported that evening, logged, and the week goes on to the next morning with the ship where the day left her", () => {
    const w = westerly();
    const r = reportDay(w, { kind: "show", district: "brehat" });
    expect(w.day).toBe(2);
    expect(w.station).toBe("brehat");
    expect(w.log).toEqual([{ day: 1, choice: { kind: "show", district: "brehat" }, how: "reported", outcome: r.outcome, words: r.words }]);
    expect(r.words).toMatch(/^First lieutenant: /);
  });

  it("showing her off Bréhat: she is seen, the smoke goes up on the post and along the coast, Bréhat most roused", () => {
    const w = westerly();
    const r = reportDay(w, { kind: "show", district: "brehat" });
    expect(r.words).toMatch(/Bréhat/);
    expect(r.words).toMatch(/smoke/);
    const a = w.attention;
    expect(a.brehat).toBeGreaterThan(a["saint-quay"]);
    expect(a.brehat).toBeGreaterThan(REST);
  });

  it("lying in the offing: no one sees her, the wounded mend, and the coast settles", () => {
    const w = westerly();
    w.attention.erquy = 0.6;
    w.wounded = 4;
    const r = reportDay(w, { kind: "offing" });
    expect(w.station).toBe("offing");
    expect(w.attention.erquy).toBeCloseTo(REST + (0.6 - REST) / 2);
    expect(w.wounded).toBeLessThan(4);
    expect(r.words).toMatch(/offing/);
  });

  it("raiding a battery: taken and destroyed on some weeks, beaten off on others, and dearer where the coast is roused", () => {
    const tally = (attention: number) => {
      let destroyed = 0, hurt = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const w = westerly(seed);
        w.attention["saint-brieuc"] = attention;
        const r = reportDay(w, { kind: "raid", district: "saint-brieuc", battery: "roselier" });
        if (r.outcome === "destroyed") { destroyed++; expect(w.targets.roselier).toBe("destroyed"); }
        else expect(w.targets.roselier).toBe("standing");
        hurt += w.wounded + w.killed;
      }
      return { destroyed, hurt };
    };
    const quiet = tally(REST), roused = tally(0.8);
    expect(quiet.destroyed).toBeGreaterThan(60);
    expect(quiet.destroyed).toBeLessThan(180);
    expect(roused.destroyed).toBeLessThan(quiet.destroyed);
    expect(roused.hurt).toBeGreaterThan(quiet.hurt);
  });

  it("a raid on any battery but Erquy's is what the night's table says, by his plan or by the officers' own (T227)", () => {
    const at: Extract<Choice, { kind: "raid" }> = { kind: "raid", district: "brehat", battery: "brehat" }, went = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const w = createWeek(seed); w.weather[0] = { from: 260, force: 3 }; w.station = "brehat"; delete w.corvette;
      const n = raidNightFor(w, at), plan = seed % 2 ? hisRaid(n) : { beach: "near", hour: "early", stay: "many", work: "spike", then: "signal" } as const, c = comesOf(n, plan);
      const r = reportDay(w, at, seed % 2 ? undefined : { raid: n, plan }), l = w.log[0]!;
      went.add(`${c.went} ${c.state}`);
      expect(l.raid, `${seed}`).toEqual({ went: c.went, plan, ...(seed % 2 ? {} : { settled: true }) });
      expect(r.outcome).toBe(c.state === "destroyed" ? "destroyed" : c.state === "spiked" ? "spiked" : c.went === "beaten" ? "beaten-off" : "withdrawn");
      expect(w.targets.brehat).toBe(c.state === "destroyed" ? "destroyed" : "standing");
      expect(w.wounded).toBe(c.wounded); expect(w.killed).toBe(c.killed + c.missing);
      expect(w.officers ?? []).toHaveLength(c.leader ? 1 : 0);
      if (c.leader) expect(r.words).toMatch(/^Master: The first lieutenant took.* The first lieutenant is (dead|among the wounded)\./);
      if (c.missing) expect(r.words).toMatch(/missing ashore/);
      expect(r.words).not.toMatch(/undefined|dawn|noon/);
      if (c.state === "standing" && !c.seen && !c.fought) expect(w.attention["saint-quay"], "nobody was woken along the coast").toBeLessThan(REST + 0.02); else expect(w.attention["saint-quay"]).toBeGreaterThan(REST + 0.02);
    }
    expect([...went].sort()).toEqual(expect.arrayContaining(["beaten standing", "called spiked", "called standing", "cut spiked", "done destroyed"]));
  });

  it("a raid left to the officers says who led it (T233)", () => {
    const w = westerly();
    expect(reportDay(w, { kind: "raid", district: "erquy", battery: "erquy" }).words).toMatch(/^First lieutenant: I (landed with|took) the party/);
    expect(w.log[0]!.led).toBe("first-lieutenant");
    expect(weekReport(w)[1]).toMatch(/, the first lieutenant leading\.$/);
  });

  it("in as much wind, a privateer is not cut out: the boats are not sent, and nobody is hurt (T236)", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const w = westerly(seed), t = { id: "p1", kind: "privateer", district: "saint-quay", harbour: "saint-quay", known: 1, state: "there" } as Week["temptations"][number];
      w.temptations.push(t); w.weather[0] = { from: 270, force: NO_LANDING_FORCE };
      const r = reportDay(w, { kind: "take", district: "saint-quay", temptation: "p1" });
      expect(r.outcome).toBe("withdrawn");
      expect(r.words).toMatch(/too much sea for the boats/);
      expect([w.wounded, w.killed, w.prizes.length, t.state]).toEqual([0, 0, 0, "there"]);
      expect(weekReport(w)[1]).toMatch(/stood in for the privateer in .*, and came away/);
    }
  });

  it("in too much wind to land, a raid left to the officers comes back with nobody sent and nobody hurt, saying why (T233)", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const w = westerly(seed);
      w.weather[0] = { from: 270, force: NO_LANDING_FORCE };
      const r = reportDay(w, { kind: "raid", district: "saint-brieuc", battery: "roselier" });
      expect(r.outcome).toBe("withdrawn");
      expect(r.words).toMatch(/too much sea/);
      expect([w.wounded, w.killed, w.targets.roselier]).toEqual([0, 0, "standing"]);
    }
    const w = westerly();
    w.weather[0] = { from: 270, force: NO_LANDING_FORCE - 1 };
    expect(reportDay(w, { kind: "raid", district: "saint-brieuc", battery: "roselier" }).outcome).not.toBe("withdrawn");
  });

  it("is the same day again from the same week", () => {
    const a = westerly(5), b = westerly(5);
    const c: Choice = { kind: "raid", district: "erquy", battery: "erquy" };
    expect(reportDay(a, c)).toEqual(reportDay(b, c));
    expect(a).toEqual(b);
  });

  it("refuses a choice not offered this morning", () => {
    const w = westerly();
    w.targets.roselier = "destroyed";
    expect(() => reportDay(w, { kind: "raid", district: "saint-brieuc", battery: "roselier" })).toThrow();
  });
});

describe("the morning report at eight", () => {
  it("the master on the wind, the first lieutenant on the ship and the news", () => {
    const w = westerly();
    w.weather[0] = { from: 247.5, force: 4 };
    expect(morningReport(w)).toEqual([
      "Master: The wind's west-southwest this morning, sir, a moderate breeze.",
      "First lieutenant: All well aboard, sir. Nothing yet from the shore.",
    ]);
  });

  it("the master says when it blows onto the land, and the first lieutenant gives the surgeon's list", () => {
    const w = westerly();
    w.weather[0] = { from: 337.5, force: 6, blow: true };
    w.wounded = 3;
    const r = morningReport(w).join(" ");
    expect(r).toMatch(/north-northwest this morning, sir, a strong breeze\. It's blowing onto the land: I'd keep the sea today, sir\./);
    expect(r).toMatch(/Three men on the surgeon's list, sir\./);
  });
});

describe("the week's end", () => {
  it("is each day in a line, what it cost, the prizes, and the word on the coast about Erquy, in words alone", () => {
    const w = westerly(2);
    reportDay(w, { kind: "show", district: "brehat" });
    reportDay(w, { kind: "look", district: "saint-quay", harbour: "saint-quay" });
    reportDay(w, { kind: "offing" });
    reportDay(w, { kind: "offing" });
    reportDay(w, { kind: "offing" });
    reportDay(w, { kind: "offing" });
    expect(w.day).toBe(7);
    const r = weekReport(w);
    expect(r[0]).toBe("The morning of Tuesday 6 December 1796: the week is done.");
    expect(r).toContain("Wednesday 30 November: showed her off Bréhat.");
    expect(r).toContain("Thursday 1 December: looked into Saint-Quay.");
    expect(r).toContain("Friday 2 December: lay in the offing.");
    expect(r).toContain("No one lost, and no one on the surgeon's list.");
    expect(r.at(-1)).toMatch(/^First lieutenant: .*fishing/);
    expect(r.join(" ")).not.toMatch(/\d\.\d/);
  });

  it("the boat out of Erquy talks of what was done that week, and not the same words every week (the week played, finding 6)", () => {
    const log = (choice: Choice, outcome: DayLog["outcome"]) => [{ day: 3, choice, how: "reported" as const, outcome, words: "" }];
    const raid: Choice = { kind: "raid", district: "saint-quay", battery: "saint-quay" };
    for (const station of ["brehat", "erquy"] as const) {
      const last = (l: DayLog[], also: Partial<Week> = {}) => { const w = Object.assign(westerly(), { station, day: 7, log: l, temptations: [{ id: "lugger", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "taken" }] }, also); w.attention.erquy = 0.2; return weekReport(w).at(-1)!; };
      const idle = last([]), blown = last(log(raid, "destroyed")), beaten = last(log(raid, "beaten-off")), taken = last(log({ kind: "take", district: "saint-quay", temptation: "lugger" }, "taken")), warned = last([], { alarmed: true });
      expect(new Set([idle, blown, beaten, taken, warned]).size, station).toBe(5);
      for (const said of [idle, blown, beaten, taken, warned]) {
        expect(said).toMatch(/fish/); expect(said).toMatch(/(cliffs above|shore by) the cove/);
        expect(said).not.toMatch(/roused|uneasy|quiet|alarmed|dangerous|care\b|soldiers.*(march|gone)/i);
      }
      expect(blown).toMatch(/Saint-Quay/); expect(beaten).toMatch(/Saint-Quay/); expect(warned).toMatch(/guard|sentries/);
      // Erquy's own battery blown up, there is nobody to be on guard at it.
      expect(last([], { alarmed: true, targets: { ...westerly().targets, erquy: "destroyed" } })).not.toMatch(/guard|sentries/);
    }
  });

  // The user (2026-12-17): the French attention is shown by signs only, never summed in words.
  it("tells what was seen about Erquy, not how roused it is", () => {
    const w = westerly();
    w.day = 7;
    w.attention.erquy = 0.7;
    w.killed = 1;
    w.wounded = 2;
    const r = weekReport(w);
    expect(r).toContain("One man killed; two men on the surgeon's list.");
    expect(r.at(-1)).toMatch(/soldiers on the cliffs/);
    for (const a of [0.1, 0.4, 0.7]) {
      w.attention.erquy = a;
      expect(weekReport(w).at(-1)).not.toMatch(/roused|uneasy|quiet|alarmed|dangerous|care/i);
    }
  });
});

describe("the anchorage on a westerly blow's morning (J4)", () => {
  const blowing = (from: number): Week => {
    const w = westerly();
    w.weather[0] = { from, force: 6, blow: true };
    return w;
  };

  it("is offered only when the blow is westerly: the cove under the land is no shelter from a northerly", () => {
    expect(has(morningChoices(blowing(270)), { kind: "anchorage" })).toBe(true);
    expect(has(morningChoices(blowing(337.5)), { kind: "anchorage" })).toBe(false);
    expect(has(morningChoices(westerly()), { kind: "anchorage" })).toBe(false);
  });

  it("the master foresees the blow and names the cove", () => {
    expect(morningReport(blowing(270))[0]).toMatch(/west this morning, sir, a strong breeze\. It'll blow harder by the afternoon: she'd ride it out at anchor in the cove, under the land\.$/);
  });

  it("left to the officers, she rides it out at anchor and lies in the offing again after", () => {
    const w = blowing(270);
    const r = reportDay(w, { kind: "anchorage" });
    expect(r.words).toMatch(/^First lieutenant: We rode out the blow at anchor in the cove, sir/);
    expect(w.station).toBe("offing");
    expect(w.day).toBe(2);
    expect(w.log[0]).toMatchObject({ how: "reported", choice: { kind: "anchorage" } });
  });
});

describe("the hour of a thing (a player's diary, 2026-12-26: 'seven and a half hours', and then 'at noon'; a raid at dawn that was ordered at breakfast)", () => {
  const w = (hours: (h: number) => boolean) => { for (let s = 1; s < 60; s++) { const x = createWeek(s); for (const f of [2, 3, 4, 5]) for (let from = 180; from <= 300; from += 5) { x.weather[0] = { from, force: f }; for (const c of morningChoices(x)) if ((c.kind === "look" || c.kind === "show") && hours(passageHours(x.station, c.district, x.weather[0]!))) return { x, c }; } } throw new Error("none"); };
  it("is the hour at which the master would have her there", () => {
    const near = w((h) => h > 4.8 && h < 5.2), far = w((h) => h > 7.3 && h < 7.7); expect(reportDay(near.x, near.c).words).toMatch(/at one o'clock in the afternoon/); expect(reportDay(far.x, far.c).words).toMatch(/with the last of the light, at half past three in the afternoon/);
  });
  it("is after dark for a raid, on the evening of the day that it was ordered", () => {
    for (let s = 1; s <= 30; s++) { const x = createWeek(s), c = morningChoices(x).find((y) => y.kind === "raid"); if (c) { const said = reportDay(x, c).words; expect(said).not.toMatch(/dawn|first light|before light|noon/); if (!/corvette/.test(said)) expect(said).toMatch(/dark|dusk/); } }
  });
});
