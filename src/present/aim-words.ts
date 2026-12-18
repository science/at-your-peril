/**
 * The officers' words on the shot and the aim (the user's UAT, 2026-12-18). With no aim given, a shot is laid for
 * its own mark (`aimFor`), and he says so. With an aim given, a poor match draws his advice, said once with the order,
 * which is still obeyed. A shot beyond its reach is said first. The advice agrees with the strike model
 * (raking-fire.md, "Decided here"): chain and bar seldom pierce a side; grape cuts rigging but not masts, and close in
 * it clears the tops; round shot at the rigging is the French way.
 */
import { CABLE } from "../core/units.ts";
import type { Aim } from "../crew/laying.ts";
import { aimFor, gunTarget } from "../orders/firing.ts";
import { gunsOf } from "../orders/guns.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import { SHOT_NAMES, type GunSide, type ShotKind } from "../ship/guns.ts";

/** Beyond these (m) grape and canister are spent and scattered, and double shot does not carry true (ESTIMATES). */
export const REACH: Partial<Record<ShotKind, number>> = { grape: 4 * CABLE, canister: 2 * CABLE, double: CABLE };

const BOLD: Record<ShotKind, string> = { round: "Round shot", double: "Double shot", bar: "Bar shot", chain: "Chain", grape: "Grape", canister: "Canister" };

/** What he says of `shot` ordered, as the guns are aimed and the target lies: "" when it needs no word. */
export function shotAimWords(world: World, shot: ShotKind, v: Vessel = ours(world)): string {
  const target = gunTarget(world, v);
  const reach = REACH[shot];
  if (target && reach !== undefined && Math.hypot(target.x - v.ship.x, target.y - v.ship.y) > reach) {
    return shot === "double" ? "Double shot won't carry true beyond a cable, sir." : `Too far for ${SHOT_NAMES[shot]}, sir.`;
  }
  const st = gunsOf(v);
  if (!st.aim) return aimFor(st, shot) === "hull" ? "" : `We'll lay for her ${aimFor(st, shot)}.`;
  if ((shot === "chain" || shot === "bar") && st.aim === "hull") return `${BOLD[shot]} will do little to her hull, sir: round shot would serve.`;
  if ((shot === "grape" || shot === "canister") && st.aim === "rigging") return `${BOLD[shot]} won't hurt her masts, sir, but close in it'll clear her tops.`;
  if ((shot === "round" || shot === "double") && st.aim === "rigging") return "That's the French way, sir.";
  return "";
}

/** The shot a side's guns hold or are loading, else the shot they will next be loaded with. */
function sideShot(v: Vessel, side: GunSide): ShotKind | null {
  const st = gunsOf(v), guns = (v.cls.armament ?? []).filter((g) => g.side === side && !st.state[g.id]?.dismounted);
  if (!guns.length) return null;
  for (const g of guns) { const s = st.state[g.id]; const h = s?.busy?.load?.shot ?? s?.loaded?.shot; if (h) return h; }
  return st.state[guns[0]!.id]?.shot ?? "round";
}

const LAID: Record<Aim, string> = { hull: "her hull", rigging: "her rigging", decks: "her decks" };

/** Each side's shot and aim: "Round shot, laid for her hull." or "Starboard guns: chain shot, laid for her rigging. Larboard: round shot, for her hull." */
export function layingWords(world: World, first: GunSide = "starboard", v: Vessel = ours(world)): string {
  const st = gunsOf(v), second: GunSide = first === "starboard" ? "larboard" : "starboard";
  const a = sideShot(v, first), b = sideShot(v, second);
  if (!a && !b) return "";
  const said = (shot: ShotKind) => ({ shot: SHOT_NAMES[shot], aim: LAID[aimFor(st, shot)] });
  if (!a || !b || (a === b)) {
    const one = said((a ?? b)!);
    return `${one.shot.charAt(0).toUpperCase()}${one.shot.slice(1)}, laid for ${one.aim}.`;
  }
  const x = said(a), y = said(b);
  return `${first.charAt(0).toUpperCase()}${first.slice(1)} guns: ${x.shot}, laid for ${x.aim}. ${second.charAt(0).toUpperCase()}${second.slice(1)}: ${y.shot}, for ${y.aim}.`;
}
