/** A second raid in a week, and the feint that makes it easier (docs/design/the-week-in-three.md, "The feint"; T278; the user, 2026-12-29): the coast sits up for her after a raid, until she has been shown somewhere else; and no gale in the week. */
import { describe, expect, it } from "vitest";
import { weekLine, weekOpen, openWeek, type WeekFlow } from "../../src/cli/week-flow.ts";
import { Rng } from "../../src/core/rng.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { objections, planStands, proposals, type Plan } from "../../src/exercise/council-plans.ts";
import { councilClosed, councilOf } from "../../src/exercise/council.ts";
import { begin, play } from "../../src/exercise/lightbox.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { comesOf, hisRaid, raidNightOf, SITES } from "../../src/exercise/storming.ts";
import { giveChoice } from "../../src/exercise/week-between.ts";
import { morningChoices, raidNightFor, reportDay, type Choice } from "../../src/exercise/week-day.ts";
import { leftOf } from "../../src/exercise/week-attention.ts";
import { drawnTo, sitUpFor } from "../../src/exercise/week-feint.ts";
import { createWeek, isLeeShore, type DayLog, type DayWeather, type Outcome, type Week } from "../../src/exercise/week.ts";

const WEST: DayWeather = { from: 270, force: 4 };
const raid = (district: "brehat" | "saint-quay" | "erquy", battery: string = district): Extract<Choice, { kind: "raid" }> => ({ kind: "raid", district, battery }), show = (district: "saint-cast" | "saint-quay" | "brehat" | "frehel"): Choice => ({ kind: "show", district }), OFFING: Choice = { kind: "offing" };
const BREHAT = raid("brehat"), QUAY = raid("saint-quay");
/** A week with what has been done in it, two days to each. */
function week(done: [Choice, Outcome][] = [], o: Partial<Week> = {}): Week {
  const w = createWeek(1, 28, { three: true }); w.weather = w.weather.map(() => ({ ...WEST })); w.temptations = [];
  w.log = done.flatMap(([choice, outcome], i): DayLog[] => [{ day: 2 * i + 1, choice, how: "reported", outcome, words: "" }, { day: 2 * i + 2, choice: OFFING, how: "reported", outcome: "quiet", words: "", between: true }]);
  w.day = 2 * done.length + 1; for (const [c, out] of done) if (c.kind === "raid" && out === "destroyed") w.targets[c.battery] = "destroyed";
  return Object.assign(w, o);
}

describe("no gale in a week of three choices", () => {
  it("has no blow in it, and no wind onto the land; every other day is as its seed had it, and the ordinary wind still varies", () => {
    const forces = new Set<number>();
    for (let s = 1; s <= 200; s++) for (const landed of [28, 29, 30]) {
      const old = createWeek(s, landed), now = createWeek(s, landed, { three: true });
      expect(now.temptations).toEqual(old.temptations);
      now.weather.forEach((d, i) => { expect(d.blow, `seed ${s}`).toBeUndefined(); expect(isLeeShore(d.from)).toBe(false); if (!old.weather[i]!.blow) expect(d).toEqual(old.weather[i]); forces.add(d.force); });
    }
    expect([...forces].sort()).toEqual([2, 3, 4, 5, 6]);
  });
});

describe("whether the coast is sitting up for her", () => {
  it("does after a raid that was heard, wherever she goes next, and through two quiet days", () => {
    for (const out of ["destroyed", "spiked", "beaten-off"] as const) expect(sitUpFor(week([[BREHAT, out]]), "saint-quay"), out).toMatchObject({ choice: BREHAT });
    expect(sitUpFor(week([[BREHAT, "destroyed"], [OFFING, "quiet"]]), "saint-quay")).toBeDefined();
  });
  it("does not in a week with no raid in it, nor after one that sent nobody", () => { expect(sitUpFor(week(), "brehat")).toBeUndefined(); expect(sitUpFor(week([[BREHAT, "withdrawn"]]), "saint-quay")).toBeUndefined(); expect(sitUpFor(week([[show("saint-cast"), "seen"]]), "brehat")).toBeUndefined(); });
  it("goes to look for her when she has been shown at a third place, and not at the place that is raided next, nor at the one raided first; nor if a corvette kept her off", () => {
    const after = (c: Choice, out: Outcome = "seen") => week([[BREHAT, "destroyed"], [c, out]]);
    expect(sitUpFor(after(show("saint-cast")), "saint-quay")).toBeUndefined(); expect(drawnTo(after(show("saint-cast")), "saint-quay")).toBe("saint-cast");
    for (const w of [after(show("saint-quay")), after(show("brehat")), after(show("saint-cast"), "avoided")]) { expect(sitUpFor(w, "saint-quay")).toBeDefined(); expect(drawnTo(w, "saint-quay")).toBeUndefined(); }
  });
  it("goes to look for her when she has looked into a harbour at a third place, as when she has been shown there, for they see her either way (the user, 2026-12-30)", () => {
    const after = (district: "saint-cast" | "saint-quay" | "brehat", out: Outcome = "looked") => week([[BREHAT, "destroyed"], [{ kind: "look", district, harbour: district }, out]]);
    expect(sitUpFor(after("saint-cast"), "saint-quay")).toBeUndefined(); expect(drawnTo(after("saint-cast"), "saint-quay")).toBe("saint-cast");
    for (const w of [after("saint-quay"), after("brehat"), after("saint-cast", "avoided"), after("saint-cast", "kept-off")]) expect(sitUpFor(w, "saint-quay")).toBeDefined();
  });
  it("shown first, and then a raid: it sits up again", () => { expect(sitUpFor(week([[show("saint-cast"), "seen"], [BREHAT, "destroyed"]]), "saint-quay")).toBeDefined(); });
  it("is no more than it was where every battery has been warned already, nor in an older week", () => { expect(sitUpFor(week([[BREHAT, "destroyed"]], { alarmed: true }), "saint-quay")).toBeUndefined(); const w = week([[BREHAT, "destroyed"]]); delete w.three; expect(sitUpFor(w, "saint-quay")).toBeUndefined(); });
});

describe("a second raid with no showing between", () => {
  const LEADERS = ["first-lieutenant", "second-lieutenant"] as const, N = 3000;
  function by(sitting: boolean, royalists: number | undefined) {
    let down = 0, killed = 0, wounded = 0;
    for (const battery of Object.keys(SITES)) for (let s = 1; s <= N; s++) { const n = raidNightOf({ battery, day: 3, weather: { from: 260, force: 3 }, leaders: LEADERS, roused: 0.05, armed: 0, strength: 1, royalists, sitting }, new Rng(s)), c = comesOf(n, hisRaid(n)); if (c.state === "destroyed") down++; killed += c.killed; wounded += c.wounded; }
    return { down, killed, wounded };
  }
  it("succeeds four times where it did five, and has half as many killed and wounded again, with soldiers aboard or none, or in a week never told of any", () => {
    for (const r of [undefined, 0, 50]) {
      const one = by(false, r), two = by(true, r); expect(two.down / one.down, String(r)).toBeGreaterThan(0.76); expect(two.down / one.down, String(r)).toBeLessThan(0.84);
      for (const k of ["killed", "wounded"] as const) { expect(two[k] / one[k], `${r} ${k}`).toBeGreaterThan(1.38); expect(two[k] / one[k], `${r} ${k}`).toBeLessThan(1.62); }
    }
  });
  it("moves no other die of the night", () => { const at = (sitting: boolean, royalists?: number) => raidNightOf({ battery: "brehat", day: 3, weather: WEST, leaders: LEADERS, roused: 0, armed: 0, strength: 1, royalists, sitting }, new Rng(5)); for (const r of [undefined, 50]) expect(at(true, r).dice).toEqual(at(false, r).dice); });
  it("is not made harder twice, by the noise of the first as well as by this", () => {
    const w = week([[BREHAT, "destroyed"]]); w.day = 2; w.log.pop(); const quiet = raidNightFor(w, QUAY); w.attention["saint-quay"] += (0.4 / 3 + 0.05) / 2; const n = raidNightFor(w, QUAY);
    expect(n.sitting).toBeDefined(); expect([n.quiet, n.hold, n.clear, n.danger]).toEqual([quiet.quiet, quiet.hold, quiet.clear, quiet.danger]);
  });
  it("holds at Erquy, left to chance", () => {
    const run = (first: [Choice, Outcome][], royalists?: number) => { let down = 0, lost = 0; for (let s = 1; s <= 4000; s++) { const w = week(first, { seed: s, ...(royalists === undefined ? {} : { royalists: royalistsOf(royalists) }) }); if (first[0]![0].kind === "raid") w.attention.erquy += leftOf("brehat", "destroyed", "erquy", 2); const r = reportDay(w, raid("erquy")), l = w.log.at(-1)!.lost; if (r.outcome === "destroyed") down++; if (l) for (const f of [l.marines, l.seamen, l.royalists]) lost += f ? f.killed + f.wounded : 0; } return { down, lost }; };
    for (const r of [undefined, 0, 60]) { const one = run([[OFFING, "quiet"]], r), two = run([[BREHAT, "destroyed"]], r); expect(two.down / one.down).toBeGreaterThan(0.75); expect(two.down / one.down).toBeLessThan(0.85); /* The officers land few there when they have no soldiers with them, and no more can fall than went. */ expect(two.lost / one.lost, String(r)).toBeGreaterThan(r === 0 ? 1.2 : 1.35); expect(two.lost / one.lost, String(r)).toBeLessThan(1.65); }
  });
  it("on a warned coast is what the warning makes it, and no more", () => { const w = week([[BREHAT, "destroyed"]], { alarmed: true, royalists: royalistsOf(50) }), n = raidNightFor(w, QUAY); expect(n.sitting).toBeUndefined(); expect(n.toll!.warned).toBeDefined(); });
  it("is told of in the evening: that they were sitting up for us, or that they had gone to look for us", () => {
    const told = (first: [Choice, Outcome][], out: Outcome) => { for (let s = 1; s <= 60; s++) { const w = week(first, { seed: s }), r = reportDay(w, QUAY); if (r.outcome === out) return r.words; } throw new Error("never"); };
    expect(told([[BREHAT, "destroyed"]], "beaten-off")).toMatch(/sitting up for us .*Bréhat/); expect(told([[BREHAT, "destroyed"], [show("saint-cast"), "seen"]], "destroyed")).toMatch(/marched off .*Saint-Cast/); expect(told([[OFFING, "quiet"]], "beaten-off")).not.toMatch(/sitting up/);
  });
});

const career = (pilot: "smuggler" | "master" = "master"): Career => ({ ...newCareer("James Darrow"), service: { pilot } }), at = (w: Week, c = career()): Plan[] => proposals(w, companyOf(c, w));
describe("the feint at the council", () => {
  it("is the first lieutenant's plan on the first morning: a raid, the ship shown somewhere else, and a raid at a third place; with other plans beside it", () => {
    const ps = at(week()), [a, b, c] = ps[0]!.aims as { kind: string; district: string }[]; expect(ps[0]!.by).toBe("order"); expect([a, b, c].map((x) => x!.kind)).toEqual(["raid", "show", "raid"]); expect(new Set([a, b, c].map((x) => x!.district)).size).toBe(3);
    expect(ps.length).toBeGreaterThan(1); for (const p of ps.slice(1)) expect(p.aims.length).toBeLessThan(3);
    const said = JSON.stringify(councilOf(week(), companyOf(career(), week())).book.moments.plans); expect(said).toMatch(/send nobody ashore/); expect(said).not.toMatch(/in a hundred|odds|chances|one in/);
  });
  it("after a raid is to show her somewhere else, and then go in again; and the second lieutenant would go straight in", () => {
    for (const out of ["destroyed", "beaten-off"] as const) { const ps = at(week([[BREHAT, out]])); expect(ps[0]).toMatchObject({ by: "order", aims: [{ kind: "show", district: "saint-cast" }, QUAY] }); expect(ps.find((p) => p.by === "french")!.aims[0]).toEqual(QUAY); expect(ps.filter((p) => p.aims[0]!.kind === "show")).toHaveLength(1); }
  });
  it("is put by the master, if the first lieutenant is hurt; and the raid after it by the second lieutenant", () => {
    const officers: Week["officers"] = [{ role: "first-lieutenant", fate: "wounded", until: 9 }], w = week([[BREHAT, "destroyed"]], { officers }), ps = at(w); expect(ps.find((p) => p.by === "master")!.aims).toEqual([show("saint-cast"), QUAY]); expect(ps.find((p) => p.by === "french")!.aims[0]).toEqual(QUAY);
    expect(JSON.stringify(councilOf(w, companyOf(career(), w)).book.moments.plans)).toMatch(/sitting up for us/); const f = week([[BREHAT, "destroyed"], [show("saint-cast"), "seen"]], { officers }); expect(at(f).find((p) => p.by === "french")!.aims[0]).toEqual(QUAY);
  });
  it("she has been shown: he goes on to the second raid, on the last choice of all", () => { expect(at(week([[BREHAT, "destroyed"], [show("saint-cast"), "seen"]]))[0]).toMatchObject({ by: "order", aims: [QUAY] }); });
  it("is of no use on a coast that has been warned, and is not put forward there", () => { for (const p of at(week([], { alarmed: true, royalists: royalistsOf(60) }))) expect(p.aims.some((x) => x.kind === "show" && p.by === "order")).toBe(false); });
  it("goes on by itself from one part to the next, as something that he has yet to agree to", () => { const w = week(), [plan] = at(w); w.plan = plan!; w.log = week([[plan!.aims[0]!, "destroyed"]]).log; w.targets[(plan!.aims[0] as typeof BREHAT).battery] = "destroyed"; w.day = 3; expect(planStands(w)).toMatchObject({ after: true, next: plan!.aims[1] }); });
  it("a raid with no showing between is spoken against, for that", () => {
    const w = week([[BREHAT, "destroyed"]]), c = companyOf(career(), w); expect(objections(w, c, QUAY, "french")[0]).toMatchObject({ why: "sitting-up", sitter: { seat: "order" } }); expect(objections(w, c, QUAY, "order").map((o) => o.why)).toContain("sitting-up");
    const f = week([[BREHAT, "destroyed"], [show("saint-cast"), "seen"]]); expect(objections(f, companyOf(career(), f), QUAY, "french").map((o) => o.why)).not.toContain("sitting-up");
  });
});

describe("a look into a harbour as the showing, at the council", () => {
  const LOOK: Choice = { kind: "look", district: "saint-cast", harbour: "saint-cast" }, looked = () => week([[BREHAT, "destroyed"], [LOOK, "looked"]]);
  it("the first lieutenant goes on to the second raid after it, says that they have gone to look for her there, and nobody speaks of sitting up", () => {
    const w = looked(), c = companyOf(career(), w); expect(at(w)[0]).toMatchObject({ by: "order", aims: [QUAY] }); expect(objections(w, c, QUAY, "french").map((o) => o.why)).not.toContain("sitting-up");
    expect(JSON.stringify(councilOf(w, c).book.moments.plans)).toMatch(/Saint-Cast/);
  });
  it("and while they are sitting up, what is said against a look at a third place is not that it wakes them, for that is what it is worth", () => {
    const w = week([[BREHAT, "destroyed"]]), c = companyOf(career(), w); expect(objections(w, c, LOOK, "french").map((o) => o.why)).not.toContain("wakes-them");
    expect(objections(week(), companyOf(career(), week()), LOOK, "french").map((o) => o.why)).toContain("wakes-them");
    // Where they had been sitting up already, or where she means to go in next, it draws nobody away.
    expect(objections(w, c, { kind: "look", district: "brehat", harbour: "brehat" }, "french").map((o) => o.why)).toContain("wakes-them");
  });
});

describe("at the chart, with no council held", () => {
  const flow = (w: Week): WeekFlow => { const { flow: f } = openWeek(1); f.week = w; return f; }, said = (f: WeekFlow, line: string) => weekLine(f, line).lines.join(" ").replace(/\s+/g, " ");
  it("a raid with no showing between has the first lieutenant's word before it is settled, once, today or tomorrow", () => {
    const f = flow(week([[BREHAT, "destroyed"]])); expect(said(f, "raid saint-quay")).toMatch(/They know at every battery .*Bréhat.*Will you settle/); expect(weekOpen(f)!.question!.words.join(" ")).toMatch(/every battery/); said(f, "back"); expect(said(f, "raid saint-quay")).not.toMatch(/every battery/);
    const far = flow(week([[QUAY, "destroyed"]], { station: "saint-cast" })), first = said(far, "raid bréhat"); expect(first).toMatch(/every battery/); expect(first).toMatch(/1\. Go on with it all the same/); expect(said(far, "1")).toMatch(/off it at daylight/);
  });
  it("nor is it said when he has heard it at the council", () => {
    const w = week([[BREHAT, "destroyed"]]), it = councilOf(w, companyOf(career(), w)), p = begin(it.book), k = it.book.moments.table!.says!.findIndex((x) => x.act === "advise") + 1, leave = it.book.moments.plans!.says!.findIndex((x) => x.act === "leave") + 1;
    councilClosed(w, it, play(p, [k, leave])); expect(said(flow(w), "raid saint-quay")).not.toMatch(/every battery on/);
  });
  it("he says that a look into a harbour would serve as well as a showing, and says nothing when there has been one", () => {
    expect(said(flow(week([[BREHAT, "destroyed"]])), "raid saint-quay")).toMatch(/look into a harbour there/);
    expect(said(flow(week([[BREHAT, "destroyed"], [{ kind: "look", district: "saint-cast", harbour: "saint-cast" }, "looked"]])), "raid saint-quay")).not.toMatch(/every battery/);
  });
  it("nor when she has been shown", () => { expect(said(flow(week([[BREHAT, "destroyed"], [show("saint-cast"), "seen"]])), "raid saint-quay")).not.toMatch(/every battery/); });
});

describe("the feint as a whole week", () => {
  it("can be done, by the weather that the weeks have, in most of them", () => {
    let raids = 0; const N = 200;
    for (let s = 1; s <= N; s++) { const w = createWeek(s, 28, { three: true, royalists: royalistsOf(120) }), plan = at(w).find((p) => p.aims.length === 3); if (!plan) continue; for (const c of plan.aims) if (morningChoices(w).some((x) => JSON.stringify(x) === JSON.stringify(c))) giveChoice(w, c); if (w.log.filter((l) => l.choice.kind === "raid" && l.raid).length === 2) raids++; }
    expect(raids / N).toBeGreaterThan(0.6);
  });
});
