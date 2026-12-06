/** Scenario set-ups for the REPL and the demo. */
import { APOLLO } from "../ship/classes/apollo.ts";
import { createWorld, stepWorld, type World } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { createTrial, TRIALS } from "../exercise/trials.ts";
import { createBoard } from "../exercise/board.ts";
import type { Progress } from "../exercise/progress.ts";

/**
 * The milestone 1 demo: HMS Apollo hove to under topsails in a moderate breeze (force 4) from
 * the north-east, at eight bells in the morning watch.
 */
export function demo(seed = 1): World {
  const windKn = 13;
  const world = createWorld({
    cls: APOLLO, name: "Apollo", preset: "topsails", heading: 343, speedKn: 4,
    wind: { from: 45, kn: windKn }, seed,
    weatherliness: estimateWeatherliness(APOLLO, "plain sail", windKn),
  });
  issueOrder(world, { kind: "heave-to" });
  for (let i = 0; i < 1200 && world.order; i++) stepWorld(world);
  world.t = 0;
  world.officers = createOfficers(world); // their clocks start with the game
  return world;
}

/** What a scenario may start from: working up reads the saved progress (and tests may skip par). */
export interface ScenarioOptions { progress?: Progress; par?: boolean; part?: number }

export const SCENARIOS: Record<string, { describe: string; create: (seed?: number, opts?: ScenarioOptions) => World }> = {
  demo: {
    describe: "HMS Apollo, 36, hove to under topsails. Wind north-east, a moderate breeze.",
    create: demo,
  },
  "working-up": {
    describe: "Working up: every sea trial laid out as a station on one sea off Plymouth, to be sailed in the order you choose.\nHMS Apollo under topsails by the rendezvous. Your orders follow; type board for the exercises and where they lie, begin <exercise> to take one, abandon to give it up.",
    create: (seed?: number, opts: ScenarioOptions = {}) => createBoard(seed ?? 1, opts),
  },
  // Sea trials (src/exercise/trials.ts): off Plymouth, wind north-east force 4.
  ...Object.fromEntries(Object.entries(TRIALS).map(([name, t]) => [name, {
    describe: `Sea trials: ${t.title}. ${t.describe}\nHMS Apollo under topsails, three cables short of the start. Your orders follow; type orders to read them again, course for the legs, marks for bearings.`,
    create: (seed?: number, opts: ScenarioOptions = {}) => createTrial(name, seed ?? 1, opts.par === false ? { par: false } : {}),
  }])),
};
