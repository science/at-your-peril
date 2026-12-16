/**
 * The escorts together (tickets.md, T71; docs/design/the-escorts-together.md): two escorts fighting as consorts under
 * the commodore's orders, given before the action as a commodore gave his consort written orders before sailing
 * (docs/references/escorts-together.md). An exploration behind `--escorts coordinated`; without it nothing here runs.
 */
import { rangeTo, relativeBearing } from "../core/relative.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { GATHER_ON } from "./convoy.ts";
import type { Captain, Look } from "./captain.ts";
import type { RuleFacts } from "./captain-rules.ts";
import { sightOf } from "./sight.ts";
import { reachOf, sideBearing, type ShipSeen } from "./tactics.ts";
import type { Vessel, World } from "./world.ts";

/** His captain, if a coded captain commands her (captain.ts's `captainOf`, kept here to keep this module below it). */
const captainOf = (v: Vessel | undefined): Captain | null => (v?.officer?.kind === "captain" ? v.officer : null);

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

/**
 * Her broadside threatens a ship (T71): within THREAT_SHARE of her carronades' reach (or half her long guns' if she has
 * none), and either in her broadside's arc or ahead of her within BOW_ON, where a turn of the helm brings it to bear.
 * ESTIMATES: half as far again as her carronades reach gives the raker time to haul off before they tell.
 */
export const THREAT_SHARE = 1.5, BOW_ON = 30;
export function threatens(her: ShipSeen, at: { x: number; y: number }): boolean {
  const reach = reachOf(her.cls), threat = reach.carronade > 0 ? THREAT_SHARE * reach.carronade : 0.5 * reach.long;
  if (rangeTo(her, at) > threat) return false;
  return sideBearing(her, at) !== null || Math.abs(relativeBearing(her, at)) <= BOW_ON;
}

/** His consort, while she fights: not beaten, struck or gone. */
export function consortOf(l: Pick<Look, "world" | "c">): Vessel | null {
  const id = l.c.consort?.with, mate = id ? l.world.ships.find((v) => v.id === id) : undefined;
  return mate && !mate.rulings?.beaten ? mate : null;
}

/**
 * The facts of the commodore's orders as he sees them (`RuleFacts.consort`): his part; whether her broadside threatens
 * him; and his consort, by his own sight of her (null, not seen, threatens nothing he knows of). Nothing when he has
 * no orders, or his consort no longer fights: then he fights alone, as now.
 */
export function consortFacts(l: Look): RuleFacts["consort"] {
  const role = l.c.consort?.role, mate = consortOf(l);
  if (!role || !mate) return undefined;
  const seen = sightOf(l.world, l.v, mate);
  return { role, onMe: threatens(l.her, l.me), onConsort: !!seen && threatens(l.her, seen) };
}

/**
 * The raker's station (T71): on her quarter, this far from her bow (deg), on the side away from the holder, outside her
 * broadside's arc (45 degrees either side of her beam), so that she must choose which broadside to fight and the
 * holder's shot does not carry towards the raker (*Seagull*, 1808: "a position on each quarter"). ESTIMATE.
 */
export const QUARTER = 150;
/** The holder this near ahead or astern of her (deg): he is on neither side, and the raker keeps the quarter she has. */
const ENDWAYS = 20;

/** The beam of hers the raker keeps: her quarter away from the holder as the raker sees him; else the one she has, or the side she is on. */
export function quarterBeam(l: Look, held: number | undefined): number {
  const mate = consortOf(l), seen = mate ? sightOf(l.world, l.v, mate) : null;
  const rel = seen ? relativeBearing(l.her, seen) : null;
  if (rel === null || Math.abs(rel) < ENDWAYS || Math.abs(rel) > 180 - ENDWAYS) return held ?? (l.f.myAspect >= 0 ? QUARTER : -QUARTER);
  return rel >= 0 ? -QUARTER : QUARTER;
}

/** The raker keeps within this of the holder (m): in sight of him, and of the convoy he guards (Regs 1790, "Of Convoys"). ESTIMATE. */
export const LEASH = 2 * NAUTICAL_MILE;

/** Where the raker steers back to, when she is further than LEASH from the holder as she last saw him; else null. */
export function leash(l: Look): { x: number; y: number } | null {
  const mate = consortOf(l), seen = mate ? sightOf(l.world, l.v, mate) : null;
  return seen && rangeTo(l.me, seen) > LEASH ? { x: seen.x, y: seen.y } : null;
}

/** Whether he fights as the raker under the commodore's orders now: his part, and his consort still fighting. */
export const raking = (l: Pick<Look, "world" | "c">): boolean => l.c.consort?.role === "rake" && !!consortOf(l);
