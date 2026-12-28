/**
 * The pilot's channel played from the career (docs/design/the-night-joined.md, J2): how the night stands when the captain leaves it. It is not over when the four
 * are landed, as the older night is: the boats are at work until he gives it up, and how many they have brought is what the night was worth.
 */
import type { ChannelNight } from "../exercise/service.ts";
import { morningTide, shutIn } from "../orders/channel-sand.ts";
import { soldiersOf, ferryLeft, onBeach } from "../orders/ferry.ts";
import { pilotAway } from "../orders/channel.ts";
import { ours } from "../orders/world.ts";
import type { Session } from "./session.ts";

/** Null while it is unfinished: not over, and the four not landed. Left with them landed it is over, for the officers take her out while there is water. */
export function channelNight(s: Session, morning: { off: number | null } | null = null): ChannelNight | null {
  const w = s.clock.world, landed = w.service?.ended === "landed", lies = !!shutIn(w) || !!ours(w).ship.aground;
  if (!s.dayEnded && !landed) return null;
  const brought = (soldiersOf(w)?.ferried?.aboard ?? 0) + (lies ? ferryLeft(w) - onBeach(w) : 0);
  return { landed, brought, ...(landed && !lies && pilotAway(w) ? { pilotLeft: true as const } : {}), ...(lies ? { seen: true as const, ...((morning ?? morningTide(w)).off === null ? { fast: true as const } : {}) } : {}) };
}
