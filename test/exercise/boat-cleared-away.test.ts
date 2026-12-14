/**
 * Clearing away early is a smart way in "follow the cutter" (tickets.md, T43; the user, 2026-12-14, answering T37's
 * question 5): the exercise's clock starts at the order to hoist her out, not when the clearing away begins, and the
 * exercise may be begun with her cleared away. The captain's foresight is his own.
 */
import { describe, expect, it } from "vitest";
import { beginStation, createBoard, placeAtStation } from "../../src/exercise/board.ts";
import { boatSeen } from "../../src/orders/boat-seen.ts";
import { clearAway, FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const ID = FIRST_CUTTER;

function atTheBoatStation(): World {
  const w = createBoard(1, { par: false, part: 2 });
  placeAtStation(w, "boat");
  return w;
}

/** Steps the world until `done`, up to `seconds`. */
function until(w: World, done: () => boolean, seconds: number): void {
  for (const end = w.t + seconds; w.t < end && !done(); ) stepWorld(w);
}

describe("the exercise's clock and a boat cleared away (T43)", () => {
  it("the judges see the hoisting out begun at the order to hoist her out, not at the clearing away", () => {
    const w = atTheBoatStation();
    const stage = (kind: string): GameEvent => ({ t: w.t, type: "BoatStage", significance: 0, data: { boat: ID, kind, stage: "clear away", begins: true } });
    expect(boatSeen(w, [stage("clear-away")], ID).happened).toEqual([]);
    expect(boatSeen(w, [stage("hoist-out")], ID).happened).toEqual(["hoisting-out"]);
  });

  it("clearing her away by the mark boat does not begin the exercise; hoisting her out does", () => {
    const w = atTheBoatStation();
    expect(clearAway(w, ID).ok).toBe(true);
    until(w, () => ours(w).boats.boats[ID]?.stage === "cleared away" && !ours(w).boats.work, 600);
    expect(ours(w).boats.boats[ID]?.stage).toBe("cleared away");
    expect(w.exercise).toBeFalsy();
    expect(hoistOut(w, ID).ok).toBe(true);
    const from = w.t;
    until(w, () => !!w.exercise?.progress.started, 60);
    expect(w.exercise?.kind).toBe("lead");
    expect(w.exercise!.progress.started).toBe(true);
    expect(w.exercise!.progress.startT! - from).toBeLessThanOrEqual(1);
  });

  it("'begin boat' with the cutter cleared away is allowed, and her clock waits for the hoisting out", () => {
    const w = atTheBoatStation();
    clearAway(w, ID);
    until(w, () => ours(w).boats.boats[ID]?.stage === "cleared away" && !ours(w).boats.work, 600);
    expect(beginStation(w, "boat")).toBeNull();
    until(w, () => false, 30);
    expect(w.exercise!.progress.started).toBe(false);
  });
});
