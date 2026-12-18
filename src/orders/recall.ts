/**
 * "Send men back to the guns", "shift work crews back to the starboard guns" (T96 item 4, the user's UAT of the first
 * command: the line was read as the pumps). The first lieutenant recalls the repair parties, least pressing first,
 * until every gun crew of the side named (or of both) has its men again. A party drawn from the hands to spare or the
 * gun crews goes back to them, and the crews are made up from them (rulings.ts, `enforce`).
 * - The hands lent the sailmaker and the boatswain go first, then those fishing a mast, then those fothering the leak.
 *   The pumps are not touched: their men are sent back by "secure the pumps". A sail being bent is the topmen's work and
 *   frees no one for the guns.
 * - A mast's fishing and the fothering stand, their time not running, till they are ordered again (repairs.ts); while
 *   she stays at quarters the first lieutenant does not offer work the captain has stood.
 */
import { billFor } from "../crew/quarter-bill.ts";
import type { GunSide } from "../ship/guns.ts";
import { gunsOf } from "./guns.ts";
import { partyMen, releaseParty, type Party } from "./parties.ts";
import { atQuarters } from "./quarters.ts";
import { enforce } from "./rulings.ts";
import type { Vessel, World } from "./world.ts";

export type Recalled =
  | { ok: true; men: number; parties: string[]; short: number }
  | { ok: false; why: "not at quarters" | "manned" | "no work" };

/** How pressing a party's work is, least first; null for a party not recalled to the guns. */
function pressing(id: string): number | null {
  if (id === "sails") return 0;
  if (id === "rigging") return 1;
  if (id.startsWith("fish:")) return 2;
  if (id === "fother") return 3;
  return null;
}

/** The gun crews that serve a side's guns (or both sides'). */
function crewsOf(v: Vessel, side?: GunSide): Set<string> {
  const bill = billFor(v.cls);
  return new Set((v.cls.armament ?? []).filter((g) => !side || g.side === side).map((g) => bill.crewOf[g.id]!));
}

/** The gun crews of a side (or both) short of their men. */
function shortCrews(v: Vessel, side?: GunSide): number {
  const men = gunsOf(v).men ?? {};
  return [...crewsOf(v, side)].filter((c) => men[c] !== undefined).length;
}

export function recallToGuns(world: World, v: Vessel, side?: GunSide): Recalled {
  if (!atQuarters(world, v)) return { ok: false, why: "not at quarters" };
  enforce(world, v);
  if (!shortCrews(v, side)) return { ok: false, why: "manned" };
  // Those holding men of the crews short first, for they go straight back to them; then the least pressing.
  const holds = (p: Party) => (Object.keys(p.from).some((c) => crewsOf(v, side).has(c) && gunsOf(v).men?.[c] !== undefined) ? 0 : 1);
  const parties = (v.parties ?? []).filter((p) => pressing(p.id) !== null && partyMen(p) > 0)
    .sort((a, b) => holds(a) - holds(b) || pressing(a.id)! - pressing(b.id)! || b.since - a.since);
  if (!parties.length) return { ok: false, why: "no work" };
  const r = (v.repairs ??= { work: [] }), sent: string[] = [];
  let men = 0;
  for (const p of parties) {
    if (!shortCrews(v, side)) break;
    men += releaseParty(v, p.id);
    sent.push(p.id);
    if (!r.stood?.includes(p.id)) (r.stood ??= []).push(p.id);
    enforce(world, v);
  }
  return { ok: true, men, parties: sent, short: shortCrews(v, side) };
}
