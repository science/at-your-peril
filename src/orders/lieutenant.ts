/**
 * The checks of the course and the objectives (docs/design/first-lieutenant.md): whether what she
 * is doing will get the captain what he wants. They were built as the first lieutenant's; the
 * master now speaks of dangers on the course and the first lieutenant of the captain's aims
 * (ROLE_OF). The reckoning (reckoning.ts: a forecast on its own random stream, so it does not know
 * the real gusts) is compared with the objectives (objectives.ts).
 *
 * At the competent baseline he leaves the master's pilotage alone: while the master is conning her
 * on a route or a beat (`make for`, `round`, `sail the course`, `bring to`, `beat to`), he checks
 * only what is nobody's steering, such as the time allowed. His other checks are of the captain's
 * own helm orders.
 *
 * His reckoning is made when an order is given or something material changes, and again every
 * minute of game time, unless she is still where his last one put her (it is then kept up to three
 * minutes). All of this reads only the world, so it is the same at any rate of time and in a replay.
 */
import * as Maths from "../core/maths.ts";
import { FISH_BELOW, untold } from "./damage.ts";
import { spokenName } from "./known.ts";
import { fullPumpCrew, menAtPumps, SOUND_S, wellDepth } from "./water.ts";
import { FOTHER_MEN, RIGGING_MEN, sailmakerQueue, sectionName, spareFor } from "./repairs.ts";
import { madeUpOf, menToSpare, partyOf, planGuns, surplusLeft, trimmersFree } from "./parties.ts";
import { compassName, norm180, norm360, POINT } from "../core/angles.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { goodWork, reachWords } from "./gun-range.ts";
import { byEye, rangeWords } from "../core/distance.ts";
import type { OrderSpec, GameEvent } from "./types.ts";
import { bestMadeGoodKn, estimateFinish, madeGoodKn, nextWaypoint, type Waypoint } from "./objectives.ts";
import { noticed } from "./findings.ts";
import { searchOffer } from "./going-home.ts";
import { officerToSend } from "./remedies.ts";
import { matterOf, type Seen } from "./officers.ts";
import { issueOrder } from "./orders.ts";
import { reckon, type Forecast } from "./reckoning.ts";
import { cloneWorld, envOf, meantVessels, type Vessel, type World, ours } from "./world.ts";
import { shortOfLayLine } from "../crew/pilot.ts";
import { atQuarters, clearedForAction, enemyInSight, engaged } from "./quarters.ts";
import { enemyOf } from "./gun-reports.ts";
import { gunPace, gunsOf } from "./guns.ts";
import { shotAllowed, withinWill } from "./firing.ts";
import { factsOf, heelAgainst, rakeOf, reachOf, sideBearing } from "./tactics.ts";
import { sightOf } from "./sight.ts";
import { ableToRake, beamTurns, rakedOn } from "./dodge.ts";
import { armedEnemy } from "./enemies.ts";
import { CLOSE_ABOARD, fightingCourses, FIGHTING_SAIL_RANGE, HALF_MILE } from "./fighting-sail.ts";
import { sailsInHand } from "../crew/sail-handling.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import { presetSet } from "../ship/ship.ts";
import { trialInHand } from "../exercise/board.ts";
import { bearingFrom as bearingBetween, distanceWords, stationPoint } from "../exercise/orders.ts";
import { GUN_KINDS, type GunSide, type ShotKind } from "../ship/guns.ts";
import { tideHeight } from "../coast/coast.ts";
import { bearingTo, rangeTo, relativeBearing } from "../core/relative.ts";
import { pressing } from "./pressing.ts";
import { refitWanted } from "./refit.ts";
import { colours, nationOf } from "./colours.ts";
import { boatOfficerOf, HAIL } from "./boat-officer.ts";
import { pursued } from "./chase.ts";
import { boatBoundFor, boatName, boatToSend, boatVessel, prizeMenOf, type BoatChoice } from "./boats.ts";
import { officerOf } from "./boat-officer.ts";
import { herBoatFacts } from "./her-boat.ts";
import { PASS_RANGE, PASS_SPEED_KN } from "./tow.ts";
import { captainOf } from "./captain.ts";
import { canServe } from "./battery.ts";
import { REACH as BATTERY_REACH } from "./battery-commander.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { streamAt } from "../coast/streams.ts";
import { dayComplete, leaveTheDayOffered, makeForPortOffered } from "./convoy.ts";
import { yawFireChecks } from "./yaw-fire.ts";
import { lookDone } from "./harbour-look.ts";
import { tackleOf } from "./anchors.ts";

export interface LieutenantState {
  /** His latest reckoning, or null if there is nothing to forecast against. */
  reckoning: Forecast | null;
  /** How many orders he has seen given to our ship (`Vessel.ordered`), and when the latest was: another ship's are not his to know. */
  ordersSeen: number;
  orderAt: number;
  /** The proposal he worked out for the danger he sees, so he works it out once. */
  danger: { object: string; proposal: OrderSpec; facts: Record<string, string> } | null;
  /** Speed made good toward the next waypoint, as a fraction of the best she could make, smoothed. */
  progress: number | null;
  /** The leg she was on when he last looked (the next waypoint's), to see when she moves on. */
  leg: number | null;
  /** The captain's latest helm order and when he gave it, kept after it is carried out (for his account of the situation). */
  helm: { id: number; spec: OrderSpec; at: number } | null;
}

/**
 * How far ahead he reckons (s), how often (s), and how long he keeps one while she is where it said.
 * The horizon must be at least RECKON_KEPT + WARN_AHEAD, so that a danger just beyond one reckoning
 * is still WARN_AHEAD off when the next is made.
 */
export const RECKON_HORIZON = 360, RECKON_EVERY = 60, RECKON_KEPT = 180;
/** She is "where he reckoned" within this (m). */
const ON_TRACK = 50;
/**
 * Her track (midships) passing an object's footprint closer than this is danger (m): her half-beam
 * and a few metres, "very close aboard". Judged on the closest approach, not on a forecast touch,
 * because his gusts are a guess and a near miss in his reckoning may be a touch in fact.
 */
export const DANGER_CLEARANCE = 12;
/** He warns of danger this far ahead (s), after giving the captain this long since his last order to see it himself, and at once inside WARN_AT_ONCE. */
const WARN_AHEAD = 180, SEE_FOR_HIMSELF = 20, WARN_AT_ONCE = 90;
/** A danger this close in time (s) is a level worse: told no, he warns once more. Under a minute the officer of the watch cries out. */
const DANGER_NEARER = 120;
/** A forecast failure this close in time (s) is the last chance to prevent it: a level worse. */
const LAST_CHANCE = 90;

export function createLieutenant(world: World): LieutenantState {
  return { reckoning: null, ordersSeen: world.ships[0]?.ordered ?? 0, orderAt: world.t, danger: null, progress: null, leg: null, helm: null };
}

/** The master is conning her: a route round marks or a beat to windward is his. */
export const masterConning = (world: World) => ours(world).crew.route !== null || ours(world).crew.task !== null;

/** A forecast failure (a wrong-side pass, a finish too early, losing the station) is raised this far ahead at most (s), after this long. */
const FAILURE_AHEAD = 300, FAILURE_GRACE = 60;
/** Overstood: the mark lies this far beyond the other tack's line (deg); clear at half of it. Not inside this range (m). */
const OVERSTOOD_BY = POINT / 2, OVERSTOOD_NEAR = 2 * 185.2;
/** Making no ground: under this fraction of the best she could make good toward it; clear above PROGRESS_OFF. Smoothed over PROGRESS_SMOOTHING s. */
const PROGRESS_ON = 0.25, PROGRESS_OFF = 0.4, PROGRESS_SMOOTHING = 20;
/** Grace (s) for overstanding, for making no ground, and for the time allowed. */
const OVERSTOOD_GRACE = 120, PROGRESS_GRACE = 180, TIME_GRACE = 300;
/** How far the estimate must come back before a time-at-risk finding clears (s). */
const TIME_SLACK = 120;
/** Over the time allowed by this much (s), and each doubling of it, is a level worse: he may warn again. */
const TIME_STEP = 600;

/**
 * The kinds made here, and who speaks of each (the master of dangers on the course, the first lieutenant
 * of the captain's aims): drawn from the table of kinds, findings.ts.
 */
export { BOARD_KINDS, COURSE_KINDS, QUARTERS_KINDS, ROLE_OF } from "./findings.ts";

/** What the first lieutenant sees now. Keeps his reckoning up to date first. */
export function lieutenantChecks(world: World, events: GameEvent[]): Seen[] {
  const l = world.officers.lieutenant, o = world.officers;
  const given = ours(world).ordered ?? 0;
  const ordered = given !== l.ordersSeen;
  if (ordered) { l.ordersSeen = given; l.orderAt = world.t; }
  const inForce = ours(world).order;
  if (inForce && inForce.id !== l.helm?.id) l.helm = { id: inForce.id, spec: inForce.spec, at: inForce.issuedAt };
  const leg = nextWaypoint(world)?.leg ?? null;
  l.leg = leg;
  const out: Seen[] = [];
  const time = timeAtRisk(world);
  if (time) out.push(time);
  out.push(...boardChecks(world), ...quartersChecks(world), ...yawFireChecks(world), ...pumpsChecks(world), ...handsChecks(world), ...towChecks(world), ...herBoatChecks(world), ...convoyChecks(world), ...lookChecks(world), ...repelChecks(world), ...batteryChecks(world));
  if (masterConning(world)) { l.reckoning = null; l.danger = null; l.progress = null; return out; }
  const next = nextWaypoint(world);
  // His reckoning, when there is something in the sea she could reach within it.
  if (world.objects.length > 0 && withinReach(world)) {
    if (needsReckoning(world, l, ordered, events)) l.reckoning = reckon(world, RECKON_HORIZON);
    for (const check of [standingIntoDanger(world, l), comingUpHard(world, l), forecastFailure(world, l, next)]) if (check) out.push(check);
  } else { l.reckoning = null; l.danger = null; }
  // Hove to, she is not standing on at all: being hove to is the reason she makes no ground.
  const hoveTo = ours(world).crew.manoeuvre?.kind === "heave-to";
  const over = hoveTo ? null : overstood(world, next);
  if (over) out.push(over);
  // Standing on past the lay line is the reason she makes no ground: a captain who declined going about has answered both.
  else if (hoveTo || !Object.values(o.memory).some((r) => r.kind === "overstood")) { const slow = notMakingGround(world, l, next); if (slow) out.push(slow); }
  return out;
}

/**
 * On the working-up board, between exercises: when today's results complete the Port Admiral's list
 * (and working up was not complete already), he says so and proposes standing in for the rendezvous;
 * otherwise, after each exercise, he names the nearest station still wanting, leaving out the one just
 * sailed. Nothing once the day has ended, and nothing with an exercise in hand.
 */
function boardChecks(world: World): Seen[] {
  const b = world.board;
  if (!b || b.ended || !b.results.length || trialInHand(world)) return [];
  const done = (id: string) => b.progress.tasks[id]?.accomplished || b.results.some((r) => r.trial === id && r.accomplished);
  const wanting = b.stations.filter((s) => !done(s.id));
  if (!wanting.length) {
    const spec = ours(world).order?.spec;
    const going = spec?.kind === "make-for" && spec.target === "rendezvous";
    if (b.progress.complete || going) return [];
    return [noticed("board-done", { facts: {}, matter: "board", proposal: { kind: "make-for", target: "rendezvous", name: "the rendezvous" } })];
  }
  const last = b.results[b.results.length - 1]!.trial;
  const choices = wanting.length > 1 ? wanting.filter((s) => s.id !== last) : wanting;
  const ship = { x: ours(world).ship.x, y: ours(world).ship.y };
  const dist = (s: (typeof choices)[number]) => { const p = stationPoint(world, s.exercise); return Maths.hypot(p.x - ship.x, p.y - ship.y); };
  const next = choices.reduce((a, s) => (dist(s) < dist(a) ? s : a));
  const at = stationPoint(world, next.exercise);
  const facts = { station: next.short, distance: distanceWords(dist(next)), bearing: compassName(bearingBetween(ship, at)) };
  return [noticed("next-station", { facts, matter: String(b.results.length), proposal: null })];
}

/** Something in the sea she could reach within his horizon: otherwise there is nothing to reckon. */
function withinReach(world: World): boolean {
  const reach = (Maths.hypot(ours(world).ship.u, ours(world).ship.v) + 3) * RECKON_HORIZON + 500;
  const next = nextWaypoint(world);
  return world.objects.some((o) => Maths.hypot(o.x - ours(world).ship.x, o.y - ours(world).ship.y) < reach) || next?.kind === "station";
}

function needsReckoning(world: World, l: LieutenantState, ordered: boolean, events: GameEvent[]): boolean {
  const r = l.reckoning;
  if (!r || ordered || world.officers.conditionsAt > r.at) return true;
  if (events.some((e) => e.type === "SailPlanSet" || e.type === "ManoeuvreCompleted" || e.type === "ContactStarted")) return true;
  const age = world.t - r.at;
  if (age < RECKON_EVERY) return false;
  if (age >= RECKON_KEPT) return true;
  const p = r.track.find((x) => x.t >= world.t - 1e-6);
  return !p || Maths.hypot(p.x - ours(world).ship.x, p.y - ours(world).ship.y) > ON_TRACK;
}

/** The forecast puts her very close aboard something: he asks, giving the captain time to see it first. */
function standingIntoDanger(world: World, l: LieutenantState): Seen | null {
  const r = l.reckoning!;
  const now = world.t;
  // The vessel she is laying aboard, grappled to, or engaging at quarters, is meant to be close.
  const meant = meantVessels(world);
  const close = r.closest.filter((c) => c.distance < DANGER_CLEARANCE && c.t > now && !meant.has(c.object)).sort((a, b) => a.t - b.t)[0];
  if (!close) { l.danger = null; return null; }
  const o = world.objects.find((x) => x.id === close.object)!;
  if (l.danger?.object !== o.id) l.danger = { object: o.id, ...proposalFor(world, o.id, close.t) };
  const due = Math.min(Math.max(close.t - WARN_AHEAD, l.orderAt + SEE_FOR_HIMSELF), close.t - WARN_AT_ONCE);
  return noticed("standing-into-danger", {
    due, level: close.t - now <= DANGER_NEARER ? 1 : 0,
    facts: { object: o.id, name: o.name, touch: close.distance < 3 ? "yes" : "no", ...l.danger.facts },
    proposal: l.danger.proposal,
  });
}

/**
 * Quarters (quarters.md): with a boarding or the great guns at a mark in hand and the ship not at quarters, he asks a minute on
 * whether to beat to quarters; at quarters, with nothing engaged and no boarders across, whether to
 * beat the retreat. Each is asked once (its nature is the captain's objective), and a new spell at
 * quarters is a new matter.
 */
function quartersChecks(world: World): Seen[] {
  const ex = trialInHand(world), q = ours(world).quarters;
  if (!q) {
    // Struck by an enemy's shot, not at quarters (playtest 2026-12-11: twelve killed, and he never asked). Asked at
    // once, once for the spell: the matter is the first shot of it, and a spell ends with two minutes unhit.
    const me = ours(world), log = me.rulings?.log ?? [];
    // Told no, he does not ask again of the same enemy at every lull in her fire, but of another, or once she floats (a night's play, 2027-01-01: seven times in an hour on the sand).
    const no = world.officers.noQuarters, afloat = !me.ship.aground && me.clearSince === undefined;
    if (no?.aground && afloat) delete world.officers.noQuarters;
    const refused = world.officers.noQuarters?.by ?? [], recent = log.filter((r) => r.by !== me.id && r.t >= world.t - UNDER_FIRE && !refused.includes(r.by));
    if (recent.length) {
      let first = recent[0]!.t;
      for (let i = log.length - 1; i >= 0; i--) { const r = log[i]!; if (r.by === me.id || r.t > first) continue; if (first - r.t > UNDER_FIRE) break; first = r.t; }
      const id = recent[recent.length - 1]!.by, by = world.ships.find((v) => v.id === id);
      return [noticed("to-quarters", { grace: 0, facts: { fire: "yes", by: id, name: by?.ship.name ?? "the enemy" }, matter: `fire ${first}`, proposal: { kind: "quarters", beat: "to" } })];
    }
    // A vessel to board, or a mark for the great guns (gunnery.md, D6).
    const id = ex?.kind === "board" && !ex.progress.taken ? ex.boarding.vessel : ex?.kind === "mark" && !ex.progress.finished ? ex.mark.target : null;
    if (!ex || !id) return [];
    const o = world.objects.find((x) => x.id === id);
    return [noticed("to-quarters", { grace: TO_QUARTERS_GRACE, facts: { object: id, name: o?.name ?? id }, matter: ex.trial, proposal: { kind: "quarters", beat: "to" } })];
  }
  delete world.officers.noQuarters;
  const rakes = clearedForAction(world) ? rakesComing(world) : [];
  const fight = clearedForAction(world) ? [...rakes, ...rakes.map((r) => rakeOfficer(world, r)), heelAgainstGuns(world), beyondGoodWork(world)].filter((x): x is Seen => x !== null) : [];
  const fighting = fightingSail(world);
  if (fighting) fight.push(fighting);
  const allowance = allowanceFired(world);
  if (allowance) fight.push(allowance);
  if (engaged(world) || world.grapple?.phase === "boarding" || enemyInSight(world) || batteryInReach(world)) return fight;
  // Among an enemy fleet by night they stay at quarters, whether or not a light is in sight just now (night-fleet.ts).
  if (world.nightFleet && !world.nightFleet.ended) return fight;
  // Still firing, the retreat waits until the guns have ceased.
  if (allowance?.proposal || fight.some((x) => x !== allowance)) return fight;
  const quarry = world.exercise?.kind === "board" && world.exercise.progress.taken ? world.objects.find((x) => x.id === (world.exercise as { boarding: { vessel: string } }).boarding.vessel) : null;
  return [...fight, noticed("stand-down", { facts: quarry ? { taken: quarry.name } : {}, matter: String(q.since), proposal: { kind: "quarters", beat: "retreat" } })];
}
const TO_QUARTERS_GRACE = 60; // s

/** A battery that can still be served, within its reach of us: something to engage (T90: the retreat offered under Erquy's guns). */
function batteryInReach(world: World): boolean {
  const me = ours(world);
  return (world.batteries ?? []).some((b) => b.silenced === undefined && canServe(b) && rangeTo(me.ship, b) <= BATTERY_REACH);
}

/**
 * The carpenter presses for men (real-damage.md, step 4b; the user, 2026-12-10): at a sounding that finds
 * the well gaining by more than GAINING, with the pumps not fully manned, the first lieutenant puts it to
 * the captain; again at each sounding while it keeps rising. The men stay where they are until he says yes.
 */
function pumpsChecks(world: World): Seen[] {
  const me = ours(world), s = me.rulings?.sounded;
  if (world.damage !== "real" || !s || !s.rising || world.t - s.t >= SOUND_S) return [];
  if (menAtPumps(me) >= fullPumpCrew(me.cls)) return [];
  // Whom he would send (T131): the hands to spare, with the sail trimmers that can be spared, if they will do; else the
  // after guns' crews, and yes takes them from the guns as asked.
  const need = fullPumpCrew(me.cls) - menAtPumps(me), spare = surplusLeft(me), free = spare + trimmersFree(me);
  const whom = !atQuarters(world) ? "the watch" : spare >= need ? "the hands to spare" : free >= need ? "the hands to spare and some of the sail trimmers" : "the after guns' crews";
  return [noticed("pumps-wanted", {
    due: world.t,
    facts: { well: wellDepth(s.feet), whom, ...(s.rising > 1 ? { again: "yes" } : {}) },
    matter: String(s.t),
    proposal: whom === "the after guns' crews" ? { kind: "pumps", from: "guns" } : { kind: "pumps" },
  })];
}

/**
 * The carpenter begs for hands (the-convoy-orders.md, 7; the user: "only by order, but the carpenter or an
 * officer or sailmaker notices and begs for more crew"): a shot hole he cannot come at, with no sail fothered
 * over it; or a mast wounded and not fished. The first lieutenant puts it to the captain, naming whom he would
 * send: the hands to spare if they will do, else the after guns' crews, or the watch not at quarters.
 */
function handsChecks(world: World): Seen[] {
  const me = ours(world);
  if (world.damage !== "real") return [];
  // No hands left to give, he does not offer them (T83, item 6).
  if (menToSpare(world, me) <= 0) return [];
  // Whom he would send (T131): the hands to spare, then the sail trimmers she can spare; past them, he names the after
  // guns' crews, and yes takes them from the guns (`fromGuns`) without asking twice.
  const whomFor = (men: number) => !atQuarters(world) ? "of the watch" : spareFor(me, men) ? "of the hands to spare"
    : surplusLeft(me) + trimmersFree(me) >= men ? "of the hands to spare and the sail trimmers" : "from the after guns' crews";
  const fromGuns = (whom: string) => (whom === "from the after guns' crews" ? { from: "guns" as const } : {});
  // From the guns, he names the pairs it would leave without a crew (T147, fault 10), as yes will: the same plan.
  const leaves = (whom: string, men: number): Record<string, string> => {
    if (whom !== "from the after guns' crews") return {};
    const spare = surplusLeft(me), plan = planGuns(me, men - spare, undefined, false, spare);
    return { guns: String(men - spare), pairs: String(plan.silenced), madeUp: String(madeUpOf(plan.filled)) };
  };
  const whom = whomFor(FOTHER_MEN);
  // Work whose men the captain sent back to the guns (T96 item 4) is not offered again while she is at quarters.
  const stood = (id: string) => !!me.repairs?.stood?.includes(id);
  const holes = (me.rulings?.holes ?? []).filter((h) => h.unreachable && h.fothered === undefined && h.plugged === undefined);
  // The pumps first: he asks to fother once the well has been sounded since the hole, and the pumps are
  // fully manned or the water is not rising.
  const s = me.rulings?.sounded;
  const sounded = !!s && holes.some((h) => s.t >= h.at) && (!s.rising || menAtPumps(me) >= fullPumpCrew(me.cls));
  if (holes.length && sounded && !partyOf(me, "fother") && !stood("fother")) {
    return [noticed("hands-wanted", { due: world.t, facts: { work: "leak", holes: String(holes.length), whom, ...leaves(whom, FOTHER_MEN) }, matter: `leak:${holes.length}`, proposal: { kind: "repair", what: "leak", ...fromGuns(whom) } })];
  }
  const rig = (me.rulings?.cut.length ?? 0) + (me.rulings?.stays?.length ?? 0);
  if (rig >= 2 && !partyOf(me, "rigging") && !stood("rigging")) {
    const by = whomFor(RIGGING_MEN);
    return [noticed("hands-wanted", { due: world.t, facts: { work: "rigging", pieces: String(rig), whom: by, ...leaves(by, RIGGING_MEN) }, matter: "rigging", level: Math.floor((rig - 2) / 3), proposal: { kind: "repair", what: "rigging", ...fromGuns(by) } })];
  }
  // The sailmaker (ticket T7): two or more sails sent down to him and waiting.
  const sails = sailmakerQueue(me).length;
  if (sails >= 2 && !partyOf(me, "sails") && !stood("sails")) return [noticed("hands-wanted", { due: world.t, facts: { work: "sails", sails: String(sails), whom }, matter: "sails", level: sails - 2, proposal: { kind: "repair", what: "sails", ...fromGuns(whom) } })];
  const reported = (sec: string) => !untold(me, (f) => f.what === "mast" && f.mast === me.cls.sections.find((x) => x.id === sec)?.mast);
  // A mast to fish only below FISH_BELOW of its strength (T105: twelve men from the guns for a mast at 0.99).
  const mast = Object.keys(me.ship.wounded ?? {}).find((sec) => me.ship.wounded![sec]! < FISH_BELOW && !me.repairs?.fished?.includes(sec) && !partyOf(me, `fish:${sec}`) && !stood(`fish:${sec}`) && reported(sec));
  if (mast) return [noticed("hands-wanted", { due: world.t, facts: { work: "mast", mast: sectionName(mast), whom }, matter: `mast:${mast}`, proposal: { kind: "repair", what: "mast", section: mast, ...fromGuns(whom) } })];
  return [];
}

/**
 * At the mark, the last shot allowed fired (the user's UAT, 2026-12-10): no shot after it is counted. He
 * says so at once; with the guns still firing he offers to cease fire, and with none firing he only says it.
 */
function allowanceFired(world: World): Seen | null {
  const ex = world.exercise;
  if (ex?.kind !== "mark" || ex.progress.lastFlight === undefined) return null;
  const me = ours(world), st = gunsOf(me);
  return noticed("allowance-fired", {
    due: world.t,
    facts: { shot: String(shotAllowed(me) ?? ex.progress.fired) },
    matter: `${ex.trial} allowance`,
    proposal: st.fire || st.broadside ? { kind: "cease-fire" } : null,
  });
}

/** A spell under fire: an enemy's shot struck us within this (s). */
const UNDER_FIRE = 120;

/** He waits this long (s) to see the heel is steady before he speaks of it: a fight moves faster than the sail's usual matters. */
const HEEL_GRACE = 20;

const POINTS_WORDS = ["", "a point", "two points", "three points", "four points", "five points", "six points", "seven points", "eight points", "nine points", "ten points", "eleven points", "twelve points"];

/**
 * The rakes the master warns of, the ship we fight first, then any other enemy able to rake us (T171, 4): a consort of
 * hers crossing our stern while we look to her. In an exercise there is only the ship we fight.
 */
function rakesComing(world: World): Seen[] {
  const fought = enemyOf(world), me = ours(world);
  const others = world.exercise ? [] : world.ships.filter((v) => v !== fought && ableToRake(world, me, v));
  const foes = fought ? [fought, ...others] : others;
  return foes.map((v) => rakeComing(world, v, foes, v === fought)).filter((x): x is Seen => x !== null);
}

/**
 * In a fight, the master (gunnery.md, section 8; D10): she will cross our bow or stern
 * within the minute and rake us, by dead reckoning, or rakes us now. He proposes the turn that brings
 * her abeam, the nearer way she will lie with the water for it: our broadside toward her, and our bow and stern away.
 *
 * `foes` is every enemy able to rake us (T171, 4), and `fought` whether she is the one we fight. The two turns that bring
 * her abeam are opposite headings, so another of them who would rake us on the one would on the other, by the other end:
 * neither is the safer. From the ship we fight he proposes the turn still, and says what it costs. From another he only
 * warns, and likewise when the turn would give up our own rake in hand.
 */
function rakeComing(world: World, her: Vessel, foes: readonly Vessel[], fought: boolean): Seen | null {
  const me = ours(world);
  // Our own rake of her in hand: the turn he would propose gives it up (the coordinator's default 6, 2026-12-19).
  const spec = me.order?.spec;
  if (spec?.kind === "chase" && spec.how === "rake" && spec.target === her.id && !me.order!.rake?.done) return null;
  const seen = sightOf(world, me, her);
  if (!seen || seen.lost !== undefined) return null; // he speaks only of a ship in sight
  const f = factsOf(sightOf(world, me, me)!, seen, { from: world.wind.meanDir, kn: toKnots(world.wind.meanSpeed) }, world.t);
  const rake = f.sheRakes ?? f.sheWillRake;
  if (!rake || (!fought && f.sheRakes && f.herSide && !ableToRake(world, me, her, f.herSide))) return null;
  const inHand = spec?.kind === "chase" && spec.how === "rake" && !me.order!.rake?.done;
  /** Another enemy in sight who would rake us on a heading, and across which end. */
  const openTo = (h: number) => {
    for (const o of foes) {
      const at = o === her ? null : sightOf(world, me, o);
      if (!at || at.lost !== undefined || Maths.hypot(at.x - me.ship.x, at.y - me.ship.y) > reachOf(o.cls).long) continue;
      const end = rakeOf(at, { ...me.ship, heading: h });
      if (end && ableToRake(world, me, o, sideBearing(at, me.ship) ?? undefined)) return { opens: end, to: spokenName(world, o.id) ?? o.ship.name };
    }
    return null;
  };
  // Turning from a rake by the captain's yes: from hers, the master keeps her abeam himself, and asks no more while he can
  // (dodge.ts); from another's, the turn away from hers would undo it, and he only warns.
  const step = me.crew.station?.dodge, from = spec?.kind === "steer" && spec.forS !== undefined ? spec.rake : step && world.t < step.until ? step.rake : undefined;
  const all = beamTurns(world, me, seen), turns = all.filter(({ h }) => (from === undefined || from === her.id) && (fought || !(inHand || openTo(h))));
  if (turns.length && from === her.id) return null;
  const best = turns[0], cost = best && fought ? openTo(best.h) : null;
  // Turned already from another who would have us again on the turn from her: it is the one or the other, and he says so, once for both.
  const either = all[0] && foes.find((o) => {
    const at = o !== her && me.quarters?.rakes?.[o.id] === "turned" && ableToRake(world, me, o) ? sightOf(world, me, o) : null;
    return !!at && at.lost === undefined && rakedOn(world, me, at, all[0]!.h);
  });
  const n = best ? Math.min(POINTS_WORDS.length - 1, Math.max(1, Math.round(Math.abs(best.turn) / POINT))) : 0;
  return noticed("rake-coming", {
    due: world.t, // within the minute: no time to wait and see
    // One matter for the one ship, whichever end and whether coming or now: told no, he does not ask again a
    // minute later because she has come on to rake us (playtest 2026-12-11).
    // The ship we fight is one he may mean to close; asked of her already in this fight, he asks again in fewer words (T261).
    facts: { name: spokenName(world, her.id) ?? her.ship.name, rake, now: f.sheRakes ? "yes" : "no", ...(fought ? { fought: "yes" } : {}), ...(me.quarters?.rakes?.[her.id] ? { again: "yes" } : {}), ...(best ? { alter: `${POINTS_WORDS[n]} to ${best.turn > 0 ? "starboard" : "larboard"}` } : {}), ...cost, ...(either ? { either: spokenName(world, either.id) ?? either.ship.name, eitherId: either.id } : {}) },
    matter: her.id,
    proposal: best ? { kind: "steer", heading: Math.round(best.h), rake: her.id } : null,
  });
}

/**
 * An officer to the guns she will rake (T139, 3; the-remedies.md's proposal, accepted), behind --nerve: offered with the
 * master's warning when that end has no officer sent to it. Each division has its own officer already (K2's baseline),
 * so the one sent goes "as well".
 */
function rakeOfficer(world: World, rake: Seen | null): Seen | null {
  const me = ours(world);
  if (!rake || !world.nerve || !me.nerve) return null;
  const end = rake.facts.rake === "stern" ? "stern" : "bow", to = end === "stern" ? "after guns" : "forward guns";
  const o = officerToSend(world, me, to);
  if (!o) return null;
  return noticed("rake-officer", {
    due: world.t,
    facts: { from: end === "stern" ? "astern" : "ahead", officer: o.name, to },
    matter: `${rake.matter}:${end}:${me.quarters?.since ?? 0}`,
    proposal: { kind: "rally", deck: { kind: "rally", how: "officer", to, who: o.who } },
  });
}

/**
 * The sails she hauls up or takes in for action (T125; docs/references/fighting-sail.md): the courses, kept out of the
 * guns' flash and off the deck, and the topgallants and royals, which want men aloft. A brig, whose boom mainsail is
 * her main lower sail, hauls up only her fore course. Those of them set or being set.
 */
export function fightingSailOff(v: Vessel): { courses: string[]; light: string[] } {
  const meant = sailsInHand(v.crew.sails, v.ship, v.cls);
  const set = (id: string) => meant[id]?.stage === "set" && !v.ship.sails[id]?.lost && !v.ship.sails[id]?.split;
  const courses = fightingCourses(v.cls).filter(set);
  const light = v.cls.sails.filter((s) => /-(?:topgallant|royal)$/.test(s.id) && set(s.id)).map((s) => s.id);
  return { courses, light };
}

/**
 * The master (T125): at quarters, an armed enemy of war within a mile and closing, and her courses set, he offers to
 * haul them up and take in the topgallants. Not in light airs, not working for the weather gauge, and not in chase of
 * one who runs from us (the courses are her speed). Asked once a fight.
 */
function fightingSail(world: World): Seen | null {
  const me = ours(world), q = me.quarters;
  if (!q || beaufortForce(toKnots(world.wind.meanSpeed)) <= 1) return null;
  const { courses, light } = fightingSailOff(me);
  if (!courses.length) return null;
  // Once a fight (T147, fault 2): asked once, he does not ask again, whatever came of it; open, it stands.
  if (q.sailAsked && world.officers.inquiry?.kind !== "fighting-sail") return null;
  const near = closingFoe(world);
  if (!near) return null;
  const sails = [...courses, ...light], fore = courses.length === 1 && courses[0] === "fore-course";
  // How near she is, as he says it: within a mile, within half a mile, or close aboard (T147: "within a mile" was said
  // of a ship half a cable off).
  const within = near.range <= CLOSE_ABOARD ? "close" : near.range <= HALF_MILE ? "half" : "mile";
  return noticed("fighting-sail", {
    due: world.t,
    facts: { name: spokenName(world, near.v.id) ?? near.v.ship.name, light: light.length ? "yes" : "no", fore: fore ? "yes" : "no", within },
    matter: `fight ${q.since}`,
    // A brig's one course named as one (T147).
    proposal: { kind: "handle-sail", work: "clew-up", sails, name: `${fore ? "the fore course" : "the courses"}${light.length ? " and the topgallants" : ""}` },
  });
}

/**
 * The armed enemy nearest us, within FIGHTING_SAIL_RANGE and closing, as our people see her, for the master's fighting
 * sail: not one in chase of whom we stand as she runs, and none while we work for the weather gauge. Her range (m).
 */
export function closingFoe(world: World): { v: Vessel; range: number } | null {
  const me = ours(world), spec = me.order?.spec;
  if (spec?.kind === "keep-station" && spec.weather) return null;
  const mine = sightOf(world, me, me);
  if (!mine) return null;
  const wind = { from: world.wind.meanDir, kn: toKnots(world.wind.meanSpeed) };
  let near: { v: Vessel; range: number } | null = null;
  for (const v of world.ships) {
    if (!armedEnemy(world, me, v) || world.convoy?.vessels.some((c) => c.id === v.id && c.role === "merchant")) continue;
    const seen = sightOf(world, me, v);
    if (!seen || seen.lost !== undefined) continue;
    const f = factsOf(mine, seen, wind, world.t);
    if (f.range > FIGHTING_SAIL_RANGE || f.closingKn <= 0) continue;
    // In chase of her as she runs: her way carries her from us.
    const chasing = (spec?.kind === "chase" && spec.how !== "rake" || spec?.kind === "make-for") && spec.target === v.id;
    if (chasing && seen.east * (seen.x - mine.x) + seen.north * (seen.y - mine.y) > 0) continue;
    if (!near || f.range < near.range) near = { v, range: f.range };
  }
  return near;
}

/**
 * In a fight, the master: she heels so that the guns of the side bearing on her, run out, cannot be
 * raised enough to reach her (tactics.ts, heelAgainst). He proposes the next sail down the ladder.
 */
/** Beyond our guns' good work by more than this share of it, he says so; and he offers to close to this share of it. ESTIMATES. */
export const BEYOND_GOOD_WORK = 0.1, CLOSE_WITHIN = 0.95;
/** He waits this long beyond it before he speaks (s), and asks again each ten minutes it holds. */
const BEYOND_GRACE = 60, BEYOND_AGAIN = 600;

/**
 * Firing as they bear at a vessel beyond the range at which most of our broadside does good work (T96, item 4; the
 * user's fight with the Vigilante from three and a half to four and a half cables, our carronades good to three and a
 * third): the first lieutenant says so, and offers to close her to within it, on the beam she lies on.
 */
/** She is under an order that closes the vessel `id`: a station on her, making for her, chasing or laying her aboard. */
export function closingOn(world: World, id: string): boolean {
  const v = ours(world);
  // The pilot has turned her clear of a shoal, and goes after her again when there's water for it (sortie-pilot.ts).
  const spec = world.sortie?.ground?.spec ?? (v.order?.status === "active" ? v.order.spec : undefined);
  return !!spec && (spec.kind === "keep-station" || spec.kind === "make-for" || spec.kind === "chase" || spec.kind === "lay-aboard") && spec.target === id;
}

function beyondGoodWork(world: World): Seen | null {
  const me = ours(world), st = gunsOf(me);
  if (st.fire !== "as-they-bear" || !st.target) return null;
  // The captain has said to fire only within effective range (T96 item 4): the guns hold beyond it, nothing to tell.
  if (st.free?.within === "effective") return null;
  const her = world.ships.find((v) => v.id === st.target && v !== me);
  if (!her) return null;
  // Run ashore by her own people, who have left her: he has said himself that we have done with her (T276).
  if (world.sortie?.ships.some((x) => x.id === her.id && x.ashore !== undefined)) return null;
  // Already ordered to close her (his own offer taken, or making for her): nothing to propose while she closes
  // (the agent's UAT, 2026-12-19: asked again two minutes after the yes).
  if (closingOn(world, her.id)) return null;
  const held: Partial<Record<ShotKind, number>> = {};
  for (const s of Object.values(st.state)) { const h = s.busy?.load?.shot ?? s.loaded?.shot; if (h) held[h] = (held[h] ?? 0) + 1; }
  const shot = (Object.entries(held) as [ShotKind, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "round";
  // Her rig so cut that he would have her haul off and refit: he does not ask to close as well, unless the captain has said no to that.
  if (me.order?.spec.kind === "refit" && me.order.status === "active") return null;
  if (refitWanted(world, me) && !pressing(world, me) && !Object.values(world.officers.memory).some((r) => r.kind === "refit-wanted" && !r.accepted)) return null;
  const good = goodWork(me, shot), range = rangeTo(me.ship, her.ship);
  if (!good.m || range <= good.m * (1 + BEYOND_GOOD_WORK)) return null;
  // Beyond every gun's reach none fires, and there is nothing to warn of (the user's journal replayed: a mile and a half off).
  if (!(me.cls.armament ?? []).some((g) => !st.state[g.id]?.dismounted && withinWill(g, range))) return null;
  const close = Math.max(0.5, Math.floor((good.m * CLOSE_WITHIN) / (CABLE / 2)) / 2) * CABLE;
  const beam = relativeBearing(her.ship, me.ship) < 0 ? -90 : 90;
  return noticed("beyond-good-work", {
    grace: BEYOND_GRACE,
    facts: { name: her.ship.name, range: reachWords(range), good: reachWords(good.m), guns: good.kind?.carronade ? "carronades" : "guns", close: reachWords(close) },
    matter: `${her.id}:${Math.floor(world.t / BEYOND_AGAIN)}`,
    proposal: { kind: "keep-station", target: her.id, name: her.ship.name, mode: "station", at: { bearing: beam, range: close } },
  });
}

function heelAgainstGuns(world: World): Seen | null {
  const her = enemyOf(world);
  if (!her) return null;
  const me = ours(world), range = rangeTo(me.ship, her.ship);
  if (range > reachOf(me.cls).long) return null;
  const side = sideBearing(me.ship, her.ship);
  if (!side) return null;
  const st = gunsOf(me);
  if (!(me.cls.armament ?? []).some((g) => g.side === side && st.state[g.id]?.want === "run-out" && !st.state[g.id]?.dismounted)) return null;
  if (heelAgainst(me.cls, me.ship.heel, side, range) !== "short") return null;
  const ladder = me.cls.sailLadder, now = presetSet(me.ship, me.cls), at = now ? ladder.indexOf(now) : -1;
  const lower = at >= 0 && at + 1 < ladder.length ? ladder[at + 1]! : null;
  return noticed("heel-against", {
    grace: HEEL_GRACE,
    facts: { side, name: her.ship.name, proposed: lower ?? "" },
    matter: side,
    proposal: lower ? { kind: "make-sail", preset: lower } : null,
  });
}

/**
 * At quarters, the forecast runs her aboard of the vessel engaged hard: a blow the exercise would
 * judge hard, which costs fifteen minutes (quarters.md). He proposes shivering a topsail to take
 * the way off her: the main, else the next not shivering already; failing that, heave to.
 */
function comingUpHard(world: World, l: LieutenantState): Seen | null {
  const id = engaged(world);
  if (!id) return null;
  const now = world.t;
  const blow = l.reckoning!.events.find((e) => e.type === "Struck" && e.data?.object === id && e.data?.how === "hard" && e.t > now);
  if (!blow) return null;
  const o = world.objects.find((x) => x.id === id)!;
  const sail = (["main", "fore", "mizzen"] as const).find((g) => ours(world).ship.trim[g].mode === "auto");
  const due = Math.min(Math.max(blow.t - WARN_AHEAD, l.orderAt + SEE_FOR_HIMSELF), blow.t - WARN_AT_ONCE);
  return noticed("coming-up-hard", {
    due, level: blow.t - now <= DANGER_NEARER ? 1 : 0,
    facts: { object: id, name: o.name, speedKn: Number(blow.data!.speedKn).toFixed(1) },
    proposal: sail ? { kind: "shiver", groups: [sail], name: `the ${sail} topsail` } : { kind: "heave-to" },
  });
}

/**
 * What he would propose: a mark of the course still to come rounded by the master on its proper
 * side; the master to sail the course, if it is a buoy of the next line or gate; otherwise the smallest
 * alteration (a point or two, away from it first) that his reckoning shows clearing it; failing that,
 * heave to.
 */
function proposalFor(world: World, id: string, passAt: number): { proposal: OrderSpec; facts: Record<string, string> } {
  const next = nextWaypoint(world);
  const o = world.objects.find((x) => x.id === id)!;
  const ex = world.exercise;
  if (next && ex?.kind === "course") {
    const c = ex.course, p = ex.progress;
    // A mark still to be rounded: rounded on its proper side, which also keeps her clear of it.
    const leg = c.legs.slice(p.started ? p.leg : 0).find((l) => l.kind === "mark" && l.mark === id);
    if (leg?.kind === "mark") return { proposal: { kind: "round", mark: id, name: o.name, side: leg.side }, facts: { side: leg.side } };
    const ends: string[] = next.kind === "line" ? (p.started ? c.finish : c.start) : next.kind === "gate" ? (c.legs[next.leg] as { ends: [string, string] }).ends : [];
    if (ends.includes(id)) return { proposal: { kind: "sail-course" }, facts: {} };
  }
  const helm = ours(world).crew.helm.order;
  const windDir = world.wind.meanDir + world.wind.veer;
  const base = helm.kind === "course" ? helm.heading : helm.kind === "wind" ? norm360(windDir - helm.twa) : ours(world).ship.heading;
  const rel = relativeBearing(ours(world).ship, o);
  const away = rel >= 0 ? -1 : 1; // alter away from it first
  for (const points of [away, -away, 2 * away, -2 * away]) {
    const heading = norm360(base + points * POINT);
    if (Math.abs(norm180(windDir - heading)) < ours(world).crew.weatherliness.closeHauledTwa) continue; // she won't lie it
    const c = cloneWorld(world);
    c.officers.enabled = false;
    issueOrder(c, { kind: "steer", heading });
    const f = reckon(c, Math.min(RECKON_HORIZON, passAt - world.t + 60));
    if (f.closest.every((x) => x.distance >= (x.object === id ? 2 : 1) * DANGER_CLEARANCE)) {
      const n = Math.abs(points);
      return { proposal: { kind: "steer", heading }, facts: { alter: `${n === 1 ? "a point" : "two points"} to ${points > 0 ? "starboard" : "larboard"}` } };
    }
  }
  return { proposal: { kind: "heave-to" }, facts: {} };
}

const bearingFrom = (world: World, p: { x: number; y: number }) => bearingTo(ours(world).ship, p);
const windDirOf = (world: World) => world.wind.meanDir + world.wind.veer;

/** The order that sees to the course from here: the master to sail it, or to bring her to by the station. */
function courseProposal(world: World, next: Waypoint): OrderSpec {
  return next.kind === "station" ? { kind: "bring-to", target: next.id, name: next.name } : { kind: "sail-course" };
}

/** His reckoning shows the next mark passed on the wrong hand, the finish crossed too soon, or the station lost. */
function forecastFailure(world: World, l: LieutenantState, next: Waypoint | null): Seen | null {
  if (!next) return null;
  const ahead = (type: string) => l.reckoning!.events.find((e) => e.type === type && e.t > world.t && e.t - world.t <= RECKON_HORIZON);
  const ex = world.exercise!;
  if (next.kind === "mark") {
    const wrong = ahead("WrongSide") ?? wrongHand(world, l.reckoning!, next);
    if (wrong) {
      // Beating up to it short of its lay line, she can hold her board and tack to fetch it: his words are a warning
      // about the board she is on. Past the lay line, or close aboard, the matter is worse and he asks again (T68).
      const board = shortOfIt(world, next);
      return noticed("wrong-side", {
        grace: FAILURE_GRACE, notBefore: wrong.t - FAILURE_AHEAD, level: (board ? 0 : 1) + lastChance(world, wrong.t),
        facts: { object: next.id, name: next.name, side: next.side!, ...(board ? { board: "short" } : {}) },
        proposal: { kind: "round", mark: next.id, name: next.name, side: next.side! },
      });
    }
  }
  if (ex.kind === "course" && ex.progress.started) {
    const early = ahead("FinishEarly");
    if (early) {
      return noticed("finish-early", {
        grace: FAILURE_GRACE, notBefore: early.t - FAILURE_AHEAD, level: lastChance(world, early.t),
        facts: { object: next.id, name: next.name, what: next.kind === "gate" ? "pass" : "round" },
        proposal: next.kind === "mark" ? { kind: "round", mark: next.id, name: next.name, side: next.side! } : { kind: "sail-course" },
      });
    }
  }
  if (ex.kind === "station" && ex.progress.heldFor > 0 && !ex.progress.finished) {
    const lost = ahead("StationLost");
    if (lost) {
      return noticed("losing-station", {
        grace: 30, notBefore: lost.t - FAILURE_AHEAD, level: lastChance(world, lost.t),
        facts: { object: next.id, name: next.name, inSeconds: String(Math.round(lost.t - world.t)), within: distanceWords(ex.station.within) },
        proposal: { kind: "bring-to", target: next.id, name: next.name },
      });
    }
  }
  return null;
}

const lastChance = (world: World, at: number) => (at - world.t <= LAST_CHANCE ? 1 : 0);

/** Beating up to the mark, short of its lay line (the master's, T64): she can hold her board and still tack to fetch it. */
function shortOfIt(world: World, next: Waypoint): boolean {
  const ex = world.exercise, o = ours(world);
  if (ex?.kind !== "course") return false;
  if (Math.abs(norm180(windDirOf(world) - o.ship.heading)) > o.crew.weatherliness.closeHauledTwa + POINT / 2) return false; // not beating
  return shortOfLayLine(o.crew, o.ship, envOf(world, o.ship), next, ex.course.clearance);
}

/** Passing abeam of a mark this close counts as passing it (m); farther off, she is not passing it at all. */
const PASSING = 4 * 185.2;

/**
 * Where his reckoning carries her abeam of the next mark, within PASSING of it: if the mark is then
 * on her wrong hand, she will pass it on the wrong side. (A pass that sails on never crosses the
 * rounding ray, so the course's own WrongSide event comes only if she turns back.) A pass within
 * twice the danger clearance is too close to call: his guessed gusts could put her either side.
 */
function wrongHand(world: World, r: Forecast, next: Waypoint): { t: number } | null {
  // Only his forecast track: her present position is not on it (his gusts are a guess), and mixing the
  // two over a step or two would give her a false heading.
  const pts = r.track.filter((p) => p.t > world.t);
  let best = { d: Infinity, i: -1 };
  for (let i = 0; i < pts.length; i++) {
    const d = Maths.hypot(pts[i]!.x - next.x, pts[i]!.y - next.y);
    if (d < best.d) best = { d, i };
  }
  if (best.i < 1 || best.i >= pts.length - 1 || best.d > PASSING) return null; // not abeam ahead of her within his horizon
  if (best.d < 2 * DANGER_CLEARANCE) return null; // too close to call the side: that is danger, not the wrong hand
  const a = pts[best.i - 1]!, b = pts[best.i + 1]!;
  const cross = (b.x - a.x) * (next.y - a.y) - (b.y - a.y) * (next.x - a.x); // > 0: the mark is to her left
  const hand = cross > 0 ? "larboard" : "starboard";
  return hand === next.side ? null : { t: pts[best.i]!.t };
}

/**
 * Beating to the next mark or gate, she has stood on past the lay line: the other tack would fetch
 * it with room to spare, so every minute more on this one is ground lost. The lay line is the
 * master's own (crew/master.ts): the angle she makes good close-hauled.
 */
function overstood(world: World, next: Waypoint | null): Seen | null {
  if (!next || (next.kind !== "mark" && next.kind !== "gate")) return null;
  const ex = world.exercise!;
  if (ex.kind !== "course" || !ex.progress.started) return null;
  if (Maths.hypot(next.x - ours(world).ship.x, next.y - ours(world).ship.y) < OVERSTOOD_NEAR) return null;
  const { closeHauledTwa, madeGoodTwa } = ours(world).crew.weatherliness;
  const windDir = windDirOf(world);
  const twa = norm180(windDir - ours(world).ship.heading);
  // Once he has it in mind, each test clears only with a margin, so a gust that lets her fall off a little does not.
  const was = world.officers.findings.some((f) => f.kind === "overstood");
  if (Math.abs(twa) > closeHauledTwa + (was ? POINT : POINT / 2)) return null; // not beating
  const rel = norm180(bearingFrom(world, next) - windDir);
  if (Math.abs(rel) > (was ? 120 : 100)) return null; // it is not to windward
  const beyond = Math.sign(twa) * rel - madeGoodTwa;
  if (beyond <= (was ? OVERSTOOD_BY / 2 : OVERSTOOD_BY)) return null;
  const tack = twa > 0 ? "starboard" : "larboard";
  // Each point and a half more she has stood on past the lay line is a level worse, and his words grow with it.
  const level = beyond < 1.5 * POINT ? 0 : beyond < 3 * POINT ? 1 : 2;
  return noticed("overstood", {
    grace: OVERSTOOD_GRACE, level, matter: `${next.id} ${tack}`,
    facts: { object: next.id, name: next.name, tack, far: String(level) },
    proposal: { kind: "tack" },
  });
}

/** The clock running and she makes little or no ground toward where she is to go next. */
function notMakingGround(world: World, l: LieutenantState, next: Waypoint | null): Seen | null {
  const ex = world.exercise;
  const running = ex && !ex.progress.finished && ex.progress.started;
  if (!next || !running) { l.progress = null; return null; }
  if (ex.kind === "station") {
    const s = ex.station, o = world.objects.find((x) => x.id === s.object)!;
    if (Maths.hypot(o.x - ours(world).ship.x, o.y - ours(world).ship.y) <= s.within) { l.progress = null; return null; } // on her station
  }
  const bearing = bearingFrom(world, next);
  const best = bestMadeGoodKn(world, bearing);
  if (best === null || best <= 0.1) return null;
  const now = madeGoodKn(world, bearing) / best;
  const dt = 0.5;
  l.progress = l.progress === null ? now : l.progress + (now - l.progress) * Math.min(1, dt / PROGRESS_SMOOTHING);
  const was = world.officers.findings.some((f) => f.kind === "not-making-ground");
  if (l.progress >= (was ? PROGRESS_OFF : PROGRESS_ON)) return null;
  const heaveTo = ours(world).crew.manoeuvre?.kind === "heave-to";
  const how = heaveTo ? "hove-to" : l.progress < 0 ? "opening" : "little";
  return noticed("not-making-ground", {
    grace: PROGRESS_GRACE,
    facts: { object: next.id, name: next.name, how }, proposal: courseProposal(world, next),
  });
}

/** 0 under TIME_STEP over; then 1, 2, 3 at one, two, four times it. */
const timeLevel = (over: number) => (over < TIME_STEP ? 0 : Math.floor(Maths.log2(over / TIME_STEP)) + 1);

/**
 * His estimate of the finish is past the time allowed. Whoever is conning her: this is the
 * captain's objective, not anyone's steering. It is a level worse for each TIME_STEP more it is
 * over, so once told no he warns again only when it has grown that much, however the course and
 * wind change meanwhile.
 */
function timeAtRisk(world: World): Seen | null {
  const ex = world.exercise;
  const running = ex && ex.limit !== null && !ex.expired && !ex.progress.finished && ex.progress.started;
  if (!running) return null;
  const est = estimateFinish(world);
  // Once he has it in mind, it clears only when the estimate comes back by a margin: it wavers with every gust.
  const slack = world.officers.findings.some((f) => f.kind === "time-at-risk") ? TIME_SLACK : 0;
  if (est === null || est <= ex.limit! - slack) return null;
  const next = nextWaypoint(world);
  const proposal: OrderSpec | null = !masterConning(world) && next ? courseProposal(world, next)
    : ours(world).sailOrder?.spec.kind !== "carry-sail" ? { kind: "carry-sail" } : null;
  return noticed("time-at-risk", {
    grace: TIME_GRACE, level: timeLevel(est - ex.limit!),
    facts: { overBy: String(Math.round(est - ex.limit!)), knots: toKnots(Maths.hypot(ours(world).ship.u, ours(world).ship.v)).toFixed(1) },
    proposal,
  });
}

/**
 * The first lieutenant offers a tow (towing.md Q7; the user, 2026-12-11): a prize of ours not sent in, or a ship
 * under our colours, that cannot make sail (every sail lost or split), near enough to pass a hawser (a cable
 * and a half, under a knot and a half between us); we towing nothing and nothing pressing us. Once for each vessel.
 */
function slowBetween(world: World, a: Vessel, b: Vessel): boolean {
  const p = groundVelocity(a.ship, streamAt(world, a.ship)), q = groundVelocity(b.ship, streamAt(world, b.ship));
  return Maths.hypot(p.east - q.east, p.north - q.north) <= PASS_SPEED_KN * KNOT;
}

/**
 * The first lieutenant offers to hail a struck vessel for her boat (T62; the user, 2026-12-14): one that has struck
 * and is not yet ours, not hailed for already, and no boat of ours to send to her; under our own colours, for under
 * any other he asks for ours first (convoy.ts). Once for each vessel.
 */
function herBoatChecks(world: World): Seen[] {
  const me = ours(world);
  if (!world.convoy || colours(me) !== nationOf(me) || boatToSend(world)) return [];
  const struck = world.convoy.vessels.filter((x) => x.state === "struck" && !x.herBoat && !boatBoundFor(world, x.id) && world.ships.some((v) => v.id === x.id));
  // Closing one of them already: he hails her when she is within hail, and speaks of no other till then.
  const closing = struck.find((x) => closingOn(world, x.id)), cv = closing ?? struck[0];
  if (!cv || (closing && rangeTo(me.ship, world.ships.find((v) => v.id === closing.id)!.ship) > HAIL)) return [];
  return [noticed("her-boat-offered", { due: world.t, facts: herBoatFacts(world, cv.id), matter: cv.id, proposal: { kind: "hail-boat", vessel: cv.id } })];
}

/** A struck vessel lies unboarded this long (s) before the first lieutenant reminds the captain of her (T83 d). */
export const PRIZE_WAIT_S = 600;
/** Nothing seen of the convoy this long (s), and he says so; again each hour more (T83 d). */
export const CONVOY_LOST_S = 3600;
/** A struck vessel within this (m) is one he would send to; beyond it she is the chase's matter (convoy.ts, POSSESSION_RANGE). */
const PRIZE_NEAR = 2 * NAUTICAL_MILE;

/** The struck escort to go back for, the chase of the other lost by the master's word (T185); null with none. */
function goBackFor(world: World): { id: string } | null {
  const l = world.officers.losing;
  if (l?.told === undefined || pursued(world)?.target !== l.vessel) return null;
  return world.convoy!.vessels.find((x) => x.role === "escort" && x.state === "struck" && x.id !== l.vessel && !x.herBoat && !x.byUsSince
    && !boatBoundFor(world, x.id) && world.ships.some((s) => s.id === x.id)) ?? null;
}

/** Closing her by the captain's order, and near: within the reach of a boat under oars. */
const BACK_TO = 5 * CABLE;
function backTo(world: World, id: string): boolean {
  const o = ours(world).order, v = world.ships.find((x) => x.id === id);
  return !!v && !!o && "target" in o.spec && o.spec.target === id && rangeTo(ours(world).ship, v.ship) <= BACK_TO;
}

/**
 * Of the boat he offers (T185): away, whom she lies by and how far off, and the boat aboard passed over for want of men;
 * and the men she carries when they are fewer than the vessel should have.
 */
function boatFacts(world: World, b: BoatChoice): Record<string, string> {
  const out: Record<string, string> = {}, me = ours(world);
  if (b.men < b.need) out.short = String(b.men);
  if (b.off === undefined || b.off < CABLE) return out;
  out.away = rangeWords(byEye(b.off / NAUTICAL_MILE));
  const by = boatOfficerOf(boatVessel(world, b.boat))?.prize, name = by && (spokenName(world, by) ?? world.ships.find((v) => v.id === by)?.ship.name);
  if (name) out.by = name;
  const few = (me.cls.boats ?? []).find((x) => x.vessel && !x.heavy && !boatVessel(world, x.id) && prizeMenOf(me.cls, x.id) < b.need);
  if (few) { out.aboard = boatName(me.cls, few.id); out.few = String(prizeMenOf(me.cls, few.id)); }
  return out;
}

/**
 * The day's object kept before the captain (T83 d; career-parson-1, a struck merchant a cable off unboarded five
 * hours, and six hours sailing away from the convoy): a struck vessel left ten minutes with no boat on its way, he
 * offers the boat, again each hour she lies; nothing of the convoy seen an hour, he says so and offers to stand
 * toward where the last of it was seen, again each hour more.
 */
/** Down again from his look into a harbour (the-captain-aloft.md): whether the captain has seen what he wanted. */
function lookChecks(world: World): Seen[] {
  const looked = lookDone(world);
  return looked === null ? [] : [noticed("leave-the-day", { due: world.t, matter: "leave-the-day", level: looked, facts: { look: world.look!.name }, proposal: { kind: "leave-the-day" } })];
}

function convoyChecks(world: World): Seen[] {
  const c = world.convoy, me = ours(world);
  if (!c || c.ended) return [];
  const out: Seen[] = [];
  const free = colours(me) === nationOf(me) && !!boatToSend(world);
  // A boat ordered to her, being hoisted out or waiting for the way to come off (the play of seed 27205), or signalled
  // to take her and not yet answering (T124), is bound for her: one rule, boatBoundFor.
  const bound = (id: string) => boatBoundFor(world, id);
  // The chase lost, and an escort lying struck behind us (T185): asked before the boat, which could not be sent from here.
  const back = goBackFor(world);
  if (back) {
    const v = world.ships.find((s) => s.id === back.id)!, name = spokenName(world, back.id) ?? v.ship.name;
    out.push(noticed("give-up-chase", {
      due: world.t, matter: `give-up:${world.officers.losing!.vessel}`,
      facts: { back: "yes", name, range: rangeWords(byEye(rangeTo(me.ship, v.ship) / NAUTICAL_MILE)) },
      proposal: { kind: "keep-station", target: back.id, name: /^the /.test(name) ? name : `the ${name}`, mode: "close", until: CABLE },
    }));
  }
  const cv = free && !back && c.vessels.find((x) => {
    const v = world.ships.find((s) => s.id === x.id);
    return x.state === "struck" && x.struckAt !== undefined && world.t - x.struckAt >= PRIZE_WAIT_S && !x.herBoat && !x.byUsSince
      && !!v && rangeTo(me.ship, v.ship) <= PRIZE_NEAR && !bound(x.id);
  });
  const boat = cv ? boatToSend(world, cv.id) : null;
  if (boat && cv) {
    const v = world.ships.find((s) => s.id === cv.id)!;
    // An escort still fighting us near by (the user's UAT, 2026-12-18: asked mid-fight with the Vigilante unbeaten):
    // he asks whether she'll keep till the escort's dealt with, and the matter grows a level when the fight is over,
    // so that a no is asked again then.
    const enemy = c.vessels.find((x) => {
      const e = world.ships.find((s) => s.id === x.id);
      return x.role === "escort" && x.believes === "enemy" && x.state !== "struck" && x.state !== "taken" && x.state !== "escaped"
        && !!e && !e.rulings?.beaten && rangeTo(me.ship, e.ship) <= PRIZE_NEAR;
    });
    out.push(noticed("prize-waiting", {
      due: world.t, matter: `prize:${cv.id}`, // Come back to her by the captain's order, he offers the boat afresh (T185).
      level: Math.floor((world.t - cv.struckAt!) / 3600) + (enemy ? 0 : 1) + (backTo(world, cv.id) ? 1 : 0),
      facts: {
        name: spokenName(world, cv.id) ?? v.ship.name, range: rangeWords(byEye(rangeTo(me.ship, v.ship) / NAUTICAL_MILE)), boat: boat.name,
        ...boatFacts(world, boat),
        ...(enemy ? { enemy: spokenName(world, enemy.id) ?? world.ships.find((s) => s.id === enemy.id)!.ship.name } : {}),
      },
      // Our colours fly already (the boat is offered only then): the colours step hoists nothing, and is the way
      // the order carries the boat to her (session.ts answers yes with the boat alone).
      proposal: { kind: "colours", show: "own", then: { how: "possess", target: cv.id, boat: boat.boat } },
    }));
  }
  // The anchorage outlasting its gale (T109): the rest of the day offered to the officers, again each hour told no.
  const quiet = leaveTheDayOffered(world);
  if (quiet !== null) {
    out.push(noticed("leave-the-day", {
      due: world.t, matter: "leave-the-day", level: quiet,
      facts: { at: tackleOf(me).some((a) => a.where === "down") ? "anchor" : "sea" },
      proposal: { kind: "leave-the-day" },
    }));
  }
  // Both escorts struck and nothing waiting for a boat (T132): shall we make for the rendezvous and let the rest go?
  if (makeForPortOffered(world)) {
    const prizes = c.vessels.filter((x) => x.state === "taken").length;
    // The day a success (T149): said as such, never above or below par.
    out.push(noticed("make-for-port", { due: world.t, matter: "make-for-port", level: 0, facts: { prizes: String(prizes), ...(dayComplete(world) ? { complete: "yes" } : {}) }, proposal: { kind: "make-for-port" } }));
  }
  const search = searchOffer(world);
  if (search) out.push(search);
  // The anchorage's one stranger is no convoy to lose (anchoring.md, Decided here 20).
  const open = c.stranger ? [] : c.vessels.filter((x) => x.state !== "taken" && x.state !== "escaped" && world.ships.some((v) => v.id === x.id));
  const book = me.known?.list ?? {};
  // His one offer to give up the search come due, he asks that, and no longer where to look for them.
  const ending = !!search && search.due! <= world.t && !world.officers.memory[matterOf(search)];
  if (!ending && open.length && !open.some((x) => book[x.id]?.deck || book[x.id]?.masthead)) {
    const seen = open.map((x) => book[x.id]).filter((k) => !!k).sort((a, b) => b!.last.t - a!.last.t)[0];
    const gone = world.t - (seen?.last.t ?? 0);
    if (gone >= CONVOY_LOST_S) {
      const base = { due: world.t, matter: "convoy", level: Math.floor(gone / 3600), facts: { hours: String(Math.floor(gone / 3600)) } };
      const bearing = seen ? bearingTo(me.ship, seen.last) : 0, heading = Math.round(seen ? layToward(world, bearing) : 0), beat = Math.abs(norm180(heading - bearing)) >= 1;
      // Steering there already, there is nothing to ask (mission-1-newcomer.md): he says how long it is, and that is all.
      const helm = me.crew.helm.order, there = !!seen && helm.kind === "course" && Math.abs(norm180(helm.heading - heading)) <= THERE_ALREADY && !(me.crew.manoeuvre && !me.crew.manoeuvre.done);
      const facts = { ...base.facts, ...(seen ? { bearing: String(Math.round(norm360(bearing))), ...(beat ? { beat: "yes" } : {}), ...(there ? { there: "yes" } : {}) } : {}) };
      out.push(noticed("convoy-lost", { ...base, facts, proposal: seen && !there ? { kind: "steer", heading } : null }));
    }
  }
  return out;
}

/** Her course within this of the one he would ask for (degrees, half a point): she is steering it. */
const THERE_ALREADY = 5.625;

/** The course for a point on this bearing: straight for it, or on the wind on the tack that points nearer, where she can't lie it. */
export function layToward(world: World, bearing: number): number {
  const wind = windDirOf(world), close = ours(world).crew.weatherliness.closeHauledTwa, off = norm180(bearing - wind);
  return norm360(Math.abs(off) >= close ? bearing : wind + (off >= 0 ? close : -close));
}

/**
 * The first lieutenant offers to muster our people to repel boarders (T82): an enemy's boarders mustering to lay us
 * aboard (press.ts, `Captain.boarding`), and ours not mustered already. Closed when they are, or she stands off.
 */
function repelChecks(world: World): Seen[] {
  const me = ours(world);
  if (me.repelling || world.handToHand?.open) return []; // in an open-sea fight he says it with what may be done (laying-on.ts, mindsOf)
  const v = world.ships.find((x) => x !== me && captainOf(x)?.boarding);
  if (!v) return [];
  return [noticed("repel-offered", { due: world.t, facts: { name: v.ship.name }, matter: v.id, proposal: { kind: "repel-boarders" } })];
}

/** A battery on ground this high (m above the water) or more is on a height (batteries.md, model 7). */
const HEIGHT_M = 20;

/**
 * Before a battery (batteries.md, model 7): within its reach, the first lieutenant says once that one on a height and
 * alarmed, or with our guns laid on it, has the advantage of us (after Sidney Smith at Erquy, 1795); the master, that one low or with no works can be
 * knocked about. Remarks: neither proposes an order.
 */
function batteryChecks(world: World): Seen[] {
  const me = ours(world), out: Seen[] = [];
  for (const b of world.batteries ?? []) {
    if (b.silenced !== undefined || !canServe(b) || rangeTo(me.ship, b) > BATTERY_REACH) continue;
    const high = b.platform - tideHeight(world, world.t, b) >= HEIGHT_M;
    const guns = (me.cls.armament ?? []).filter((g) => GUN_KINDS[g.kind]?.carronade).length * 2 > (me.cls.armament ?? []).length ? "carronades" : "guns";
    // Said once for every battery on a height, not once for each (T90: three times in one second at Erquy).
    if (high && (b.alarm || gunsOf(me).target === b.id) && !out.some((s) => s.kind === "battery-height")) out.push(noticed("battery-height", { due: world.t, facts: { name: b.name, guns }, matter: "height", proposal: null }));
    // Of a field-piece he has said already what will bear on it (shut-in.ts).
    if ((!high || b.works === "none") && !b.field) out.push(noticed("battery-low", { due: world.t, facts: { name: b.name, why: b.works === "none" ? "works" : "low" }, matter: b.id, proposal: null }));
  }
  return out;
}

function towChecks(world: World): Seen[] {
  const me = ours(world);
  if ((world.tows ?? []).some((t) => t.by === me.id || t.towed === me.id) || pressing(world, me)) return [];
  const v = world.ships.find((x) => x !== me && !x.cls.boat && (x.prize ? x.prize.sentIn === undefined : colours(x) === nationOf(me))
    && Object.values(x.ship.sails).every((s) => s.lost || s.split) && rangeTo(me.ship, x.ship) <= PASS_RANGE && slowBetween(world, me, x)
    && !(world.tows ?? []).some((t) => t.towed === x.id));
  if (!v) return [];
  return [noticed("tow-offered", { due: world.t, facts: { name: v.ship.name }, matter: v.id, proposal: { kind: "tow", what: "take", vessel: v.id } })];
}
