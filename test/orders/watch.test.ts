/**
 * The watch on vessels (docs/design/the-watch-on-vessels.md, V1): a reckoning of every vessel in
 * sight is kept up all the time, whether or not an order needs it, and the orders about a vessel
 * read it.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

const at = (x: number, y: number) => {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x, y, course: 90, kn: 4 });
  return w;
};
const MATCH: OrderSpec = { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" };

describe("the watch on vessels", () => {
  it("a vessel in sight has a figure before any order names her", () => {
    const w = at(0, -150);
    sail(w, 90);
    const r = ours(w).crew.watch.on.hoy!;
    expect(r.est.ready).toBe(true);
    expect(toKnots(r.est.speed!)).toBeCloseTo(4, 0);
    expect(ours(w).crew.station).toBeNull();
  });

  it("an order about her has her speed at once: no minute's wait with the sails left alone", () => {
    const w = at(0, -150);
    sail(w, 90);
    issueOrder(w, MATCH);
    const events = sail(w, 1);
    expect(events.filter((e) => e.type === "VesselJudged")).toHaveLength(1); // he says her figure with the order
    expect(toKnots(ours(w).crew.station!.view.want)).toBeGreaterThan(3); // and is already working to it
  });

  it("a speed of our own between two orders to match her does not lose her", () => {
    const w = at(0, -150);
    sail(w, 90);
    issueOrder(w, MATCH);
    sail(w, 60);
    issueOrder(w, { kind: "keep-speed", kn: 5 });
    expect(ours(w).crew.station).toBeNull();
    sail(w, 60);
    expect(ours(w).crew.watch.on.hoy!.est.ready).toBe(true); // watched all the while
    issueOrder(w, MATCH);
    sail(w, 1);
    expect(toKnots(ours(w).crew.station!.view.want)).toBeGreaterThan(3);
  });

  it("an order given the moment she is in sight waits for the first figure, as before", () => {
    const w = at(0, -150);
    issueOrder(w, MATCH);
    sail(w, 10);
    expect(ours(w).crew.watch.on.hoy!.est.ready).toBe(false);
    expect(ours(w).crew.station!.view.want).toBe(0);
    expect(sail(w, 80).filter((e) => e.type === "VesselJudged")).toHaveLength(1);
  });

  it("a vessel out of sight is not watched; one made fast alongside is watched no longer", () => {
    const far = at(0, -6 * NAUTICAL_MILE);
    sail(far, 30);
    expect(ours(far).crew.watch.on.hoy).toBeUndefined();

    const w = at(0, -CABLE);
    sail(w, 30);
    expect(ours(w).crew.watch.on.hoy).toBeDefined();
    w.objects.find((o) => o.id === "hoy")!.motion!.state = "lashed";
    sail(w, 10);
    expect(ours(w).crew.watch.on.hoy).toBeUndefined();
  });

  it("draws no chance: the same game with a vessel in sight and with none", () => {
    const seen = at(0, -150), unseen = at(0, -6 * NAUTICAL_MILE);
    sail(seen, 120);
    sail(unseen, 120);
    expect(seen.rng.getState()).toEqual(unseen.rng.getState());
    expect(ours(seen).ship.x).toBe(ours(unseen).ship.x);
  });
});
