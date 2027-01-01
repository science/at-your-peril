/**
 * What normal auto-pause stops the clock for (T115, the user's UAT, 2026-12-19: "The game should start and not pause
 * over and over with repeated 'what about this?' unless in aggressive autopause"): only where the captain must decide
 * now. Trouble (significance 3) stops it in every mode but off (controller.ts); besides that, the enemy opening fire on
 * us, a hard blow, a mast lost, a ship striking, a new sail, an officer's question that cannot wait, a broadside held for his word bearing (T130), an order with an
 * aim reached, a boat's signal executed with the captain conning, and the end of a trial, a day or a level. Everything else is told, and the game runs on; aggressive auto-pause stops as it did.
 */
import { FINDINGS, type FindingSpec } from "./findings.ts";
import { isRoutine, type GameEvent } from "./world.ts";

/**
 * Stopping whatever their data: made fast alongside (boarders next), the grapnels given up, fire opened on us, a new
 * sail, a strike, an end; and a boat's signal read by the midshipman (the user, 2026-12-08: "only the midshipman's
 * info needs to pause"; signal-stops.test.ts).
 */
const DECIDE_NOW = new Set(["Fast", "GrapnelsGivenUp", "SignalRead", "OpenedFire", "BatteryOpened", "Sighted", "ChaseSighted", "MerchantStruck", "RuledBeaten", "Finished", "ExerciseFailed", "ConvoyEnded", "ServiceEnded", "DayEnded", "RaidEnded", "BroadsideBears", "WaypointPassed"]);

type MastAway = { mast?: string; away?: boolean; what?: string };

/** Whether normal auto-pause stops the clock for this event (short of trouble, which always does). */
export function decidesNow(e: GameEvent): boolean {
  // Nothing untold stops the clock: a touch again while she rubs along the side, an unseen battery's gun.
  if (e.significance === 0) return false;
  // Working on a bank, touching again: told as she runs on (ground.ts).
  if (e.type === "Grounded" && e.data?.again) return false;
  if (DECIDE_NOW.has(e.type)) return true;
  const d = e.data ?? {};
  // The patrol lugger (patrol-watch.ts): what of her he must decide on now.
  if (e.type === "NightPatrol" || e.type === "FleetNight" || e.type === "SeaMeeting" || e.type === "CliffNight" || e.type === "DeckFight" || e.type === "Picket") return d.stop === true;
  // A night shut in among the sands (shut-in.ts): the horseman, the gun coming, and her end.
  if (e.type === "ShutIn") return e.significance >= 2;
  // An order with an aim reached (a mark, a distance, a ship made for): what next is his to say. A settled order's
  // end (sail set, a tack done, a course steadied on) is routine, and told.
  if (e.type === "OrderCompleted") return !isRoutine(e);
  // The master giving the ship back to the captain (con.ts): she is his to order now.
  if (e.type === "HandsChanged") return e.significance >= 2;
  // A boat's signal executed with the captain conning: the moment he acts on (the master keeping station on her turns of himself).
  if (e.type === "SignalExecuted") return d.kept !== true;
  // A blow: anything but a touch of a vessel meant to be close (world.ts, the contact), or a mark struck hard.
  if (e.type === "ContactStarted") return d.meant !== true || d.how === "hard";
  if (e.type === "Struck") return d.how === "hard" && d.quiet !== true;
  // A mast lost: by the umpires' ruling on us, or reported by the master in real damage.
  if (e.type === "Ruled") return d.ours === true && ((d.masts as MastAway[] | undefined) ?? []).some((m) => m.away);
  if (e.type === "DamageReported") return ((d.items as MastAway[] | undefined) ?? []).some((x) => x.what === "mast" && x.away);
  if (e.type === "Inquiry") return questionCannotWait(String(d.kind));
  return false;
}

/** Whether an officer's question of this kind cannot wait: as its finding says (FindingSpec.stops), else a danger. */
export function questionCannotWait(kind: string): boolean {
  const spec = (FINDINGS as Record<string, FindingSpec>)[kind];
  return !!spec && (spec.stops ?? spec.nature === "danger");
}
