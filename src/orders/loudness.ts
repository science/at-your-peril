/**
 * Quiet orders and loud ones (docs/design/orders-as-aims.md, A3; the user, 2026-12-27: "there are quiet orders and loud ones - if
 * the order is classed as quiet, then the officer should avoid going loud unless necessary for defense in circumstances when he
 * can't ask for further permission").
 *
 * Loud is what is heard or seen from far off: a gun, a rocket, a blue light. An order is quiet when the captain says so
 * ("quietly"), or when the service is: the ship darkened at night, a party being landed or fetched off, a boat gone in by
 * night, or the ship under false colours among those she means to deceive. Once the coast is roused, or the convoy has the
 * alarm, there is nothing left to keep quiet for. Any other order is loud.
 */
import { boatOfficerOf } from "./boat-officer.ts";
import { lightNow } from "./clarity.ts";
import { falseColours } from "./colours.ts";
import type { KeptAim } from "./kept.ts";
import { lightsShow } from "../weather/light.ts";
import { ours, type World } from "./world.ts";

/** The enemy ashore or in the convoy has the alarm already: a gun would tell them nothing new. */
export function roused(world: World): boolean {
  return !!world.patrol?.roused || !!world.cliff?.roused || world.convoy?.lastShot !== undefined || !!world.convoy?.vessels.some((v) => v.alarmAt !== undefined)
    || !!world.batteries?.some((b) => b.alarm !== undefined) || !!world.alarm?.posts.some((p) => p.alarmedAt !== undefined);
}

/** The service in hand is a quiet one, whatever the order. */
export function quietService(world: World): boolean {
  if (roused(world)) return false;
  const me = ours(world), night = lightsShow(lightNow(world));
  return (night && me.lights === "darkened") || !!me.boats.landAfter || (!!world.service && !world.service.ended) || !!world.patrol || !!world.cliff
    || world.ships.some((v) => boatOfficerOf(v)?.duty === "landing") || (!!world.convoy && falseColours(me));
}

/** Nothing may be done for this aim that is heard or seen from far off, without asking. */
export const quietly = (world: World, aim?: KeptAim): boolean => !!aim?.quiet || quietService(world);
