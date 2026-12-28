/** The royalists of the landing night in the week's raids (docs/design/the-royalists.md, R2 and R3): the more of them there are, the oftener a battery is destroyed and the fewer of our own fall; and a week that has none is as it was. */
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { begin, faultsOf, frameOf, say, sayingsOf, type Book } from "../../src/exercise/lightbox.ts";
import { goneOf, marinesWords, shareLost } from "../../src/exercise/lost-men.ts";
import { oursOf, partyOf, royalistsOf } from "../../src/exercise/royalists.ts";
import { ashore, comesOf, hisRaid, lostAshoreBy, plansOf, raidNightOf, SITES, strays, type RaidNight, type RaidPlan } from "../../src/exercise/storming.ts";
import { actsOf, planOf, storming } from "../../src/exercise/storming-words.ts";
import { createWeek } from "../../src/exercise/week.ts";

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
