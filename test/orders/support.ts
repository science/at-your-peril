/** Shared world fixtures for orders and time tests. */
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createWorld, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { KNOT } from "../../src/core/units.ts";
import { createObject, type SeaObject } from "../../src/objects/objects.ts";
import { underWay } from "../../src/objects/motion.ts";

/**
 * A dockyard hoy under way near the frigate (keeping station, K2): `x`, `y` metres from where the
 * frigate starts, on `course` at `kn` knots.
 */
export function hoyUnderWay(world: World, opts: { x: number; y: number; course: number; kn: number; id?: string }): SeaObject {
  const o = createObject("hoy", { id: opts.id ?? "hoy", name: "the hoy", x: opts.x, y: opts.y, heading: opts.course, aliases: ["hoy"] });
  underWay(o, opts.course, opts.kn * KNOT);
  world.objects.push(o);
  return o;
}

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
