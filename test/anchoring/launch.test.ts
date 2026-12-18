/**
 * The launch a real boat everywhere (anchoring.md, Decided here 23; A8b): she is hoisted out from the booms and is
 * a vessel in the world like the cutters, drawn at her length, heavier and slower; she is kept for the heavy work, so
 * a prize or a landing still gets the cutter unless the launch is named.
 */
import { describe, expect, it } from "vitest";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { boatShapeId, boatToSend, boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { JOLLY_DRAG, LAUNCH_DRAG } from "../../src/ship/classes/cutter.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { stepWorld, type World } from "../../src/orders/world.ts";
import { issueOrder } from "../../src/orders/orders.ts";

function until(w: World, seconds: number, done: (e: GameEvent) => boolean): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) {
    const es = stepWorld(w);
    all.push(...es);
    if (es.some(done)) break;
  }
  return all;
}

describe("the launch, a boat in the world (Decided here 23)", () => {
  it("is a sailing boat of the brig-sloop and the frigate, heavier than the jolly boat, kept for the heavy work", () => {
    for (const cls of [ALBATROSS, APOLLO]) {
      const launch = cls.boats!.find((b) => b.id === "launch")!;
      expect(launch, cls.id).toMatchObject({ vessel: "cutter", heavy: true, drag: LAUNCH_DRAG });
      expect(launch.drawn, cls.id).toBeCloseTo(launch.lengthFt / 25, 6);
    }
    expect(LAUNCH_DRAG).toBeGreaterThan(JOLLY_DRAG);
  });

  it("hoisted out from the booms, she lies alongside as a vessel drawn at her length", () => {
    const w = anchorageLevel(1, { stranger: false });
    issueOrder(w, { kind: "heave-to" }, w.ships[0]!);
    until(w, 6 * 60, () => false);
    expect(hoistOut(w, "launch").ok).toBe(true);
    const es = until(w, 40 * 60, (e) => e.type === "BoatHoistedOut");
    expect(es.some((e) => e.type === "BoatHoistedOut" && e.data?.boat === "launch")).toBe(true);
    const v = boatVessel(w, "launch")!;
    expect(v.ship.name).toBe("launch");
    expect(v.drawn).toBeCloseTo(22 / 25, 6);
    expect(v.shape).toBe(boatShapeId("cutter", 22 / 25));
  });

  it("is not the boat sent to a prize while a cutter is free", () => {
    const w = createFirstCommand(1);
    expect(boatToSend(w)?.boat).toBe("first-cutter");
  });
});
