/**
 * How a commander sees another ship (people-aboard.md, M3 rule 4; the-opposing-captain.md, P1;
 * fog-for-every-ship.md): one function, which every commander reads.
 *
 * He sees the truth of a ship while his people have her in sight, from the deck or the masthead, as
 * his ship's book has it (known.ts, brought up to date with the watch). Out of sight he has what
 * they saw when they last had her: where she was, her heading, her way and her heel, marked with
 * when she was lost. A ship they have never seen gives nothing. His own ship he always sees, and a
 * ship whose book is not yet begun (the first step of a level) sees as before.
 */
import { groundVelocity } from "../sailing/apparent.ts";
import { knownOf } from "./known.ts";
import type { ShipSeen } from "./tactics.ts";
import type { Vessel, World } from "./world.ts";
import { streamAt } from "../coast/streams.ts";

export function sightOf(world: World, observer: Vessel, target: Vessel): ShipSeen | null {
  if (observer === target || !observer.known) return truthOf(world, target);
  const k = knownOf(observer, target.id);
  if (!k) return null;
  if (k.deck || k.masthead) return truthOf(world, target);
  if (!k.seen) return null;
  return { id: target.id, cls: target.cls, x: k.last.x, y: k.last.y, ...k.seen, lost: k.lostAt ?? k.last.t };
}

/** Where she is, her heading, her speed over the ground and her heel. */
function truthOf(world: World, target: Vessel): ShipSeen {
  const s = target.ship, g = groundVelocity(s, streamAt(world, s));
  return { id: target.id, cls: target.cls, x: s.x, y: s.y, heading: s.heading, east: g.east, north: g.north, heel: s.heel };
}
