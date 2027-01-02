/**
 * The plans put forward at the council, what is said against them, how one stands from morning to morning, and who is proved right (docs/design/the-council.md, C3 and C5;
 * Decided 3 and 4; T227).
 */
import { describe, expect, it } from "vitest";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { agreeNext, judged, objections, planStands, proposals, settled, type Plan } from "../../src/exercise/council-plans.ts";
import { standsReport } from "../../src/exercise/council-words.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { endDay, morningChoices, raidPlayed, reportDay, type Choice } from "../../src/exercise/week-day.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";
import { reachable } from "../../src/exercise/week-bay.ts";

function westerly(seed = 1, temptations: Week["temptations"] = []): Week {
  const w = createWeek(seed); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); w.temptations = temptations; return w;
}
const career = (pilot: "smuggler" | "master" = "master"): Career => ({ ...newCareer("James Darrow"), service: { pilot } });
const at = (w: Week, c = career()) => proposals(w, companyOf(c, w));
const BREHAT: Choice = { kind: "raid", district: "brehat", battery: "brehat" }, QUAY: Choice = { kind: "raid", district: "saint-quay", battery: "saint-quay" }, OFFING: Choice = { kind: "offing" };
const PRIVATEER = { id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "there" } as const;
const plan = (aims: Choice[], o: Partial<Plan> = {}): Plan => ({ by: "order", name: "Mr Ashby", role: "first-lieutenant", aims, day: 1, ...o });

describe("the plans put forward", () => {
  it("are two or three, each another man's, and no two begin alike, on every morning of many weeks, whatever is done", () => {
    for (let s = 1; s <= 60; s++) {
      const w = createWeek(s), c = career(s % 2 ? "smuggler" : "master");
      while (w.day <= 6) {
        const ps = at(w, c), first = ps.map((p) => JSON.stringify(p.aims[0]));
        expect(ps.length, `seed ${s}, day ${w.day}`).toBeGreaterThanOrEqual(2); expect(ps.length).toBeLessThanOrEqual(3);
        expect(new Set(first).size, first.join()).toBe(ps.length); expect(new Set(ps.map((p) => p.by)).size).toBe(ps.length);
        for (const p of ps) expect(morningChoices(w), `seed ${s}, day ${w.day}: ${JSON.stringify(p)}`).toContainEqual(planStands(w, p)!.today);
        const cs = morningChoices(w); reportDay(w, cs[(s * 7 + w.day) % cs.length]!);
      }
    }
  });
  it("the first lieutenant's is a battery far from the cove, and the second's is to go and look", () => {
    const ps = at(westerly());
    expect(ps[0]).toMatchObject({ by: "order", aims: [{ kind: "raid", district: expect.stringMatching(/brehat|saint-quay/) }, { kind: "raid" }] });
    expect(ps.find((p) => p.by === "french")!.aims[0]!.kind).toBe("look");
  });
  it("the pilot would go where he heard of a vessel, until somebody has looked", () => {
    const w = westerly(1, [{ ...PRIVATEER }]), c = career("smuggler"), look = { kind: "look", district: "saint-quay", harbour: "saint-quay" } as const;
    const his = Array.from({ length: 20 }, (_, i) => { const x = westerly(i + 1, [{ ...PRIVATEER }]); return at(x, c).find((p) => p.by === "pilot"); });
    expect(his.some((p) => JSON.stringify(p?.aims[0]) === JSON.stringify(look))).toBe(true);
    reportDay(w, look); expect(at(w, c).some((p) => p.by === "pilot" && JSON.stringify(p.aims[0]) === JSON.stringify(look))).toBe(false);
    expect(at(w, c).find((p) => p.by === "french")!.aims[0]).toEqual({ kind: "take", district: "saint-quay", temptation: "privateer" });
  });
  it("with every place out of reach, the master would begin tonight, and the first lieutenant wait for the wind", () => {
    const w = westerly(); w.weather[0] = { from: 187, force: 2 };
    expect(morningChoices(w).every((c) => c.kind === "offing" || c.kind === "stand")).toBe(true);
    const ps = at(w), master = ps.find((p) => p.by === "master")!, order = ps.find((p) => p.by === "order")!;
    expect(planStands(w, master)).toMatchObject({ state: "wait", why: "far", today: { kind: "stand" } }); expect(order.aims[0]).toEqual(OFFING);
  });
  it("in a westerly gale the master would anchor, and with the wind on the land keep the sea; with many hurt the surgeon asks for a quiet day", () => {
    const gale = westerly(); gale.weather[0] = { from: 270, force: 6, blow: true }; expect(at(gale).find((p) => p.by === "master")!.aims[0]).toEqual({ kind: "anchorage" });
    const lee = westerly(); lee.weather[0] = { from: 0, force: 6, blow: true }; expect(at(lee).find((p) => p.by === "master")!.aims[0]).toEqual(OFFING);
    const hurt = westerly(); hurt.wounded = 4; expect(at(hurt).find((p) => p.by === "surgeon")!.aims[0]).toEqual(OFFING);
  });
});

describe("what is said against one", () => {
  const first = (w: Week, aim: Choice, by: Plan["by"] = "captain") => objections(w, companyOf(career(), w), aim, by)[0];
  it("is for a reason in the state, from the man whose matter it is, and never from him who proposed it", () => {
    const w = westerly(); expect(first(w, { kind: "raid", district: "frehel", battery: "la-latte" })).toMatchObject({ why: "near-the-cove", sitter: { seat: "order" } });
    expect(first(w, { kind: "show", district: "saint-cast" })).toMatchObject({ why: "only-paint", sitter: { seat: "french" } });
    const rough = westerly(); rough.weather[0] = { from: 270, force: 6 }; expect(first(rough, QUAY)).toMatchObject({ why: "no-landing", sitter: { seat: "master" } });
    for (let s = 1; s <= 40; s++) { const x = createWeek(s); for (const p of at(x)) { const os = objections(x, companyOf(career(), x), p.aims[0]!, p.by); expect(os.length, JSON.stringify(p)).toBeGreaterThan(0); expect(os.map((o) => o.sitter.seat)).not.toContain(p.by); } }
  });
});

describe("a plan from morning to morning", () => {
  it("stands while it can be done; waits on the wind; and goes on to its next part when the first is done", () => {
    const w = westerly(); w.plan = plan([BREHAT, QUAY]);
    expect(planStands(w)).toMatchObject({ state: "stands", today: BREHAT });
    raidPlayed(w, BREHAT, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 }); expect(planStands(w)).toMatchObject({ state: "stands", today: QUAY });
    w.weather[1] = { from: 0, force: 5 }; expect(planStands(w)).toMatchObject({ state: "wait", why: "lee-shore", today: OFFING });
    w.weather[1] = { from: 270, force: 6 }; expect(planStands(w)).toMatchObject({ state: "wait", why: "no-landing" });
    w.weather[1] = { from: 270, force: 4 }; raidPlayed(w, QUAY, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 }); expect(planStands(w)).toMatchObject({ state: "done", today: OFFING });
  });
  it("waits for the sea to cut a vessel out, as it does to land (T236)", () => {
    const w = westerly(1, [{ ...PRIVATEER, known: 1 }]); w.plan = plan([{ kind: "take", district: "saint-quay", temptation: "privateer" }]);
    w.weather[0] = { from: 270, force: 4 }; expect(planStands(w)).toMatchObject({ state: "stands" });
    w.weather[0] = { from: 270, force: 6 }; const s = planStands(w)!; expect(s).toMatchObject({ state: "wait", why: "no-landing" });
    expect(standsReport(w, s, "First lieutenant")).toMatch(/must wait for the sea to go down, sir\./);
  });
  it("is off when they are beaten off, or the corvette is there; and in doubt when there is news of soldiers", () => {
    const w = westerly(); w.plan = plan([BREHAT]); raidPlayed(w, BREHAT, { ended: "back", state: "standing", killed: 1, wounded: 1, missing: 0 }); expect(planStands(w)).toMatchObject({ state: "broken", why: "beaten" });
    const v = westerly(); v.plan = plan([QUAY]); endDay(v, { kind: "show", district: "saint-quay" }, "reported", "avoided", "x", { corvette: true }); expect(planStands(v)).toMatchObject({ state: "broken", why: "corvette" });
    const u = westerly(); u.plan = plan([QUAY]); u.day = 2; u.known.push({ day: 1, how: "fisherman", about: "saint-quay", text: "x" }); expect(planStands(u)).toMatchObject({ state: "doubt", why: "soldiers", today: QUAY });
  });
  it("to look into a harbour goes on to cutting out what is found there, and never a convoy under a corvette", () => {
    const look: Choice = { kind: "look", district: "saint-quay", harbour: "saint-quay" }, w = westerly(1, [{ ...PRIVATEER }]); w.plan = plan([look]); reportDay(w, look);
    expect(planStands(w)).toMatchObject({ state: "stands", today: { kind: "take", temptation: "privateer" } });
    const v = westerly(1, [{ id: "convoy", kind: "convoy", district: "saint-quay", harbour: "saint-quay", state: "there" }]); v.plan = plan([look]); reportDay(v, look); expect(planStands(v)).toMatchObject({ state: "done" });
  });
  it("is too late on the last morning for anything that makes a noise", () => { const w = westerly(); w.plan = plan([BREHAT]); w.day = 6; expect(planStands(w)).toMatchObject({ state: "broken", why: "late", today: OFFING }); });
  it("has a next thing in it that he was told of and never asked to agree to, which is offered him and is not called settled until he has said yes", () => {
    const w = westerly(), look: Choice = { kind: "look", district: "saint-quay", harbour: "saint-quay" }; w.plan = plan([BREHAT, QUAY]); expect(planStands(w)!.after).toBeUndefined();
    raidPlayed(w, BREHAT, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 }); const s = planStands(w)!; expect(s).toMatchObject({ after: true, next: QUAY });
    expect(standsReport(w, s, "First lieutenant")).toBe("First lieutenant: What we settled is done, sir. I'd go in against the battery at Saint-Quay next, if you'd have it so."); expect(standsReport(w, s, "Master")).toMatch(/Mr Ashby would go in/);
    agreeNext(w); expect(planStands(w)!.after).toBeUndefined(); expect(standsReport(w, planStands(w)!, "First lieutenant")).toMatch(/What we settled stands/);
    const v = westerly(1, [{ ...PRIVATEER }]); v.plan = plan([look], { by: "french", name: "Mr Lisle", role: "second-lieutenant" }); reportDay(v, look); expect(planStands(v)).toMatchObject({ after: true, next: { kind: "take" } }); expect(standsReport(v, planStands(v)!, "First lieutenant")).toMatch(/is done, sir\. Mr Lisle would cut out the privateer lugger/);
    const u = westerly(); u.plan = plan([BREHAT, QUAY]); raidPlayed(u, BREHAT, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 }); u.weather[1] = { from: 270, force: 6 }; expect(standsReport(u, planStands(u)!, "First lieutenant")).toMatch(/next, when the sea has gone down/);
    raidPlayed(u, QUAY, { ended: "back", state: "standing", killed: 0, wounded: 0, missing: 0 }); expect(planStands(u), "what was not settled cannot be off").toMatchObject({ state: "done" });
  });
  it("there is none before one is settled", () => { expect(planStands(westerly())).toBeNull(); });
});

describe("who is proved right", () => {
  const sitter = { seat: "master", name: "Mr Penhallow", role: "master" } as const;
  it("a man whose plan was taken and came off is trusted and proved right; hearing him and doing otherwise is nothing", () => {
    const w = westerly(); settled(w, plan([BREHAT, QUAY]), [sitter]);
    reportDay(w, OFFING); expect(judged(w)).toEqual([]);
    raidPlayed(w, BREHAT, { ended: "back", state: "destroyed", killed: 0, wounded: 0, missing: 0 });
    expect(judged(w)).toEqual([{ who: { seat: "order", name: "Mr Ashby", role: "first-lieutenant" }, heeded: true, right: true, day: 2, aim: BREHAT, outcome: "destroyed" }]);
    expect(judged(w), "once").toEqual([]);
  });
  it("a man who spoke against it, and was not heeded, is proved right when it fails; and he who proposed it was wrong", () => {
    const w = westerly(); settled(w, plan([BREHAT]), [sitter]); raidPlayed(w, BREHAT, { ended: "back", state: "standing", killed: 1, wounded: 0, missing: 0 });
    expect(judged(w).map((j) => [j.who.name, j.heeded, j.right])).toEqual([["Mr Penhallow", false, true], ["Mr Ashby", true, false]]);
    expect(w.counsel!.at(-1)!.came).toBe("wrong");
  });
  it("the captain's own plan, when it fails, proves right those who spoke against it", () => {
    const w = westerly(); settled(w, { by: "captain", name: "Darrow", aims: [BREHAT], day: 1 }, [sitter]); raidPlayed(w, BREHAT, { ended: "back", state: "standing", killed: 0, wounded: 0, missing: 0 });
    expect(judged(w).map((j) => j.who.name)).toEqual(["Mr Penhallow"]);
  });
  it("a look that finds nothing proves its man wrong, and one that finds a vessel, right", () => {
    const look: Choice = { kind: "look", district: "saint-quay", harbour: "saint-quay" }, him = { by: "pilot", name: "Renouf" } as const;
    const w = westerly(1, [{ ...PRIVATEER }]); settled(w, { ...him, aims: [look], day: 1 }, []); reportDay(w, look); expect(judged(w)[0]).toMatchObject({ who: { name: "Renouf" }, heeded: true, right: true });
    const v = westerly(); settled(v, { ...him, aims: [look], day: 1 }, [sitter]); reportDay(v, look); expect(judged(v), "nobody is proved right by a quiet harbour").toEqual([expect.objectContaining({ who: expect.objectContaining({ name: "Renouf" }), right: false })]);
  });
});

describe("a place that she cannot reach by dark", () => {
  it("is spoken against for the night that it would take, and never as if she would be there with the last of the light", () => {
    let seen = 0;
    for (let s = 1; s <= 30; s++) { const w = createWeek(s), co = companyOf(career(), w); for (const d of ["brehat", "saint-quay", "saint-cast"] as const) {
      const far = !reachable(w.station, w.weather[w.day - 1]!).includes(d), whys = objections(w, co, { kind: "show", district: d }, "french").map((o) => o.why); expect(whys.includes("all-night"), `seed ${s}, ${d}`).toBe(far); if (far) { seen++; expect(whys).not.toContain("long-way"); }
    } }
    expect(seen).toBeGreaterThan(5);
  });
});

describe("a raid left to chance on the night's own table (T227)", () => {
  const how = { beach: "near", hour: "midnight", stay: "few", work: "spike", then: "wait" } as const;
  const after = (outcome: "spiked" | "withdrawn", went: "done" | "lost" | "called") => { const w = westerly(); settled(w, plan([BREHAT, QUAY]), []); endDay(w, BREHAT, "reported", outcome, "", undefined, "first-lieutenant", { raid: { went, plan: how } }); return w; };
  it("the guns once spiked, the plan goes on to its next part, and nobody proposes the same place again", () => {
    const w = after("spiked", "done"); expect(planStands(w)).toMatchObject({ after: true, next: QUAY });
    expect(proposals(w, companyOf(null, w)).flatMap((p) => p.aims)).not.toContainEqual(BREHAT);
  });
  it("a party that lost its way, or was called off, is nobody's bad advice", () => { for (const went of ["lost", "called"] as const) expect(judged(after("withdrawn", went)), went).toEqual([]); });
});

describe("a harbour that the captain looked into without making her out (T312)", () => {
  it("nobody says that they know what was there, till it has been looked into again to better purpose", () => {
    const w = createWeek(3), aim = { kind: "look", district: "saint-quay", harbour: "binic" } as const, whys = () => objections(w, companyOf(career(), w), aim, "captain").map((o) => o.why);
    const look = { choice: aim, outcome: "looked", day: 1, missed: true }; w.log.push(look as unknown as Week["log"][number]); w.day = 2; expect(whys()).not.toContain("seen-already");
    w.log.push({ ...look, missed: undefined } as unknown as Week["log"][number]); expect(whys()).toContain("seen-already");
  });
});
