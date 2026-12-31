/**
 * Quarters (docs/design/quarters.md). "Beat to quarters": the drum beats, every man goes to his
 * station at once, and the ship clears for action, which takes time: the bulkheads struck, the
 * boarders armed and mustered, the guns cast loose. Six minutes for now; when the ship's company
 * comes (ships-company.md) it will depend on the crew. "Beat the retreat" stands her down.
 *
 * Being at quarters is the gate the officers' noticing turns on: in action, the vessel engaged is
 * meant to be close.
 *
 * Quarters belong to a ship (people-aboard.md, M2): every function takes the ship last, and with
 * none it means ours, as `issueOrder` does. What happens aboard another ship is hers, for whoever
 * commands her.
 */
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import * as Maths from "../core/maths.ts";
import { runOutAndFire, sideToFight } from "./firing.ts";
import type { GunSide } from "../ship/guns.ts";
import { standDownRepel } from "./repel.ts";
import { isOurs, ours, type GameEvent, type Vessel, type World } from "./world.ts";
// guns.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { clearGuns, drawAndLoad, loadWith } from "./guns.ts";
import { nationOf } from "./colours.ts";
import { knownByName, knownOf } from "./known.ts";
import { liftRulings } from "./rulings.ts";
import { returnChasers } from "./chasers.ts";
import { hasStruck } from "./strike.ts";
// wet-sails.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { stepWetting, wetSails } from "./wet-sails.ts";

/**
 * How long she takes to clear for action (s), casting the guns loose included: 6 minutes for a skilled
 * company, 8 for an average one, 12 for a raw one (the user, 2026-12-07). Ours is skilled at it until
 * the ship's company comes (ships-company.md), so it is fixed at 6.
 */
export const CLEAR_FOR_ACTION = 360;

export interface Quarters {
  /** When the drum beat, and when she will be cleared for action (s). */
  since: number;
  readyAt: number;
  /** Whether the clearing has been reported. */
  reported?: boolean;
  /** Fire ordered before the drum beat: once cleared, run out and fire so (playtest 2026-12-11). */
  then?: { how: "as-they-bear" | "broadside" | "by-broadside" | "held"; side?: GunSide };
  /** The master has asked about fighting sail in this fight (T125; T147 fault 2: asked once a fight, whatever came of it). */
  sailAsked?: true;
  /** Each enemy the master has warned of raking us (T261), by her id: asked, and the captain holds on; or turned from by his yes. */
  rakes?: Record<string, "asked" | "turned">;
}

export type QuartersAnswer = { ok: true; seconds?: number; chasers?: number } | { ok: false; why: "at quarters" | "not at quarters" | "boarders across" | "struck" };

export function atQuarters(world: World, v: Vessel = ours(world)): boolean {
  return !!v.quarters;
}

export function clearedForAction(world: World, v: Vessel = ours(world)): boolean {
  return !!v.quarters && world.t >= v.quarters.readyAt - 1e-9;
}

/** Seconds still to clear for action: 0 when cleared, or when she is not at quarters. */
export function clearingLeft(world: World, v: Vessel = ours(world)): number {
  return v.quarters ? Math.max(0, v.quarters.readyAt - world.t) : 0;
}

/**
 * What she is engaging, at quarters: for now the quarry of the boarding in hand, until she is taken,
 * or the mark at the great guns, until the last shot falls (gunnery.md, D6), or the enemy of the
 * sham fight until it is over (D11). In milestone 2, the enemy. Null when not at quarters. The exercise is ours: another ship engages nothing here until her
 * commander names what she fights (people-aboard.md, M3).
 */
/**
 * A vessel of another nation in sight of `v` (by her book of what is in sight, from her deck or her
 * masthead), not beaten, struck, taken or escaped: while one is, the first lieutenant does not offer to
 * beat the retreat (UAT, the first command: he offered it with the convoy in sight, none of it fighting
 * yet). Our own boats are ours.
 */
export function enemyInSight(world: World, v: Vessel = ours(world), o: { madeOut?: boolean } = {}): boolean {
  return enemiesInSight(world, v, o).length > 0;
}

/** The enemies in sight of her, as `enemyInSight` reads them; with `madeOut`, only those made out an enemy (T90). */
export function enemiesInSight(world: World, v: Vessel = ours(world), o: { madeOut?: boolean } = {}): Vessel[] {
  const mine = nationOf(v);
  return world.ships.filter((x) => {
    if (x === v || isOurs(world, x) || nationOf(x) === mine || x.rulings?.beaten) return false;
    const state = world.convoy?.vessels.find((c) => c.id === x.id)?.state;
    if (state === "struck" || state === "taken" || state === "escaped") return false;
    const k = knownOf(v, x.id);
    if (!k || !(k.deck || k.masthead)) return false;
    // Made out an enemy (T90): known by name, or her colours read and not ours. A strange sail is not, yet.
    if (!o.madeOut) return true;
    if (knownByName(world, v, x.id)) return true;
    const seen = k.made?.colours?.nation;
    return !!seen && seen !== mine;
  });
}

export function engaged(world: World, v: Vessel = ours(world)): string | null {
  if (!v.quarters || !isOurs(world, v)) return null;
  const ex = world.exercise;
  if (ex?.kind === "mark" && !ex.progress.finished) return ex.mark.target; // the mark is engaged until the last shot falls
  if (ex?.kind === "engage" && !ex.progress.finished && !ex.result) return ex.engage.enemy;
  if (world.practice) return world.practice;
  // An open-sea fight against one enemy (laying-on.ts).
  if (world.handToHand?.open && !world.handToHand.ended) return world.handToHand.enemy;
  // The first command (orders/convoy.ts): the nearest escort that knows us an enemy and has not struck.
  const c = world.convoy;
  if (c && !c.ended) {
    const foes = c.vessels.filter((x) => x.role === "escort" && x.believes === "enemy" && x.state !== "struck" && x.state !== "taken")
      .map((x) => world.ships.find((s) => s.id === x.id)).filter((s): s is Vessel => !!s && !s.rulings?.beaten)
      .sort((a, b) => Maths.hypot(a.ship.x - v.ship.x, a.ship.y - v.ship.y) - Maths.hypot(b.ship.x - v.ship.x, b.ship.y - v.ship.y));
    if (foes[0]) return foes[0].id;
  }
  return vesselToBoard(world);
}

/** The sea object there is to board: the quarry of the trial in hand, or of a lesson; none once she is taken. */
export function vesselToBoard(world: World): string | null {
  const ex = world.exercise;
  return ex?.kind === "board" && !ex.progress.taken ? ex.boarding.vessel : world.toBoard ?? null;
}

/** "Beat to quarters": at once, and how long until she is cleared for action. */
export function beatToQuarters(world: World, v: Vessel = ours(world)): QuartersAnswer {
  if (v.quarters) return { ok: false, why: "at quarters" };
  if (hasStruck(world, v)) return { ok: false, why: "struck" }; // she stays struck (T54)
  // The people below for a disguise come up to their quarters (T120, disguise.ts).
  if (v.disguise) delete v.disguise.below;
  const seconds = clearingTime(world, v);
  v.quarters = { since: world.t, readyAt: world.t + seconds };
  return { ok: true, seconds };
}

/**
 * How long she takes to clear for action (s): ours `CLEAR_FOR_ACTION`; another ship by her
 * company's drill, 12 minutes raw (training 0.15), 8 average (0.5), 6 skilled (0.8 and over),
 * in proportion between.
 */
export function clearingTime(world: World, v: Vessel): number {
  if (isOurs(world, v)) return CLEAR_FOR_ACTION;
  const t = v.ship.crew.training;
  if (t >= 0.8) return 360;
  if (t >= 0.5) return Math.round(480 - ((t - 0.5) / 0.3) * 120);
  return Math.round(720 - ((Math.max(0.15, t) - 0.15) / 0.35) * 240);
}

/** "Beat the retreat": not while the boarders are across (ours: boarding is ours alone, out of milestone 2). */
export function beatRetreat(world: World, v: Vessel = ours(world)): QuartersAnswer {
  if (!v.quarters) return { ok: false, why: "not at quarters" };
  if (isOurs(world, v) && world.grapple?.phase === "boarding") return { ok: false, why: "boarders across" };
  v.quarters = null;
  standDownRepel(v);
  if (v.guns) delete v.guns.hands;
  // The chase guns hauled back to their broadside ports, to be secured there (the user, 2026-12-11).
  const chasers = returnChasers(world, v);
  // Ours: the umpires lift every ruling of notional shot, aboard both ships (gunnery.md, D8).
  if (isOurs(world, v)) for (const s of world.ships) liftRulings(world, s);
  return chasers ? { ok: true, chasers } : { ok: true };
}

/**
 * One step: she is cleared for action, once. The guns are cast loose and loaded fresh as she clears
 * (guns.ts, `clearGuns`), the sails are wetted (T137), and it is reported; then the sails wetted again as they dry. At Broke's mark the first lieutenant adds a word about
 * the powder (every-order-understood.md, section 3): `drawn` stale charges, and `mark`.
 */
export function stepQuarters(world: World, v: Vessel = ours(world)): GameEvent[] {
  const q = v.quarters;
  if (!q || !clearedForAction(world, v)) return [];
  // Cleared, the sails are wetted again about every half hour (T137, Q8; wet-sails.ts).
  if (q.reported) return stepWetting(world, v);
  q.reported = true;
  // The sails wetted as part of the clearing (T137, Q8).
  wetSails(world, v);
  const drawn = clearGuns(v);
  const load = v.guns?.loadWhenCleared;
  if (load) { delete v.guns!.loadWhenCleared; if (load.draw && load.shot) drawAndLoad(world, load.shot, load.side, v); else loadWith(world, load.shot, load.side, v); }
  if (q.then) runOutAndFire(world, q.then.side ?? sideToFight(world, v), q.then.how, v);
  const mark = isOurs(world, v) && world.exercise?.kind === "mark" && !world.exercise.progress.finished && drawn > 0;
  return [{ t: world.t, type: "ClearedForAction", significance: 1, data: { wet: true, ...(mark ? { drawn, mark: true } : {}) } }];
}
