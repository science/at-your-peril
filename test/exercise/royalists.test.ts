/** The royalists of the landing night in the week's raids (docs/design/the-royalists.md, R2 and R3): up to forty-seven of them, the oftener a battery is destroyed; and
 * while there are twenty, nine in ten of those who fall are theirs (the user, 2026-12-28). A week that was never told of any is as it was. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { councilClosed, councilOf, type Council } from "../../src/exercise/council.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { objections, planStands, proposals, settled } from "../../src/exercise/council-plans.ts";
import { counselJudged } from "../../src/exercise/council-regard.ts";
import { begin, faultsOf, frameOf, say, sayingsOf, type Book } from "../../src/exercise/lightbox.ts";
import { goneOf, marinesWords, shareLost } from "../../src/exercise/lost-men.ts";
import { marinesLanded, oursOf, partyOf, royalistsOf, type Royalists } from "../../src/exercise/royalists.ts";
import { ashore, comesOf, hisRaid, lostAshoreBy, plansOf, raidNightOf, SITES, strays, type RaidNight, type RaidPlan } from "../../src/exercise/storming.ts";
import { actsOf, planOf, storming } from "../../src/exercise/storming-words.ts";
import { DISTRICTS, type DistrictId } from "../../src/exercise/week-bay.ts";
import { morningChoices, morningReport, raidNightFor, raidPlayed, reportDay, weekReport } from "../../src/exercise/week-day.ts";
import { createWeek, weekDays, type Choice, type Week } from "../../src/exercise/week.ts";

type Given = Parameters<typeof raidNightOf>[0];
const night = (seed: number, o: Partial<Given> = {}): RaidNight => raidNightOf({ battery: "brehat", day: 2, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0.2, armed: 0, strength: 1, ...o }, new Rng(seed));
const BATTERIES = Object.keys(SITES), PLAN: RaidPlan = { beach: "near", hour: "midnight", stay: "many", work: "burst", then: "wait" };
/** By the first lieutenant's own plan: how often in a hundred it is destroyed, and what a raid costs of ours and of theirs. */
function measured(royalists: number, o: Partial<Given> = {}, N = 1500): { destroyed: number; ours: number; theirs: number; killed: number; wounded: number } {
  let destroyed = 0, ours = 0, theirs = 0, killed = 0, wounded = 0; const all = (f: { killed: number; wounded: number; missing: number }) => goneOf(f) + f.wounded;
  for (let s = 1; s <= N; s++) { const n = night(s, { ...o, royalists }), p = hisRaid(n), c = comesOf(n, p), l = lostAshoreBy(n, p, c, 12); if (c.state === "destroyed") destroyed++; killed += c.killed; wounded += c.wounded; ours += all(oursOf(l)); if (l.royalists) theirs += all(l.royalists); }
  return { destroyed: (100 * destroyed) / N, ours: ours / N, theirs: theirs / N, killed: killed / N, wounded: wounded / N };
}

describe("a party with royalists in it", () => {
  it("has ten of ours and as many as forty-seven of theirs, which is what the boats hold; or more of ours to make up fifty", () => {
    expect(partyOf(0)).toEqual({ ours: 50, theirs: 0, all: 50 }); expect(partyOf(16)).toEqual({ ours: 34, theirs: 16, all: 50 });
    expect(partyOf(44)).toEqual({ ours: 10, theirs: 44, all: 54 }); expect(partyOf(100)).toEqual({ ours: 10, theirs: 47, all: 57 });
  });
  it("destroys a battery the oftener the more there are, up to forty-seven, and no oftener past that", () => {
    for (const battery of BATTERIES) {
      const [none, few, full, all] = [0, 16, 47, 120].map((r) => measured(r, { battery }).destroyed) as [number, number, number, number];
      expect(few).toBeGreaterThan(none); expect(full).toBeGreaterThan(none + 14); expect(all).toBe(full); expect(full).toBeLessThan(90);
    }
  });
  it("costs about five killed and fifteen wounded, whoever is in it", () => {
    for (const r of [0, 16, 47, 120]) {
      const all = BATTERIES.map((battery) => measured(r, { battery })), mean = (k: "killed" | "wounded") => all.reduce((t, x) => t + x[k], 0) / all.length;
      expect(mean("killed"), String(r)).toBeGreaterThan(4.3); expect(mean("killed"), String(r)).toBeLessThan(6); expect(mean("wounded"), String(r)).toBeGreaterThan(13); expect(mean("wounded"), String(r)).toBeLessThan(18);
    }
  });
  it("loses nine of theirs to one of ours while there are twenty of them, then as many of the one as of the other, and ours when they are gone", () => {
    const share = (theirs: number, lost: number) => { let k = 0; const N = 400, rng = new Rng(7); for (let i = 0; i < N; i++) k += goneOf(shareLost({ killed: lost, wounded: 0 }, 12, 70, Array.from({ length: 80 }, () => 1 + Math.floor(rng.next() * 100)), theirs).royalists!); return k / N / lost; };
    expect(share(50, 20)).toBeGreaterThan(0.87); expect(share(50, 20)).toBeLessThan(0.93); expect(share(19, 10)).toBeGreaterThan(0.46); expect(share(19, 10)).toBeLessThan(0.54);
    const gone = shareLost({ killed: 30, wounded: 0 }, 12, 50, Array.from({ length: 60 }, (_, i) => (i * 37) % 100 + 1), 4); expect(gone.royalists!.killed).toBe(4); expect(gone.marines.killed + gone.seamen.killed).toBe(26);
    const m = measured(50); expect(m.theirs / (m.ours + m.theirs)).toBeGreaterThan(0.8);
  });
  it("leaves the lent marines in the ship when it has royalists enough, and takes them as far as ours are wanted to make it up", () => {
    expect([0, 16, 28, 35, 40, 100].map((fit) => marinesLanded(12, partyOf(fit)))).toEqual([12, 12, 12, 5, 0, 0]);
    for (const [came, said] of [[100, /marines stay aboard/], [38, /Two of Sir Edmund's marines go with them/], [16, /Sir Edmund's marines go down in step/]] as const) {
      const c = { ...companyOf(null, createWeek(1)), lent: { marines: 12 } }, all = JSON.stringify(storming(night(3, { royalists: came }), c, DATE, { again: 0 }).book); expect(all, String(came)).toMatch(said); expect(all).not.toMatch(/undefined/);
    }
    for (let s = 1; s <= 60; s++) { const n = night(s, { royalists: 100 }), l = lostAshoreBy(n, PLAN, comesOf(n, PLAN), 12); expect(goneOf(l.marines) + l.marines.wounded).toBe(0); }
  });
  it("does not lose its way, for they are of the country", () => { const p: RaidPlan = { ...PLAN, beach: "far" }; for (let s = 1; s <= 400; s++) expect(strays(night(s, { royalists: 16 }), p)).toBe(false); });
  it("tells theirs apart from the marines and the seamen", () => {
    expect(shareLost({ killed: 2, wounded: 2 }, 12, 70, [1, 95, 1, 50, 90], 50)).toEqual({ marines: { killed: 1, wounded: 0, missing: 0 }, seamen: { killed: 0, wounded: 0, missing: 0 }, royalists: { killed: 1, wounded: 2, missing: 0 } });
    expect(shareLost({ killed: 1, wounded: 0 }, 12, 50, [1])).not.toHaveProperty("royalists");
    expect(marinesWords({ marines: { killed: 1, wounded: 1, missing: 0 }, seamen: { killed: 1, wounded: 0, missing: 0 }, royalists: { killed: 1, wounded: 0, missing: 0 } })).toBe("One of our killed and our man wounded are marines from the flagship.");
  });
  it("a night that was never told of any is the night that there always was, and costs what it did", () => { for (let s = 1; s <= 50; s++) { expect(night(s, { royalists: undefined })).toEqual(night(s)); expect(comesOf(night(s), PLAN).killed).toBeLessThan(5); } });
  it("against a coast that has been warned of her succeeds six times where it did ten, and has twice the killed and wounded", () => {
    for (const r of [0, 50]) {
      const of = (warned: boolean) => BATTERIES.map((battery) => measured(r, { battery, warned })), sum = (xs: ReturnType<typeof measured>[], k: "destroyed" | "killed" | "wounded") => xs.reduce((t, x) => t + x[k], 0), one = of(false), two = of(true);
      expect(sum(two, "destroyed") / sum(one, "destroyed")).toBeGreaterThan(0.54); expect(sum(two, "destroyed") / sum(one, "destroyed")).toBeLessThan(0.66);
      // Not twice for a party of fifty: there are not so many of them to be hit.
      for (const k of ["killed", "wounded"] as const) { expect(sum(two, k) / sum(one, k), k).toBeGreaterThan(r ? 1.8 : 1.5); expect(sum(two, k) / sum(one, k), k).toBeLessThan(2.3); }
    }
  });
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
        expect(end).toEqual(plan); expect(told).not.toMatch(/undefined|null|NaN|\{\w+\}|  |forty of us|all seventy|my fifty|the fifty|seventy names|\b1\d\d\b/); if (royalists === 44) expect(told).not.toMatch(/\bfifty\b(?!-)/i); expect(told).toMatch(/Kergoat/);
        if (theirs.killed + theirs.wounded) expect(told, told).toMatch(/of M\. de Kergoat's, [a-z-]+ (killed|wounded|hurt|missing)|M\. de Kergoat has [a-z-]+ (killed|wounded|hurt|missing)/);
      }
    }
  });
  it("lands no more than forty-seven of them, with ten of ours, however many there are", () => {
    for (const again of [0, 1]) { const all = JSON.stringify(storming(night(3, { royalists: 100 }), company(100), DATE, { again }).book); expect(all).toMatch(/[Tt]en of ours to (?:land|go).*forty-seven of M\. de Kergoat's/); expect(all).not.toMatch(/a hundred of|two lots|two trips|\b(?:fifty|seventy)\b(?!-)/i); }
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
    w.royalists!.fit = 0; expect(raidNightFor(w, raidOf("brehat", "brehat")).royalists).toBe(0);
  });
  it("sends no party on shore when there would be too few left to work the ship, and is told so; a week that was never told of any goes on as it did", () => {
    const w = weekWith(1, 0); w.station = "brehat"; w.killed = 12; w.wounded = 40; const kinds = (x: Week) => new Set(morningChoices(x).map((c) => c.kind));
    expect(kinds(w).has("raid")).toBe(false); expect(kinds(w).has("show")).toBe(true); expect(morningReport(w).join("\n")).toMatch(/not the hands to land a party/); expect(proposals(w, companyOf(null, w)).flatMap((p) => p.aims).some((a) => a.kind === "raid")).toBe(false);
    w.royalists = royalistsOf(50); expect(kinds(w).has("raid")).toBe(true); expect(morningReport(w).join("\n")).not.toMatch(/not the hands/); delete w.royalists; expect(kinds(w).has("raid")).toBe(true);
    const s = weekWith(1, 0); s.station = "brehat"; settled(s, { by: "order", name: "x", aims: [raidOf("brehat", "brehat"), raidOf("saint-quay", "saint-quay")], day: 1 }, []); s.killed = 12; s.wounded = 40; expect(planStands(s)).toMatchObject({ state: "broken", why: "no-hands" });
    for (let k = 1; k <= 60; k++) { const x = weekWith(k, 0, true); while (x.day <= weekDays(x)) { const c = morningChoices(x); reportDay(x, c.find((y) => y.kind === "raid") ?? c[0]!); } expect(x.killed + x.wounded).toBeLessThan(100); }
  });
  it("mends their wounded in the offing, and tells of them apart", () => {
    const w = weekWith(2, 60); Object.assign(w.royalists!, { fit: 48, wounded: 12 }); const { words } = reportDay(w, { kind: "offing" }); expect(w.royalists!.fit).toBeGreaterThan(48); expect(whole(w.royalists!)).toBe(60); expect(words).toMatch(/M\. de Kergoat has \w+ of his own on their feet again/);
  });
  it("destroys Erquy's battery the oftener with many of them, when it is left to chance", () => {
    const broken = (r: number) => { let k = 0; for (let s = 1; s <= 500; s++) { const w = weekWith(s, r); w.station = "erquy"; reportDay(w, raidOf("erquy", "erquy"), undefined, null, 12); if (w.targets.erquy === "destroyed") k++; } return k / 5; };
    expect(broken(47)).toBeGreaterThan(broken(0) + 12); expect(broken(110)).toBe(broken(47));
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
      expect(l.dead).toBe(l.outcome === "beaten-off" || n > 57 * 0.15 ? "left" : "brought");
      if (l.dead === "brought") { brought++; expect(said).toMatch(/over the side/); expect(said).not.toMatch(/undefined|  /); } else { left++; expect(said).not.toMatch(/over the side/); expect(l.words).toMatch(/left where/); }
      reportDay(w, { kind: "offing" }); expect(morningReport(w).join("\n")).not.toMatch(/over the side/);
    }
    expect(brought).toBeGreaterThan(5); expect(left).toBeGreaterThan(5);
  });
  it("is told once by the first lieutenant what they do to his deck, and each morning how many are fit", () => {
    // Nobody brought off: the first morning says so (the week played, finding 7), and no other does.
    const empty = weekWith(1, 0); empty.royalists = { came: 0, fit: 0, wounded: 0, dead: 0, missing: 0, left: 120 };
    expect(morningReport(empty).join("\n")).toMatch(/a hundred and twenty soldiers, and it's empty/); empty.day = 2; expect(morningReport(empty).join("\n")).not.toMatch(/empty/);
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
    const w = weekWith(1, 100, true), said = morningReport(w).join("\n"); expect(said).toMatch(/M\. de Kergoat: That horseman.*went off at a gallop/); expect(DISTRICTS.every((d) => w.attention[d.id] > createWeek(1).attention[d.id])).toBe(true);
    expect(morningReport(weekWith(1, -1, true)).join("\n")).toMatch(/First lieutenant: That horseman/);
    reportDay(w, { kind: "offing" }); expect(morningReport(w).join("\n")).not.toMatch(/horseman/);
    const down = (alarmed: boolean) => { let k = 0; for (let s = 1; s <= 400; s++) for (const [b, d] of [["erquy", "erquy"], ["brehat", "brehat"]] as const) { const x = weekWith(s, 120, alarmed); x.station = d; reportDay(x, raidOf(b, d)); if (x.targets[b] === "destroyed") k++; } return k; };
    expect(down(true) / down(false)).toBeGreaterThan(0.48); expect(down(true) / down(false)).toBeLessThan(0.7);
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
    let his = 0; mornings(110, (w) => { for (const p of plans(w)) if (p.aims.some((a) => JSON.stringify(a) === JSON.stringify(LATTE))) { expect(w.royalists!.fit).toBeGreaterThanOrEqual(47); if (p.by === "royalist") his++; } }); expect(his).toBeGreaterThan(8);
    mornings(16, (w, what) => { for (const p of plans(w)) expect(p.aims, what).not.toContainEqual(LATTE); if (w.day === 1 && w.seed < 4) expect(says(w), what).toMatch(/M\. de Kergoat/); });
  });
  it("hears from the first lieutenant how many there are, once, and otherwise by the number", () => {
    const said = [16, 44, 110].map((n) => { const w = weekWith(1, n), one = frameOf(begin(held(w).book)).lines.map((l) => l.words).join("\n"); councilClosed(w, held(w), say(begin(held(w).book), sayingsOf(begin(held(w).book)).length)); return one; });
    expect(said[0]).toMatch(/[Ss]ixteen/); expect(said[1]).toMatch(/only ten of ours/); expect(said[2]).toMatch(/anywhere on this chart/); expect(said[2]).toMatch(/launch, the cutter and the jolly boat/); expect(new Set(said).size).toBe(3);
  });
  it("still proposes raids on a coast that has been warned, and somebody speaks against each", () => {
    for (const came of [0, 110]) { let raids = 0; mornings(came, (w, what) => {
      const company = companyOf(null, w); expect(plans(w).length, what).toBeGreaterThan(1); raids += plans(w).filter((p) => p.aims.some((a) => a.kind === "raid")).length;
      const o = objections(w, company, raidOf("brehat", "brehat"), "captain"); expect(o.some((y) => y.why === "awake"), what).toBe(true);
    }, true, 6); expect(raids).toBeGreaterThan(6); }
  });
  it("counts their wounded with ours for the surgeon", () => {
    const w = weekWith(1, 60); Object.assign(w.royalists!, { fit: 55, wounded: 5 }); w.day = 2; expect(companyOf(null, w).sitters.some((s) => s.seat === "surgeon")).toBe(true); expect(says(w)).toMatch(/Five on my list/); expect(plans(w).some((p) => p.by === "surgeon")).toBe(true);
  });
  it("judges a plan of his without a regard to write it in", () => {
    const w = weekWith(1, 110), c = newCareer("James Darrow"); settled(w, { by: "royalist", name: "M. de Kergoat", aims: [LATTE], day: 1 }, []); raidPlayed(w, LATTE, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 });
    expect(() => counselJudged(c, w)).not.toThrow(); expect(JSON.stringify(c)).not.toMatch(/Kergoat|royalist/); expect(w.counsel![0]!.came).toBe("right");
  });
});
