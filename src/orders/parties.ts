/**
 * Work parties (real-damage.md, step 4b; balance-and-spares.md, S2): men drawn off their stations in the
 * quarter bill to a piece of work (the pumps, bending a new sail), and sent back when it is done.
 *
 * - A party records how many men it took from each of the quarter bill's groups. `enforce()` (rulings.ts)
 *   subtracts them from those groups every step, as it does men out of action: a gun crew under half
 *   cannot work its gun, and fewer sail trimmers slow her sail handling (`crew.hands`).
 * - At quarters, men are drawn from the gun crews, aftmost first ("the after guns' crews"), or from the
 *   sail trimmers; "topmen-of:<mast>" draws on the sail trimmers too, for the quarter bill has no group of
 *   topmen by mast yet. Not at quarters, the watch does the work and nothing else is thinned.
 * - `v.parties` is absent until the first party is drawn, so a game with no parties is unchanged; once a
 *   party has been drawn it stays, empty, so that enforce() goes on restoring the groups.
 * Shared by the pumps (water.ts) and the sail bending of balance-and-spares.md.
 */
import { billFor } from "../crew/quarter-bill.ts";
import type { ShipClass } from "../ship/types.ts";
import { atQuarters } from "./quarters.ts";
import type { Vessel, World } from "./world.ts";

export type PartyFrom = "guns" | "trimmers" | "watch" | `topmen-of:${string}`;

export interface Party {
  /** Its work, unique on the ship: "pumps", "bend:fore-topsail". */
  id: string;
  /** The men taken, by the quarter bill's group they came from ("watch": none). */
  from: Record<string, number>;
  since: number;
  /** What the last draw on it came to, for the officer's answer. */
  last?: Drawn | { ok: false; why: string };
}

export type Drawn = { ok: true; men: number; from: "guns" | "trimmers" | "watch"; silenced: number } | { ok: false; why: "no men" };

/** The party doing this work, if there is one. */
export const partyOf = (v: Vessel, id: string): Party | undefined => v.parties?.find((p) => p.id === id);

/** The men a party has. */
export const partyMen = (p: Party | undefined): number => Object.values(p?.from ?? {}).reduce((n, x) => n + x, 0);

/** The men away from one of the quarter bill's groups, in every party. */
export function menAway(v: Vessel, group: string): number {
  let n = 0;
  for (const p of v.parties ?? []) n += p.from[group] ?? 0;
  return n;
}

/** A gun crew's place along her deck: its aftmost gun's number (they rise from the bow). */
const aftOf = (cls: ShipClass, g: { guns?: string[] }) => Math.max(...(g.guns ?? []).map((id) => cls.armament?.find((x) => x.id === id)?.number ?? 0));

/**
 * Draw `men` to the party doing `id` (made if it is new), from the stations named. Not at quarters the
 * watch does it. Men already out of action (`out`) or in another party are not there to take.
 */
export function drawParty(world: World, v: Vessel, id: string, men: number, from: PartyFrom, out: Record<string, number> = v.rulings?.out ?? {}): Drawn {
  const parties = (v.parties ??= []);
  let p = parties.find((x) => x.id === id);
  if (!p) parties.push((p = { id, from: {}, since: world.t }));
  if (from === "watch" || !atQuarters(world, v)) {
    p.from.watch = (p.from.watch ?? 0) + men;
    return (p.last = { ok: true, men, from: "watch", silenced: 0 });
  }
  const bill = billFor(v.cls);
  const left = (g: { id: string; men: number }) => g.men - (out[g.id] ?? 0) - menAway(v, g.id);
  const guns = from === "guns";
  const groups = guns
    ? bill.groups.filter((g) => g.kind === "gun-crew").sort((a, b) => aftOf(v.cls, b) - aftOf(v.cls, a))
    : bill.groups.filter((g) => g.kind === "sail-trimmers");
  let need = men;
  for (const g of groups) {
    const take = Math.min(need, Math.max(0, left(g)));
    if (take > 0) { p.from[g.id] = (p.from[g.id] ?? 0) + take; need -= take; }
    if (need === 0) break;
  }
  const got = men - need;
  if (!got) {
    if (!partyMen(p)) parties.splice(parties.indexOf(p), 1);
    return { ok: false, why: "no men" };
  }
  const silenced = guns ? groups.filter((g) => (p!.from[g.id] ?? 0) > 0 && left(g) < Math.ceil(g.men / 2)).length : 0;
  return (p.last = { ok: true, men: got, from: guns ? "guns" : "trimmers", silenced });
}

/**
 * Hands beyond what her guns and sails need at quarters (the-convoy-orders.md, 7; ESTIMATE): a third of her
 * sail trimmers. Drawn to a party they thin nothing, for they are recorded as "surplus", no quarter-bill group.
 */
export const SURPLUS_SHARE = 1 / 3;

/** The hands to spare not yet in a party: at quarters only (not at quarters, the watch does the work). */
export function surplusLeft(v: Vessel): number {
  const trimmers = billFor(v.cls).groups.filter((g) => g.kind === "sail-trimmers").reduce((n, g) => n + g.men, 0);
  return Math.max(0, Math.floor(trimmers * SURPLUS_SHARE) - menAway(v, "surplus"));
}

/**
 * How many men a party could have at quarters from the hands to spare and the guns' crews (T83, item 6: the
 * boatswain was offered six from the after guns when none were left). Not at quarters the watch does the work.
 */
export function menToSpare(world: World, v: Vessel): number {
  if (!atQuarters(world, v)) return Infinity;
  const out = v.rulings?.out ?? {};
  const guns = billFor(v.cls).groups.filter((g) => g.kind === "gun-crew").reduce((n, g) => n + Math.max(0, g.men - (out[g.id] ?? 0) - menAway(v, g.id)), 0);
  return surplusLeft(v) + guns;
}

/** Draw up to `men` of the hands to spare to the party doing `id` (made if it is new); how many came. */
export function drawSurplus(world: World, v: Vessel, id: string, men: number): number {
  const n = Math.min(men, surplusLeft(v));
  if (n <= 0) return 0;
  const parties = (v.parties ??= []);
  let p = parties.find((x) => x.id === id);
  if (!p) parties.push((p = { id, from: {}, since: world.t }));
  p.from.surplus = (p.from.surplus ?? 0) + n;
  return n;
}

/** The hands to spare drawn to make up the gun crews (T19): kept as a party, so that no other work counts them free. */
export const GUN_CREWS = "gun-crews";

/** The hands to spare at the guns, as many as `men` now (none: the party stays, empty, as every party does). */
export function setGunCrewsDraft(world: World, v: Vessel, men: number, more: Record<string, number> = {}): void {
  let p = partyOf(v, GUN_CREWS);
  const others = Object.values(more).reduce((n, x) => n + x, 0);
  if (!p && !men && !others) return;
  if (!p) (v.parties ??= []).push((p = { id: GUN_CREWS, from: {}, since: world.t }));
  p.from = { surplus: men };
  for (const [id, n] of Object.entries(more)) if (n > 0) p.from[id] = n;
}

/**
 * Of the sail trimmers, at most this share is drawn from the sails to the guns, the hands to spare among them (T82: "put the
 * sail trimmers on the guns"; ESTIMATE, Decided here): the rest stay to work the sails.
 */
export const TRIMMERS_TO_GUNS = 1 / 2;

/** The party's men go back to their stations; how many there were. */
export function releaseParty(v: Vessel, id: string): number {
  const p = partyOf(v, id);
  if (!p) return 0;
  v.parties!.splice(v.parties!.indexOf(p), 1);
  return partyMen(p);
}
