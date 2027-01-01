/**
 * Real damage, step 5 (real-damage.md, "Her damage, as seen from our deck"): with no umpire, our officers
 * tell the captain only what they can see of another vessel's harm. Every few seconds they look at her: a
 * sail or a mast shot away since they last looked (the master), her guns dismounted past a third and two
 * thirds of them, her fire slackening (the first lieutenant), the water in her past the point where she lies
 * low and sluggish (the master). Never her casualties. She must be in sight from our deck and near enough
 * to make out (`DETAIL_RANGE`); what was not seen is told when she is.
 *
 * With nerve on (--nerve; the-ships-company-plan.md, K4) the first lieutenant marks her people too, near enough for a
 * glass to show men on her deck (HOLES_SEEN_RANGE): leaving her guns when a group of hers breaks, her deck emptying when
 * most of them have gone below (the share at which a captain of ordinary resolve strikes, strike.ts).
 */
import * as Maths from "../core/maths.ts";
import { gunsWait } from "./boarding.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { clarity, vesselTarget } from "./clarity.ts";
import type { Ruling } from "./rulings.ts";
import { wellFeet } from "./water.ts";
import { brokenShare } from "./nerve.ts";
import { captainOf } from "./captain.ts";
import { MOST_BROKEN } from "./strike.ts";
import { GRADES, mastGrade, mastTold, type MastGrade } from "./damage.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";
import { canMakeOut } from "./stages.ts";
import { spokenName } from "./known.ts";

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
  /** When he last said she shows no harm (T171): not said again till a gun has been fired between us, or she is harmed. */
  unhurtAt?: number;
  /** He has told harm in her: out where it cannot be made out, she is not said to show none (mission-1-newcomer.md). */
  hurt?: true;
  /** Her people as told (K4): 1 leaving her guns, 2 her deck emptying. */
  people?: 1 | 2;
  /** Her captain told carried below (T139 part 4). */
  captain?: true;
}

/** In the fight the first lieutenant says how she looks this often (s; T81, 11 a: "the fight is blind"). */
export const LOOKS_EVERY_S = 600;
/** Men seen falling on her deck within this (m). ESTIMATE. */
export const MEN_SEEN_RANGE = 2 * 185.2;

/** Her fire told slackening by one officer is not told again by another within this (s; T81, 7: twice in a minute). */
export const FIRE_TOLD_S = 300;

/** Whether her fire has been told slackening lately, by either officer. */
export function fireToldLately(world: World, s: SeenOfHer | undefined): boolean {
  return s?.fireAt !== undefined && world.t - s.fireAt < FIRE_TOLD_S;
}

export type SeenItem = { what: "sail"; sail: string } | { what: "mast"; mast: string } | { what: "fire"; stage: 1 | 2 } | { what: "low" }
  | { what: "people"; stage: 1 | 2 } | { what: "captain" };

/** How her people stand, as a glass shows them (K4): 0 at their quarters, 1 some leaving the guns, 2 most gone below. */
export function peopleStage(world: World, her: Vessel): 0 | 1 | 2 {
  if (!world.nerve || !her.nerve) return 0;
  if (brokenShare(her) >= MOST_BROKEN) return 2;
  return Object.values(her.nerve.groups).some((g) => g.state === "breaking" || g.state === "broken") ? 1 : 0;
}

/**
 * Her courses afire (T125, the coordinator's Q7: the officers tell what our people see). A course burning aloft is told
 * once, by the officer of the watch, when our people can make out her sails (`canMakeOut` at "rig", from the deck or the
 * masthead), in any damage: "The Vigilante's fore course is afire, sir!" Then, if it is seen, its coming down on her
 * deck and its going out. `burning` is this step's fire events of every ship (fire.ts `stepFires`).
 */
export function watchHerFires(world: World, burning: GameEvent[]): GameEvent[] {
  const us = ours(world), told = (world.herFires ??= {}), out: GameEvent[] = [];
  const sees = (v: Vessel) => canMakeOut(world, us, "deck", v, "rig") || canMakeOut(world, us, "masthead", v, "rig");
  const say = (v: Vessel, sail: string, how: "afire" | "deck" | "out") => {
    told[`${v.id}:${sail}`] = how;
    const name = v.cls.sails.find((s) => s.id === sail)?.name ?? sail;
    out.push({ t: world.t, type: "HerFire", significance: how === "out" ? 1 : 2, data: { vessel: v.id, name: spokenName(world, v.id) ?? v.ship.name, sail: name, how } });
  };
  for (const v of world.ships) {
    if (v === us || v.cls.boat) continue;
    for (const f of v.fires ?? []) if (f.aloft && !told[`${v.id}:${f.aloft}`] && sees(v)) say(v, f.aloft, "afire");
  }
  for (const e of burning) {
    const v = world.ships.find((x) => x.id === e.data?.ship), sail = e.data?.sail as string | undefined;
    if (!v || v === us || !sail) continue;
    const was = told[`${v.id}:${sail}`];
    if (was !== "afire" && was !== "deck") continue;
    if (e.type === "FireSpreading" && e.data?.aloft && was === "afire" && sees(v)) say(v, sail, "deck");
    else if (e.type === "FireOut" && sees(v)) say(v, sail, "out");
  }
  return out;
}

/** Whether she is near enough, and clear enough, for our officers to make out her harm. */
function makesOut(world: World, us: Vessel, her: Vessel): boolean {
  const d = Maths.hypot(her.ship.x - us.ship.x, her.ship.y - us.ship.y);
  return d <= DETAIL_RANGE && clarity(world, us, "deck", vesselTarget(her)) > 0;
}

/** One look at `her` from our deck: the events for what is newly seen (real damage only). */
export function lookAtHer(world: World, her: Vessel): GameEvent[] {
  const us = ours(world), r = her.rulings;
  // While her people are fought hand to hand nobody looks her over for shot holes: the fight on deck has its own words (boarding.ts).
  if (world.damage !== "real" || her === us || her.cls.boat || !r || gunsWait(world) || (world.handToHand?.open && world.handToHand.ended)) return [];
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
  const d = Maths.hypot(her.ship.x - us.ship.x, her.ship.y - us.ship.y), people = d <= HOLES_SEEN_RANGE ? peopleStage(world, her) : 0;
  if (people > (s.people ?? 0)) { fire.push({ what: "people", stage: people as 1 | 2 }); s.people = people as 1 | 2; }
  // Her captain carried below, as a glass shows her quarterdeck (T139 part 4).
  if (d <= HOLES_SEEN_RANGE && captainOf(her)?.down && !s.captain) { fire.push({ what: "captain" }); s.captain = true; }
  const out: GameEvent[] = [];
  const said = (by: string, items: SeenItem[]) => {
    if (items.length) out.push({ t: world.t, type: "SeenOfHer", significance: 2, data: { vessel: her.id, name: spokenName(world, her.id) ?? her.ship.name, by, items } });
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
      const looks = howSheLooks(world, us, her, s), at = s.unhurtAt;
      if (!unhurt(looks)) { delete s.unhurtAt; s.hurt = true; }
      else if (at === undefined || Math.max(us.guns?.lastFired ?? -Infinity, her.guns?.lastFired ?? -Infinity) >= at) s.unhurtAt = world.t;
      // Unhurt still, and no gun fired either way since he said so: she is out of the fight, and he does not say it again
      // (the lugger run to windward, T171: every ten minutes for two hours).
      if (!unhurt(looks) || s.unhurtAt === world.t) out.push(unhurt(looks) && s.hurt ? { ...looks, data: { ...looks.data, far: true } } : looks);
    }
  } else delete s.reportAt;
  return out;
}

/**
 * Her harm as our deck can see it: sails shot away and split, masts gone, her fire (by guns dismounted), low in the
 * water; and within HOLES_SEEN_RANGE what a glass shows besides: shot in her side (1 some, 2 again and again), holes in
 * her canvas (1 some, 2 full of them), masts struck and standing, her rigging cut about.
 */
export interface HarmSeen {
  away: string[]; split: string[]; masts: string[]; fire: 0 | 1 | 2; low: boolean;
  hulled?: 1 | 2; holed?: 1 | 2; wounded?: MastSeen[]; rigging?: true;
  /** Her side scored where balls glanced off, and none in her (T163). */
  scored?: true;
}
/** A mast standing that a glass shows struck, and how badly (T105's grades; struck by hand with no measure, "wounded"). */
export interface MastSeen { mast: string; grade: MastGrade }

/**
 * Within this a glass shows the shot holes in her side and her canvas and a mast struck (m; the review of the user's
 * fight, item 2: "the glass shows at two or three cables"). ESTIMATE.
 */
export const HOLES_SEEN_RANGE = 3 * CABLE;
/** Within this a glass held on her shows shot holes in her side, and the scars where balls glanced off (m; T163). ESTIMATE. */
export const HOLES_GLASS_RANGE = 6 * CABLE;
/**
 * How far off holes in her side are made out (T163): by the glass, or by eye. The one rule for the harm the glass study
 * and the officers tell (`herHarm`) and the holes the captain's view draws (captain-frame.ts).
 */
export function holesSeenWithin(glass: boolean): number {
  return glass ? HOLES_GLASS_RANGE : HOLES_SEEN_RANGE;
}
/** Balls in her side, and holes in her canvas, from which they are "again and again" and "full of holes"; cuts in her rigging to be "cut about". ESTIMATES. */
export const HULLED_OFTEN = 4, HOLED_OFTEN = 4, RIGGING_CUT = 3;

/** What our deck can see of her harm now, `range` off (m), read straight from her: by eye, or by the glass (the study, the-captains-view.md). */
export function herHarm(her: Vessel, range = Infinity, glass = false): HarmSeen {
  const sails = her.cls.sails.map((x) => ({ id: x.id, st: her.ship.sails[x.id] }));
  const log = (her.rulings?.log ?? []) as Ruling[];
  const guns = her.cls.armament?.length ?? 0, share = guns ? (her.rulings?.dismounted.length ?? 0) / guns : 0;
  const masts = [...new Set(log.filter((x) => x.kind === "mast" && x.away && x.mast).map((x) => x.mast!))];
  const seen: HarmSeen = {
    away: sails.filter((x) => x.st?.lost).map((x) => x.id),
    split: sails.filter((x) => x.st?.split && !x.st.lost).map((x) => x.id),
    masts,
    fire: share >= 2 / 3 ? 2 : share >= 1 / 3 ? 1 : 0,
    low: wellFeet(her) >= LOW_FEET,
  };
  if (range > holesSeenWithin(glass)) return seen;
  // A glancing ball leaves no hole to be seen: a scar on her side, told only while no ball is in her (T163).
  const hull = log.filter((x) => x.kind === "through" || x.kind === "lodged").length;
  if (!hull && log.some((x) => x.kind === "glanced")) seen.scored = true;
  const canvas = log.filter((x) => x.kind === "sail" && !x.away).length;
  // A mast struck as the carpenter would tell it of ours (T105, the coordinator): 5% of its strength or a worse grade,
  // and never grape or canister, whose bite in a spar is no more than a graze through a glass. The worst it came to.
  const wounded: MastSeen[] = [];
  for (const x of log) {
    if (x.kind !== "mast" || x.away || !x.mast || masts.includes(x.mast) || x.small || !mastTold(x)) continue;
    const grade = x.left === undefined ? "wounded" : mastGrade(x.left), had = wounded.find((m) => m.mast === x.mast);
    if (!had) wounded.push({ mast: x.mast, grade });
    else if (GRADES.indexOf(grade) > GRADES.indexOf(had.grade)) had.grade = grade;
  }
  if (hull) seen.hulled = hull >= HULLED_OFTEN ? 2 : 1;
  if (canvas) seen.holed = canvas >= HOLED_OFTEN ? 2 : 1;
  if (wounded.length) seen.wounded = wounded;
  if (log.filter((x) => x.kind === "rigging").length >= RIGGING_CUT) seen.rigging = true;
  return seen;
}

/** Whether a look of hers shows no harm at all. */
const unhurt = (e: GameEvent): boolean => Object.entries(e.data ?? {}).every(([k, x]) => ["vessel", "name", "by"].includes(k) || !x || (Array.isArray(x) && !x.length));

/** The first lieutenant's report of how she looks: her sails shot away and split, masts gone, her fire, her trim, men falling. */
function howSheLooks(world: World, us: Vessel, her: Vessel, s: SeenOfHer): GameEvent {
  const d = Maths.hypot(her.ship.x - us.ship.x, her.ship.y - us.ship.y), r = her.rulings!;
  const { away, split, masts, hulled, holed, wounded, rigging, scored } = herHarm(her, d);
  const down = (r.killed ?? 0) + (r.wounded ?? 0), close = d <= MEN_SEEN_RANGE;
  const men = close && down > (s.menSeen ?? 0);
  s.menSeen = down;
  return { t: world.t, type: "HerLooks", significance: 0, data: { vessel: her.id, name: spokenName(world, her.id) ?? her.ship.name, by: "first-lieutenant", away, split, masts, fire: s.fire, low: s.low, men, ...(hulled ? { hulled } : {}), ...(holed ? { holed } : {}), ...(wounded ? { wounded } : {}), ...(rigging ? { rigging } : {}), ...(scored ? { scored } : {}) } };
}
