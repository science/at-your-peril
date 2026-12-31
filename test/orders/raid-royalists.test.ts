/**
 * Royalist soldiers in the raid on a battery (docs/design/the-royalists.md, R4): a man of them is worth a seaman ashore,
 * the boats bring them in and off by loads, and the losses fall on them as on ours.
 */
import { describe, expect, it } from "vitest";
import { assaultChance, discoveryChance, flawsIn, MOST_ROYALISTS, OURS_WITH_THEM, type RaidPlan, type RaidSituation } from "../../src/orders/raid.ts";
import { beginRaid, boatCarries, hit, inSeamen, raidResult, recallRaid, tripCarries, type Raid, type RaidLoss } from "../../src/orders/raid-ashore.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { Rng } from "../../src/core/rng.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { offErquyPoint, RAID_COVE } from "./battery-support.ts";

const PLAN: RaidPlan = { battery: "battery", leader: "first-lieutenant", men: 10, marines: 0, royalists: 60, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" };
const SIT: RaidSituation = { climbS: 25 * 60, inArc: false, dark: false, moon: false, guard: 22, alarmed: false, slackened: false, drawing: false, marchS: 20 * 60, covered: false, boatsS: 600 };

/** Off the point with so many royalists aboard, and the party sent. */
function sent(royalists: number, seed = 1, plan: Partial<RaidPlan> = {}, stove: string[] = []): World {
  const w = offErquyPoint({ seed });
  for (const b of stove) ours(w).boats.boats[b] = { stage: "stove" } as never;
  w.raidGround!.royalists = royalists;
  beginRaid(w, { ...PLAN, royalists, ...plan });
  return w;
}
function run(w: World, hours: number, until: () => boolean): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < hours * 7200 && !until(); i++) all.push(...stepWorld(w));
  return all;
}
const over = (w: World) => () => w.raid!.stage === "over";
const sum = (l: RaidLoss, fate: "killed" | "wounded" | "taken") => l.marines[fate] + l.seamen[fate] + (l.royalists?.[fate] ?? 0) + l.officers.filter((o) => o.fate === fate).length;

describe("the odds, with royalists in the party", () => {
  it("one is as easily seen by day on the climb as one of ours", () => {
    const ours50 = { ...PLAN, men: 50, royalists: 0 }, mixed = { ...PLAN, men: 20, royalists: 30 };
    expect(discoveryChance(mixed, SIT, false)).toBe(discoveryChance(ours50, SIT, false));
  });
  it("ten of ours and forty-seven of theirs are worth in the assault what twenty and fifty were (the user, 2026-12-30)", () => {
    // Twenty of ours, twelve of them marines, and fifty royalists each worth a seaman: the party that there was room for in four boats.
    const was = (leads: number) => (8 + 50) * leads + 12 * 1.3, guard = 22 * 1.5, chance = (men: number) => 1 / (1 + (guard / men) ** 2);
    for (const [leader, leads] of [["first-lieutenant", 1.2], ["second-lieutenant", 1], ["sergeant", 1.1]] as const) {
      const now = assaultChance({ ...PLAN, leader, men: leader === "sergeant" ? 9 : 10, marines: leader === "sergeant" ? 1 : 0, royalists: MOST_ROYALISTS }, SIT, true);
      expect(Math.abs(now - chance(was(leads))), leader).toBeLessThan(0.015);
    }
  });
  it("he who leads them asks himself whether there are too many against them by the same reckoning, and not by their number", () => {
    const w = sent(50), r = w.raid!, party = { count: 57 };
    for (const l of r.loads!) l.landed = true;
    expect(inSeamen(r, party)).toBeCloseTo(10 + 47 * 1.3, 5);
    r.fallen = [{ who: "royalist", u: 0.5 }, { who: "seaman", u: 0.5 }]; r.lost = 2;
    expect(inSeamen(r, party)).toBeCloseTo(9 + 46 * 1.3, 5);
  });
  it("in the dark a sentry who challenges them is answered in French: it is ours alone who give the party away", () => {
    const night = { ...SIT, dark: true }, mixed = { ...PLAN, men: 10, royalists: 47 };
    expect(discoveryChance(mixed, night, false)).toBe(discoveryChance({ ...PLAN, men: 10, royalists: 0 }, night, false));
  });
  it("they are counted against the guard, and the master speaks of a second trip of the boats", () => {
    const flaws = (p: RaidPlan, trips?: number) => flawsIn(p, { ...SIT, ...(trips ? { trips } : {}) }, {}).map((f) => f.flaw);
    expect(flaws({ ...PLAN, royalists: 0 })).toContain("too-few");
    expect(flaws(PLAN, 2)).not.toContain("too-few");
    expect(flaws(PLAN, 2)).toContain("trips");
    expect(flaws(PLAN, 1)).not.toContain("trips");
  });
});

describe("what the boats carry decides how they go in", () => {
  it("the launch, the cutter and the jolly boat go with them, by the one rule of what a boat holds: fifty-seven beside the keepers; with one of them stove, what the others hold", () => {
    const w = offErquyPoint(), stove = (id: string) => { ours(w).boats.boats[id] = { stage: "stove" } as never; };
    expect(tripCarries(w)).toBe(57);
    expect(MOST_ROYALISTS + OURS_WITH_THEM).toBe(57);
    stove("jolly-boat");
    expect(tripCarries(w)).toBe(45);
    stove("launch");
    expect(tripCarries(w)).toBe(19);
  });
  it("a party of our own goes in the cutter and the launch together, or in the boat that there is", () => {
    const w = offErquyPoint();
    expect(boatCarries(w, "first-cutter")).toBe(45);
    expect(boatCarries(w, "launch")).toBe(45);
    expect(boatCarries(w, "jolly-boat")).toBe(12);
    ours(w).boats.boats.launch = { stage: "stove" } as never;
    expect(boatCarries(w, "first-cutter")).toBe(19);
  });

  it("sixteen go in with ours in one trip", () => {
    const w = sent(16);
    expect(w.raid!.loads!.map((l) => l.count)).toEqual([26]);
    run(w, 3, () => w.raid!.stage === "climbing");
    expect(w.raid!.beats.filter((b) => b.beat === "landed")).toHaveLength(1);
  });

  it("forty-seven go at the most, however many are aboard, and in one trip with ten of ours", () => {
    const w = sent(120);
    expect(w.raid!.plan.royalists).toBe(47);
    expect(w.raid!.loads!.map((l) => l.count)).toEqual([57]);
  });

  it("a boat stove, they want a second trip: the first wait on the beach for them, and all go up together", () => {
    const w = sent(50, 1, {}, ["jolly-boat"]);
    expect(w.raid!.loads!.map((l) => l.count)).toEqual([45, 12]);
    run(w, 3, () => w.shoreParties!.some((p) => p.where === "ashore"));
    const first = w.t;
    expect(w.raid!.stage).toBe("boats");
    const events = run(w, 3, () => w.raid!.stage === "climbing" || !!w.raid!.discovered);
    // The pull back to the ship and in again, with the second load into the boats and out of them.
    expect(w.t - first).toBeGreaterThan(20 * 60);
    expect(w.raid!.loads!.every((l) => l.landed)).toBe(true);
    expect(events.find((e) => e.type === "RaidTrip")!.data).toMatchObject({ way: "in", ashore: 45, left: 12 });
  });

  it("the alarm given while the boats are still going to and fro, no more are sent for: those ashore go up at once", () => {
    const w = sent(50, 1, { men: 40 }, ["jolly-boat"]);
    expect(w.raid!.loads!.map((l) => l.count)).toEqual([45, 42]);
    run(w, 3, () => w.shoreParties!.some((p) => p.where === "ashore"));
    w.raid!.alarmAt = w.t;
    run(w, 1, () => w.raid!.stage !== "boats");
    expect(w.raid!.stage).toBe("climbing");
    expect(w.raid!.loads!.filter((l) => l.landed)).toHaveLength(1);
    run(w, 6, over(w));
    // Those who never left the ship are aboard, and nobody counts them lost.
    expect(w.shoreParties!.filter((p) => p.where === "ship").length).toBeGreaterThanOrEqual(1);
    const r = raidResult(w)!;
    expect(r.killed + r.wounded + r.missing).toBeLessThanOrEqual(45);
  });

  it("coming off, the boats are filled first, and the odd few wait: not the few who came in last", () => {
    const w = sent(50, 1, {}, ["jolly-boat"]);
    run(w, 6, () => w.raid!.stage === "beach" || w.raid!.stage === "over");
    expect(w.raid!.stage).toBe("beach");
    expect(w.raid!.loads!.map((l) => l.count)).toEqual([12, 45]);
    expect(w.shoreParties!.map((p) => p.count)).toEqual([12, 45]);
    w.raidGround!.marchS = Infinity; // no troops, or the odd few may not live to be fetched
    const events = run(w, 3, () => w.raid!.stage === "over" || w.raid!.loads![0]!.off !== undefined);
    expect(events.find((e) => e.type === "RaidTrip")!.data).toMatchObject({ way: "off", off: 45, left: 12 });
  });

  it("recalled with half of them ashore, the boats bring those off", () => {
    const w = sent(50, 1, {}, ["jolly-boat"]);
    run(w, 3, () => w.shoreParties!.some((p) => p.where === "ashore"));
    run(w, 1, () => ours(w).boatRope?.vessel === "first-cutter");
    expect(recallRaid(w)).toBe(true);
    const events = run(w, 4, over(w));
    expect(events.find((e) => e.type === "RaidReported")!.data).toMatchObject({ recalled: true, taken: false });
    expect(w.shoreParties!.every((p) => p.where === "ship")).toBe(true);
    expect(raidResult(w)!.missing).toBe(0);
  });
});

describe("who was lost, with royalists in the party", () => {
  it("they are counted by themselves beside the marines and seamen, and the totals include them", () => {
    let theirs = 0;
    for (const seed of [1, 2, 3, 4]) {
      const w = sent(60, seed, { marines: 0 });
      run(w, 8, over(w));
      expect(w.raid!.stage).toBe("over");
      const r = raidResult(w)!;
      for (const [fate, n] of [["killed", r.killed], ["wounded", r.wounded], ["taken", r.missing]] as const) expect(sum(r.lost, fate), `seed ${seed} ${fate}`).toBe(n);
      expect(r.lost.royalists!.killed + r.lost.royalists!.wounded + r.lost.royalists!.taken).toBeLessThanOrEqual(60);
      theirs += r.lost.royalists!.killed + r.lost.royalists!.wounded;
      if (!w.raid!.lostAll) expect(w.shoreParties!.every((p) => p.where === "ship" || p.place === "taken")).toBe(true);
    }
    expect(theirs).toBeGreaterThan(0);
  });

  /** Whom `n` hits find, one after another, in a party of ten of ours and so many royalists, over many seeds: the share that are royalists. */
  function share(royalists: number, n: number, from = 0): number {
    let theirs = 0, all = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const r = { plan: { ...PLAN, royalists }, lost: 0, loads: [{ party: "raiders", count: 10 + royalists, royalists, landed: true }] } as never as Raid;
      hit(r, new Rng(seed), n);
      for (const f of r.fallen!.slice(from)) { all++; if (f.who === "royalist") theirs++; }
    }
    return theirs / all;
  }
  it("while twenty or more of them are on their feet, nine in ten of those hit are theirs", () => {
    expect(share(47, 20)).toBeGreaterThan(0.88);
    expect(share(47, 20)).toBeLessThan(0.92);
    expect(share(20, 1)).toBeGreaterThan(0.85); // twenty yet, when the first is hit
  });
  it("under twenty, evenly; and with none left, ours", () => {
    expect(share(19, 5)).toBeGreaterThan(0.45);
    expect(share(19, 5)).toBeLessThan(0.55);
    const r = { plan: { ...PLAN, royalists: 1 }, lost: 0, loads: [{ party: "raiders", count: 11, royalists: 1, landed: true }] } as never as Raid;
    hit(r, new Rng(3), 11);
    expect(r.fallen!.filter((f) => f.who === "royalist")).toHaveLength(1);
    expect(r.fallen).toHaveLength(11);
  });

  it("with none sent the result has no word of them", () => {
    const w = sent(0, 1, { men: 30 });
    run(w, 5, over(w));
    expect(raidResult(w)!.lost).not.toHaveProperty("royalists");
    expect(w.raid!.loads).toBeUndefined();
  });

  it("the dead are brought off when the place was carried, and left when the party was beaten back or very badly cut up", () => {
    const w = sent(16);
    run(w, 6, over(w));
    const r = w.raid!, kind = { who: "royalist" as const };
    Object.assign(r, { lostAll: undefined, partLost: undefined, taken: true, lost: 6, fallen: [1, 2, 3, 4, 5, 6].map((n) => ({ ...kind, u: n / 10, off: "raiders" })) });
    delete r.lostAll;
    expect(raidResult(w)!.dead).toBe("brought-off");
    r.taken = false;
    expect(raidResult(w)!.dead).toBe("left");
    Object.assign(r, { taken: true, lost: 18, fallen: Array.from({ length: 16 }, (_, n) => ({ ...kind, u: n / 20, off: "raiders" })) });
    expect(raidResult(w)!.dead).toBe("left");
  });

  it("the boat lost on the second trip off: those already aboard are safe, and the rest taken", () => {
    const w = sent(50, 1, {}, ["jolly-boat"]);
    w.raidGround!.marchS = Infinity;
    run(w, 8, () => w.raid!.stage === "beach" && w.raid!.loads!.some((l) => l.off) || w.raid!.stage === "over");
    expect(w.raid!.stage).toBe("beach");
    run(w, 3, () => w.shoreParties!.some((p) => p.where === "ship"));
    const boat = w.ships.find((v) => v.id === w.raid!.boat)!;
    (boat.officer as { wrecked?: number }).wrecked = w.t;
    run(w, 1, over(w));
    const r = raidResult(w)!;
    expect(w.raid!.lostAll).toBeUndefined();
    expect(r.missing).toBeGreaterThan(0);
    expect(r.missing).toBeLessThanOrEqual(12);
  });
});
