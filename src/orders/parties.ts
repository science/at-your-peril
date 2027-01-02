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
  /** Men put into gun crews in place of men away (T138: the MADE_UP party), by crew: they count against `menAway`. */
  fills?: Record<string, number>;
  /** A boat's people who went away in her before the drum beat, missed from their stations since (one-job.ts): gone back to them when she is aboard or towed empty. */
  missed?: true;
}

/** The men a draw from the guns took that the idlers and the hands to spare will make up (T138). */
export type Filled = { idlers: number; spare: number };

export type Drawn = { ok: true; men: number; from: "guns" | "trimmers" | "watch"; silenced: number; filled?: Filled } | { ok: false; why: "no men" };

/** The party doing this work, if there is one. */
export const partyOf = (v: Vessel, id: string): Party | undefined => v.parties?.find((p) => p.id === id);

/** The men a party has. */
export const partyMen = (p: Party | undefined): number => Object.values(p?.from ?? {}).reduce((n, x) => n + x, 0);

/** The men away from one of the quarter bill's groups, in every party, less those put in their place (T138). */
export function menAway(v: Vessel, group: string): number {
  let n = 0;
  for (const p of v.parties ?? []) n += (p.from[group] ?? 0) - (p.fills?.[group] ?? 0);
  return n;
}

/**
 * The men lent out of a group of the quarter bill under a name of their own: the hands to spare are sail trimmers, and the
 * idlers are of the officers' group. They are counted by these names in a party (`from`) and among the struck (`out`).
 */
const LENT_AS: Record<string, string> = { "sail-trimmers": "surplus", officers: "idlers" };

/** The men of a group in every party, whoever fills their places. */
const inParties = (v: Vessel, id: string): number => (v.parties ?? []).reduce((n, p) => n + (p.from[id] ?? 0), 0);
/** The men of this gun crew who are at other crews' guns (`lent`, rulings.ts `enforce`); the marines and the rest lent are in the party GUN_CREWS. */
const atOtherGuns = (v: Vessel, id: string): number =>
  v.guns?.lent && billFor(v.cls).groups.find((g) => g.id === id)?.kind === "gun-crew" ? Object.values(v.guns.lent).reduce((n, from) => n + (from[id] ?? 0), 0) : 0;

/** The men put into a gun crew in place of men away in a party (T138). */
const filling = (v: Vessel, crew: string): number => partyOf(v, MADE_UP)?.fills?.[crew] ?? 0;

/** The men of a group fit and in no party: at their own station, or gun crews' men at another crew's guns. */
function ownOf(v: Vessel, id: string): number {
  const out = v.rulings?.out ?? {}, as = LENT_AS[id];
  return Math.max(0, (billFor(v.cls).groups.find((g) => g.id === id)?.men ?? 0) - (out[id] ?? 0) - inParties(v, id) - (as ? (out[as] ?? 0) + inParties(v, as) : 0));
}

/**
 * A man is in one place (T297): the men at a group's station now, fit, but for any lent to it by others too few to work
 * their guns (`lentTo`): none of those gone from it to a party or to another crew's guns.
 */
export const atHome = (v: Vessel, id: string): number => Math.max(0, ownOf(v, id) + filling(v, id) - atOtherGuns(v, id));

/** The men lent to a gun crew too few to work its gun (T19). */
const lentTo = (v: Vessel, crew: string): number => Object.values(v.guns?.lent?.[crew] ?? {}).reduce((n, x) => n + x, 0);

/** The men who stand at a group's station now, its own and those lent to it: whom a shot there can strike (rulings.ts). */
export const menAt = (v: Vessel, id: string): number => atHome(v, id) + lentTo(v, id);

/** One fewer in a party of the men counted there as `id`. */
function leaves(p: Party | undefined, id: string): void {
  if (p?.from[id]) p.from[id]!--;
}

/** A man of this group struck, wherever he stood: its own, or a hand filling the place of one of its men away in a party. */
function struckOf(v: Vessel, out: Record<string, number>, id: string): void {
  const made = partyOf(v, MADE_UP);
  let home = id;
  if (ownOf(v, id) <= 0 && made?.fills?.[id]) {
    made.fills[id]!--;
    home = made.from.idlers ? "idlers" : "surplus";
    leaves(made, home);
  }
  out[home] = (out[home] ?? 0) + 1;
}

/**
 * One man of those at a group's station struck (T297), and counted out where he belongs: a crew's own first, then the
 * hands filling the places of men away, then those lent to it. Whoever he is, he is gone from the party or the crew that lent
 * him too, so he is not to be struck, or sent anywhere, again. False if nobody is there.
 */
export function strikeMan(v: Vessel, out: Record<string, number>, id: string): boolean {
  if (atHome(v, id) > 0) { struckOf(v, out, id); return true; }
  const lent = v.guns?.lent?.[id], home = lent && Object.keys(lent).find((h) => lent[h]! > 0);
  if (!lent || !home) return false;
  lent[home]!--;
  leaves(partyOf(v, GUN_CREWS), home);
  struckOf(v, out, home);
  return true;
}

/** One man of a party lost, and counted out where he belongs. False if the party has none of the quarter bill's men. */
export function strikeOf(p: Party | undefined, out: Record<string, number>): boolean {
  const home = p && Object.keys(p.from).find((h) => h !== "watch" && p.from[h]! > 0);
  if (!home) return false;
  leaves(p, home);
  out[home] = (out[home] ?? 0) + 1;
  return true;
}

/** A gun crew's place along her deck: its aftmost gun's number (they rise from the bow). */
const aftOf = (cls: ShipClass, g: { guns?: string[] }) => Math.max(...(g.guns ?? []).map((id) => cls.armament?.find((x) => x.id === id)?.number ?? 0));

/**
 * Draw `men` to the party doing `id` (made if it is new), from the stations named. Not at quarters the
 * watch does it, unless they are `gone` out of the ship (raid-hands.ts). Men already out of action (`out`) or in another party are not there to take.
 */
export function drawParty(world: World, v: Vessel, id: string, men: number, from: PartyFrom, out: Record<string, number> = v.rulings?.out ?? {}, opts: { whole?: true; gone?: true } = {}): Drawn {
  const parties = (v.parties ??= []);
  let p = parties.find((x) => x.id === id);
  if (!p) parties.push((p = { id, from: {}, since: world.t }));
  if (from === "watch" || (!opts.gone && !atQuarters(world, v))) {
    p.from.watch = (p.from.watch ?? 0) + men;
    return (p.last = { ok: true, men, from: "watch", silenced: 0 });
  }
  const guns = from === "guns";
  let take: Record<string, number>, silenced = 0, filled: Filled | undefined;
  if (guns) ({ take, silenced, filled } = planGuns(v, men, out, opts.whole));
  else {
    take = {};
    let need = men;
    for (const g of billFor(v.cls).groups.filter((x) => x.kind === "sail-trimmers")) {
      const n = Math.min(need, atHome(v, g.id));
      if (n > 0) { take[g.id] = n; need -= n; }
    }
  }
  const got = Object.values(take).reduce((n, x) => n + x, 0);
  if (!got) {
    if (!partyMen(p)) parties.splice(parties.indexOf(p), 1);
    return { ok: false, why: "no men" };
  }
  for (const [id, n] of Object.entries(take)) p.from[id] = (p.from[id] ?? 0) + n;
  return (p.last = { ok: true, men: got, from: guns ? "guns" : "trimmers", silenced, ...(filled ? { filled } : {}) });
}

/**
 * Men to take from the gun crews (T131, the coordinator: empty the fewest crews it can): first those above each crew's
 * working half (crewPace: a crew under half cannot work its pair), aftmost first, so that no pair falls silent while
 * another crew has men to give; only then whole crews, aftmost first. `whole`: whole crews only, aftmost first (the
 * sweeps, rowed by the after guns' crews). The idlers and the hands to spare left make up the crews they come from (T138,
 * `makeUp`): `filled` is how many of them would. `silenced`: the pairs this draw leaves without a crew once made up, not
 * those left so before it.
 */
export function planGuns(v: Vessel, men: number, out: Record<string, number> = v.rulings?.out ?? {}, whole = false, spareGoing = 0): { take: Record<string, number>; silenced: number; filled: Filled } {
  const crews = gunCrewsAft(v.cls);
  const left = new Map(crews.map((g) => [g.id, Math.max(0, g.men - (out[g.id] ?? 0) - menAway(v, g.id))]));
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
  // `spareGoing`: hands to spare the same work will take first, and so not there to make up the guns.
  const idlers = idlersLeft(v), pool = idlers + Math.max(0, surplusLeft(v) - spareGoing);
  const fill = makeUp(crews, (id) => left.get(id)! - (take[id] ?? 0), take, pool);
  const filled = Object.values(fill).reduce((n, x) => n + x, 0);
  const silenced = crews.filter((g) => left.get(g.id)! >= half(g) && left.get(g.id)! - (take[g.id] ?? 0) + (fill[g.id] ?? 0) < half(g)).length;
  return { take, silenced, filled: { idlers: Math.min(filled, idlers), spare: Math.max(0, filled - idlers) } };
}

/** A crew's working half: under it, it cannot work its pair (crewPace). */
const half = (g: { men: number }) => Math.ceil(g.men / 2);

/** The gun crews, aftmost first. */
const gunCrewsAft = (cls: ShipClass) => billFor(cls).groups.filter((g) => g.kind === "gun-crew").sort((a, b) => aftOf(cls, b) - aftOf(cls, a));

/**
 * Men put into gun crews thinned by parties, from a pool of `pool` (T138): first each crew that would otherwise be under
 * its working half brought up to it, aftmost first, if the pool can (part of it would not let the pair be worked); then
 * every thinned crew made up, aftmost first, as far as the pool goes. `has`: a crew's men now; `thinned`: the men it has
 * away. What each crew is given.
 */
function makeUp(crews: readonly { id: string; men: number }[], has: (id: string) => number, thinned: Record<string, number>, pool: number): Record<string, number> {
  const give: Record<string, number> = {};
  for (const g of crews) {
    const want = half(g) - has(g.id);
    if (want > 0 && want <= (thinned[g.id] ?? 0) && want <= pool) { give[g.id] = want; pool -= want; }
  }
  for (const g of crews) {
    const n = Math.min(pool, (thinned[g.id] ?? 0) - (give[g.id] ?? 0));
    if (n > 0) { give[g.id] = (give[g.id] ?? 0) + n; pool -= n; }
  }
  return give;
}

/** The party of idlers and hands to spare put into gun crews thinned by parties (T138). */
export const MADE_UP = "made-up";

/**
 * Of the quarter bill's officers and idlers, this share are idlers who can be put to the guns at quarters (T138: the
 * cook and his mates, the cooper, the servants, the purser's steward; ESTIMATE, Decided here): four in the Albatross.
 */
export const IDLER_SHARE = 1 / 3;

/** The idlers at quarters who could go to the guns and are not there yet (recorded as "idlers", no quarter-bill group). */
export function idlersLeft(v: Vessel): number {
  const officers = billFor(v.cls).groups.filter((g) => g.kind === "officers").reduce((n, g) => n + g.men, 0);
  return Math.max(0, Math.min(Math.floor(officers * IDLER_SHARE) - (v.rulings?.out.idlers ?? 0) - menAway(v, "idlers"), atHome(v, "officers")));
}

/**
 * The gun crews thinned by parties made up again (T138, the user: "whatever crews are lost from the guns are replaced by
 * idlers if available"), from the idlers and then the hands to spare, kept as the MADE_UP party; every step at quarters,
 * so that a party drawn, split or released is made up or let go at once. Not at quarters nothing is made up (the watch
 * does the work). What it made up, by crew.
 */
export function makeUpGuns(world: World, v: Vessel): Record<string, number> {
  let p = partyOf(v, MADE_UP);
  const crews = gunCrewsAft(v.cls);
  const thinned: Record<string, number> = {};
  if (atQuarters(world, v)) {
    for (const q of v.parties ?? []) if (q.id !== MADE_UP) for (const g of crews) if (q.from[g.id]) thinned[g.id] = (thinned[g.id] ?? 0) + q.from[g.id]!;
  }
  if (!p && !Object.keys(thinned).length) return {};
  // The pool: the idlers and hands to spare not elsewhere, with those this party holds now.
  const idlers = idlersLeft(v) + (p?.from.idlers ?? 0), spare = surplusLeft(v) + (p?.from.surplus ?? 0);
  const out = v.rulings?.out ?? {};
  const has = (id: string) => (crews.find((g) => g.id === id)?.men ?? 0) - (out[id] ?? 0) - (thinned[id] ?? 0);
  const give = makeUp(crews, has, thinned, idlers + spare);
  const n = Object.values(give).reduce((a, b) => a + b, 0);
  if (!p) (v.parties ??= []).push((p = { id: MADE_UP, from: {}, since: world.t }));
  p.from = {};
  if (Math.min(n, idlers)) p.from.idlers = Math.min(n, idlers);
  if (n > idlers) p.from.surplus = n - idlers;
  p.fills = give;
  return give;
}

/**
 * The crews made up from the idlers, said by the first lieutenant after a draw from the guns (T138); "" if none were.
 * `their`: said after a sentence that names the after guns' crews already ("Their places at the guns are taken by ...").
 */
export function madeUpWords(d: { men: number; filled?: Filled }, their = false): string {
  const f = d.filled;
  if (!f || f.idlers + f.spare <= 0) return "";
  const from = f.idlers && f.spare ? "the idlers and the hands to spare" : f.idlers ? "the idlers" : "the hands to spare";
  const far = f.idlers + f.spare >= d.men ? "" : " as far as they go";
  return their ? ` Their places at the guns are taken by ${from}${far}.` : ` The after guns' crews are made up from ${from}${far}.`;
}

/** How many of a draw's men are made up (T138). */
export const madeUpOf = (f: Filled | undefined): number => (f ? f.idlers + f.spare : 0);

/** The pairs of guns a draw from the guns leaves without a crew, and the crews made up (T138), said plainly. */
export const gunsLeftWords = (d: { men: number; silenced: number; filled?: Filled }, their = false): string => `${madeUpWords(d, their)}${pairsLeftWords(d.silenced)}`;

/**
 * Hands beyond what her guns and sails need at quarters (the-convoy-orders.md, 7; ESTIMATE): a third of her
 * sail trimmers. Drawn to a party they thin nothing, for they are recorded as "surplus", no quarter-bill group.
 */
export const SURPLUS_SHARE = 1 / 3;

/** The hands to spare not yet in a party: at quarters only (not at quarters, the watch does the work). */
export function surplusLeft(v: Vessel): number {
  const trimmers = billFor(v.cls).groups.filter((g) => g.kind === "sail-trimmers").reduce((n, g) => n + g.men, 0);
  return Math.max(0, Math.min(Math.floor(trimmers * SURPLUS_SHARE) - (v.rulings?.out.surplus ?? 0) - menAway(v, "surplus"), atHome(v, "sail-trimmers")));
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
  return Math.max(0, Math.min(Math.floor(all * TRIMMERS_TO_GUNS) - Math.floor(all * SURPLUS_SHARE) - away, atHome(v, "sail-trimmers") - surplusLeft(v)));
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

/** Draw up to `men` of the idlers not yet at the guns or other work to the party doing `id` (T138); how many came. */
export function drawIdlers(world: World, v: Vessel, id: string, men: number): number {
  const n = Math.min(men, idlersLeft(v));
  if (n <= 0) return 0;
  const parties = (v.parties ??= []);
  let p = parties.find((x) => x.id === id);
  if (!p) parties.push((p = { id, from: {}, since: world.t }));
  p.from.idlers = (p.from.idlers ?? 0) + n;
  return n;
}

/** Draw up to `men` of the marines not struck or at other work to the party doing `id` (T138); how many came. */
export function drawMarines(world: World, v: Vessel, id: string, men: number): number {
  const g = billFor(v.cls).groups.find((x) => x.kind === "marines");
  const n = g ? Math.min(men, atHome(v, g.id)) : 0;
  if (n <= 0) return 0;
  const parties = (v.parties ??= []);
  let p = parties.find((x) => x.id === id);
  if (!p) parties.push((p = { id, from: {}, since: world.t }));
  p.from[g!.id] = (p.from[g!.id] ?? 0) + n;
  return n;
}

/**
 * Move `men` of one party to another (made if it is new), as a boat's prize crew left in the prize (T138): the marines
 * first, to guard the prisoners, then a prime seaman, then the rest as they come. How many moved.
 */
export function moveMen(world: World, v: Vessel, fromId: string, toId: string, men: number): number {
  const a = partyOf(v, fromId);
  if (!a || men <= 0) return 0;
  const parties = v.parties!;
  let b = parties.find((x) => x.id === toId);
  if (!b) parties.push((b = { id: toId, from: {}, since: world.t }));
  const keys = Object.keys(a.from);
  const rank = (k: string) => (k === "marines" ? 0 : k === "sail-trimmers" ? 1 : 2);
  let moved = 0;
  for (const pass of [0, 1]) {
    for (const k of [...keys].sort((x, y) => rank(x) - rank(y))) {
      const most = pass === 0 && k === "sail-trimmers" ? 1 : Infinity;
      const n = Math.min(men - moved, a.from[k] ?? 0, most);
      if (n <= 0) continue;
      a.from[k]! -= n;
      if (!a.from[k]) delete a.from[k];
      b.from[k] = (b.from[k] ?? 0) + n;
      moved += n;
    }
  }
  return moved;
}

/** The party's men go back to their stations; how many there were. */
export function releaseParty(v: Vessel, id: string): number {
  const p = partyOf(v, id);
  if (!p) return 0;
  v.parties!.splice(v.parties!.indexOf(p), 1);
  return partyMen(p);
}
