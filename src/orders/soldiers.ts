/**
 * Soldiers carried in a ship who are no part of her company (docs/design/boarding-while-fighting.md, B8): where they are while the ships are at their guns, what finds
 * them there, whom they are in the way of, and who sees them. In the fight on deck they are a party of their own (deck-fight.ts, `embarked`; boarding.ts puts it there).
 *
 * They are kept apart from the quarter bill, and their dead and hurt from the ship's own: they serve no gun and haul on nothing in action. A ship with none has no
 * `Vessel.soldiers` at all, and nothing here is asked of her. Every figure is an ESTIMATE, written down with its reason in the plan before the first measure.
 */
import { poisson, Rng } from "../core/rng.ts";
import { CABLE } from "../core/units.ts";
import { PAR_TEMPER, type Temper } from "../crew/company.ts";
import { KILLED_SHARE } from "./damage.ts";
import { FORM_S, partyBy, roomLeft, SHOT_HITS, type DeckFight, type Party, type Side, type Spot } from "./deck-fight.ts";
import { MEN_SEEN_RANGE } from "./seen.ts";
import { seedFor, type Vessel, type World } from "./world.ts";

/** Below; on deck, lying down behind the bulwark; or at the rail with their muskets. */
export type Station = "below" | "lying" | "rail";

export interface Soldiers {
  /** How many came aboard, and what has become of them: the rest are fit. */
  began: number;
  killed: number;
  wounded: number;
  taken: number;
  at: Station;
  /** On their way up or down, and there at this time (s). */
  going?: { to: Station; ready: number };
  temper: Temper;
  /** They may expect to be shot if they are taken: their nerve does not break (deck-fight.ts, `stands`). */
  stands?: true;
  /** Their officer has fallen. */
  led?: false;
  /** Men on the other ship's deck have seen them, and it has been told. */
  seen?: true;
  /** How many had fallen when it was last told, and when that was (s). */
  told: number;
  toldAt?: number;
  /** The killed and the wounded before this time alongside. */
  base?: { killed: number; wounded: number; taken: number };
}

export const MOST_SOLDIERS = 60;
/** The party's name in the fight on deck: ours, and hers. */
export const SOLDIERS = "soldiers", THEIR_TROOPS = "their troops";

/** So much of what finds a seaman on deck finds one of them: at the rail, lying down, and (of a ball between decks) below. */
const FOUND: Readonly<Record<Station, number>> = { rail: 1, lying: 0.2, below: 0.5 };
/** By a hatchway each side, a man with a musket every so often (s). */
const LADDERS = 2, UP_A_LADDER = 1.5;
/** Lying down, they are hidden from a man thirty metres up her mast till she is so near (m). */
const HIDDEN_TO = 100;
/** With each metre of sea a landsman does so much less of what is done standing; never less than half. */
export const seaLegs = (wave: number): number => Math.max(0.5, 1 - 0.15 * wave);

export function embark(v: Vessel, men: number, o: { stands?: true; temper?: Temper } = {}): void {
  if (men > 0) v.soldiers = { began: men, killed: 0, wounded: 0, taken: 0, at: "below", temper: o.temper ?? PAR_TEMPER, told: 0, ...(o.stands ? { stands: true as const } : {}) };
}

export const fitSoldiers = (v: Vessel): number => (v.soldiers ? v.soldiers.began - v.soldiers.killed - v.soldiers.wounded - v.soldiers.taken : 0);
export const soldiersOnDeck = (v: Vessel): number => (v.soldiers && v.soldiers.at !== "below" ? fitSoldiers(v) : 0);
/** How long they are going up or down (s). */
export const ladderSeconds = (men: number): number => FORM_S + (men * UP_A_LADDER) / LADDERS;

/** Sent somewhere: how long they are about it (s). Those on their way up are below till they are formed, and those on their way down are on deck till the last is off it. */
export function placeSoldiers(world: World, v: Vessel, to: Station): { how: "there" | "going" | "none"; seconds: number } {
  const s = v.soldiers, men = fitSoldiers(v);
  if (!s || men < 1) return { how: "none", seconds: 0 };
  if (s.going?.to === to) return { how: "there", seconds: s.going.ready - world.t };
  delete s.going;
  if (s.at === to) return { how: "there", seconds: 0 };
  // Lying down and standing up are done at a word.
  if (s.at !== "below" && to !== "below") { s.at = to; return { how: "going", seconds: 0 }; }
  const seconds = ladderSeconds(men);
  s.going = { to, ready: world.t + seconds };
  return { how: "going", seconds };
}

/** Those who are where they were going. */
export function settleSoldiers(world: World, v: Vessel): boolean {
  const s = v.soldiers;
  if (!s?.going || world.t < s.going.ready) return false;
  s.at = s.going.to; delete s.going;
  return true;
}

/** What is left of the pace of her guns and her braces with so many people about the deck who do not work her: 1 with none. */
export const roomToWork = (v: Vessel): number => roomLeft(soldiersOnDeck(v), v.cls.complement);

/** Their own dice, apart from the world's and the umpires', so that no other chance is moved. */
function diceOf(world: World, v: Vessel): Rng {
  world.umpires ??= {};
  return (world.umpires[`soldiers:${v.id}`] ??= new Rng(seedFor(world.rng, `soldiers:${v.id}`)));
}

/** So many of them struck down. */
export function strikeSoldiers(world: World, v: Vessel, men: number): number {
  const n = Math.min(men, fitSoldiers(v));
  for (let i = 0; i < n; i++) if (diceOf(world, v).next() < KILLED_SHARE) v.soldiers!.killed++; else v.soldiers!.wounded++;
  return n;
}

/** A ball has come in among her people that puts out so many of a whole crew on average (`meanMen`, rulings.ts): what it does among the soldiers, beside that. */
export function shotAmongSoldiers(world: World, v: Vessel, deck: "low" | "open", mean: number): number {
  const s = v.soldiers;
  if (!s || (s.at === "below") !== (deck === "low")) return 0;
  return strikeSoldiers(world, v, poisson(diceOf(world, v), (mean * FOUND[s.at] * fitSoldiers(v)) / v.cls.complement));
}

/** How many of them are as easily hit by a musket as so many seamen on deck: lying down, one in six (`SHOT_HITS`, deck-fight.ts). */
export const inMusketsWay = (v: Vessel): number => soldiersOnDeck(v) * (v.soldiers?.at === "lying" ? SHOT_HITS.lying / SHOT_HITS.open : 1);

/** What a man in another ship can see of them from so far (m), if he can see her deck at all. */
export function soldiersSeen(v: Vessel, range: number): { people: number; muskets: number } {
  const n = soldiersOnDeck(v), sees = v.soldiers?.at === "rail" ? range <= MEN_SEEN_RANGE : range <= HIDDEN_TO;
  return n && sees ? { people: n, muskets: n } : { people: 0, muskets: 0 };
}

/** What an officer does with them who has no order: below till the ships are a cable apart, lying down till they are within half a musket shot, and then at the rail. Sent below again only when she is well off. */
export function placeByRange(world: World, v: Vessel, range: number, musketShot: number): void {
  const s = v.soldiers;
  if (!s) return;
  const to: Station = range <= musketShot ? "rail" : range <= CABLE || (s.at !== "below" && range <= 1.5 * CABLE) ? "lying" : "below";
  if ((s.going?.to ?? s.at) !== to) placeSoldiers(world, v, to);
}

/** The party they make in the fight on deck, at such a place; null while they are below, or there are none. */
export function soldiersParty(world: World, v: Vessel, side: Side, at: Spot): Party | null {
  const s = v.soldiers, men = soldiersOnDeck(v);
  if (!s || men < 1) return null;
  const id = side === "ours" ? SOLDIERS : THEIR_TROOPS;
  return {
    id, side, name: side === "ours" ? "the soldiers" : THEIR_TROOPS, men, began: men, lost: 1 - men / s.began, arms: "bayonet", muskets: men, loaded: true, temper: s.temper, at, task: { kind: "hold" }, jolts: 0, tired: 0,
    embarked: true, legs: seaLegs(world.sea.waveHeight), leader: { name: side === "ours" ? "the soldiers' officer" : "their soldiers' officer", up: s.led !== false },
    ...(s.stands ? { stands: true as const } : {}), ...(s.at === "lying" ? { lying: true } : {}),
  };
}

/** The fight on deck begins, or is laid out again: who is aboard each, and who is down already. */
export function countThem(world: World, f: DeckFight, ships: Record<Side, Vessel>): void {
  for (const side of ["ours", "hers"] as const) {
    const s = ships[side].soldiers, d = f.decks[side];
    if (!s) continue;
    s.base = { killed: s.killed, wounded: s.wounded, taken: s.taken };
    d.troops = s.began; d.troopsDown = d.troopsBefore = s.began - fitSoldiers(ships[side]);
  }
}

/** They join the fight on deck as soon as they are on deck, where the widest way comes; those of a captain with nobody to say otherwise are called up. */
export function joinTheFight(world: World, f: DeckFight, v: Vessel, side: Side, at: Spot): Party | null {
  settleSoldiers(world, v);
  if (!v.soldiers || partyBy(f, side === "ours" ? SOLDIERS : THEIR_TROOPS)) return null;
  const p = soldiersParty(world, v, side, at);
  if (p) f.parties.push(p);
  return p;
}

/** Their losses in this time alongside, written where the ship's own are not: about one in three of those down is dead, as with hers (`boardingCost`). */
export function tallySoldiers(f: DeckFight, v: Vessel, side: Side): void {
  const s = v.soldiers, d = f.decks[side];
  if (!s?.base) return;
  const down = (d.troopsDown ?? 0) - (d.troopsBefore ?? 0), killed = Math.round(down / 3), mine = f.parties.filter((p) => p.side === side && p.embarked);
  s.killed = s.base.killed + killed; s.wounded = s.base.wounded + down - killed;
  s.taken = s.base.taken + mine.reduce((n, p) => n + (p.taken ?? 0), 0);
  if (mine.some((p) => p.leader && !p.leader.up)) s.led = false;
}
