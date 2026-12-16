/**
 * The escorts together (tickets.md, T71; docs/design/the-escorts-together.md): two escorts fighting as consorts under
 * the commodore's orders, given before the action as a commodore gave his consort written orders before sailing
 * (docs/references/escorts-together.md). An exploration behind `--escorts coordinated`; without it nothing here runs.
 */
import { GATHER_ON } from "./convoy.ts";
import { captainOf } from "./captain.ts";
import type { World } from "./world.ts";

/**
 * The commodore's orders, given at the start: the commodore (the brig the convoy gathers on) holds the enemy's
 * broadside, and the other escort rakes her. Each captain knows his part and his consort's name, nothing more. A world
 * with no convoy, or without two escorts under a commodore, is left as it is. Returns whether the orders were given.
 */
export function giveConsortOrders(world: World): boolean {
  const escorts = world.convoy?.vessels.filter((x) => x.role === "escort").map((x) => world.ships.find((v) => v.id === x.id)) ?? [];
  const brig = escorts.find((v) => v?.id === GATHER_ON), other = escorts.find((v) => v && v.id !== GATHER_ON);
  const hold = captainOf(brig), rake = captainOf(other);
  if (!hold || !rake) return false;
  hold.consort = { role: "hold", with: other!.id };
  rake.consort = { role: "rake", with: brig!.id };
  world.escorts = "coordinated";
  return true;
}
