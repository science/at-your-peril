/**
 * The marines' muskets between ships that are not yet fast to each other (docs/design/boarding-while-fighting.md, B5): with `--boarding` only. The marines of each ship
 * fire on an enemy within half a musket shot once her captain has given the word to the great guns, and not before: what is done under false colours is his to choose.
 * What they hit is on the open deck. In the fight on deck itself the muskets are deck-fight.ts's.
 */
import { Rng } from "../core/rng.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { gunsWait } from "./boarding.ts";
import { seenAt } from "./boarding-mind.ts";
import { casualtiesOf, noteStruck } from "./damage.ts";
import { armedEnemy } from "./enemies.ts";
import { menAt, strikeMan } from "./parties.ts";
import { atQuarters, enemiesInSight } from "./quarters.ts";
import { fitSoldiers, inMusketsWay, seaLegs, strikeSoldiers } from "./soldiers.ts";
import { gapBetween } from "./solids.ts";
import type { GameEvent } from "./types.ts";
import { seedFor, type Vessel, type World } from "./world.ts";

/** Half a musket shot (m; station-keeping.md). */
export const MUSKET_REACH = 90;
/** Rounds a minute from each musket. */
export const VOLLEYS = 2;
/** Hits a round by the water between them (m), even between: ESTIMATES (the plan). */
const HITS: readonly (readonly [number, number])[] = [[10, 0.03], [45, 0.015], [MUSKET_REACH, 0.005]];
/** They are reckoned every so often (s), and are still at it so long (s) after the last gun. */
const EVERY = 5, STILL = 300;

/** The share of rounds that hit across so much water. */
export function hitShare(gap: number): number {
  if (gap > MUSKET_REACH) return 0;
  const i = HITS.findIndex(([d]) => gap <= d);
  if (i <= 0) return HITS[0]![1];
  const [d0, h0] = HITS[i - 1]!, [d1, h1] = HITS[i]!;
  return h0 + ((h1 - h0) * (gap - d0)) / (d1 - d0);
}

/** Those of her people who stand on the open deck, by group: the guns' crews too in a ship with no deck above them. */
export function onDeck(v: Vessel): [string, number][] {
  const spar = (v.cls.armament ?? []).some((g) => g.deck !== "upper");
  return billFor(v.cls).groups.filter((g) => g.kind !== "gun-crew" || !spar || !g.id.startsWith("upper")).map((g) => [g.id, menAt(v, g.id)]);
}

const muskets = (v: Vessel): number => onDeck(v).find(([id]) => id === "marines")?.[1] ?? 0;
const hasOpened = (world: World, v: Vessel): boolean => !!v.guns && (!!v.guns.fire || !!v.guns.broadside || (v.guns.lastFired !== undefined && world.t - v.guns.lastFired < STILL));

/** Men at a rope or an axe stand up to do it: this share of the hits is among them, and each puts the work back so long (s). ESTIMATES (the plan). */
const AT_ROPES = 0.25, PUT_BACK = 10;
/** One of this ship's people is hit: it may be a man at a rope. */
export function hitAtRopes(world: World, v: Vessel, dice: Rng): void {
  const at = world.holds?.work.filter((w) => w.by === v.id) ?? [];
  if (at.length && dice.next() < AT_ROPES) for (const w of at) w.next += PUT_BACK;
}

export interface Musketry { dice: Rng; opened: Record<string, true> }

/** One step of it: told to our ship, the marines' opening and theirs. */
export function stepMusketry(world: World, dt: number): GameEvent[] {
  if (!world.boarding || world.sailedOnly || gunsWait(world) || world.forecast || Math.floor(world.t / EVERY) === Math.floor((world.t - dt) / EVERY)) return [];
  const told: GameEvent[] = [], me = world.ships[0]!;
  for (const v of world.ships) {
    if (v.cls.boat || !hasOpened(world, v) || v.rulings?.beaten || !atQuarters(world, v)) continue;
    // Soldiers at her rail fire with the marines, as well as landsmen can (soldiers.ts).
    const n = muskets(v) + (v.soldiers?.at === "rail" ? fitSoldiers(v) * seaLegs(world.sea.waveHeight) : 0);
    if (n < 1) continue;
    // Another ship's marines do not find ours among their enemies (`enemiesInSight` leaves her out), and have never fired on her: put right only where it is asked for (B8, "Found").
    const back = v !== me && world.marinesFireBack && seenAt(world, v, me) !== null ? [me] : [];
    const near = [...enemiesInSight(world, v, { madeOut: true }), ...back].filter((o) => armedEnemy(world, v, o)).map((o) => ({ o, gap: gapBetween(v, o) })).filter((x) => x.gap <= MUSKET_REACH).sort((a, b) => a.gap - b.gap)[0];
    if (!near) continue;
    const st = (world.musketry ??= { dice: new Rng(seedFor(world.rng, "musketry")), opened: {} }), key = `${v.id}:${near.o.id}`;
    if (!st.opened[key]) {
      st.opened[key] = true;
      if (v === me || near.o === me) told.push({ t: world.t, type: "MarinesOpen", significance: 1, data: { by: v.id, on: near.o.id, name: (v === me ? near.o : v).ship.name, ...(v === me ? { ours: true } : {}) } });
    }
    const x = (n * VOLLEYS * hitShare(near.gap) * EVERY) / 60, hits = Math.floor(x) + (st.dice.next() < x - Math.floor(x) ? 1 : 0);
    for (let i = 0; i < hits; i++) {
      const who = onDeck(near.o).filter(([, men]) => men > 0);
      const troops = near.o.soldiers ? inMusketsWay(near.o) : 0;
      if (troops && st.dice.next() * (troops + who.reduce((s, [, men]) => s + men, 0)) < troops) { strikeSoldiers(world, near.o, 1); continue; }
      if (!who.length) break;
      const [id] = who[st.dice.weighted(who.map(([, men]) => men))]!, r = casualtiesOf(near.o);
      strikeMan(near.o, r.out, id);
      noteStruck(world, near.o, 1);
      hitAtRopes(world, near.o, st.dice);
    }
  }
  return told;
}
