/** The look at a landing, by day, before anybody is sent to it in the dark (docs/design/the-weeks-plan-as-built.md; T290, WP4). */
import { describe, expect, it } from "vitest";
import { DISTRICTS } from "../../src/exercise/week-bay.ts";
import { carryOn, sendIn } from "../../src/exercise/week-carry.ts";
import { raidNightFor, reportDay } from "../../src/exercise/week-day.ts";
import { sitUpFor } from "../../src/exercise/week-feint.ts";
import { eightOn, nightOn, type Leg } from "../../src/exercise/week-hours.ts";
import { advised, landingSeen, landingTakes, lay, layAims, reckon } from "../../src/exercise/week-legs.ts";
import { whyWords } from "../../src/exercise/week-plan-words.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { comesOf, strays, type RaidPlan } from "../../src/exercise/storming.ts";
import { createWeek, type Choice, type Week } from "../../src/exercise/week.ts";

const PLAN: RaidPlan = { beach: "far", hour: "late", stay: "many", work: "burst", then: "wait" };
const RAID: Extract<Choice, { kind: "raid" }> = { kind: "raid", district: "saint-quay", battery: "saint-quay" }, LAND: Leg = { kind: "land", district: "saint-quay", battery: "saint-quay" };
const look = (from: "far" | "near"): Extract<Leg, { kind: "look" }> => ({ kind: "look", district: "saint-quay", from });
/** She lies off Saint-Quay, with nobody of the country aboard unless it is said. */
function week(seed = 3, came = 0): Week {
  const w = createWeek(seed, 28, { hours: true, royalists: royalistsOf(came) }); w.weather = w.weather.map(() => ({ from: 247, force: 3 })); w.temptations = []; for (const d of DISTRICTS) w.patrols[d.id] = []; w.station = "saint-quay"; w.hours!.at = 10; return w;
}
const does = (w: Week) => (c: Choice) => reportDay(w, c);
/** The look taken, if there is one, and then the small hours of the next morning, without a moon. */
function toNight(w: Week, from?: "far" | "near"): Week { if (from) { lay(w, look(from)); carryOn(w, does(w)); } w.hours!.at = nightOn(w, 2).first - 4; return w; }

describe("what a look is worth", () => {
  it("is that a party with nobody of the country in it seldom misses its way in the dark: most from close in, and a good part of it from well out", () => {
    const lost = (from?: "far" | "near") => { let n = 0; for (let s = 1; s <= 1500; s++) if (strays(raidNightFor(toNight(week(s), from), RAID), PLAN)) n++; return n / 15; };
    const none = lost(), far = lost("far"), near = lost("near");
    expect(none).toBeGreaterThan(8); expect(far).toBeLessThan(none * 0.65); expect(near).toBeLessThan(far); expect(near).toBeGreaterThan(0);
  });
  it("moves none of the night's dice, whichever look it was, and changes nothing else for a party that would not have been lost", () => {
    for (let s = 1; s <= 60; s++) {
      const w = toNight(week(s), "far"), a = raidNightFor(w, RAID); w.log.at(-1)!.choice = { kind: "beach", district: "saint-quay", from: "near" }; const b = raidNightFor(w, RAID); expect(b).toEqual({ ...a, known: "near" });
      if (!strays(a, PLAN)) expect(comesOf(b, PLAN)).toEqual(comesOf(a, PLAN));
    }
  });
  it("is nothing to a week of three choices, which has the odds that it had", () => {
    const w = week(5); delete w.hours; w.station = "offing"; const n = raidNightFor(w, RAID); expect(n.known).toBeUndefined(); expect("at" in n).toBe(false);
  });
  it("brings the boats in sooner, for they know what they are looking for: half an hour is allowed for finding a beach that nobody has seen, with soldiers of the country in them or none", () => {
    for (const came of [0, 60]) {
      const blind = toNight(week(3, came)), seen = toNight(week(3, came), "far"); lay(blind, LAND); lay(seen, LAND);
      const a = reckon(blind).legs[0]!, b = reckon(seen).legs[0]!; expect(a.to - a.from - (b.to - b.from)).toBeCloseTo(0.5, 5); expect(raidNightFor(blind, RAID).at! - raidNightFor(seen, RAID).at!).toBeCloseTo(0.5, 5);
      const from = blind.hours!.at; sendIn(blind, () => reportDay(blind, RAID)); const l = blind.log.at(-1)!; if (l.raid!.went !== "lost") expect(l.until! - from).toBeCloseTo(landingTakes("saint-quay", l.raid!.plan.beach, true), 5);
    }
  });
  it("is wanted by nobody who lands by day, nor where they have landed before, nor at Erquy, where the captain landed in March", () => {
    const day = week(); lay(day, LAND); expect(reckon(day).legs[0]!.why).not.toContain("unseen"); expect(strays({ ...raidNightFor(day, RAID), dice: { ...raidNightFor(day, RAID).dice, way: 1 } }, PLAN)).toBe(false);
    const again = toNight(week()); again.log.push({ day: 1, choice: RAID, how: "reported", outcome: "beaten-off", words: "", led: "first-lieutenant", raid: { went: "beaten", plan: PLAN } }); expect(landingSeen(again, "saint-quay")).toBe("near");
    expect(landingSeen(week(), "erquy")).toBe("near"); expect(landingSeen(week(), "brehat")).toBeUndefined();
  });
  it("is had in part from a look into the harbour there", () => { const w = week(); w.log.push({ day: 1, choice: { kind: "look", district: "saint-quay", harbour: "saint-quay" }, how: "reported", outcome: "looked", words: "" }); expect(landingSeen(w, "saint-quay")).toBe("far"); });
});

describe("what a look costs", () => {
  it("is nothing much from well out: she is seldom noticed, and when she is she is told of it", () => {
    let seen = 0; for (let s = 1; s <= 300; s++) { const w = week(s), was = w.attention["saint-quay"]; lay(w, look("far")); carryOn(w, does(w)); const l = w.log.at(-1)!; if (w.attention["saint-quay"] > was) { seen++; expect(l.noticed).toBe(true); expect(l.words).toMatch(/smoke/); } else expect(l.words).toMatch(/nobody came out/); }
    expect(seen).toBeGreaterThan(8); expect(seen).toBeLessThan(60);
  });
  it("is, from close in, that they see her as well as she sees them, and look for her there the same night; and she has seen how many of them there are", () => {
    const w = week(), was = w.attention["saint-quay"]; w.attention["saint-quay"] = 0.5; lay(w, look("near")); carryOn(w, does(w)); const l = w.log.at(-1)!;
    expect(w.attention["saint-quay"]).toBeGreaterThan(0.5); expect(l.saw).toBeDefined(); expect(l.words).toMatch(/turned out/); expect(l.words).toMatch(/they saw us as well as we saw them/);
    const quiet = week(); quiet.attention["saint-quay"] = was; lay(quiet, look("near")); carryOn(quiet, does(quiet)); expect(quiet.log.at(-1)!.words).toMatch(/no soldiers/);
    const a = raidNightFor(toNight(week(), "far"), RAID), b = raidNightFor(toNight(week(), "near"), RAID); expect(b.quiet).toBeLessThanOrEqual(a.quiet); expect(b.danger).toBeGreaterThanOrEqual(a.danger);
  });
  it("draws them there after a raid somewhere else, as any sight of her by day does", () => {
    const w = week(); w.log.push({ day: 1, choice: { kind: "raid", district: "brehat", battery: "brehat" }, how: "reported", outcome: "destroyed", words: "", led: "first-lieutenant" }); expect(sitUpFor(w, "frehel")).toBeDefined();
    const near = structuredClone(w); lay(near, look("near")); carryOn(near, does(near)); expect(sitUpFor(near, "frehel")).toBeUndefined(); expect(sitUpFor(near, "saint-quay")).toBeDefined();
  });
});

describe("a landing laid off with no look before it", () => {
  it("is remarked on once, plainly, and is not wrong", () => {
    for (const came of [0, 60]) {
      const w = toNight(week(3, came)); lay(w, LAND); const r = reckon(w).legs[0]!, said = whyWords(w, r).filter((x) => /has seen that beach/.test(x.words));
      expect(said).toHaveLength(1); expect(said[0]!.wrong).toBe(false); expect(said[0]!.words).toMatch(came ? /^Master: None of our own people/ : /^First lieutenant: Nobody aboard/); expect(said[0]!.words).not.toMatch(/\d|per cent|in ten|chance|odds/);
    }
  });
  it("is not, when the look is laid off before it in the same plan, by daylight; and is, if there would be nothing to see at that hour", () => {
    const w = week(); lay(w, look("far")); lay(w, { kind: "wait", until: { at: eightOn(2) - 5 } }); lay(w, LAND); expect(reckon(w).legs.at(-1)!.why).not.toContain("unseen");
    const late = week(); late.hours!.at = 22; lay(late, look("near")); lay(late, LAND); expect(reckon(late).legs[0]!.why).toContain("too-dark"); expect(reckon(late).legs.at(-1)!.why).toContain("unseen");
    layAims(w, []); expect(advised(LAND as never, true) - advised(LAND as never)).toBeCloseTo(0.5, 5);
  });
});
