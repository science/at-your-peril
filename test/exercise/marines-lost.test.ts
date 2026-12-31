/** Who fell, where the game draws the losses of a party and not the men (T214, E5): the flagship's marines counted apart from the seamen in every raid of the week, so that Sir Edmund's number is true; and only those who are left go in again. */
import { describe, expect, it } from "vitest";
import { raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import type { CareerStore } from "../../src/cli/saves.ts";
import { numberWords } from "../../src/core/words.ts";
import { acquaintance, newCareer, type Career } from "../../src/exercise/career.ts";
import { happened } from "../../src/exercise/career-log.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import type { NightPlan } from "../../src/exercise/cutting-out.ts";
import { actsOf as boatActs, cuttingOut } from "../../src/exercise/cutting-words.ts";
import { LENT_MARINES } from "../../src/exercise/interlude.ts";
import { begin, frameOf, say, sayingsOf, type Book } from "../../src/exercise/lightbox.ts";
import { marinesWords, shareLost, type LostMen } from "../../src/exercise/lost-men.ts";
import { MARINES_LENT, marinesLeft, promise } from "../../src/exercise/promises.ts";
import { pickupEnded, raidEnded, weekKept } from "../../src/exercise/service.ts";
import { signOf, type RaidPlan } from "../../src/exercise/storming.ts";
import { actsOf, storming } from "../../src/exercise/storming-words.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { nightFor, raidNightFor, reportDay, type Choice } from "../../src/exercise/week-day.ts";
import { createWeek, type Week } from "../../src/exercise/week.ts";
import { openCouncil } from "../../src/orders/raid-council.ts";
import { councilAskLines } from "../../src/present/raid-words.ts";

const NONE = { killed: 0, wounded: 0, missing: 0 }, DATE = "Thursday 1 December 1796";
const BREHAT = { kind: "raid", district: "brehat", battery: "brehat" } as const, ERQUY = { kind: "raid", district: "erquy", battery: "erquy" } as const, TAKE = { kind: "take", district: "saint-quay", temptation: "her" } as const;
/** A week in which any of the three may be done today, on a coast that is awake, so that men are lost. */
function week(seed: number, station: Week["station"]): Week {
  const w = createWeek(seed); w.weather = w.weather.map(() => ({ from: 270, force: 4 })); delete w.corvette; w.station = station; w.attention[station === "offing" ? "erquy" : station] = 0.9;
  w.temptations = [{ id: "her", kind: "privateer", district: "saint-quay", harbour: "saint-quay", known: 1, state: "there" }]; return w;
}
/** A career in the week with Sir Edmund's marines, promised back to him. */
function lent(w: Week): Career {
  const c: Career = { ...newCareer("Thomas Hale"), fittings: [LENT_MARINES], path: ["a-particular-service"], service: { part: "week", landed: "landed", week: structuredClone(w) } };
  promise(c, { to: "carrow", what: "marines" }, "flagship"); return c;
}
const lostEvents = (c: Career) => c.log.events.filter((e) => e.kind === "men-lost-ashore");
const sum = (l: LostMen, k: "killed" | "wounded" | "missing") => l.marines[k] + l.seamen[k] + (l.leader === k ? 1 : 0);
/** Some number of the marines lost already, by a raid that he had in hand. */
const after = (c: Career, marines: number, sergeant = false): Career => { const out = structuredClone(c); happened(out, { when: "a-particular-service", kind: "men-lost-ashore", ...(sergeant ? { who: ["sergeant"] } : {}), facts: { marines, seamen: 0 } }); return out; };
/** Everything that is told in a night's scene, by a captain who says these things. */
function told(book: Book, acts: readonly string[]): string {
  let p = begin(book), all = "";
  for (let i = 0; i < 30; i++) { const f = frameOf(p); all += [f.answer?.words ?? "", ...f.lines.map((l) => l.words)].join(" ") + " "; if (f.end) return all; p = say(p, Math.max(0, sayingsOf(p).findIndex((s) => acts.includes(s.act))) + 1); }
  throw new Error("the scene does not end");
}

describe("the losses shared between the marines and the seamen", () => {
  it("adds up to the losses that were drawn, with the officer who led counted by himself", () => {
    const l = shareLost({ killed: 3, wounded: 4, missing: 2, leader: "killed" }, 12, 50, [1, 100, 1, 100, 1, 1, 100, 100]);
    expect(l).toEqual({ marines: { killed: 1, missing: 1, wounded: 2 }, seamen: { killed: 1, missing: 1, wounded: 2 }, leader: "killed" });
  });
  it("goes by how many of each went: about twelve in fifty of the losses, no marine if there were none, and never more of them than went", () => {
    const at = (marines: number, party: number) => { let n = 0; for (let d = 1; d <= 100; d++) n += shareLost({ killed: 1, wounded: 0 }, marines, party, [d]).marines.killed; return n; };
    expect(at(12, 50)).toBe(24); expect(at(12, 40)).toBe(30); expect(at(0, 50)).toBe(0);
    expect(shareLost({ killed: 4, wounded: 3 }, 2, 50, Array(7).fill(1)).marines).toEqual({ killed: 2, wounded: 0, missing: 0 });
  });
  it("is said in a sentence that agrees with the losses, and nothing is said of marines if none of them fell", () => {
    const of = (marines: Partial<LostMen["marines"]>, seamen: Partial<LostMen["marines"]> = {}, leader?: "killed" | "wounded") => marinesWords({ marines: { ...NONE, ...marines }, seamen: { ...NONE, ...seamen }, ...(leader ? { leader } : {}) });
    expect(of({}, { killed: 2 })).toBe("");
    expect(of({ killed: 1 })).toBe("The man killed is a marine from the flagship.");
    expect(of({ killed: 1, wounded: 2 }, { killed: 1, wounded: 1 })).toBe("One of the killed and two of the wounded are marines from the flagship.");
    expect(of({ wounded: 2 })).toBe("Both of the wounded are marines from the flagship.");
    expect(of({ missing: 3 })).toBe("All of the missing are marines from the flagship.");
    expect(of({ killed: 1 }, {}, "killed")).toBe("One of the killed is a marine from the flagship.");
  });
});

describe("a raid left to the officers, the council's raids and the cutting-out", () => {
  const places: [string, Choice, Week["station"]][] = [["Erquy by the officers", ERQUY, "erquy"], ["a battery stormed", BREHAT, "brehat"], ["a vessel cut out", TAKE, "saint-quay"]];
  for (const [name, choice, station] of places) it(`${name}: counts the marines who fell apart, in the report, the day's log and the career's, and takes them off the twelve`, () => {
    let marines = 0, all = 0;
    for (let s = 1; s <= 60; s++) {
      const w = week(s, station), c = lent(w), { words } = reportDay(w, choice, undefined, null, marinesLeft(c)), l = w.log.at(-1)!.lost;
      expect(sum(l ?? { marines: NONE, seamen: NONE }, "killed") + sum(l ?? { marines: NONE, seamen: NONE }, "missing"), `${s}`).toBe(w.killed);
      expect(sum(l ?? { marines: NONE, seamen: NONE }, "wounded"), `${s}`).toBe(w.wounded);
      const gone = l ? l.marines.killed + l.marines.missing : 0, hurt = l?.marines.wounded ?? 0; marines += gone + hurt; all += w.killed + w.wounded;
      if (l && marinesWords(l)) expect(words).toContain(marinesWords(l)); else expect(words).not.toMatch(/marines? from the flagship\.|are marines/);
      const kept = weekKept(weekKept(c, w), w);
      expect(marinesLeft(kept), `${s}`).toBe(MARINES_LENT - gone);
      expect(lostEvents(kept)).toHaveLength(w.killed ? 1 : 0);
      if (w.killed) expect(lostEvents(kept)[0]!.facts).toMatchObject({ marines: gone, seamen: l!.seamen.killed + l!.seamen.missing });
      expect(acquaintance(kept, "carrow")).toEqual(acquaintance(c, "carrow"));
      expect(pickupEnded(kept, "taken-off").log.events.find((e) => e.kind === "promise-kept" || e.kind === "promise-broken")!.facts).toMatchObject({ lent: 12, back: 12 - gone });
    }
    // About as many of them as went: twelve in forty or fifty.
    expect(marines / all).toBeGreaterThan(0.12); expect(marines / all).toBeLessThan(0.42);
  });
  it("comes out no otherwise for having marines with it: the same dice, the same losses", () => {
    for (const [, choice, station] of places) for (let s = 1; s <= 20; s++) {
      const a = week(s, station), b = week(s, station); reportDay(a, choice); reportDay(b, choice, undefined, null, 12);
      const bare = (w: Week) => ({ ...w, log: w.log.map(({ words: _w, lost: _l, ...l }) => l) });
      expect(bare(b)).toEqual(bare(a)); expect(a.log[0]!.words).not.toMatch(/marine/); expect(a.log[0]!.lost?.marines ?? NONE).toEqual(NONE);
    }
  });
  it("is told at the gangway as it is in the evening's report", () => {
    const RAID: RaidPlan = { beach: "near", hour: "midnight", stay: "few", work: "burst", then: "more" }, BOATS: NightPlan = { who: 1, hour: "middle", pull: "near", awake: "on", then: "leave" };
    let fell = 0, none = 0;
    for (let s = 1; s <= 60; s++) for (const boats of [true, false]) {
      const w = week(s, boats ? "saint-quay" : "brehat"), c = lent(w), company = companyOf(c, w); let scene: string;
      if (boats) { const night = nightFor(w, TAKE); scene = told(cuttingOut(night, company, DATE).book, boatActs(BOATS)); reportDay(w, TAKE, { night, plan: BOATS }, null, 12); }
      else { const raid = raidNightFor(w, BREHAT); if (signOf(raid, RAID) === "nothing") continue; scene = told(storming(raid, company, DATE).book, actsOf(RAID)); reportDay(w, BREHAT, { raid, plan: RAID }, null, 12); }
      const said = marinesWords(w.log[0]!.lost ?? { marines: NONE, seamen: NONE }).replace(/\.$/, "");
      if (said) { fell++; expect(scene, `${s} ${boats}`).toContain(said); } else { none++; expect(scene, `${s} ${boats}`).not.toMatch(/marines? from the flagship/); }
    }
    expect(fell).toBeGreaterThan(10); expect(none).toBeGreaterThan(10);
  });
  it("in hand, says which of the losses were marines, by the level's own count", () => {
    const c = lent(week(1, "erquy")); c.service!.pending = { choice: ERQUY, night: true };
    const out = raidEnded(c, { ended: "back", state: "destroyed", killed: 2, wounded: 1, missing: 1, lost: { officers: [], marines: { killed: 1, wounded: 1, taken: 1 }, seamen: { killed: 1, wounded: 0, taken: 0 } } });
    expect(out.service!.evening).toContain("One of the killed, the man wounded and the man missing are marines from the flagship."); expect(marinesLeft(out)).toBe(10);
  });
  it("still loads and keeps a week from before, whose days say nothing of who fell", () => {
    const w = week(1, "erquy"); reportDay(w, ERQUY); w.log = w.log.map(({ lost: _l, ...l }) => l); w.killed = 2;
    const kept = weekKept(lent(w), w); expect(lostEvents(kept)).toEqual([]); expect(marinesLeft(kept)).toBe(12);
  });
});

describe("the marines who are left", () => {
  it("are the twelve less those lost, their sergeant among them; and none, if he was lent none", () => {
    const c = lent(week(1, "erquy")); expect(marinesLeft(c)).toBe(12); expect(marinesLeft(after(c, 4))).toBe(8); expect(marinesLeft(after(after(c, 4), 2, true))).toBe(5); expect(marinesLeft(after(c, 12))).toBe(0);
    expect(marinesLeft(newCareer("Thomas Hale"))).toBe(0);
    // A career begun before promises were kept.
    const old = { ...newCareer("Thomas Hale"), fittings: [LENT_MARINES] }; expect(marinesLeft(old)).toBe(12); expect(marinesLeft(after(old, 3))).toBe(9);
  });
  it("are those who land on a second raid at Erquy, and the words say how many", () => {
    const c = lent(week(1, "erquy")), at = (n: number) => raidLevel(1, raidOptionsFor(after(c, 12 - n)));
    const men = (n: number): string => { const w = at(n); expect(openCouncil(w)).toEqual({ ok: true }); expect(w.council!.plan.marines).toBe(n); return councilAskLines(w, "men").join(" "); };
    expect(men(7)).toMatch(/men and the seven marines/); expect(men(1)).toMatch(/men and the one marine\b(?!s)/); expect(men(0)).not.toMatch(/marine/);
    expect(raidOptionsFor(after(c, 12))).not.toHaveProperty("marines");
  });
  it("go in at Erquy when it is left to the officers, who say how many of them there were", () => {
    const go = (marines: number) => reportDay(week(2, "erquy"), ERQUY, undefined, null, marines).words;
    expect(go(12)).toMatch(/thirty seamen and twelve marines/); expect(go(5)).toMatch(/thirty seamen and five marines/); expect(go(1)).toMatch(/thirty seamen and one marine /); expect(go(0)).not.toMatch(/marine|thirty/);
  });
  it("are counted as they go down into the boats, when some are gone; and their corporal has them, if the sergeant was lost", () => {
    const w = week(1, "brehat"), c = lent(w), BOATS: NightPlan = { who: 1, hour: "middle", pull: "near", awake: "on", then: "leave" };
    const raid = (k: Career, again = 0) => JSON.stringify(storming(raidNightFor(w, BREHAT), companyOf(k, w), DATE, { again }).book), boats = (k: Career) => told(cuttingOut(nightFor(week(1, "saint-quay"), TAKE), companyOf(k, w), DATE).book, boatActs(BOATS));
    for (const again of [0, 1]) { expect(raid(c, again)).not.toMatch(/twelve(?!-pounder)/); expect(raid(after(c, 5), again)).toMatch(/seven/); expect(raid(after(c, 12), again)).not.toMatch(/marine|sergeant/); expect(raid(after(c, 4, true), again)).not.toMatch(/sergeant/); expect(raid(after(c, 4, true), again)).toMatch(/corporal/); }
    expect(boats(after(c, 5))).toMatch(/seven/); expect(boats(after(c, 12))).not.toMatch(/marine/); expect(boats(after(c, 4, true))).not.toMatch(/sergeant/);
  });
  it("are fewer on the next day of the same sitting, and not only when the career is opened again", () => {
    for (let seed = 1; seed <= 80; seed++) {
      const w = week(seed, "erquy"); w.targets.erquy = "standing";
      let kept: Career = { ...lent(w), checkpoint: undefined } as Career;
      const { flow } = openCareer({ where: "nowhere", load: () => kept, save: (c: Career) => { kept = structuredClone(c); } } as CareerStore);
      if (flow.stage.kind !== "week") throw new Error(flow.stage.kind);
      const raid = (): string => { const at = flow.stage.kind === "week" && weekChart(flow.stage.flow.week).places.flatMap((p) => p.things).find((t) => JSON.stringify(t.choice) === JSON.stringify(ERQUY)); if (!at) return ""; flowLine(flow, at.label); return flowLine(flow, "chance").lines.join(" ").replace(/\s+/g, " "); };
      expect(raid()).toMatch(/thirty seamen and twelve marines/);
      const left = marinesLeft(kept); if (left === 12 || kept.service!.week!.targets.erquy === "destroyed") continue;
      expect(raid()).toContain(`thirty seamen and ${numberWords(left)} marines`); return;
    }
    throw new Error("no week in which marines were lost and the battery stood");
  });
});
