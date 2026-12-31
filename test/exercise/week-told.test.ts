/** What a third newcomer found in the reports of the week (2026-12-26; docs/design/the-council.md, "A third player's diary"): what he did in the night is named, and what came of it; a look is worth something; and nothing contradicts itself. */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { councilFacts, companyOf, type Company } from "../../src/exercise/council-facts.ts";
import { councilOf } from "../../src/exercise/council.ts";
import { objections } from "../../src/exercise/council-plans.ts";
import { comes, didBoats, nightOf, type Night, type NightPlan } from "../../src/exercise/cutting-out.ts";
import { actsOf as boatActs, cuttingOut } from "../../src/exercise/cutting-words.ts";
import { LENT_MARINES } from "../../src/exercise/interlude.ts";
import { begin, frameOf, say, sayingsOf, type Book } from "../../src/exercise/lightbox.ts";
import { comesOf, didOf, raidNightOf, signOf, type RaidNight, type RaidPlan } from "../../src/exercise/storming.ts";
import { actsOf, storming } from "../../src/exercise/storming-words.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { raidNightFor, reportDay, type Choice } from "../../src/exercise/week-day.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";

const week = (o: Partial<Week> = {}, from = 270, force = 4): Week => { const w = createWeek(1); w.weather = w.weather.map(() => ({ from, force })); w.temptations = []; delete w.corvette; return Object.assign(w, o); };
const BINIC: Choice = { kind: "look", district: "saint-quay", harbour: "binic" }, BREHAT = { kind: "raid", district: "brehat", battery: "brehat" } as const, DATE = "Thursday 1 December";
const raid = (seed: number): RaidNight => raidNightOf({ battery: "brehat", day: 2, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0.2, armed: 0, strength: 1 }, new Rng(seed));
const boats = (seed: number, battery = true): Night => nightOf({ kind: "privateer", harbour: "saint-quay", day: 2, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0.2, armed: 0, strength: 1, battery }, new Rng(seed));
const PLAN: RaidPlan = { beach: "near", hour: "midnight", stay: "few", work: "burst", then: "wait" }, BOATS: NightPlan = { who: 1, hour: "middle", pull: "near", awake: "on", then: "leave" };
/** What is told of the end of it, when the boats are back and somebody has come up the side to report. */
const ending = (book: Book, acts: readonly string[]): string => { let p = begin(book), told = "", since = 0; for (let i = 0; i < 20; i++) { const f = frameOf(p); if (p.counts.then && ++since > 1) told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words)].join(" ") + " "; if (f.end) return told; const k = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, k < 0 ? 1 : k + 1); } throw new Error("it does not end"); };
const company = (): Company => companyOf(null, week());

describe("what he did in the night", () => {
  it("in a raid is told at the gangway and in the evening's report, whatever came of it: the twenty, the light and the rockets", () => {
    const seen = new Map<string, number>();
    for (let s = 1; s <= 160; s++) for (const beach of ["near", "far"] as const) {
      const n = raid(s), plan = { ...PLAN, beach }, sign = signOf(n, plan);
      for (const then of sign === "nothing" ? (["light", "signal"] as const) : (["more", "signal"] as const)) {
        const p: RaidPlan = { ...plan, then }, did = didOf(n, p)!, told = ending(storming(n, company(), DATE, { again: s % 2 }).book, actsOf(p)), w = week(); w.day = 2; w.station = "brehat";
        const { words } = reportDay(w, BREHAT, { raid: n, plan: p }), about = then === "more" ? /twenty/ : then === "light" ? /light|lit up/ : /rockets|signal|called us|as you ordered/;
        seen.set(did, (seen.get(did) ?? 0) + 1); expect(told, `${s} ${beach} ${then} ${did}: ${told}`).toMatch(about); expect(words, `${s} ${did}`).toMatch(about);
      }
      expect(didOf(n, plan)).toBeNull();
    }
    expect([...seen.keys()].sort()).toEqual(["carried", "covered", "down", "found", "held", "idle", "late", "mistook", "strayed", "tried", "woke", "won"]);
  });
  it("tells one thing from another: no two of what the twenty did are told in the same words", () => {
    const by = new Map<string, Set<string>>();
    for (let s = 1; s <= 400; s++) { const n = raid(s); if (signOf(n, PLAN) === "nothing") continue; const p: RaidPlan = { ...PLAN, then: "more" }, did = didOf(n, p)!, told = ending(storming(n, company(), DATE).book, actsOf(p)); for (const x of told.split(/(?<=[.?!]) /).filter((y) => /twenty/.test(y) && !/your twenty\."?$/.test(y))) by.set(x, (by.get(x) ?? new Set()).add(did)); }
    for (const [x, d] of by) expect(d.size, `${x}: ${[...d].join(", ")}`).toBe(1); expect(by.size).toBeGreaterThan(4);
  });
  it("the ship's broadside at a cutting-out is told as what it did, and not as if he had done nothing", () => {
    const kinds = new Set<string>();
    for (const battery of [true, false]) for (let s = 1; s <= 200; s++) for (const awake of ["on", "off"] as const) {
      const n = boats(s, battery), p: NightPlan = { ...BOATS, awake, then: "guns" }, did = didBoats(n, p)!; kinds.add(did);
      const told = ending(cuttingOut(n, company(), DATE).book, boatActs(p)); expect(told, `${s} ${did}`).toMatch(/opened fire|firing at you|looking at the ship|drew the battery|opened on it|broadside put|guns were going/);
      const w = week(); w.day = 2; w.station = "saint-quay"; w.temptations = [{ id: "her", kind: "privateer", district: "saint-quay", harbour: "saint-quay", known: 1, state: "there" }];
      expect(reportDay(w, { kind: "take", district: "saint-quay", temptation: "her" }, { night: n, plan: p }).words).toMatch(/[Tt]he ship/); expect(didBoats(n, BOATS)).toBeNull();
    }
    expect([...kinds].sort()).toEqual(["covered", "drew", "useless", "woke", "won"]);
  });
  it("called off when they had been seen, does not speak of a shot that nobody on deck heard", () => {
    for (let s = 1; s <= 60; s++) { const n = boats(s), p: NightPlan = { ...BOATS, then: "recall" }; if (!comes(n, p).seen) continue; const told = ending(cuttingOut(n, company(), DATE).book, boatActs(p)); expect(told).not.toMatch(/fired on us before/); expect(told).toMatch(/hailed/); }
  });
  it("rockets or a light over a place are not said to have gone unseen there", () => {
    let n = 0;
    for (let s = 1; s <= 300 && n < 5; s++) { const w = week({ day: 2, station: "brehat", seed: s }); w.patrols.brehat = ["chasse-maree"]; const night = raidNightFor(w, BREHAT), p: RaidPlan = { ...PLAN, beach: "far", then: "signal" }, c = comesOf(night, p); if (c.state !== "standing" || c.seen || c.fought) continue; n++; expect(reportDay(w, BREHAT, { raid: night, plan: p }).words).not.toMatch(/never knew that we were there/); }
    expect(n).toBe(5);
  });
});

describe("what was lent him from the flagship", () => {
  const lent = (...fittings: string[]) => companyOf({ ...newCareer("Thomas Hale"), fittings }, week());
  it("is seen going in, and is heard of afterwards, on a raid and with the boats; and is not there if he was lent nothing", () => {
    for (const again of [0, 1]) for (let s = 1; s <= 12; s++) {
      const all = lent(LENT_MARINES), told = JSON.stringify(storming(raid(s), all, DATE, { again }).book); expect(told).toMatch(/marines/); expect(told).not.toMatch(/new launch|beside her gun/);
      expect(ending(storming(raid(s), all, DATE, { again }).book, actsOf(PLAN))).toMatch(/marines|sergeant/);
      const none = JSON.stringify(storming(raid(s), lent(), DATE, { again }).book); expect(none).not.toMatch(/marines|sergeant/);
    }
    expect(JSON.stringify(cuttingOut(boats(3), lent(LENT_MARINES), DATE).book)).toMatch(/marines/); expect(JSON.stringify(cuttingOut(boats(3), lent(), DATE).book)).not.toMatch(/marines/);
  });
  it("changes nothing of what comes of it", () => { for (let s = 1; s <= 40; s++) { const w = week({ day: 2, station: "brehat" }), v = week({ day: 2, station: "brehat" }); expect(raidNightFor(w, BREHAT)).toEqual(raidNightFor(v, BREHAT)); } });
});

describe("a look into a harbour", () => {
  it("says what lies in that one, and not the same of every harbour on the coast", () => {
    const told = new Set<string>();
    for (const [district, harbour] of [["brehat", "brehat"], ["saint-quay", "saint-quay"], ["saint-quay", "binic"], ["saint-brieuc", "le-legue"], ["erquy", "dahouet"], ["saint-cast", "saint-cast"]] as const) { const w = week({ station: district }); const { words } = reportDay(w, { kind: "look", district, harbour }); expect(words).toMatch(/nothing armed/); told.add(/sir: (.*?); nothing armed/.exec(words)![1]!); }
    expect(told.size).toBe(6);
  });
  it("counts the guns that still stand there, and once; and tells whether the soldiers are out", () => {
    const w = week({ station: "saint-quay" }), one = reportDay(w, BINIC).words; expect(one).toMatch(/two guns/); expect(one).toMatch(/no soldiers/); w.station = "saint-quay"; expect(reportDay(w, { ...BINIC, harbour: "saint-quay" } as Choice).words).not.toMatch(/two guns/);
    const v = week({ station: "saint-quay" }); v.targets["saint-quay"] = "destroyed"; v.attention["saint-quay"] = 0.9; const r = reportDay(v, BINIC).words; expect(r).not.toMatch(/two guns/); expect(r).toMatch(/company of soldiers/); expect(v.log[0]!.saw).toBe(2);
    expect(JSON.stringify(weekChart(v).places[1]!.known)).toMatch(/company of soldiers/);
  });
  it("is used afterwards: at the council, and by those who go in at night", () => {
    const v = week({ station: "saint-quay" }); v.attention["saint-quay"] = 0.9; reportDay(v, BINIC); const co = companyOf(null, v), QUAY = { kind: "raid", district: "saint-quay", battery: "saint-quay" } as const;
    expect(councilFacts(v, co).some((f) => f.id === "guard" && f.n === 2 && f.from === "seen")).toBe(true); expect(objections(v, co, QUAY, "captain").some((o) => o.why === "awake")).toBe(true); expect(JSON.stringify(councilOf(v, co).book)).toMatch(/company of soldiers|soldiers drawn up/);
    expect(JSON.stringify(storming(raidNightFor(v, QUAY), co, DATE, { looked: { when: "on Wednesday", saw: 2 } }).book)).toMatch(/on Wednesday/);
  });
  it("answers the fisherman: soldiers whom he spoke of, and who were not there when we looked, are not held against the place", () => {
    const w = week({ station: "saint-quay", day: 1 }); w.known.push({ day: 1, how: "fisherman", about: "saint-quay", text: "soldiers" }); const co = companyOf(null, w), QUAY = { kind: "raid", district: "saint-quay", battery: "saint-quay" } as const;
    expect(objections(w, co, QUAY, "captain").some((o) => o.why === "awake")).toBe(true); w.patrols["saint-quay"] = []; reportDay(w, BINIC); w.day = 3; expect(objections(w, companyOf(null, w), QUAY, "captain").some((o) => o.why === "awake")).toBe(false);
  });
  it("into Binic shows him the Newfoundland ships, and why nobody could bring one out; and Renouf does not say again how well the boys sleep", () => {
    const w = week({ station: "saint-quay" }); expect(JSON.stringify(councilOf(w, companyOf(null, w)).book)).toMatch(/boys sleep very well/);
    expect(reportDay(w, BINIC).words).toMatch(/Newfoundland ships.*topmasts down/); const next = JSON.stringify(councilOf(w, companyOf(null, w)).book); expect(next).not.toMatch(/boys sleep very well/); expect(next).toMatch(/sand until the spring/);
  });
});

describe("what does not contradict itself", () => {
  it("speaks of the craft that lay outside a harbour when it says what was in it", () => {
    const w = week({ station: "saint-quay" }); w.patrols["saint-quay"] = ["chasse-maree", "lugger"]; reportDay(w, BINIC); w.patrols["saint-quay"] = [];
    const told = JSON.stringify(councilOf(w, companyOf(null, w)).book); expect(told).not.toMatch(/nothing (in it|there) but fishing boats/); expect(told).toMatch(/nothing armed in (it|there).{0,40}a chasse-marée and a lugger/);
  });
  it("raids nothing 'on the way home' that is farther from the cove than the place before it", () => {
    let near = 0, farther = 0;
    // The first two ways of putting it have been used already, so that the third is what is heard.
    const said = { "plan-order-far#0": 1, "plan-order-far#1": 1, "plan-order-far-late#0": 1 };
    for (let seed = 1; seed <= 120; seed++) { const w = createWeek(seed); w.council = { held: 1, day: 0, said } as never; const k = councilOf(w, companyOf(null, w)), told = JSON.stringify(k.book); for (const { plan } of Object.values(k.plans)) { const [a, b] = plan.aims as [Choice, Choice?], miles = (c: Choice) => weekChart(w).places.find((p) => p.id === (c as { district: string }).district)!.fromCove.miles; if (plan.by !== "order" || a.kind !== "raid" || !b || !("district" in b) || !/twice over from those/.test(told)) continue; if (miles(b) >= miles(a)) { farther++; expect(told, `${seed}`).not.toMatch(/on the way home/); } else { near++; expect(told).toMatch(/on the way home/); } } }
    expect(near).toBeGreaterThan(0); expect(farther).toBeGreaterThan(0);
  });
  it("does not say that none of us has looked at a place that we have been to", () => {
    let been = 0; const said = { "plan-french-look#0": 1, "plan-french-look#1": 1, "plan-french-look#2": 1 };
    for (let seed = 1; seed <= 80; seed++) { const w = createWeek(seed); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); w.station = "brehat"; reportDay(w, { kind: "show", district: "brehat" }); w.station = "brehat"; w.council = { held: 1, day: 0, said } as never; const told = JSON.stringify(councilOf(w, companyOf(null, w)).book); expect(told).not.toMatch(/There's Bréhat, sir,/); if (/We've been off Bréhat/.test(told)) been++; }
    expect(been).toBeGreaterThan(0);
  });
});
