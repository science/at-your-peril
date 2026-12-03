/** Scenario set-ups for the REPL and the demo. */
import { APOLLO } from "../ship/classes/apollo.ts";
import { createWorld, stepWorld, type World } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";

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
  return world;
}

export const SCENARIOS: Record<string, { describe: string; create: (seed?: number) => World }> = {
  demo: {
    describe: "HMS Apollo, 36, hove to under topsails. Wind north-east, a moderate breeze.",
    create: demo,
  },
};
