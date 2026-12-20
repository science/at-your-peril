/**
 * A sequence of orders from one command ("wear, then steer south"): each is issued when the one
 * before it is done, without waiting on the captain, and only the last asks for orders.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { belay, issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { frigateAtSea, sail } from "./support.ts";
import { ours } from "../../src/orders/world.ts";

const types = (events: { type: string }[]) => events.map((e) => e.type).filter((t) => t === "OrderStepDone" || t === "OrderCompleted");

describe("a sequence of orders", () => {
  it("issues each order when the one before is done; only the last completes for the captain", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "wear" }, { kind: "steer", heading: 200 }]);
    expect(ours(w).order?.spec.kind).toBe("wear");
    const events = sail(w, 900, (t) => t.includes("OrderCompleted"));
    expect(types(events)).toEqual(["OrderStepDone", "OrderCompleted"]);
    const step = events.find((e) => e.type === "OrderStepDone")!;
    expect(step.significance).toBe(0); // no pause between the steps
    expect(step.data).toMatchObject({ kind: "wear", next: "steer" });
    expect(events.find((e) => e.type === "OrderCompleted")!.data).toMatchObject({ kind: "steer" });
    expect(Math.abs(norm180(ours(w).ship.heading - 200))).toBeLessThan(5);
    expect(ours(w).queue).toBeNull();
  });

  it("a sail order runs alongside the order after it: both are issued at once", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "make-sail", preset: "topsails" }, { kind: "steer", heading: 120 }]);
    expect(ours(w).sailOrder?.spec).toEqual({ kind: "make-sail", preset: "topsails" });
    expect(ours(w).order?.spec).toEqual({ kind: "steer", heading: 120 });
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: 120 });
    expect(ours(w).queue).toBeNull();
  });

  it("a sail order and the order after it go together; the rest of the sequence follows that order", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "make-sail", preset: "topsails" }, { kind: "wear" }, { kind: "steer", heading: 200 }]);
    expect(ours(w).order?.spec.kind).toBe("wear");
    expect(ours(w).queue).toEqual({ after: ours(w).order!.id, specs: [{ kind: "steer", heading: 200 }] });
  });

  it("a step that is a sail order brings the order after it with it", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "wear" }, { kind: "make-sail", preset: "topsails" }, { kind: "steer", heading: 200 }]);
    sail(w, 900, (t) => t.includes("OrderStepDone"));
    expect(ours(w).sailOrder?.spec).toEqual({ kind: "make-sail", preset: "topsails" });
    expect(ours(w).order?.spec).toEqual({ kind: "steer", heading: 200 });
    expect(ours(w).queue).toBeNull();
  });

  it("another sail order does not lose the course given with the first (UAT: 'set all plain sail and set course east')", () => {
    const w = frigateAtSea({ heading: 0, preset: "topsails", windFrom: 300 });
    issueOrders(w, [{ kind: "make-sail", preset: "all plain sail" }, { kind: "steer", heading: 90 }]);
    sail(w, 9.5);
    issueOrders(w, [{ kind: "carry-sail" }]);
    sail(w, 300);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: 90 });
    expect(Math.abs(norm180(ours(w).ship.heading - 90))).toBeLessThan(5);
  });

  it("a sequence waiting on a sail order ends when another sail order replaces that one", () => {
    const w = frigateAtSea({ heading: 90, preset: "topsails" });
    issueOrders(w, [{ kind: "make-sail", preset: "plain sail" }, { kind: "make-sail", preset: "all plain sail" }, { kind: "steer", heading: 120 }]);
    expect(ours(w).queue?.after).toBe(ours(w).sailOrder!.id);
    issueOrders(w, [{ kind: "carry-sail" }]);
    expect(ours(w).queue).toBeNull();
  });

  it("a new order from the captain, or belay, ends the sequence; a sail order alone does not", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "steer", heading: 100 }, { kind: "steer", heading: 140 }]);
    issueOrders(w, [{ kind: "make-sail", preset: "topsails" }]);
    expect(ours(w).queue?.specs).toEqual([{ kind: "steer", heading: 140 }]);
    issueOrders(w, [{ kind: "steer", heading: 80 }]);
    expect(ours(w).queue).toBeNull();
    issueOrders(w, [{ kind: "steer", heading: 100 }, { kind: "steer", heading: 140 }]);
    belay(w);
    expect(ours(w).queue).toBeNull();
  });

  it("issueOrder alone leaves no sequence behind", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 100 });
    expect(ours(w).queue).toBeNull();
  });
});
