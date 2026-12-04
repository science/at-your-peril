import { describe, expect, it } from "vitest";
import { snapshot, FRAME_VERSION } from "../../src/inspect/frame.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { cloneWorld, createWorld, DEFAULT_ORIGIN, stepWorld } from "../../src/orders/world.ts";
import { createObject } from "../../src/objects/objects.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "../orders/support.ts";

describe("the god-view frame", () => {
  it("is plain, versioned JSON", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    issueOrder(w, { kind: "full-and-by" });
    sail(w, 30);
    const f = snapshot(w);
    expect(f.v).toBe(FRAME_VERSION);
    expect(JSON.parse(JSON.stringify(f))).toEqual(f);
    expect(f.t).toBe(30);
    expect(f.ships).toHaveLength(1);
  });

  it("holds the truth the captain cannot see: position, forces, every yard and the rudder", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    sail(w, 30);
    const s = snapshot(w).ships[0]!;
    expect(s.pose.x).toBe(w.ship.x);
    expect(s.pose.y).toBe(w.ship.y);
    expect(s.rudder.angle).toBe(w.ship.rudder);
    expect(s.trim.main).toEqual(w.ship.trim.main);
    expect(s.forces.total.x).toBe(w.tel!.forces.total.x);
    expect(s.masts.map((m) => m.id)).toEqual(["bowsprit", "fore", "main", "mizzen"]);
    const topsail = s.sails.find((x) => x.id === "main-topsail")!;
    expect(topsail).toMatchObject({ set: true, mast: "main", kind: "square" });
    expect(topsail.force!.x).toBeGreaterThan(0);
    expect(s.sections.find((x) => x.id === "main-top")!.stress).toBeGreaterThan(0);
    expect(s.captain.speedKn * 2).toBe(Math.round(s.captain.speedKn * 2)); // the captain's view, for comparison
  });

  it("reports the rudder ordered within its stops, as the helm can give it", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    w.ship.rudderCmd = -114.6; // the helmsman's raw demand in a hard turn
    const s = snapshot(w).ships[0]!;
    expect(s.rudder.cmd).toBe(-s.rudder.max);
  });

  it("shows the crew's intent: order, manoeuvre phase, helm target, the mark", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    issueOrder(w, { kind: "beat-to", bearing: 0, distanceNm: 3 });
    sail(w, 30);
    let s = snapshot(w).ships[0]!;
    expect(s.crew.order).toBe("beat to N, 3 miles");
    expect(s.nav.mark).not.toBeNull();
    expect(s.nav.mark!.lane).toBeGreaterThan(0);
    expect(s.crew.targetHeading).not.toBeNull();
    issueOrder(w, { kind: "tack" });
    sail(w, 10);
    s = snapshot(w).ships[0]!;
    expect(s.crew.manoeuvre).toMatchObject({ kind: "tack" });
  });

  it("carries the events of the step it was taken after, in the officers' words", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "tack" });
    const events = stepWorld(w);
    const f = snapshot(w, events);
    expect(f.events).toHaveLength(events.length);
    expect(f.events[0]).toMatchObject({ ...events[0], text: "“Ready about! Stations for stays!”" });
    expect(snapshot(w).events).toEqual([]);
  });

  it("taking snapshots never changes what happens", () => {
    const run = (look: boolean) => {
      const w = frigateAtSea({ heading: 300, speedKn: 6, seed: 4 });
      issueOrder(w, { kind: "beat-to", bearing: 0, distanceNm: 1 });
      for (let i = 0; i < 1200; i++) {
        stepWorld(w);
        if (look) snapshot(w);
      }
      return [w.ship.x, w.ship.y, w.ship.heading, w.rng.getState()];
    };
    expect(run(true)).toEqual(run(false));
  });
});

describe("the chart", () => {
  it("carries the world's geographic origin, so the page can draw latitude and longitude", () => {
    const w = frigateAtSea({ heading: 300 });
    expect(snapshot(w).chart.origin).toEqual(w.origin);
    expect(w.origin).toEqual(DEFAULT_ORIGIN);
  });

  it("a world can be set anywhere on the globe", () => {
    const w = createWorld({
      cls: APOLLO, name: "Apollo", preset: "topsails", heading: 0, speedKn: 4, wind: { from: 90, kn: 12 }, seed: 1,
      weatherliness: F5_WEATHERLINESS, origin: { lat: -34, lon: 18.5 },
    });
    expect(snapshot(w).chart.origin).toEqual({ lat: -34, lon: 18.5 });
  });
});

describe("objects in the sea", () => {
  it("the frame carries every object with its footprint, and cloning the world copies them", () => {
    const w = frigateAtSea({ heading: 300 });
    w.objects.push(createObject("can", { id: "1", name: "No. 1", x: 500, y: 200 }));
    const o = snapshot(w).objects[0]!;
    expect(o).toMatchObject({ id: "1", name: "No. 1", kind: "can", pose: { x: 500, y: 200, heading: 0 }, touching: false });
    expect(o.footprint).toEqual(w.objects[0]!.footprint);
    const copy = cloneWorld(w);
    copy.objects[0]!.x = 0;
    expect(w.objects[0]!.x).toBe(500);
  });
});
