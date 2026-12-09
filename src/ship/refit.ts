/**
 * A class re-armed (docs/design/the-first-command.md, S8): the same hull and rig with another
 * battery, as a ship refitted with lighter or heavier guns. The difference in the guns' weight
 * changes what she displaces, and the height it is carried at changes her stability.
 *
 * Her fitted figures (`hull.gm` above all) belong to the armament she was calibrated with. A battery
 * of another weight, carried at the height of its ports, moves her centre of gravity by the weight
 * added times its height above that centre, over her new displacement. Her centre of gravity is
 * taken at the waterline, and her metacentre as not moved by the small change in draught (ESTIMATES:
 * both are near enough for a sloop or a frigate, whose centre of gravity lies close to the water and
 * whose draught changes by centimetres).
 */
import { gunMass, type GunSpec } from "./guns.ts";
import type { ShipClass } from "./types.ts";

/** The height of a gun's weight above its port's sill (m): the trunnions and the carriage (ESTIMATE). */
export const GUN_ABOVE_SILL = 0.3;

/** The weight and the moment of a battery about the waterline (kg, kg·m). */
function weighed(guns: readonly GunSpec[]): { mass: number; moment: number } {
  let mass = 0, moment = 0;
  for (const g of guns) {
    const m = gunMass(g);
    mass += m;
    moment += m * (g.sill + GUN_ABOVE_SILL);
  }
  return { mass, moment };
}

/**
 * `cls` carrying `guns` in place of her own armament, named for it ("with 32-pounder carronades").
 * The same guns give back the class unchanged.
 */
export function refit(cls: ShipClass, guns: readonly GunSpec[], named: string): ShipClass {
  const before = weighed(cls.armament ?? []);
  const after = weighed(guns);
  const added = after.mass - before.mass;
  const moment = after.moment - before.moment;
  if (added === 0 && moment === 0) return cls;
  const displacement = cls.hull.displacement + added;
  return {
    ...cls,
    name: `${cls.name}, with ${named}`,
    armament: guns,
    hull: { ...cls.hull, displacement, gm: cls.hull.gm - moment / displacement },
  };
}
