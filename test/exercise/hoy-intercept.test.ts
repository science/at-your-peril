/**
 * Par for the hoy is a stern chase (docs/design/the-con.md, P1): the master steers straight for
 * her as she is and comes up in her wake. A captain who steers for where she will be gets up with
 * her sooner. This measures the chase alone, to the moment the frigate is first within 150 m of
 * her. (The whole trial is not compared: what follows the chase, ranging up and closing her side,
 * varies by more from one run to the next than the chase saves. See "As built" in the plan.)
 */
import { describe, expect, it } from "vitest";
import { createTrial } from "../../src/exercise/trials.ts";
import { boardingOrders } from "../../src/exercise/par.ts";
import { interceptOf } from "../../src/exercise/ways.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const NEAR = 150; // m
const hoyOf = (w: World) => w.objects.find((o) => o.id === "hoy")!;

/** The trial sailed under par's sail to the start line; then `after` is called at each step until she is within `NEAR` of the hoy. Seconds from the start. */
function chase(seed: number, after: (w: World) => void): number {
  const w = createTrial("hoy", seed, { par: false });
  const ex = w.exercise!;
  if (ex.kind !== "board") throw new Error("a boarding");
  w.officers.enabled = false;
  issueOrder(w, { kind: "make-sail", preset: ex.parSail });
  issueOrder(w, { kind: "sail-course" });
  for (const end = w.t + 3600; w.t < end;) {
    stepWorld(w);
    if (!ex.progress.started) continue;
    const me = ours(w).ship, hoy = hoyOf(w);
    if (Math.hypot(hoy.x - me.x, hoy.y - me.y) < NEAR) return w.t - ex.progress.startT!;
    after(w);
  }
  throw new Error("never up with her");
}

/** The captain's way: every half minute, the course for where her weather quarter (80 m astern of her and 60 m out) will be when the frigate gets there. */
function steerTheIntercept(): (w: World) => void {
  let next = 0;
  return (w) => {
    if (w.t < next) return;
    next = w.t + 30;
    const aim = interceptOf(w, 80, 60);
    if (aim) issueOrder(w, { kind: "steer", heading: aim.heading });
  };
}

describe("the chase of the hoy: the master's stern chase, and the captain's intercept", () => {
  for (const seed of [1, 2, 3]) {
    it(`seed ${seed}: steering for where she will be, the captain is up with her a minute or more before the master would be`, () => {
      const master = chase(seed, boardingOrders); // "lay the hoy aboard" as she crosses the line, as par plays it
      const captain = chase(seed, steerTheIntercept());
      expect(master - captain).toBeGreaterThan(60);
      expect(master - captain).toBeLessThan(180); // and it is no more than that: she starts four cables off
    });
  }
});
