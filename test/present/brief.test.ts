import { describe, expect, it } from "vitest";
import { lookOf, startPlan, type Decision } from "../../src/orders/captain.ts";
import { captainBrief, doctrineCase, PLAN_NOTES, STRATEGY_NOTES } from "../../src/present/brief.ts";
import { PLANS, STRATEGIES } from "../../src/orders/captain.ts";
import { shamFight } from "../orders/support.ts";

const decision = (over: Partial<Decision> = {}): Decision => ({ id: 1, about: "plan", why: "review", raised: 0, due: 30, options: ["close", "engage-abeam"], facts: null as never, ...over });

describe("the opposing captain's brief (the-opposing-captain.md, P7)", () => {
  it("holds no figures at all: Jev is not a calculator", () => {
    const { w, circe, captain } = shamFight();
    const b = captainBrief(w, circe, captain, decision());
    for (const [k, v] of Object.entries(b)) expect(v, k).not.toMatch(/\d/);
    expect(doctrineCase(w, circe, captain)).not.toMatch(/\d/);
  });

  it("says where she lies, who holds the gauge, whose guns reach farther, and the rumour of her people", () => {
    const { w, circe, captain } = shamFight();
    const b = captainBrief(w, circe, captain, decision());
    expect(b.role).toMatch(/^Captain of the Circe, a frigate of thirty-two guns/);
    expect(b.role).toMatch(/the Apollo, a frigate of thirty-six guns/);
    expect(b.wind).toMatch(/We hold the weather gauge/);
    expect(b.guns).toMatch(/Her eighteen-pounders outrange our twelve-pounders/);
    expect(b.guns).toMatch(/smart at their guns/);
    expect(b.guns).toMatch(/at long range her broadside is much the heavier/); // out of range, weighed as at long range
    expect(b.guns).toMatch(/our people are new to the guns/i);
    expect(b.her).toMatch(/^The Apollo: on our (lee|weather)? ?(bow|beam|quarter)|^The Apollo: (right )?(ahead|astern)/);
  });

  it("gives the plan in hand, how long it has run, and why he is asked", () => {
    const { w, circe, captain } = shamFight();
    const l = lookOf(w, circe, captain)!;
    startPlan(l, "close");
    w.t = 240;
    const b = captainBrief(w, circe, captain, decision({ why: "she-altered" }));
    expect(b.plan).toMatch(/close her, for a few minutes/);
    expect(b.why).toMatch(/She has altered course/);
    expect(captainBrief(w, circe, { ...captain, plan: null }, decision({ why: "start" })).plan).toMatch(/none yet/);
  });

  it("puts the strategy as doctrine: a general case, with no names", () => {
    const { w, circe, captain } = shamFight();
    const d = doctrineCase(w, circe, captain);
    expect(d).not.toMatch(/Apollo|Circe/);
    expect(d).toMatch(/A frigate with lighter guns and a raw crew meets a larger frigate with heavier guns/);
    expect(d).toMatch(/to windward/);
    expect(d).toMatch(/half a cable is forbidden/);
  });

  it("has a note, in the period's terms, for every plan and every strategy", () => {
    for (const p of PLANS) expect(PLAN_NOTES[p].length, p).toBeGreaterThan(20);
    for (const s of STRATEGIES) expect(STRATEGY_NOTES[s].length, s).toBeGreaterThan(20);
  });
});
