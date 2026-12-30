/**
 * The officers' council as a scene (docs/design/the-council.md, C3; T227): a book made each morning from the week and the career, sound whichever way it is gone through; what is said
 * in it is true of the morning, is not said twice, and never points at what is false; and what was settled is kept in the week.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { councilClosed, councilOf, type Council } from "../../src/exercise/council.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { planStands } from "../../src/exercise/council-plans.ts";
import { councilTrial } from "../../src/exercise/council-trials.ts";
import { place } from "../../src/coast/places.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { followedBy } from "../../src/exercise/following.ts";
import { begin, faultsOf, frameOf, hear, ownOf, say, sayingsOf, type Play } from "../../src/exercise/lightbox.ts";
import { morningChoices, raidPlayed, reportDay } from "../../src/exercise/week-day.ts";
import { districtOf } from "../../src/exercise/week-bay.ts";
import { createWeek, weekDays, type Week } from "../../src/exercise/week.ts";

const PICTURES = new Set(Object.keys((JSON.parse(readFileSync("tools/scene/cards.json", "utf8")) as { pictures: Record<string, unknown> }).pictures));
const career = (pilot: "smuggler" | "master" = "smuggler"): Career => ({ ...newCareer("James Darrow"), service: { pilot } });
const held = (w: Week, c: Career | null = career()): Council => councilOf(w, companyOf(c, w));
/** Everything told, from a play's beginning to where it stands, a paragraph at a time. */
function gone(c: Council, how: (p: Play) => number): { p: Play; told: string[] } {
  let p = begin(c.book); const told = frameOf(p).lines.map((l) => l.words);
  for (let i = 0; !p.end; i++) { if (i > 60) throw new Error("it does not end"); p = say(p, how(p)); const f = frameOf(p); told.push(...(f.answer ? [f.answer.words] : []), ...f.lines.map((l) => l.words)); }
  return { p, told };
}
const nth = (p: Play, re: RegExp) => sayingsOf(p).findIndex((s) => re.test(s.words)) + 1;
/** Two places asked of, one man asked besides, the plans, what is against the others, and the first of them taken. */
const usual = (p: Play): number => { const n = p.passed.filter((m) => /^at-/.test(m)).length; return (n === 0 || n === 3 ? nth(p, /^What of /) : n === 1 || n === 4 ? nth(p, /^(And you|What do you say)/) || nth(p, /elsewhere/) : 0) || (p.at.startsWith("at-") ? nth(p, /What would you have me do/) : 0) || nth(p, /What would you have me do/) || nth(p, /to be said against/) || nth(p, /^We'll do as/) || 1; };
const words = (ls: string[]) => ls.join(" ").split(/\s+/).length;
/** A morning of a week, whatever was done on the days before it. */
function mornings(seeds: number, f: (w: Week, c: Career, what: string) => void): void {
  for (let s = 1; s <= seeds; s++) {
    const w = createWeek(s), c = career(s % 2 ? "smuggler" : "master");
    while (w.day <= weekDays(w)) { f(w, c, `seed ${s}, day ${w.day}`); const cs = morningChoices(w); reportDay(w, cs[(s * 5 + w.day * 3) % cs.length]!); }
  }
}

describe("the book of a morning", () => {
  it("has nothing wrong in it, on any morning", () => { mornings(5, (w, c, what) => expect(faultsOf(held(w, c).book, PICTURES), what).toEqual([])); }, 120_000);
  it("nor with a man away, the wounded, a plan that stands or is off, a new man at the table, or no career", () => {
    const w = createWeek(1); raidPlayed(w, { kind: "raid", district: "brehat", battery: "brehat" }, { ended: "back", state: "standing", killed: 1, wounded: 4, missing: 0 });
    w.plan = { by: "order", name: "Mr Ashby", aims: [{ kind: "raid", district: "brehat", battery: "brehat" }], day: 1 };
    for (const c of [career(), career("master"), followedBy(career(), "up"), followedBy(career(), "over"), null]) expect(faultsOf(held(w, c).book, PICTURES)).toEqual([]);
    w.officers = [{ role: "first-lieutenant", fate: "taken" }, { role: "second-lieutenant", fate: "killed" }]; expect(faultsOf(held(w).book, PICTURES)).toEqual([]);
  });
  it("is one that may be kept and sent to a page, and is the same made twice", () => { const w = createWeek(3), b = held(w).book; expect(JSON.parse(JSON.stringify(b))).toEqual(b); expect(held(w).book).toEqual(b); });
  it("says nothing unfinished, and names nobody who is not there", () => {
    mornings(8, (w, c, what) => { const all = JSON.stringify(held(w, c)); expect(all, what).not.toMatch(/undefined|null|NaN|\{\w+\}|  /); if (c.service!.pilot === "master") expect(all, what).not.toMatch(/Renouf/); if (!w.wounded) expect(all, what).not.toMatch(/Rennie/); });
  });
  it("may be left from anywhere, with nothing settled", () => {
    mornings(3, (w, c) => { const k = held(w, c); let p = begin(k.book); for (const go of [/What of/, /elsewhere/, /What would you/, /That will do/]) { const all = Array.from({ length: sayingsOf(p).length }, (_, i) => say(p, i + 1)); expect(all.length).toBeGreaterThan(1); expect(nth(p, /That will do/), p.at).toBeGreaterThan(0); p = say(p, nth(p, go) || nth(p, /That will do/)); if (p.end) break; } expect(p.end).toBe("nothing"); });
  });
  it("takes two to four minutes to go through in the usual way, and a minute to begin", () => {
    mornings(6, (w, c, what) => { const k = held(w, c), n = words(gone(k, usual).told), first = words(frameOf(begin(k.book)).lines.map((l) => l.words)); expect(n, what).toBeGreaterThan(260); expect(n, what).toBeLessThan(860); expect(first, what).toBeLessThan(330); });
  });
});

describe("what is said in it", () => {
  it("a man asked what is wrong with his plan never says that the captain has heard it, when he may not have", () => {
    mornings(6, (w, c, what) => expect(JSON.stringify(held(w, c).book), what).not.toMatch(/You have heard the worst of it/));
  });
  it("the officer killed leading the raid is told of by his empty stool, and is not written out besides as the man who did not come back", () => {
    for (let s = 1; s <= 6; s++) {
      const w = createWeek(s), fell = (n: number) => { raidPlayed(w, { kind: "raid", district: "erquy", battery: "erquy" }, { ended: "back", state: "spiked", killed: n, wounded: 0, missing: 0, lost: { officers: n > 1 ? [] : [{ role: "first-lieutenant", fate: "killed" }], marines: { killed: 0, wounded: 0, taken: 0 }, seamen: { killed: n > 1 ? n : 0, wounded: 0, taken: 0 } } }); return frameOf(begin(held(w).book)).lines.map((l) => l.words).join(" "); };
      const said = fell(1); expect(said).toMatch(/stool/); expect(said, `seed ${s}`).not.toMatch(/did not come back|One man\b|one man off the books/);
    }
  });
  it("the men lost on more days than one are not all said to be lost at the last place (T242, P7: forty of them at Erquy, and one more hurt at Saint-Brieuc)", () => {
    const raid = (district: "erquy" | "brehat", w: Week, killed: number) => raidPlayed(w, { kind: "raid", district, battery: district }, { ended: "back", state: "standing", killed, wounded: 1, missing: 0 });
    for (let s = 1; s <= 6; s++) {
      const w = createWeek(s); raid("erquy", w, 40); expect(w.day).toBe(2);
      expect(frameOf(begin(held(w).book)).lines.map((l) => l.words).join(" ")).toMatch(/[Ff]orty/);
      raid("brehat", w, 0); const told = frameOf(begin(held(w).book)).lines.map((l) => l.words).filter((l) => /[Ff]orty/.test(l)).join(" ");
      expect(told).toMatch(/[Ff]orty/); expect(told).not.toMatch(/Bréhat|Erquy/);
    }
  });
  it("is not said again on another morning of the week", () => {
    for (let s = 1; s <= 8; s++) {
      const w = createWeek(s), c = career(), said = new Map<string, number>();
      while (w.day <= weekDays(w)) {
        const k = held(w, c), { p, told } = gone(k, usual);
        for (const t of new Set(told.flatMap((l) => l.split(/(?<=[.!?]["”]?) /)))) if (t.split(" ").length > 7) { expect(said.get(t), `seed ${s}, day ${w.day}: ${t}`).toBeUndefined(); said.set(t, w.day); }
        councilClosed(w, k, p); reportDay(w, planStands(w)?.today ?? { kind: "offing" });
      }
    }
  });
  it("nor is half of it: no turn of ten words together comes at two breakfasts", () => {
    for (let s = 1; s <= 8; s++) {
      const w = createWeek(s), c = career(), said = new Map<string, string>();
      while (w.day <= weekDays(w)) {
        const k = held(w, c), { p, told } = gone(k, usual), now = new Set<string>();
        for (const l of told) { const ws = l.toLowerCase().replace(/[^a-z\u00c0-\u024f' ]/g, "").split(/\s+/); for (let i = 0; i + 10 <= ws.length; i++) now.add(ws.slice(i, i + 10).join(" ")); }
        for (const t of now) { expect(said.get(t), `seed ${s}, day ${w.day}: ${t}`).toBeUndefined(); }
        for (const t of now) said.set(t, `${w.day}`);
        councilClosed(w, k, p); reportDay(w, planStands(w)?.today ?? { kind: "offing" });
      }
    }
  });
  it("does not point out what is false: the same is said, though it be true", () => {
    mornings(6, (w, c, what) => { if (!w.known.some((k) => k.false)) return; const o = structuredClone(w); for (const k of o.known) delete k.false; expect(held(o, c), what).toEqual(held(w, c)); });
  });
  it("tells, where nothing is in reach, what wind would serve and what could be begun tonight", () => {
    const w = createWeek(4); w.day = 4; w.log = []; w.station = "offing"; w.weather[3] = { from: 183, force: 3 };
    expect(morningChoices(w).some((c) => "district" in c && c.kind !== "stand")).toBe(false);
    const first = frameOf(begin(held(w).book)).lines.map((l) => l.words).join(" "); expect(first).toMatch(/daylight/); expect(first).toMatch(/wind at \w|more wind/);
    expect(gone(held(w), usual).told.join(" ")).toMatch(/all night/);
  });
  it("gives each thing its source, and the day", () => {
    const w = createWeek(1); w.day = 3; w.log = [{ day: 1, choice: { kind: "look", district: "saint-quay", harbour: "saint-quay" }, how: "reported", outcome: "looked", words: "" }]; w.temptations = [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "there", known: 1 }];
    w.known = [{ day: 2, how: "fisherman", about: "brehat", text: "x" }]; w.weather[2] = { from: 270, force: 4 };
    const k = held(w), at = (n: string) => { const p = say(begin(k.book), nth(begin(k.book), new RegExp(`What of ${n}`))), f = frameOf(p); return [f.answer!.words, ...f.lines.map((l) => l.words)].join(" "); };
    expect(at("Saint-Quay")).toMatch(/saw her myself on Wednesday/); expect(at("Bréhat")).toMatch(/fisherman.*Thursday|Thursday.*fisherman/s);
  });
});

describe("what comes of it", () => {
  const settledBy = (w: Week, take: RegExp) => { const k = held(w), { p } = gone(k, (x) => nth(x, take) || nth(x, /What would you have me do/) || 1); councilClosed(w, k, p); return p; };
  it("the plan that was taken is the week's, with those who were heard against it", () => {
    const w = createWeek(1), p = settledBy(w, /^We'll do as Mr Ashby/); expect(p.end).toMatch(/^plan-/);
    expect(w.plan).toMatchObject({ by: "order", name: "Mr Ashby", day: 1 }); expect(w.counsel).toHaveLength(1); expect(w.counsel![0]!.against.length).toBeGreaterThan(0); expect(w.council!.held).toBe(1);
  });
  it("the captain may settle on what nobody proposed, and hears what is against it first", () => {
    const w = createWeek(1), k = held(w); let p = begin(k.book); p = say(p, nth(p, /What would you have me do/)); p = say(p, nth(p, /something else in mind/)); expect(sayingsOf(p).length).toBeGreaterThan(3); p = say(p, 1);
    expect(frameOf(p).answer!.words).toMatch(/says/); p = say(p, 1); expect(p.end).toMatch(/^own-/); councilClosed(w, k, p); expect(w.plan).toMatchObject({ by: "captain" }); expect(w.counsel![0]!.against).toHaveLength(1);
  });
  it("on the next morning it is told whether it stands, and may be gone on with at a word", () => {
    const w = createWeek(1); settledBy(w, /^We'll do as Mr Ashby/); w.weather[1] = { from: 270, force: 4 }; reportDay(w, { kind: "offing" }); const plan = w.plan, k = held(w), n = nth(begin(k.book), /as we settled/); expect(n).toBe(1);
    const p = say(begin(k.book), n); expect(p.end).toBe("kept"); councilClosed(w, k, p); expect(w.plan).toEqual(plan); expect(w.counsel).toHaveLength(1);
  });
  it("left with nothing settled, a plan settled before is as it was", () => { const w = createWeek(1); settledBy(w, /^We'll do as Mr Ashby/); const plan = w.plan; reportDay(w, { kind: "offing" }); settledBy(w, /That will do/); expect(w.plan).toEqual(plan); });
});

describe("each man, from one end of a breakfast to the other (a player's diary, 2026-12-26)", () => {
  /** Mornings with plans settled at them and gone on with, and the opening of each and its plans, by whoever speaks. */
  const all = (f: (w: Week, opening: string[], plan: (seat: string) => { aims: { kind: string; district?: string; harbour?: string }[]; words: string } | undefined, k: Council, what: string) => void): void => {
    for (let s = 1; s <= 24; s++) for (const take of [/^We'll do as/, /says, and look/]) { const w = createWeek(s), c = career(s % 3 ? "smuggler" : "master"); while (w.day <= weekDays(w)) {
      const k = held(w, c), opening = frameOf(begin(k.book)).lines.map((l) => l.words), lines = k.book.moments.plans!.lines.map((l) => l.words), plans = Object.entries(k.plans).filter(([id]) => /^plan-/.test(id)).map(([, y]) => y.plan);
      f(w, opening, (seat) => { const p = plans.find((y) => y.by === seat); return p && { aims: p.aims as never, words: lines.filter((l, i) => i !== 1 && l.includes(p.name)).join(" ") }; }, k, `seed ${s}, day ${w.day}`);
      const { p } = gone(k, (x) => nth(x, take) || nth(x, /^We'll do as/) || nth(x, /What would you have me do/) || 1); councilClosed(w, k, p); reportDay(w, planStands(w)!.today);
    } }
  };
  it("the second lieutenant would look into the harbour that he would give a month's pay to see, and no other", () => {
    let seen = 0; all((_w, opening, plan, _k, what) => { const m = /Nobody has looked into ([^,]+), sir/.exec(opening.join(" ")); if (!m) return; seen++; const p = plan("french"); expect(p?.aims[0], what).toMatchObject({ kind: "look" }); expect(p!.words, what).toContain(m[1]!); }); expect(seen).toBeGreaterThan(3);
  });
  it("the first lieutenant does not advise them to lie quiet, and then a raid; nor call for an early noise on one of the last days", () => {
    all((w, opening, plan, _k, what) => { const p = plan("order"); if (p?.aims[0]?.kind !== "raid") return; expect(opening.join(" "), what).not.toMatch(/go to sleep on it|She may lie quiet|sit on our hands|go home and be thanked|it should have been made already/); if (weekDays(w) - w.day < 2) expect(p.words, what).not.toMatch(/It must be early/); });
  });
  it("the master would stand through the night for the place that he has just offered", () => {
    let seen = 0; all((w, opening, plan, _k, what) => { const m = /(?:I can be off|all day and all night,) ([A-Z][^ ,]+(?: [A-Z][^ ,]+)?)(?= at daylight| is under)/.exec(opening.join(" ")), p = plan("master"); if (!m || !p || !/night|daylight/.test(p.words)) return; seen++; expect(p.words, what).toContain(m[1]!); }); expect(seen).toBeGreaterThan(1);
  });
  it("nobody makes a danger of going to look where they went to look and came away", () => {
    all((w, _o, _p, k, what) => { for (const d of new Set(w.log.filter((l) => l.outcome === "looked").map((l) => (l.choice as { district: string }).district))) { const at = k.book.moments[`at-${d}`]!; const aims = Object.entries(k.plans).filter(([, y]) => (y.plan.aims[0] as { district?: string }).district === d); for (const [id, y] of aims) if (y.against?.seat === "master") expect(JSON.stringify(k.book.acts[id] ?? k.book.moments.plans), `${what} ${at ? d : ""}`).not.toMatch(/printed before I was born|two men in the chains/); } });
  });
  it("asked what is to be said against the others, each answer has the name of the place that it is about (a playtest, 2026-12-28)", () => {
    let n = 0; all((_w, _o, _p, k, what) => {
      if (!k.plans["plan-3"]) return;
      const at = (id: string): string => { const a = k.plans[id]!.plan.aims[0]!; return "harbour" in a ? place(a.harbour).name : "district" in a ? districtOf(a.district).name : ""; };
      const said = [k.book.acts.against!.answers[0]!.words, k.book.moments.weighed!.lines[0]!.words];
      (["plan-2", "plan-3"] as const).filter((id) => k.plans[id]!.heard === "said against").forEach((id, i) => { n++; expect(said[i], what).toContain(at(id)); });
    }); expect(n).toBeGreaterThan(20);
  });
  it("the same man does not speak against both of the others, if there is another to do it", () => {
    let twice = 0, n = 0; all((_w, _o, _p, k) => { const a = k.book.acts.against!.answers[0]!.words, b = k.book.moments.weighed!.lines[0]!.words, who = (t: string) => /(?:says|,) ((?:Mr )?[A-Z][a-z]+)/.exec(t.replace(/"[^"]*"/g, ""))?.[1]; if (who(a) && who(b)) { n++; if (who(a) === who(b)) twice++; } }); expect(n).toBeGreaterThan(20); expect(twice / n).toBeLessThan(0.1);
  });
  it("goes on to what a plan had next in it only as a thing that he has not yet agreed to", () => {
    const w = createWeek(1), k0 = held(w); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); councilClosed(w, k0, gone(k0, (x) => nth(x, /^We'll do as Mr Ashby/) || nth(x, /What would you/) || 1).p); const [a, b] = w.plan!.aims; expect(b!.kind).toBe("raid");
    raidPlayed(w, a as never, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 }); const k = held(w), p = begin(k.book); expect(frameOf(p).lines.map((l) => l.words).join(" ")).toMatch(/What we settled is done/); expect(sayingsOf(p)[0]!.words).toMatch(/^Yes\. We'll go in against .* next\.$/); expect(sayingsOf(p).some((s) => /as we settled/.test(s.words))).toBe(false);
    councilClosed(w, k, say(p, 1)); expect(planStands(w)!.after).toBeUndefined();
  });
});

describe("men lost", () => {
  it("are spoken of at the table before anything else that was done, with no joke after it, once", () => {
    const w = createWeek(1); raidPlayed(w, { kind: "raid", district: "saint-quay", battery: "saint-quay" }, { ended: "back", state: "destroyed", killed: 3, wounded: 0, missing: 0 });
    const told = () => frameOf(begin(held(w).book)).lines.map((l) => l.words).join(" "); expect(told()).toMatch(/[Tt]hree men/); expect(told()).not.toMatch(/one battery the fewer|two boats|doubling the guard/);
    const k = held(w); councilClosed(w, k, say(begin(k.book), sayingsOf(begin(k.book)).findIndex((s) => s.act === "leave") + 1)); reportDay(w, { kind: "offing" }); expect(told()).not.toMatch(/[Tt]hree men/);
  });
  it("and otherwise two weeks do not begin their second breakfast alike", () => {
    const second = (seed: number) => { const w = createWeek(seed); w.council = { held: 1, said: {} }; reportDay(w, { kind: "offing" }); return frameOf(begin(held(w).book)).lines[0]!.words; };
    expect(new Set([1, 2, 3, 4, 5].map(second)).size).toBe(5);
  });
});

describe("the captain's own words", () => {
  const at = (w: Week) => { const k = held(w); return { k, p: say(begin(k.book), nth(begin(k.book), /would you have/)) }; };
  it("are heard where he gives his decision, and nowhere else", () => {
    const { book } = held(createWeek(1)); expect(Object.keys(book.moments).filter((m) => book.moments[m]!.own).sort()).toEqual(["plans", "weighed", "weighing"]);
  });
  it("settle one of their plans, and it is his own words that are kept", () => {
    const { k, p } = at(createWeek(1)), q = hear(p, { words: "Let it be as Mr Ashby says", act: "take-1" }); expect(q.end).toBe("plan-1"); expect(q.said.at(-1)!.words).toBe("Let it be as Mr Ashby says"); const w = createWeek(1); councilClosed(w, k, q); expect(w.plan!.by).toBe("order");
  });
  it("name anything else that the morning offers, which is answered before it is settled", () => {
    const w = createWeek(1), { k, p } = at(w), firsts = k.plans, own = ownOf(p)!.means.filter((m) => /^own-/.test(m.act)); expect(own.length + 3).toBe(morningChoices(w).length); expect(firsts["plan-1"]).toBeDefined();
    for (const m of own) { const q = hear(p, { words: "This, then", act: m.act }); expect(q.end).toBeUndefined(); expect(frameOf(q).answer!.words.length).toBeGreaterThan(5); const r = say(q, 1); expect(r.end).toBe(m.act); const u = createWeek(1); councilClosed(u, k, r); expect(u.plan!.by).toBe("captain"); }
  });
  it("may ask about any one of the plans, which is answered of that plan, and settles and moves nothing", () => {
    for (const s of [1, 3, 7, 12]) { const w = createWeek(s), { k, p } = at(w); for (const i of [1, 2, 3].filter((n) => k.plans[`plan-${n}`])) {
      const q = hear(p, { words: "And what of that?", act: `doubt-${i}` }), f = frameOf(q); expect(f.answer!.words.length).toBeGreaterThan(10); expect(p.book.moments.plans!.lines.map((l) => l.words)).not.toContain(f.answer!.words); expect(q.at).toBe("plans"); expect(q.end).toBeUndefined(); expect(frameOf(hear(q, { words: "And that?", act: `doubt-${i}` })).answer!.words).not.toBe(f.answer!.words);
      expect(say(q, 1).end).toBe(say(p, 1).end);
    } }
  });
  it("are asked about outright when they seem to settle something and it is not certain", () => {
    const { p } = at(createWeek(1)); for (const m of ownOf(p)!.means) if (/^(take-|keep|leave)/.test(m.act)) expect(m.check!.words, m.act).toMatch(/\?/); else if (!/^doubt-/.test(m.act)) expect(m.sure, m.act).toBe(0.5);
  });
  it("go to whoever reads them without the captain's name", () => {
    const c = { ...career(), name: "Thomas Quillfeather" }, w = createWeek(1), b = held(w, c).book; expect(JSON.stringify(b)).not.toMatch(/Quillfeather/);
  });
});

describe("the mornings to try it by", () => {
  it("are each a council, with the others to go to", () => {
    const told = (m: string) => frameOf(begin(councilTrial(m))).lines.map((l) => l.words).join(" ");
    expect(councilTrial(null).trials.map((t) => t.facts.morning)).toEqual(["first", "far", "wounded", "gale"]);
    expect(told("first")).toMatch(/made for two/); expect(told("far")).toMatch(/daylight/); expect(told("wounded")).toMatch(/Mr Rennie/); expect(told("gale")).toMatch(/cove/);
  });

  it("going along the whole coast, place after place, he is not told one thing twice (found in play, 2026-12-26)", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      // Every place asked of and every man asked about it, and back to the chart between.
      const { told } = gone(held(createWeek(seed)), (p) => nth(p, /^(And you|What do you say)/) || nth(p, /elsewhere/) || nth(p, /^What of /) || nth(p, /That will do|obliged/) || 1);
      const twice = told.filter((l, k) => l && told.indexOf(l) !== k);
      expect(twice, `seed ${seed}`).toEqual([]);
      expect(told.join(" ")).not.toMatch(/Nobody has looked into (.+?)[ ,].*Nobody has looked into \1\b/);
    }
  });
});
