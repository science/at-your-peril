/** The launch's carronade and the boats' swivels in a raid that is left to chance (docs/design/boat-guns.md, T292; src/exercise/storming.ts, storming-words.ts). */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { begin, frameOf, say, sayingsOf, type Book, type Play } from "../../src/exercise/lightbox.ts";
import { comesOf, hisRaid, landedIn, lostAshoreBy, plansOf, raidNightOf, SITES, type RaidNight, type RaidPlan } from "../../src/exercise/storming.ts";
import { actsOf, planOf, storming } from "../../src/exercise/storming-words.ts";
import { partyOf } from "../../src/exercise/royalists.ts";
import { createWeek } from "../../src/exercise/week.ts";

type Given = Parameters<typeof raidNightOf>[0];
const night = (seed: number, o: Partial<Given> = {}): RaidNight => raidNightOf({ battery: "brehat", day: 2, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0.2, armed: 0, strength: 1, ...o }, new Rng(seed));
const PLAN: RaidPlan = { beach: "near", hour: "midnight", stay: "many", work: "burst", then: "wait" }, WITH: RaidPlan = { ...PLAN, gun: "bow" };
const men = (n: RaidNight, p: RaidPlan) => { const c = comesOf(n, p); return c.killed + c.wounded + c.missing; };
const through = (book: Book, acts: readonly string[]): { p: Play; told: string } => {
  let p = begin(book), told = "";
  for (let i = 0; i < 20; i++) { const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words)].join("\n") + "\n"; if (f.end) return { p, told }; const k = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, k < 0 ? 1 : k + 1); }
  throw new Error("it does not end");
};
const company = companyOf(null, createWeek(1)), DATE = "Thursday 1 December";

describe("the room that it takes", () => {
  it("is eight men's: forty-nine land, whatever the party is made of, and it is the royalists who stay, so that there are hands for the powder", () => {
    expect(partyOf(120, 49)).toEqual({ ours: 10, theirs: 39, all: 49 });
    expect(partyOf(28, 49)).toEqual({ ours: 22, theirs: 27, all: 49 });
    expect(partyOf(0, 49)).toEqual({ ours: 49, theirs: 0, all: 49 });
    expect(landedIn(night(1, { royalists: 120 }), PLAN)).toBe(57);
    expect(landedIn(night(1, { royalists: 120 }), WITH)).toBe(49);
  });
  it("is felt at the wall: the battery is carried no oftener with it, and with royalists seldomer", () => {
    const carried = (p: RaidPlan) => { let n = 0; for (let s = 1; s <= 1500; s++) if (comesOf(night(s, { royalists: 120 }), p).state !== "standing") n++; return n; };
    expect(carried(WITH)).toBeLessThan(carried(PLAN));
  });
});

describe("what it does", () => {
  it("costs fewer men where they are followed to the boats, and saves none where they are not", () => {
    let followed = 0, fewer = 0;
    for (let s = 1; s <= 400; s++) {
      const n = night(s), a = comesOf(n, PLAN), b = comesOf(n, WITH);
      if (a.went !== b.went || a.chased !== b.chased) continue;
      if (a.chased) { followed++; if (men(n, WITH) < men(n, PLAN)) fewer++; expect(men(n, WITH)).toBeLessThanOrEqual(men(n, PLAN)); expect(b.fired).toBe("carronade"); expect(a.fired).toBe("swivels"); }
      else { expect(men(n, WITH)).toBe(men(n, PLAN)); expect(b.fired).toBeUndefined(); }
    }
    expect(followed).toBeGreaterThan(30); expect(fewer).toBeGreaterThan(followed / 3);
  });
  it("the party being smaller, no more of its losses are taken off than its own share of them", () => {
    // Beaten off, with nobody at their heels: eight fewer to be hit out of fifty-seven, and no other difference.
    let a = 0, b = 0;
    for (let s = 1; s <= 600; s++) { const n = night(s, { royalists: 120 }), x = comesOf(n, PLAN), y = comesOf(n, WITH); if (x.went !== "beaten" || y.went !== "beaten") continue; a += x.killed + x.wounded; b += y.killed + y.wounded; }
    expect(b / a).toBeGreaterThan(0.8); expect(b / a).toBeLessThan(0.93);
  });
  it("he does not choose it for himself", () => {
    for (const battery of Object.keys(SITES)) for (let day = 1; day <= 6; day++) expect(hisRaid(night(1, { battery, day })).gun).toBeUndefined();
  });
  it("those lost add up to the cost, with it as without it", () => {
    for (let s = 1; s <= 60; s++) { const n = night(s, { royalists: 60 }), c = comesOf(n, WITH), l = lostAshoreBy(n, WITH, c, 12); expect(l.royalists!.killed + l.marines.killed + l.seamen.killed + (l.leader === "killed" ? 1 : 0)).toBe(c.killed); }
  });
});

describe("the scene", () => {
  it("asks it once, with its price, and comes to what the table says; and without it is told as it was", () => {
    for (const royalists of [undefined, 120]) for (let s = 1; s <= 8; s++) {
      const n = night(s, royalists ? { royalists } : {}), { book } = storming(n, company, DATE, { again: s % 2 });
      for (const plan of plansOf(n).filter((p) => p.beach === "near" && p.hour === "midnight")) {
        const { p, told } = through(book, actsOf(plan)), c = comesOf(n, plan);
        expect(planOf(p)).toEqual(plan);
        expect(told.match(/carronade/g)!.length).toBeGreaterThan(0);
        expect(told).toMatch(royalists ? /forty-nine.*fifty-seven/ : /forty-nine.*fifty/);
        expect(/the launch fired|the gun in the launch/.test(told), told).toBe(c.fired === "carronade");
        if (plan.gun) expect(told).not.toMatch(/my fifty|fifty off|fifty-seven men go|fifty men go|every one of the fifty|nobody to cover us|two men can't shift/);
      }
    }
  });
});
