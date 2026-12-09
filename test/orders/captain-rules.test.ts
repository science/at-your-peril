import { describe, expect, it } from "vitest";
import { captainOf, createCaptain, lookOf } from "../../src/orders/captain.ts";
import { codedAnswer, rulesAnswer, ruleFactsOf } from "../../src/orders/captain-rules.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { shamFight } from "./support.ts";

describe("the coded rules on a plain record of the facts (captain-by-the-labels.md, L1)", () => {
  it("answer every decision of a fight the same from the record as from his whole look", () => {
    const { w, circe } = shamFight();
    const me = ours(w);
    me.officer = createCaptain("circe", { believes: "raw", temperament: "careful" });
    let n = 0;
    for (const end = w.t + 1200; w.t < end;) {
      stepWorld(w);
      for (const v of [circe, me]) {
        const c = captainOf(v), d = c?.pending;
        if (!c || !d) continue;
        const l = lookOf(w, v, c)!;
        const rf = ruleFactsOf(l, d);
        expect(JSON.parse(JSON.stringify(rf))).toEqual(rf); // a plain record, kept as JSON
        expect(rulesAnswer(rf)).toEqual(codedAnswer(l, d));
        n++;
      }
    }
    expect(n).toBeGreaterThan(20);
  });
});
