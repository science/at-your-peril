/**
 * What the judges of an exercise see of the ship's boat in one step (docs/design/the-boat-ahead.md,
 * model 7): what happened to her, where she is while she is away, whether she is leading, the legs
 * she has done, and her signals with the ship's answers. The exercise judges from this alone
 * (exercise/exercise.ts, `BoatSeen`), so it can be tested without a world.
 */
import { ropeOf } from "./berths.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import type { BoatHappening, BoatSeen } from "../exercise/exercise.ts";
import { boatVessel } from "./boats.ts";
import type { GameEvent } from "./types.ts";
import { hoistsOf } from "./signals.ts";
import { ours, type World } from "./world.ts";

export function boatSeen(world: World, events: readonly GameEvent[], id: string): BoatSeen {
  const happened: BoatHappening[] = [];
  for (const e of events) {
    if (e.data?.boat !== id) continue;
    // The first stage of each evolution is its beginning. Clearing her away in advance (T37) is not: the time runs from
    // the order to hoist her out, and the captain's foresight in clearing her away first is his own (T43, the user).
    if (e.type === "BoatStage" && e.data.kind === "hoist-out" && e.data.begins) happened.push("hoisting-out");
    else if (e.type === "BoatStage" && e.data.kind === "hoist-in" && e.data.begins) happened.push("hoisting-in");
    else if (e.type === "BoatHoistedOut") happened.push("manned");
    else if (e.type === "BoatAway") happened.push("away");
    else if (e.type === "BoatStowed") happened.push("stowed");
    else if (e.type === "BoatStove") happened.push("stove");
  }
  const me = ours(world), boat = boatVessel(world, id);
  const free = boat && !ropeOf(me, id);
  const answers = hoistsOf(me).filter((h) => h.kind === "answer" && h.answers?.vessel === id);
  return {
    id, happened,
    at: free ? { x: boat.ship.x, y: boat.ship.y } : null,
    leading: !!free && boatOfficerOf(boat)?.duty === "leading",
    leg: boatOfficerOf(boat)?.leg ?? 0,
    signals: boat ? hoistsOf(boat).filter((h) => h.kind === "signal").map((h) => {
      const a = answers.find((x) => x.answers!.serial === h.serial && x.up <= world.t);
      return { serial: h.serial, up: h.up, answered: a ? a.up : null };
    }) : [],
  };
}
