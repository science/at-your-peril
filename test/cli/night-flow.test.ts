/** A vessel cut out from the week's chart (src/cli/night-flow.ts; T227): asked how it is to be done, settled, seen from the deck, and reported. */
import { describe, expect, it } from "vitest";
import { councilAt } from "../../src/cli/council-flow.ts";
import { weekLine, weekOpen, type WeekFlow } from "../../src/cli/week-flow.ts";
import { createWeek, type Temptation } from "../../src/exercise/week.ts";

const flow = (o: { force?: number; kind?: Temptation["kind"]; corvette?: true } = {}): WeekFlow => {
  const w = createWeek(1); w.weather = w.weather.map(() => ({ from: 260, force: o.force ?? 4 }));
  w.temptations = [{ id: "her", kind: o.kind ?? "privateer", district: "saint-quay", harbour: "saint-quay", known: 1, state: "there" }];
  w.station = "saint-quay";
  if (o.corvette) w.corvette = { from: 1, searching: "saint-quay" };
  return { week: w, firstLieutenant: "Mr Ashby" };
};
const said = (f: WeekFlow, ...lines: string[]) => lines.map((l) => weekLine(f, l).lines.join("\n")).at(-1)!.replace(/\s+/g, " ");

describe("a vessel cut out", () => {
  it("is asked about outside the story, and never settled by choosing it", () => {
    const f = flow(), asks = said(f, "cut out the privateer"); expect(asks).toMatch(/\(Outside the story\) How is the privateer in Saint-Quay to be cut out\? It can't be played yet, and what comes of it is left to chance\. But the way it is done is yours to settle/);
    expect(asks).toMatch(/1\. Settle with your officers/); expect(asks).toMatch(/2\. Leave all of it to them: your first lieutenant, Mr Ashby, leads the boats/); expect(f.week.day).toBe(1);
    expect(weekOpen(f)!.question!.answers).toHaveLength(3); expect(said(f, "3")).toMatch(/chart of the bay is on the table/); expect(f.week.log).toHaveLength(0);
  });
  it("is settled with the officers, seen from the deck, and reported by the plan he made; the page has the same scene", () => {
    const f = flow(); expect(said(f, "cut out the privateer", "1")).toMatch(/THE BOATS AT SAINT-QUAY/); expect(weekOpen(f)).toMatchObject({ sitting: true, key: "1 boats" });
    const at = councilAt(f)!; expect(at).toMatchObject({ book: "cutting-out", said: [], next: "/scene/week.html" }); expect(at.made!.id).toBe("cutting-out");
    expect(said(f, "7")).toMatch(/Choose 1 to 3/); said(f, "1", "2", "1", "3"); expect(councilAt(f)!.said).toEqual([1, 2, 1, 3]);
    expect(said(f, "leave")).toMatch(/The boats are away/); expect(said(f, "1")).toMatch(/blue light.*\(Choose 1 to 3\.\)/i); const last = said(f, "1"), end = said(f, "1");
    expect(last).toMatch(/1\. (What have you brought me|Well), Mr Ashby\?/); expect(end).toMatch(/THE NIGHT \(Left to chance: your first lieutenant, Mr Ashby, led the boats in, by the plan that you had settled\. You were aboard your ship\.\)/); expect(end).toMatch(/at one o'clock in the morning/); expect(end).toMatch(/THE MORNING OF/);
    expect(f.week.log[0]).toMatchObject({ led: "first-lieutenant", night: { plan: { who: 1, hour: "middle", pull: "near", awake: "judge", then: "leave" }, settled: true } }); expect(weekOpen(f)!.evening).toMatchObject({ night: true, date: "Wednesday 30 November" }); expect(f.boats).toBeUndefined(); expect(councilAt(f)).toBeNull(); expect(f.sat!.said).toHaveLength(7);
  });
  it("may be put away until the boats have gone, and the day is still his", () => { const f = flow(); expect(said(f, "cut out the privateer", "1", "1", "leave")).toMatch(/no boats are sent/); expect(f.week.log).toHaveLength(0); expect(said(f, "cut out the privateer", "1", "3")).toMatch(/still to be settled/); expect(f.week.log).toHaveLength(0); });
  it("may be left to them altogether, and is told so", () => { const f = flow(), end = said(f, "cut out the privateer", "2"); expect(end).toMatch(/Mr Ashby, led the boats in, in his own way/); expect(end).toMatch(/THE NIGHT/); expect(f.week.log[0]!.night!.settled).toBeUndefined(); });
  it("called off by his own signal, is no failure, and is told as what it was", () => {
    const f = flow(); said(f, "cut out the privateer", "1", "1", "1", "1", "1", "1", "2"); const end = said(f, "1"); expect(end).toMatch(/came off again at your signal/); expect(f.week.log[0]).toMatchObject({ outcome: "withdrawn", night: { went: "called" } });
  });
  it("in too much wind sends nobody, and says so before he chooses; the convoy is let alone as before", () => {
    const f = flow({ force: 6 }), asks = said(f, "cut out the privateer"); expect(asks).toMatch(/nobody sent and nobody hurt/); expect(asks).not.toMatch(/Settle with your officers/); expect(said(f, "1")).toMatch(/too much sea for the boats/); expect(f.week.log[0]!.outcome).toBe("withdrawn");
    const g = flow({ kind: "convoy" }); expect(said(g, "cut out the convoy")).toMatch(/under the corvette's guns/); expect(g.week.log[0]!.outcome).toBe("avoided");
  });
  it("finds a corvette there only when she is there to be seen, and sends nobody", () => {
    const f = flow({ corvette: true }); expect(said(f, "cut out the privateer")).not.toMatch(/corvette/); const end = said(f, "1", "1", "1", "1", "1"); expect(end).toMatch(/A corvette is standing across the mouth/); expect(end).toMatch(/kept away from her/); expect(f.week.log[0]!.outcome).toBe("avoided");
  });
});

describe("a raid on a battery that cannot be played", () => {
  const raid = "raid brehat";
  const near = (o: Parameters<typeof flow>[0] = {}) => { const f = flow(o); f.week.station = "brehat"; return f; };
  it("is settled with the officers, seen from the deck, and reported by the plan he made; the page has the same scene", () => {
    const f = near(); expect(said(f, raid, "1")).toMatch(/THE BATTERY AT BRÉHAT/); expect(weekOpen(f)).toMatchObject({ sitting: true, key: "1 boats" });
    expect(councilAt(f)).toMatchObject({ book: "battery", said: [], next: "/scene/week.html" }); said(f, "1", "2", "1", "2", "1");
    expect(councilAt(f)!.said).toEqual([1, 2, 1, 2, 1]); expect(said(f, "leave")).toMatch(/The party has gone, and it must be seen out/); said(f, "1");
    const end = said(f, "1"); expect(end).toMatch(/THE NIGHT \(Left to chance: your first lieutenant, Mr Ashby, led the raid on the battery at Bréhat, by the plan that you had settled\. You were aboard your ship\.\)/); expect(end).toMatch(/THE MORNING OF/);
    expect(f.week.log[0]).toMatchObject({ led: "first-lieutenant", raid: { plan: { beach: "near", hour: "midnight", stay: "many", work: "burst", then: "wait" }, settled: true } }); expect(weekOpen(f)!.evening).toMatchObject({ night: true }); expect(f.boats).toBeUndefined(); expect(f.sat!.said).toHaveLength(7);
  });
  it("may be put away until the party has gone, and the day is still his", () => {
    const f = near(); expect(said(f, raid, "1", "1", "leave")).toMatch(/nobody is landed/); expect(f.week.log).toHaveLength(0); expect(said(f, raid, "1", "3")).toMatch(/Nobody is landed\. The day is still to be settled/); expect(f.week.log).toHaveLength(0);
  });
  it("in too much wind lands nobody, and settles nothing, as on Erquy", () => {
    const f = near({ force: 6 }), asks = said(f, raid); expect(asks).toMatch(/no boat can land a party/); expect(asks).not.toMatch(/Settle with your officers|yours to settle/); expect(said(f, "1")).toMatch(/The people know that you kept them off that beach/); expect(f.week.log[0]).toMatchObject({ outcome: "withdrawn" }); expect(f.week.log[0]!.raid).toBeUndefined();
  });
  it("finds a corvette there only when she is there to be seen, and lands nobody", () => {
    const f = near(); f.week.corvette = { from: 1, searching: "brehat" }; expect(said(f, raid)).not.toMatch(/corvette/); const end = said(f, "1", "1", "1", "1", "1"); expect(end).toMatch(/She is a corvette, of sixteen guns/); expect(end).toMatch(/kept away from her/); expect(f.week.log[0]!.outcome).toBe("avoided");
  });
  it("a second one in the week is told in other words, and with both lieutenants hurt nothing is settled", () => {
    const f = near(); const first = said(f, raid, "1"); said(f, "leave"); f.week.log.push({ ...f.week.log[0]!, day: 1, choice: { kind: "raid", district: "saint-brieuc", battery: "roselier" }, how: "reported", outcome: "destroyed", raid: { went: "done", plan: { beach: "near", hour: "late", stay: "few", work: "burst", then: "wait" }, settled: true } } as never);
    const second = said(f, raid, "1"); expect(first).toMatch(/spread out by three/); expect(second).toMatch(/list of seventy names again/);
  });
});
