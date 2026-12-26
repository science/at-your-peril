/**
 * Laying her back on her cable (T223; the user's UAT of the landing, 2026-12-25: the anchor let go, the cable slack, and
 * the captain ordering a knot of way to draw it taut). The master backs the topsails for a little sternway, veers the
 * cable under check so that she comes to it without a jerk, takes the sail in as the anchor bites, and reports her
 * brought up. Lever p. 97 and Steel pp. 292-294 (docs/references/anchors.md, 2.1).
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { bitesIn, layBack } from "../../src/orders/lay-back.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { isSet } from "../../src/ship/ship.ts";
import { norm180 } from "../../src/core/angles.ts";
import { rideFor, riding, sloopOnTheAnchorage } from "./support.ts";

/** The sloop under topsails with a little way on, across the wind, her best bower just let go and the cable running out. */
function justLetGo(o: { windKn?: number; preset?: string; seed?: number } = {}) {
  const w = sloopOnTheAnchorage({ heading: 225, speedKn: 1.5, windKn: o.windKn ?? 14, preset: o.preset ?? "topsails", ...(o.seed ? { seed: o.seed } : {}) });
  const s = createSession(w, { autoPause: "off" });
  const v = ours(w), a = tackleOf(v)[0]!;
  a.bent = true;
  a.where = "cock-billed";
  const say = (l: string) => execute(s, l).join("\n");
  expect(say("let go the best bower")).toMatch(/Let go, sir/);
  return { w, s, v, a, say };
}
/** Run on until the anchor bites; the minutes it took, and the greatest strain on the cable over `minutes`. */
function until(w: World, minutes: number): { bit: number; peak: number; events: ReturnType<typeof stepWorld> } {
  const a = tackleOf(ours(w))[0]!, t0 = w.t, events: ReturnType<typeof stepWorld> = [];
  let bit = Infinity;
  while (w.t < t0 + minutes * 60) { events.push(...stepWorld(w)); if (a.bitten && bit === Infinity) bit = (w.t - t0) / 60; }
  return { bit, peak: a.peak ?? 0, events };
}

describe("lay her back on her cable", () => {
  it.each(["lay her back on her cable", "lay her back on the cable", "lay her back", "back the main topsail and lay her back on the cable", "set the anchor", "back her down on the anchor", "bring her up on the cable"])("%s: the master does it", (line) => {
    const p = justLetGo();
    expect(p.say(line)).toMatch(/Master: Aye aye, sir\. I'll back the topsails and give her a little sternway/);
    expect(p.v.layingBack).toBeDefined();
  });

  it("the topsails are backed, she goes astern, and the anchor bites sooner than if she is left alone", () => {
    const alone = justLetGo(), back = justLetGo();
    alone.say("bare poles");
    back.say("lay her back on her cable");
    const left = until(alone.w, 40), laid = until(back.w, 40);
    expect(laid.bit).toBeLessThan(left.bit);
  });

  it("the sail comes in as it bites; brought up, he says so once, and she lies head to wind with the cable veered", () => {
    const p = justLetGo(), want = p.a.work?.kind === "veer" ? p.a.work.to : 0;
    p.say("lay her back on her cable");
    const { events } = until(p.w, 40);
    expect(events.filter((e) => e.type === "BroughtUp")).toHaveLength(1);
    expect(events.some((e) => e.type === "AnchorDragging")).toBe(false);
    expect(Object.values(p.v.ship.sails).some((x) => isSet(x))).toBe(false);
    expect(p.v.layingBack).toBeUndefined();
    expect(p.a.out).toBeCloseTo(want, 0);
    expect(Math.abs(norm180(p.w.wind.meanDir - p.v.ship.heading))).toBeLessThan(35);
  });

  it.each([18, 25])("in %i knots the cable, checked gently, takes no greater strain than half as much again as left alone", (windKn) => {
    const alone = justLetGo({ windKn }), back = justLetGo({ windKn });
    alone.say("bare poles");
    back.say("lay her back on her cable");
    const left = until(alone.w, 30), laid = until(back.w, 30);
    expect(laid.bit).toBeLessThan(left.bit);
    expect(laid.peak).toBeLessThan(1.5 * left.peak);
  });

  it("in a light air he keeps the topsails aback at the end of the cable, and reports her brought up", () => {
    for (const seed of [1, 2]) {
      const p = justLetGo({ windKn: 6, seed });
      p.say("lay her back on her cable");
      const { events } = until(p.w, 45);
      expect(events.filter((e) => e.type === "BroughtUp"), `seed ${seed}`).toHaveLength(1);
      expect(events.some((e) => e.type === "WontLieBack")).toBe(false);
      expect(Object.values(p.v.ship.sails).some((x) => isSet(x))).toBe(false);
    }
  });

  it("from bare poles he sets the topsails to do it", () => {
    const p = justLetGo({ preset: "bare poles" });
    p.say("lay her back on her cable");
    rideFor(p.w, 6);
    expect(isSet(p.v.ship.sails["main-topsail"]!) || p.a.bitten).toBe(true);
  });

  it("in a strong breeze he sets no sail, and only checks the cable as she drives back on it", () => {
    const p = justLetGo({ windKn: 25, preset: "bare poles" });
    expect(p.say("lay her back on her cable")).toMatch(/wind enough to take her back without sail/);
    rideFor(p.w, 4);
    expect(isSet(p.v.ship.sails["main-topsail"]!)).toBe(false);
  });

  it("not at anchor, already bitten, or with no wind, he says why not", () => {
    const w = sloopOnTheAnchorage(), s = createSession(w, { autoPause: "off" });
    expect(execute(s, "lay her back on her cable").join("\n")).toBe("Master: We're not at anchor, sir.");
    const r = riding({ windKn: 14, scope: 5 });
    r.a.bitten = true; r.a.dragging = false;
    expect(execute(createSession(r.w, { autoPause: "off" }), "lay her back on her cable").join("\n")).toMatch(/bitten already, sir/);
    const calm = justLetGo({ windKn: 1 });
    expect(calm.say("lay her back on her cable")).toMatch(/not wind enough to lay her back/);
  });

  it("an order that takes her elsewhere ends it: weighing, slipping, or bare poles", () => {
    for (const line of ["weigh anchor", "slip the cable", "bare poles"]) {
      const p = justLetGo();
      p.say("lay her back on her cable");
      rideFor(p.w, 0.5);
      p.say(line);
      rideFor(p.w, 0.1);
      expect(p.v.layingBack, line).toBeUndefined();
    }
  });
  it("bare poles: the cable goes on running out to what he meant to veer", () => {
    const p = justLetGo(), want = p.a.work?.kind === "veer" ? p.a.work.to : 0;
    p.say("lay her back on her cable");
    rideFor(p.w, 0.5);
    p.say("bare poles");
    rideFor(p.w, 10);
    expect(p.a.out).toBeCloseTo(want, 0);
  });

  it("next runs on until she is brought up, with no question of what to wait for", () => {
    const p = justLetGo();
    p.say("lay her back on her cable");
    let said = p.say("next");
    for (let i = 0; i < 3 && !/Brought up/.test(said); i++) said += p.say("next");
    expect(said).toMatch(/Brought up in \w+(?:-\w+)? fathoms/);
    expect(said).not.toMatch(/Shall I|until what|run on/i);
    expect(p.v.layingBack).toBeUndefined();
    expect(p.w.t).toBeLessThan(45 * 60);
  });

  it("is refused by a guard that takes no ship but one at anchor", () => {
    const w = sloopOnTheAnchorage();
    expect(layBack(w, ours(w))).toEqual({ ok: false, why: "not anchored" });
  });
});

describe("whether she is anchored firmly", () => {
  it.each(["are we anchored firmly?", "are we at anchor", "has it bitten", "has the anchor bitten?", "is the anchor firm?"])("%s: not bitten, he says why, how long, and how he will tell", (line) => {
    const p = justLetGo();
    rideFor(p.w, 1);
    const said = p.say(line);
    expect(said).toMatch(/not bitten yet, sir: the cable's slack, and it bites only when she has drifted back and drawn it taut/);
    expect(said).toMatch(/about \w+(?:-\w+)? minutes|a few minutes|an hour or more/);
    expect(said).toMatch(/by a lead on the ground, for there's no land to be seen/); // none in sight of the test anchorage
    expect(said).toMatch(/\(lay her back on her cable/);
  });
  it("how long he says is near what it takes", () => {
    const p = justLetGo();
    p.say("bare poles");
    rideFor(p.w, 5);
    const said = bitesIn(p.w, p.v, p.a) / 60, took = until(p.w, 60).bit;
    expect(said).toBeGreaterThan(took / 3);
    expect(said).toBeLessThan(took * 3);
  });
});

describe("how to stop her jerking at her cable", () => {
  it.each(["how do I stop her jerking?", "how do we stop the cable jerking", "she's snubbing", "how can I ease the cable?"])("%s: more cable", (line) => {
    const { w } = riding({ windKn: 20, scope: 5 });
    rideFor(w, 5);
    expect(execute(createSession(w, { autoPause: "off" }), line).join("\n")).toMatch(/Master: More cable, sir.*\(veer more cable/s);
  });
  it("and more cable does ease it: the greatest strain is less at nine times the depth than at four, in the same sea", () => {
    const peak = (scope: number) => { const r = riding({ windKn: 25, scope, sea: 2 }); rideFor(r.w, 20); r.a.peak = 0; rideFor(r.w, 20); return r.a.peak!; };
    expect(peak(9)).toBeLessThan(peak(4));
  });
});
