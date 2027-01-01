/** The hurt go first (docs/design/the-wounded-first.md; the user, 2026-12-30): a hundred and eighty upon the beach, a hundred and twenty of them hurt or sick, and what it takes to get those into a boat and up the side. */
import { describe, expect, it } from "vitest";
import { channelNight } from "../../src/cli/channel-night.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { ferryLeft, onBeach, soldiersOf, tripTakes } from "../../src/orders/ferry.ts";
import { FOUND, hurtThere, intoHer, upTheSide } from "../../src/orders/hurt-first.ts";
import { inHer } from "../../src/orders/in-the-boat.ts";
import { tripsFor } from "../../src/orders/trips.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { at, four, inPool, say, until } from "../support/pool.ts";

/** In the pool with the four ashore and met, and the men down on the beach. */
function down(t = at(16, 15)) {
  const g = inPool(t);
  Object.assign(four(g.w), { where: "ashore", place: "cove", met: true }); soldiersOf(g.w)!.place = "cove";
  return g;
}
const ferried = (w: World) => soldiersOf(w)!.ferried!;
/** Their officer has told of them already, so many being aboard. */
function known(w: World, aboard = 0): void {
  const p = soldiersOf(w)!, f = p.ferried!;
  p.count = FOUND.count; f.hurt = FOUND.hurt; delete f.unknown; f.aboard = aboard; f.hurtAboard = Math.min(aboard, FOUND.hurt);
}

describe("who is on the beach", () => {
  it("a hundred and twenty as the captain was told, and a hundred and eighty in truth, till the first load is alongside", () => {
    const { s, w } = down(), p = soldiersOf(w)!;
    expect(p.count).toBe(120); expect(FOUND).toEqual({ count: 180, hurt: 120 }); expect(ferried(w).unknown).toEqual(FOUND); expect(hurtThere(w)).toBe(120);
    say(s, "bring off the soldiers");
    until(s, () => ferried(w).sides !== undefined, 40);
    expect(p.count).toBe(180); expect(ferried(w)).toMatchObject({ hurt: 120, sides: { "first-cutter": { load: 13, hurt: 13 } } }); expect(ferried(w).unknown).toBeUndefined();
    until(s, () => ferried(w).aboard === 13, 20);
    expect(ferried(w).hurtAboard).toBe(13); expect(ferryLeft(w)).toBe(167);
  }, 120_000);
  it("a party of whom nothing is said is all sound, as in a game kept from before", () => {
    const { s, w } = down(); delete ferried(w).unknown;
    say(s, "bring off the soldiers"); until(s, () => ferried(w).aboard === 13, 40);
    expect(soldiersOf(w)!.count).toBe(120); expect(ferryLeft(w)).toBe(107); expect(ferried(w).hurtAboard ?? 0).toBe(0);
  }, 120_000);
});

describe("the time of it", () => {
  it("ten seconds each way for a sound man; for a hurt one twenty at the beach and thirty up the side", () => {
    expect([intoHer(13), upTheSide(13)]).toEqual([130, 130]);
    expect([intoHer(13, 13), upTheSide(13, 13)]).toEqual([260, 390]);
    expect([intoHer(13, 5), upTheSide(13, 5)]).toEqual([180, 230]);
  });
  it("the trip is reckoned by whom she will bring, as the ship knows it", () => {
    const { w } = down(), p = soldiersOf(w)!, sound = tripTakes(w, p, "first-cutter");
    known(w); expect(tripTakes(w, p, "first-cutter") - sound).toBe(13 * 30);
    ferried(w).aboard = ferried(w).hurtAboard = 120; expect(tripTakes(w, p, "first-cutter")).toBe(sound);
  });
  it("and the trips there is time for, the later ones being quicker", () => {
    const { w } = down(at(17, 30)), n = () => tripsFor(w)!.boats.reduce((k, b) => k + b.trips! * b.holds, 0), sound = n();
    known(w); const hurt = n(); expect(hurt).toBeLessThan(sound);
    known(w, 100); const mixed = n(); expect(mixed).toBeGreaterThan(hurt); expect(mixed).toBeLessThanOrEqual(sound);
  });
});

describe("the hurt first", () => {
  it("the last of them go in one boat with the first of the sound men, and none of those before", () => {
    const { s, w } = down(); known(w, 112);
    say(s, "bring off the soldiers");
    until(s, () => boatOfficerOf(boatVessel(w, "first-cutter"))?.landing?.load === 13, 30);
    expect(boatOfficerOf(boatVessel(w, "first-cutter"))!.landing!.hurt).toBe(8); expect(hurtThere(w)).toBe(0); expect(onBeach(w)).toBe(55);
    until(s, () => ferried(w).aboard === 125, 30); expect(ferried(w).hurtAboard).toBe(120);
  }, 120_000);
  it("a boat that brings sound men may be up with the ship before the last of the hurt, and each is counted as what he is", () => {
    const { s, w } = down(); known(w, 111);
    say(s, "send the jolly boat for the soldiers"); say(s, "bring off the soldiers"); let least = 0;
    until(s, () => { const f = ferried(w), men = f.aboard - (f.hurtAboard ?? 0); least = Math.max(least, men); return f.aboard >= 133; }, 40);
    expect(ferried(w).hurtAboard).toBe(120); expect(least).toBeGreaterThan(0);
  }, 120_000);
  it("they are drawn getting in and out at their own pace", () => {
    const { s, w } = down(), v = () => boatVessel(w, "first-cutter")!, seen = new Map<number, number>(), t0 = () => w.t;
    say(s, "bring off the soldiers"); until(s, () => !!boatOfficerOf(v())?.landing?.load, 30);
    for (let i = 0; i < 1200 && inHer(w, v()).count < 13; i++) { const n = inHer(w, v()).count; if (!seen.has(n)) seen.set(n, t0()); say(s, "wait 0.05"); }
    expect(seen.get(9)! - seen.get(4)!).toBeGreaterThan(85); expect(seen.get(9)! - seen.get(4)!).toBeLessThan(115);
  }, 120_000);
});

describe("the night's result", () => {
  it("tells how many were brought off, and how many of those were hurt", () => {
    const { s, w } = down(); known(w, 133); w.service!.ended = "landed"; s.dayEnded = true;
    expect(channelNight(s)).toMatchObject({ landed: true, brought: 133, hurt: 120 });
    known(w, 40); expect(channelNight(s)).toMatchObject({ brought: 40, hurt: 40 });
    expect(ours(w)).toBeTruthy();
  });
  it("and says nothing of hurt men where there are none", () => {
    const { s, w } = down(); delete ferried(w).unknown; ferried(w).aboard = 30; w.service!.ended = "landed"; s.dayEnded = true;
    expect(channelNight(s)).not.toHaveProperty("hurt");
  });
});

describe("what the career hears of the night", () => {
  it("who had the cutter, and how many of them lie in the launch astern", () => {
    const { s, w } = down(); known(w, 139); w.service!.ended = "landed"; s.dayEnded = true;
    expect(channelNight(s)).toMatchObject({ brought: 139, hurt: 120, cutter: "Mr Lisle" }); expect(channelNight(s)).not.toHaveProperty("launch");
    ferried(w).towed = 19; expect(channelNight(s)).toMatchObject({ brought: 139, launch: 19 });
  });
  it("none of them hurt, and not that nothing is known of it: a missing number is a game kept from before", () => {
    const { s, w } = down(); w.service!.ended = "landed"; s.dayEnded = true;
    expect(channelNight(s)).toMatchObject({ landed: true, brought: 0, hurt: 0 });
    delete ferried(w).unknown; expect(channelNight(s)).not.toHaveProperty("hurt");
  });
});
