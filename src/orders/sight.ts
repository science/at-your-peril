/**
 * How a commander sees another ship (people-aboard.md, M3 rule 4; the-opposing-captain.md, P1):
 * one function, so that when milestone 2 brings perception, only this changes. For now it returns
 * the truth: where she is, her heading, her speed over the ground, and her heel.
 */
import { groundVelocity } from "../sailing/apparent.ts";
import type { ShipSeen } from "./tactics.ts";
import type { Vessel, World } from "./world.ts";

export function sightOf(world: World, _observer: Vessel, target: Vessel): ShipSeen {
  const s = target.ship, g = groundVelocity(s, world.current);
  return { id: target.id, cls: target.cls, x: s.x, y: s.y, heading: s.heading, east: g.east, north: g.north, heel: s.heel };
}
