/**
 * Commanders: who gives the orders aboard a ship that is not ours (docs/design/people-aboard.md,
 * M3). A vessel's `officer` is her commander, a value with a `kind`, or null for a ship nobody
 * commands. The world step calls `command` for every ship but ours, before she is stepped; it
 * passes to the kind's own code.
 *
 * Every commander obeys five rules:
 *
 * 1. **His own dice** (`rngOf(world, v)`), so that nothing he does changes anything aboard ours.
 * 2. **Orders through the order system:** `issueOrder(world, spec, v)` and the deck and gun orders
 *    that take a ship. The boat's officer was written before this rule and steers through the
 *    pilot's code directly; he is left as he is.
 * 3. **In a forecast he is not himself.** In a copy of the world sailed ahead (our master's
 *    `runAhead`), another ship stands on under the orders she has, and her commander gives no new
 *    ones: otherwise the forecast would show what he is about to decide. `world.forecast` says so;
 *    a captain then does nothing (the boat's officer, written before the rule, still steers).
 * 4. **He reads other ships through one function** (`sightOf`, orders/sight.ts). Its first version
 *    returns the truth; when milestone 2 brings perception, that one function changes.
 * 5. **No findings pipeline.** `world.officers` and `world.watch` are our ship's. He calls the
 *    judgement functions directly (`judgeSail` takes a class, not the world).
 */
import type { Env } from "../sailing/step.ts";
import { boatOfficerOf, commandBoat, type BoatOfficer, type Said } from "./boat-officer.ts";
import { commandShip, type Captain } from "./captain.ts";
import { commandCoaster, type Coaster } from "./coaster.ts";
import { commandPatrol, type Patrol } from "./patrol.ts";
import { commandNightShip, type NightShip } from "./night-fleet.ts";
import { commandHunter, type NightHunter } from "./night-hunter.ts";
import type { Vessel, World } from "./world.ts";

/** Whoever commands a ship that is not ours: a boat's officer, a ship's captain (captain.ts), a coaster's master (coaster.ts), a night patrol's commander (patrol.ts), or a captain in the French fleet by night (night-fleet.ts, night-hunter.ts). */
export type Commander = BoatOfficer | Captain | Coaster | Patrol | NightShip | NightHunter;

/** One step of her commander's work, before she is stepped. What he says is for our captain (a boat's officer hails the ship). */
export function command(world: World, v: Vessel, env: Env): Said[] {
  const c = v.officer;
  if (!c) return [];
  switch (c.kind) {
    case "boat": return commandBoat(world, v, env);
    case "captain": return commandShip(world, v, env);
    case "coaster": commandCoaster(world, v); return [];
    case "patrol": return commandPatrol(world, v);
    case "night-ship": commandNightShip(world, v); return [];
    case "night-hunter": return commandHunter(world, v);
  }
}

export { boatOfficerOf };
