/** Mission 2's week by hours as a fourth newcomer found it, playing it boldly from the pages (docs/review/mission-2-newcomer-4.md): what is said of a day, an hour or a tide is so by the clock and by the calendar. */
import { describe, expect, it } from "vitest";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { councilOf } from "../../src/exercise/council.ts";
import { begin, frameOf, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import { clock, cuttingOut } from "../../src/exercise/cutting-words.ts";
import { gorey as GOREY } from "../../src/exercise/books/gorey.ts";
import { inShort } from "../../src/exercise/council-words.ts";
import { legsOf } from "../../src/exercise/council-legs.ts";
import { leftWords, royalistsOf } from "../../src/exercise/royalists.ts";
import { storming } from "../../src/exercise/storming-words.ts";
import { carryOn, sendIn, settleUp } from "../../src/exercise/week-carry.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { agoWords, nightFor, raidNightFor, reportDay, weekReport } from "../../src/exercise/week-day.ts";
import { eightOn, highOn } from "../../src/exercise/week-hours.ts";
import { hoursWords } from "../../src/exercise/week-chart.ts";
import { isWrong, layAims, reckon } from "../../src/exercise/week-legs.ts";
import { whyWords } from "../../src/exercise/week-plan-words.ts";
import { createWeek, type Choice, type DayWeather, type Week } from "../../src/exercise/week.ts";

const WSW: DayWeather = { from: 247, force: 4 };
const week = (o: Partial<Week> = {}, at?: number, gorey = false, seed = 3): Week => { const w = createWeek(seed, 29, { hours: true, gorey, royalists: royalistsOf(0) }); w.weather = w.weather.map(() => ({ ...WSW })); w.temptations = []; if (at !== undefined) { w.hours!.at = at; w.day = Math.floor((at - 8) / 24) + 1; } return Object.assign(w, o); };
const does = (w: Week) => (c: Choice) => reportDay(w, c);
/** What he is told when he asks of a place at the council. */
function askedOf(w: Week, name: string): string {
  let p = begin(councilOf(w, companyOf(null, w)).book); const i = sayingsOf(p).findIndex((s) => s.words.includes(name)); expect(i).toBeGreaterThanOrEqual(0); p = say(p, i + 1);
  const f = frameOf(p); return [...(f.answer ? [f.answer.words] : []), ...f.lines.map((l) => l.words)].join("\n");
}

describe("a morning's work, before eight", () => {
  const looked = () => { const w = week({ station: "saint-brieuc" }, eightOn(3) - 1); w.hours!.legs = [{ kind: "harbour", district: "saint-brieuc", harbour: "le-legue" }]; carryOn(w, does(w)); return w; };
  it("is dated by the calendar on the chart, in the week's report and at breakfast", () => {
    const w = looked(), fact = weekChart(w).places.find((p) => p.id === "saint-brieuc")!; expect(w.log.at(-1)!.day).toBe(2);
    expect(fact.known.find((f) => f.from === "seen")!.date).toBe("Friday 2 December"); expect(weekChart(w).track.at(-1)!.date).toBe("Friday 2 December");
    expect(fact.marks.find((m) => m.seen)!.seen!.date).toBe("Friday 2 December");
    expect(askedOf(w, "Saint-Brieuc")).toMatch(/this morning/); expect(askedOf(w, "Saint-Brieuc")).not.toMatch(/on Thursday|on Friday|yesterday/);
    expect(weekReport(w).join("\n")).toMatch(/Friday 2 December: looked into Le Légué/);
  });
  it("is done with the first of the light, and not the last of it", () => {
    const w = looked(); expect(w.log.at(-1)!.words).toMatch(/with the first of the light, at seven/); expect(w.log.at(-1)!.words).not.toMatch(/last of the light/);
    const late = week({ station: "saint-brieuc" }, 24 + 16.75); late.hours!.legs = [{ kind: "harbour", district: "saint-brieuc", harbour: "le-legue" }]; carryOn(late, does(late)); expect(late.log.at(-1)!.words).toMatch(/with the last of the light/);
  });
  it("shown off a place in the forenoon, she hauls off when she has been seen, and nobody speaks of the light going", () => {
    const show = (at: number) => { const w = week({ station: "saint-cast" }, at); w.hours!.legs = [{ kind: "show", district: "saint-cast" }]; carryOn(w, does(w)); return w.log.at(-1)!.words; };
    expect(show(34)).toMatch(/We hauled off again at noon\./); expect(show(eightOn(2) - 1)).toMatch(/We hauled off again at nine o'clock in the forenoon\./); expect(show(24 + 16.5)).toMatch(/We hauled off as the light went\./);
  });
});

describe("the hours to a place", () => {
  it("are those from where she is, on her way from Gorey, on the chart and at the council alike", () => {
    for (const [d, name] of [["saint-quay", "Saint-Quay"], ["brehat", "Bréhat"], ["erquy", "Erquy"]] as const) {
      const w = week({}, undefined, true), long = hoursWords(reckon(w, [{ kind: "sail", to: d }]).legs[0]!.passage!.hours), said = askedOf(w, name);
      expect(weekChart(w).places.find((p) => p.id === d)!.hoursWords).toContain(long); if (/hours/.test(said)) expect(said.toLowerCase()).toContain(long.replace(/^about /, ""));
    }
  });
});

describe("the wind of a morning", () => {
  it("is told with its day, for two mornings may be told together", () => {
    const w = week({ station: "saint-quay" }, 20); w.weather = w.weather.map((_, i) => ({ from: i === 1 ? 200 : i === 2 ? 160 : 247, force: 4 })); w.hours!.legs = [{ kind: "wait", until: { at: 24 * 2 + 12 } }];
    carryOn(w, does(w)); while (w.hours!.legs.length) carryOn(w, does(w)); const winds = w.hours!.told!.filter((t) => /the wind's/.test(t)); expect(winds).toHaveLength(2);
    expect(winds[0]).toMatch(/^Master: It's Thursday morning, sir, and the wind's gone round to south-southwest: a moderate breeze\.$/); expect(winds[1]).toMatch(/^Master: It's Friday morning, sir/);
  });
});

describe("the hour of a night's work", () => {
  const raid = (at: number, o: Partial<Week> = {}) => { const w = week({ station: "brehat", ...o }, at), c = { kind: "raid", district: "brehat", battery: "brehat" } as const, n = raidNightFor(w, c), book = storming(n, companyOf(null, w), "Thursday 1 December").book; return { n, all: JSON.stringify(book) }; };
  it("is the hour at which they are to be on the beach, and how long that is from now", () => {
    const { n, all } = raid(26); expect(n.at).toBe(27); expect(all).toContain("On the beach at three o'clock in the morning, then, an hour from now."); expect(all).not.toMatch(/as we settled it/);
    const seen = week({ station: "brehat" }, 26); seen.log.push({ day: 1, at: 12, until: 12.5, choice: { kind: "beach", district: "brehat", from: "near" }, how: "reported", outcome: "looked", words: "" });
    expect(JSON.stringify(storming(raidNightFor(seen, { kind: "raid", district: "brehat", battery: "brehat" }), companyOf(null, seen), "x").book)).toContain("On the beach at half past two in the morning, then, half an hour from now.");
  });
  it("has the tides that are to come, and says of one that is past that it is past", () => {
    const { n, all } = raid(26), next = [n.high, n.low, n.high + 12.42, n.low + 12.42].filter((t) => t >= n.at! - 0.25);
    expect(all).toContain(`The stream turns at about ${clock(next[0]!)}, sir, and again at about ${clock(next[1]!)}`);
    for (let at = 18; at < 31; at++) for (const [d, b] of [["saint-quay", "saint-quay"], ["saint-brieuc", "roselier"]] as const) {
      const w = week({ station: d }, at), m = raidNightFor(w, { kind: "raid", district: d, battery: b }), said = JSON.stringify(storming(m, companyOf(null, w), "x").book), low = [m.low - 12.42, m.low, m.low + 12.42].find((t) => t >= m.at! - 2)!;
      expect(said, `${d} ${at}`).toContain(clock(low)); expect(said).toMatch(low < m.at! ? /it was (dead low|at its lowest) at/i : /(it'll be dead low|It's at its lowest) at/);
    }
  });
  it("says of a vessel cut out when it was high water and when it will be again", () => {
    const w = week({ station: "saint-brieuc" }, 27); w.temptations = [{ id: "her", kind: "gun-boat", district: "saint-brieuc", harbour: "le-legue", state: "there", known: 1 }];
    const n = nightFor(w, { kind: "take", district: "saint-brieuc", temptation: "her" }), all = JSON.stringify(cuttingOut(n, companyOf(null, w), "x").book);
    expect(all).toContain("Be alongside of her at four o'clock in the morning, then, an hour from now."); const k = Math.floor((n.at! - n.high) / 6.21); expect(all).toContain(`${k % 2 ? "Low" : "High"} water was at about ${clock(n.high + 6.21 * k)}, sir`); expect(all).toContain(`it will be ${k % 2 ? "high" : "low"} water at about ${clock(n.high + 6.21 * (k + 1))}`); expect(all).not.toMatch(/as we settled it/);
  });
});

describe("the boats for a vessel that lies where it dries", () => {
  const her = { id: "her", kind: "gun-boat", district: "saint-brieuc", harbour: "le-legue", state: "there", known: 1 } as const, take = { kind: "take", district: "saint-brieuc", temptation: "her" } as const;
  const at = (w: Week, t: number) => { w.hours!.legs = [{ kind: "wait", until: { at: t } }, { kind: "boats", district: "saint-brieuc", temptation: "her" }]; return reckon(w).legs[1]!; };
  it("are told of at the chart, by the master, when she would be on the sand as they come to her; and it may be ordered", () => {
    const w = week({ station: "saint-brieuc", temptations: [{ ...her }] }, 20), high = highOn(w, 1); const dry = at(w, high + 5), wet = at(w, high - 1.5);
    expect(dry.why).toContain("on-sand"); expect(isWrong("on-sand")).toBe(false); expect(whyWords(w, dry).map((x) => x.words)).toContain("Master: She lies where it dries, sir, and at that hour she'd be on the sand. They'd not shift her.");
    expect(wet.why).not.toContain("on-sand");
    const brehat = week({ station: "brehat", temptations: [{ ...her, district: "brehat", harbour: "brehat" }] }, 20); brehat.hours!.legs = [{ kind: "wait", until: { at: high + 5 } }, { kind: "boats", district: "brehat", temptation: "her" }]; expect(reckon(brehat).legs[1]!.why).not.toContain("on-sand");
  });
  it("are laid off by the officers, on any night, at an hour at which she floats, if there is one in the dark", () => {
    for (let seed = 1; seed <= 12; seed++) for (const day of [1, 2, 3, 4, 5]) {
      const w = week({ station: "saint-brieuc", temptations: [{ ...her }] }, eightOn(day), false, seed); layAims(w, [take]);
      const r = reckon(w).legs.find((x) => x.leg.kind === "boats")!; expect(r.why, `seed ${seed}, day ${day}, at ${r.from}`).not.toContain("on-sand"); expect(r.light).toBe("dark"); expect(r.why).not.toContain("light-back");
    }
  });
});

describe("a raid at the jetty in too much sea", () => {
  it("is refused for the sea, and nothing is said in the same breath of water at the jetty", () => {
    const w = week({ station: "saint-quay", jetty: { day: 1, by: "pilot", paid: { at: 9, louis: 25 } } }, 24 + 18.5); w.weather = w.weather.map(() => ({ from: 247, force: 6 })); w.hours!.legs = [{ kind: "land", district: "saint-quay", battery: "saint-quay" }];
    const said = whyWords(w, reckon(w).legs[0]!).map((x) => x.words).join("\n"); expect(said).toContain("No boat can land"); expect(said).not.toMatch(/jetty/);
  });
});

describe("the dead, and the days, as they are spoken of", () => {
  it("a man who was brought off and buried is not one who did not come back", () => {
    for (const dead of ["brought", "left"] as const) {
      const told = [1, 2, 3, 4, 5, 6].map((seed) => { const w = week({ station: "brehat", killed: 1 }, eightOn(3), false, seed); w.log.push({ day: 2, at: 26, until: 28, choice: { kind: "raid", district: "brehat", battery: "brehat" }, how: "reported", outcome: "destroyed", words: "", dead }); return JSON.stringify(councilOf(w, companyOf(null, w)).book); }).join("\n");
      if (dead === "brought") { expect(told).toContain("the name of the man who was killed"); expect(told).not.toMatch(/did not come back/); } else expect(told).toMatch(/the name of the man who did not come back/);
    }
  });
  it("what was seen of a battery this morning is not spoken of tonight as of a day of the week", () => {
    const l = { day: 2, at: eightOn(3) - 1, until: eightOn(3), choice: { kind: "look", district: "saint-quay", harbour: "binic" }, how: "reported", outcome: "looked", words: "", saw: 1 } as const, w = week({ station: "saint-quay" }, eightOn(3) + 11); w.log.push({ ...l });
    expect(agoWords(w, l)).toBe("this morning"); expect(agoWords(week({}, eightOn(4)), l)).toBe("yesterday"); expect(agoWords(week({}, eightOn(5)), l)).toBe("on Friday");
    const book = JSON.stringify(storming(raidNightFor(w, { kind: "raid", district: "saint-quay", battery: "saint-quay" }), companyOf(null, w), "x", { looked: { when: agoWords(w, l), saw: 1 } }).book); expect(book).toContain("when we looked in this morning, sir");
  });
  it("nobody says that he has looked at a beach which nobody has looked at, nor that it blows again when it has not", () => {
    const w = week({ station: "saint-quay" }, 25); w.weather = w.weather.map(() => ({ from: 247, force: 5 })); const n = raidNightFor(w, { kind: "raid", district: "saint-quay", battery: "saint-quay" });
    for (const again of [0, 1]) { const book = JSON.stringify(storming(n, companyOf(null, w), "x", { again }).book); expect(book).not.toMatch(/through the glass|blowing fresh for boats again/); }
    expect(JSON.stringify(storming({ ...n, known: "far" }, companyOf(null, w), "x", { again: 1 }).book)).toContain("I looked at that beach through the glass, and I didn't care for it.");
  });
});

describe("what the officers say of the plan and of the people", () => {
  it("a plan to lie in the offing, put at any hour of a morning, is for a day and not for an hour", () => {
    for (const at of [eightOn(3) - 2, eightOn(3) - 1, eightOn(3) - 0.6, eightOn(3), eightOn(3) + 2]) for (const station of ["offing", "saint-quay"] as const) {
      const w = week({ station }, at), r = reckon(w, legsOf(w, { by: "surgeon", aims: [{ kind: "offing" }] })); expect(r.ends.at - at, `${station} at ${at}`).toBeGreaterThanOrEqual(20);
    }
  });
  it("each of three plans told in short is parted from the next, though one of them has a comma in it", () => {
    const w = week(), plan = (name: string, aim: Choice) => ({ by: "order", name, aims: [aim], why: "" }) as never;
    expect(inShort({ week: w } as never, [plan("Mr Sayle", { kind: "show", district: "frehel" }), plan("Mr Rennie", { kind: "offing" }), plan("Mr Lisle", { kind: "show", district: "brehat" })]).words).toMatch(/; Mr Rennie lie in the offing, out of sight; and Mr Lisle show her off Bréhat: they have not/);
  });
  it("a raid that leaves her too short of hands for another is said to have done so as the party comes back, and once", () => {
    const w = week({ station: "saint-quay", royalists: royalistsOf(60) }, 42); w.hours!.legs = [{ kind: "land", district: "saint-quay", battery: "saint-quay" }];
    const lose = (c: Choice) => { reportDay(w, c); w.wounded = 85; }; w.hours!.told = []; sendIn(w, () => lose({ kind: "raid", district: "saint-quay", battery: "saint-quay" }));
    const NOT = /not the hands now to land another party/, told = () => w.hours!.told!.filter((t) => NOT.test(t)).length; expect(told()).toBe(1);
    w.hours!.told = []; w.hours!.owes = w.hours!.at + 1; settleUp(w); expect(told()).toBe(0);
  });
  it("those who were left ashore on the 29th were in the wood, and nobody says that they sat upon the beach", () => {
    const w = week({}, eightOn(4)); w.royalists = { ...royalistsOf(90), left: 70 }; w.day = 4;
    for (const hurt of [undefined, 40]) for (const left of [1, 70]) { const said = leftWords({ ...w, royalists: { ...w.royalists!, left, ...(hurt === undefined ? {} : { hurt }) } } as Week)!; expect(said).toContain("left behind"); expect(said).not.toContain("on the beach"); }
    expect(JSON.stringify(GOREY)).not.toContain("on that beach yet");
  });
});
