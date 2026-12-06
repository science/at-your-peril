/**
 * The vessels the master may keep station on (docs/design/keeping-station.md, K2): a sea object
 * under way (the hoy) or another ship, seen the same way; a buoy is no vessel.
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { createObject } from "../../src/objects/objects.ts";
import { trackedVessel } from "../../src/orders/tracked.ts";
import { addVessel, ours } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS, frigateAtSea, hoyUnderWay } from "./support.ts";

describe("a vessel to keep station on", () => {
  it("the hoy under way: where she is, her heading, her way over the ground and half her beam", () => {
    const w = frigateAtSea();
    hoyUnderWay(w, { x: 400, y: 300, course: 90, kn: 4 });
    const v = trackedVessel(w, "hoy")!;
    expect(v).toMatchObject({ id: "hoy", name: "the hoy", x: 400, y: 300, heading: 90 });
    expect(v.east / KNOT).toBeCloseTo(4, 5);
    expect(v.north).toBeCloseTo(0, 5);
    expect(v.halfBeam).toBeGreaterThan(2);
  });

  it("the current carries her as it carries us", () => {
    const w = frigateAtSea();
    w.current = { east: 0, north: 0.5 };
    hoyUnderWay(w, { x: 400, y: 300, course: 90, kn: 4 });
    expect(trackedVessel(w, "hoy")!.north).toBeCloseTo(0.5, 5);
  });

  it("another ship: her place and her way over the ground", () => {
    const w = frigateAtSea();
    addVessel(w, { id: "consort", cls: APOLLO, name: "Consort", preset: "plain sail", heading: 180, speedKn: 6, x: 400, y: 20, weatherliness: F5_WEATHERLINESS });
    const v = trackedVessel(w, "consort")!;
    expect(v).toMatchObject({ id: "consort", name: "Consort", x: 400, y: 20, heading: 180 });
    expect(v.north / KNOT).toBeCloseTo(-6, 1);
    expect(v.halfBeam).toBeCloseTo(APOLLO.hull.beam / 2, 5);
  });

  it("a buoy is no vessel, nor our own ship, nor nothing", () => {
    const w = frigateAtSea();
    w.objects.push(createObject("can", { id: "no1", name: "No. 1", x: 100, y: 100 }));
    expect(trackedVessel(w, "no1")).toBeNull();
    expect(trackedVessel(w, ours(w).id)).toBeNull();
    expect(trackedVessel(w, "nobody")).toBeNull();
  });
});
