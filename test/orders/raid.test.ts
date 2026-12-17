/**
 * The raid's council and beats, pure (batteries.md, model 8; BA7): the plan, the flaws the officers see in it by their
 * regard, and the beats ashore as rolls on the raid's own dice. Over many seeds the odds move as the plan does.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { flawsIn, rollRaid, type RaidPlan, type RaidOutcome, type RaidSituation } from "../../src/orders/raid.ts";

const PLAN: RaidPlan = { battery: "battery", leader: "first-lieutenant", men: 30, marines: 0, boats: ["cutter"], place: "behind-the-point", work: "spike" };
/** Erquy by day, as Smith found it: a guard of twenty-two, quiet; a long climb from the beach behind the point; troops twenty minutes off. */
const ERQUY: RaidSituation = {
  climbS: 25 * 60, inArc: false, dark: false, moon: false, guard: 22, alarmed: false, slackened: false, drawing: false,
  marchS: 20 * 60, covered: false, boatsS: 10 * 60,
};

/** The share of `n` raids on seeds 1 to n for which `test` holds. */
function share(plan: RaidPlan, sit: RaidSituation, test: (o: RaidOutcome) => boolean, n = 400): number {
  let k = 0;
  for (let seed = 1; seed <= n; seed++) if (test(rollRaid(plan, sit, new Rng(seed)))) k++;
  return k / n;
}
const discovered = (o: RaidOutcome) => o.discovered;
const taken = (o: RaidOutcome) => o.taken;
const done = (o: RaidOutcome) => o.done;
const lost = (o: RaidOutcome) => o.lost;

describe("the raid's beats (BA7)", () => {
  it("is the same raid on the same dice", () => {
    expect(rollRaid(PLAN, ERQUY, new Rng(7))).toEqual(rollRaid(PLAN, ERQUY, new Rng(7)));
  });

  it("tells its beats in order, with their times", () => {
    const o = rollRaid(PLAN, ERQUY, new Rng(3));
    const names = o.beats.map((b) => b.beat);
    expect(names.slice(0, 3)).toEqual(["landed", "climbed", "assault"]);
    for (let i = 1; i < o.beats.length; i++) expect(o.beats[i]!.t).toBeGreaterThanOrEqual(o.beats[i - 1]!.t);
    expect(o.beats.at(-1)!.beat).toBe("off");
  });

  it("by night, or with the ship drawing their eyes, the party is discovered less", () => {
    const day = share(PLAN, ERQUY, discovered);
    expect(share(PLAN, { ...ERQUY, dark: true }, discovered)).toBeLessThan(day * 0.7);
    expect(share(PLAN, { ...ERQUY, drawing: true }, discovered)).toBeLessThan(day * 0.7);
    // A guard already alarmed by the ship's fire watches more.
    expect(share(PLAN, { ...ERQUY, alarmed: true }, discovered)).toBeGreaterThan(day * 1.3);
    // Forty men are seen more than twenty.
    expect(share({ ...PLAN, men: 40 }, ERQUY, discovered)).toBeGreaterThan(share({ ...PLAN, men: 20 }, ERQUY, discovered));
  });

  it("more men, and the guard driven from its guns, carry the battery more often", () => {
    const thirty = share(PLAN, ERQUY, taken);
    expect(share({ ...PLAN, men: 20 }, ERQUY, taken)).toBeLessThan(thirty);
    expect(share({ ...PLAN, men: 40 }, ERQUY, taken)).toBeGreaterThan(thirty);
    expect(share(PLAN, { ...ERQUY, slackened: true }, taken)).toBeGreaterThan(thirty);
    // Smith's thirty-odd took Erquy's battery: most raids planned so succeed.
    expect(thirty).toBeGreaterThan(0.6);
    expect(thirty).toBeLessThan(0.95);
  });

  it("destroying the guns takes long enough for the troops to come up more often than spiking them", () => {
    const caught = (o: RaidOutcome) => o.beats.some((b) => b.beat === "troops");
    const far = { ...ERQUY, marchS: 30 * 60 };
    expect(share({ ...PLAN, work: "destroy" }, far, caught)).toBeGreaterThan(share(PLAN, far, caught) + 0.3);
    // Spiked whenever the battery is taken, if only on the way to destroying them.
    expect(share(PLAN, ERQUY, (o) => o.taken === o.done)).toBe(1);
    expect(share({ ...PLAN, work: "destroy" }, ERQUY, (o) => o.taken === o.done)).toBe(1);
    // Destroyed only when the troops are slow enough.
    expect(share({ ...PLAN, work: "destroy" }, ERQUY, (o) => o.destroyed)).toBe(0);
    expect(share({ ...PLAN, work: "destroy" }, { ...ERQUY, marchS: 60 * 60 }, (o) => o.destroyed)).toBeGreaterThan(0.5);
  });

  it("by night a guard surprised is often taken unheard, and then destroying has the time: in a third to a half of such raids", () => {
    // The cove under the cape by night: a twelve-minute climb, the troops twenty minutes off once alarmed.
    const night: RaidSituation = { ...ERQUY, dark: true, climbS: 12 * 60 };
    const destroy = { ...PLAN, work: "destroy" as const };
    let unseen = 0, burst = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const o = rollRaid(destroy, night, new Rng(seed));
      if (o.discovered) continue;
      unseen++;
      if (o.destroyed) burst++;
    }
    expect(unseen).toBeGreaterThan(200);
    expect(burst / unseen).toBeGreaterThanOrEqual(1 / 3);
    expect(burst / unseen).toBeLessThanOrEqual(1 / 2);
    // Discovered on the climb, the troops are always up first; and from the strand, eight minutes from the village.
    expect(share(destroy, night, (o) => o.discovered && o.destroyed)).toBe(0);
    expect(share(destroy, { ...night, marchS: 8 * 60 }, (o) => o.destroyed)).toBe(0);
    // A guard already alarmed by the ship is ready: its firing is heard.
    expect(share(destroy, { ...night, alarmed: true }, (o) => o.destroyed)).toBe(0);
  });

  it("the ship's grape covering the beach saves men in the withdrawal", () => {
    const sit = { ...ERQUY, marchS: 5 * 60 }; // the troops close at hand
    const mean = (s: RaidSituation) => { let n = 0; for (let seed = 1; seed <= 400; seed++) n += rollRaid(PLAN, s, new Rng(seed)).lost; return n / 400; };
    expect(mean({ ...sit, covered: true })).toBeLessThan(mean(sit) * 0.6);
    expect(lost(rollRaid(PLAN, sit, new Rng(1)))).toBeGreaterThanOrEqual(0);
  });
});

describe("the flaws the officers see (BA7)", () => {
  const regard = { "first-lieutenant": 0, "second-lieutenant": 0, master: 0 };

  it("each officer says the flaw he sees in the plan as it stands", () => {
    const flaws = flawsIn({ ...PLAN, men: 20, leader: "second-lieutenant" }, { ...ERQUY, inArc: true, marchS: 15 * 60, dark: true }, regard);
    expect(flaws.map((f) => f.flaw).sort()).toEqual(["boats-in-arc", "long-climb", "too-few"]);
    expect(flaws.find((f) => f.flaw === "too-few")!.who).toBe("first-lieutenant");
  });

  it("Erquy by day, the first lieutenant leading: the daylight, the long climb, and the guns short of men", () => {
    const flaws = flawsIn(PLAN, ERQUY, regard);
    expect(flaws.map((f) => f.flaw).sort()).toEqual(["daylight", "guns-short", "long-climb"]);
    // A short climb in the dark of the moon, the second lieutenant leading: nothing to say.
    expect(flawsIn({ ...PLAN, leader: "second-lieutenant" }, { ...ERQUY, dark: true, climbS: 10 * 60 }, regard)).toEqual([]);
    // The moon up: the master names it.
    expect(flawsIn({ ...PLAN, leader: "second-lieutenant" }, { ...ERQUY, dark: true, moon: true, climbS: 10 * 60 }, regard).map((f) => f.flaw)).toEqual(["moon"]);
  });

  it("an officer whose regard for the captain is below -2 keeps quiet", () => {
    const flaws = flawsIn(PLAN, ERQUY, { ...regard, master: -3 });
    expect(flaws.filter((f) => f.who === "master")).toEqual([]);
  });
});
