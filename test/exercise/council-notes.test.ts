/** What the officers told him in council, kept as notes beside each place on the chart (docs/design/the-council.md, "The notes"; T309). */
import { readFileSync } from "node:fs";
import { REASONS } from "../../src/exercise/council-words.ts";
import { describe, expect, it } from "vitest";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { isColour, notesOf, type Notes } from "../../src/exercise/council-notes.ts";
import { recoverNotes } from "../../src/exercise/council-recover.ts";
import { councilClosed, councilOf, type Council } from "../../src/exercise/council.ts";
import { begin, frameOf, play, say, sayingsOf, type Play } from "../../src/exercise/lightbox.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import type { DistrictId } from "../../src/exercise/week-bay.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { carryOn, sendIn } from "../../src/exercise/week-carry.ts";
import { morningChoices, raidPlayed, reportDay } from "../../src/exercise/week-day.ts";
import { eightOn } from "../../src/exercise/week-hours.ts";
import { createWeek, weekDays, type Week } from "../../src/exercise/week.ts";

const week = (seed: number, came = 60): Week => createWeek(seed, 28, { hours: true, gorey: true, royalists: royalistsOf(came) });
const company = (w: Week) => companyOf(null, w);
interface Held { w: Week; k: Council; p: Play; told: string[] }
/** A council in which he says these things, by what each does, and lets them go; `told`, everything that was heard at it. */
function held(w: Week, ...acts: string[]): Held {
  const k = councilOf(w, company(w)), told: string[] = []; let p = begin(k.book);
  const hear = () => { const f = frameOf(p); told.push(...(f.answer ? [f.answer.words] : []), ...f.lines.map((l) => l.words)); }; hear();
  for (const a of acts) { const i = sayingsOf(p).findIndex((s) => s.act === a); expect(i, `${a} is not among ${sayingsOf(p).map((s) => s.act).join(", ")}`).toBeGreaterThanOrEqual(0); p = say(p, i + 1); hear(); }
  expect(p.end).toBeTruthy(); councilClosed(w, k, p); return { w, k, p, told };
}
const all = (n: Notes) => [...n.general, ...Object.values(n.places).flat().flatMap((g) => g!.said)], words = (n: Notes) => JSON.stringify(n);
const at = (w: Week, d: DistrictId) => (notesOf(w).places[d] ?? []).flatMap((g) => g.said.map((s) => `${g.title}: ${s.by}: ${s.words}`)).join("\n");

describe("the notes of a council", () => {
  it("keep what was said of a place he asked about, under the man who said it, and what each thing bears on", () => {
    const { w } = held(week(3), "ask-brehat", "leave"), it = at(w, "brehat");
    expect(it).toMatch(/The landing and the hours: Mr Penhallow: .*Rocks for a league round it/);
  });
  it("and nothing of a man who was not asked, or of a place that nobody spoke of", () => {
    const { w, k, p } = held(week(3), "ask-brehat", "leave"), spoke = k.book.moments["at-brehat"]!.says!.filter((s) => s.act.startsWith("brehat-")).map((s) => s.act);
    expect(spoke.length).toBeGreaterThan(0);
    for (const act of spoke) for (const n of k.notes[`said ${act}`] ?? []) expect(words(notesOf(w)), act).not.toContain(n.words);
    for (const d of ["saint-brieuc", "erquy", "frehel"] as const) expect(at(w, d), d).toBe("");
    expect(p.passed).not.toContain("plans"); expect(words(notesOf(w))).not.toMatch(/Would /);
  });
  it("keep each plan at the place it is for, with its hours, and each objection to it with the man who made it", () => {
    for (const seed of [1, 2, 3, 5, 8]) {
      const { w } = held(week(seed), "advise", "against", "leave"), put = w.put!.plans;
      for (const { plan, against } of put) {
        const a = plan.aims[0]!, where = "district" in a ? at(w, a.district) : notesOf(w).general.map((s) => `${s.by}: ${s.words}`).join("\n");
        expect(where, `${seed} ${plan.name}`).toMatch(new RegExp(`${plan.name}: .*Would `)); if (against) expect(where, `${seed} against ${plan.name}`).toContain(against.name);
      }
    }
  });
  it("are short: none is as long as what was said, and none is speech", () => {
    for (const seed of [1, 4, 7]) { const { w, told } = held(week(seed), "ask-brehat", "bay", "ask-erquy", "bay", "ask-frehel", "advise", "against", "leave"), ns = all(notesOf(w)); expect(ns.length).toBeGreaterThan(8); expect(words(notesOf(w)).length).toBeLessThan(told.join(" ").length);
      for (const s of ns) { expect(s.words, s.words).not.toMatch(/"|undefined|\{|\bsir\b|Captain|  /); expect(s.words, s.words).toMatch(/^[A-ZÀ-Ý].*\.$/); } }
  });
});

describe("everything of use that is said is noted, and nothing else", () => {
  /** Mornings of every sort, by hours and by days, each gone through whichever way the dice fall. */
  it("on any morning, whoever is asked", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 24; seed++) {
      const w = seed % 3 ? week(seed, [0, 10, 60, 120][seed % 4]!) : createWeek(seed); if (seed % 7 === 0 && w.hours) w.alarmed = true; let d = seed;
      for (let n = 0; n < 4 && w.day <= weekDays(w); n++) {
        const k = councilOf(w, company(w)); let p = begin(k.book); const before = (w.council?.notes ?? []).length;
        for (let i = 0; !p.end; i++) { const s = sayingsOf(p); d = (d * 31 + 17) % 1009; p = say(p, i > 25 ? s.findIndex((y) => y.act === "leave" || y.act.startsWith("take") || y.act === "advise") + 1 || 1 : (d % s.length) + 1); if (i > 200) throw new Error("it does not end"); }
        const been = new Set([...p.passed, ...p.said.map((s) => `said ${s.act}`)]), heard = Object.entries(k.notes).filter(([where]) => been.has(where)).flatMap(([, ns]) => ns), un = Object.entries(k.notes).filter(([where]) => !been.has(where)).flatMap(([, ns]) => ns);
        for (const [where, ids] of Object.entries(k.uses)) for (const id of ids) { const key = id.replace(/#\d+$/, ""); if (isColour(id)) continue; seen.add(key); expect((k.notes[where] ?? []).some((y) => id.startsWith(y.from)), `seed ${seed}: ${id} in ${where} is noted nowhere`).toBe(true); }
        councilClosed(w, k, p); const kept = w.council!.notes!; expect(kept.length).toBeGreaterThanOrEqual(before > 0 ? 1 : 0);
        for (const y of heard) expect(kept.some((z) => z.id === y.id && z.by === heard.filter((h) => h.id === y.id).at(-1)!.by), y.id).toBe(true);
        for (const y of un) if (!heard.some((h) => h.id === y.id)) expect(kept.some((z) => z.id === y.id && z.day === w.day && z.words === y.words), `${y.id} was not said`).toBe(false);
        const cs = morningChoices(w); if (!w.hours) reportDay(w, cs[(seed * 5 + n * 3) % cs.length]!); else { w.day++; w.hours.at = eightOn(w.day); delete w.hours.here; }
      }
    }
    for (const key of ["ground-brehat", "lieutenant-frehel", "orders-saint-cast", "pilot-erquy", "theirs-many", "theirs-few", "warned"]) expect([...seen], key).toContain(key);
  }, 120_000);
  it("but what she has seen for herself, and the fisherman's word, and the jetty, stand on the chart already, and are not written twice", () => {
    const { w, told } = held(week(3), "leave"); expect(told.join(" ")).toContain("Le Portrieux"); expect(words(notesOf(w))).not.toContain("Le Portrieux");
    expect(weekChart(w).places.find((p) => p.id === "saint-quay")!.known.map((f) => f.words).join(" ")).toContain("Le Portrieux");
  });
});

it("the reasons given for a plan are looked for in words that are still said", () => {
  const said = readFileSync("src/exercise/council-words.ts", "utf8").split("\n").filter((l) => !/^ {2}\[\/.*\/, "/.test(l)).join("\n");
  // Two are of one line that is put together as it is said.
  const joined = ["the most part", "about half"].map((w) => `${w} of them back`).join("\n"); expect(said).toContain('"the most part" : "about half"} of them back');
  expect(REASONS.filter(([re]) => !re.test(said) && !re.test(joined)).map(([re]) => String(re))).toEqual([]);
});

describe("over the mornings of the week", () => {
  const next = (w: Week) => { w.day++; w.hours!.at = eightOn(w.day); delete w.hours!.here; w.station = "offing"; };
  it("a later council adds to what was told at the earlier, with the day of each", () => {
    const { w } = held(week(3), "ask-brehat", "leave"); next(w); held(w, "ask-frehel", "leave");
    expect(at(w, "brehat")).toContain("Rocks for a league"); expect(at(w, "frehel")).toContain("deep water to the foot of it");
    const when = (d: DistrictId) => notesOf(w).places[d]!.flatMap((g) => g.said).map((s) => s.when); expect(notesOf(w).places.brehat!.flatMap((g) => g.said).find((s) => s.words.includes("Rocks for a league"))!.when).toBe("Tuesday"); expect(when("frehel").every((d) => d === undefined)).toBe(true);
  });
  it("a later word on the same matter takes the place of the earlier, and a passing thing goes when it has passed", () => {
    const { w } = held(week(3), "advise", "leave"), ids = () => w.council!.notes!.map((n) => n.id), a = w.put!.plans[0]!.plan.aims[0]!; if (a.kind !== "raid") throw new Error();
    expect(at(w, a.district)).toContain("the boats in at"); w.hours!.at += 1; expect(at(w, a.district)).not.toContain("the boats in at"); expect(at(w, a.district)).toContain("Would go in");
    next(w); held(w, "advise", "leave"); expect(new Set(ids()).size).toBe(ids().length); expect(at(w, a.district)).toContain("the boats in at");
  });
  it("the hours of a plan are rubbed out of the week once she has moved, with the plans as they were laid off, and all else that was told him stays (T313)", () => {
    for (const seed of [1, 3, 5]) {
      const { w } = held(week(seed), "ask-brehat", "advise", "against", "leave"), was = structuredClone(w.council!.notes!), stays = was.filter((n) => n.only !== "hour"); expect(was.some((n) => n.id.startsWith("hours-of-"))).toBe(true); expect(stays.length).toBeGreaterThan(4);
      const sent = structuredClone(w); w.hours!.legs = []; carryOn(w, () => undefined); expect(w.council!.notes, "she has not stirred").toEqual(was); expect(w.put).toBeTruthy();
      w.hours!.legs = [{ kind: "sail", to: "saint-quay" }]; carryOn(w, () => undefined); expect(w.hours!.at).toBeGreaterThan(8); expect(w.council!.notes).toEqual(stays); expect(w.put).toBeUndefined();
      // And when it is a party that has taken the time, and not the ship.
      sendIn(sent, () => { sent.log.push({ day: 1, at: 8, until: 12, choice: { kind: "show", district: "brehat" }, how: "reported", outcome: "seen", words: "We were seen." } as never); sent.hours!.owes = 12; }); expect(sent.council!.notes).toEqual(stays);
    }
  });
  it("is done with a battery when there is nothing left of it", () => {
    const { w } = held(week(3), "advise", "against", "leave"), raid = w.put!.plans.map((y) => y.plan.aims[0]!).find((a) => a.kind === "raid")!; if (raid.kind !== "raid") throw new Error();
    expect(at(w, raid.district)).toContain("Would go in"); raidPlayed(w, raid, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 }); expect(at(w, raid.district)).not.toContain("Would go in against");
  });
  it("and all of it is kept when the week is written down and read again", () => { const { w } = held(week(5), "ask-brehat", "advise", "against", "leave"); expect(notesOf(JSON.parse(JSON.stringify(w)) as Week)).toEqual(notesOf(w)); });
});

describe("a week saved before there were notes", () => {
  const without = (w: Week): Week => { const c = structuredClone(w); delete c.council?.notes; return c; };
  it("has them worked out again, from the seed and from what he asked", () => {
    for (const seed of [1, 3, 30978]) { const { w } = held(week(seed), "ask-brehat", "bay", "ask-saint-quay", "advise", "against", "leave"), old = without(w); expect(all(notesOf(old))).toEqual([]); recoverNotes(old, company); expect(notesOf(old), `seed ${seed}`).toEqual(notesOf(w)); }
  });
  it("and after she has moved, what holds still; of what he did not ask, nothing", () => {
    const { w } = held(week(3), "ask-brehat", "leave"), old = without(w); old.hours!.at += 20; old.day++; old.station = "brehat"; delete old.hours!.here; recoverNotes(old, company);
    expect(at(old, "brehat")).toContain("Rocks for a league"); expect(at(old, "frehel")).toBe("");
  });
  it("of several councils, what was said of the ground and the places", () => {
    const { w } = held(week(3), "ask-brehat", "leave"); w.day++; w.hours!.at = eightOn(w.day); delete w.hours!.here; held(w, "ask-frehel", "leave"); const old = without(w); recoverNotes(old, company);
    expect(at(old, "brehat")).toContain("Rocks for a league"); expect(at(old, "frehel")).toContain("deep water to the foot of it"); expect(at(old, "saint-cast")).toBe("");
  });
  it("is otherwise let alone: no council held, nothing written in it", () => { const w = week(3), was = JSON.stringify(w); recoverNotes(w, company); expect(JSON.stringify(w)).toBe(was); });
});

it("asked in the middle of it whether she will be back in time, the master's answer is noted too", () => {
  const w = week(3), k = councilOf(w, company(w)); let p = play(begin(k.book), [{ words: "Shall we be back in time?", act: "home" }]); p = say(p, sayingsOf(p).findIndex((s) => s.act === "leave") + 1); councilClosed(w, k, p);
  expect(notesOf(w).general.map((s) => `${s.by}: ${s.words}`).join("\n")).toMatch(/Mr Penhallow: .*back to the cove/);
});
