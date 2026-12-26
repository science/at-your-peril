/**
 * What each man at the captain's table knows (docs/design/the-council.md, C2; T227): read from the week and the career, each fact with who has
 * it, where it came from and when; some of them false, as the state has them; and nothing that the French alone know.
 */
import { describe, expect, it } from "vitest";
import { companyOf, councilFacts, pilotsWord, type CouncilFact } from "../../src/exercise/council-facts.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { followedBy } from "../../src/exercise/following.ts";
import { DISTRICTS } from "../../src/exercise/week-bay.ts";
import { morningChoices, raidPlayed, reportDay } from "../../src/exercise/week-day.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";

function westerly(seed = 1, temptations: Week["temptations"] = []): Week {
  const w = createWeek(seed); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); w.temptations = temptations; return w;
}
const PRIVATEER = { id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "there" } as const;
const career = (o: Partial<Career> = {}): Career => ({ ...newCareer("James Darrow"), service: { pilot: "smuggler" }, ...o });
const known = (w: Week, c: Career | null = career()) => councilFacts(w, companyOf(c, w));
const of = (fs: CouncilFact[], id: string, about?: string) => fs.filter((f) => f.id === id && (!about || f.about === about));

describe("who sits at the table", () => {
  const seats = (c: Career | null, w = westerly()) => companyOf(c, w).sitters.map((s) => `${s.seat}: ${s.name}`);
  it("the two lieutenants and the master; the surgeon when he has wounded; the pilot if he was shipped", () => {
    expect(seats(career())).toEqual(["order: Mr Ashby", "french: Mr Lisle", "master: Mr Penhallow", "pilot: Renouf"]);
    const w = westerly(); w.wounded = 2;
    expect(seats(career({ service: { pilot: "master" } }), w)).toEqual(["order: Mr Ashby", "french: Mr Lisle", "master: Mr Penhallow", "surgeon: Mr Rennie"]);
  });
  it("with no career, the Pelican's people as they were at first, and the pilot with them", () => { expect(seats(null)).toHaveLength(4); });
  it("goes by the man and not his post: Mr Lisle moved up still knows the French, and the stranger the orders", () => {
    const up = companyOf(followedBy(career(), "up"), westerly()), over = companyOf(followedBy(career(), "over"), westerly());
    expect(up.sitters[0]).toMatchObject({ seat: "order", name: "Mr Sayle", role: "second-lieutenant" });
    expect(up.sitters[1]).toMatchObject({ seat: "french", name: "Mr Lisle", role: "first-lieutenant" });
    expect(over.sitters[0]).toMatchObject({ seat: "order", name: "Mr Sayle", role: "first-lieutenant" });
  });
  it("a man killed, taken or on the surgeon's list has an empty place, and comes back when he is mended", () => {
    const w = westerly(); w.officers = [{ role: "first-lieutenant", fate: "wounded", until: 3 }];
    expect(companyOf(career(), w)).toMatchObject({ away: [{ name: "Mr Ashby", fate: "wounded" }] });
    expect(seats(career(), w)).not.toContain("order: Mr Ashby");
    w.day = 3; expect(seats(career(), w)).toContain("order: Mr Ashby");
    const c = career(); c.people.find((p) => p.role === "second-lieutenant")!.fate = "taken";
    expect(companyOf(c, westerly()).away).toEqual([expect.objectContaining({ name: "Mr Lisle", fate: "taken" })]);
  });
});

describe("what each man knows", () => {
  it("the master: the hours to each place, and what wind would serve where she cannot go, and what could be begun tonight", () => {
    const w = westerly(); w.station = "saint-cast"; w.weather[0] = { from: 270, force: 6 };
    const fs = known(w);
    expect(of(fs, "passage")).toHaveLength(6);
    expect(of(fs, "passage", "brehat")[0]).toMatchObject({ by: "master", from: "reckoning", reach: false, beating: true, words: expect.stringMatching(/eleven and a half hours/) });
    expect(of(fs, "wants", "brehat")[0]).toMatchObject({ by: "master", what: expect.stringMatching(/south|north/) });
    expect(of(fs, "tonight", "brehat")[0]).toMatchObject({ by: "master" });
    expect(of(fs, "no-landing")).toHaveLength(1);
    expect(of(known(westerly()), "wants")).toEqual([]);
  });
  it("in too light a wind he wants more of it, and not another quarter", () => {
    const w = westerly(); w.station = "saint-cast"; w.weather[0] = { from: 90, force: 2 };
    expect(of(known(w), "wants", "brehat")[0]!.what).toBe("more wind");
  });
  it("the first lieutenant: the days, what the orders say, what was broken and what it cost", () => {
    const w = westerly();
    raidPlayed(w, { kind: "raid", district: "brehat", battery: "brehat" }, { ended: "back", state: "destroyed", killed: 1, wounded: 2, missing: 0 });
    const fs = known(w);
    expect(of(fs, "days")[0]).toMatchObject({ by: "order", from: "orders", n: 5 });
    expect(of(fs, "broken", "brehat")[0]).toMatchObject({ by: "order", from: "seen", day: 1, date: "Wednesday 30 November" });
    expect(of(fs, "men")[0]).toMatchObject({ killed: 1, n: 2 });
    expect(of(fs, "from-the-cove", "brehat")[0]).toMatchObject({ far: true }); expect(of(fs, "from-the-cove", "frehel")[0]).toMatchObject({ far: false });
  });
  it("the second lieutenant: what was seen in the harbours, and what the fisherman said, each with its day", () => {
    const w = westerly(1, [{ ...PRIVATEER }]);
    reportDay(w, { kind: "look", district: "saint-quay", harbour: "saint-quay" }); reportDay(w, { kind: "look", district: "saint-quay", harbour: "binic" });
    w.known.push({ day: 2, how: "fisherman", about: "brehat", text: "x" });
    const fs = known(w);
    expect(of(fs, "lies")[0]).toMatchObject({ by: "french", about: "saint-quay", harbour: "saint-quay", from: "seen", day: 1 });
    expect(of(fs, "quiet")[0]).toMatchObject({ harbour: "binic", day: 2 });
    expect(of(fs, "soldiers", "brehat")[0]).toMatchObject({ by: "french", from: "fisherman", day: 2, date: "Thursday 1 December" });
    expect(of(fs, "unseen").map((f) => f.harbour)).not.toContain("binic");
  });
  it("with him away, somebody else has what the ship has seen; and nobody has the pilot's knowledge but the pilot", () => {
    const w = westerly(1, [{ ...PRIVATEER }]); reportDay(w, { kind: "look", district: "saint-quay", harbour: "saint-quay" });
    w.officers = [{ role: "second-lieutenant", fate: "taken" }];
    expect(of(known(w), "lies")[0]!.by).toBe("order");
    expect(known(w, career({ service: { pilot: "master" } })).some((f) => f.from === "pilot" || f.by === "pilot")).toBe(false);
  });
  it("every fact has its source, and those that were learned have their day", () => {
    for (let s = 1; s <= 12; s++) {
      const w = createWeek(s);
      for (let d = 0; d < 5; d++) {
        for (const f of known(w)) { expect(f.from).toBeTruthy(); expect(f.words).toBeTruthy(); if (f.from === "seen" || f.from === "fisherman") expect(f.day, f.id).toBeGreaterThan(0); expect(JSON.stringify(f)).not.toMatch(/undefined|false":/); }
        const looks = morningChoices(w).filter((c) => c.kind === "look"); reportDay(w, looks[(s + d) % Math.max(1, looks.length)] ?? { kind: "offing" });
      }
    }
  });
});

describe("the pilot's word", () => {
  const words = Array.from({ length: 300 }, (_, i) => ({ w: createWeek(i + 1), told: pilotsWord(createWeek(i + 1)) }));
  it("is of a vessel in a harbour; most often she is there, and sometimes not, and the week can say which", () => {
    const told = words.filter((x) => x.told), wrong = told.filter((x) => x.told!.false);
    expect(told.length).toBeGreaterThan(200); expect(wrong.length / told.length).toBeGreaterThan(0.1); expect(wrong.length / told.length).toBeLessThan(0.45);
    for (const { w, told: t } of told) expect(w.temptations.some((x) => x.harbour === t!.harbour && x.kind === t!.kind), `seed ${w.seed}`).toBe(!t!.false);
  });
  it("is never of a vessel under a corvette's guard, and is known for false by looking in", () => {
    for (const { w, told } of words.filter((x) => x.told?.false)) { expect(["privateer", "gun-boat"]).toContain(told!.kind); expect(w.temptations.some((t) => t.harbour === told!.harbour)).toBe(false); }
  });
  it("is the same on every morning, until the harbour has been looked into", () => {
    const { w, told } = words.find((x) => x.told)!, c = career();
    expect(of(councilFacts(w, companyOf(c, w)), "told")[0]).toMatchObject({ by: "pilot", from: "pilot", harbour: told!.harbour });
    w.log.push({ day: 1, choice: { kind: "look", district: told!.district, harbour: told!.harbour }, how: "reported", outcome: "looked", words: "" });
    expect(of(councilFacts(w, companyOf(c, w)), "told")).toEqual([]);
  });
});

describe("what nobody at the table knows", () => {
  it("the French attention, their craft, the warships, tomorrow's weather, and, but for the pilot's word, what lies unseen", () => {
    const c = career({ service: { pilot: "master" } });
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = createWeek(seed);
      for (let day = 1; day <= 5; day++) {
        const o = structuredClone(w); o.seed += 1000; o.corvette = { from: 1, searching: "erquy" }; o.frigate = { from: 1 };
        for (const d of DISTRICTS) { o.attention[d.id] = 1 - o.attention[d.id]; o.patrols[d.id] = ["gun-brig"]; }
        o.temptations = o.temptations.filter((t) => t.known !== undefined); for (let d = o.day; d < o.weather.length; d++) o.weather[d] = { from: 0, force: 6, blow: true };
        for (const k of o.known) delete k.false;
        expect(councilFacts(o, companyOf(c, o)), `seed ${seed}, day ${day}`).toEqual(councilFacts(w, companyOf(c, w)));
        const looks = morningChoices(w).filter((x) => x.kind === "look"); reportDay(w, looks[(seed + day) % Math.max(1, looks.length)] ?? { kind: "offing" });
      }
    }
  });
});
