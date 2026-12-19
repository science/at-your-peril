/**
 * The imperfect French captain (the-imperfect-captain.md; the user: "the captain never makes mistakes... the seeming
 * perfection to which this ship maintains that range seems unrealistic for the period"). A captain with a character
 * judges the range by eye, his error drifting as he looks again, and is slow to act on a change he wants in the plan
 * he has. Both are drawn from his own dice and scaled by his character; a captain without one (par's Apollo, most
 * tests) is as exact as before.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { CABLE } from "../../src/core/units.ts";
import { CHARACTER_BOUNDS, drawCharacter, lookOf, rangeJudgement, startPlan, type Character } from "../../src/orders/captain.ts";
import { DOCTRINE } from "../../src/orders/captain-rules.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { shamFight } from "./support.ts";

const STEADY: Character = { doctrine: DOCTRINE, range: 1, alarm: 60, think: 1, hold: 1 };

/** The Circe engaging the Apollo abeam three cables off, both standing east: the true range, each 10 s over `s` seconds after the first two minutes. */
function engaged(character: Character | undefined, seed = 1, s = 900): { ranges: number[]; held: number[] } {
  const { w, circe, captain } = shamFight({ seed, x: 0, y: 3 * CABLE, heading: 90, speedKn: 6, captain: { temperament: "careful", ...(character ? { character } : {}) } });
  const a = ours(w);
  issueOrder(w, { kind: "steer", heading: 90 });
  captain.strategy = "close";
  stepWorld(w);
  startPlan(lookOf(w, circe, captain)!, "engage-abeam");
  captain.pending = null;
  captain.nextReview = Infinity;
  for (const end = w.t + 120; w.t < end;) stepWorld(w);
  const ranges: number[] = [], held: number[] = [];
  for (const end = w.t + s; w.t < end;) {
    stepWorld(w);
    if (Math.round(w.t * 2) % 20 === 0) {
      ranges.push(Math.hypot(a.ship.x - circe.ship.x, a.ship.y - circe.ship.y));
      const o = circe.order?.spec;
      if (o?.kind === "keep-station" && o.at && "range" in o.at) held.push(o.at.range);
    }
  }
  return { ranges, held };
}

const sd = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };

describe("the imperfect French captain", () => {
  it("draws his eye and his slowness within their bounds", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const ch = drawCharacter(new Rng(seed));
      for (const k of ["eye", "react"] as const) {
        expect(ch[k], k).toBeGreaterThanOrEqual(CHARACTER_BOUNDS[k][0]);
        expect(ch[k], k).toBeLessThanOrEqual(CHARACTER_BOUNDS[k][1]);
      }
    }
  });

  it("judges the range by eye: his error about his figure, drifting as he looks again; the same each time it is played", () => {
    const ratios = (eye: number) => {
      const { w, circe, captain } = shamFight({ captain: { character: { ...STEADY, eye, react: 0 } } });
      const out: number[] = [];
      for (let i = 0; i < 400; i++) { w.t += 30; out.push(rangeJudgement(w, circe, captain)); }
      return out;
    };
    const r = ratios(0.15);
    const mean = r.reduce((a, b) => a + b, 0) / r.length;
    expect(mean).toBeGreaterThan(0.95);
    expect(mean).toBeLessThan(1.05);
    expect(sd(r)).toBeGreaterThan(0.1);
    expect(sd(r)).toBeLessThan(0.2);
    // It drifts: a look half a minute on is much like the last.
    const steps = r.slice(1).map((x, i) => x - r[i]!);
    expect(sd(steps)).toBeLessThan(0.75 * sd(r));
    expect(ratios(0.15)).toEqual(r);
  });

  it("a captain without a character, or with no eye given, judges it exactly", () => {
    const { w, circe, captain } = shamFight();
    expect(rangeJudgement(w, circe, captain)).toBe(1);
    const old = shamFight({ captain: { character: STEADY } });
    expect(rangeJudgement(old.w, old.circe, old.captain)).toBe(1);
  });

  it("holds her where he believes his range is: the station he gives moves as his judgement does, and so does the range", () => {
    // Over the steady part of the fight: with the carronades served quicker (T97, 2026-12-18) it is decided after about
    // ten minutes, and both ranges fall from some 560 m to 220 m by the harm done, at seeds 1 to 3. It was 900 s.
    const perfect = engaged(undefined, 1, 400), sloppy = engaged({ ...STEADY, eye: 0.15, react: 15 }, 1, 400);
    expect(new Set(perfect.held).size).toBeLessThanOrEqual(2);
    expect(new Set(sloppy.held).size).toBeGreaterThan(5);
    expect(sd(sloppy.ranges)).toBeGreaterThan(2 * sd(perfect.ranges));
    // He still fights: nowhere near the half-cable limit, and not run off out of range.
    expect(Math.min(...sloppy.ranges)).toBeGreaterThan(0.7 * CABLE);
    expect(Math.max(...sloppy.ranges)).toBeLessThan(8 * CABLE);
  });
});
