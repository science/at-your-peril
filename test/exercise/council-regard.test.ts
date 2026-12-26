/** What a council changes in the men who sat at it (docs/design/the-council.md, C5; Decided 3; T227): judged by the result, and written in the career's log. */
import { describe, expect, it } from "vitest";
import { because, faultsIn, knownTo } from "../../src/exercise/career-log.ts";
import { acquaintance, newCareer, type Career } from "../../src/exercise/career.ts";
import { RENOUF } from "../../src/exercise/jersey.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { settled, type Plan } from "../../src/exercise/council-plans.ts";
import { raidEnded, weekKept } from "../../src/exercise/service.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";
import { raidPlayed, reportDay, type Choice } from "../../src/exercise/week-day.ts";

const RAID = { kind: "raid", district: "brehat", battery: "brehat" } as const, LOOK: Choice = { kind: "look", district: "saint-quay", harbour: "saint-quay" };
const M = { seat: "master", name: "Mr Penhallow", role: "master" } as const, ashby = (aims: Choice[]): Plan => ({ by: "order", name: "Mr Ashby", role: "first-lieutenant", aims, day: 1 });
const came = (state: "destroyed" | "standing") => ({ ended: "back" as const, state, killed: 0, wounded: 0, missing: 0 });
function fresh(): { c: Career; w: Week } { const w = createWeek(1); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); w.temptations = []; return { c: { ...newCareer("James Darrow"), service: { part: "week", week: w, pilot: "smuggler" } }, w }; }
const regard = (c: Career, role: string) => c.people.find((p) => p.role === role)!.regard;

describe("how the officers take it", () => {
  it("to hear them, and to settle on a thing, moves nobody", () => {
    const { c, w } = fresh(); settled(w, ashby([RAID]), [M]); const out = weekKept(c, w);
    expect(out.people).toEqual(c.people); expect(out.log).toEqual(c.log); reportDay(w, { kind: "offing" }); expect(weekKept(out, w).people).toEqual(c.people);
  });
  it("a man trusted and proved right grows, once, though the week be kept many times", () => {
    const { c, w } = fresh(); settled(w, ashby([RAID]), [M]); raidPlayed(w, RAID, came("destroyed")); let out = weekKept(c, w); out = weekKept(out, w); out = weekKept(out, w);
    expect(regard(out, "first-lieutenant")).toBe(regard(c, "first-lieutenant") + 1); expect(regard(out, "master")).toBe(regard(c, "master")); expect(faultsIn(out)).toEqual([]);
    expect(because(out, "first-lieutenant").at(-1)!.event).toMatchObject({ kind: "counsel", when: "a-particular-service", facts: { heeded: true, right: true, day: 1 } });
  });
  it("a man who was not heeded and is proved right remembers it; and he whose plan failed is not punished", () => {
    const { c, w } = fresh(); settled(w, ashby([RAID]), [M]); raidPlayed(w, RAID, came("standing")); const out = weekKept(c, w);
    expect(regard(out, "master")).toBe(regard(c, "master") - 1); expect(regard(out, "first-lieutenant")).toBe(regard(c, "first-lieutenant")); expect(faultsIn(out)).toEqual([]);
    expect(knownTo(out, "first-lieutenant").some((k) => k.event.kind === "counsel" && k.event.facts!.right === false)).toBe(true);
  });
  it("no man moves more than once each way in a week", () => {
    const { c, w } = fresh(); let out = c;
    for (const battery of [["brehat", "brehat"], ["saint-quay", "saint-quay"]] as const) { const aim: Choice = { kind: "raid", district: battery[0], battery: battery[1] }; settled(w, { ...ashby([aim]), day: w.day }, []); raidPlayed(w, aim, came("destroyed")); out = weekKept(out, w); }
    expect(regard(out, "first-lieutenant")).toBe(regard(c, "first-lieutenant") + 1); expect(out.log.events.filter((e) => e.kind === "counsel")).toHaveLength(2);
  });
  it("the pilot is judged like the rest, and a raid played on deck is judged as one left to chance", () => {
    const { c, w } = fresh(); w.temptations = [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "there" }]; const met = applyEffects(c, [{ meet: RENOUF }], "a-particular-service");
    settled(w, { by: "pilot", name: "Renouf", aims: [LOOK], day: 1 }, []); reportDay(w, LOOK); const out = weekKept(met, w); expect(acquaintance(out, "renouf")!.regard).toBe(acquaintance(met, "renouf")!.regard + 1); expect(faultsIn(out)).toEqual([]);
    const o = fresh(); settled(o.w, ashby([RAID]), [M]); const day = { ...o.c, service: { ...o.c.service, week: o.w, pending: { choice: RAID, night: false } } } as Career;
    expect(regard(raidEnded(day, came("standing")), "master")).toBe(regard(o.c, "master") - 1);
  });
});
