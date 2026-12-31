/** A vessel cut out by night with the boats (src/exercise/cutting-out.ts, cutting-words.ts; docs/design/the-council.md, "The cutting-out"): what is settled changes the odds, for a reason, and the scene tells what the table says. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { harmonicHeight } from "../../src/coast/tide.ts";
import { Rng } from "../../src/core/rng.ts";
import { PELICAN_PEOPLE, newCareer } from "../../src/exercise/career.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { byHour, comes, hisPlan, highWater, nightOf, type Night, type NightPlan } from "../../src/exercise/cutting-out.ts";
import { actsOf, cuttingOut, leadersOf, planOf, PLANS } from "../../src/exercise/cutting-words.ts";
import { begin, faultsOf, frameOf, say, sayingsOf, type Book, type Play } from "../../src/exercise/lightbox.ts";
import { createWeek, dayEpoch, type Week } from "../../src/exercise/week.ts";

const PAINTINGS = new Set(readdirSync("tools/scene/public/stills").map((f) => f.replace(/\.webp$/, "")));
const night = (seed: number, o: Partial<Parameters<typeof nightOf>[0]> = {}): Night => nightOf({ kind: "privateer", harbour: "saint-quay", day: 2, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0, armed: 0, strength: 1, battery: true, ...o }, new Rng(seed));
const PLAN: NightPlan = { who: 1, hour: "evening", pull: "near", awake: "judge", then: "leave" };
/** How often in a hundred a plan carries her, and the men it costs, over a thousand nights. */
function measured(p: Partial<NightPlan>, o: Partial<Parameters<typeof nightOf>[0]> = {}): { carried: number; seen: number; men: number } {
  let carried = 0, seen = 0, men = 0; const N = 2000;
  for (let s = 1; s <= N; s++) { const c = comes(night(s, o), { ...PLAN, ...p }); if (c.went === "quiet" || c.went === "fight") carried++; if (c.seen) seen++; men += c.wounded + c.killed; }
  return { carried: (carried * 100) / N, seen: (seen * 100) / N, men: men / N };
}
const through = (book: Book, acts: readonly string[]): { p: Play; told: string } => {
  let p = begin(book), told = "";
  for (let i = 0; i < 20; i++) { const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words)].join("\n") + "\n"; if (f.end) return { p, told }; const k = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, k < 0 ? 1 : k + 1); }
  throw new Error("it does not end");
};
const week = (f: (w: Week) => void = () => {}) => { const w = createWeek(1); f(w); return w; }, company = (w = week()) => companyOf(null, w);

describe("the night", () => {
  it("has high water by the master's rule within half an hour of the bay's own tide, on every evening of the week", () => {
    const k = JSON.parse(readFileSync("data/coast/tide-saint-quay.json", "utf8")) as Parameters<typeof harmonicHeight>[0];
    for (let day = 1; day <= 6; day++) {
      const eve = dayEpoch(day) + 12 * 3_600_000; let best = 0, top = -99;
      for (let t = 16; t <= 24; t += 0.1) { const h = harmonicHeight(k, eve + (t - 20) * 3_600_000); if (h > top) { top = h; best = t; } }
      expect(Math.abs(highWater(eve) - best), `day ${day}`).toBeLessThan(0.5);
    }
  });
  it("finds a vessel on the sand at low water in a harbour that dries, and afloat at any hour in a road", () => {
    const dry = night(1, { kind: "gun-boat", harbour: "le-legue" }), road = night(1); expect(dry.water.middle).toBe("aground"); expect(dry.water.evening).not.toBe("aground"); expect(Object.values(road.water)).not.toContain("aground");
    for (let s = 1; s <= 50; s++) expect(["aground", "called", "off"]).toContain(comes(night(s, { harbour: "le-legue" }), { ...PLAN, hour: "middle" }).went);
  });
});

describe("what the captain settles", () => {
  it("sends the launch, the cutter and the jolly boat, the three that she has (T289)", () => {
    const told = JSON.stringify(cuttingOut(night(1), company(), "Thursday 1 December").book);
    expect(told).toMatch(/the launch, the cutter and the jolly boat/i); expect(told).not.toMatch(/cutters/);
  });
  it("is no sure thing at its best, and no hopeless one at its worst", () => {
    const all = PLANS.filter((p) => p.then === "leave" && p.awake !== "off").map((p) => measured(p).carried); expect(Math.max(...all)).toBeLessThan(75); expect(Math.min(...all)).toBeGreaterThan(15); expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(20);
  });
  it("tells: the better man, the sleeping hour, the shorter pull, each one way on the odds and another way on something else", () => {
    expect(measured({ who: 1 }).carried).toBeGreaterThan(measured({ who: 2 }).carried);
    expect(measured({ hour: "morning" }).seen).toBeLessThan(measured({ hour: "evening" }).seen); expect(byHour(night(1), "morning").hold).toBeLessThan(byHour(night(1), "evening").hold);
    expect(measured({ pull: "far" }).seen).toBeLessThan(measured({ pull: "near" }).seen); expect(measured({ awake: "off" }).men).toBeLessThan(measured({ awake: "judge" }).men); expect(measured({ awake: "judge" }).men).toBeLessThan(measured({ awake: "on" }).men);
    expect(measured({ awake: "on" }).carried).toBeGreaterThan(measured({ awake: "off" }).carried);
  });
  it("is worse on a roused coast, whatever he settles, and the captain's own plan may be better or worse than his officer's", () => {
    expect(measured({}, { roused: 0.6, armed: 1 }).carried).toBeLessThan(measured({}).carried - 15);
    const his = hisPlan(night(1)); expect(measured(his).carried).toBeGreaterThan(measured({ ...PLAN, who: 2, pull: "far" }).carried);
  });
  it("in the middle of the night, the guns are worth firing for boats that are seen, and the ruin of boats that are not", () => {
    let seenHelped = 0, seenHurt = 0, unseenHelped = 0, unseenHurt = 0; const won = (n: Night, p: NightPlan) => ["quiet", "fight"].includes(comes(n, p).went);
    for (let s = 1; s <= 1000; s++) { const n = night(s), a = won(n, PLAN), b = won(n, { ...PLAN, then: "guns" }), { seen } = comes(n, PLAN); if (a !== b) { if (seen) { if (b) seenHelped++; else seenHurt++; } else if (b) unseenHelped++; else unseenHurt++; } }
    expect(seenHelped).toBeGreaterThan(30); expect(seenHurt).toBe(0); expect(unseenHelped).toBe(0); expect(unseenHurt).toBeGreaterThan(30);
  });
  it("called off, costs nobody if they were not seen", () => { for (let s = 1; s <= 200; s++) { const c = comes(night(s), { ...PLAN, then: "recall" }); expect(c.went).toBe("called"); if (!c.seen) expect(c.wounded + c.killed).toBe(0); } });
});

describe("the scene of it", () => {
  const CASES: Partial<Parameters<typeof nightOf>[0]>[] = [{}, { kind: "gun-boat", harbour: "le-legue", day: 6 }, { kind: "gun-boat", harbour: "brehat", roused: 0.5, armed: 1, day: 5, battery: false }];
  it("comes to what the table says, by every plan that he can make, and reads back as that plan", () => {
    for (const [i, o] of CASES.entries()) for (const s of [3, 11]) {
      const n = night(s + i, o), { book } = cuttingOut(n, company(), "Thursday 1 December");
      for (const plan of PLANS) { const { p, told } = through(book, actsOf(plan)); expect(planOf(p), JSON.stringify(plan)).toEqual(plan); expect(p.passed.at(-1)).toBe(`told-${comes(n, plan).went}`); expect(told).not.toMatch(/undefined|null|\{\w+\}|master's mate's/); }
    }
  });
  it("has nothing wrong in it, and no moment that the night cannot come to", () => {
    for (const [i, o] of CASES.entries()) for (let s = 1; s <= 6; s++) expect(faultsOf(cuttingOut(night(s * 7 + i, o), company(), "Thursday 1 December", { guarded: s === 5, again: s === 4 }).book, PAINTINGS)).toEqual([]);
  });
  it("tells the cost that the table has, by the man who led, or by another if he cannot", () => {
    let dead = 0, hurt = 0;
    for (let s = 1; s <= 80; s++) {
      const n = night(s, { roused: 0.5 }), plan: NightPlan = { ...PLAN, awake: "on" }, c = comes(n, plan), { told } = through(cuttingOut(n, company(), "Thursday 1 December").book, actsOf(plan));
      if (c.leader === "killed") { dead++; expect(told).toMatch(/Mr Ashby's dead, sir/); } else expect(told).not.toMatch(/dead, sir/);
      expect(told).toMatch(/It is half past seven in the evening/); if (c.leader === "wounded") { hurt++; expect(told).toMatch(/Mr Ashby is handed up the side/); }
      if (!c.wounded && !c.killed) expect(told).toMatch(/nobody hurt/);
    }
    expect(hurt).toBeGreaterThan(2); expect(dead).toBeGreaterThan(0);
  });
  it("shows him what may mean one thing or another, and never which", () => {
    // The same words, on nights when the boats have been seen and on nights when they have not.
    const by = new Map<string, Set<boolean>>();
    for (let s = 1; s <= 120; s++) { const n = night(s), { book } = cuttingOut(n, company(), "Thursday 1 December"); let p = begin(book); for (const a of actsOf(PLAN).slice(0, -1)) p = say(p, sayingsOf(p).findIndex((x) => x.act === a) + 1); const words = frameOf(p).lines.map((l) => l.words).join(" "); by.set(words, (by.get(words) ?? new Set()).add(comes(n, PLAN).seen)); }
    expect(by.size).toBe(3); for (const [w, both] of by) expect(both.size, w).toBe(2);
  });
  it("shows the harbour through the night glass where the words speak of it, and the dark where the captain cannot tell what he sees (the user, 2026-12-30)", () => {
    const seen: Record<string, string> = {};
    for (let s = 1; s <= 60; s++) for (const [id, m] of Object.entries(cuttingOut(night(s), company(), "Thursday 1 December").book.moments)) seen[id] = `${m.shows}: ${JSON.stringify(m.lines)}`;
    for (const id of ["light-near", "dog-near", "quiet-near", "quiet-far"]) expect(seen[id], id).toMatch(/^cutting-(light|shore|sails): .*glass/);
    expect(seen["light-far"]).toMatch(/^cutting-dark: /);
  });
  it("sends nobody when a corvette is found there, and nobody when he thinks better of it", () => {
    const { book } = cuttingOut(night(1), company(), "Thursday 1 December", { guarded: true }), a = through(book, actsOf(PLAN)), b = through(book, ["not-tonight"]);
    expect(a.p.end).toBe("guarded"); expect(planOf(a.p)).toBeNull(); expect(a.told).toMatch(/corvette/); expect(b.p.end).toBe("cancelled"); expect(planOf(b.p)).toBeNull();
  });
  it("says nothing twice that was a joke the first time, and does not fire on a battery that is gone", () => {
    const n = night(3, { battery: false }), one = through(cuttingOut(n, company(), "Thursday 1 December").book, actsOf({ ...PLAN, then: "guns" })).told, two = through(cuttingOut(n, company(), "Friday 2 December", { again: true }).book, actsOf({ ...PLAN, then: "guns" })).told;
    expect(one).toMatch(/what is left of the battery/); expect(one).not.toMatch(/under the battery|give the battery/); for (const w of [/no buttons/, /sausage/, /breeches/, /prison in Paris/, /poor place to be shot at/]) { expect(one).toMatch(w); expect(two).not.toMatch(w); }
  });
  it("is led by whoever is on his legs", () => {
    expect(leadersOf(company()).map((l) => l.post)).toEqual(["first-lieutenant", "second-lieutenant"]);
    const w = week((x) => { x.officers = [{ role: "first-lieutenant", fate: "wounded", until: 4 }]; }), short = leadersOf(company(w)); expect(short.map((l) => l.post)).toEqual(["second-lieutenant", "master's-mate"]);
    const c = newCareer("Thomas Hale"); expect(leadersOf(companyOf(c, week())).length).toBe(2); expect(PELICAN_PEOPLE.length).toBeGreaterThan(5);
    const n = night(4, { leaders: ["second-lieutenant", "master's-mate"] }), { book } = cuttingOut(n, company(w), "Thursday 1 December"); expect(faultsOf(book, PAINTINGS)).toEqual([]);
    for (const plan of PLANS) expect(through(book, actsOf(plan)).told).not.toMatch(/Ashby|, the master's mate[.?]|undefined/);
  });
});
