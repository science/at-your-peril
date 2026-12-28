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

/**
 * The enemy has the alarm, and our people know it (A7): the gun and rockets heard, the shots at the cove told of, the ensign at a
 * merchant's masthead made out, a post's smoke or fire seen, our own shot. `roused` is the truth, which nobody aboard may know.
 */
export function knownRoused(world: World): boolean {
  return (!!world.patrol?.roused && !world.patrol.roused.unheard) || world.cliff?.watch?.shotsTold !== undefined || world.convoy?.lastShot !== undefined
    || !!world.convoy?.vessels.some((v) => v.alarmTold) || !!world.batteries?.some((b) => b.opened !== undefined) || !!world.alarm?.posts.some((p) => p.seenTold);
}

/** Why an order is a quiet one: the captain said so; or the ship is darkened, a party is being landed or fetched off, or she is under false colours. */
export type QuietWhy = "ordered" | "darkened" | "landing" | "false-colours";

/** What makes the service in hand a quiet one while nobody has the alarm, or null. */
function serviceWhy(world: World): QuietWhy | null {
  const me = ours(world);
  if (!!me.boats.landAfter || (!!world.service && !world.service.ended) || !!world.patrol || !!world.cliff || world.ships.some((v) => boatOfficerOf(v)?.duty === "landing")) return "landing";
  if (lightsShow(lightNow(world)) && me.lights === "darkened") return "darkened";
  return !!world.convoy && falseColours(me) ? "false-colours" : null;
}

/** Why this order is a quiet one so far as our people know: an alarm nobody aboard has seen or heard does not make it a loud one (A7). */
export const quietWhy = (world: World, aim?: KeptAim): QuietWhy | null => (aim?.quiet ? "ordered" : knownRoused(world) ? null : serviceWhy(world));

/** The service in hand is a quiet one, whatever the order. */
export const quietService = (world: World): boolean => !roused(world) && serviceWhy(world) !== null;

/** Nothing may be done for this aim that is heard or seen from far off, without asking. */
export const quietly = (world: World, aim?: KeptAim): boolean => !!aim?.quiet || quietService(world);
