/** A battery taken by night from the land side, left to chance (src/exercise/storming.ts, storming-words.ts; docs/design/the-council.md, "The raid left to chance"): what is settled changes the odds, for a reason, and the scene tells what the table says. */
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { cuttingOut } from "../../src/exercise/cutting-words.ts";
import { nightOf } from "../../src/exercise/cutting-out.ts";
import { begin, faultsOf, frameOf, say, sayingsOf, type Book, type Play } from "../../src/exercise/lightbox.ts";
import { comesOf, hisRaid, plansOf, raidNightOf, signOf, SITES, waterOff, type RaidNight, type RaidPlan } from "../../src/exercise/storming.ts";
import { actsOf, planOf, storming } from "../../src/exercise/storming-words.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";

const PAINTINGS = new Set(readdirSync("tools/scene/public/stills").map((f) => f.replace(/\.webp$/, "")));
type Given = Parameters<typeof raidNightOf>[0];
const night = (seed: number, o: Partial<Given> = {}): RaidNight => raidNightOf({ battery: "brehat", day: 2, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0, armed: 0, strength: 1, ...o }, new Rng(seed));
const PLAN: RaidPlan = { beach: "near", hour: "midnight", stay: "many", work: "burst", then: "wait" }, BATTERIES = Object.keys(SITES);
/** Over so many nights, how often in a hundred the battery is destroyed, or its guns spiked at the least, and the men it costs. */
function measured(p: Partial<RaidPlan>, o: Partial<Given> = {}): { destroyed: number; carried: number; seen: number; men: number; chased: number } {
  let destroyed = 0, carried = 0, seen = 0, men = 0, chased = 0; const N = 2000;
  for (let s = 1; s <= N; s++) { const c = comesOf(night(s, o), { ...PLAN, ...p }); if (c.state === "destroyed") destroyed++; if (c.state !== "standing") carried++; if (c.seen) seen++; if (c.chased) chased++; men += c.wounded + c.killed + c.missing; }
  const h = (x: number) => (x * 100) / N; return { destroyed: h(destroyed), carried: h(carried), seen: h(seen), men: men / N, chased: h(chased) };
}
const through = (book: Book, acts: readonly string[]): { p: Play; told: string } => {
  let p = begin(book), told = "";
  for (let i = 0; i < 20; i++) { const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words)].join("\n") + "\n"; if (f.end) return { p, told }; const k = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, k < 0 ? 1 : k + 1); }
  throw new Error("it does not end");
};
const week = (f: (w: Week) => void = () => {}) => { const w = createWeek(1); f(w); return w; }, company = (w = week()) => companyOf(null, w), DATE = "Thursday 1 December";

describe("what the captain settles", () => {
  it("is no sure thing at its best, and tells between a good plan and a poor one", () => {
    const all = plansOf(null).filter((p) => p.then === "wait" && p.work === "burst").map((p) => measured(p).destroyed);
    expect(Math.max(...all)).toBeLessThan(65); expect(Math.min(...all)).toBeLessThan(Math.max(...all) - 15);
  });
  it("tells: each thing one way on one of the odds, and another way on something else", () => {
    expect(measured({ beach: "far" }).seen).toBeLessThan(measured({ beach: "near" }).seen); expect(measured({ beach: "far" }).chased).toBeGreaterThan(0);
    let lost = 0; for (let s = 1; s <= 1000; s++) { expect(comesOf(night(s), PLAN).went).not.toBe("lost"); if (comesOf(night(s), { ...PLAN, beach: "far" }).went === "lost") lost++; } expect(lost).toBeGreaterThan(60); expect(lost).toBeLessThan(300);
    expect(measured({ hour: "early" }).seen).toBeGreaterThan(measured({ hour: "midnight" }).seen);
    expect(measured({ work: "spike" }).men).toBeLessThan(measured({ work: "burst" }).men); expect(measured({ work: "spike" }).destroyed).toBe(0); expect(measured({ work: "spike" }).carried).toBeGreaterThan(measured({ work: "burst" }).destroyed + 3);
  });
  it("keeps the boats or strengthens the party: worth it where the sand dries, and not where it does not", () => {
    const o = { battery: "roselier" }, dry = (["early", "midnight", "late"] as const).find((h) => waterOff(night(1, o), { hour: h, beach: "near" }) === "aground")!; expect(dry).toBeDefined();
    const few = measured({ stay: "few", hour: dry }, o), many = measured({ stay: "many", hour: dry }, o); expect(few.chased).toBeGreaterThan(many.chased + 8); expect(few.carried).toBeGreaterThan(many.carried);
  });
  it("is hardest at the castle, where the landward way before day is the better one", () => {
    const o = { battery: "la-latte" }; expect(measured({}, o).destroyed).toBeLessThan(measured({}).destroyed - 15); expect(measured({ beach: "far", hour: "late" }, o).carried).toBeGreaterThan(measured({ beach: "near", hour: "late" }, o).carried + 5);
  });
  it("is worse on a roused coast, and dearer", () => { const a = measured({}), b = measured({}, { roused: 0.6, armed: 1 }); expect(b.destroyed).toBeLessThan(a.destroyed - 15); expect(b.men).toBeGreaterThan(a.men); });
  it("from the deck: twenty more help a party that is fighting or followed, and are a cost to one that is not", () => {
    let helped = 0, hurt = 0; const good = (n: RaidNight, then: RaidPlan["then"]) => { const c = comesOf(n, { ...PLAN, then }); return { won: c.state === "destroyed", men: c.wounded + c.killed + c.missing }; };
    for (let s = 1; s <= 1500; s++) { const n = night(s); if (signOf(n, PLAN) === "nothing") continue; const a = good(n, "wait"), b = good(n, "more"); if (b.won && !a.won) helped++; if (a.won) { expect(b.won).toBe(true); if (b.men > a.men) hurt++; } }
    expect(helped).toBeGreaterThan(40); expect(hurt).toBeGreaterThan(40);
  });
  it("called down, the party is safer and the work is not done; a light finds the way for a lost one, and wakes the place for one that was not", () => {
    expect(measured({ then: "signal" }).men).toBeLessThan(measured({}).men); expect(measured({ then: "signal" }).destroyed).toBe(0);
    let found = 0, woke = 0; for (let s = 1; s <= 1500; s++) { const n = night(s), p: RaidPlan = { ...PLAN, beach: "far" }; if (signOf(n, p) !== "nothing") continue; const a = comesOf(n, p), b = comesOf(n, { ...p, then: "light" }); expect(b.went).not.toBe("lost"); if (a.went === "lost" && b.state !== "standing") found++; if (a.went !== "lost" && b.seen) woke++; }
    expect(found).toBeGreaterThan(10); expect(woke).toBeGreaterThan(5);
  });
  it("left to the first lieutenant, is a sensible plan at every battery, on every night of the week", () => {
    for (const battery of BATTERIES) for (let day = 1; day <= 6; day++) { const p = hisRaid(night(1, { battery, day })); expect(p).toMatchObject({ work: "burst", then: "wait" }); expect(measured(p, { battery, day }).destroyed).toBeGreaterThan(battery === "la-latte" ? 8 : 25); }
  });
});

describe("the scene of it", () => {
  const CASES: Partial<Given>[] = [{}, { battery: "roselier", day: 6 }, { battery: "la-latte", roused: 0.5, armed: 1, day: 5 }, { battery: "saint-quay", day: 3, weather: { from: 260, force: 5 } }];
  it("comes to what the table says, by every plan that he can make, and reads back as that plan", () => {
    for (const [i, o] of CASES.entries()) for (const s of [3, 11, 29]) {
      const n = night(s + i, o), { book } = storming(n, company(), DATE);
      for (const plan of plansOf(n)) {
        const { p, told } = through(book, actsOf(plan)), c = comesOf(n, plan); expect(planOf(p), JSON.stringify(plan)).toEqual(plan); expect(told).not.toMatch(/undefined|null|\{\w+\}|master's mate's|  /);
        expect(/spikes? (are|were) in|the spikes|spiked/i.test(told.split("\n").slice(-8).join(" ")), told).toBe(c.state === "spiked"); expect(/burst, sir/.test(told)).toBe(c.state === "destroyed"); expect(/left ashore|not come down/.test(told)).toBe(c.missing > 0);
      }
    }
  });
  it("has nothing wrong in it, and no moment that the night cannot come to", () => {
    for (const [i, o] of CASES.entries()) for (let s = 1; s <= 6; s++) expect(faultsOf(storming(night(s * 7 + i, o), company(), DATE, { guarded: s === 5, again: s % 3 }).book, PAINTINGS)).toEqual([]);
  });
  it("tells the cost that the table has, by the man who led, or by another if he cannot", () => {
    let dead = 0, hurt = 0;
    for (let s = 1; s <= 120; s++) {
      const n = night(s, { roused: 0.5 }), c = comesOf(n, PLAN), { told } = through(storming(n, company(), DATE).book, actsOf(PLAN));
      if (c.leader === "killed") { dead++; expect(told).toMatch(/gunner makes the report/); } else expect(told).not.toMatch(/gunner makes/);
      if (c.leader === "wounded") { hurt++; expect(told).toMatch(/hoisted in/); } if (!c.wounded && !c.killed && !c.missing) expect(told).toMatch(/fifty off/);
    }
    expect(hurt).toBeGreaterThan(2); expect(dead).toBeGreaterThan(0);
  });
  it("shows him what may mean one thing or another, and never which", () => {
    // The same words on nights when the soldiers catch them and on nights when they do not; with muskets, on nights when they have carried it and when they have not.
    const by = new Map<string, Set<boolean>>(), p: RaidPlan = { ...PLAN, beach: "far" };
    for (let s = 1; s <= 300; s++) { const n = night(s), sign = signOf(n, p), c = comesOf(n, p); by.set(sign, (by.get(sign) ?? new Set()).add(sign === "muskets" ? c.state === "standing" : sign === "nothing" ? c.went === "lost" : c.chased)); }
    expect([...by.keys()].sort()).toEqual(["lights", "muskets", "nothing", "quiet"]); for (const [w, both] of by) expect(both.size, w).toBe(2);
  });
  it("has its two lanterns side by side on the wall, and shows the wall when there are lights on the lane (the user, 2026-12-30)", () => {
    const told = Array.from({ length: 40 }, (_, s) => JSON.stringify(storming(night(s + 1), company(), DATE).book)).join("");
    expect(told).toContain("side by side"); expect(told).not.toContain("one above the other"); expect(told).not.toContain("battery-road"); expect(told).not.toContain("stern windows");
  });
  it("sends nobody when a corvette is found there, and nobody when he thinks better of it", () => {
    const { book } = storming(night(1), company(), DATE, { guarded: true }), a = through(book, actsOf(PLAN)), b = through(book, ["not-tonight"]);
    expect(a.p.end).toBe("guarded"); expect(planOf(a.p)).toBeNull(); expect(a.told).toMatch(/corvette/); expect(b.p.end).toBe("cancelled"); expect(planOf(b.p)).toBeNull();
  });
  it("is led by whoever is on his legs", () => {
    const w = week((x) => { x.officers = [{ role: "first-lieutenant", fate: "wounded", until: 4 }]; }), n = night(4, { leaders: ["second-lieutenant", "master's-mate"] }), { book } = storming(n, company(w), DATE); expect(faultsOf(book, PAINTINGS)).toEqual([]);
    for (const plan of plansOf(n)) expect(through(book, actsOf(plan)).told).not.toMatch(/Ashby|undefined|, the master's mate[.?]/);
  });
});

/** Every sentence of a book, whoever says it, as it could be heard. */
const sentences = (b: Book): Set<string> => new Set([...Object.values(b.moments).flatMap((m) => [...m.lines.map((l) => l.words), ...(m.says ?? []).map((s) => s.words)]), ...Object.values(b.acts).flatMap((a) => a.answers.map((l) => l.words))]
  .flatMap((w) => w.replace(/["“”]/g, "").split(/(?<=[.?!]) /)).map((s) => s.trim()).filter((s) => s.split(" ").length > 3));
describe("in one week with a vessel cut out, and with another raid", () => {
  const raids = (battery: string, again: number, seeds = [1, 2, 3, 5, 8, 13, 21]) => seeds.reduce((all, s) => { for (const x of sentences(storming(night(s, { battery }), company(), DATE, { again }).book)) all.add(x); return all; }, new Set<string>());
  it("says nothing that the cutting-out has said", () => {
    const boats = new Set<string>(); for (const again of [false, true]) for (const harbour of ["saint-quay", "le-legue"]) for (let s = 1; s <= 12; s++) for (const x of sentences(cuttingOut(nightOf({ kind: "privateer", harbour, day: 3, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0, armed: 0, strength: 1, battery: true }, new Rng(s)), company(), DATE, { again }).book)) boats.add(x);
    for (const battery of BATTERIES) for (const again of [0, 1]) expect([...raids(battery, again)].filter((x) => boats.has(x))).toEqual([]);
  });
  it("settles a second raid in other words than the first, and says less", () => {
    for (const [a, b] of [["brehat", "saint-quay"], ["saint-quay", "roselier"], ["roselier", "la-latte"]] as const) { const one = raids(a, 0), same = [...raids(b, 1)].filter((x) => one.has(x)); expect(same, same.join("\n")).toEqual([]); }
  });
});
