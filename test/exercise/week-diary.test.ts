/**
 * Mission 2's week as a second newcomer found it, playing blind (2026-12-26; docs/design/the-council.md, "A second player's diary"): his own order is what is done, whatever else; nothing contradicts itself; and somebody says whether
 * she will be back at the cove in time.
 */
import { describe, expect, it } from "vitest";
import { weekLine, type WeekFlow } from "../../src/cli/week-flow.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { place } from "../../src/coast/places.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { councilOf } from "../../src/exercise/council.ts";
import { objections, planStands, settled, type Plan } from "../../src/exercise/council-plans.ts";
import { cuttingOut } from "../../src/exercise/cutting-words.ts";
import { begin, frameOf, say } from "../../src/exercise/lightbox.ts";
import { storming } from "../../src/exercise/storming-words.ts";
import { weekDone } from "../../src/exercise/service.ts";
import { homeward, morningChoices, nightFor, raidNightFor, reportDay, tooLate, weekReport, type Choice } from "../../src/exercise/week-day.ts";
import { DISTRICTS, type Station } from "../../src/exercise/week-bay.ts";
import { createWeek, weekDays, type Week } from "../../src/exercise/week.ts";

const BINIC: Choice = { kind: "look", district: "saint-quay", harbour: "binic" }, QUAY: Choice = { kind: "look", district: "saint-quay", harbour: "saint-quay" }, BREHAT: Extract<Choice, { kind: "raid" }> = { kind: "raid", district: "brehat", battery: "brehat" };
const week = (o: { from?: number; force?: number; station?: Station; day?: number } = {}): Week => { const w = createWeek(1); w.weather = w.weather.map(() => ({ from: o.from ?? 270, force: o.force ?? 4 })); w.temptations = []; w.station = o.station ?? "saint-quay"; if (o.day) w.day = o.day; delete w.corvette; return w; };
const career = (w: Week): Career => ({ ...newCareer("James Darrow"), path: ["a-particular-service"], service: { part: "week", landed: "landed", week: w, pilot: "smuggler" } });
const flat = (ls: string[]) => ls.join(" ").replace(/\s+/g, " ");
/** He says at the council that he has something else in mind, and then a line of the printed ones that answers this. */
function orders(f: WeekFlow, wants: RegExp): string {
  const say = (re: RegExp) => { const n = frameOf(f.sitting!.play).says.findIndex((s) => re.test(s.words)) + 1; if (!n) throw new Error(`nothing like ${re} among: ${frameOf(f.sitting!.play).says.map((s) => s.words).join(" | ")}`); return flat(weekLine(f, String(n)).lines); };
  weekLine(f, "council"); say(/What would you have me do/); say(/something else in mind/); const answered = say(wants); return answered + say(/I have heard you, and we'll/);
}

describe("the captain's own order at the council", () => {
  it("is what is settled, though the harbour was looked into the day before; and he is told of that first", () => {
    const f: WeekFlow = { week: week() }; reportDay(f.week, BINIC);
    const said = orders(f, /look into Binic/);
    expect(said).toMatch(/Settled: look into Binic\./); expect(said).not.toMatch(/Settled: lie in the offing/);
    expect(said).toMatch(/Binic yesterday/);
    weekLine(f, "go"); expect(f.week.log.at(-1)!.choice).toEqual(BINIC);
  });
  it("is what is settled whatever is on the list and whatever the weather, and never another man's plan", () => {
    for (let seed = 1; seed <= 12; seed++) for (const [from, force] of [[270, 4], [0, 5], [270, 6], [90, 2]] as const) {
      const f: WeekFlow = { week: createWeek(seed) }; f.week.weather = f.week.weather.map(() => ({ from, force }));
      for (let d = 0; d < seed % 4; d++) { const cs = morningChoices(f.week); reportDay(f.week, cs[(seed * 7 + d) % cs.length]!); }
      const co = companyOf(null, f.week), k = councilOf(f.week, co);
      for (const [id, p] of Object.entries(k.plans)) if (id.startsWith("own-")) {
        const w = structuredClone(f.week); settled(w, p.plan, []);
        expect(planStands(w)!.today, `seed ${seed}, ${from}/${force}: ${JSON.stringify(p.plan.aims)}`).toEqual(p.plan.aims[0]);
      }
    }
  });
  it("may be given by the words that are printed, or by the name of the place, with nobody to read it; and nothing is settled by what is not there", () => {
    const f: WeekFlow = { week: week() }; reportDay(f.week, BINIC); weekLine(f, "council"); weekLine(f, "what would you have me do"); expect(frameOf(f.sitting!.play).says.some((s) => /something else in mind/.test(s.words))).toBe(true);
    weekLine(f, "I have something else in mind."); const list = frameOf(f.sitting!.play).says.map((s) => s.words); expect(list.some((s) => /Binic/.test(s))).toBe(true);
    expect(flat(weekLine(f, "we'll go to Gibraltar").lines)).toMatch(/Choose 1 to/); expect(f.week.plan).toBeUndefined();
    const at = f.sitting!.play.at; weekLine(f, "Binic"); expect(f.sitting!.play.at).not.toBe(at); expect(f.sitting!.play.at).toMatch(/^own-/);
    weekLine(f, "i have heard you, and that is what we’ll do"); expect(f.week.plan!.aims).toEqual([BINIC]);
  });
});

describe("what is offered and said at the council", () => {
  it("never offers one day's work under two numbers", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const w = createWeek(seed), co = companyOf(null, w); settled(w, { by: "order", name: "Mr Ashby", aims: [BREHAT, { kind: "raid", district: "saint-quay", battery: "saint-quay" }], day: 1 } as Plan, []);
      w.log.push({ day: 1, choice: { kind: "offing" }, how: "reported", outcome: "quiet", words: "" } as never); w.day = 2; w.weather[1] = { from: 270, force: 4 }; w.station = "saint-quay";
      for (const m of Object.values(councilOf(w, co).book.moments)) { const places = (m.says ?? []).map((s) => /(?:raid|go in against|against) (the battery at \S+)/.exec(s.words)?.[1]).filter(Boolean); expect(new Set(places).size, `seed ${seed}: ${(m.says ?? []).map((s) => s.words).join(" | ")}`).toBe(places.length); }
    }
  });
  it("speaks of landing, and not of looking in, against a raid; and of the harbour, and not the district, against a look", () => {
    const w = week({ station: "brehat" }), co = companyOf(null, w); expect(objections(w, co, BREHAT, "order").some((o) => o.why === "shoal-water")).toBe(true);
    let raids = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const x = createWeek(seed), k = councilOf(x, companyOf(null, x)), said = JSON.stringify(k.book), aims = Object.values(k.plans).map((p) => p.plan.aims[0]!);
      for (const m of said.matchAll(/To see into ([^,]+?) I must/g)) expect(aims.filter((a) => a.kind === "look").map((a) => place((a as { harbour: string }).harbour).name), `${seed}`).toContain(m[1]);
      if (/little crosses/.test(said)) raids++;
    }
    expect(raids).toBeGreaterThan(0);
  });
  it("gives each harbour its own day, and does not say that there was nothing off a place where there was", () => {
    const w = week(); reportDay(w, QUAY); reportDay(w, { kind: "offing" }); w.station = "saint-quay"; w.patrols["saint-quay"] = ["chasse-maree", "lugger", "gun-brig"]; reportDay(w, BINIC);
    const told = JSON.stringify(councilOf(w, companyOf(null, w)).book);
    expect(told).toMatch(/Saint-Quay on Wednesday/); expect(told).toMatch(/Binic on Friday/); expect(told).not.toMatch(/Saint-Quay and Binic on/); expect(told).not.toMatch(/nothing there but fishing boats\. We found/);
  });
  it("does not say one thing against the captain's plan on two mornings", () => {
    const w = week({ day: 4 }), heard = new Map<string, number>();
    while (w.day <= weekDays(w)) {
      const f: WeekFlow = { week: w }, day = w.day; orders(f, /raid|go in against/i);
      for (const l of f.sat!.made!.acts[`own-${f.sat!.said.length ? 1 : 1}`]!.answers) { expect(heard.get(l.words), l.words).toBeUndefined(); heard.set(l.words, day); }
      w.wounded = 0; reportDay(w, { kind: "offing" }); w.station = "saint-quay";
    }
  });
});

describe("a harbour looked into", () => {
  it("with craft coming out of it to look at her, does not say that there was nothing armed; and they do not run in under guns that were blown up", () => {
    const w = week(); w.patrols["saint-quay"] = ["chasse-maree", "lugger", "gun-brig"]; w.targets["saint-quay"] = "destroyed";
    const { words } = reportDay(w, BINIC); expect(words).not.toMatch(/nothing armed/); expect(words).toMatch(/a chasse-marée, a lugger and a gun-brig/i); expect(words).not.toMatch(/under the guns/);
    const v = week(); v.patrols["saint-quay"] = ["lugger"]; expect(reportDay(v, BINIC).words).toMatch(/under the guns/);
  });
  it("on a lee shore, says how she got off again; and says whether what the pilot spoke of was there", () => {
    const w = week({ from: 0, force: 5, station: "saint-brieuc" }), r = reportDay(w, QUAY, undefined, { kind: "privateer", harbour: "saint-quay", district: "saint-quay" });
    expect(r.words).toMatch(/The wind blew straight onto the land.*got off/); expect(r.words).toMatch(/Renouf's privateer lugger was not there/);
    expect(reportDay(week(), QUAY).words).not.toMatch(/straight onto the land|Renouf/);
  });
});

describe("getting back to the cove", () => {
  const LAST = 6;
  it("is reckoned by the week's own hours: from a night's work at Bréhat in a light easterly she cannot be there, and from a day's she can", () => {
    const w = week({ from: 100, force: 2, station: "brehat", day: LAST });
    expect(homeward(w, "brehat", 26)).toMatchObject({ late: true }); expect(homeward(w, "brehat", 16.5)).toMatchObject({ late: false }); expect(homeward(week({ day: LAST }), "erquy", 30).late).toBe(false);
  });
  it("is spoken of by the master at the council, and again when the raid is chosen", () => {
    const w = week({ from: 100, force: 2, station: "brehat", day: LAST }), co = companyOf(null, w);
    expect(objections(w, co, BREHAT, "captain")[0]).toMatchObject({ why: "back-in-time", sitter: { seat: "master" } });
    expect(objections(week({ day: LAST }), co, { kind: "raid", district: "frehel", battery: "la-latte" }, "captain").some((o) => o.why === "back-in-time")).toBe(false);
    const f: WeekFlow = { week: w }; expect(flat(weekLine(f, "raid brehat").lines)).toMatch(/Master: .*back to the cove.*tomorrow/);
  });
  it("late, costs her the night of the 6th, and is told; in time, the passage is told", () => {
    const w = week({ from: 100, force: 2, station: "brehat", day: LAST }); reportDay(w, BREHAT, { raid: raidNightFor(w, BREHAT), plan: { beach: "near", hour: "late", stay: "few", work: "spike", then: "wait" } }); const late = weekDone(career(w));
    expect(late.service).toMatchObject({ part: "pickup", pickupNight: 7 }); expect(late.service!.evening).toMatch(/^Master: .*Bréhat.*The night of the 6th/);
    const v = week({ from: 100, force: 2, station: "brehat", day: LAST }); reportDay(v, { kind: "show", district: "brehat" }); const there = weekDone(career(v));
    expect(there.service!.pickupNight).toBeUndefined(); expect(there.service!.evening).toMatch(/^Master: .*hours.*Bréhat/);
    const near = week({ station: "erquy", day: LAST }); reportDay(near, { kind: "show", district: "erquy" }); expect(weekDone(career(near)).service!.evening).toBeUndefined();
  });
  it("is thought of by the first lieutenant, who goes in early on the last night if that will serve", () => {
    const w = week({ from: 100, force: 3, station: "brehat", day: LAST }), late = homeward(w, "brehat", 30).late; expect(late).toBe(true);
    reportDay(w, BREHAT); expect(["early", "midnight"]).toContain(w.log.at(-1)!.raid!.plan.hour);
  });
});

describe("the week's end", () => {
  it("says who saw the cliffs above the cove, if she was not there to see them", () => {
    const from = (station: Station, c: Choice) => { const w = week({ station, day: 6 }); reportDay(w, c); return weekReport(w).at(-1)!; };
    expect(from("brehat", { kind: "show", district: "brehat" })).not.toMatch(/we saw/); expect(from("erquy", { kind: "show", district: "erquy" })).not.toMatch(/We stopped|We've met/); expect(DISTRICTS).toHaveLength(6);
  });
});

describe("a night with the boats, on the last night", () => {
  it("is told by the master to be too long a passage from the cove, for the hours that are; and no line is written that nobody would hear", () => {
    const w = week({ from: 100, force: 2, station: "brehat", day: 6 }), co = companyOf(null, w), home = tooLate(w, "brehat")!; expect(home.late).toEqual(["midnight", "late", "middle", "morning"]);
    w.temptations = [{ id: "her", kind: "privateer", district: "brehat", harbour: "brehat", known: 1, state: "there" }];
    const books = [storming(raidNightFor(w, BREHAT), co, "tonight", { home }).book, cuttingOut(nightFor(w, { kind: "take", district: "brehat", temptation: "her" }), co, "tonight", { home }).book];
    for (const b of books) {
      // Only the first answer that fits is said: whatever stands after one that always fits is lost.
      for (const [id, a] of Object.entries(b.acts)) a.answers.slice(0, -1).forEach((l) => expect(l.when, `${b.id} ${id}: ${l.words}`).toBeDefined());
      const hears = (k: number) => { let p = begin(b); const told: string[] = []; for (const n of [1, k, 1]) { p = say(p, n); const f = frameOf(p); told.push(...(f.answer ? [f.answer.words] : []), ...f.lines.map((l) => l.words)); } return told.join(" "); };
      expect(hears(3)).toMatch(/nineteen and a half hours/); expect(hears(1)).not.toMatch(/nineteen/);
    }
    expect(tooLate(week({ from: 100, force: 2, station: "brehat", day: 5 }), "brehat")).toBeUndefined();
  });
});
