/**
 * The anchors in the god view's frame (anchoring.md, "The god view"; A11): each anchor in use with its point, the
 * cable's end aboard, the strain, the swinging circle, a slipped anchor's buoy, a spring, and one being laid out.
 */
import { describe, expect, it } from "vitest";
import { layOut, slip, swingRoom, tackleOf } from "../../src/orders/anchors.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { rideFor, riding, sloopOnTheAnchorage } from "./support.ts";

describe("the anchors in the frame (anchoring.md, A11)", () => {
  it("none in use: no anchors in the frame", () => {
    const w = sloopOnTheAnchorage({ heading: 0, speedKn: 4 });
    expect(snapshot(w).ships[0]!.anchors).toBeUndefined();
  });

  it("riding: the anchor, the cable from her hawse, its strain and strength, and the swinging circle", () => {
    const { w, a } = riding({ windKn: 20, scope: 5 });
    rideFor(w, 10);
    const f = snapshot(w).ships[0]!.anchors!;
    expect(f).toHaveLength(1);
    const x = f[0]!;
    expect(x).toMatchObject({ id: "best-bower", name: "best bower", where: "down", bitten: true, at: a.at, out: a.out });
    expect(x.from).toBeDefined();
    expect(x.tension).toBeGreaterThan(0);
    expect(x.strength).toBeGreaterThan(x.tension!);
    expect(x.radius).toBeGreaterThan(0.8 * a.out!);
    expect(x.radius).toBeLessThan(a.out! + ALBATROSS.hull.lwl);
  });

  it("riding: the least water in her swinging circle at the next low water, and where, as the master reckons it", () => {
    const { w, v, a } = riding({ windKn: 20, scope: 5 });
    rideFor(w, 10);
    const x = snapshot(w).ships[0]!.anchors![0]!;
    const room = swingRoom(w, v, a);
    expect(x.low).toEqual({ least: room.least, at: room.at, lowAt: room.lowAt });
    expect(room.least).toBeGreaterThan(ALBATROSS.hull.draught); // deep water: she does not touch
  });

  it("slipped: its buoy; a spring rigged: the spring's end at her quarter", () => {
    const { w, v } = riding({ windKn: 12, scope: 5, spring: 1 });
    rideFor(w, 5);
    expect(snapshot(w).ships[0]!.anchors![0]!.spring?.from).toBeDefined();
    slip(w, v, "best-bower");
    rideFor(w, 3);
    const f = snapshot(w).ships[0]!.anchors!.find((x) => x.id === "best-bower")!;
    expect(f.where).toBe("slipped");
    expect(f.buoy).toBeDefined();
    expect(f.from).toBeUndefined();
  });

  it("dragging: the track it has dragged along the ground since it last held", () => {
    // (Scope 3 since T141: the recalibrated sloop held at five for the hour.)
    const { w } = riding({ windKn: 34, scope: 3, sea: 4.8 });
    let x: ReturnType<typeof snapshot>["ships"][number]["anchors"] = undefined;
    for (let m = 0; m < 60 && !x?.[0]?.dragFrom; m++) { rideFor(w, 1); x = snapshot(w).ships[0]!.anchors; }
    const a = x![0]!;
    expect(a.dragging).toBe(true);
    expect(Math.hypot(a.at!.x - a.dragFrom!.x, a.at!.y - a.dragFrom!.y)).toBeCloseTo(a.slid!, 0);
  });

  it("being laid out: where the boat takes it", () => {
    const w = sloopOnTheAnchorage({ heading: 0, speedKn: 0, preset: "bare poles" });
    const v = w.ships[0]!;
    for (const a of tackleOf(v)) a.bent = true;
    expect(layOut(w, v, "stream", { bearing: 180, distance: 150 }).ok).toBe(true);
    const f = snapshot(w).ships[0]!.anchors!.find((x) => x.id === "stream")!;
    expect(f.where).toBe("laying-out");
    expect(Math.hypot(f.to!.x - v.ship.x, f.to!.y - v.ship.y)).toBeGreaterThan(140);
  });
});
