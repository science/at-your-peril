/**
 * The pilot's channel played from the career (docs/design/the-night-joined.md, J2): how the night stands when the captain leaves it. It is not over when the four
 * are landed, as the older night is: the boats are at work until he gives it up, and how many they have brought is what the night was worth.
 */
import type { ChannelNight } from "../exercise/service.ts";
import { onSand, shutIn } from "../orders/channel-sand.ts";
import { boatOfficerName, shoreBoat } from "../orders/boats.ts";
import { soldiersOf } from "../orders/ferry.ts";
import { leaveWanted, refusedAll } from "../orders/kergoat-leave.ts";
import { ours } from "../orders/world.ts";
import { harmOf } from "../present/shut-in-words.ts";
import type { Session } from "./session.ts";

/**
 * Null while it is unfinished: not over, and the four not landed, or the ship caught among the sands with the night yet to come (shut-in.ts). Left with them landed and the ship free it
 * is over, for the officers take her out while there is water.
 */
export function channelNight(s: Session): ChannelNight | null {
  const w = s.clock.world, landed = w.service?.ended === "landed", men = soldiersOf(w)?.ferried, brought = men?.aboard ?? 0, sick = men && (men.unknown || men.hurt !== undefined) ? { hurt: men.hurtAboard ?? 0 } : {}; // a night begun before there were any says nothing of them
  const boats = { ...(men?.towed ? { launch: men.towed } : {}), ...(brought ? { cutter: boatOfficerName(ours(w).cls, shoreBoat(w)), ...(men?.cutterHad ? {} : { fetched: false }) } : {}) };
  if (w.channel?.night?.lost || ours(w).bilged !== undefined) return { landed, brought, ...sick, lost: true };
  if (!s.dayEnded && (!landed || leaveWanted(w) || !!shutIn(w) || (!!ours(w).ship.aground && !onSand(w)?.lifts))) return null;
  const harm = harmOf(w);
  return { landed, brought, ...sick, ...boats, ...(refusedAll(w) ? { refused: true as const } : {}), ...(men?.leader === "ashore" && soldiersOf(w)!.where === "ashore" ? { leader: "ashore" as const } : {}), ...(w.channel?.night && w.t > w.channel.night.low ? { late: true as const } : {}), ...(w.channel?.seen ? { seen: true as const } : {}), ...(w.channel?.seen === "afloat" ? { afloat: true as const } : {}), ...(harm ? { shelled: true as const } : {}), ...(harm?.killed ? { killed: harm.killed } : {}), ...(harm?.wounded ? { wounded: harm.wounded } : {}) };
}
