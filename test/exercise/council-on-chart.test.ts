/** The council held on the chart (docs/design/the-council.md, "On the chart"; T321): every line knows who says it and where on the chart it is about, and carries the notes that are to be pencilled once it has been heard. */
import { describe, expect, it } from "vitest";
import { place } from "../../src/coast/places.ts";
import { briefOf, inFigures, LINE_MOST } from "../../src/exercise/council-brief.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { councilClosed, councilOf, type Council } from "../../src/exercise/council.ts";
import { begin, frameOf, say, sayingsOf, type Line, type Play } from "../../src/exercise/lightbox.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { DISTRICTS } from "../../src/exercise/week-bay.ts";
import { morningChoices, reportDay } from "../../src/exercise/week-day.ts";
import { eightOn } from "../../src/exercise/week-hours.ts";
import { createWeek, weekDays, type Week } from "../../src/exercise/week.ts";

const week = (seed: number): Week => createWeek(seed, 28, { hours: true, gorey: true, royalists: royalistsOf(60) });
const council = (w: Week): Council => councilOf(w, companyOf(null, w));
const linesAt = (k: Council, where: string): readonly Line[] => (where.startsWith("said ") ? k.book.acts[where.slice(5)]!.answers : k.book.moments[where]?.lines ?? []);
const act = (p: Play, a: string): Play => say(p, sayingsOf(p).findIndex((s) => s.act === a) + 1);
/** Every line that can be heard in it. */
const all = (k: Council): Line[] => [...Object.values(k.book.moments).flatMap((m) => m.lines), ...Object.values(k.book.acts).flatMap((a) => a.answers)];
/** Mornings of every sort, by hours and by days, each council gone through whichever way the dice fall: what was heard in it, and the week after it. */
function mornings(seeds: number, f: (k: Council, what: string, w: Week, heard: readonly Line[], p: Play) => void): void {
  for (let seed = 1; seed <= seeds; seed++) {
    const w = seed % 3 ? createWeek(seed, 28, { hours: true, gorey: true, royalists: royalistsOf([0, 10, 60, 120][seed % 4]!) }) : createWeek(seed); let d = seed; if (seed % 7 === 0 && w.hours) w.alarmed = true;
    for (let n = 0; n < 4 && w.day <= weekDays(w); n++) {
      const k = council(w), lines: Line[] = []; let p = begin(k.book); const hear = () => { const fr = frameOf(p); lines.push(...(fr.answer ? [fr.answer] : []), ...fr.lines); }; hear();
      for (let i = 0; !p.end && i < 200; i++) { const s = sayingsOf(p); d = (d * 31 + 17) % 1009; p = say(p, i > 25 ? s.findIndex((y) => y.act === "leave" || y.act.startsWith("take") || y.act === "advise") + 1 || 1 : (d % s.length) + 1); hear(); }
      f(k, `seed ${seed}, day ${w.day}`, w, lines, p); councilClosed(w, k, p);
      const cs = morningChoices(w); if (!w.hours) reportDay(w, cs[(seed * 5 + n * 3) % cs.length]!); else { w.day++; w.hours.at = eightOn(w.day); delete w.hours.here; }
    }
  }
}

describe("where a line is about", () => {
  it("is carried with it: the place he asked about, and the very spot if the line names one", () => {
    const k = council(week(3));
    for (const d of DISTRICTS) for (const l of k.book.acts[`ask-${d.id}`]!.answers) expect(l.on?.place, l.words).toBe(d.id);
    const pilot = (d: string) => all(k).filter((l) => l.by === "Renouf" && l.on?.place === d);
    expect(pilot("saint-quay").find((l) => l.words.includes("Binic"))?.on).toEqual({ place: "saint-quay", spot: "binic" });
    expect(pilot("frehel").find((l) => /castle/.test(l.words))?.on?.spot).toBe("fort-la-latte");
    const plan = k.plans["plan-1"]!.plan.aims[0]!; if (plan.kind !== "raid") throw new Error();
    expect(k.book.moments.plans!.lines[0]!.on?.place).toBe(plan.district); expect(k.book.moments.plans!.lines[0]!.on?.spot).toBeTruthy();
  });
  it("and is none for the wind, the men or the surgeon's list", () => {
    const first = council(week(3)).book.moments.table!.lines, wind = first.find((l) => l.by === "Mr Penhallow")!; expect(wind.words).toMatch(/breeze|gale|air/); expect(wind.on).toBeUndefined();
    expect(first.find((l) => /orders are to spend/.test(l.words))!.on).toEqual({ spot: "cove" });
    expect(first.find((l) => /^"Bréhat is as far/.test(l.words))!.on).toEqual({ place: "brehat" });
  });
  it("is always somewhere that there is; and whoever speaks is one of those who sit there", () => mornings(8, (k, what, w) => {
    const names = companyOf(null, w).sitters.map((s) => s.name);
    for (const l of all(k)) { if (l.on?.spot && l.on.spot !== "cove") expect(() => place(l.on!.spot!), what).not.toThrow(); if (l.on?.place) expect(DISTRICTS.map((d) => d.id as string)).toContain(l.on.place); if (l.by) expect(names, l.words).toContain(l.by); }
    for (const l of all(k)) if (l.shows && !/table|after|chart/.test(String(l.shows))) expect(l.by, l.words).toBeTruthy();
  }));
  it("a harbour that a line names and no other is the spot of it", () => mornings(8, (k) => {
    for (const l of all(k)) for (const [name, id] of [["Dahouët", "dahouet"], ["Binic", "binic"], ["Le Légué", "le-legue"]] as const) if (l.by && l.words.includes(name) && ["Dahouët", "Binic", "Le Légué", "Saint-Quay", "Erquy"].filter((n) => l.words.includes(n)).length === 1) expect(l.on?.spot, l.words).toBe(id);
  }));
  it("what may be asked or chosen knows its place too", () => {
    const k = council(week(3)); let p = begin(k.book); for (const s of sayingsOf(p)) if (s.act.startsWith("ask-")) expect(s.on).toEqual({ place: s.act.slice(4) });
    p = act(p, "advise"); expect(sayingsOf(p).find((s) => s.act === "take-1")!.on!.place).toBe((k.plans["plan-1"]!.plan.aims[0] as { district: string }).district);
    expect(frameOf(p).says[sayingsOf(p).findIndex((s) => s.act === "take-1")]!.on!.place).toBeTruthy();
  });
});

describe("the notes that a line leaves", () => {
  const bare = (ns: readonly { id: string; words: string; at?: string | undefined }[]) => ns.map((n) => `${n.id} ${n.at ?? ""} ${n.words}`).sort();
  it("are with the line that is heard, each with one line and no more, and there are no others", () => mornings(10, (k, what) => {
    const on = new Map<string, number>(); for (const l of all(k)) for (const n of l.jots ?? []) on.set(`${n.id} ${n.at ?? ""} ${n.words}`, (on.get(`${n.id} ${n.at ?? ""} ${n.words}`) ?? 0) + 1);
    for (const [where, ns] of Object.entries(k.notes)) {
      const lines = where === "said mine" ? [...linesAt(k, where), ...linesAt(k, "mine")] : where === "plans" ? linesAt(k, "plans") : undefined;
      if (lines) { for (const n of bare(ns)) expect(bare(lines.flatMap((l) => l.jots ?? [])), `${what} ${where}`).toContain(n); } else for (const n of bare(ns)) expect([...on.keys()], `${what} ${where}`).toContain(n);
    }
    expect(new Set(on.keys())).toEqual(new Set(Object.values(k.notes).flatMap((ns) => bare(ns))));
  }));
  it("come to as much as is kept of the council when it is over: what was heard, and nothing else", () => mornings(10, (k, what, w, heard, p) => {
    const z = structuredClone(w), jots = heard.flatMap((l) => l.jots ?? []); councilClosed(z, k, p); const kept = z.council!.notes!.filter((n) => n.day === w.day);
    expect(new Set(jots.map((n) => n.id)), what).toEqual(new Set(kept.map((n) => n.id))); for (const n of kept) expect(jots.filter((y) => y.id === n.id).map((y) => y.words), what).toContain(n.words);
  }));
  it("are of what that line says: the rocks with the master's words of them, and the ships at Binic with the pilot's", () => {
    mornings(8, (k) => { for (const l of all(k)) for (const n of l.jots ?? []) { if (n.at && l.by && !k.book.chart!.notes.some((y) => y.id === n.id && y.words === n.words)) expect(l.by, `${n.words} | ${l.words}`).toBe(n.by[0]!.toUpperCase() + n.by.slice(1)); if (/^Rocks for a league/.test(n.words)) expect(l.words).toContain("rocks for a league"); if (/Newfoundland/.test(n.words)) expect(l.words).toContain("Newfoundland"); if (n.id.startsWith("farthest-")) expect(l.words).toMatch(/Saint-Cast the farthest/); } });
  });
  it("lie at the place that the line is about, or at the other places of the same plan", () => mornings(8, (k) => { for (const l of all(k)) { const ats = (l.jots ?? []).flatMap((n) => (n.at ? [n.at] : [])); if (ats.length && l.on?.place) expect(ats as string[], l.words).toContain(l.on.place); } }));
});

describe("what is pencilled of a note on the sheet itself", () => {
  it("is a few words, for everything that is noted at a place", () => mornings(12, (k, what) => {
    for (const ns of Object.values(k.notes)) for (const n of ns) if (n.at) { const b = briefOf(n); expect(b, `${what}: ${n.id}: ${n.words}`).toBeTruthy(); expect(b!.length, `${b}`).toBeLessThanOrEqual(LINE_MOST); expect(b).not.toMatch(/undefined|[.]$|  |"/); }
  }));
  it("can be understood an hour later with nothing beside it: what must wait, and for what; and when; and whose plan", () => {
    const b = (id: string, words: string, by = "Mr Penhallow", at = "brehat") => briefOf({ id, at: at as never, by, words });
    expect(b("stands", "What was settled must wait: there is too much sea there for a boat.")).toBe("must wait for the sea"); expect(b("stands", "What was settled must wait: she cannot go in there with this wind.")).toBe("must wait for another wind"); expect(b("stands", "What was settled must wait: she cannot be off it by dark, though she could by the morning if she stood for it all night.")).toBe("must wait: too far by dark");
    expect(b("overnight", "Stood for all day and all night, she could be off it at daylight tomorrow.")).toBe("off it at daylight if we go now"); expect(b("farthest-saint-cast", "The farthest from the cove on the other side.")).toBe("farthest beyond the cove");
    expect(b("hours-of-order-brehat", "By his plan: off it at two o'clock in the afternoon, with light enough to look at the landing, and the boats in at a quarter to eleven in the evening.", "Mr Ashby")).toBe("Ashby: boats in at 10.45 pm");
    expect(b("told-binic", "A gun-boat was in Binic three weeks ago, by what he heard in Gorey from a man who sells potatoes.", "Renouf", "saint-quay")).toBe("gun-boat in Binic, weeks ago"); expect(b("plan-french-look-saint-quay", "Would look into Binic: we cannot cut out what we have not seen.", "Mr Lisle", "saint-quay")).toBe("Lisle would look into Binic");
    expect(["noon", "a quarter to one in the afternoon", "half past twelve in the morning", "a quarter past six in the evening", "eleven o'clock in the forenoon"].map(inFigures)).toEqual(["noon", "12.45 pm", "12.30 am", "6.15 pm", "11 am"]);
  });
});

describe("the chart that goes with the book", () => {
  it("is this morning's, with what was told at the councils before it", () => {
    const w = week(3), k = council(w); expect(k.book.chart!.week.places).toHaveLength(6); expect(k.book.chart!.notes).toEqual([]);
    let p = begin(k.book); p = act(act(p, "ask-brehat"), "leave"); councilClosed(w, k, p);
    const next = council(w).book.chart!.notes; expect(next.some((n) => n.at === "brehat" && /Rocks for a league/.test(n.words))).toBe(true); expect(next.some((n) => n.at === "frehel")).toBe(false);
  });
  it("and may be sent to a page", () => { const b = council(week(3)).book; expect(JSON.parse(JSON.stringify(b))).toEqual(b); });
});
