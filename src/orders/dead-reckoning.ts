/**
 * The master's reckoning of her own position (docs/design/the-chart-table.md, model 2; requirement
 * CR1 of captains-chart.md; the period practice in docs/references/chart-work.md).
 *
 * - **Dead reckoning,** each step: her heading by the compass, her speed through the water by the
 *   log as last hove, and her leeway as last measured from the wake, summed into a run. He does not
 *   know the current.
 * - **The log is hove** every hour, after a tack or a wear, and whenever her speed has plainly
 *   changed (by more than a knot; by a third of it, at three knots and less). The speed is read to a tenth of a knot. The leeway is measured at
 *   each heave, as the angle between her wake and her keel, to a quarter point: what Hutchinson,
 *   Moore and Bowditch say a good officer did, rather than the period rule of thumb by sail carried,
 *   which would put her nearly a mile an hour off her track on this game's hulls.
 * - **A fix** by cross bearings on two charted marks the deck has in sight, the bearings read to the
 *   degree, and only where the lines cross at 30° to 150°. The master takes one at the turn of each
 *   glass (every half hour), and the reckoning starts again from it. The captain's brief takes one
 *   too (CT4). On the bay by day the charted points of the land serve as marks, each quarter hour
 *   (T103); at night they do not, and a level opening in the dark opens with his doubt from daylight.
 * - **In the open sea nothing is drawn at random.** His error is what he cannot know (the current) and what he
 *   cannot read finer (the log's tenth, the wake's quarter point, the compass's degree).
 * - **On a coast every reading is a little out** (T220; the user's UAT, 2026-12-25: "it should vary from reading to
 *   reading, so our position remains uncertain: while giving a plausible path through the water (not jumping around on
 *   the chart)"). Each heave of the log is out by up to `LOG_OUT` of the distance and `COURSE_OUT` degrees of the course
 *   made good, and stays so until the next, so his track is straight lines laid off a little wrong; each bearing of a
 *   fix by up to `BEARING_OUT`. Drawn from the game's seed by the time, nothing taken from the world's own chances; and
 *   within what he allows for (`doubtOf`), which is why he allows it.
 *
 * Only our ship keeps a reckoning. Every other ship's belief still stands on the truth.
 */
import * as Maths from "../core/maths.ts";
import { norm180, POINT } from "../core/angles.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { chartBottom, chartSays, depthAt, tideHeight } from "../coast/coast.ts";
import { BAY_OF_SAINT_BRIEUC, PLACES, placeAt } from "../coast/places.ts";
import { lightsShow, luxAt } from "../weather/light.ts";
import { eyeOf, lightNow, momentOf, seeingFrom } from "./clarity.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
/** The hand line's length (fathoms): as lead.ts's LINE_FATHOMS, which imports this module. */
const LINE_FATHOMS = 20;
import { clockWithSeconds } from "../core/clock.ts";
import { springsRiseOf } from "../coast/streams.ts";
import { marksSeen } from "./channel.ts";
import { findsTheSet, setAllowed } from "./tide-set.ts";
import { JUDGED, PILOT_KNOWS_IT, PILOT_SET_KN, rocksShowing } from "./pilot-aboard.ts";
import { withinWords } from "../core/words.ts";
import type { GameEvent } from "./types.ts";
import { ours, seedFor, type Vessel, type World } from "./world.ts";
import { Rng } from "../core/rng.ts";

/** The ship's time is kept by a half-hour glass; the master plots her place at each turn of it. */
export const GLASS = 1800;
/** The log is hove every hour in ships of war (Falconer, Moore, Hutchinson). */
export const LOG_EVERY = 3600;
/** A change of speed the officer of the watch will heave the log for (kn): an ESTIMATE. */
const SPEED_CHANGED_KN = 1;
/** Bearings read to the degree; the two lines must cross at no less than this, and no more than its supplement (deg). */
const FIX_CUT = 30;
/**
 * The bay's charted points are borne at a finer cut than this (deg): ashore the points are few, and two points close
 * together, cut at 15°, still fix her within a cable or two from a couple of miles off (the error is worked into his
 * doubt of the fix). Decided here (T103): the buoys keep FIX_CUT, as the trials were measured with it.
 */
const COAST_CUT = 15;
/** A bearing read to the degree (rad): what a fix's doubt is worked from. */
const BEARING_READ = Math.PI / 180;
/** On a coast by day he fixes her this often (s), as well as at the glass (T103): "at least every quarter hour". */
const COAST_FIX_EVERY = 900;
/** What stands on a charted point above the ground it is on, a signal post, a fort or a church tower (m): an ESTIMATE. */
const POINT_STANDS = 10;
/** On a coast, how far out the log's distance (a share) and the course made good (deg) may be, from one heave to the next: ESTIMATES. */
const LOG_OUT = 0.035, COURSE_OUT = 2;
/** On a coast, how far out a bearing taken from a moving deck may be, beyond the degree it is read to (deg): an ESTIMATE. */
const BEARING_OUT = 1;
/** The points of a strange shore are told for certain from no farther than this (m): from beyond it, one low point is like another. */
const POINTS_TOLD = 2 * NAUTICAL_MILE;
/** He speaks of a fix by the land when he had been this unsure of her (m), and it betters that by half. */
const FIX_TOLD = 3 * CABLE;

/** What a reading is out by, -1 to 1: from the game's seed, the time and the name of the reading; nothing is drawn from the world's chances. */
const outBy = (world: World, reading: string): number => 2 * new Rng(seedFor(world.rng, `reckoning:${reading}:${Math.round(world.t)}`)).next() - 1;
const logOut = (world: World): NonNullable<Reckoned["out"]> => ({ run: LOG_OUT * outBy(world, "log"), course: COURSE_OUT * outBy(world, "course") });

/** How far back he looks for the last of daylight when a level opens in the dark (s), and in what steps. */
const DAYLIGHT_WITHIN = 24 * 3600;
const DAYLIGHT_STEP = 300;

export interface Fix {
  t: number;
  x: number;
  y: number;
  /** The two charted marks the bearings were taken of; or the one a pilot judged her place by. */
  marks: string[];
  /** What he allows at it (m): a cable, or more where the marks are far or their bearings cut fine. */
  doubt: number;
}

export interface Reckoned {
  /** Where he reckons she is (m, the world's frame: x east, y north). */
  x: number;
  y: number;
  /** The log as last hove: when, her speed (kn, to a tenth) and her leeway measured from the wake (deg, + to starboard, to a quarter point). */
  log: { t: number; kn: number; leeway: number; drift?: true };
  /** On a coast: what the log and the course are out by since the last heave (a share of the run; deg). He does not know it. */
  out?: { run: number; course: number };
  /** The last fix, if any. */
  fix: Fix | null;
  /** Where the reckoning began, and when: her departure, the known point before any fix. */
  departure?: { t: number; x: number; y: number };
  /** His own estimate of how far out he may be, from the last known point (absent: from where he began, with none). */
  doubt?: Doubt;
  /** Whether she lay fast (at anchor or aground) at the last step: the reckoning holds while she does. */
  fast?: boolean;
  /** When the log was last sung out (s); and whether it has been hove since then with nothing said of it. */
  sung?: number;
  unsung?: boolean;
  /** When he last matched a line of soundings against the chart (s). */
  lineAt?: number;
}

/**
 * The master's doubt of his reckoning (the coordinator's follow-up, 2026-12-17): the bound he would say aloud, "I'd not
 * swear to her within two miles". It is his own estimate, never worked from the truth: what he allowed at the last
 * known point, and more for every mile run by the log and every hour of a set he cannot know.
 */
export interface Doubt {
  /** When the last known point was had, and what he allowed at it (m). */
  t: number;
  base: number;
  /** The distance run by the log since then (m). */
  run: number;
  /** The seconds since then that she lay at anchor or aground, when no set carries her (the anchor is the fix). */
  held?: number;
  /** Where no directions give the streams (T224): since when a set he does not know may have carried her, if later than `t`. */
  setFrom?: number;
  /** The point: his own fix by cross bearings, the captain's departure, the land last seen by name, or where he began. */
  by: { kind: "fix" } | { kind: "departure" } | { kind: "land"; name: string } | { kind: "start" } | { kind: "lead" } | { kind: "daylight" };
}

/** Of the distance run, what a good reckoning may be out (a mile in twenty, Moore and Hutchinson's allowance): an ESTIMATE. */
const DOUBT_OF_RUN = 1 / 20;
/** The set of a tide or current he does not know, allowed for every hour (kn): an ESTIMATE for the Channel's coasts. */
const DOUBT_SET_KN = 0.2;
/**
 * On a coast whose streams no directions give (T224): the strongest he would look for off an open shore there at mean
 * springs (kn), and what may still be amiss of one he has found and allows for. ESTIMATES: SHOM's atlas has 1.3 to 1.9
 * knots off the shore between Erquy and Cape Frehel (docs/references/the-coast.md), and a Channel master looks for as much.
 */
const UNKNOWN_STREAM_KN = 2, FOUND_STREAM_KN = 0.5;
/** How long after the tide's own turn such a stream may turn (s): anything from nothing to an hour and a half, by the Pilot. */
const STREAM_LAGS = [0, 1800, 3600, 5400];

/**
 * How far a stream he does not know may have carried her since `from` (m). It runs with the tide's making and falling, so
 * by his tide tables: the height the tide has made or lost between, against its rate of rise at springs, at whichever
 * lag would have carried her farthest. Over a whole tide it brings her back.
 */
function strangeSet(world: World, from: number, to = world.t): number {
  const rise = findsTheSet(world) ? springsRiseOf(world) : 0;
  if (!rise || to <= from) return 0;
  const at = reckonedOf(world), kn = world.tideSet?.known ? FOUND_STREAM_KN : UNKNOWN_STREAM_KN;
  return kn * KNOT * Math.max(...STREAM_LAGS.map((lag) => Math.abs(tideHeight(world, to - lag, at) - tideHeight(world, from - lag, at)))) / rise;
}

/** What a set may have done to her up to `to` is put into his doubt for good, and he reckons it anew from there. */
function bankTheSet(world: World, to: number): void {
  const d = world.reckoned?.doubt;
  if (!d || !findsTheSet(world)) return;
  const from = Math.max(d.t, d.setFrom ?? d.t);
  if (to <= from) return;
  d.base += strangeSet(world, from, to);
  d.setFrom = to;
}

/** He has found the set by a look begun at `since`: what it did before that is in doubt still, and what it does from there he allows for. */
export const setLearned = (world: World, since: number): void => bankTheSet(world, since);

/** What he allows at a fix by cross bearings, or a position given him from the chart (m): a cable. */
export const FIX_DOUBT = NAUTICAL_MILE / 10;

/** His doubt of his reckoning now (m), the bound he would say aloud. */
export function doubtOf(world: World): number {
  const d = world.reckoned?.doubt;
  if (!d) return 0;
  return d.base + DOUBT_OF_RUN * d.run + (world.pilot && world.coast?.streamsUncharted ? PILOT_SET_KN : DOUBT_SET_KN) * KNOT * Math.max(0, world.t - d.t - (d.held ?? 0)) + strangeSet(world, Math.max(d.t, d.setFrom ?? d.t));
}

/**
 * The room a prudent master adds to his margins off a danger for his doubt of where she is (J7 4, the coordinator's
 * addition, 2026-12-18): half his doubt, at most a mile (m); none with no reckoning kept. Decided here: half, because
 * his doubt is a bound he would swear to, not his likeliest error; a mile at most, so that a reckoning long without a
 * fix does not keep her from every landing. The lead's own stop is not widened: the lead is not in doubt.
 */
export function doubtMargin(world: World): number {
  return Math.min(doubtOf(world) / 2, NAUTICAL_MILE);
}

/** The last known point is had: he allows `base` (m) from now. */
export function knownPoint(world: World, base: number, by: Doubt["by"]): void {
  beginReckoning(world);
  world.reckoned!.doubt = { t: world.t, base, run: 0, by };
}


/**
 * His doubt raised to at least `atLeast` (m), standing on the same point: the lead has told him she is not where he
 * reckons her (no bottom where the chart gives soundings, `pilotage.ts`). Agreed with ce, 2026-12-18.
 */
export function widenDoubt(world: World, atLeast: number): void {
  const d = world.reckoned?.doubt;
  if (d) d.base += Math.max(0, atLeast - doubtOf(world));
}

/**
 * His doubt as he says it, with what it stands on: "No fix since we lost Jersey, sir: I'd not swear to her within two
 * miles." or "By the fix at 17:42, within a cable or two, sir." Without `sir`, the same without it (after another answer).
 */
export function doubtWords(world: World, sir = true): string {
  const d = world.reckoned?.doubt, within = withinWords(doubtOf(world)), s = sir ? ", sir" : "";
  if (d?.by.kind === "land") return `No fix since we lost ${d.by.name}${s}: I'd not swear to her within ${within}.`;
  if (d?.by.kind === "daylight") return `No fix since daylight${s}: I'd not swear to her within ${within}.`;
  const at = clockTime(d?.t ?? world.t); // no reckoning begun yet (a level just set up): her departure is now
  if (d?.by.kind === "fix") return `By the fix at ${at}, within ${within}${s}.`;
  if (d?.by.kind === "lead") return `By the soundings at ${at}, within ${within}${s}.`;
  if (d?.by.kind === "departure") return `By your departure at ${at}, within ${within}${s}.`;
  return `From our departure at ${at}, within ${within}${s}.`;
}

/** "17:42": the game's clock, hours and minutes. */
const clockTime = (t: number) => clockWithSeconds(t).slice(0, 5);

/** Where the master reckons she is: before he has begun, where she is (he knows his departure). */
export function reckonedOf(world: World): { x: number; y: number } {
  const r = world.reckoned;
  if (r) return { x: r.x, y: r.y };
  const s = ours(world).ship;
  return { x: s.x, y: s.y };
}

/**
 * The master's reckoning put right by `dx`, `dy` (m): his position, and everything he keeps in its frame with it, the
 * casts of the lead and where she was hove to short of a place in the orders (level-orders.ts, `heldShort`).
 */
export function shiftReckoned(world: World, dx: number, dy: number): void {
  const r = world.reckoned;
  if (r) { r.x += dx; r.y += dy; }
  for (const c of ours(world).casts ?? []) if (c.reckoned) c.reckoned = { x: c.reckoned.x + dx, y: c.reckoned.y + dy };
  shiftHeld(world, dx, dy);
  // Riding to an anchor, his mark for it goes with hers: it was laid off from where he had her.
  for (const a of ours(world).anchors ?? []) if (a.pencilled && a.where === "down") a.pencilled = { x: a.pencilled.x + dx, y: a.pencilled.y + dy };
}

/** Where she was hove to short of a place in the orders, kept in the reckoning's frame, moved with it when it is put right. */
function shiftHeld(world: World, dx: number, dy: number): void {
  const h = world.levelOrders?.heldShort;
  if (h) { h.x += dx; h.y += dy; }
}

/** Found by the lead to be this far from where he had her (m), the captain is stopped for it: his course may be wrong. Nearer, he is told, and time runs on. ESTIMATE. */
const FAR_OUT = NAUTICAL_MILE / 2;

/** The master begins his reckoning where she is: called before the first step moves her. */
export function beginReckoning(world: World): void {
  if (world.reckoned) return;
  const s = ours(world).ship;
  world.reckoned = { x: s.x, y: s.y, log: heave(world), fix: null, departure: { t: world.t, x: s.x, y: s.y }, doubt: openingDoubt(world), ...(world.coast ? { out: logOut(world) } : {}) };
}

/**
 * His doubt as a level opens: none where she begins, as a rule (he knows his departure). On a coast in the dark (T103,
 * the user, 2026-12-18: "at night, nonexistent"), as it stands from his last fix by the land at the last of daylight: a
 * cable then, and the set he cannot know for every hour since. Decided here: the set only, not the run, which no level
 * that opens in the dark says.
 */
function openingDoubt(world: World): Doubt {
  if (world.coast && lightsShow(lightNow(world))) {
    const now = momentOf(world);
    for (let back = DAYLIGHT_STEP; back <= DAYLIGHT_WITHIN; back += DAYLIGHT_STEP)
      if (!lightsShow(luxAt(world.origin, now - back * 1000))) return { t: world.t - back, base: FIX_DOUBT, run: 0, by: { kind: "daylight" } };
  }
  return { t: world.t, base: 0, run: 0, by: { kind: "start" } };
}

/** Heave the log: her speed through the water to a tenth of a knot, and the wake's angle to a quarter point. */
function heave(world: World): Reckoned["log"] {
  const s = ours(world).ship, quarter = POINT / 4;
  // Hove to or with little way, the line streams out on the weather beam: he reads her drift from it, its rate and its
  // angle off the keel, to a tenth of a knot and a quarter point (J7 4). Under way, the log and the wake as before.
  if (s.u < DRIFT_BELOW_KN * KNOT) {
    const kn = Math.round(toKnots(Maths.hypot(s.u, s.v)) * 10) / 10, angle = (Maths.atan2(s.v, s.u) * 180) / Math.PI;
    return { t: world.t, kn, leeway: Math.round(angle / quarter) * quarter, drift: true };
  }
  const leeway = s.u > 0.2 ? (Maths.atan2(s.v, s.u) * 180) / Math.PI : 0;
  return { t: world.t, kn: Math.round(toKnots(s.u) * 10) / 10, leeway: Math.round(leeway / quarter) * quarter };
}

/** A plain change of her speed (kn): SPEED_CHANGED_KN with way on her; at three knots and less a third of what the log gave, for half a knot is much to a ship making one. ESTIMATE. */
const plainChange = (kn: number): number => Math.min(SPEED_CHANGED_KN, Math.max(0.3, kn / 3));

/** Her drift to the side by the log line as last read (m/s over the water), lying with little or no way on her; nothing while the log reads her way. What way she has ahead is not in it. */
export function driftByLog(world: World): { east: number; north: number } {
  const log = world.reckoned?.log;
  if (!log?.drift) return { east: 0, north: 0 };
  const side = log.kn * KNOT * Maths.sin((log.leeway * Math.PI) / 180), h = (ours(world).ship.heading * Math.PI) / 180;
  return { east: side * Maths.cos(h), north: -side * Maths.sin(h) };
}

/** Below this speed ahead (kn) the log line reads her drift, not her way. */
const DRIFT_BELOW_KN = 1;
/** Drifting, the line is read again this often (s): her drift changes with the wind and the sea. */
const DRIFT_EVERY = 15 * 60;
/** The log is not sung out again sooner than this (s), however often it is hove. */
const SUNG_APART = 5 * 60;

/**
 * One step of the master's reckoning, after the world has stepped (`events` are the step's): the
 * run by the log and compass, the log hove when it is due, and a fix at the turn of the glass.
 */
export function keepReckoning(world: World, events: GameEvent[], dt = 0): void {
  const s = ours(world).ship;
  beginReckoning(world);
  const r = world.reckoned!;
  // At anchor or aground the anchor (or the ground) is the fix: the reckoning holds still and his doubt does not grow
  // (the deck worker's play, 2026-12-18). Coming to lie fast with charted marks in sight, he fixes her by them.
  const fast = lyingFastHere(ours(world));
  if (fast && !r.fast) {
    bankTheSet(world, world.t);
    // In the pilot's channel by his marks too: under way they are the captain's to take, but at an anchor the master has his bearings for the log.
    const his = world.channel && marksSeen(world) ? world.channel.marks : [], fix = takeFix(world, his), was = doubtOf(world), dx = fix ? fix.x - r.x : 0, dy = fix ? fix.y - r.y : 0;
    if (fix) fixHer(world, fix);
    if (fix && his.length && was > FIX_TOLD && fix.doubt < was / 2) {
      events.push({ t: world.t, type: "FixedByLand", significance: 1, data: { marks: fix.marks.map((m) => pointName(world, m)), doubt: fix.doubt, ...(Maths.hypot(dx, dy) > CABLE ? { dx, dy } : {}) } });
    }
    r.log = { t: world.t, kn: 0, leeway: 0 };
  }
  r.fast = fast;
  if (fast) {
    if (dt > 0 && r.doubt) {
      r.doubt.held = (r.doubt.held ?? 0) + dt;
      if (findsTheSet(world)) r.doubt.setFrom = world.t;
    }
    return;
  }
  if (dt > 0) {
    // Drifting, she goes at the line's rate along its angle; under way, by the log ahead and the leeway across.
    const lw = (r.log.leeway * Math.PI) / 180;
    const out = r.out ?? { run: 0, course: 0 }, dist = dt * (1 + out.run);
    const u = r.log.drift ? r.log.kn * KNOT * Maths.cos(lw) : r.log.kn * KNOT, v = r.log.drift ? r.log.kn * KNOT * Maths.sin(lw) : u * Maths.tan(lw);
    const h = ((s.heading + out.course) * Math.PI) / 180;
    r.x += (u * Maths.sin(h) + v * Maths.cos(h)) * dist;
    r.y += (u * Maths.cos(h) - v * Maths.sin(h)) * dist;
    if (r.doubt) r.doubt.run += Maths.hypot(u, v) * dt;
    // The stream as the sailing directions give it, where he reckons her (J7 4), or as he has found it himself on a coast
    // without them (T224): none till then.
    if (world.coast) { const c = setAllowed(world); r.x += c.east * dt; r.y += c.north * dt; }
  }
  const turned = events.some((e) => e.type === "ManoeuvreCompleted" && (e.data?.kind === "tack" || e.data?.kind === "wear"));
  const drifting = s.u < DRIFT_BELOW_KN * KNOT, every = drifting ? DRIFT_EVERY : LOG_EVERY;
  if (turned || world.t - r.log.t >= every - 1e-9 || drifting !== !!r.log.drift || Math.abs(toKnots(drifting ? Maths.hypot(s.u, s.v) : s.u) - r.log.kn) > plainChange(r.log.kn)
    // Drifting, the line's angle is watched: a point's change and it is read again.
    || (drifting && Math.abs(norm180((Maths.atan2(s.v, s.u) * 180) / Math.PI - r.log.leeway)) > POINT)) {
    r.log = heave(world);
    if (world.coast) r.out = logOut(world);
    r.unsung = true;
  }
  // Sung out at the taffrail: the cabin hears it (T153, the user's UAT); no stop for it. In a tack it is hove at every knot she loses and gains again, and sung out once, and
  // once more when that is over (the newcomer's pickup, 2026-12-28: eighteen times in one tack).
  if (r.unsung && world.t - (r.sung ?? -Infinity) >= SUNG_APART) {
    r.sung = world.t;
    delete r.unsung;
    events.push({ t: world.t, type: "LogHove", significance: 0, data: { kn: r.log.kn, ...(r.log.drift ? { drift: true } : {}) } });
  }
  if (world.coast && r.doubt && doubtOf(world) > UNSURE_DOUBT && world.t - (r.lineAt ?? -Infinity) >= LINE_EVERY) {
    r.lineAt = world.t;
    const off = lineOfSoundings(world);
    if (off) {
      shiftReckoned(world, off.dx, off.dy);
      if (!off.nearest) r.doubt = { t: world.t, base: off.doubt, run: 0, by: { kind: "lead" } };
      events.push({ t: world.t, type: "ReckonedByLead", significance: Maths.hypot(off.dx, off.dy) >= FAR_OUT ? 2 : 1, data: { dx: off.dx, dy: off.dy, doubt: off.doubt, ...(off.nearest ? { nearest: true } : {}), ...(off.cast?.fathoms != null ? { castFm: off.cast.fathoms, chartFm: off.cast.chart } : {}) } });
    }
  }
  const turn = (every: number) => Math.floor(world.t / every) !== Math.floor((world.t - dt) / every);
  if (dt > 0 && (turn(GLASS) || (world.coast && turn(COAST_FIX_EVERY)))) {
    const fix = takeFix(world);
    if (fix) {
      // On a coast he says so when it has mended much of his doubt (T220, the user: "this might be noted by the master").
      const was = doubtOf(world), from = { x: r.x, y: r.y };
      fixHer(world, fix);
      if (world.coast && was > FIX_TOLD && fix.doubt < was / 2) {
        const dx = fix.x - from.x, dy = fix.y - from.y;
        events.push({ t: world.t, type: "FixedByLand", significance: 1, data: { marks: fix.marks.map((m) => pointName(world, m)), doubt: fix.doubt, ...(Maths.hypot(dx, dy) > CABLE ? { dx, dy } : {}), ...(world.pilot && lightsShow(lightNow(world)) ? { by: "pilot", how: "dark" } : {}) } });
      }
    } else if (world.coast) {
      const his = world.pilot ? fixByPilot(world) : []; // a pilot judges how far off it is as well (T219)
      events.push(...his);
      // One mark only, or two too nearly in line to cross: the nearest gives him a line to put her on (T226).
      const near = (his.length ? [] : pointsMadeOut(world)).map((p) => ({ p, d: Maths.hypot(p.x - s.x, p.y - s.y) })).sort((a, b) => a.d - b.d)[0];
      const placed = near && placeByBearing(world, near.p, "mark");
      if (placed) events.push(placed);
    }
  }
}

/** A bearing agreeing with his reckoning this nearly (m) moves nothing: he leaves her where she is. */
const BEARING_AGREES = CABLE;

/**
 * How nearly a bearing of a mark this far off (m) must agree with his reckoning to be no news (found in T219, 2026-12-26: at anchor he moved her a cable and
 * back, four to eight times a night). Two bearings of one mark may differ by all that each is out by; and at anchor she swings to her cable, and lies where she did.
 */
function bearingAgrees(world: World, off: number): number {
  const v = ours(world), swing = lyingFastHere(v) ? Math.max(0, ...(v.anchors ?? []).filter((a) => a.where === "down").map((a) => a.out)) : 0;
  return Math.max(BEARING_AGREES, off * 2 * (BEARING_OUT + 0.5) * BEARING_READ) + swing;
}

/**
 * Her place by one bearing (T226, the user: "Master correcting from the lights is fine, and also from shore sightings"): she lies on the line drawn back from a mark he knows, on the bearing it was
 * seen on. He moves her square across to that line. How far along it she lies one bearing does not say, but that a light carries so far and no farther (`within`); so he is no surer of her than he was,
 * and if the line lies outside what he allowed, he had allowed too little. Told when it moves her.
 */
export function placeByBearing(world: World, mark: { id: string; x: number; y: number }, how: "light" | "mark", within = Infinity): GameEvent | null {
  const r = world.reckoned, s = ours(world).ship;
  if (!world.coast || !r?.doubt) return null;
  const range = Maths.hypot(mark.x - s.x, mark.y - s.y);
  if (range < BEARING_AGREES) return null;
  const b = Math.round((Maths.atan2(mark.x - s.x, mark.y - s.y) * 180) / Math.PI + BEARING_OUT * outBy(world, `bearing:${mark.id}`)), d = { x: Maths.sin((b * Math.PI) / 180), y: Maths.cos((b * Math.PI) / 180) };
  const off = Math.max(BEARING_AGREES, Math.min(within, (mark.x - r.x) * d.x + (mark.y - r.y) * d.y)); // how far off it he has her, along the line
  const dx = mark.x - off * d.x - r.x, dy = mark.y - off * d.y - r.y, moved = Maths.hypot(dx, dy);
  if (moved < bearingAgrees(world, off)) return null;
  widenDoubt(world, moved);
  shiftReckoned(world, dx, dy);
  return { t: world.t, type: "PlacedByBearing", significance: 1, data: { how, mark: how === "light" ? mark.id : pointName(world, mark.id), bearing: (b + 360) % 360, dx, dy } };
}

/**
 * One mark is enough for a man who knows it (T219): the nearest he makes out, borne by the compass, and how far off it lies
 * judged by eye to `JUDGED` of it. Only when that betters what they had; said when it betters it by half, as the master's is.
 */
function fixByPilot(world: World): GameEvent[] {
  const s = ours(world).ship, r = world.reckoned!, was = doubtOf(world);
  const near = [...pointsMadeOut(world), ...rocksShowing(world)].map((p) => ({ p, d: Maths.hypot(p.x - s.x, p.y - s.y) })).sort((a, b) => a.d - b.d)[0];
  if (!near || near.d < 1) return [];
  const { p, d } = near, range = d * (1 + JUDGED * outBy(world, `judged:${p.id}`));
  const doubt = Math.max(FIX_DOUBT, (range * JUDGED) / (1 - JUDGED)); // what he judged short may be so much the farther
  if (doubt >= was) return [];
  const b = Math.round((Maths.atan2(p.x - s.x, p.y - s.y) * 180) / Math.PI + BEARING_OUT * outBy(world, `bearing:${p.id}`)), a = (b * Math.PI) / 180;
  const x = p.x - range * Maths.sin(a), y = p.y - range * Maths.cos(a), dx = x - r.x, dy = y - r.y;
  fixHer(world, { t: world.t, x, y, marks: [p.id], doubt });
  if (was <= FIX_TOLD || doubt >= was / 2) return [];
  const how = "breaks" in p && p.breaks ? "breaks" : lightsShow(lightNow(world)) ? "dark" : "day";
  return [{ t: world.t, type: "FixedByLand", significance: 1, data: { by: "pilot", how, marks: [pointName(world, p.id)], bearing: (b + 360) % 360, nm: range / NAUTICAL_MILE, doubt, ...(Maths.hypot(dx, dy) > CABLE ? { dx, dy } : {}) } }];
}

/** His reckoning starts again from a fix: she is where it puts her, what he keeps in its frame moved with her, his doubt the fix's. */
export function fixHer(world: World, fix: Fix): void {
  beginReckoning(world);
  const r = world.reckoned!;
  shiftHeld(world, fix.x - r.x, fix.y - r.y);
  r.x = fix.x; r.y = fix.y; r.fix = fix;
  r.doubt = { t: world.t, base: fix.doubt, run: 0, by: { kind: "fix" } };
}

/** At anchor (an anchor down and not merely leading) or aground: she does not move over the ground. */
function lyingFastHere(v: Vessel): boolean {
  return !!v.ship.aground || (v.anchors ?? []).some((a) => a.where === "down" && !a.lead);
}

/**
 * A fix by cross bearings: of the charted marks the deck has in sight, the pair whose bearing lines
 * cross most nearly square, if they cross at 30° to 150°. Each bearing is read to the degree; she
 * lies where the two lines drawn back from the marks meet. Null if no pair will serve.
 */
export function takeFix(world: World, more: readonly { id: string; x: number; y: number }[] = []): Fix | null {
  const me = ours(world), s = me.ship, list = me.known?.list ?? {};
  const marks: { id: string; x: number; y: number; cut: number }[] = [
    ...world.objects.filter((o) => !o.motion && list[o.id]?.deck).map((o) => ({ id: o.id, x: o.x, y: o.y, cut: FIX_CUT })),
    ...[...pointsMadeOut(world), ...more].map((p) => ({ ...p, cut: COAST_CUT })),
  ];
  const bearings = marks.map((o) => ({ o, b: Math.round((Maths.atan2(o.x - s.x, o.y - s.y) * 180) / Math.PI + (world.coast ? BEARING_OUT * outBy(world, `bearing:${o.id}`) : 0)) }));
  let best: { a: (typeof bearings)[number]; b: (typeof bearings)[number]; square: number } | null = null;
  for (let i = 0; i < bearings.length; i++) {
    for (let j = i + 1; j < bearings.length; j++) {
      const cut = Math.abs(norm180(bearings[i]!.b - bearings[j]!.b));
      const least = Math.max(bearings[i]!.o.cut, bearings[j]!.o.cut);
      if (cut < least || cut > 180 - least) continue;
      const square = Maths.sin((cut * Math.PI) / 180);
      if (!best || square > best.square) best = { a: bearings[i]!, b: bearings[j]!, square };
    }
  }
  if (!best) return null;
  const at = crossing(best.a.o, best.a.b, best.b.o, best.b.b);
  const far = Math.max(Maths.hypot(best.a.o.x - s.x, best.a.o.y - s.y), Maths.hypot(best.b.o.x - s.x, best.b.o.y - s.y));
  return { t: world.t, x: at.x, y: at.y, marks: [best.a.o.id, best.b.o.id], doubt: Math.max(FIX_DOUBT, (far * BEARING_READ * (world.coast ? 0.5 + BEARING_OUT : 1)) / best.square) };
}

/**
 * The bay's charted points (places.ts) the deck makes out plainly now, by day only (T103): a headland's signal post, a
 * fort, a town's tower, each standing on its ground, made out at all by the one rule of sight (as the land watch's). At night a dark shore gives no bearing to
 * fix by; but to a pilot who has it by heart (T219) one near enough to be made out against the sky is itself.
 */
function pointsMadeOut(world: World): { id: string; x: number; y: number }[] {
  if (!world.coast || (!world.pilot && lightsShow(lightNow(world)))) return [];
  const me = ours(world), eye = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") };
  // At a cove that is on no chart of towns and towers, the points of land that his orders name (T220), when near enough to be told.
  if (world.coast.name !== BAY_OF_SAINT_BRIEUC) return coastPoints(world).filter((p) => Maths.hypot(p.x - eye.x, p.y - eye.y) <= (world.pilot ? PILOT_KNOWS_IT : POINTS_TOLD) && seeingFrom(world, eye, { ...p, height: Math.max(0, -depthAt(world, p)) + POINT_STANDS }).hull > 0);
  return PLACES.map((p) => ({ id: p.id, ...placeAt(world, p.id) })).filter((p) =>
    seeingFrom(world, eye, { ...p, height: Math.max(0, -depthAt(world, p)) + POINT_STANDS }).hull > 0);
}

/** The points of land among the places the level's orders name: "the west point", "the east point". */
const coastPoints = (world: World) => (world.levelOrders?.places ?? []).filter((p) => p.id.endsWith("-point"));
/** A charted point as it is named aloud. */
export const pointName = (world: World, id: string) => coastPoints(world).find((p) => p.id === id)?.name ?? world.pilot?.notes.find((n) => n.id === id)?.name ?? world.channel?.marks.find((m) => m.id === id)?.name ?? PLACES.find((p) => p.id === id)?.name ?? world.objects.find((o) => o.id === id)?.name ?? id;

/** Where the lines drawn back from two marks, each on the bearing it was seen at, meet. */
function crossing(m1: { x: number; y: number }, b1: number, m2: { x: number; y: number }, b2: number): { x: number; y: number } {
  const d1 = { x: Maths.sin((b1 * Math.PI) / 180), y: Maths.cos((b1 * Math.PI) / 180) };
  const d2 = { x: Maths.sin((b2 * Math.PI) / 180), y: Maths.cos((b2 * Math.PI) / 180) };
  // She is at m1 − r1·d1 = m2 − r2·d2: solve r1·d1 − r2·d2 = m1 − m2.
  const ex = m1.x - m2.x, ey = m1.y - m2.y;
  const det = -d1.x * d2.y + d2.x * d1.y;
  const r1 = (-ex * d2.y + d2.x * ey) / det;
  return { x: m1.x - r1 * d1.x, y: m1.y - r1 * d1.y };
}

/** The casts a line of soundings is made of, the newest, sounded, LINE_APART apart, all within LINE_WITHIN of the last. */
const LINE_CASTS = 5;
const LINE_APART = CABLE;
/** Without a line, the casts that may still move her to the nearest water they allow (never fix her). */
const SPOT_CASTS = 3;
const LINE_WITHIN = 30 * 60;
/** The line must run this far by his reckoning from its first cast to its last (m): a line, not a spot. */
const LINE_SPAN = 3 * CABLE;
/** He tries a line no more often than this (s). */
const LINE_EVERY = 120;
/** The grid he tries it on (m). */
const LINE_STEP = 2 * CABLE;
/** He looks no farther than this from where he has her (m), whatever his doubt: beyond it, the work of the search is not worth it. */
const LINE_REACH = 4 * NAUTICAL_MILE;
/** Casts and chart agree where they differ by less than this on average (m); the reckoning is out by more than LINE_OUT. */
const LINE_AGREE = 1.5 * FATHOM;
const LINE_OUT = 3 * FATHOM;
/** What he allows after a line of soundings beyond the spread of the places that agree (m): the chart's own error. */
export const LINE_DOUBT = 3 * CABLE;
/** More doubt than this and he is unsure of her place (m): he tries a line of soundings to better it. */
export const UNSURE_DOUBT = 3 * LINE_DOUBT;
/** A bottom the chart marks otherwise counts as this much disagreement (m). */
const BOTTOM_ODDS = 2 * FATHOM;
/** No one cast counts for more than this (m): one bad sounding does not sink a line. */
const CAST_CAP = 10 * FATHOM;

/**
 * A line of soundings (J7 4, the measure's finding, 2026-12-18): the last LINE_CASTS casts, each where he reckoned it
 * taken, laid on the chart shifted by every offset within his doubt; where the depths reduced to the chart's datum and
 * the bottoms agree, and agree nowhere else far off, she is, if his reckoning itself disagrees. The offset to move his
 * reckoning by, or null. The period's way of finding a coast by night (Moore, "Practical Navigator": "by the soundings
 * and the nature of the ground"); it reads only the chart and the lead, never the truth.
 */
function lineOfSoundings(world: World): { dx: number; dy: number; doubt: number; nearest?: true; cast?: { fathoms: number | null; chart: number } } | null {
  // Back from the newest, a cast at least LINE_APART from the last kept by his reckoning, within LINE_WITHIN.
  // No bottom counts too, as "the line's depth at least, here" ((c), 21's pickup at seed 3).
  const all = (ours(world).casts ?? []).filter((c) => c.reckoned);
  const casts: typeof all = [];
  for (let k = all.length - 1; k >= 0 && casts.length < LINE_CASTS; k--) {
    const c = all[k]!, kept = casts.at(-1);
    if (kept && kept.t - c.t > LINE_WITHIN) break;
    if (!kept || Maths.hypot(c.reckoned!.x - kept.reckoned!.x, c.reckoned!.y - kept.reckoned!.y) >= LINE_APART) casts.push(c);
  }
  casts.reverse();
  const first = casts[0]?.reckoned, last = casts.at(-1)?.reckoned;
  // A line of nothing but no bottom has no depths to fix her by: it is no line (21's pickup at seed 3, hove to for the
  // deep-sea lead after a run in that never found bottom).
  const isLine = casts.length >= LINE_CASTS && casts.at(-1)!.t - casts[0]!.t <= LINE_WITHIN && Maths.hypot(last!.x - first!.x, last!.y - first!.y) >= LINE_SPAN
    && casts.some((c) => c.fathoms !== null);
  // No line: the last few casts, however close, can still tell him she is not where he has her, but cannot fix her.
  // A cast that found bottom in the last half hour, a cast of the deep-sea lead hove to among them, is kept beside the
  // last few, however many of no bottom came after it (21's pickup at seed 3: the deep cast fell out of the last three).
  if (!isLine) {
    const spot = all.slice(-SPOT_CASTS);
    if (spot.length < SPOT_CASTS || spot.at(-1)!.t - spot[0]!.t > LINE_WITHIN) return null;
    const sounded = all.filter((c) => c.fathoms !== null && spot.at(-1)!.t - c.t <= LINE_WITHIN).slice(-SPOT_CASTS);
    casts.length = 0;
    casts.push(...new Set([...sounded, ...spot]));
  }
  const line = casts.map((c) => ({ at: c.reckoned!, depth: (c.fathoms ?? LINE_FATHOMS) * FATHOM - tideHeight(world, c.t, c), deeper: c.fathoms === null, bottom: c.bottom, fathoms: c.fathoms, tide: tideHeight(world, c.t, c) }));
  // Without a line, casts of no bottom that agree say little: the mean is over those that found bottom, if any did.
  const weigh = isLine ? line.length : line.filter((c) => !c.deeper).length || line.length;
  const score = (dx: number, dy: number) => {
    let sum = 0;
    for (const c of line) {
      const p = { x: c.at.x + dx, y: c.at.y + dy }, charted = chartSays(world, p);
      // No bottom: only a chart shoaler than the line disagrees.
      let miss = Math.min(c.deeper ? Math.max(0, c.depth - charted) : Math.abs(charted - c.depth), CAST_CAP);
      if (c.deeper) { sum += miss; continue; }
      const b = chartBottom(world, p);
      if (c.bottom && c.bottom !== "unknown" && b !== "unknown" && b !== c.bottom) miss += BOTTOM_ODDS;
      sum += miss;
    }
    return sum / weigh;
  };
  // His reckoning agreeing with the casts, only a line that fixes her closer than he has her moves her.
  const out = score(0, 0) > LINE_OUT;
  if (!out && !isLine) return null;
  // As far off as he doubts her place, and no nearer: at two miles, he found nowhere for a cast that two and a quarter would have placed, and stood on (the landing at seed 6).
  const reach = Math.min(doubtOf(world), LINE_REACH), n = Math.ceil(reach / LINE_STEP);
  const agree: { dx: number; dy: number; s: number }[] = [];
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const dx = i * LINE_STEP, dy = j * LINE_STEP;
      if (Maths.hypot(dx, dy) > reach) continue;
      const sc = score(dx, dy);
      if (sc < LINE_AGREE) agree.push({ dx, dy, s: sc });
    }
  }
  // Where they agree: a line run straight in fixes her distance off well and her place along the shore poorly, so he
  // puts her in the middle of the places that agree, and allows their spread. If that would not halve his doubt (two
  // places either side of a cove, or a line along a contour), he keeps his reckoning.
  if (!agree.length) return null;
  const mid = { dx: agree.reduce((a, o) => a + o.dx, 0) / agree.length, dy: agree.reduce((a, o) => a + o.dy, 0) / agree.length };
  const spread = Math.max(...agree.map((o) => Maths.hypot(o.dx - mid.dx, o.dy - mid.dy)));
  const doubt = spread + LINE_DOUBT;
  // A fix within three cables of his reckoning agrees with it: he leaves her where she is, the surer.
  if (isLine && doubt < doubtOf(world) / 2) return Maths.hypot(mid.dx, mid.dy) < LINE_DOUBT ? { dx: 0, dy: 0, doubt } : { dx: mid.dx, dy: mid.dy, doubt };
  if (!out) return null;
  // Too many places agree to fix her by, and none is where he reckons her: he moves her to the nearest of them, and is
  // no surer of her place than he was ((c): no bottom where he had her at the cove's drying line).
  const near = agree.reduce((a, o) => (Maths.hypot(o.dx, o.dy) < Maths.hypot(a.dx, a.dy) ? o : a));
  // The cast that disagreed most where he had her, for his words (21: the deep-sea lead's twenty-four fathoms where he
  // had her in fifteen was told as "no bottom"): its depth, or none for no bottom, and the chart's there with the tide.
  const missOf = (c: (typeof line)[number]) => { const ch = chartSays(world, c.at); return c.deeper ? Math.max(0, c.depth - ch) : Math.abs(ch - c.depth); };
  const worst = line.reduce((a, c) => (missOf(c) > missOf(a) ? c : a));
  const cast = { fathoms: worst.fathoms, chart: Math.round(((chartSays(world, worst.at) + worst.tide) / FATHOM) * 4) / 4 };
  return { dx: near.dx, dy: near.dy, doubt: doubtOf(world), nearest: true, cast };
}
