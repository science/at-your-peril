/**
 * T137, Q8 (the user's interview, 2026-12-20): the sails wetted at quarters, as part of clearing for action, and
 * wetted again about every half hour while she stays at quarters, the second lieutenant saying so; wet, a course is
 * less likely to take fire from the guns. The French wet theirs by the same routine. An order wets them at once.
 */
import { describe, expect, it } from "vitest";
import { COURSE_FIRE_PER_GUN, courseFireChance } from "../../src/orders/fire.ts";
import { beatRetreat, beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { DRY_S, REWET_S, sailsWet, WET_FIRE_FACTOR, wetSails } from "../../src/orders/wet-sails.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { eventSpeaker } from "../../src/present/speaker.ts";
import { frigateAtSea, sail, shamFight } from "./support.ts";

/** Step the world `s` seconds; every event of ours. */
function run(w: World, s: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) out.push(...stepWorld(w));
  return out;
}

describe("the sails wetted as she clears for action (T137, Q8)", () => {
  it("dry before the drum; wet once she is cleared, and said in the report", () => {
    const w = frigateAtSea();
    sail(w, 5);
    expect(sailsWet(w, ours(w))).toBe(false);
    beatToQuarters(w);
    run(w, CLEAR_FOR_ACTION - 10);
    expect(sailsWet(w, ours(w))).toBe(false);
    const cleared = run(w, 20).find((e) => e.type === "ClearedForAction")!;
    expect(sailsWet(w, ours(w))).toBe(true);
    expect(describeEvent(cleared, w)).toBe("First lieutenant: Cleared for action, sir, and the sails wetted.");
  });

  it("wet, a course is about a quarter as likely to take fire (ESTIMATE)", () => {
    const w = frigateAtSea();
    expect(courseFireChance(w, ours(w))).toBe(COURSE_FIRE_PER_GUN);
    wetSails(w, ours(w));
    expect(WET_FIRE_FACTOR).toBe(0.25);
    expect(courseFireChance(w, ours(w))).toBeCloseTo(COURSE_FIRE_PER_GUN * WET_FIRE_FACTOR, 12);
  });

  it("they dry, out of quarters, and the chance is as it was", () => {
    const w = frigateAtSea();
    beatToQuarters(w);
    run(w, CLEAR_FOR_ACTION + 1);
    beatRetreat(w);
    run(w, DRY_S - 60);
    expect(sailsWet(w, ours(w))).toBe(true);
    run(w, 120);
    expect(sailsWet(w, ours(w))).toBe(false);
    expect(courseFireChance(w, ours(w))).toBe(COURSE_FIRE_PER_GUN);
  });
});

describe("wetted again at quarters (T137, Q8)", () => {
  it("about every half hour, told by the second lieutenant, the officer of the watch's voice; and they stay wet", () => {
    const w = frigateAtSea();
    beatToQuarters(w);
    run(w, CLEAR_FOR_ACTION + 1);
    const again = run(w, 2 * REWET_S + 30).filter((e) => e.type === "SailsWetted");
    expect(REWET_S).toBe(1800);
    expect(again).toHaveLength(2);
    expect(again[1]!.t - again[0]!.t).toBeCloseTo(REWET_S, 0);
    expect(describeEvent(again[0]!, w)).toBe("Officer of the watch: The sails are wetted again, sir.");
    expect(eventSpeaker(again[0]!, w)).toBe("officer-of-the-watch");
    expect(DRY_S).toBeGreaterThan(REWET_S);
    expect(sailsWet(w, ours(w))).toBe(true);
  });

  it("the French wet theirs by the same routine, unheard", () => {
    const { w, circe } = shamFight();
    stepWorld(w);
    expect(sailsWet(w, circe)).toBe(true);
    const heard = run(w, REWET_S + 30);
    expect(heard.filter((e) => e.type === "SailsWetted")).toHaveLength(1); // ours alone
    expect(circe.sailsWetAt).toBeGreaterThan(REWET_S);
  });
});
