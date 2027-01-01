/** What a look at a landing tells him (docs/design/the-weeks-plan-as-built.md, "What a look finds"; T311): the user looked at Bréhat from well out, and was told nothing. */
import { describe, expect, it } from "vitest";
import { notesOf } from "../../src/exercise/council-notes.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import type { DistrictId } from "../../src/exercise/week-bay.ts";
import { carryOn } from "../../src/exercise/week-carry.ts";
import { reportDay } from "../../src/exercise/week-day.ts";
import { foundAt, tellLooks } from "../../src/exercise/week-look.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";

const PLACES = ["brehat", "saint-quay", "saint-brieuc", "erquy", "frehel"] as const, FROM = ["far", "near"] as const;
/** She lies off it at nine on the second morning, and looks. */
function looked(d: DistrictId, from: "far" | "near", o: { force?: number; awake?: number; at?: number; before?: (w: Week) => void } = {}): Week {
  const w = createWeek(3, 28, { hours: true, royalists: royalistsOf(120) }); w.weather = w.weather.map(() => ({ from: 247, force: o.force ?? 3 })); w.day = 2; w.station = d; w.hours!.at = o.at ?? 33; w.attention[d] = o.awake ?? 0; o.before?.(w);
  w.hours!.legs = [{ kind: "look", district: d, from }]; expect(carryOn(w, (c) => reportDay(w, c)).why).toBe("told"); return w;
}
const told = (w: Week) => w.hours!.told!.join("\n"), sentences = (s: string) => s.split(/[.?!](?:\s|$)/).filter((x) => x.trim()).length;

describe("what a look at a landing finds", () => {
  it("at each place the beach, the water, the way up with its time, the battery, and what the first lieutenant thinks of it; in six sentences, and in other words at each", () => {
    for (const from of FROM) {
      const all = PLACES.map((d) => told(looked(d, from)));
      for (const t of all) { expect(sentences(t), t).toBeLessThanOrEqual(6); expect(t).toMatch(/^First lieutenant: .*\nMaster: .*(surf|swell).*\nFirst lieutenant: .*(minutes|quarter of an hour).* guns?\b.*\bI\b/s); expect(t).not.toMatch(/\d/); }
      for (const part of [1, 2]) expect(new Set(all.map((t) => t.split("\n")[part])).size).toBe(PLACES.length);
    }
  });
  it("from well out counts neither guns nor men, and says so; from close in, both, and the land side", () => {
    for (const d of PLACES) {
      expect(told(looked(d, "far"))).toMatch(/couldn't count its guns from there, nor see the land side of it, nor how many men/); expect(told(looked(d, "far"))).not.toMatch(/two guns|three guns|soldiers turned out/);
      expect(told(looked(d, "near"))).toMatch(d === "erquy" ? /counted three guns/ : /counted two guns.*on the land side/);
    }
  });
  it("from well out does not let him guess how awake they are, which cannot be seen from there", () => {
    for (const d of PLACES) { const [a, b] = [0, 1].map((awake) => looked(d, "far", { awake })), noticed = (w: Week) => w.log.at(-1)!.noticed; expect(noticed(a!)).toBe(noticed(b!)); expect(told(a!)).toBe(told(b!)); }
  });
  it("from close in, the first lieutenant likes it less with soldiers awake there", () => {
    expect(told(looked("brehat", "near"))).toMatch(/saw no soldiers.*I like it, sir/s); expect(told(looked("brehat", "near", { awake: 1 }))).toMatch(/company of soldiers turned out.*I don't like it now, sir/s);
  });
  it("tells the sea of that day, and the tide of that hour", () => {
    expect(told(looked("brehat", "far", { force: 5 }))).toMatch(/a sea running on the beach/); expect(told(looked("brehat", "far", { force: 6 }))).toMatch(/too much sea on the shore for any boat to land.*I'd not put a boat in there today/s);
    const tides = new Set([33, 34, 35, 36, 37, 38].map((at) => /it was (dry|covered)/.exec(told(looked("saint-brieuc", "far", { at })))?.[1])); expect(tides).toEqual(new Set(["dry", "covered"]));
  });
  it("of a battery that is gone, or that has beaten them, says that", () => {
    const raid = (outcome: "destroyed" | "beaten-off") => (w: Week) => { w.log.push({ day: 1, at: 20, until: 24, choice: { kind: "raid", district: "brehat", battery: "brehat" }, how: "reported", outcome, words: "" }); if (outcome === "destroyed") w.targets.brehat = "destroyed"; };
    const gone = told(looked("brehat", "far", { before: raid("destroyed") })); expect(gone).toMatch(/nothing left there to land for/); expect(gone).not.toMatch(/count its guns/);
    expect(told(looked("brehat", "near", { before: raid("beaten-off") }))).toMatch(/beaten us off from there once/);
  });
});

describe("and keeps of it", () => {
  const seen = (w: Week, d: DistrictId) => notesOf(w).places[d] ?? [];
  it("all that was found, in the place's notes, with the day when it is another", () => {
    const w = looked("brehat", "far"), [g] = seen(w, "brehat"); expect(g!.title).toBe("Seen from well out"); expect(g!.said.map((s) => `${s.by}: ${s.words}`)).toEqual(w.hours!.told!.slice(1)); expect(g!.said[0]!.when).toBeUndefined();
    w.hours!.at += 24; w.day++; expect(seen(w, "brehat")[0]!.said[0]!.when).toBe("Wednesday"); expect(seen(w, "erquy")).toEqual([]);
  });
  it("the look from close in, in the place of one from well out before it; and of two from one distance the later", () => {
    const w = looked("brehat", "far"); for (const from of ["near", "far"] as const) { w.hours!.at += 2; delete w.hours!.owes; w.hours!.legs = [{ kind: "look", district: "brehat", from }]; carryOn(w, (c) => reportDay(w, c)); }
    expect(seen(w, "brehat").map((g) => g.title)).toEqual(["Seen from close in"]);
  });
  it("on the chart, when it was looked at and from how far; and that the harbour is what nobody has looked into", () => {
    const p = weekChart(looked("brehat", "far")).places[0]!; expect(p.known.at(-1)!.words).toMatch(/^We looked at the landing at Bréhat from well out, at nine o'clock in the forenoon\./); expect(p.unseen).toBe("Nobody has looked into the harbour of Bréhat yet.");
  });
});

it("a week saved after a look that told him nothing has the findings when it is opened again, and once", () => {
  const w = looked("brehat", "far"), want = structuredClone(w.hours!.told!), l = w.log.at(-1)!;
  // As it was told before: one paragraph, and nothing in it.
  l.words = "First lieutenant: We lay well out off Bréhat at nine o'clock in the morning, sir, and had the glasses on the shore for half an hour. The landing places are marked on the chart, with as much of the way up from them as can be seen from there. Nobody came out to look at us."; w.hours!.told = ["Master: It's nine.", l.words];
  const old = JSON.parse(JSON.stringify(w)) as Week; tellLooks(old); tellLooks(old); expect(old.hours!.told).toEqual(["Master: It's nine.", l.words, ...want.slice(1)]); expect(old.log).toEqual(w.log); expect(seenOnce(old)).toBe(1);
  const other = JSON.parse(JSON.stringify(w)) as Week; other.hours!.told = ["Master: Something since."]; tellLooks(other); expect(other.hours!.told).toEqual(["Master: Something since."]); expect(foundAt(other, l)).toHaveLength(2);
});
const seenOnce = (w: Week) => notesOf(w).places.brehat!.length;
