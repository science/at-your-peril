/** Shared world fixtures for orders and time tests. */
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createWorld, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";

/** Apollo's weatherliness in force 5 under plain sail (npm run trials), to skip the polar. */
export const F5_WEATHERLINESS = { closeHauledTwa: 61.875, madeGoodTwa: 68 };

/** A frigate at sea, wind from the north, heading east on a beam reach unless told otherwise. */
export function frigateAtSea(opts: { preset?: string; heading?: number; speedKn?: number; windKn?: number; windFrom?: number; seed?: number } = {}): World {
  return createWorld({
    cls: APOLLO,
    name: "Apollo",
    preset: opts.preset ?? "plain sail",
    heading: opts.heading ?? 90,
    speedKn: opts.speedKn ?? 8,
    wind: { from: opts.windFrom ?? 0, kn: opts.windKn ?? 19 },
    seed: opts.seed ?? 1,
    weatherliness: F5_WEATHERLINESS,
  });
}

/** Step the world for `seconds`, collecting events. */
export function sail(world: World, seconds: number, until?: (types: string[]) => boolean) {
  const events: GameEvent[] = [];
  for (const end = world.t + seconds; world.t < end - 1e-9;) {
    const ev = stepWorld(world);
    events.push(...ev);
    if (until?.(ev.map((e) => e.type))) break;
  }
  return events;
}
