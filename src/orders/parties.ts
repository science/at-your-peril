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
import { numberWords } from "../core/words.ts";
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
  /** What the last draw on it came to, for the officer's answer: a draw, or another work's own record (the pumps' InOrder). */
  last?: Drawn | { ok: false; why: string } | { ok: true; from: string; men: number };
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
export function drawParty(world: World, v: Vessel, id: string, men: number, from: PartyFrom, out: Record<string, number> = v.rulings?.out ?? {}, opts: { whole?: true } = {}): Drawn {
  const parties = (v.parties ??= []);
  let p = parties.find((x) => x.id === id);
  if (!p) parties.push((p = { id, from: {}, since: world.t }));
  if (from === "watch" || !atQuarters(world, v)) {
    p.from.watch = (p.from.watch ?? 0) + men;
    return (p.last = { ok: true, men, from: "watch", silenced: 0 });
  }
  const guns = from === "guns";
  let take: Record<string, number>, silenced = 0;
  if (guns) ({ take, silenced } = planGuns(v, men, out, opts.whole));
  else {
    take = {};
    let need = men;
    for (const g of billFor(v.cls).groups.filter((x) => x.kind === "sail-trimmers")) {
      const n = Math.min(need, Math.max(0, g.men - (out[g.id] ?? 0) - menAway(v, g.id)));
      if (n > 0) { take[g.id] = n; need -= n; }
    }
  }
  const got = Object.values(take).reduce((n, x) => n + x, 0);
  if (!got) {
    if (!partyMen(p)) parties.splice(parties.indexOf(p), 1);
    return { ok: false, why: "no men" };
  }
  for (const [id, n] of Object.entries(take)) p.from[id] = (p.from[id] ?? 0) + n;
  return (p.last = { ok: true, men: got, from: guns ? "guns" : "trimmers", silenced });
}

/**
 * Men to take from the gun crews (T131, the coordinator: empty the fewest crews it can): first those above each crew's
 * working half (crewPace: a crew under half cannot work its pair), aftmost first, so that no pair falls silent while
 * another crew has men to give; only then whole crews, aftmost first. `whole`: whole crews only, aftmost first (the
 * sweeps, rowed by the after guns' crews). `silenced`: the pairs this draw leaves without a crew, not those left so before it.
 */
export function planGuns(v: Vessel, men: number, out: Record<string, number> = v.rulings?.out ?? {}, whole = false): { take: Record<string, number>; silenced: number } {
  const crews = billFor(v.cls).groups.filter((g) => g.kind === "gun-crew").sort((a, b) => aftOf(v.cls, b) - aftOf(v.cls, a));
  const left = new Map(crews.map((g) => [g.id, Math.max(0, g.men - (out[g.id] ?? 0) - menAway(v, g.id))]));
  const half = (g: { men: number }) => Math.ceil(g.men / 2);
  const take: Record<string, number> = {};
  let need = men;
  for (const pass of whole ? (["whole"] as const) : (["above-half", "whole"] as const)) {
    for (const g of crews) {
      if (need === 0) break;
      const has = left.get(g.id)! - (take[g.id] ?? 0);
      const n = Math.min(need, Math.max(0, pass === "above-half" ? has - half(g) : has));
      if (n > 0) { take[g.id] = (take[g.id] ?? 0) + n; need -= n; }
    }
  }
  const silenced = crews.filter((g) => left.get(g.id)! >= half(g) && left.get(g.id)! - (take[g.id] ?? 0) < half(g)).length;
  return { take, silenced };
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

/**
 * The sail trimmers a party may take after the hands to spare (T131): the trimmers down to half their number, the hands
 * to spare counted in that half (TRIMMERS_TO_GUNS), less those already gone to other work.
 */
export function trimmersFree(v: Vessel): number {
  const groups = billFor(v.cls).groups.filter((g) => g.kind === "sail-trimmers");
  const all = groups.reduce((n, g) => n + g.men, 0);
  const away = groups.reduce((n, g) => n + menAway(v, g.id), 0);
  return Math.max(0, Math.floor(all * TRIMMERS_TO_GUNS) - Math.floor(all * SURPLUS_SHARE) - away);
}

/**
 * Men to a party in the order the user set (T131, "spare hands, and ask"): the hands to spare first, then the sail
 * trimmers that can be spared (trimmersFree); the guns' crews never, for the first lieutenant asks before he takes them.
 * At quarters only (not at quarters the watch does the work). `short`: the men still wanted.
 */
export function drawInOrder(world: World, v: Vessel, id: string, men: number): { spare: number; trimmers: number; short: number } {
  const spare = drawSurplus(world, v, id, men);
  const want = Math.min(men - spare, trimmersFree(v));
  const r = want > 0 ? drawParty(world, v, id, want, "trimmers") : null;
  const trimmers = r?.ok ? r.men : 0;
  return { spare, trimmers, short: men - spare - trimmers };
}

/**
 * The pairs of guns a draw leaves without a crew, said plainly (T131, the user: one crew works each pair, larboard and
 * starboard, so it is pairs that fall silent, not "guns a side"); "" for none.
 */
export function pairsLeftWords(n: number): string {
  if (n <= 0) return "";
  return n === 1 ? " That leaves the aftermost pair of guns without a crew." : ` That leaves the ${numberWords(n)} aftermost pairs of guns without crews.`;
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
