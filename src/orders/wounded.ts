/**
 * The captain wounded and carried below (T111; docs/design/the-captain-wounded.md), behind `--nerve`.
 *
 * - **Struck:** with real damage and `world.nerve`, each man put out of action on her open deck near where the
 *   captain stands may be the captain: `CAPTAIN_SHARE` for a man at his very place, less with each metre away, none
 *   past `CAPTAIN_REACH`. The open deck is the quarterdeck where she has one, else her upper deck. The draw is by her
 *   own dice (`casualtyDice`), so the umpires' dice, and the men struck, are the same as with it off.
 * - **Carried below:** to the cockpit, `CARRY_S` on the way. He is out of the fight for the rest of the mission: he
 *   cannot come on deck again, and has no chart there. The first lieutenant has the ship.
 * - **Immortal** (the user, 2026-12-18: "just like Aubrey in the books"): never killed, and well again by the next
 *   mission. Nothing of the wound is kept in the career yet.
 */
import * as Maths from "../core/maths.ts";
import { Rng } from "../core/rng.ts";
import type { ShipClass } from "../ship/types.ts";
import { onDeck, stationOf } from "./cabin.ts";
import { captainOf, createCaptain } from "./captain.ts";
import { hasStruck } from "./strike.ts";
import { nerveShock, shockOdds } from "./nerve.ts";
import type { Temper } from "../crew/company.ts";
import type { GameEvent } from "./types.ts";
import { ours, seedFor, type Vessel, type World } from "./world.ts";

/** Where he stands, as a share of her waterline length forward of midships: aft, by the wheel and the companion (ESTIMATE). */
export const CAPTAIN_AT = -0.35;
/** A man struck within this many metres of him, fore and aft, may be him (ESTIMATE). */
export const CAPTAIN_REACH = 5;
/**
 * The chance that a man put out of action at the captain's very place is the captain (ESTIMATE): set so that the coded
 * captain is struck down in about one first command in ten (T139, 2: the user's choice, from one in five; W4's measure).
 */
export const CAPTAIN_SHARE = 0.0325;
/**
 * The first lieutenant takes the deck at once, for all to hear (T139, 2: the user's choice): the shock of the captain's
 * fall to each crew is this much of its odds (ESTIMATE), unless the officers are down already.
 */
export const FIRST_TAKES_DECK = 0.5;

/** A crew's odds of breaking at the captain's fall, the first lieutenant taking the deck or not (T139, 2). */
export function fallOdds(nerve: number, temper: Temper, firstOnDeck: boolean): number {
  return shockOdds("captain-down", nerve, temper) * (firstOnDeck ? FIRST_TAKES_DECK : 1);
}

/** Carried down three ladders to the cockpit (s; ESTIMATE). */
export const CARRY_S = 60;
/** A midshipman runs an order up from the cockpit to the first lieutenant, in action (s; ESTIMATE). */
export const RUNNER_S = 60;

/** The wound: when, and by whose shot. */
export interface Wound {
  t: number;
  by: string;
  /** An order of the captain's from below holds the first lieutenant's own fighting, until he hands it back (W3). */
  held?: true;
}

/** Our captain is wounded and below for the rest of the mission. */
export function captainDown(world: World): boolean {
  return !!world.wounded;
}

/** The deck the captain stands on: the quarterdeck where she has one, else her upper deck (a flush-decked brig). */
export function captainDeck(cls: ShipClass): "spar" | "upper" {
  return (cls.armament ?? []).some((g) => g.deck === "quarterdeck") ? "spar" : "upper";
}

/** How near a stretch of her deck swept comes to him: 1 at his place, falling to 0 at `CAPTAIN_REACH` off. */
export function nearCaptain(cls: ShipClass, swept: { deck: string; u0: number; u1: number }): number {
  if (swept.deck !== captainDeck(cls)) return 0;
  const at = CAPTAIN_AT * cls.hull.lwl, lo = Math.min(swept.u0, swept.u1), hi = Math.max(swept.u0, swept.u1);
  const off = at < lo ? lo - at : at > hi ? at - hi : 0;
  return Math.max(0, 1 - off / CAPTAIN_REACH);
}

/** A stretch of our deck swept and the men it put out: each may be the captain. */
export interface Swept {
  deck: string;
  u0: number;
  u1: number;
  men: number;
  by: string;
}

/**
 * One step's harm on our deck: is the captain among the men struck? If so he is wounded and carried below, and the
 * first lieutenant says so. Only ours, only on deck, only with real damage and `--nerve`.
 */
export function strikeCaptain(world: World, v: Vessel, swept: readonly Swept[]): GameEvent | null {
  if (!world.nerve || world.damage !== "real") return null;
  // A French captain fighting us, on his own quarterdeck, by the same draw on her own dice (T139 part 4).
  if (v !== ours(world)) {
    if (!fightingUs(world, v) || captainOf(v)!.down) return null;
    const by = captainStruck(world, v, swept);
    if (by) herCaptainFalls(world, v, by);
    return null;
  }
  if (world.wounded || !onDeck(world)) return null;
  const by = captainStruck(world, v, swept);
  return by ? woundCaptain(world, by) : null;
}

/** Whose shot struck her captain among the men struck near his place, by her own dice; or null. */
function captainStruck(world: World, v: Vessel, swept: readonly Swept[]): string | null {
  let by: string | null = null;
  for (const s of swept) {
    const p = CAPTAIN_SHARE * nearCaptain(v.cls, s);
    if (p <= 0) continue;
    const dice = ((world.casualtyDice ??= {})[`${v.id}:captain`] ??= new Rng(seedFor(world.rng, `${v.id}:captain`)));
    for (let i = 0; i < s.men && !by; i++) if (dice.chance(p, "captain.struck")) by = s.by;
    if (by) break;
  }
  return by;
}

/**
 * A French captain struck down (T139 part 4: "the enemy ships should have the same options if feasible"): carried
 * below, his second taking the deck, which softens the shock to her people as our first lieutenant's does, unless her
 * officers are down already. Her second fights her by the same coded rules; orders sent up from below are the player's
 * alone, and no rule yet tells a second's judgement from his captain's.
 */
export function herCaptainFalls(world: World, v: Vessel, by: string): void {
  const c = captainOf(v);
  if (!c) return;
  c.down = { t: world.t, by };
  const officersDown = !!v.nerve?.shocks.some((s) => s.kind === "officers-down");
  nerveShock(world, v, "captain-down", officersDown ? {} : { soften: FIRST_TAKES_DECK });
}

/** Our captain wounded by `by`'s shot: carried below to the cockpit, `CARRY_S` on the way. */
export function woundCaptain(world: World, by: string): GameEvent {
  world.wounded = { t: world.t, by };
  world.officers.inquiry = null; // a question put to him goes unanswered: the first lieutenant decides now
  delete world.officers.aside;
  delete world.officers.lapsed;
  // The worst shock of all to her people (the-remedies.md, R1; 21's K2): nothing with --nerve off or before quarters.
  // The first lieutenant takes the deck, unless the officers are down already (T139, 2).
  const officersDown = !!ours(world).nerve?.shocks.some((s) => s.kind === "officers-down");
  nerveShock(world, ours(world), "captain-down", officersDown ? {} : { soften: FIRST_TAKES_DECK });
  const c = stationOf(world);
  world.cabin = { ...c, at: "deck", moving: { to: "below", from: world.t, arrives: world.t + CARRY_S } };
  return { t: world.t, type: "CaptainWounded", significance: 3, data: { by } };
}

/** Whether a fight on deck is going on (boarding.ts). */
const onDeckNow = (world: World): boolean => !!world.handToHand && world.handToHand.guns === undefined && !world.handToHand.ended;

/** A ship fighting us: her captain's enemy is ours, he is fighting, and she has not struck nor been ruled beaten. */
function fightingUs(world: World, v: Vessel): boolean {
  const c = captainOf(v);
  return !!c && c.enemy === ours(world).id && c.fighting && !c.retaking && !hasStruck(world, v) && !v.rulings?.beaten;
}

/** The nearest ship fighting us, if any. */
function nearestFighting(world: World): Vessel | null {
  const me = ours(world).ship;
  const them = world.ships.filter((v) => v !== ours(world) && fightingUs(world, v));
  them.sort((a, b) => Maths.hypot(a.ship.x - me.x, a.ship.y - me.y) - Maths.hypot(b.ship.x - me.x, b.ship.y - me.y));
  return them[0] ?? null;
}

/**
 * The first lieutenant fights her while the captain is below wounded (W2): by the coded captain's rules, as par's
 * Apollo is fought, against the nearest ship fighting us. His enemy struck or beaten, he turns to the next; with none
 * left he gives the fight up and the orders in force stand, awaiting the captain's. Called each step before our
 * ship's commander, so the coded captain never stands her down (he would beat the retreat).
 */
export function stepWounded(world: World): GameEvent[] {
  if (!world.wounded || world.forecast || world.wounded.held) return [];
  const me = ours(world), c = captainOf(me);
  if (c?.boarding || onDeckNow(world)) return []; // fast to a ship that still fights, he has the fight on deck (laying-on.ts)
  // His last order was to lay her aboard while she fights: it stands, and the master is about it.
  if (!c && me.order?.status === "active" && me.order.spec.kind === "lay-aboard" && world.handToHand?.open && world.handToHand.enemy === me.order.spec.target) return [];
  if (c) {
    const enemy = world.ships.find((v) => v.id === c.enemy);
    if (enemy && fightingUs(world, enemy)) return [];
  }
  const next = nearestFighting(world);
  const was = c ? world.ships.find((v) => v.id === c.enemy) : null;
  // Why she is done with us: struck (real damage's beaten is her captain striking), ruled beaten, or broken off.
  const why = !was ? null : hasStruck(world, was) || (was.rulings?.beaten && world.damage === "real") ? "struck" : was.rulings?.beaten ? "beaten" : "broken off";
  const gone = was ? { was: was.ship.name, why } : {};
  if (next) {
    me.officer = createCaptain(next.id, { temperament: "eager", believes: "smart" });
    return was ? [{ t: world.t, type: "LieutenantEngages", significance: 2, data: { ...gone, name: next.ship.name } }] : [];
  }
  if (!c) return [];
  me.officer = null;
  return [{ t: world.t, type: "LieutenantEngages", significance: 2, data: { ...gone, name: null } }];
}

/**
 * An order of the captain's, carried up from the cockpit (W3): the first lieutenant gives up his own fighting, so the
 * coded captain's next look does not undo it, and fights her by the captain's orders until he hands it back.
 */
export function holdLieutenant(world: World): void {
  if (!world.wounded) return;
  world.wounded.held = true;
  const me = ours(world);
  if (me.officer?.kind === "captain") me.officer = null;
}

/** "Fight her as you see fit": below wounded, the fight is the first lieutenant's again; on deck, the captain's own. */
export function giveDiscretion(world: World): string {
  if (!world.wounded) return "You have her yourself, sir.";
  delete world.wounded.held;
  return "Aye aye, sir. I'll fight her as I see fit.";
}
