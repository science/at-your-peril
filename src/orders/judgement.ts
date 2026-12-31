/**
 * The master's judgement of sail: what a competent sailing master would carry for the present
 * wind and point of sail. Used by the officers who notice (docs/design/officers-who-notice.md):
 * to see that the sail set no longer suits, and to propose what should be set instead.
 *
 * The rule:
 * 1. Design for the top of the present Beaufort force. Beaufort's 1806 scale defined each force by
 *    the canvas a man-of-war could just carry, and the spar ratings come from those rules
 *    (test/sailing/rig.test.ts), so this leaves room for the gusts within the force.
 * 2. Of the plans that keep every spar within its rating at that wind, on this point of sail, take
 *    the fastest. If a larger plan is no faster (within SAME_SPEED_KN), take the smaller.
 * 3. Keep within a sea trial's sail terms ("you are to sail it under topsails").
 *
 * He knows his ship from her trials: speeds and strains come from steady runs (`measureSteady`)
 * with their own fixed seed, never the world's dice, worked out ahead of time for each force and
 * point of sail (trials/sail-table.ts). Anything not in the table is measured live, which costs
 * most of a second, and remembered by class, force, point of sail and the plans allowed.
 *
 * Not yet: a rig with spars carried away is judged as if whole; whole presets only, no single
 * sails.
 */
import * as Maths from "../core/maths.ts";
import { norm180, POINT } from "../core/angles.ts";
import { NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { presetArea, presetNames, presetPlan } from "../ship/ship.ts";
import type { ShipClass } from "../ship/types.ts";
import { calmPlan, measurePlan, tabledLadder, tabledPlan } from "../trials/sail-table.ts";
import { BEAUFORT, beaufortForce } from "../weather/beaufort.ts";
import type { Vessel, World } from "./world.ts";
import { ours } from "./world.ts";
import type { KeepLimits, PlanSpeed } from "../crew/speed-keeper.ts";
import { atQuarters, enemiesInSight, enemyInSight } from "./quarters.ts";
import { armedEnemy } from "./enemies.ts";
import { fightingCourses } from "./fighting-sail.ts";
import { sailsInHand } from "../crew/sail-handling.ts";

/** A larger plan must gain more than this to be worth its strain and its handling. */
export const SAME_SPEED_KN = 0.1;

export interface PlanResult {
  preset: string;
  /** Speed through the water at the design wind (kn). */
  speedKn: number;
  /** The busiest spar's stress as a fraction of its rating, at the design wind. */
  maxStress: number;
  /** Nominal canvas (m²), studding sails included: what "larger" means. */
  area: number;
}

export interface SailJudgement {
  /** The plan he would carry. */
  preset: string;
  speedKn: number;
  maxStress: number;
  force: number;
  /** The wind he designs for: the top of the force (kn). */
  designKn: number;
  /** The true wind angle judged (deg, unsigned): the point of sail, to the nearest half point. */
  twa: number;
  /** Every plan considered, smallest first. */
  plans: PlanResult[];
}

/** The top of the present Beaufort force (kn). */
export function designWindKn(windKn: number): number {
  return BEAUFORT[beaufortForce(windKn)]!.maxKn;
}

/**
 * The captain's sail plan as the master's ceiling (T160): each square or studding sail he may set, with the least reef
 * it may carry. The staysails, the spanker and the jibs are his to set or take in by her point of sail, under any plan.
 */
export interface SailCeiling {
  /** The plan as the captain named it, or as it stands once he has narrowed it ("fighting sail"). */
  name: string;
  allowed: Record<string, number>;
  /** The master shortened her to it himself, his question unanswered (T137, Q6): he does not call it the captain's order. */
  own?: true;
}

/** A named plan as a ceiling: what it sets, reefed as it reefs them. */
export function ceilingOf(cls: ShipClass, preset: string, name = preset): SailCeiling {
  const plan = presetPlan(cls, preset), allowed: Record<string, number> = {};
  for (const s of cls.sails) if (plan[s.id]!.set) allowed[s.id] = plan[s.id]!.reef;
  return { name, allowed };
}

/** Whether plan `preset` keeps under the ceiling: no square or studding sail it sets is barred or reefed less. */
export function withinCeiling(cls: ShipClass, preset: string, c: SailCeiling): boolean {
  const plan = presetPlan(cls, preset);
  return cls.sails.every((s) => !plan[s.id]!.set || (s.kind === "fore-aft" && !s.studding) || (c.allowed[s.id] !== undefined && plan[s.id]!.reef >= c.allowed[s.id]!));
}

/** Our captain's ceiling for the master's sail work, while he keeps the sails under a plan the captain named (T160). */
export function sailCeiling(world: World, v: Vessel = ours(world)): SailCeiling | null {
  return v === ours(world) ? world.officers.carrying?.ceiling ?? null : null;
}

/**
 * Whether the captain's plan holds her to less than she would carry (T160): its name, and the plan the master would
 * carry were it not for it; null with no plan named, or when what she would carry is within it. "She has the heels of
 * us" is then said of the plan, not of all she'll bear.
 */
export function heldByPlan(world: World): { held: string; carry: string; own?: true } | null {
  const c = sailCeiling(world);
  if (!c) return null;
  const carry = recommendSail(world, { free: true }).preset;
  return withinCeiling(ours(world).cls, carry, c) ? null : { held: c.name, carry, ...(c.own ? { own: true as const } : {}) };
}

/**
 * Whether plan `preset` is within plan `terms`: every sail it sets is set in `terms`, reefed at
 * least as deep.
 */
export function presetWithin(cls: ShipClass, preset: string, terms: string): boolean {
  const p = presetPlan(cls, preset), t = presetPlan(cls, terms);
  return cls.sails.every((s) => !p[s.id]!.set || (t[s.id]!.set && p[s.id]!.reef >= t[s.id]!.reef));
}

const HALF_POINT = POINT / 2;
const toHalfPoint = (deg: number) => Math.min(180, Math.round(deg / HALF_POINT) * HALF_POINT);

/** The point of sail judged: the nearest half point, or close-hauled for any course inside half a point of it. */
export function pointOfSail(twa: number, closeHauledTwa: number | undefined): number {
  const a = Math.abs(norm180(twa));
  if (closeHauledTwa !== undefined && a < closeHauledTwa + HALF_POINT) return toHalfPoint(closeHauledTwa);
  return toHalfPoint(a);
}

/** What has been judged, by class (the object, not its name: a class altered under the same name is judged for itself). */
const memo = new WeakMap<ShipClass, Map<string, SailJudgement>>();
export function judgeSail(
  cls: ShipClass,
  opts: { windKn: number; twa: number; closeHauledTwa?: number; allowed?: string[] },
): SailJudgement {
  const force = beaufortForce(opts.windKn);
  const designKn = designWindKn(opts.windKn);
  const twa = pointOfSail(opts.twa, opts.closeHauledTwa);
  const allowed = opts.allowed ?? presetNames(cls);
  const key = `${force}|${twa}|${allowed.join(",")}`;
  let judged = memo.get(cls);
  if (!judged) memo.set(cls, (judged = new Map()));
  const known = judged.get(key);
  if (known) return known;

  const plans = allowed
    .map((preset): PlanResult => {
      const [speedKn, maxStress] = (force === 0 ? calmPlan(cls, preset, twa) : tabledPlan(cls, preset, force, twa)) ?? measurePlan(cls, preset, twa, designKn);
      return { preset, speedKn, maxStress, area: presetArea(cls, preset) };
    })
    .sort((a, b) => a.area - b.area);
  const rated = plans.filter((p) => p.maxStress <= 1);
  let chosen: PlanResult;
  if (rated.length) {
    const best = Math.max(...rated.map((p) => p.speedKn));
    chosen = rated.find((p) => p.speedKn >= best - SAME_SPEED_KN)!;
  } else {
    chosen = plans.reduce((a, b) => (b.maxStress < a.maxStress ? b : a));
  }
  const j: SailJudgement = { preset: chosen.preset, speedKn: chosen.speedKn, maxStress: chosen.maxStress, force, designKn, twa, plans };
  judged.set(key, j);
  return j;
}

/** The judgement again, for a master who will strain no spar past `most` of its rating: the fastest plan within it, else the easiest on her (T229). */
export function withinStress(j: SailJudgement, most: number): SailJudgement {
  if (j.maxStress <= most) return j;
  const fit = j.plans.filter((p) => p.maxStress <= most), best = Math.max(...fit.map((p) => p.speedKn));
  const p = fit.find((x) => x.speedKn >= best - SAME_SPEED_KN) ?? j.plans.reduce((a, b) => (b.maxStress < a.maxStress ? b : a));
  return { ...j, preset: p.preset, speedKn: p.speedKn, maxStress: p.maxStress };
}

/**
 * A sea trial's sail terms, if it names a sail plan: the master keeps within it. A boarding names
 * only the sail the master's own run begins under (alongside-by-hand.md, A4): laying a vessel
 * aboard he chooses the sail himself, and so may the captain.
 */
export function sailTerms(world: World): string | null {
  const ex = world.exercise;
  return ex && ex.kind !== "board" && ex.parSail !== "plain sail" ? ex.parSail : null;
}

/** The course being steered, as a true wind angle (+ = wind on the starboard side), from the mean wind. */
export function steeredTwa(world: World): number {
  const helm = ours(world).crew.helm.order;
  if (helm.kind === "wind") return helm.twa;
  const heading = helm.kind === "course" ? helm.heading : ours(world).ship.heading;
  return norm180(world.wind.meanDir + world.wind.veer - heading);
}

/**
 * Keeping station (docs/design/keeping-station.md, section 4): the most sail the master will set
 * to hold a speed (what he judges she can carry), the least (close-reefed topsails), and the wind
 * now and at the top of its force, for the canvas he may shiver.
 */
/**
 * The most a ship's captain lets her carry while she keeps station (the-opposing-captain.md): her
 * ladder read by the Beaufort scale until her class has a master's table (gunnery.md, D7).
 */
function captainCeiling(v: Vessel, windKn: number): string {
  const ladder = v.cls.sailLadder;
  const plan = windKn <= 10 ? "all plain sail" : windKn <= 16 ? "plain sail" : windKn <= 21 ? "reefed topsails and topgallants" : windKn <= 27 ? "reefed topsails" : "double-reefed topsails";
  return ladder.includes(plan) ? plan : ladder[0]!;
}

/** A sail a slack ship does not show (T120): a topgallant, a royal or a studding sail. */
export function showySail(cls: ShipClass, id: string): boolean {
  const s = cls.sails.find((x) => x.id === id);
  return !!s && (!!s.studding || /topgallant|royal/.test(s.id));
}

/**
 * Whether the master may carry this plan of his own judgement: any, unless our ship is slack (T120), when none that
 * shows a topgallant, royal or studding sail. The slack ship is a ceiling on his sail work, as fighting sail is a floor
 * (T127, the agent's UAT: keeping pace with a merchant he made all sail, and the disguise ended unsaid).
 */
export function slackAllows(v: Vessel, preset: string): boolean {
  if (!v.disguise?.slack) return true;
  return !(v.cls.presets[preset] ?? []).some((e) => showySail(v.cls, e.sail));
}

export function stationLimits(world: World, v: Vessel = ours(world), course?: number, on?: Vessel): KeepLimits {
  const meanKn = toKnots(world.wind.meanSpeed);
  const ceiling = v === ours(world) ? recommendSail(world).preset : v.officer?.kind === "captain" ? captainCeiling(v, meanKn) : "all plain sail";
  // Keeping station on an armed enemy in action (T80), never less than fighting sail, nor slower than she needs to steer and
  // turn. On a merchant or a prize he keeps her pace, lying to if she does.
  const fighting = on && inAction(world, v) && armedEnemy(world, v, on) ? fightingFloor(v.cls, ceiling) : null;
  // Whether she is an armed enemy to him, or either is the ship the other's captain fights (in the sham fight the two are of
  // one nation, and she is no enemy by her colours until the guns are laid on her).
  const fights = (a: Vessel, b: Vessel) => a.officer?.kind === "captain" && a.officer.enemy === b.id && [a, b].every((x) => !x.prize && !x.rulings?.beaten);
  // Our own master alone heaves to for a slow vessel (T177): the merchants gathering on the brig, and the French captains,
  // keep station by the same keeper, and their convoy sailed otherwise by it.
  const foe = !!on && (armedEnemy(world, v, on) || fights(v, on) || fights(on, v));
  // The captain's plan, while it stands (T160): his table holds only plans under it, and the least sail is no more than it.
  const captains = sailCeiling(world, v);
  const least = fighting ?? (v.cls.sailLadder.includes("close-reefed topsails") ? "close-reefed topsails" : v.cls.sailLadder[v.cls.sailLadder.length - 3] ?? ceiling);
  const floor = captains && !withinCeiling(v.cls, least, captains) ? ceiling : least;
  // Fighting sail kept (T147, fault 2; the coordinator's default): her courses hauled up in action, he keeps pace by the
  // topsails and spills them, and sets no course, topgallant or studding sail to do it.
  const kept = fighting !== null && coursesUp(v);
  const keep = (p: string) => (!kept || fightingPlan(v.cls, p)) && (!captains || withinCeiling(v.cls, p, captains));
  const plans = v === ours(world) ? planSpeeds(world, floor, course, kept || captains ? keep : undefined) : null;
  const most = plans?.length ? Math.max(...plans.map((p) => p.speedKn)) : Infinity;
  return { ceiling: kept ? fighting : ceiling, floor, windKn: meanKn, topKn: designWindKn(meanKn), ...(plans ? { plans } : {}), ...(fighting ? { leastKn: Math.min(ACTION_WAY_KN, most) } : {}), ...(on && !foe && v === ours(world) && !enemyNear(world, v) ? { letsDraw: true as const } : {}), ...(v === ours(world) && world.officers.unsure?.sounding !== undefined && v.sailOrder?.id === world.officers.unsure.sounding ? { neverMore: true as const } : {}) };
}

/** An armed enemy in sight within this (m), he keeps way on the ship: she would be in gunshot in the time it takes to get it on again. ESTIMATE. */
const ENEMY_NEAR = NAUTICAL_MILE;
const enemyNear = (world: World, v: Vessel): boolean =>
  enemiesInSight(world, v).some((o) => armedEnemy(world, v, o) && Maths.hypot(o.ship.x - v.ship.x, o.ship.y - v.ship.y) < ENEMY_NEAR);

/**
 * Fighting sail (T80; the-opposing-captain.md, "Its sail"): topsails, jib and spanker, the courses hauled up. The
 * least the master carries keeping station on an enemy in action, for she must steer and turn under fire; no more
 * than the ceiling, if the wind will not let her carry it.
 */
export const FIGHTING_SAIL = "topsails";
/** The least way (kn) he keeps in action, keeping station (T80; ESTIMATE: a ship answers her helm and comes round at it). */
export const ACTION_WAY_KN = 3;

/** Her courses (fightingCourses) all hauled up or in hand to be: none set nor being set. A vessel with none, false. */
function coursesUp(v: Vessel): boolean {
  const courses = fightingCourses(v.cls);
  if (!courses.length) return false;
  const meant = sailsInHand(v.crew.sails, v.ship, v.cls);
  return courses.every((id) => meant[id]?.stage !== "set");
}

/** A plan that keeps fighting sail: no course, topgallant, royal or studding sail set. */
function fightingPlan(cls: ShipClass, preset: string): boolean {
  return !(cls.presets[preset] ?? []).some((e) => /course|topgallant|royal/.test(e.sail) || !!cls.sails.find((x) => x.id === e.sail)?.studding);
}

function fightingFloor(cls: ShipClass, ceiling: string): string | null {
  if (!presetNames(cls).includes(FIGHTING_SAIL)) return null;
  return presetArea(cls, FIGHTING_SAIL) <= presetArea(cls, ceiling) ? FIGHTING_SAIL : ceiling;
}

/** Our ship in action (T80): at quarters, an enemy in sight. */
export function inAction(world: World, v: Vessel): boolean {
  return v === ours(world) && atQuarters(world, v) && enemyInSight(world, v);
}

/**
 * The master's table read for the present wind and the course steered (alongside-by-hand.md, A1):
 * every plan he may carry (no spar past its rating at the top of the force, within a trial's sail
 * terms, and no less than `floor`) with the speed it gives her now. The table holds each plan's
 * speed at the top of each force; the present wind lies between the tops of two forces, and her
 * speed is taken in proportion between them (within a tenth of a knot of a steady trial). Null
 * when the class has no table, or it is stale: then he feels his way along the ladder.
 *
 * With each plan goes its ladder of spilled sails (the-con.md, K2), where the table has one: the
 * ladder made at the top of the nearer force, its speeds scaled by what the plan gives in the
 * present wind. Where a plan has ladders, its speed is taken from their first steps (every sail
 * drawing), not from the table of plans: a ladder's trial is sailed with a helmsman at the wheel
 * until her speed has stopped changing, while the table of plans holds her head by force for five
 * minutes from six knots, which in light airs is not long enough for her to slow down (in force 1
 * and 2 it reads a knot or more high for the frigate). The table of plans still judges what she
 * can carry.
 */
export function planSpeeds(world: World, floor: string, course?: number, keep: (preset: string) => boolean = () => true): PlanSpeed[] | null {
  const { cls, crew } = ours(world);
  const terms = sailTerms(world);
  const least = presetArea(cls, floor);
  // With `course` (deg), the table is read for that course in place of the one steered: laying a vessel aboard he
  // judges his sail for her course, which he will range up on, whatever he steers for the moment to reach her.
  const twa = course === undefined ? steeredTwa(world) : norm180(world.wind.meanDir + world.wind.veer - course);
  const spare = spareWounded(ours(world), toKnots(world.wind.meanSpeed), twa);
  return tabledPlans(cls, toKnots(world.wind.meanSpeed), pointOfSail(twa, crew.weatherliness.closeHauledTwa),
    (preset) => presetArea(cls, preset) >= least && (!terms || presetWithin(cls, preset, terms)) && (!spare || spare(preset)) && slackAllows(ours(world), preset) && keep(preset));
}

/**
 * The table read for a wind (kn) and a point of sail (deg, a whole number of half points, as
 * `pointOfSail` gives it): of the plans `allowed`, each she can carry, with its speed and its
 * ladder of spilled sails. Null when the class has no current table.
 */
export function tabledPlans(cls: ShipClass, windKn: number, twa: number, allowed: (preset: string) => boolean = () => true): PlanSpeed[] | null {
  const force = beaufortForce(windKn);
  const top = BEAUFORT[force]!.maxKn, below = force > 0 ? BEAUFORT[force - 1]!.maxKn : 0;
  const share = top > below ? Math.max(0, Math.min(1, (windKn - below) / (top - below))) : 1;
  const out: PlanSpeed[] = [];
  for (const preset of presetNames(cls)) {
    if (!allowed(preset)) continue;
    const at = tabledPlan(cls, preset, force, twa);
    if (!at) return null;
    if (at[1] > 1) continue; // more than she can carry at the top of this force
    const under = force > 1 ? tabledPlan(cls, preset, force - 1, twa)?.[0] : 0;
    if (under === undefined) return null;
    // Where the plan has ladders, their first steps (every sail drawing) are its speed: see above.
    const here = tabledLadder(cls, preset, force, twa), lower = force > 1 ? tabledLadder(cls, preset, force - 1, twa) : null;
    const topKn = here?.[0]!.speedKn ?? at[0], underKn = force > 1 ? lower?.[0]!.speedKn ?? under : 0;
    const speedKn = underKn + (topKn - underKn) * share;
    const ladder = (share < 0.5 ? lower : null) ?? here ?? lower;
    const scale = ladder && ladder[0]!.speedKn > 0 ? speedKn / ladder[0]!.speedKn : 1;
    out.push({ preset, speedKn, ...(ladder ? { states: ladder.map((s) => ({ trim: s.trim, speedKn: s.speedKn * scale, helm: s.helm })) } : {}) });
  }
  return out.length ? out : null;
}

/**
 * The most a plan may strain her busiest spar, as a share of its limit at the top of the force, while a mast is wounded
 * and not yet fished (T97): "she'll stand if we spare her".
 */
export const SPARED_STRAIN = 0.5;

/**
 * The plans a wounded mast allows (T28; by its load, T97): with a mast wounded and not yet fished ("she wants fishing
 * before she carries much sail"), no plan whose busiest spar would bear more than SPARED_STRAIN of its limit at the top
 * of the force, on the point of sail `twa` (deg). In light airs that is every plan; in a breeze, less than a sound ship
 * carries. The table's strain is of her busiest spar, not of the wounded mast alone, so it errs on the side of the mast
 * (ESTIMATE). For a class with no current table, nothing above the wounded mast's topsail and no studding sail from it,
 * as before. Null when every mast is sound.
 */
export function spareWounded(v: Vessel, windKn: number, twa: number): ((preset: string) => boolean) | null {
  const { cls, ship } = v;
  const fished = v.repairs?.fished ?? [];
  const masts = new Set(Object.keys(ship.wounded ?? {}).filter((id) => !fished.includes(id)).map((id) => cls.sections.find((x) => x.id === id)?.mast).filter(Boolean));
  if (!masts.size) return null;
  const force = beaufortForce(windKn), point = pointOfSail(twa, v.crew.weatherliness.closeHauledTwa);
  const heavy = cls.sails.filter((s) => masts.has(s.mast) && (s.studding || (cls.sections.find((x) => x.id === s.section)?.level ?? 0) >= 2));
  return (preset) => {
    const at = tabledPlan(cls, preset, force, point);
    if (at) return at[1] <= SPARED_STRAIN;
    const plan = presetPlan(cls, preset);
    return !heavy.some((s) => plan[s.id]?.set);
  };
}

/** What the master would carry now, from the mean wind (not each gust) and the course steered. */
export function recommendSail(world: World, o: { free?: boolean } = {}): SailJudgement {
  const terms = sailTerms(world), spare = spareWounded(ours(world), toKnots(world.wind.meanSpeed), steeredTwa(world));
  const me = ours(world), slack = !!me.disguise?.slack;
  // Under the captain's plan (T160), within it; `free`, what she could carry were it not for it (his advice of more sail).
  const ceiling = o.free ? null : sailCeiling(world);
  const names = presetNames(me.cls).filter((p) => (!terms || presetWithin(me.cls, p, terms)) && (!spare || spare(p)) && slackAllows(me, p) && (!ceiling || withinCeiling(me.cls, p, ceiling)));
  const allowed = terms || spare || slack || ceiling ? names : undefined;
  return judgeSail(ours(world).cls, {
    windKn: toKnots(world.wind.meanSpeed),
    twa: steeredTwa(world),
    closeHauledTwa: ours(world).crew.weatherliness.closeHauledTwa,
    ...(allowed ? { allowed } : {}),
  });
}
