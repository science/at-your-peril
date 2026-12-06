import { describe, expect, it } from "vitest";
import { predict } from "../../src/inspect/predict.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { cloneWorld, stepWorld, ours } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "../orders/support.ts";

describe("the prediction ghost", () => {
  it("a cloned world runs on exactly as the original does, and apart from it", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    issueOrder(w, { kind: "tack" });
    sail(w, 20);
    const c = cloneWorld(w);
    expect(ours(c).cls).toBe(ours(w).cls); // the class is shared, not copied
    for (let i = 0; i < 120; i++) stepWorld(c);
    expect(w.t).toBe(20); // the original has not moved
    for (let i = 0; i < 120; i++) stepWorld(w);
    expect(ours(c).ship).toEqual(ours(w).ship);
    expect(ours(c).crew).toEqual(ours(w).crew);
    expect(c.rng.getState()).toEqual(w.rng.getState());
  });

  it("runs her ahead under the orders in force: the ghost's end pose is where she gets to", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    issueOrder(w, { kind: "tack" });
    sail(w, 10);
    const ghost = predict(w, 120);
    expect(w.t).toBe(10);
    expect(ghost[0]!.t).toBe(12);
    expect(ghost.at(-1)!.t).toBe(130);
    sail(w, 120);
    expect(ghost.at(-1)).toEqual({ t: 130, x: ours(w).ship.x, y: ours(w).ship.y, heading: ours(w).ship.heading });
  });
});
