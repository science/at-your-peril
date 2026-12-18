/**
 * Real damage, step 5 (real-damage.md, "Her damage, as seen from our deck"): with no umpire, our officers
 * tell the captain only what they can see of another vessel's harm. Every few seconds they look at her: a
 * sail or a mast shot away since they last looked (the master), her guns dismounted past a third and two
 * thirds of them, her fire slackening (the first lieutenant), the water in her past the point where she lies
 * low and sluggish (the master). Never her casualties. She must be in sight from our deck and near enough
 * to make out (`DETAIL_RANGE`); what was not seen is told when she is.
 */
import { NAUTICAL_MILE } from "../core/units.ts";
import { clarity, vesselTarget } from "./clarity.ts";
import type { Ruling } from "./rulings.ts";
import { wellFeet } from "./water.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** Our officers look at her this often (s). */
export const LOOK_S = 5;
/** Near enough to make out a sail gone or a gun silent with a glass (m; ESTIMATE). */
export const DETAIL_RANGE = 2 * NAUTICAL_MILE;
/** In the well past this (feet) she lies visibly low and answers her helm slowly (ESTIMATE: half way to disabled). */
export const LOW_FEET = 3.5;

/** What our officers have remarked of her: how far into her rulings' log, the share of guns, and whether low. */
export interface SeenOfHer {
  upTo: number;
  fire: number;
  low: boolean;
  next: number;
  /** When an officer last told her fire slackening, the first lieutenant or the officer of the watch (T81, 7). */
  fireAt?: number;
  /** In the fight, when the first lieutenant next says how she looks, and her men down when he last did (T81, 11). */
  reportAt?: number;
  menSeen?: number;
}

/** In the fight the first lieutenant says how she looks this often (s; T81, 11 a: "the fight is blind"). */
export const LOOKS_EVERY_S = 600;
/** Men seen falling on her deck within this (m). ESTIMATE. */
const MEN_SEEN_RANGE = 2 * 185.2;

/** Her fire told slackening by one officer is not told again by another within this (s; T81, 7: twice in a minute). */
export const FIRE_TOLD_S = 300;

/** Whether her fire has been told slackening lately, by either officer. */
export function fireToldLately(world: World, s: SeenOfHer | undefined): boolean {
  return s?.fireAt !== undefined && world.t - s.fireAt < FIRE_TOLD_S;
}

export type SeenItem = { what: "sail"; sail: string } | { what: "mast"; mast: string } | { what: "fire"; stage: 1 | 2 } | { what: "low" };

/** Whether she is near enough, and clear enough, for our officers to make out her harm. */
function makesOut(world: World, us: Vessel, her: Vessel): boolean {
  const d = Math.hypot(her.ship.x - us.ship.x, her.ship.y - us.ship.y);
  return d <= DETAIL_RANGE && clarity(world, us, "deck", vesselTarget(her)) > 0;
}

/** One look at `her` from our deck: the events for what is newly seen (real damage only). */
export function lookAtHer(world: World, her: Vessel): GameEvent[] {
  const us = ours(world), r = her.rulings;
  if (world.damage !== "real" || her === us || her.cls.boat || !r) return [];
  const s = (r.seenFromUs ??= { upTo: 0, fire: 0, low: false, next: 0 });
  if (world.t < s.next - 1e-9) return [];
  s.next = world.t + LOOK_S;
  if (!makesOut(world, us, her)) return [];
  const rigging: SeenItem[] = [], fire: SeenItem[] = [], water: SeenItem[] = [];
  for (const x of r.log.slice(s.upTo) as Ruling[]) {
    if (x.kind === "sail" && x.away && x.sail) rigging.push({ what: "sail", sail: x.sail });
    if (x.kind === "mast" && x.away && x.mast) rigging.push({ what: "mast", mast: x.mast });
  }
  s.upTo = r.log.length;
  const guns = her.cls.armament?.length ?? 0;
  if (guns) {
    const share = r.dismounted.length / guns, stage = share >= 2 / 3 ? 2 : share >= 1 / 3 ? 1 : 0;
    if (stage > s.fire) {
      // The first stage is the slackening told; not twice in a few minutes by two officers (T81, 7).
      if (stage === 2 || !fireToldLately(world, s)) { fire.push({ what: "fire", stage: stage as 1 | 2 }); s.fireAt = world.t; }
      s.fire = stage;
    }
  }
  if (!s.low && wellFeet(her) >= LOW_FEET) { water.push({ what: "low" }); s.low = true; }
  const out: GameEvent[] = [];
  const said = (by: string, items: SeenItem[]) => {
    if (items.length) out.push({ t: world.t, type: "SeenOfHer", significance: 2, data: { vessel: her.id, name: her.ship.name, by, items } });
  };
  said("master", [...rigging, ...water]);
  said("first-lieutenant", fire);
  // In the fight, every ten minutes, how she looks: what our deck can see of her, said whether it has changed or not
  // (T81, 11 a). Significance 0: it never stops the game.
  const state = world.convoy?.vessels.find((x) => x.id === her.id)?.state;
  if (us.quarters && her.quarters && !r.beaten && state !== "struck" && state !== "taken") {
    s.reportAt ??= world.t + LOOKS_EVERY_S;
    if (world.t >= s.reportAt - 1e-9) {
      s.reportAt = world.t + LOOKS_EVERY_S;
      out.push(howSheLooks(world, us, her, s));
    }
  } else delete s.reportAt;
  return out;
}

/** Her harm as our deck can see it: sails shot away and split, masts gone, her fire (by guns dismounted), low in the water. */
export interface HarmSeen { away: string[]; split: string[]; masts: string[]; fire: 0 | 1 | 2; low: boolean }

/** What our deck can see of her harm now, read straight from her (the glass study, the-captains-view.md). */
export function herHarm(her: Vessel): HarmSeen {
  const sails = her.cls.sails.map((x) => ({ id: x.id, st: her.ship.sails[x.id] }));
  const log = (her.rulings?.log ?? []) as Ruling[];
  const guns = her.cls.armament?.length ?? 0, share = guns ? (her.rulings?.dismounted.length ?? 0) / guns : 0;
  return {
    away: sails.filter((x) => x.st?.lost).map((x) => x.id),
    split: sails.filter((x) => x.st?.split && !x.st.lost).map((x) => x.id),
    masts: [...new Set(log.filter((x) => x.kind === "mast" && x.away && x.mast).map((x) => x.mast!))],
    fire: share >= 2 / 3 ? 2 : share >= 1 / 3 ? 1 : 0,
    low: wellFeet(her) >= LOW_FEET,
  };
}

/** The first lieutenant's report of how she looks: her sails shot away and split, masts gone, her fire, her trim, men falling. */
function howSheLooks(world: World, us: Vessel, her: Vessel, s: SeenOfHer): GameEvent {
  const r = her.rulings!, { away, split, masts } = herHarm(her);
  const down = (r.killed ?? 0) + (r.wounded ?? 0), close = Math.hypot(her.ship.x - us.ship.x, her.ship.y - us.ship.y) <= MEN_SEEN_RANGE;
  const men = close && down > (s.menSeen ?? 0);
  s.menSeen = down;
  return { t: world.t, type: "HerLooks", significance: 0, data: { vessel: her.id, name: her.ship.name, by: "first-lieutenant", away, split, masts, fire: s.fire, low: s.low, men } };
}
