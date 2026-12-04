/**
 * A sequence of orders from one command ("wear, then steer south"): each is issued when the one
 * before it is done, without waiting on the captain, and only the last asks for orders.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { belay, issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { frigateAtSea, sail } from "./support.ts";

const types = (events: { type: string }[]) => events.map((e) => e.type).filter((t) => t === "OrderStepDone" || t === "OrderCompleted");

describe("a sequence of orders", () => {
  it("issues each order when the one before is done; only the last completes for the captain", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "wear" }, { kind: "steer", heading: 200 }]);
    expect(w.order?.spec.kind).toBe("wear");
    const events = sail(w, 900, (t) => t.includes("OrderCompleted"));
    expect(types(events)).toEqual(["OrderStepDone", "OrderCompleted"]);
    const step = events.find((e) => e.type === "OrderStepDone")!;
    expect(step.significance).toBe(0); // no pause between the steps
    expect(step.data).toMatchObject({ kind: "wear", next: "steer" });
    expect(events.find((e) => e.type === "OrderCompleted")!.data).toMatchObject({ kind: "steer" });
    expect(Math.abs(norm180(w.ship.heading - 200))).toBeLessThan(5);
    expect(w.queue).toBeNull();
  });

  it("a sail order in the sequence waits its turn too", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "make-sail", preset: "topsails" }, { kind: "steer", heading: 120 }]);
    expect(w.order).toBeNull();
    const events = sail(w, 900, (t) => t.includes("OrderCompleted"));
    expect(types(events)).toEqual(["OrderStepDone", "OrderCompleted"]);
    expect(w.crew.helm.order).toEqual({ kind: "course", heading: 120 });
  });

  it("a new order from the captain, or belay, ends the sequence; a sail order alone does not", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "steer", heading: 100 }, { kind: "steer", heading: 140 }]);
    issueOrders(w, [{ kind: "make-sail", preset: "topsails" }]);
    expect(w.queue?.specs).toEqual([{ kind: "steer", heading: 140 }]);
    issueOrders(w, [{ kind: "steer", heading: 80 }]);
    expect(w.queue).toBeNull();
    issueOrders(w, [{ kind: "steer", heading: 100 }, { kind: "steer", heading: 140 }]);
    belay(w);
    expect(w.queue).toBeNull();
  });

  it("issueOrder alone leaves no sequence behind", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 100 });
    expect(w.queue).toBeNull();
  });
});
