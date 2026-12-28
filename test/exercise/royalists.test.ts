/** The royalists of the landing night in the week's raids (docs/design/the-royalists.md, R2 and R3): the more of them there are, the oftener a battery is destroyed and the fewer of our own fall; and a week that has none is as it was. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { councilClosed, councilOf, type Council } from "../../src/exercise/council.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { objections, proposals, settled } from "../../src/exercise/council-plans.ts";
import { counselJudged } from "../../src/exercise/council-regard.ts";
import { begin, faultsOf, frameOf, say, sayingsOf, type Book } from "../../src/exercise/lightbox.ts";
import { goneOf, marinesWords, shareLost } from "../../src/exercise/lost-men.ts";
import { oursOf, partyOf, royalistsOf, type Royalists } from "../../src/exercise/royalists.ts";
import { ashore, comesOf, hisRaid, lostAshoreBy, plansOf, raidNightOf, SITES, strays, type RaidNight, type RaidPlan } from "../../src/exercise/storming.ts";
import { actsOf, planOf, storming } from "../../src/exercise/storming-words.ts";
import { DISTRICTS, type DistrictId } from "../../src/exercise/week-bay.ts";
import { morningChoices, morningReport, raidNightFor, raidPlayed, reportDay, weekReport } from "../../src/exercise/week-day.ts";
import { createWeek, weekDays, type Choice, type Week } from "../../src/exercise/week.ts";

type Given = Parameters<typeof raidNightOf>[0];
const night = (seed: number, o: Partial<Given> = {}): RaidNight => raidNightOf({ battery: "brehat", day: 2, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0.2, armed: 0, strength: 1, ...o }, new Rng(seed));
const BATTERIES = Object.keys(SITES), PLAN: RaidPlan = { beach: "near", hour: "midnight", stay: "many", work: "burst", then: "wait" };
/** By the first lieutenant's own plan: how often in a hundred it is destroyed, and what a raid costs of ours and of theirs. */
function measured(royalists: number, o: Partial<Given> = {}, N = 1500): { destroyed: number; ours: number; theirs: number } {
  let destroyed = 0, ours = 0, theirs = 0; const all = (f: { killed: number; wounded: number; missing: number }) => goneOf(f) + f.wounded;
  for (let s = 1; s <= N; s++) { const n = night(s, { ...o, royalists }), p = hisRaid(n), c = comesOf(n, p), l = lostAshoreBy(n, p, c, 12); if (c.state === "destroyed") destroyed++; ours += all(oursOf(l)); if (l.royalists) theirs += all(l.royalists); }
  return { destroyed: (100 * destroyed) / N, ours: ours / N, theirs: theirs / N };
}

describe("a party with royalists in it", () => {
  it("has twenty of ours and all of theirs, or more of ours to make up fifty", () => {
    expect(partyOf(0)).toEqual({ ours: 50, theirs: 0, all: 50, over: 0 }); expect(partyOf(16)).toEqual({ ours: 34, theirs: 16, all: 50, over: 0 });
    expect(partyOf(44)).toMatchObject({ ours: 20, all: 64 }); expect(partyOf(100)).toEqual({ ours: 20, theirs: 100, all: 120, over: 3.5 });
  });
  it("destroys a battery the oftener, and loses the fewer of ours, the more of them there are", () => {
    for (const battery of BATTERIES) {
      const [none, few, some, many, all] = [0, 16, 50, 90, 120].map((r) => measured(r, { battery })) as [ReturnType<typeof measured>, ReturnType<typeof measured>, ReturnType<typeof measured>, ReturnType<typeof measured>, ReturnType<typeof measured>];
      expect(some.destroyed).toBeGreaterThan(none.destroyed); expect(many.destroyed).toBeGreaterThan(some.destroyed + 5); expect(all.destroyed).toBeGreaterThan(many.destroyed); expect(all.destroyed).toBeLessThan(85);
      expect(few.ours).toBeLessThan(none.ours); expect(some.ours).toBeLessThan(few.ours - 0.8); expect(many.ours).toBeLessThan(some.ours); expect(none.theirs).toBe(0); expect(many.theirs).toBeGreaterThan(some.theirs);
    }
  });
  it("does not lose its way, for they are of the country", () => { const p: RaidPlan = { ...PLAN, beach: "far" }; for (let s = 1; s <= 400; s++) expect(strays(night(s, { royalists: 16 }), p)).toBe(false); });
  it("is the likelier to be heard for its size, and when it is more than the boats can take at once they must go twice", () => {
    const seen = (r: number) => { let k = 0; for (let s = 1; s <= 1000; s++) if (comesOf(night(s, { royalists: r }), PLAN).seen) k++; return k; };
    expect(seen(16)).toBe(seen(0)); expect(seen(100)).toBeGreaterThan(seen(44)); expect(seen(44)).toBeGreaterThan(seen(0));
    expect(ashore(night(1, { royalists: 50 }), "near")).toBe(ashore(night(1), "near")); expect(ashore(night(1, { royalists: 51 }), "near")).toBeGreaterThan(ashore(night(1), "near") + 0.4);
  });
  it("shares its losses by who is there, theirs told apart from the marines and the seamen", () => {
    expect(shareLost({ killed: 2, wounded: 2 }, 12, 120, [1, 50, 100, 17], 100)).toEqual({ marines: { killed: 1, wounded: 0, missing: 0 }, seamen: { killed: 0, wounded: 0, missing: 0 }, royalists: { killed: 1, wounded: 2, missing: 0 } });
    expect(shareLost({ killed: 1, wounded: 0 }, 12, 50, [1])).not.toHaveProperty("royalists");
    expect(marinesWords({ marines: { killed: 1, wounded: 1, missing: 0 }, seamen: { killed: 1, wounded: 0, missing: 0 }, royalists: { killed: 1, wounded: 0, missing: 0 } })).toBe("One of our killed and our man wounded are marines from the flagship.");
  });
  it("is, with nobody in it, the night that there always was", () => { for (let s = 1; s <= 50; s++) expect(night(s, { royalists: 0 })).toEqual(night(s)); });
  it("can do next to nothing against a coast that has been warned of her", () => { for (const battery of BATTERIES) for (const r of [0, 120]) expect(measured(r, { battery, roused: 0.875, armed: 3, warned: true }, 600).destroyed).toBeLessThan(12); });
});

const PAINTINGS = new Set(readdirSync("tools/scene/public/stills").map((f) => f.replace(/\.webp$/, ""))), DATE = "Thursday 1 December";
const through = (book: Book, acts: readonly string[]): { end: RaidPlan | null; told: string } => {
  let p = begin(book), told = "";
  for (let i = 0; i < 20; i++) { const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words)].join("\n") + "\n"; if (f.end) return { end: planOf(p), told }; const k = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, k < 0 ? 1 : k + 1); }
  throw new Error("it does not end");
};
describe("the scene of a raid with royalists in it", () => {
  const week = (came: number) => { const w = createWeek(1); w.royalists = royalistsOf(came); return w; }, company = (came: number) => companyOf(null, week(came));
  it("comes to what the table says, by every plan, and tells ours and theirs apart", () => {
    for (const [i, battery] of BATTERIES.entries()) for (const royalists of [16, 44, 100]) for (const again of [0, 1]) {
      const n = night(i * 7 + royalists, { battery, royalists, roused: 0.4 }), { book } = storming(n, company(royalists), DATE, { again }); expect(faultsOf(book, PAINTINGS)).toEqual([]);
      for (const plan of plansOf(n)) {
        const { end, told } = through(book, actsOf(plan)), l = lostAshoreBy(n, plan, comesOf(n, plan), 0), theirs = l.royalists ?? { killed: 0, wounded: 0, missing: 0 };
        expect(end).toEqual(plan); expect(told).not.toMatch(/undefined|null|NaN|\{\w+\}|  |forty of us|all seventy|my fifty|the fifty|\b1\d\d\b/); if (royalists > 30) expect(told).not.toMatch(/\bfifty\b(?!-)/i); expect(told).toMatch(/Kergoat/);
        if (theirs.killed + theirs.wounded) expect(told, told).toMatch(/of M\. de Kergoat's, (one|two|three|four|five|six|seven|eight)|M\. de Kergoat has (one|two|three|four|five|six|seven|eight)/);
      }
    }
  });
  it("says that they must go in two lots when there are too many for the boats, and not otherwise", () => {
    const all = (r: number, again: number) => JSON.stringify(storming(night(3, { royalists: r }), company(r), DATE, { again }).book);
    for (const again of [0, 1]) { expect(all(100, again)).toMatch(/two lots|two trips/i); expect(all(44, again)).not.toMatch(/two lots|two trips/i); }
  });
  it("says a second raid in other words than the first", () => {
    const said = (battery: string, again: number) => { const all = new Set<string>(); for (const s of [1, 2, 3, 5, 8, 13]) { const { book: b } = storming(night(s, { battery, royalists: 90, roused: 0.4 }), company(90), DATE, { again });
      for (const w of [...Object.values(b.moments).flatMap((m) => [...m.lines.map((l) => l.words), ...(m.says ?? []).map((x) => x.words)]), ...Object.values(b.acts).flatMap((a) => a.answers.map((l) => l.words))]) for (const x of w.replace(/["“”]/g, "").split(/(?<=[.?!]) /)) if (x.trim().split(" ").length > 3) all.add(x.trim()); } return all; };
    const one = said("brehat", 0), same = [...said("saint-quay", 1)].filter((x) => one.has(x)); expect(same, same.join("\n")).toEqual([]);
  });
});

const whole = (r: Royalists) => r.fit + r.wounded + r.dead + r.missing, raidOf = (battery: string, district: DistrictId): Extract<Choice, { kind: "raid" }> => ({ kind: "raid", district, battery });
/** A week with so many aboard, on a day that boats can land. */
const weekWith = (seed: number, came: number, alarmed = false, left?: number): Week => { const w = createWeek(seed, 29, { ...(came >= 0 ? { royalists: royalistsOf(came, left) } : {}), alarmed }); w.weather = w.weather.map(() => ({ from: 260, force: 3 })); return w; };
describe("the week with royalists aboard", () => {
  it("has none by default, and says nothing of them", () => {
    const w = createWeek(4); expect(w).not.toHaveProperty("royalists"); expect(w).not.toHaveProperty("alarmed"); expect(createWeek(4, 29, {})).toEqual(w); expect(morningReport(w).join(" ")).not.toMatch(/Kergoat|soldiers asleep/);
  });
  it("takes them on the raids left to chance, and the losses off them; and ours are counted apart", () => {
    let theirs = 0, dead = 0;
    for (let s = 1; s <= 60; s++) for (const [battery, d] of [["brehat", "brehat"], ["erquy", "erquy"]] as const) {
      const w = weekWith(s, 90), before = w.killed; w.station = d; const { words } = reportDay(w, raidOf(battery, d), undefined, null, 12), r = w.royalists!, l = w.log[0]!;
      expect(whole(r)).toBe(90); expect(words).not.toMatch(/undefined|NaN|  /);
      if (l.lost) { const o = oursOf(l.lost); expect(w.killed - before).toBe(goneOf(o)); expect(w.wounded).toBe(o.wounded); expect(r.dead).toBe(l.lost.royalists!.killed); expect(r.wounded).toBe(l.lost.royalists!.wounded); }
      if (90 - r.fit) { theirs++; expect(words, words).toMatch(/M\. de Kergoat/); } dead += r.dead;
    }
    expect(theirs).toBeGreaterThan(60); expect(dead).toBeGreaterThan(5);
  });
  it("has fewer of them for the next raid, and none left when they are all gone", () => {
    const w = weekWith(3, 60); w.royalists!.fit = 25; w.royalists!.wounded = 35; expect(raidNightFor(w, raidOf("brehat", "brehat")).royalists).toBe(25);
    w.royalists!.fit = 0; expect(raidNightFor(w, raidOf("brehat", "brehat"))).not.toHaveProperty("royalists");
  });
  it("mends their wounded in the offing, and tells of them apart", () => {
    const w = weekWith(2, 60); Object.assign(w.royalists!, { fit: 48, wounded: 12 }); const { words } = reportDay(w, { kind: "offing" }); expect(w.royalists!.fit).toBeGreaterThan(48); expect(whole(w.royalists!)).toBe(60); expect(words).toMatch(/M\. de Kergoat has \w+ of his own on their feet again/);
  });
  it("destroys Erquy's battery the oftener with many of them, when it is left to chance", () => {
    const broken = (r: number) => { let k = 0; for (let s = 1; s <= 500; s++) { const w = weekWith(s, r); w.station = "erquy"; reportDay(w, raidOf("erquy", "erquy"), undefined, null, 12); if (w.targets.erquy === "destroyed") k++; } return k / 5; };
    expect(broken(110)).toBeGreaterThan(broken(-1) + 8);
  });
  it("takes them off a raid that was played, whose count has them in it", () => {
    const w = weekWith(1, 60); raidPlayed(w, raidOf("erquy", "erquy"), { ended: "back", state: "destroyed", killed: 3, wounded: 5, missing: 1, lost: { officers: [], marines: { killed: 1, wounded: 0, taken: 0 }, seamen: { killed: 0, wounded: 1, taken: 0 }, royalists: { killed: 2, wounded: 4, taken: 1 } } });
    expect(w).toMatchObject({ killed: 1, wounded: 1, royalists: { came: 60, fit: 53, wounded: 4, dead: 2, missing: 1 } }); expect(w.log[0]!.lost).toMatchObject({ royalists: { killed: 2, wounded: 4, missing: 1 } });
    expect(w.log[0]!.words).toMatch(/Of our own people, one killed and one wounded, sir; of M\. de Kergoat's, two killed, four wounded and one missing\. The dead were brought off\./); expect(w.log[0]!.dead).toBe("brought");
    expect(morningReport(w)[0]).toMatch(/one of your own people and two of M\. de Kergoat's/);
  });
  it("buries the dead at sea the next morning, and leaves them if the party was beaten or lost too many; once", () => {
    let brought = 0, left = 0;
    for (let s = 1; s <= 200; s++) {
      const w = weekWith(s, 90); w.station = "brehat"; reportDay(w, raidOf("brehat", "brehat")); const l = w.log[0]!, said = morningReport(w).join("\n"), n = l.lost ? oursOf(l.lost).killed + l.lost.royalists!.killed : 0;
      if (!n) { expect(l.dead).toBeUndefined(); expect(said).not.toMatch(/over the side/); continue; }
      if (l.outcome === "beaten-off") expect(l.dead).toBe("left"); else expect(l.dead).toBe("brought");
      if (l.dead === "brought") { brought++; expect(said).toMatch(/over the side/); expect(said).not.toMatch(/undefined|  /); } else { left++; expect(said).not.toMatch(/over the side/); expect(l.words).toMatch(/left where/); }
      reportDay(w, { kind: "offing" }); expect(morningReport(w).join("\n")).not.toMatch(/over the side/);
    }
    expect(brought).toBeGreaterThan(5); expect(left).toBeGreaterThan(5);
  });
  it("is told once by the first lieutenant what they do to his deck, and each morning how many are fit", () => {
    for (const [came, said] of [[100, /a hundred of M\. de Kergoat's soldiers asleep/], [40, /forty of M\. de Kergoat's/], [16, /Sixteen of M\. de Kergoat's/]] as const) {
      const w = weekWith(1, came), one = morningReport(w).join("\n"); expect(one).toMatch(said); expect(one).toMatch(/I'll manage it/);
      reportDay(w, { kind: "offing" }); const two = morningReport(w).join("\n"); expect(two).not.toMatch(/manage it/); expect(two).toMatch(/M\. de Kergoat has [a-z- ]+ fit to land\./);
    }
  });
  it("hears on one morning, and no other, what became of those who were left", () => {
    for (const [came, left] of [[100, 20], [119, 1], [0, 120]] as const) {
      const w = weekWith(1, came, false, left), said: string[] = []; while (w.day <= weekDays(w)) { if (morningReport(w).some((x) => /left on the beach/.test(x))) said.push(String(w.day)); reportDay(w, { kind: "offing" }); }
      expect(said).toEqual(["4"]);
    }
    const all = weekWith(1, 120); all.day = 4; expect(morningReport(all).join(" ")).not.toMatch(/left on the beach/);
  });
  it("ends with them going home to Jersey, and nothing of them where there were none", () => {
    const end = (w: Week) => { while (w.day <= weekDays(w)) reportDay(w, { kind: "offing" }); return weekReport(w).join("\n"); }, w = weekWith(1, 60); Object.assign(w.royalists!, { fit: 50, dead: 10 });
    expect(end(w)).toMatch(/fifty of his people aboard out of sixty.*Jersey with the four/s); expect(end(weekWith(1, -1))).not.toMatch(/Kergoat|Jersey/);
  });
  it("is told by its captain's guest that a coast which has seen her on the sand will not be surprised", () => {
    const w = weekWith(1, 100, true), said = morningReport(w).join("\n"); expect(said).toMatch(/M\. de Kergoat: That horseman.*went off at a gallop/); expect(DISTRICTS.every((d) => w.attention[d.id] > 0.8)).toBe(true);
    expect(morningReport(weekWith(1, -1, true)).join("\n")).toMatch(/First lieutenant: That horseman/); expect(raidNightFor(w, raidOf("brehat", "brehat")).quiet).toBeLessThan(10);
    reportDay(w, { kind: "offing" }); expect(morningReport(w).join("\n")).not.toMatch(/horseman/);
    let k = 0; for (let s = 1; s <= 300; s++) for (const [b, d] of [["erquy", "erquy"], ["brehat", "brehat"]] as const) { const x = weekWith(s, 120, true); x.day = 5; x.station = d; for (const e of DISTRICTS) x.attention[e.id] = 0.25; reportDay(x, raidOf(b, d)); if (x.targets[b] === "destroyed") k++; }
    expect(k / 6).toBeLessThan(10);
  });
});

describe("the officers' council with royalists aboard", () => {
  const PICTURES = new Set(Object.keys((JSON.parse(readFileSync("tools/scene/cards.json", "utf8")) as { pictures: Record<string, unknown> }).pictures)), LATTE = raidOf("la-latte", "frehel");
  const held = (w: Week): Council => councilOf(w, companyOf(null, w)), says = (w: Week) => JSON.stringify(held(w)), plans = (w: Week) => proposals(w, companyOf(null, w));
  const mornings = (came: number, f: (w: Week, what: string) => void, alarmed = false, seeds = 12) => { for (let s = 1; s <= seeds; s++) { const w = createWeek(s, 29, { ...(came >= 0 ? { royalists: royalistsOf(came) } : {}), alarmed }); while (w.day <= weekDays(w)) { f(w, `seed ${s}, day ${w.day}`); const cs = morningChoices(w); reportDay(w, cs[(s * 5 + w.day * 3) % cs.length]!); } } };
  it("has nothing wrong in it, on any morning, with many of them or few or none left", () => {
    for (const [came, alarmed] of [[1, false], [45, true], [110, false], [0, false]] as const) mornings(came, (w, what) => { const { book } = held(w), all = JSON.stringify(book); expect(faultsOf(book, PICTURES), what).toEqual([]); expect(all, what).not.toMatch(/undefined|null|NaN|\{\w+\}|  /); }, alarmed, 2);
  }, 120_000);
  it("has M. de Kergoat at the table, who proposes Fort-la-Latte when he has many, and nobody does when he has few", () => {
    let his = 0; mornings(110, (w) => { for (const p of plans(w)) if (p.aims.some((a) => JSON.stringify(a) === JSON.stringify(LATTE))) { expect(w.royalists!.fit).toBeGreaterThanOrEqual(60); if (p.by === "royalist") his++; } }); expect(his).toBeGreaterThan(8);
    mornings(16, (w, what) => { for (const p of plans(w)) expect(p.aims, what).not.toContainEqual(LATTE); if (w.day === 1 && w.seed < 4) expect(says(w), what).toMatch(/M\. de Kergoat/); });
  });
  it("hears from the first lieutenant how many there are, once, and otherwise by the number", () => {
    const said = [16, 44, 110].map((n) => { const w = weekWith(1, n), one = frameOf(begin(held(w).book)).lines.map((l) => l.words).join("\n"); councilClosed(w, held(w), say(begin(held(w).book), sayingsOf(begin(held(w).book)).length)); return one; });
    expect(said[0]).toMatch(/[Ss]ixteen/); expect(said[1]).toMatch(/twenty of ours/); expect(said[2]).toMatch(/anywhere on this chart/); expect(new Set(said).size).toBe(3);
  });
  it("proposes no raid on a coast that has been warned, and speaks against one", () => {
    for (const came of [-1, 110]) mornings(came, (w, what) => {
      const company = companyOf(null, w); for (const p of plans(w)) expect(p.aims.some((a) => a.kind === "raid"), what).toBe(false); expect(plans(w).length, what).toBeGreaterThan(1);
      const o = objections(w, company, raidOf("brehat", "brehat"), "captain"); expect(o.some((y) => y.why === "awake"), what).toBe(true);
    }, true, 6);
  });
  it("counts their wounded with ours for the surgeon", () => {
    const w = weekWith(1, 60); Object.assign(w.royalists!, { fit: 55, wounded: 5 }); w.day = 2; expect(companyOf(null, w).sitters.some((s) => s.seat === "surgeon")).toBe(true); expect(says(w)).toMatch(/Five on my list/); expect(plans(w).some((p) => p.by === "surgeon")).toBe(true);
  });
  it("judges a plan of his without a regard to write it in", () => {
    const w = weekWith(1, 110), c = newCareer("James Darrow"); settled(w, { by: "royalist", name: "M. de Kergoat", aims: [LATTE], day: 1 }, []); raidPlayed(w, LATTE, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 });
    expect(() => counselJudged(c, w)).not.toThrow(); expect(JSON.stringify(c)).not.toMatch(/Kergoat|royalist/); expect(w.counsel![0]!.came).toBe("right");
  });
});
