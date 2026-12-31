/** The fishermen's jetty at Saint-Quay (docs/design/the-weeks-plan-as-built.md, "The jetty"; T290, WP7): spoken of at the council, arranged for on one night with a fisherman who may sell us, and landed at on a later one. */
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { begin, faultsOf, frameOf, say, sayingsOf, type Book, type Play } from "../../src/exercise/lightbox.ts";
import { comesOf, hisRaid, plansOf, raidNightOf, seenAtJetty, type RaidNight, type RaidPlan } from "../../src/exercise/storming.ts";
import { actsOf, planOf, storming } from "../../src/exercise/storming-words.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { councilClosed, councilOf } from "../../src/exercise/council.ts";
import { HURT, soundOf } from "../../src/exercise/royalists.ts";
import { weekKept } from "../../src/exercise/service.ts";
import { carryOn, sendIn, settleUp } from "../../src/exercise/week-carry.ts";
import { raidNightFor, reportDay } from "../../src/exercise/week-day.ts";
import { daylight, highOn, nightOn, type Leg } from "../../src/exercise/week-hours.ts";
import { bargain, jettyAt, SELLS, wetHours, wetWords } from "../../src/exercise/week-jetty.ts";
import { lay, layAims, reckon } from "../../src/exercise/week-legs.ts";
import { offersAt } from "../../src/exercise/week-plan-words.ts";
import { lastBack } from "../../src/exercise/week-reckless.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { createWeek, type Choice, type Week } from "../../src/exercise/week.ts";

const PAINTINGS = new Set(readdirSync("tools/scene/public/stills").map((f) => f.replace(/\.webp$/, "")));
type Given = Parameters<typeof raidNightOf>[0];
const HONEST: Given["jetty"] = { water: true }, SOLD: Given["jetty"] = { water: true, sold: true }, TELLS: Given["jetty"] = { water: true, sold: true, tells: true };
const night = (seed: number, o: Partial<Given> = {}): RaidNight => raidNightOf({ battery: "saint-quay", day: 3, first: 30, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0, armed: 0, strength: 1, royalists: 50, by: { at: 19, day: 0, first: 30.3 }, known: "none", jetty: HONEST, ...o }, new Rng(seed));
const PLAN: RaidPlan = { beach: "jetty", hour: "early", stay: "many", work: "burst", then: "wait" };
function measured(p: Partial<RaidPlan>, o: Partial<Given> = {}) {
  let down = 0, killed = 0, wounded = 0, seen = 0; const N = 1500;
  for (let s = 1; s <= N; s++) { const c = comesOf(night(s, o), { ...PLAN, ...p }); if (c.state === "destroyed") down++; if (c.seen) seen++; killed += c.killed; wounded += c.wounded; }
  return { down: (100 * down) / N, seen: (100 * seen) / N, killed: killed / N, wounded: wounded / N };
}

describe("a raid by the jetty", () => {
  it("is offered only with water at it, and with nothing of it on a night when it was not arranged", () => {
    const at = (j: Given["jetty"]) => plansOf(night(1, { jetty: j })).filter((p) => p.beach === "jetty").length;
    expect(at(HONEST)).toBeGreaterThan(0); expect(at({ water: false })).toBe(0); expect(at(undefined)).toBe(0); expect(plansOf(null).some((p) => p.beach === "jetty")).toBe(false);
  });
  it("is better than either of the other ways when the man is honest, and no sure thing", () => {
    const j = measured({}), near = measured({ beach: "near" }), far = measured({ beach: "far" });
    expect(j.down).toBeGreaterThan(near.down); expect(j.down).toBeGreaterThan(far.down); expect(j.down).toBeLessThan(92); expect(j.seen).toBeLessThan(near.seen);
  });
  it("is dear when he has sold them, and is not certain ruin", () => {
    const good = measured({}), bad = measured({}, { jetty: SOLD }), near = measured({ beach: "near" });
    expect(bad.seen).toBe(100); expect(bad.down).toBeLessThan(near.down - 10); expect(bad.down).toBeGreaterThan(5); expect(bad.killed).toBeGreaterThan(1.3 * good.killed); expect(bad.killed + bad.wounded).toBeLessThan(45);
  });
  it("may be looked at first by a boat, which tells the truth: what is wrong there, if it is seen, and otherwise only that nobody was", () => {
    expect(seenAtJetty(night(1, { jetty: TELLS }))).toBe("wrong"); expect(seenAtJetty(night(1, { jetty: SOLD }))).toBe("nobody"); expect(seenAtJetty(night(1))).toBe("nobody");
    const on = measured({ look: "on" }, { jetty: TELLS }), strand = measured({ look: "strand" }, { jetty: TELLS }); expect(strand.down).toBeGreaterThan(on.down); expect(strand.killed).toBeLessThan(on.killed);
    expect(measured({ look: "on" }).down).toBeLessThanOrEqual(measured({}).down);
    for (let s = 1; s < 40; s++) expect(comesOf(night(s, { jetty: TELLS }), { ...PLAN, look: "off" })).toMatchObject({ went: "turned", state: "standing", wounded: 0, killed: 0, missing: 0, seen: false });
  });
  it("left to the first lieutenant, is looked at first, and nobody is landed if there is something wrong there", () => {
    expect(hisRaid(night(1))).toMatchObject({ beach: "jetty", look: "on" }); expect(hisRaid(night(1, { jetty: TELLS }))).toMatchObject({ beach: "jetty", look: "off" }); expect(hisRaid(night(1, { jetty: undefined })).beach).not.toBe("jetty");
  });
});

const through = (book: Book, acts: readonly string[]): { p: Play; told: string } => {
  let p = begin(book), told = "";
  for (let i = 0; i < 24; i++) { const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words)].join("\n") + "\n"; if (f.end) return { p, told }; const k = sayingsOf(p).findIndex((s) => acts.includes(s.act)); expect(k >= 0 || sayingsOf(p)[0]!.act.startsWith("ask-"), `none of ${acts.join(", ")} at ${p.at}: ${sayingsOf(p).map((s) => s.act).join(", ")}`).toBe(true); p = say(p, k < 0 ? 1 : k + 1); }
  throw new Error("it does not end");
};
describe("the scene of it", () => {
  const company = companyOf(null, createWeek(1)), DATE = "Friday 2 December";
  it("comes to what the table says by every plan, and reads back as that plan", () => {
    for (const [i, jetty] of [HONEST, SOLD, TELLS].entries()) for (const royalists of [undefined, 50]) for (const again of [0, 1]) {
      const n = night(5 + i, { jetty, royalists }), { book } = storming(n, company, DATE, { again }); expect(faultsOf(book, PAINTINGS)).toEqual([]);
      for (const plan of plansOf(n)) { const { p, told } = through(book, actsOf(plan)); expect(planOf(p), JSON.stringify(plan)).toEqual(plan); expect(told).not.toMatch(/undefined|null|\{\w+\}|  /); if (plan.beach === "jetty") expect(told).not.toMatch(/\bbeach\b/); }
    }
  });
  it("says of the jetty before they go in only what can be seen of it", () => {
    const words = (jetty: Given["jetty"]) => through(storming(night(5, { jetty }), company, DATE).book, actsOf({ ...PLAN, look: "off" })).told;
    expect(words(TELLS)).not.toBe(words(HONEST)); expect(words(SOLD)).toBe(words(HONEST)); expect(words(HONEST)).not.toMatch(/sold us|bayonet|let his musket/i);
  });
  it("tells him afterwards that he was sold, when they were waited for", () => {
    const { told } = through(storming(night(5, { jetty: SOLD }), company, DATE).book, actsOf(PLAN)); expect(told).toMatch(/waiting for us/); expect(told).toMatch(/sold/);
  });
  it("with no water at it, is not offered, and he is told why", () => {
    const { book } = storming(night(5, { jetty: { water: false } }), company, DATE), f = frameOf(begin(book)); expect(f.lines.map((l) => l.words).join(" ")).toMatch(/Le Portrieux/); expect(sayingsOf(begin(book)).map((s) => s.act)).not.toContain("land-jetty");
  });
});

const week = (o: Partial<Week> = {}, came = 40): Week => { const w = createWeek(3, 29, { hours: true, gorey: true, royalists: soundOf(HURT + came, HURT) }); w.weather = w.weather.map(() => ({ from: 180, force: 3 })); w.temptations = []; return Object.assign(w, o); };
const TOLD = { by: "royalist" as const, day: 1 }, SPEAK: Leg = { kind: "speak", district: "saint-quay", louis: 25 }, LAND: Leg = { kind: "land", district: "saint-quay", battery: "saint-quay" };
const does = (w: Week) => (c: Choice) => reportDay(w, c);
/** The council held, and broken up with nothing settled; and all that was said in it. */
function council(w: Week, c: Career | null = null): string { const k = councilOf(w, companyOf(c, w)); let p = begin(k.book); const told = frameOf(p).lines.map((l) => l.words).join("\n"); p = say(p, sayingsOf(p).findIndex((s) => s.act === "leave") + 1); councilClosed(w, k, p); return told; }
const withoutRenouf = (): Career => { const c = newCareer("James Darrow"); return { ...c, service: { ...c.service, pilot: "master" } } as Career; };

describe("who knows of it", () => {
  it("is the royalist officer, if he is aboard, and says it at one council and no other", () => {
    const w = week(), told = council(w); expect(told).toMatch(/Le Portrieux[^\n]*Kergoat|Kergoat[^\n]*Le Portrieux/); expect(w.jetty).toMatchObject({ by: "royalist", day: 1 }); w.hours!.at += 24; w.day = 2; expect(council(w)).not.toMatch(/Le Portrieux/);
  });
  it("or else Renouf, if he is; and nobody, if neither is", () => {
    const w = week({}, 0); expect(council(w)).toMatch(/Le Portrieux/); expect(w.jetty?.by).toBe("pilot");
    const none = week({}, 0); expect(council(none, withoutRenouf())).not.toMatch(/Portrieux/); expect(none.jetty).toBeUndefined();
  });
  it("and is told of in no older week, nor when the battery is down, nor when it is too late to be of use", () => {
    const older = week(); delete older.hours; delete older.gorey; expect(council(older)).not.toMatch(/Portrieux/);
    const down = week(); down.targets["saint-quay"] = "destroyed"; expect(council(down)).not.toMatch(/Portrieux/); const last = week({ day: 5 }); last.hours!.at = 24 * 5 + 8; expect(council(last)).not.toMatch(/Portrieux/);
  });
});

describe("the arrangement", () => {
  const offers = (w: Week) => offersAt(w, "saint-quay").filter((o) => o.leg.kind === "speak").map((o) => o.label);
  it("is offered on the chart once it has been spoken of, with little money or with a good deal, and once only", () => {
    const w = week(); expect(offers(w)).toEqual([]); w.jetty = { ...TOLD }; expect(offers(w)).toEqual(["Put a man ashore at Le Portrieux with five louis, to speak with the fishermen.", "Put a man ashore at Le Portrieux with twenty-five louis, to speak with the fishermen."]); lay(w, SPEAK); expect(offers(w)).toEqual([]);
  });
  it("is for the dark, takes its hours, is told, and leaves the men fit to land", () => {
    const w = week({ jetty: { ...TOLD }, station: "saint-quay" }); delete w.hours!.here; w.hours!.at = 11; lay(w, SPEAK); expect(reckon(w).legs[0]!.why).toContain("daylight"); expect(carryOn(w, does(w)).why).toBe("dark"); expect(w.jetty!.paid).toBeUndefined();
    w.hours!.legs = []; layAims(w, [{ kind: "speak", district: "saint-quay", louis: 25 }]); expect(w.hours!.legs.map((l) => l.kind)).toEqual(["wait", "speak"]); carryOn(w, does(w)); if (!w.jetty!.paid) carryOn(w, does(w));
    expect(w.jetty!.paid).toMatchObject({ louis: 25 }); expect(daylight(w, w.jetty!.paid!.at)).toBeLessThan(0.05); expect(w.hours!.at).toBeCloseTo(w.jetty!.paid!.at + 3, 5); expect(w.log.at(-1)).toMatchObject({ outcome: "spoken", day: 1 }); expect(lastBack(w)).toBe(-Infinity); expect(offers(w)).toEqual([]);
  });
  it("serves from the next night, and only with water at it", () => {
    const w = week({ jetty: { ...TOLD, paid: { at: 18, louis: 5 } } }); expect(jettyAt(w, 20)).toBe("too-soon"); const high = highOn(w, 2);
    expect(jettyAt(w, high + 1)).toBe("serves"); expect(jettyAt(w, high + 4)).toBe("dry"); expect(jettyAt(week(), high)).toBeUndefined();
    for (let d = 1; d <= 6; d++) { const n = nightOn(w, d), hs = wetHours(w, d); expect(hs.length).toBeGreaterThan(0); for (const h of hs) { expect(h.from).toBeGreaterThanOrEqual(n.dark - 0.01); expect(h.to).toBeLessThanOrEqual(n.first + 0.26); } expect(wetWords(w, d)).toMatch(/^from (dark|half past|a quarter|six|seven)/); }
  });
  it("is oftener sold for little money, and on a roused coast, by dice that are thrown when it is made", () => {
    const often = (louis: 5 | 25, roused = 0) => { let n = 0; for (let s = 1; s <= 3000; s++) if (bargain(18, louis, roused, new Rng(s)).sold) n++; return (100 * n) / 3000; };
    expect(often(5)).toBeCloseTo(SELLS[5], -1); expect(often(25)).toBeLessThan(often(5) - 10); expect(often(25, 0.6)).toBeGreaterThan(often(25) + 8);
  });
  it("tells him nothing of it: the same is said, and stands on the chart, whether he has been sold or not", () => {
    const told = new Map<string, Set<string>>();
    for (let seed = 1; seed <= 60; seed++) { const w = week({ seed, jetty: { ...TOLD }, station: "saint-quay" }); delete w.hours!.here; w.hours!.at = 18; reportDay(w, { kind: "speak", district: "saint-quay", louis: 5 }); const k = w.jetty!.paid!.sold ? "sold" : "honest"; told.set(k, (told.get(k) ?? new Set()).add(w.log.at(-1)!.words + JSON.stringify(weekChart(w).places))); }
    expect(told.size).toBe(2); expect([...told.get("sold")!]).toEqual([...told.get("honest")!]);
  });
});

describe("a raid in the week", () => {
  const ready = (o: object = {}, t = 1): Week => { const w = week({ station: "saint-quay", day: 2, jetty: { ...TOLD, paid: { at: 18, louis: 5, ...o } } }); delete w.hours!.here; w.hours!.at = highOn(w, 2) + t; return w; };
  const RAID = { kind: "raid" as const, district: "saint-quay" as const, battery: "saint-quay" };
  it("has the jetty, by the water at the hour at which they land", () => {
    expect(raidNightFor(ready(), RAID).jetty).toEqual({ water: true }); expect(raidNightFor(ready({}, 4), RAID).jetty).toEqual({ water: false }); expect(raidNightFor(ready({ sold: true }), RAID).jetty).toEqual({ water: true, sold: true });
    const w = ready(); lay(w, LAND); expect(reckon(w).legs[0]!.why).toContain("jetty"); w.hours!.at += 3; expect(reckon(w).legs[0]!.why).toContain("jetty-dry"); const w1 = ready(); w1.jetty!.paid!.at = w1.hours!.at - 1; expect(reckon(w1, [LAND]).legs[0]!.why).toContain("jetty-soon"); expect(raidNightFor(w1, RAID).jetty).toBeUndefined();
  });
  it("uses it up; and called back before they landed, leaves it, unless soldiers were seen there, and the men fit to go again", () => {
    const go = (o: object, look?: RaidPlan["look"]) => { const w = ready(o); lay(w, LAND); const raid = raidNightFor(w, RAID); sendIn(w, () => reportDay(w, RAID, { raid, plan: { ...PLAN, ...(look ? { look } : {}) } })); return w; };
    expect(go({}).jetty!.done).toBe(true); const back = go({}, "off"); expect(back.jetty!.done).toBeUndefined(); expect(back.log.at(-1)).toMatchObject({ outcome: "withdrawn" }); expect(lastBack(back)).toBe(-Infinity); expect(back.log.at(-1)!.until! - back.log.at(-1)!.at!).toBeLessThan(2.1); expect(go({ sold: true, tells: true }, "off").jetty!.done).toBe(true); expect(go({ sold: true }).log.at(-1)!.words).toMatch(/waiting for us/);
  });
});

it("is paid for by the captain once, out of what he has", () => {
  const c = newCareer("James Darrow"), rich = { ...c, money: { owed: 0, paid: 10, private: 100, debt: 0 } }, w = week({ jetty: { ...TOLD } }), before = weekKept(rich, w); expect(before.money).toEqual(rich.money);
  w.jetty!.paid = { at: 18, louis: 25 }; const after = weekKept(before, w); expect(after.money).toEqual({ owed: 0, paid: 0, private: 85, debt: 0 }); expect(weekKept(after, w).money).toEqual(after.money); settleUp(w);
});
