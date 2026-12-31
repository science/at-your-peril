/**
 * Working the great guns (docs/design/gunnery.md, models 1 and 3; D2), in the words of command
 * Falconer gives: "cast loose your guns", "run out your guns", "house" and "secure your guns".
 *
 * - **Each gun is secured, cast loose or run out.** An order says what the captain wants of a side's
 *   guns (or both sides'), and each gun's crew works toward it a stage at a time: cast loose, then run
 *   out; or run in and secure. Every gun of a side works at once. The times are ESTIMATES for an
 *   average crew, shortened by training: no period source times them.
 * - **Cleared for action first.** Casting loose and running out need the ship cleared for action
 *   (quarters.md: "when gunnery comes, casting loose the guns will need it too"). Clearing for action
 *   casts every gun loose and draws its stale charge (`clearGuns`, every-order-understood.md O2), so
 *   "run out" then only trices up the ports and hauls the loaded guns out: seconds, longer uphill as
 *   she heels. Beating the retreat secures them.
 * - **Ports awash.** A port whose sill goes under at the bottom of her roll on its side cannot be
 *   opened, and a gun run out through one is run in and the port shut. The captain is told once, when
 *   it begins, and the gun runs out again of its own accord when its port is clear.
 *
 * - **Loaded before it is run out (D3).** "Run out your guns" loads each empty gun first; "load with
 *   grape" loads them without running out. A gun is loaded with the shot last ordered for it (round
 *   shot until told), and one already loaded keeps its charge until it is next loaded. Guns are housed
 *   loaded, as the period kept them, and a charge left in a gun at sea is stale (`Charge.fresh`).
 * - **One crew serves a pair of guns** (model 1), so it loads one at a time, turn about, and a ship
 *   loading both broadsides loads each at half the rate. Casting loose, running out and securing need
 *   fewer hands, and both guns of a pair are worked together.
 * - **The pace** is the gun drill's (`src/crew/gun-drill.ts`): the crew's skill at the guns, the kind
 *   of gun, and the men at the gun (`GunsState.men`, set by the umpires in D8). With fewer than half
 *   its crew a pair cannot be worked at all.
 * - **The powder.** Every armed ship holds filled powder for `MAGAZINE_ROUNDS` (80) rounds of each gun
 *   aboard, and shot of every kind enough for as many: the shot is not counted, the powder is (the
 *   user's rule, 2026-12-11). An exercise's allowance (`issuePowder`, the Port Admiral's limit) takes
 *   the magazine's place. Every gun loaded takes a cartridge, blank or filled as issued. The gunner
 *   reports when a quarter is left and when it is gone; then guns ordered out are run out empty.
 *
 * Laying and firing are `firing.ts` (D4): a gun fired recoils in, empty, and is loaded and run out
 * again by the machinery here while it is still wanted out.
 *
 * The guns belong to a ship (people-aboard.md, M2): every order takes the ship last, and with none it
 * means ours, as `issueOrder` does. `stepGuns` works one ship's guns; the world step works every ship's.
 */
import * as Maths from "../core/maths.ts";
import type { YawFire } from "./yaw-fire.ts";
import type { GunReports } from "./gun-reports.ts";
import { CAST_LOOSE_S, LOAD_S, PORTS_S, POINT_S, RUN_IN_S, RUN_OUT_S, RUN_OUT_UPHILL_S, SECURE_S, crewPace, drillPace, gunnerySkill } from "../crew/gun-drill.ts";
import type { Aim } from "../crew/laying.ts";
import type { Fall } from "./shot.ts";
import type { Shot } from "./firing.ts";
import { billFor, type QuarterBill } from "../crew/quarter-bill.ts";
import { nerveSkill, nerveWork } from "../crew/company.ts";
import { roomToWork } from "./soldiers.ts";
import { rollAt } from "../sailing/roll.ts";
import { maskedByWreck } from "./wreck.ts";
import { stepChasers, type ChasePort } from "./chasers.ts";
import { GUN_KINDS, portSillAt, type GunSide, type GunSpec, type ShotKind } from "../ship/guns.ts";
import type { ShipClass } from "../ship/types.ts";
import { atQuarters, clearedForAction, clearingLeft } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { envOf, ours, seedFor, type Vessel, type World } from "./world.ts";
import { Rng } from "../core/rng.ts";
import { TIRED_LOADING } from "./sweeps.ts";
import { gapBetween } from "./solids.ts";
import { nationOf } from "./colours.ts";

export { CAST_LOOSE_S, LOAD_S, RUN_IN_S, RUN_OUT_S, SECURE_S } from "../crew/gun-drill.ts";

export type GunStage = "secured" | "cast-loose" | "run-out";

/**
 * What a gun is loaded with: the shot, whether the cartridge is blank (exercise powder), and whether
 * its powder is fresh. A charge kept in the gun at sea goes stale, the sea air damping it
 * (every-order-understood.md, section 3); one loaded in the game is fresh.
 */
export interface Charge {
  shot: ShotKind;
  blank: boolean;
  fresh: boolean;
}

export interface GunState {
  /**
   * Her gun captain's own pace, against the crew's (ragged fire, gunnery.md Decided here): within a tenth either
   * way, drawn when the gun is first worked and kept. Absent until then.
   */
  hand?: number;
  stage: GunStage;
  /** What the captain wants of it. */
  want: GunStage;
  /** Wanted loaded: it is loaded before it is run out. */
  load: boolean;
  /** The shot it is to be loaded with next. */
  shot: ShotKind;
  /** What it holds, or null if it is empty. */
  loaded: Charge | null;
  /** The stage its crew is working toward now (or the charge they are loading), and when they will have it. */
  busy: { to: GunStage; until: number; load?: Charge; runIn?: true } | null;
  /** Run out loaded: when it will be primed and pointed, ready to fire (D4; absent: ready). */
  readyAt?: number;
  /** Its captain's estimate of the range and line to what it fires at (fall-of-shot.md, F2). */
  estimate?: Estimate;
  /** Its port is triced up (it has been run out and not since housed or run in for the sea). */
  portOpen?: boolean;
  /** It has been fired since she was cleared for action. */
  fired?: boolean;
  /** Ruled dismounted by the umpire (rulings.ts, D8): it is not worked or fired again until the rulings are lifted. */
  dismounted?: boolean;
  /** Hove over the side to lighten her (lighten.ts): dismounted for good, the rulings lifted or not. */
  overboard?: boolean;
  /** Shifted to a chase port: it stands there, bearing ahead or astern (chasers.md). */
  chase?: ChasePort;
  /** Being shifted to a chase port, or back to its broadside port (`to` null), until then (s). */
  shifting?: { to: ChasePort | null; until: number };
}

/**
 * A gun captain's estimate (fall-of-shot.md, F2, F3): his error in the range, as a share of the true
 * range, which stays with him as she closes or opens; how far he lays off her bearing (deg, + to the
 * right as he looks); and when he last fired at her.
 */
export interface Estimate {
  target: string;
  error: number;
  line: number;
  t: number;
  /** Falls he has corrected from (F3). */
  seen: number;
}

/** Rounds of filled powder a ship holds for each gun aboard; shot of every kind for as many, uncounted (the user's rule, 2026-12-11). */
export const MAGAZINE_ROUNDS = 80;

/** Her powder, in cartridges (one a round): her own magazine, or an exercise's allowance in its place. */
export interface Powder {
  blank: boolean;
  issued: number;
  left: number;
  /** What the gunner has reported of it. */
  told: "low" | "out" | null;
  /** Her own magazine, not an exercise's allowance. */
  magazine?: true;
  /** The sides the first lieutenant has said are out of powder, every gun run out on them fired its last. */
  dry?: GunSide[];
}

export interface GunsState {
  /** When a gun of hers last fired, shotted or blank (firing.ts): her people's nerve rests only when none has lately (T139 part 5). */
  lastFired?: number;
  /**
   * Every load and run-out at its mean time, with no gun captain quicker than another: the drill's times exactly, for
   * the tests that measure them (ragged fire, gunnery.md Decided here). Never set in play.
   */
  steady?: boolean;
  /**
   * The French rule (Douglas 1829, pp. 173-4 and 245-6): every gun fires only as her side rises, whatever its aim,
   * "because, in the rising motion, the shot which miss the hull may take effect in the rigging". A careful French
   * captain's (T105 item 5). Left out, a gun laid at her hull fires as the side passes level either way.
   */
  rising?: boolean;
  /** Every gun's state, by its id in her class's armament. */
  state: Record<string, GunState>;
  /** A side whose ports were told awash, and when one was last held in by it: neither that nor "run out" is told again until she has steadied (AWASH_STEADY). */
  awash: Partial<Record<GunSide, number>>;
  /** Her powder: the magazine, or an exercise's allowance; none in a ship without guns. */
  powder?: Powder;
  /** Men at each gun crew's station where fewer than the quarter bill's, by crew id. */
  men?: Record<string, number>;
  /** The crews the first lieutenant has made up (T19), with the men at each. */
  madeUp?: Record<string, number>;
  /**
   * The men lent to those crews, by where each came from: another crew, or the hands to spare, the idlers, the marines and the sail
   * trimmers of the party GUN_CREWS (T297). A shot among them strikes these, and they are gone from there.
   */
  lent?: Record<string, Record<string, number>>;
  /** The crews made up to none: too few to work their guns, and no men to make them up (T19). */
  silent?: string[];
  /**
   * The captain's leave to make up the crews from the marines, or from the sail trimmers past the hands to spare, as well
   * (T82: "send the marines to man the guns"). It stands until the retreat is beaten.
   */
  hands?: { marines?: true; trimmers?: true };
  /** The side each crew loaded last, so that it serves its pair turn about. */
  last?: Record<string, GunSide>;
  /** What the guns are fired at: a vessel's or a sea object's id (D4). */
  target?: string;
  /** The vessel a warning shot was last ordered at: "another shot across her bows" is at her (T82). */
  warnedLast?: string;
  /** A load ordered before she was cleared for action (T82): the guns take it as she clears. */
  loadWhenCleared?: { shot?: ShotKind; side?: GunSide; /** The charges in them drawn first (T91). */ draw?: true };
  /**
   * The standing order to fire as they bear: every gun, or the chase guns alone (ticket T14), at `chasePort` or every chase
   * port; or by broadsides (T107), each side holding till every working gun of it is ready, then firing together; or
   * held for the captain's word (T130, 3), loaded and run out, a broadside fired only at "fire".
   */
  fire?: "as-they-bear" | "chasers" | "by-broadside" | "held" | null;
  /** Firing by broadsides (T107), or held (T130): the sides whose broadside the first lieutenant has said is ready, till it is fired. */
  readyTold?: Partial<Record<GunSide, true>>;
  /** Held for the captain's word (T130, 3): the sides he has said bear, till fired. */
  bearsTold?: Partial<Record<GunSide, true>>;
  /** Yawing to fire as the broadside is ready (T107 part 3; yaw-fire.ts): the standing order, while firing by broadsides. */
  yawFire?: YawFire;
  chasePort?: "bow" | "stern" | null;
  /**
   * Free fire and its range (T96 item 4): `any`, as they bear on any armed enemy, each side at the nearest its guns bear on;
   * `within`, a gun firing as they bear holds till she is within its good work with the shot it holds. Kept till fire ceases.
   */
  free?: { any?: true; within?: "effective" };
  /**
   * Every crew at the guns of one side (T96 item 4: "man the larboard guns with every crew"): each crew serves a pair, one
   * each side, and works that side's gun alone; the other side's guns are left as they stand. Ended at the retreat.
   */
  manned?: GunSide;
  /** The captain has ceased fire and not ordered it again: once the powder is gone, the rounds left in the guns are given up. */
  ceased?: boolean;
  /** A broadside ordered, to be fired at the next moment in the roll. */
  broadside?: GunSide | null;
  /** The friend in the line of fire that the guns are holding for, once it has been said (firing.ts, `fouledBy`). */
  holding?: string | null;
  /** A gun to leeward or to windward ordered, with no shot, and when it will be fired (signal-gun.ts). */
  signalGun?: { to: "leeward" | "windward"; at: number };
  /** A warning shot ordered: the gun, the vessel it is fired ahead of, and when the gun is ready (firing.ts, `fireWarningShot`). */
  warning?: { gun: string; target: string; at: number } | null;
  /** The warning shot fired, until its fall is judged (convoy.ts: told once, wide or not; T81). */
  warned?: { gun: string; target: string; t: number } | null;
  /** A broadside to be fired once every gun of this side wanted out is run out and ready. */
  broadsideWhenOut?: GunSide | null;
  /** Where they aim: her hull (the default) or her rigging. */
  aim?: Aim;
  /** The shot fired in the last few seconds, for the god view. */
  shots?: Shot[];
  /** Broadsides whose fall is still being watched, by deck, and the last one's number (fall-of-shot.md, F3). */
  salvos?: Salvo[];
  salvoCount?: number;
  /** How the last broadside fell, as reported (F4). */
  fell?: SalvoFall;
  /** The last stage reported of each side ("GunsRunOut"): not told again, as the guns are run out after each round, until a new order. */
  told?: Partial<Record<GunSide, string>>;
  /** The chase ports whose guns have been told run out since they were shifted there (chasers.md). */
  chaseTold?: Partial<Record<ChasePort, boolean>>;
  /** The first lieutenant has said the sea stops the bow chasers (chasers.ts), until it eases. */
  chaseHinderedTold?: true;
  /** What the officers have told the captain of his guns and of her (gun-reports.ts, D10). */
  reports?: GunReports;
  /** Firing at a mark: since when it has been out of every run-out gun's arc, and whether that was told (the-mark-scored.md, K6). */
  markGone?: { since: number; told: boolean };
}

/** A broadside fired: its guns by deck, and the first falls seen so far. */
export interface Salvo {
  id: number;
  side: GunSide;
  target: string;
  notional: boolean;
  t: number;
  /** Each deck's guns fired, laid within the carriage (`ok`) or not, and the falls taken in. */
  decks: Record<string, { guns: { id: string; ok: boolean }[]; falls: Fall[] }>;
}

/** How a broadside fell, by deck: the middle of its misses as judged (m along, + over; deg across, + right), her range (m), and the guns counted. */
export interface SalvoFall {
  side: GunSide;
  notional: boolean;
  t: number;
  decks: { deck: string; along: number; across: number; range: number; n: number }[];
}

export type GunsAnswer =
  | { ok: true; seconds: number }
  | { ok: false; why: "no guns" | "not at quarters" | "done already" }
  | { ok: false; why: "clearing"; seconds: number };

export type LoadAnswer =
  | { ok: true; seconds: number; /** Guns holding another shot already, which keep it, and that shot if they all hold the same. */ kept: number; held?: ShotKind; /** The guns ordered. */ of: number }
  | { ok: false; why: "no guns" | "not at quarters" | "done already" | "no powder" }
  | { ok: false; why: "clearing"; seconds: number };

const ORDER: Record<GunStage, number> = { secured: 0, "cast-loose": 1, "run-out": 2 };

/** Her guns' states; all secured if she has never worked them (nothing is stored until she does). */
export function gunsOf(v: Vessel): GunsState {
  if (v.guns) return v.guns;
  // Never worked: the same for every ship of her class, made once and frozen, for reading (T16).
  let st = UNWORKED.get(v.cls);
  if (!st) UNWORKED.set(v.cls, st = frozen(freshGuns(v)));
  return st;
}

const UNWORKED = new WeakMap<ShipClass, GunsState>();

/** An object frozen through, so that a reader cannot alter what the next reader is given. */
function frozen<T>(x: T): T {
  if (x && typeof x === "object" && !Object.isFrozen(x)) {
    for (const v of Object.values(x)) frozen(v);
    Object.freeze(x);
  }
  return x;
}

/** Her guns as they are before she first works them: made from her class alone. */
function freshGuns(v: Vessel): GunsState {
  const state: Record<string, GunState> = {};
  // Housed loaded, as a ship kept her guns at sea, the charge gone stale (every-order-understood.md, section 3).
  for (const g of v.cls.armament ?? []) state[g.id] = { stage: "secured", want: "secured", load: false, shot: "round", loaded: { shot: "round", blank: false, fresh: false }, busy: null };
  const issued = MAGAZINE_ROUNDS * (v.cls.armament?.length ?? 0);
  return { state, awash: {}, ...(issued > 0 ? { powder: { blank: false, issued, left: issued, told: null, magazine: true as const } } : {}) };
}

export function ensureGuns(v: Vessel): GunsState {
  return (v.guns ??= freshGuns(v));
}

const onSide = (g: GunSpec, side?: GunSide) => !side || g.side === side;

/** A broadside gun whose crew is at the other side's guns (`GunsState.manned`): nobody works it. */
export const unmanned = (st: GunsState, g: GunSpec): boolean => !!st.manned && g.side !== st.manned && !st.state[g.id]?.chase;

/** Every crew to the guns of `side` ("man the larboard guns with every crew"), or to their own pairs again (none). */
export function manSide(world: World, side: GunSide | undefined, v: Vessel = ours(world)): void {
  const st = ensureGuns(v);
  if (side) st.manned = side;
  else delete st.manned;
}

const billOf = (cls: ShipClass): QuarterBill => billFor(cls);

/** The crew that serves a gun and its fellow across the deck. */
const crewOf = (v: Vessel, g: GunSpec) => billOf(v.cls).crewOf[g.id]!;

/**
 * The skill of the crew at a gun: the one place it is read, for the pace of their drill here and for
 * their laying and firing (firing.ts). Today the ship's one figure for every gun; skill by gun crew
 * (ships-company.md, KR1) and the umpires' rulings (gunnery.md, D8) come in here.
 */
export function gunSkill(v: Vessel, g?: GunSpec): number {
  // A crew that flags serves slower and lays worse (the-ships-company-plan.md, K2): only with nerve aboard (--nerve).
  return gunnerySkill(v.ship.crew) * (g && v.nerve ? nerveSkill(v.nerve, crewOf(v, g)) : 1);
}

/**
 * Time over a step at this gun against an average full crew's; null if too few men are left to work it. Given the time,
 * a crew with men back from the sweeps works TIRED_LOADING slower (sweeps.md, S3b).
 */
export function gunPace(v: Vessel, st: GunsState, g: GunSpec, t?: number): number | null {
  return paceAt(v, st, g, drillPace(gunSkill(v, g)), t);
}

/**
 * Her broadside guns on a side (or both) that no crew can work now: too few men at them (gone to the sweeps, the pumps or
 * the surgeon), or the crews at the other side's guns. They are not cast loose or run out by an order; the first
 * lieutenant names them (75's agent UAT, 2026-12-19: "Starboard guns run out, sir" with eight carronades still in).
 */
export function crewlessGuns(v: Vessel, side?: GunSide): number {
  const st = gunsOf(v);
  return (v.cls.armament ?? []).filter((g) => (!side || g.side === side) && !st.state[g.id]?.dismounted && !st.state[g.id]?.chase && (unmanned(st, g) || gunPace(v, st, g) === null)).length;
}

/** gunPace with the drill's pace for her crew's skill given: worked out once a step for all her guns (T16). */
function paceAt(v: Vessel, st: GunsState, g: GunSpec, drill: number, t?: number): number | null {
  // The people below for a disguise (T120, disguise.ts): no gun is worked.
  if (v.disguise?.below) return null;
  const bill = billOf(v.cls), crew = bill.crewOf[g.id]!, full = fullCrews(bill)[crew]!;
  // Men gone below as a crew breaks (K2) are gone from the gun; a guard at the hatchways holds some of them.
  const men = crewPace(v.nerve ? Math.round((st.men?.[crew] ?? full) * nerveWork(v.nerve, crew)) : st.men?.[crew] ?? full, full);
  if (men === null) return null;
  const tired = t !== undefined && v.sweeps?.tired ? v.sweeps.tired[crew] : undefined, room = v.soldiers ? roomToWork(v) : 1; // soldiers on deck are in the way (B8)
  return (tired !== undefined && t! < tired ? (men * drill) / TIRED_LOADING : men * drill) * room;
}

const FULL_CREWS = new WeakMap<QuarterBill, Record<string, number>>();
/** The men in each crew of a quarter bill, as each crew is first named in it. */
function fullCrews(bill: QuarterBill): Record<string, number> {
  let out = FULL_CREWS.get(bill);
  if (!out) {
    out = {};
    for (const x of bill.groups) if (!Object.hasOwn(out, x.id)) out[x.id] = x.men;
    FULL_CREWS.set(bill, out);
  }
  return out;
}

type Job = "cast-loose" | "load" | "run-out" | "run-in" | "secure";

/** How far a side of her deck is raised (deg; minus when lowered) by a list (+ to starboard). */
export const raised = (side: GunSide, list: number) => (side === "starboard" ? -list : list);

/** Seconds a job takes an average full crew at this gun: running out by her heel and whether its port is shut. */
/**
 * With her side against another's there is no room outboard for the rammer (--boarding; boarding-while-fighting.md, B5): so much longer to load, and more with the stiff
 * wooden rammers of the French, whose captains said that it was hardly to be done, than with ropes. ESTIMATES.
 */
export const CRAMPED = { near: 2, rope: 1.25, stiff: 2 } as const;
const crampedLoading = (world: World, v: Vessel): number =>
  world.boarding && !v.cls.boat && world.ships.some((o) => o !== v && !o.cls.boat && Maths.hypot(o.ship.x - v.ship.x, o.ship.y - v.ship.y) < v.cls.hull.lwl + o.cls.hull.lwl && gapBetween(v, o) < CRAMPED.near) ? (nationOf(v) === "french" ? CRAMPED.stiff : CRAMPED.rope) : 1;

function jobSeconds(job: Job, g: GunSpec, v: Vessel, s: GunState): number {
  const drill = GUN_KINDS[g.kind]!.drill;
  if (job === "run-out") return (RUN_OUT_S + RUN_OUT_UPHILL_S * Math.max(0, raised(g.side, v.ship.heel))) * drill + (s.portOpen ? 0 : PORTS_S);
  if (job === "run-in") return RUN_IN_S * drill;
  return job === "cast-loose" ? CAST_LOOSE_S : job === "secure" ? SECURE_S : LOAD_S * drill;
}

/**
 * Ragged fire (the user's UAT, 2026-12-18: "the guns should be loading and firing pretty distinctly"). Each load and
 * each run-out takes its own time, a lognormal factor about its mean with this spread (ESTIMATE: no period figure for
 * the spread of a single crew's rounds is known to us; a sixth either way is what a man's work at a heavy, wet,
 * crowded task comes to). The mean is kept, so a round by the crew's skill is as it was.
 */
const ROUND_SPREAD = 0.17;
/** Each gun captain's pace against the crew's, for the whole action (ESTIMATE): up to a tenth quicker or slower. */
const CAPTAIN_SPREAD = 0.1;

/** The ship's own dice for her guns' times, apart from the world's (as fire.ts's), so the world's draws are not moved. */
function gunDice(world: World, v: Vessel): Rng {
  world.umpires ??= {};
  return (world.umpires[`guns:${v.id}`] ??= new Rng(seedFor(world.rng, `guns:${v.id}`)));
}

/** This load's or run-out's time against its mean: the gun captain's pace and the round's own chance. */
function roundFactor(world: World, v: Vessel, s: GunState): number {
  if (v.guns?.steady) return 1;
  const dice = gunDice(world, v);
  s.hand ??= 1 + CAPTAIN_SPREAD * (2 * dice.next() - 1);
  const z = Math.max(-3, Math.min(3, dice.normal()));
  return s.hand * Maths.exp(ROUND_SPREAD * z - (ROUND_SPREAD * ROUND_SPREAD) / 2);
}

const hasPowder = (st: GunsState) => !st.powder || st.powder.left > 0;
/** Wanted loaded and not yet loaded nor loading. */
const wantsLoad = (s: GunState) => s.load && !s.loaded && !s.busy?.load && ORDER[s.want] >= 1;

/** The next job its crew would do at a gun, or null if it is as wanted. */
function nextJob(s: GunState, powder: boolean): Job | null {
  // Wanted cast loose from her port: run in, not lashed (T159).
  if (ORDER[s.want] < ORDER[s.stage]) return s.want === "cast-loose" ? "run-in" : "secure";
  if (s.stage === "secured") return s.want === "secured" ? null : "cast-loose";
  if (s.stage === "cast-loose" && wantsLoad(s) && powder) return "load";
  if (s.stage === "cast-loose" && s.want === "run-out") return "run-out";
  return null;
}

/** How long until every one of these guns is as wanted, by the jobs left at each and its fellow's loading. */
function estimate(world: World, v: Vessel, st: GunsState, guns: readonly GunSpec[]): number {
  const all = v.cls.armament ?? [];
  let most = 0;
  for (const g of guns) {
    const s = st.state[g.id]!, pace = gunPace(v, st, g, world.t);
    if (pace === null || unmanned(st, g)) continue;
    let seconds = s.busy ? Math.max(0, s.busy.until - world.t) / pace : 0;
    const stage = s.busy && !s.busy.load ? s.busy.to : s.stage;
    if (ORDER[s.want] < ORDER[stage]) seconds += s.want === "cast-loose" ? RUN_IN_S * GUN_KINDS[g.kind]!.drill : SECURE_S;
    else {
      if (stage === "secured" && s.want !== "secured") seconds += CAST_LOOSE_S;
      if (wantsLoad(s) && stage !== "run-out" && hasPowder(st)) {
        seconds += jobSeconds("load", g, v, s);
        const fellow = all.find((o) => o !== g && crewOf(v, o) === crewOf(v, g));
        const fs = fellow && st.state[fellow.id]!;
        if (fs?.busy?.load) seconds += Math.max(0, fs.busy.until - world.t) / pace;
        else if (fs && wantsLoad(fs)) seconds += jobSeconds("load", fellow!, v, fs);
      }
      if (s.want === "run-out" && stage !== "run-out") seconds += jobSeconds("run-out", g, v, s);
    }
    most = Math.max(most, seconds * pace);
  }
  return most;
}

/**
 * Seconds until chase guns now being shifted stand loaded and run out at their new port: the shift, then the jobs
 * left at each as stepChasers will want them (T81, 9: "about three minutes" was the shift alone, and took ten).
 */
export function chasersReadyIn(world: World, v: Vessel, guns: readonly GunSpec[]): number {
  const st = gunsOf(v);
  let shift = 0;
  const state: Record<string, GunState> = { ...st.state };
  for (const g of guns) {
    const s = st.state[g.id]!;
    if (!s.shifting) continue;
    shift = Math.max(shift, s.shifting.until - world.t);
    const { shifting: _shifting, ...rest } = s;
    state[g.id] = { ...rest, busy: null, stage: "cast-loose", portOpen: false, want: "run-out", load: true };
  }
  return shift + estimate(world, v, { ...st, state }, guns);
}

/** Seconds until the guns of a side (or both) are as wanted. */
export function gunsReadyIn(world: World, side?: GunSide, v: Vessel = ours(world)): number {
  return estimate(world, v, gunsOf(v), (v.cls.armament ?? []).filter((g) => onSide(g, side)));
}

/**
 * Seconds until each working gun of a side (or both) is loaded, run out and pointed, ready to fire, at its own crew's
 * pace (T96 item 4, "when will the guns be ready?": a span by side, the reload ragged gun by gun). A gun ready now: 0.
 * Dismounted, hove overboard, at a chase port or with no crew to work it: left out. Still clearing for action: from
 * when she is cleared.
 */
export function gunReadyTimes(world: World, side?: GunSide, v: Vessel = ours(world)): { gun: GunSpec; seconds: number }[] {
  const st = gunsOf(v), out: { gun: GunSpec; seconds: number }[] = [];
  // No gun is cast loose or run out till she is cleared for action.
  const clearing = clearingLeft(world, v);
  for (const g of (v.cls.armament ?? []).filter((x) => onSide(x, side))) {
    const s = st.state[g.id];
    if (!s || s.dismounted || s.overboard || s.chase || s.shifting || unmanned(st, g)) continue;
    const pace = gunPace(v, st, g, world.t);
    if (pace === null) continue;
    if (s.stage === "run-out" && s.loaded && !s.busy) {
      out.push({ gun: g, seconds: Math.max(0, (s.readyAt ?? world.t) - world.t) });
      continue;
    }
    // As if wanted loaded and run out: the jobs left, its fellow's loading, then the pointing.
    const wanted: GunState = { ...s, want: "run-out", load: true };
    const seconds = clearing + estimate(world, v, { ...st, state: { ...st.state, [g.id]: wanted } }, [g]) + POINT_S * GUN_KINDS[g.kind]!.drill * pace;
    out.push({ gun: g, seconds });
  }
  return out;
}

/** The guns on a side (or both), or why they cannot be cast loose now. */
function ready(world: World, v: Vessel, side?: GunSide): GunSpec[] | { ok: false; why: "no guns" | "not at quarters" } | { ok: false; why: "clearing"; seconds: number } {
  const guns = (v.cls.armament ?? []).filter((g) => onSide(g, side));
  if (!guns.length) return { ok: false, why: "no guns" };
  if (!atQuarters(world, v)) return { ok: false, why: "not at quarters" };
  if (!clearedForAction(world, v)) return { ok: false, why: "clearing", seconds: clearingLeft(world, v) };
  return guns;
}

/** Want `to` of the guns on a side (or both): how long it will take, or why not. */
function order(world: World, v: Vessel, to: GunStage, side?: GunSide): GunsAnswer {
  let guns = (v.cls.armament ?? []).filter((g) => onSide(g, side) && !v.guns?.state[g.id]?.dismounted);
  if (!guns.length) return { ok: false, why: "no guns" };
  if (to !== "secured") {
    const r = ready(world, v, side);
    if (!Array.isArray(r)) return r;
    guns = r;
  }
  const st = ensureGuns(v);
  const done = (s: GunState) => s.stage === to && s.want === to && !s.busy && (to !== "run-out" || !!s.loaded || !hasPowder(st));
  if (guns.every((g) => done(st.state[g.id]!))) return { ok: false, why: "done already" };
  for (const g of guns) {
    const s = st.state[g.id]!;
    s.want = to;
    if (to === "run-out") s.load = true;
    if (to === "secured") s.load = false;
    delete st.told?.[g.side]; // a new order: its stage is told when reached
    delete st.awash[g.side]; // and why, if the sea still holds them in
  }
  return { ok: true, seconds: estimate(world, v, st, guns) };
}

/** How long her ports must have stayed clear, after going under, before the guns are told run out again (s; ESTIMATE: two or three gusts). */
const AWASH_STEADY = 90;

/** "Cast loose your guns." */
export function castLoose(world: World, side?: GunSide, v: Vessel = ours(world)): GunsAnswer {
  const guns = (v.cls.armament ?? []).filter((g) => onSide(g, side));
  if (guns.length && guns.every((g) => ORDER[gunsOf(v).state[g.id]!.want] >= 1 && ORDER[gunsOf(v).state[g.id]!.stage] >= 1)) return { ok: false, why: "done already" };
  // Guns already run out stay out.
  const r = order(world, v, "cast-loose", side);
  if (r.ok) for (const g of guns) { const s = v.guns!.state[g.id]!; if (s.stage === "run-out") s.want = "run-out"; }
  return r;
}

/** "Run out your guns": trice up the ports and haul them out (cast loose and loaded first, if they are not). */
export function runOut(world: World, side?: GunSide, v: Vessel = ours(world)): GunsAnswer {
  return order(world, v, "run-out", side);
}

/**
 * These guns, and no others, run out where they stand (cast loose and loaded first, if they are not): the chase guns
 * housed at their chase ports when the guns were secured (the user's UAT, 2026-12-21). The seconds it takes, or null
 * when every one is run out, or wanted so, already.
 */
export function runOutThese(world: World, v: Vessel, guns: readonly GunSpec[]): number | null {
  const st = ensureGuns(v);
  const these = guns.filter((g) => !st.state[g.id]!.dismounted && st.state[g.id]!.want !== "run-out");
  if (!these.length) return null;
  for (const g of these) {
    const s = st.state[g.id]!;
    s.want = "run-out";
    s.load = true;
    delete st.told?.[g.side];
  }
  return estimate(world, v, st, these);
}

/**
 * "Run in the guns" (T159): those run out are hauled in from their ports, cast loose still, loaded if they were, the
 * crews at them. A chase port named runs in the chasers standing at it. Guns not run out are left as they are.
 */
export function runIn(world: World, side?: GunSide, v: Vessel = ours(world), port?: "bow" | "stern"): GunsAnswer {
  const st = ensureGuns(v);
  const guns = (v.cls.armament ?? []).filter((g) => {
    const s = st.state[g.id]!;
    if (s.dismounted || s.shifting) return false;
    if (port ? s.chase !== port : !onSide(g, side)) return false;
    return s.want === "run-out" || s.stage === "run-out";
  });
  if (!guns.length) return { ok: false, why: "done already" };
  for (const g of guns) {
    const s = st.state[g.id]!;
    s.want = "cast-loose";
    delete st.told?.[g.side];
  }
  return { ok: true, seconds: estimate(world, v, st, guns) };
}

/** "Secure your guns" ("house your guns"). They are housed loaded, if loaded. */
export function secureGuns(world: World, side?: GunSide, v: Vessel = ours(world)): GunsAnswer {
  return order(world, v, "secured", side);
}

/**
 * "Load with grape": cast loose if need be, and load with that shot; guns loaded already keep theirs.
 * "Load your guns", with no shot named, loads each with the shot last ordered for it.
 */
export function loadWith(world: World, shot?: ShotKind, side?: GunSide, v: Vessel = ours(world)): LoadAnswer {
  const guns = ready(world, v, side);
  if (!Array.isArray(guns)) return guns;
  const st = ensureGuns(v);
  const holds = (s: GunState) => s.busy?.load?.shot ?? s.loaded?.shot;
  const wanted = (s: GunState) => shot ?? s.shot;
  if (guns.every((g) => { const s = st.state[g.id]!; return s.load && holds(s) === wanted(s) && s.shot === wanted(s) && ORDER[s.want] >= 1; })) return { ok: false, why: "done already" };
  if (!hasPowder(st)) return { ok: false, why: "no powder" };
  const held = new Set<ShotKind>();
  for (const g of guns) {
    const s = st.state[g.id]!;
    s.shot = wanted(s);
    s.load = true;
    if (ORDER[s.want] < 1) s.want = "cast-loose";
    const h = holds(s);
    if (h && h !== s.shot) held.add(h);
  }
  const kept = guns.filter((g) => { const s = st.state[g.id]!, h = holds(s); return h && h !== s.shot; }).length;
  return { ok: true, seconds: estimate(world, v, st, guns), kept, of: guns.length, ...(held.size === 1 ? { held: [...held][0]! } : {}) };
}

/** The guns on a side (or both) loaded, or loading, with a shot other than `shot`; and that shot if they all hold the same. */
export function heldOtherThan(v: Vessel, shot: ShotKind, side?: GunSide): { count: number; held?: ShotKind } {
  const st = ensureGuns(v), held = new Set<ShotKind>();
  let count = 0;
  for (const g of (v.cls.armament ?? []).filter((x) => onSide(x, side))) {
    const s = st.state[g.id]!, h = s.busy?.load?.shot ?? s.loaded?.shot;
    if (s.dismounted || !h || h === shot) continue;
    count++;
    held.add(h);
  }
  return { count, ...(held.size === 1 ? { held: [...held][0]! } : {}) };
}

/**
 * "Draw it and load with grape" (T91, fault 13): every gun loaded, or loading, with another shot has it drawn, run in
 * first if it is run out, and is loaded with `shot`; the rest are loaded with it. Drawing is the load's work again: the
 * time is the loading and the running out again.
 */
export function drawAndLoad(world: World, shot: ShotKind, side?: GunSide, v: Vessel = ours(world)): { ok: true; seconds: number; drawn: number } | Exclude<LoadAnswer, { ok: true }> {
  const guns = ready(world, v, side);
  if (!Array.isArray(guns)) return guns;
  const st = ensureGuns(v);
  if (!hasPowder(st)) return { ok: false, why: "no powder" };
  let drawn = 0;
  for (const g of guns) {
    const s = st.state[g.id]!;
    s.shot = shot;
    s.load = true;
    if (ORDER[s.want] < 1) s.want = "cast-loose";
    if (s.busy?.load && s.busy.load.shot !== shot) { s.busy = null; drawn++; } // the charge going in is drawn with it
    else if (s.loaded && s.loaded.shot !== shot) {
      s.loaded = null;
      drawn++;
      // Run in to draw it, and out again when loaded if it was wanted out.
      if (s.stage === "run-out") { s.stage = "cast-loose"; s.portOpen = false; delete s.readyAt; delete st.told?.[g.side]; }
    }
  }
  return { ok: true, seconds: estimate(world, v, st, guns), drawn };
}

/** A load ordered before she is cleared for action (T82): kept, and given as she clears (quarters.ts, `stepQuarters`). */
export function loadWhenCleared(v: Vessel, shot: ShotKind, side?: GunSide, draw = false): void {
  ensureGuns(v).loadWhenCleared = { shot, ...(side ? { side } : {}), ...(draw ? { draw: true as const } : {}) };
}

/**
 * Whom the captain sends to the guns (T82): the marines, the sail trimmers past the hands to spare, or both; or the men
 * at work about the ship (T96 item 4, recall.ts); or every crew to one side, or to both again ("crews", `manSide`).
 */
export type GunHandsFrom = "marines" | "trimmers" | "both" | "work" | "crews";

/**
 * "Send the marines to man the guns" (T82): the captain's leave to make up the crews from the marines, the sail trimmers
 * past the hands to spare, or both (rulings.ts, `enforce`, makes them up at quarters). What leave she has now.
 */
export function manGunsFrom(v: Vessel, from: GunHandsFrom): { marines?: true; trimmers?: true } {
  const st = ensureGuns(v);
  const hands = (st.hands ??= {});
  if (from !== "trimmers") hands.marines = true;
  if (from !== "marines") hands.trimmers = true;
  return hands;
}

/**
 * "Draw the charges and load fresh" (every-order-understood.md, O3): each gun holding a stale charge
 * has it drawn and is loaded again with the shot it holds, from fresh powder. While her officers are
 * skilled, clearing for action has done it already, and the answer is that every charge is fresh.
 */
export function reloadFresh(world: World, side?: GunSide, v: Vessel = ours(world)): { ok: true; seconds: number; drawn: number } | Exclude<LoadAnswer, { ok: true }> | { ok: false; why: "fresh already" } {
  const guns = ready(world, v, side);
  if (!Array.isArray(guns)) return guns;
  const st = ensureGuns(v);
  const stale = guns.filter((g) => { const s = st.state[g.id]!; return s.loaded && !s.loaded.fresh; });
  if (!stale.length) return { ok: false, why: "fresh already" };
  if (!hasPowder(st)) return { ok: false, why: "no powder" };
  for (const g of stale) {
    const s = st.state[g.id]!;
    s.shot = s.loaded!.shot;
    s.loaded = null;
    s.load = true;
    if (ORDER[s.want] < 1) s.want = "cast-loose";
  }
  return { ok: true, seconds: estimate(world, v, st, stale), drawn: stale.length };
}

/**
 * She is cleared for action (quarters.ts): every gun is cast loose, and the officers of the quarters,
 * skilled for now, draw the stale charges and load fresh from the ship's own magazine, so no day's
 * issue pays for it (every-order-understood.md, section 3; an unskilled officer would leave them in,
 * ships-company.md). Returns how many stale charges were drawn.
 */
export function clearGuns(v: Vessel): number {
  if (!v.cls.armament?.length) return 0;
  const st = ensureGuns(v);
  let drawn = 0;
  for (const s of Object.values(st.state)) {
    if (s.stage === "secured" && !s.busy) { s.stage = "cast-loose"; if (s.want === "secured") s.want = "cast-loose"; }
    if (s.loaded && !s.loaded.fresh) { s.loaded = { ...s.loaded, fresh: true }; drawn++; }
    s.fired = false;
  }
  return drawn;
}

/**
 * An exercise's allowance of powder in place of her magazine: `rounds` a gun for every gun she carries, blank or filled. Blank
 * issued for an exercise has the live charges drawn from the guns, so that no shot is fired by
 * mistake: they are loaded with blank as they are next loaded.
 */
export function issuePowder(world: World, rounds: number, blank: boolean, v: Vessel = ours(world)): Powder {
  const st = ensureGuns(v);
  if (blank) for (const s of Object.values(st.state)) if (s.loaded && !s.loaded.blank) s.loaded = null;
  const issued = Math.round(rounds * (v.cls.armament?.length ?? 0));
  return (st.powder = { blank, issued, left: issued, told: null });
}

/** Whether a gun's port goes under at the bottom of her roll on its side. */
export function portAwash(world: World, v: Vessel, g: GunSpec): boolean {
  return awashIn(rollAt(world.t, v.cls, v.ship, envOf(world, v.ship), v.id).amplitude, v, g);
}

/** portAwash, her roll's reach either way given: the same for every gun of hers at a moment. */
function awashIn(amplitude: number, v: Vessel, g: GunSpec): boolean {
  const worst = v.ship.heel + (g.side === "starboard" ? amplitude : -amplitude);
  return portSillAt(g, worst, v.cls.hull.beam) <= 0;
}

/**
 * Each gun's crew works toward what is wanted of it: one job at a time at each gun, and one loading at a
 * time for each pair's crew, turn about. Ports that go under are shut; powder is counted.
 */
export function stepGuns(world: World, v: Vessel = ours(world)): GameEvent[] {
  const st = v.guns;
  if (!st) return [];
  const t = world.t;
  if (!atQuarters(world, v)) { for (const s of Object.values(st.state)) { s.want = "secured"; s.load = false; } delete st.manned; }
  const shifted = stepChasers(world, v);
  const arm = v.cls.armament ?? [];
  const reached = new Set<GunStage | "run-in">(), ranIn = new Set<GunSide>();
  let loadedNow = false;
  const held: Record<GunSide, number> = { larboard: 0, starboard: 0 };
  const idle = new Set<string>(); // held in by the sea, or too few men to work: not waited for in a report
  // Her roll is the same for every gun at this moment, and her crew's skill for every gun of one crew (a crew that flags
  // serves slower, K2): each worked out once, when first wanted.
  let amplitude: number | undefined, drill: number | undefined;
  const drills = v.nerve ? new Map<string, number>() : undefined;
  const awash = (g: GunSpec) => awashIn(amplitude ??= rollAt(t, v.cls, v.ship, envOf(world, v.ship), v.id).amplitude, v, g);
  const drillOf = (g: GunSpec): number => {
    if (!drills) return (drill ??= drillPace(gunSkill(v)));
    const crew = crewOf(v, g);
    let d = drills.get(crew);
    if (d === undefined) drills.set(crew, (d = drillPace(gunSkill(v, g))));
    return d;
  };
  const pace = (g: GunSpec) => paceAt(v, st, g, drillOf(g), t);
  for (const g of arm) {
    const s = st.state[g.id]!;
    if (s.dismounted) { s.stage = "secured"; s.want = "secured"; s.load = false; s.busy = null; s.loaded = null; continue; }
    if (s.shifting) continue; // being hauled to another port (chasers.md)
    if (s.busy && t >= s.busy.until - 1e-9) {
      if (s.busy.load) {
        s.loaded = s.busy.load;
        if (s.want !== "run-out") loadedNow = true;
      } else {
        s.stage = s.busy.to;
        if (s.stage === "run-out") s.portOpen = true;
        if (s.stage === "secured") s.portOpen = false;
        if (s.stage === s.want) reached.add(s.busy.runIn ? "run-in" : s.stage);
        if (s.busy.runIn) ranIn.add(g.side);
        const p = pace(g);
        if (s.stage === "run-out" && s.loaded && p !== null) s.readyAt = t + POINT_S * GUN_KINDS[g.kind]!.drill * p;
      }
      s.busy = null;
    }
    const under = s.stage === "run-out" && !s.chase && awash(g);
    // Run in, the port shut: told again when out; with the sea in it, once she has steadied.
    if (under || (s.stage === "run-out" && !s.chase && maskedByWreck(v, g.side, g.x))) { s.stage = "cast-loose"; s.portOpen = false; if (!under) delete st.told?.[g.side]; }
  }
  const loading = new Set(arm.filter((g) => st.state[g.id]!.busy?.load).map((g) => crewOf(v, g)));
  const toLoad = new Map<string, GunSpec[]>();
  for (const g of arm) {
    const s = st.state[g.id]!;
    if (s.busy || s.shifting) continue;
    const p = pace(g);
    if (p === null || unmanned(st, g)) { idle.add(g.id); continue; }
    const job = nextJob(s, hasPowder(st));
    if (!job) continue;
    if (job === "run-out" && !s.chase && awash(g)) { held[g.side]++; idle.add(g.id); continue; }
    if (job === "run-out" && !s.chase && maskedByWreck(v, g.side, g.x)) { idle.add(g.id); continue; } // the wreck over the side lies across her port (the-wreck.md)
    if (job === "load") {
      const crew = crewOf(v, g);
      if (!loading.has(crew)) toLoad.set(crew, [...(toLoad.get(crew) ?? []), g]);
      continue;
    }
    s.busy = { to: job === "secure" ? "secured" : job === "run-in" ? "cast-loose" : job, ...(job === "run-in" ? { runIn: true as const } : {}), until: t + jobSeconds(job, g, v, s) * p * (job === "run-out" ? roundFactor(world, v, s) : 1) };
  }
  st.last ??= {};
  const cramped = toLoad.size ? crampedLoading(world, v) : 1;
  for (const [crew, guns] of toLoad) {
    if (!hasPowder(st)) break;
    const g = guns.find((x) => x.side !== st.last![crew]) ?? guns[0]!;
    const s = st.state[g.id]!;
    s.busy = { to: s.stage, until: t + jobSeconds("load", g, v, s) * cramped * pace(g)! * roundFactor(world, v, s), load: { shot: s.shot, blank: st.powder?.blank ?? false, fresh: true } };
    st.last[crew] = g.side;
    if (st.powder) st.powder.left--;
  }
  const events: GameEvent[] = [...shifted];
  // Her ports go under and clear again with every gust near the edge of it, and the guns are worked as they may be: the captain is told once,
  // and that they are out when they have stayed so.
  for (const side of ["larboard", "starboard"] as const) {
    if (held[side]) {
      if (st.awash[side] === undefined) events.push({ t, type: "PortsAwash", significance: 2, data: { side, guns: held[side] } });
      st.awash[side] = t;
    } else if (st.awash[side] !== undefined && t - st.awash[side]! >= AWASH_STEADY) {
      delete st.awash[side]; delete st.told?.[side]; reached.add("run-out");
    }
  }
  // A side is reported once, when the last of its guns wanted so is done (any not held in by the sea).
  // A stage (`once`) is told once for each order: not again as the guns are run out after each round.
  const report = (type: string, wanted: (s: GunState, g: GunSpec) => boolean, done: (s: GunState) => boolean, extra: (guns: GunSpec[]) => Record<string, unknown> = () => ({}), once = false) => {
    const sides: GunSide[] = [];
    let guns: GunSpec[] = [];
    for (const side of ["larboard", "starboard"] as const) {
      // A chase gun is told for its port (chasers.ts), not its side.
      const mine = arm.filter((g) => g.side === side && !idle.has(g.id) && !st.state[g.id]!.chase && !st.state[g.id]!.shifting && wanted(st.state[g.id]!, g));
      if (once && st.told?.[side] === type) continue;
      if (mine.length && mine.every((g) => done(st.state[g.id]!))) { sides.push(side); guns = guns.concat(mine); }
    }
    if (!sides.length) return;
    if (once) for (const side of sides) (st.told ??= {})[side] = type;
    const crewless = arm.filter((g) => sides.includes(g.side) && !st.state[g.id]!.chase && !st.state[g.id]!.dismounted && (unmanned(st, g) || pace(g) === null)).length;
    events.push({ t, type, significance: 1, data: { side: sides.length > 1 ? "both" : sides[0]!, guns: guns.length, ...(crewless ? { crewless } : {}), ...extra(guns) } });
  };
  const TYPE: Record<GunStage, string> = { secured: "GunsSecured", "cast-loose": "GunsCastLoose", "run-out": "GunsRunOut" };
  for (const stage of ["cast-loose", "run-out", "secured"] as const) {
    if (reached.has(stage)) report(TYPE[stage], (s) => s.want === stage, (s) => s.stage === stage && !s.busy, undefined, true);
  }
  // Run in from their ports, cast loose still (T159).
  if (reached.has("run-in")) report("GunsRunIn", (s, g) => s.want === "cast-loose" && ranIn.has(g.side), (s) => s.stage === "cast-loose" && !s.busy, undefined, true);
  if (loadedNow) {
    report("GunsLoaded", (s) => s.load && s.want === "cast-loose", (s) => !!s.loaded && !s.busy, (guns) => {
      const shots = new Set(guns.map((g) => st.state[g.id]!.loaded!.shot));
      return { shot: shots.size === 1 ? [...shots][0]! : "mixed" };
    });
  }
  const p = st.powder;
  if (p && p.left <= 0 && p.told !== "out") {
    p.told = "out";
    // The last cartridges went into the guns as they were loaded: those that have fired hold them still.
    const inGuns = arm.filter((g) => { const s = st.state[g.id]!; return s.fired && (s.loaded || s.busy?.load); }).length;
    events.push({ t, type: "PowderOut", significance: 2, data: { issued: p.issued, blank: p.blank, inGuns } });
  } else if (p && p.left > 0 && p.left <= p.issued / 4 && p.told === null) {
    p.told = "low";
    events.push({ t, type: "PowderLow", significance: 2, data: { left: p.left, issued: p.issued, blank: p.blank } });
  }
  // With the powder gone, a side whose guns run out have each fired their last round (the user's UAT, 2026-12-10):
  // the first lieutenant says so, and what the other side's guns hold still.
  if (p && p.left <= 0) {
    const holds = (s: GunState) => !!(s.loaded || s.busy?.load);
    for (const side of ["starboard", "larboard"] as const) {
      if (p.dry?.includes(side)) continue;
      const out = arm.filter((g) => g.side === side && !st.state[g.id]!.dismounted && st.state[g.id]!.want === "run-out");
      if (!out.length || !out.some((g) => st.state[g.id]!.fired) || out.some((g) => holds(st.state[g.id]!))) continue;
      (p.dry ??= []).push(side);
      const other = side === "starboard" ? "larboard" : "starboard";
      const inOther = arm.filter((g) => g.side === other && !st.state[g.id]!.dismounted && holds(st.state[g.id]!)).length;
      events.push({ t, type: "GunsFiredOut", significance: 2, data: { side, other, inOther, blank: p.blank } });
    }
  }
  return events;
}
