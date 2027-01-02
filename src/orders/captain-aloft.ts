/**
 * The captain at the crosstrees (docs/design/the-captain-aloft.md, T312): when his place is on deck, and how he is told so. He may go up when there is no fight (the user's ruling, 2027-01-01): not at quarters, and not with
 * an enemy or one of their batteries within gunshot. One that comes within gunshot while he is up there brings the first lieutenant's hail, once; at quarters he comes down of himself, as the officer with a glass does (aloft.ts).
 *
 * The climb itself is in cabin.ts, with his other places.
 */
import * as Maths from "../core/maths.ts";
import { canServe } from "./battery.ts";
import { REACH as GUNSHOT } from "./battery-commander.ts";
import { climbSeconds, goTo, stationOf } from "./cabin.ts";
import { knownOf, nameOf } from "./known.ts";
import { atQuarters, enemiesInSight } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

export { climbSeconds };

/** Why his place is on deck: the people at quarters, or an enemy, a ship or a battery, that can reach her with its guns. */
export type Kept = { why: "quarters" } | { why: "gunshot"; id: string; name: string };

/** As far as shot is thrown at all, from a ship as from a battery (m): three times what she is fired at with any aim, for he wants minutes to come down. */
export { GUNSHOT };

/** What keeps him on deck now; null when nothing does. Only a ship made out an enemy counts: to see what a strange sail is, is what he goes up for. */
export function keptOnDeck(world: World): Kept | null {
  const me = ours(world), off = (p: { x: number; y: number }) => Maths.hypot(p.x - me.ship.x, p.y - me.ship.y);
  if (atQuarters(world, me)) return { why: "quarters" };
  for (const e of enemiesInSight(world, me, { madeOut: true })) {
    const k = knownOf(me, e.id);
    if (k && e.cls.armament?.length && off(e.ship) <= GUNSHOT) return { why: "gunshot", id: e.id, name: nameOf(world, k) };
  }
  const b = (world.batteries ?? []).find((x) => canServe(x) && off(x) <= (x.field?.reach ?? GUNSHOT));
  return b ? { why: "gunshot", id: b.id, name: b.name } : null;
}

/** Each step while he is aloft, or on his way there. */
export function stepCaptainAloft(world: World): GameEvent[] {
  const c = stationOf(world);
  if (world.forecast || (c.moving ? c.moving.to !== "aloft" : c.at !== "aloft")) return [];
  const kept = keptOnDeck(world);
  if (!kept) return [];
  if (kept.why === "quarters") { goTo(world, "deck"); return [{ t: world.t, type: "CaptainWanted", significance: 2, data: { why: "quarters" } }]; }
  if (c.hailed?.includes(kept.id)) return [];
  (world.cabin!.hailed ??= []).push(kept.id);
  return [{ t: world.t, type: "CaptainWanted", significance: 3, data: { ...kept } }];
}
