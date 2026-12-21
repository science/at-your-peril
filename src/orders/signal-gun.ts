/**
 * A gun to leeward, or to windward (the-convoy-orders.md, 6). A gun fired with no shot was the period's
 * sign: to leeward of friendship (and of submission: she cannot point her guns that way to any purpose),
 * to windward a challenge. The gunner fires it from the side named, at once at quarters
 * (SIGNAL_GUN_QUARTERS) and otherwise in SIGNAL_GUN_PREP while a gun is cast loose and primed with a
 * charge of powder only. One round from the magazine.
 *
 * It is reported as `SignalGunFired`, never as `ShotsFired`: it is no firing in the sense of the rule of
 * colours. What the French make of it is the convoy's (`stepConvoy`): to windward, or under our own
 * colours or none, it is heard as any gun; to leeward under French colours it tells them nothing, and
 * while the brig's private signal stands it is a ruse that buys time (`gainTime` with "gun").
 *
 * Fired while a signal of ours flies, it is noted on the hoist (`Hoist.gun`): in the period a gun drew a boat's eye to a
 * signal, and a boat of ours that can see the ship takes it as the recall when the recall is flying, though our flags
 * are edge-on to her or too far to read (T147, 6, the user's choice).
 */
import { norm180 } from "../core/angles.ts";
import { ensureGuns } from "./guns.ts";
import { hoistsFlying } from "./signals.ts";
import { atQuarters } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

export type GunTo = "leeward" | "windward";

/** Seconds to cast loose a gun, prime it with powder only and fire it, not at quarters; at quarters (ESTIMATES). */
export const SIGNAL_GUN_PREP = 60;
export const SIGNAL_GUN_QUARTERS = 15;

export type SignalGunAnswer = { ok: true; seconds: number } | { ok: false; why: "no guns" | "no powder" | "one already" };

/** "Fire a gun to leeward": the gunner sees to it. One at a time. */
export function fireSignalGun(world: World, to: GunTo): SignalGunAnswer {
  const us = ours(world);
  if (!us.cls.armament?.length) return { ok: false, why: "no guns" };
  const st = ensureGuns(us);
  if (st.powder && st.powder.left <= 0) return { ok: false, why: "no powder" };
  if (st.signalGun) return { ok: false, why: "one already" };
  const seconds = atQuarters(world, us) ? SIGNAL_GUN_QUARTERS : SIGNAL_GUN_PREP;
  st.signalGun = { to, at: world.t + seconds };
  return { ok: true, seconds };
}

/** Each step: the gun fired when it is ready, from the lee or the weather side as she lies now. */
export function stepSignalGun(world: World): GameEvent[] {
  const us = ours(world), st = us.guns, g = st?.signalGun;
  if (!st || !g || world.t + 1e-9 < g.at) return [];
  delete st.signalGun;
  if (st.powder) st.powder.left = Math.max(0, st.powder.left - 1);
  // The wind on her starboard side: her lee is larboard.
  const windToStarboard = norm180(world.wind.meanDir - us.ship.heading) > 0;
  const lee = windToStarboard ? "larboard" : "starboard", weather = windToStarboard ? "starboard" : "larboard";
  // Fired with a signal flying, it draws the eye to it (T147, 6): our boat takes a recall so (boat-officer.ts).
  for (const h of hoistsFlying(us, world.t)) h.gun ??= world.t;
  return [{ t: world.t, type: "SignalGunFired", significance: 1, data: { to: g.to, side: g.to === "leeward" ? lee : weather } }];
}
